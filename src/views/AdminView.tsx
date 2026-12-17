import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Film,
  LoaderCircle,
  LogIn,
  LogOut,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { MediaImage } from '../components/MediaImage';
import { ThemeTogglePill } from '../components/ThemeTogglePill';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { formatShortDate, formatShortTime, timestampToDate } from '../lib/validation';
import type { AccountStatus, AdminStats, AdminUserRow, Profile, UserPrivate } from '../types';

type AdminTab = 'overview' | 'editors' | 'clients';
type StatusFilter = 'all' | AccountStatus;
type SortKey = 'registration' | 'last_login' | 'most_inactive';

const PAGE_SIZE = 10;

export function AdminView({ onExitToApp }: { onExitToApp: () => void }) {
  const { logout } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [rows, setRows] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('registration');
  const [page, setPage] = useState(0);

  const [selectedRow, setSelectedRow] = useState<AdminUserRow | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [profilesSnap, privateSnap] = await Promise.all([
        getDocs(query(collection(db, 'profiles'), limit(200))),
        getDocs(query(collection(db, 'user_private'), limit(200))),
      ]);

      const profileMap = new Map<string, Profile>();
      profilesSnap.docs.forEach((d) => {
        profileMap.set(d.id, { id: d.id, ...(d.data() as Omit<Profile, 'id'>) });
      });

      const privateMap = new Map<string, UserPrivate>();
      privateSnap.docs.forEach((d) => {
        privateMap.set(d.id, d.data() as UserPrivate);
      });

      const now = Date.now();
      const dayMs = 86_400_000;
      const allIds = new Set([...profileMap.keys(), ...privateMap.keys()]);
      const combined: AdminUserRow[] = [];

      allIds.forEach((uid) => {
        const p = profileMap.get(uid);
        const priv = privateMap.get(uid);
        if (!p && !priv) return;

        const createdAt = timestampToDate(p?.createdAt ?? priv?.createdAt);
        const lastLoginAt = timestampToDate(priv?.lastLoginAt);
        const daysSinceLastLogin = lastLoginAt
          ? Math.floor((now - lastLoginAt.getTime()) / dayMs)
          : null;
        const accountStatus: AccountStatus =
          p?.accountStatus ?? priv?.accountStatus ?? 'active';
        const effectiveStatus: AccountStatus =
          accountStatus === 'suspended'
            ? 'suspended'
            : daysSinceLastLogin !== null && daysSinceLastLogin <= 30
              ? 'active'
              : 'inactive';

        combined.push({
          userId: uid,
          fullName: p?.fullName ?? priv?.fullName ?? 'Unnamed user',
          email: priv?.email ?? '—',
          contactNumber: priv?.contactNumber ?? '',
          role: p?.role ?? priv?.role ?? 'client',
          photoUrl: p?.photoUrl ?? '',
          coverPreset: p?.coverPreset ?? 'tidal',
          editingSoftware: p?.editingSoftware ?? '',
          experience: p?.experience ?? '',
          videoNeed: p?.videoNeed ?? '',
          accountStatus,
          effectiveStatus,
          isPublished: p?.isPublished ?? false,
          totalLoginDays: priv?.totalLoginDays ?? 0,
          lastLoginAt,
          createdAt,
          daysSinceLastLogin,
        });
      });

      setRows(combined);
    } catch (err) {
      setLoadError('Could not load accounts. Verify your admin permissions and try again.');
      handleFirestoreError(err, OperationType.LIST, 'user_private');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    setPage(0);
  }, [tab, search, statusFilter, sortBy]);

  const stats: AdminStats = useMemo(() => {
    const now = Date.now();
    const sevenDaysAgo = now - 7 * 86_400_000;
    return {
      totalUsers: rows.length,
      totalEditors: rows.filter((r) => r.role === 'editor').length,
      totalClients: rows.filter((r) => r.role === 'client').length,
      activeUsers: rows.filter((r) => r.effectiveStatus === 'active').length,
      inactiveUsers: rows.filter((r) => r.effectiveStatus === 'inactive').length,
      recentRegistrations: rows.filter(
        (r) => r.createdAt !== null && r.createdAt.getTime() >= sevenDaysAgo,
      ).length,
      recentLogins: rows.filter(
        (r) => r.lastLoginAt !== null && r.lastLoginAt.getTime() >= sevenDaysAgo,
      ).length,
    };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (tab === 'editors' && r.role !== 'editor') return false;
      if (tab === 'clients' && r.role !== 'client') return false;
      if (statusFilter !== 'all' && r.effectiveStatus !== statusFilter) return false;
      if (q && !r.fullName.toLowerCase().includes(q) && !r.email.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'last_login') {
        return (b.lastLoginAt?.getTime() ?? 0) - (a.lastLoginAt?.getTime() ?? 0);
      }
      if (sortBy === 'most_inactive') {
        const da = a.daysSinceLastLogin ?? 999999;
        const dbVal = b.daysSinceLastLogin ?? 999999;
        return dbVal - da;
      }
      return (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0);
    });
    return list;
  }, [rows, search, sortBy, statusFilter, tab]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const handleModeration = async (mode: 'deactivate' | 'reactivate' | 'delete') => {
    if (!selectedRow) return;
    setActionBusy(true);
    setActionError('');
    try {
      const uid = selectedRow.userId;
      const batch = writeBatch(db);
      if (mode === 'delete') {
        const [samplesSnap, favsSnap] = await Promise.all([
          getDocs(query(collection(db, 'profiles', uid, 'samples'), limit(50))),
          getDocs(query(collection(db, 'profiles', uid, 'favorites'), limit(100))),
        ]);
        samplesSnap.docs.forEach((d) => batch.delete(d.ref));
        favsSnap.docs.forEach((d) => batch.delete(d.ref));
        batch.delete(doc(db, 'profiles', uid));
        batch.delete(doc(db, 'user_private', uid));
        await batch.commit();
      } else {
        const nextStatus: AccountStatus = mode === 'deactivate' ? 'suspended' : 'active';
        const nextPublished = mode === 'reactivate';
        batch.update(doc(db, 'profiles', uid), {
          accountStatus: nextStatus,
          isPublished: nextPublished,
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'user_private', uid), {
          accountStatus: nextStatus,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      }
      setSelectedRow(null);
      await loadAll();
    } catch (err) {
      setActionError('Could not complete that action. Please try again.');
      console.error(err);
    } finally {
      setActionBusy(false);
    }
  };

  const tabIndex = tab === 'overview' ? 0 : tab === 'editors' ? 1 : 2;
  const kpis = [
    { icon: Users, label: 'Total users', value: stats.totalUsers },
    { icon: Film, label: 'Editors', value: stats.totalEditors },
    { icon: Briefcase, label: 'Clients', value: stats.totalClients },
    { icon: UserCheck, label: 'Active (30d)', value: stats.activeUsers },
    { icon: UserX, label: 'Inactive', value: stats.inactiveUsers },
    { icon: UserPlus, label: 'New (7d)', value: stats.recentRegistrations },
    { icon: LogIn, label: 'Logged in (7d)', value: stats.recentLogins },
  ];

  return (
    <div className="relative min-h-screen pb-16">
      <div aria-hidden="true" className="app-ambient-glow pointer-events-none fixed inset-x-0 top-0 h-72" />

      <div className="relative z-10 mx-auto w-full max-w-4xl">
        <header className="space-y-3 px-4 pt-[max(14px,env(safe-area-inset-top))] pb-3 sm:px-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={onExitToApp}
                aria-label="Back to marketplace"
                className="glass-pill inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-blue)] text-white dark:text-slate-950">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h1 className="truncate text-base font-bold leading-tight text-[var(--text-primary)]">
                    Admin Dashboard
                  </h1>
                  <p className="truncate text-xs text-[var(--text-secondary)]">
                    REELCONNECT control panel
                  </p>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <ThemeTogglePill />
              <button
                type="button"
                onClick={logout}
                className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap text-[var(--text-secondary)]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          </div>

          <div className="glass-pill relative grid h-11 grid-cols-3 rounded-full p-1">
            <div className="segment-bubble-3" data-index={tabIndex} aria-hidden="true" />
            {(
              [
                ['overview', 'Overview'],
                ['editors', 'Editors'],
                ['clients', 'Clients'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`relative z-10 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                  tab === id
                    ? 'text-[var(--dock-active-text)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        <main className="space-y-4 px-4 pt-2 sm:px-6">
          {tab === 'overview' ? (
            loading ? (
              <div className="flex items-center justify-center py-24">
                <LoaderCircle className="h-6 w-6 animate-spin text-[var(--accent-blue)]" />
              </div>
            ) : loadError ? (
              <p className="rounded-2xl bg-[var(--danger-tint)] px-4 py-3 text-center text-xs font-medium text-[var(--danger-red)]">
                {loadError}
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {kpis.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="glass-card rounded-[24px] p-4">
                    <Icon className="h-5 w-5 text-[var(--accent-blue)]" />
                    <p className="mt-2.5 font-display text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
                      {value}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[var(--text-secondary)]">
                      {label}
                    </p>
                  </div>
                ))}
              </div>
            )
          ) : (
            <>
              <div className="flex items-center gap-2">
                <div className="glass-pill flex h-11 flex-1 items-center gap-2 rounded-full px-4">
                  <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name or email..."
                    className="h-full min-w-0 flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void loadAll()}
                  aria-label="Refresh list"
                  className="glass-pill inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)]"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
                {(
                  [
                    ['all', 'All'],
                    ['active', 'Active'],
                    ['inactive', 'Inactive'],
                    ['suspended', 'Suspended'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setStatusFilter(id)}
                    className={`h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      statusFilter === id
                        ? 'bg-[var(--accent-blue)] text-white dark:text-slate-950'
                        : 'glass-pill text-[var(--text-secondary)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}

                <select
                  aria-label="Sort users"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  className="glass-pill h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold text-[var(--text-primary)] focus:outline-none"
                >
                  <option value="registration">Newest first</option>
                  <option value="last_login">Last login</option>
                  <option value="most_inactive">Longest inactive</option>
                </select>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-20">
                  <LoaderCircle className="h-6 w-6 animate-spin text-[var(--accent-blue)]" />
                </div>
              ) : loadError ? (
                <p className="rounded-2xl bg-[var(--danger-tint)] px-4 py-3 text-center text-xs font-medium text-[var(--danger-red)]">
                  {loadError}
                </p>
              ) : paged.length === 0 ? (
                <div className="glass-card rounded-[24px] py-16 text-center text-sm text-[var(--text-secondary)]">
                  No accounts found.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {paged.map((row) => {
                      const isEditor = row.role === 'editor';
                      const statusColor =
                        row.effectiveStatus === 'active'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : row.effectiveStatus === 'suspended'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-[var(--danger-red)]';
                      return (
                        <article key={row.userId} className="glass-card rounded-[24px] p-4">
                          <div className="flex items-start gap-3">
                            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-[14px]">
                              {row.photoUrl ? (
                                <MediaImage
                                  src={row.photoUrl}
                                  alt={row.fullName}
                                  preset={row.coverPreset}
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center bg-[var(--accent-tint)] text-[var(--accent-text)]">
                                  {isEditor ? (
                                    <Film className="h-5 w-5" />
                                  ) : (
                                    <Briefcase className="h-5 w-5" />
                                  )}
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-baseline justify-between gap-2">
                                <p className="truncate font-display text-sm font-bold text-[var(--text-primary)]">
                                  {row.fullName}
                                </p>
                                <span
                                  className={`shrink-0 text-xs font-semibold capitalize ${statusColor}`}
                                >
                                  {row.effectiveStatus}
                                </span>
                              </div>
                              <p className="truncate text-xs text-[var(--text-secondary)]">
                                {row.email}
                              </p>
                              {isEditor && row.editingSoftware && (
                                <p className="mt-1 truncate text-xs text-[var(--text-muted)]">
                                  Skills: {row.editingSoftware}
                                </p>
                              )}
                            </div>
                          </div>

                          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 rounded-[16px] bg-[var(--surface-subtle)] p-3 text-xs">
                            <div>
                              <dt className="text-[11px] text-[var(--text-muted)]">Registered</dt>
                              <dd className="mt-0.5 tabular-nums text-[var(--text-primary)]">
                                {formatShortDate(row.createdAt)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[11px] text-[var(--text-muted)]">Login days</dt>
                              <dd className="mt-0.5 tabular-nums text-[var(--text-primary)]">
                                {row.totalLoginDays}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[11px] text-[var(--text-muted)]">Last login</dt>
                              <dd className="mt-0.5 tabular-nums text-[var(--text-primary)]">
                                {row.lastLoginAt
                                  ? `${formatShortDate(row.lastLoginAt)}, ${formatShortTime(row.lastLoginAt)}`
                                  : 'Never'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[11px] text-[var(--text-muted)]">
                                Days since login
                              </dt>
                              <dd className="mt-0.5 tabular-nums text-[var(--text-primary)]">
                                {row.daysSinceLastLogin === null
                                  ? '—'
                                  : row.daysSinceLastLogin < 1
                                    ? 'Today'
                                    : String(row.daysSinceLastLogin)}
                              </dd>
                            </div>
                            {!isEditor && row.videoNeed && (
                              <div className="col-span-2">
                                <dt className="text-[11px] text-[var(--text-muted)]">Needs</dt>
                                <dd className="mt-0.5 line-clamp-2 text-[var(--text-primary)]">
                                  {row.videoNeed}
                                </dd>
                              </div>
                            )}
                            {isEditor && row.experience && (
                              <div className="col-span-2">
                                <dt className="text-[11px] text-[var(--text-muted)]">Experience</dt>
                                <dd className="mt-0.5 line-clamp-2 text-[var(--text-primary)]">
                                  {row.experience}
                                </dd>
                              </div>
                            )}
                          </dl>

                          <button
                            type="button"
                            onClick={() => {
                              setActionError('');
                              setSelectedRow(row);
                            }}
                            className="mt-3 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--danger-tint)] text-xs font-semibold text-[var(--danger-red)] transition-transform active:scale-[0.98]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Manage or remove user
                          </button>
                        </article>
                      );
                    })}
                  </div>

                  {pageCount > 1 && (
                    <div className="flex items-center justify-center gap-4 pt-2">
                      <button
                        type="button"
                        disabled={page === 0}
                        onClick={() => setPage((p) => Math.max(0, p - 1))}
                        aria-label="Previous page"
                        className="glass-pill inline-flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-35"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <span className="text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                        Page {page + 1} of {pageCount}
                      </span>
                      <button
                        type="button"
                        disabled={page >= pageCount - 1}
                        onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                        aria-label="Next page"
                        className="glass-pill inline-flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-35"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </main>
      </div>

      {selectedRow && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm account action"
          onClick={() => !actionBusy && setSelectedRow(null)}
          className="glass-viewer fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-in glass-card-strong w-full max-w-sm rounded-[28px] p-5"
          >
            <div className="mb-3 flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <TriangleAlert className="h-5 w-5" />
              <p className="font-display text-sm font-bold">Manage account</p>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              Choose an action for{' '}
              <span className="font-semibold text-[var(--text-primary)]">
                {selectedRow.fullName}
              </span>{' '}
              ({selectedRow.email}).
            </p>

            <div className="mt-4 space-y-2">
              {selectedRow.accountStatus !== 'suspended' && (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void handleModeration('deactivate')}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-amber-600 text-xs font-semibold text-white transition-all hover:bg-amber-500 active:scale-[0.98] disabled:opacity-60"
                >
                  <Ban className="h-4 w-4" />
                  Deactivate (blocks access, reversible)
                </button>
              )}

              {selectedRow.accountStatus === 'suspended' && (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void handleModeration('reactivate')}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--accent-blue)] text-xs font-semibold text-white transition-all hover:bg-[var(--accent-blue-hover)] active:scale-[0.98] disabled:opacity-60 dark:text-slate-950"
                >
                  <RotateCcw className="h-4 w-4" />
                  Restore access
                </button>
              )}

              <button
                type="button"
                disabled={actionBusy}
                onClick={() => void handleModeration('delete')}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-red-600 text-xs font-semibold text-white transition-all hover:bg-red-500 active:scale-[0.98] disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" />
                Permanently remove account
              </button>

              <button
                type="button"
                disabled={actionBusy}
                onClick={() => {
                  setSelectedRow(null);
                  setActionError('');
                }}
                className="glass-pill h-11 w-full rounded-full text-xs font-semibold text-[var(--text-secondary)]"
              >
                Cancel
              </button>
            </div>

            {actionError && (
              <p className="mt-3 rounded-2xl bg-[var(--danger-tint)] px-3.5 py-2.5 text-center text-xs font-medium text-[var(--danger-red)]">
                {actionError}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
