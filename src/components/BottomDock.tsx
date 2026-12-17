import { Briefcase, Film, MessageCircle, Search } from 'lucide-react';
import type { DashboardTab } from '../types';

const TABS: { id: DashboardTab; label: string; icon: typeof Film }[] = [
  { id: 'editors', label: 'Editors', icon: Film },
  { id: 'clients', label: 'Clients', icon: Briefcase },
  { id: 'chats', label: 'Chats', icon: MessageCircle },
  { id: 'search', label: 'Search', icon: Search },
];

export function BottomDock({
  activeTab,
  onSelect,
}: {
  activeTab: DashboardTab;
  onSelect: (tab: DashboardTab) => void;
}) {
  const activeIdx = Math.max(
    0,
    TABS.findIndex((t) => t.id === activeTab),
  );

  return (
    <nav
      aria-label="Primary navigation"
      data-index={activeIdx}
      className="bottom-dock fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-1/2 z-30 grid h-[68px] w-[calc(100%-28px)] max-w-[492px] -translate-x-1/2 grid-cols-4 rounded-full p-1.5"
    >
      <div className="dock-active-bubble" aria-hidden="true" />
      {TABS.map(({ id, label, icon: Icon }) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            aria-current={isActive ? 'page' : undefined}
            className={`relative z-10 flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-transform duration-300 ease-[var(--spring-jelly)] active:scale-90 ${
              isActive
                ? 'text-[var(--dock-active-text)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Icon className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.3 : 1.9} />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
