import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  ChevronRight,
  Film,
  Heart,
  LoaderCircle,
  MessageCircle,
  Search,
  SearchX,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { BottomDock } from '../components/BottomDock';
import { ClientCard } from '../components/ClientCard';
import { EditorCard } from '../components/EditorCard';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { ThemeTogglePill } from '../components/ThemeTogglePill';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { formatShortTime, timestampToDate } from '../lib/validation';
import type { Conversation, DashboardTab, Profile } from '../types';

export function DashboardView({
  onOpenProfile,
  onOpenMessages,
  onOpenAdmin,
}: {
  onOpenProfile: (profileId: string) => void;
  onOpenMessages: (otherProfile: Profile) => void;
  onOpenAdmin: () => void;
}) {
  const { user, profile, isAdmin } = useAuth();
  const defaultTab: DashboardTab = profile?.role === 'client' ? 'editors' : 'clients';
  const [activeTab, setActiveTab] = useState<DashboardTab>(defaultTab);
  const [lastBrowseTab, setLastBrowseTab] = useState<'editors' | 'clients'>(
    defaultTab === 'clients' ? 'clients' : 'editors',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loadingDirectory, setLoadingDirectory] = useState(true);
  const [loadingChats, setLoadingChats] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const uid = user?.uid ?? '';

  const loadDirectory = useCallback(async () => {
    if (!uid) return;
    setLoadingDirectory(true);
    try {
      const [profilesSnap, favsSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, 'profiles'),
            where('isPublished', '==', true),
            where('accountStatus', '==', 'active'),
            limit(100),
          ),
        ),
        getDocs(query(collection(db, 'profiles', uid, 'favorites'), limit(100))),
      ]);

      const loaded: Profile[] = profilesSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Profile, 'id'>),
      }));
      loaded.sort((a, b) => {
        const ta = timestampToDate(a.createdAt)?.getTime() ?? 0;
        const tb = timestampToDate(b.createdAt)?.getTime() ?? 0;
        return tb - ta;
      });
      setProfiles(loaded);
      setFavoriteIds(new Set(favsSnap.docs.map((d) => d.id)));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'profiles');
    } finally {
      setLoadingDirectory(false);
    }
  }, [uid]);

  const loadConversations = useCallback(async () => {
    if (!uid) return;
    setLoadingChats(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'conversations'),
          where('participantIds', 'array-contains', uid),
          limit(50),
        ),
      );
      const list: Conversation[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Conversation, 'id'>),
      }));
      list.sort((a, b) => {
        const ta = timestampToDate(a.lastMessageAt)?.getTime() ?? 0;
        const tb = timestampToDate(b.lastMessageAt)?.getTime() ?? 0;
        return tb - ta;
      });
      setConversations(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'conversations');
    } finally {
      setLoadingChats(false);
    }
  }, [uid]);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  useEffect(() => {
    if (activeTab === 'chats') {
      void loadConversations();
    }
  }, [activeTab, loadConversations]);

  const handleSelectTab = (tab: DashboardTab) => {
    setActiveTab(tab);
    if (tab === 'editors' || tab === 'clients') {
      setLastBrowseTab(tab);
      setSearchQuery('');
    }
    if (tab === 'search') {
      setSavedOnly(false);
      window.setTimeout(() => searchInputRef.current?.focus(), 140);
    }
  };

  const toggleFavorite = async (targetUserId: string) => {
    if (!uid || targetUserId === uid) return;
    const wasSaved = favoriteIds.has(targetUserId);
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (wasSaved) next.delete(targetUserId);
      else next.add(targetUserId);
      return next;
    });
    const ref = doc(db, 'profiles', uid, 'favorites', targetUserId);
    try {
      if (wasSaved) {
        await deleteDoc(ref);
      } else {
        await setDoc(ref, {
          targetUserId,
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (wasSaved) next.add(targetUserId);
        else next.delete(targetUserId);
        return next;
      });
      console.error('Failed to toggle favorite:', error);
    }
  };

  const editors = useMemo(() => profiles.filter((p) => p.role === 'editor'), [profiles]);
  const clients = useMemo(() => profiles.filter((p) => p.role === 'client'), [profiles]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list: Profile[];
    if (activeTab === 'search') {
      list = profiles;
    } else if (activeTab === 'editors') {
      list = editors;
    } else if (activeTab === 'clients') {
      list = clients;
    } else {
      list = lastBrowseTab === 'editors' ? editors : clients;
    }

    if (savedOnly && activeTab !== 'search') {
      list = list.filter((p) => favoriteIds.has(p.userId));
    }

    if (q) {
      list = list.filter(
        (p) =>
          p.fullName.toLowerCase().includes(q) ||
          p.editingSoftware.toLowerCase().includes(q) ||
          p.experience.toLowerCase().includes(q) ||
          p.videoNeed.toLowerCase().includes(q) ||
          p.role.toLowerCase().includes(q),
      );
    }
    return list;
  }, [activeTab, clients, editors, favoriteIds, lastBrowseTab, profiles, savedOnly, searchQuery]);

  const topTitle =
    activeTab === 'chats'
      ? 'Chats'
      : activeTab === 'search'
        ? 'Search'
        : savedOnly
          ? 'Saved'
          : activeTab === 'editors'
            ? 'All Editors'
            : 'All Clients';

  const topCount = activeTab === 'chats' ? conversations.length : visibleItems.length;

  const openChatForConversation = (conv: Conversation) => {
    const isA = conv.participantIds[0] === uid;
    const otherUid = isA ? conv.participantIds[1] : conv.participantIds[0];
    const existingProfile = profiles.find((p) => p.userId === otherUid);
    if (existingProfile) {
      onOpenMessages(existingProfile);
      return;
    }
    onOpenMessages({
      id: otherUid,
      userId: otherUid,
      role: isA ? conv.participantBRole : conv.participantARole,
      fullName: isA ? conv.participantBName : conv.participantAName,
      editingSoftware: '',
      experience: '',
      photoUrl: '',
      videoNeed: '',
      coverPreset: 'tidal',
      portfolioCount: 0,
      primaryReelTitle: '',
      primaryReelUrl: '',
      accountStatus: 'active',
      isPublished: true,
      createdAt: null,
      updatedAt: null,
    });
  };

  return (
    <div className="relative min-h-screen pb-28">
      <div aria-hidden="true" className="app-ambient-glow pointer-events-none fixed inset-x-0 top-0 h-72" />

      <div className="relative z-10 mx-auto w-full max-w-6xl">
        {/* Floating Top Controls (inspired by Liquid Albums) */}
        <header className="flex items-center justify-between gap-2 px-4 pt-[max(14px,env(safe-area-inset-top))] pb-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelectTab(lastBrowseTab)}
              className="glass-pill inline-flex h-10 min-w-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap"
            >
              <span className="truncate">{topTitle}</span>
              <span className="font-medium tabular-nums text-[var(--text-secondary)]">
                {topCount}
              </span>
            </button>

            <span className="hidden font-display text-sm font-extrabold tracking-tight text-[var(--text-secondary)] md:inline">
              REEL<span className="text-[var(--accent-blue)]">CONNECT</span>
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {(activeTab === 'editors' || activeTab === 'clients') && (
              <button
                type="button"
                onClick={() => setSavedOnly((v) => !v)}
                aria-label={savedOnly ? 'Show all profiles' : 'Show saved profiles only'}
                aria-pressed={savedOnly}
                title={savedOnly ? 'Showing saved' : 'Filter saved'}
                className={`glass-pill inline-flex h-10 w-10 items-center justify-center rounded-full ${
                  savedOnly ? 'text-[var(--heart-pink)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                <Heart className={`h-4 w-4 ${savedOnly ? 'fill-current' : ''}`} />
              </button>
            )}

            <PWAInstallButton compact />

            <ThemeTogglePill />

            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                aria-label="Open admin dashboard"
                title="Admin dashboard"
                className="glass-pill inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--accent-text)]"
              >
                <ShieldCheck className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => profile && onOpenProfile(profile.userId)}
              aria-label="Open my profile"
              title={profile?.fullName ?? 'My profile'}
              className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold whitespace-nowrap text-[var(--text-primary)]"
            >
              <User className="h-4 w-4 text-[var(--accent-blue)]" />
              <span className="hidden max-w-[110px] truncate sm:inline">
                {profile?.fullName.split(' ')[0] ?? 'Profile'}
              </span>
            </button>
          </div>
        </header>

        {/* Smooth Search Drawer */}
        <div
          className={`overflow-hidden px-4 transition-all duration-500 ease-[var(--spring-silky)] sm:px-6 ${
            activeTab === 'search' ? 'mb-4 max-h-20 opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          <div className="glass-pill mx-auto flex h-12 max-w-2xl items-center gap-2.5 rounded-full px-4">
            <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search editors, software, clients, or needs..."
              className="h-full min-w-0 flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Main Content */}
        <main className="px-4 pt-1 sm:px-6">
          {activeTab === 'chats' ? (
            loadingChats ? (
              <div className="flex items-center justify-center py-24">
                <LoaderCircle className="h-6 w-6 animate-spin text-[var(--accent-blue)]" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="glass-card mx-auto mt-6 flex max-w-md flex-col items-center rounded-[28px] px-6 py-16 text-center">
                <MessageCircle className="h-8 w-8 text-[var(--text-muted)]" />
                <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                  No conversations yet
                </p>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-[var(--text-secondary)]">
                  Browse editors or clients and tap Message to start a conversation.
                </p>
              </div>
            ) : (
              <div className="mx-auto max-w-2xl space-y-3">
                {conversations.map((conv) => {
                  const isA = conv.participantIds[0] === uid;
                  const otherName = isA ? conv.participantBName : conv.participantAName;
                  const otherRole = isA ? conv.participantBRole : conv.participantARole;
                  const timeLabel = formatShortTime(timestampToDate(conv.lastMessageAt));
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => openChatForConversation(conv)}
                      className="glass-card flex w-full items-center gap-3.5 rounded-[22px] p-3.5 text-left active:scale-[0.985]"
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] bg-[var(--accent-tint)] text-[var(--accent-text)]">
                        {otherRole === 'editor' ? (
                          <Film className="h-5 w-5" />
                        ) : (
                          <Briefcase className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate font-display text-sm font-bold text-[var(--text-primary)]">
                            {otherName}
                          </p>
                          {timeLabel && (
                            <span className="shrink-0 text-[11px] tabular-nums text-[var(--text-muted)]">
                              {timeLabel}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                          {conv.lastMessage || `Start chatting with ${otherName.split(' ')[0]}`}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                    </button>
                  );
                })}
              </div>
            )
          ) : loadingDirectory ? (
            <div className="flex items-center justify-center py-24">
              <LoaderCircle className="h-6 w-6 animate-spin text-[var(--accent-blue)]" />
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="glass-card mx-auto mt-6 flex max-w-md flex-col items-center rounded-[28px] px-6 py-16 text-center">
              <SearchX className="h-8 w-8 text-[var(--text-muted)]" />
              <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                {activeTab === 'search'
                  ? 'No matching profiles'
                  : savedOnly
                    ? `No saved ${activeTab} yet`
                    : activeTab === 'editors'
                      ? 'No editors registered yet'
                      : 'No clients registered yet'}
              </p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-[var(--text-secondary)]">
                {activeTab === 'search'
                  ? 'Try searching by name, editing software, or project type.'
                  : savedOnly
                    ? 'Tap the heart on any card to keep it here for quick access.'
                    : activeTab === 'editors'
                      ? 'Editors will appear here as soon as they sign up.'
                      : 'Clients will appear here as soon as they sign up.'}
              </p>
              {savedOnly && (
                <button
                  type="button"
                  onClick={() => setSavedOnly(false)}
                  className="glass-pill mt-4 h-10 rounded-full px-4 text-xs font-semibold text-[var(--accent-text)]"
                >
                  Show all
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleItems.map((item) =>
                item.role === 'editor' ? (
                  <EditorCard
                    key={item.userId}
                    editor={item}
                    isSaved={favoriteIds.has(item.userId)}
                    isSelf={item.userId === uid}
                    onToggleSave={() => toggleFavorite(item.userId)}
                    onViewProfile={() => onOpenProfile(item.userId)}
                    onMessage={() => onOpenMessages(item)}
                  />
                ) : (
                  <ClientCard
                    key={item.userId}
                    client={item}
                    isSaved={favoriteIds.has(item.userId)}
                    isSelf={item.userId === uid}
                    onToggleSave={() => toggleFavorite(item.userId)}
                    onViewProfile={() => onOpenProfile(item.userId)}
                    onMessage={() => onOpenMessages(item)}
                  />
                ),
              )}
            </div>
          )}
        </main>
      </div>

      <BottomDock activeTab={activeTab} onSelect={handleSelectTab} />
    </div>
  );
}
