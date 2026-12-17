import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, LoaderCircle, Send, User } from 'lucide-react';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { ThemeTogglePill } from '../components/ThemeTogglePill';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  buildConversationId,
  clampString,
  formatShortTime,
  LIMITS,
  timestampToDate,
} from '../lib/validation';
import type { ChatMessage, Profile } from '../types';

export function MessagesView({
  otherProfile,
  onBack,
  onViewProfile,
}: {
  otherProfile: Profile;
  onBack: () => void;
  onViewProfile: (profileId: string) => void;
}) {
  const { user, authReady, profile: me } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [initializing, setInitializing] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [conversationReadyId, setConversationReadyId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const myUid = user?.uid ?? '';
  const otherUid = otherProfile.userId;

  useEffect(() => {
    if (!authReady || !myUid || !me || !otherUid || myUid === otherUid) return;
    let active = true;
    setInitializing(true);
    setError('');

    const [convId, sorted] = buildConversationId(myUid, otherUid);
    const convRef = doc(db, 'conversations', convId);

    (async () => {
      try {
        const snap = await getDoc(convRef);
        if (!snap.exists()) {
          const isMeA = sorted[0] === myUid;
          const editorId = me.role === 'editor' ? myUid : otherUid;
          const clientId = editorId === myUid ? otherUid : myUid;
          await setDoc(convRef, {
            participantIds: sorted,
            editorId,
            clientId,
            participantAName: clampString(
              isMeA ? me.fullName : otherProfile.fullName,
              LIMITS.FULL_NAME_MAX,
            ),
            participantBName: clampString(
              isMeA ? otherProfile.fullName : me.fullName,
              LIMITS.FULL_NAME_MAX,
            ),
            participantARole: isMeA ? me.role : otherProfile.role,
            participantBRole: isMeA ? otherProfile.role : me.role,
            lastMessage: '',
            lastMessageAt: serverTimestamp(),
            createdAt: serverTimestamp(),
          });
        }
        if (active) {
          setConversationReadyId(convId);
        }
      } catch (err) {
        if (active) {
          setError('Messaging is unavailable right now. Please try again.');
          setInitializing(false);
        }
        console.error('Failed to open conversation:', err);
      }
    })();

    return () => {
      active = false;
    };
  }, [authReady, me, myUid, otherProfile.fullName, otherProfile.role, otherUid]);

  useEffect(() => {
    if (!authReady || !myUid || !conversationReadyId) return;
    const path = `conversations/${conversationReadyId}/messages`;
    const q = query(
      collection(db, 'conversations', conversationReadyId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(100),
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setMessages(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ChatMessage, 'id'>),
          })),
        );
        setInitializing(false);
      },
      (err) => {
        setError('Could not load messages.');
        setInitializing(false);
        handleFirestoreError(err, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, [authReady, conversationReadyId, myUid]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async () => {
    const body = clampString(draft, LIMITS.MESSAGE_BODY_MAX);
    if (!body || !conversationReadyId || !myUid || sending) return;
    setSending(true);
    setError('');
    try {
      const batch = writeBatch(db);
      const msgRef = doc(collection(db, 'conversations', conversationReadyId, 'messages'));
      batch.set(msgRef, {
        conversationId: conversationReadyId,
        senderId: myUid,
        body,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'conversations', conversationReadyId), {
        lastMessage: clampString(body, LIMITS.LAST_MESSAGE_MAX),
        lastMessageAt: serverTimestamp(),
      });
      await batch.commit();
      setDraft('');
    } catch (err) {
      setError('Could not send your message. Please try again.');
      console.error(err);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="relative flex h-[100dvh] flex-col">
      <div aria-hidden="true" className="app-ambient-glow pointer-events-none fixed inset-x-0 top-0 h-56" />

      <header className="relative z-20 mx-auto flex w-full max-w-3xl items-center justify-between gap-2 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="glass-pill inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onViewProfile(otherProfile.userId)}
            className="glass-pill flex h-10 min-w-0 items-center gap-2 rounded-full pr-4 pl-2 text-left"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-tint)] text-[var(--accent-text)]">
              <User className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-bold leading-tight text-[var(--text-primary)]">
                {otherProfile.fullName}
              </span>
              <span className="block truncate text-[10.5px] leading-tight text-[var(--text-secondary)]">
                {otherProfile.role === 'editor' ? 'Video editor' : 'Client'}
              </span>
            </span>
          </button>
        </div>

        <ThemeTogglePill />
      </header>

      <main className="no-scrollbar relative z-10 mx-auto w-full max-w-3xl flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
        {initializing ? (
          <div className="flex items-center justify-center py-24">
            <LoaderCircle className="h-6 w-6 animate-spin text-[var(--accent-blue)]" />
          </div>
        ) : error && messages.length === 0 ? (
          <p className="mx-auto mt-10 max-w-xs rounded-2xl bg-[var(--danger-tint)] px-4 py-3 text-center text-xs font-medium text-[var(--danger-red)]">
            {error}
          </p>
        ) : messages.length === 0 ? (
          <div className="glass-card mx-auto mt-12 max-w-xs rounded-[24px] px-5 py-8 text-center">
            <p className="text-sm font-semibold text-[var(--text-primary)]">Say hello</p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Send the first message to {otherProfile.fullName.split(' ')[0]}.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const mine = msg.senderId === myUid;
            const time = formatShortTime(timestampToDate(msg.createdAt));
            return (
              <div key={msg.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] rounded-[22px] px-4 py-2.5 text-sm leading-relaxed sm:max-w-[70%] ${
                    mine
                      ? 'rounded-br-md bg-[var(--accent-blue)] text-white shadow-sm dark:text-slate-950'
                      : 'glass-card rounded-bl-md text-[var(--text-primary)]'
                  }`}
                >
                  <p className="break-words whitespace-pre-wrap">{msg.body}</p>
                  {time && (
                    <p
                      className={`mt-1 text-[10px] tabular-nums ${
                        mine ? 'text-white/75 dark:text-slate-900/70' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {time}
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </main>

      <footer className="relative z-20 mx-auto w-full max-w-3xl px-4 pt-2 pb-[max(14px,env(safe-area-inset-bottom))]">
        {error && messages.length > 0 && (
          <p className="mb-2 text-center text-xs font-medium text-[var(--danger-red)]">{error}</p>
        )}
        <div className="bottom-dock flex items-center gap-2 rounded-full p-1.5 pl-4">
          <input
            type="text"
            maxLength={LIMITS.MESSAGE_BODY_MAX}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder="Type a message..."
            className="h-10 min-w-0 flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            disabled={sending || !draft.trim() || !conversationReadyId}
            onClick={() => void handleSend()}
            aria-label="Send message"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-blue)] text-white transition-all hover:bg-[var(--accent-blue-hover)] active:scale-90 disabled:opacity-40 dark:text-slate-950"
          >
            {sending ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </div>
      </footer>
    </div>
  );
}
