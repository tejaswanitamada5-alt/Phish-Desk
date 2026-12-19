import {
  BarChart3,
  ClipboardCheck,
  FilePlus2,
  GraduationCap,
  Link2,
  SearchCheck,
  ShieldAlert,
  Shield,
  X,
} from 'lucide-react';
import { AppView, WorkspaceRole } from '../types';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  role: WorkspaceRole;
  onChangeRole: (role: WorkspaceRole) => void;
  pendingCount: number;
  confirmedCount: number;
  clusterCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: AppView;
  label: string;
  icon: typeof ShieldAlert;
  count?: number;
}

export function Sidebar({
  activeView,
  onSelectView,
  role,
  onChangeRole,
  pendingCount,
  confirmedCount,
  clusterCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const primaryItems: NavItem[] = [
    { id: 'alerts', label: 'Alert Board', icon: ShieldAlert, count: confirmedCount },
    { id: 'report', label: 'Report Message', icon: FilePlus2 },
    { id: 'track', label: 'Track Status', icon: SearchCheck },
    { id: 'clusters', label: 'Link Groups', icon: Link2, count: clusterCount },
  ];

  const workspaceItems: NavItem[] = [
    { id: 'review', label: 'Review Queue', icon: ClipboardCheck, count: pendingCount },
    { id: 'trends', label: 'Trend Dashboard', icon: BarChart3 },
    { id: 'quiz', label: 'Awareness Quiz', icon: GraduationCap },
  ];

  const handleNav = (id: AppView) => {
    onSelectView(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-[#E2E6EC]">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-[#E2E6EC] shrink-0">
        <button
          type="button"
          onClick={() => handleNav('alerts')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 rounded"
        >
          <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#0F172A] text-white shrink-0">
            <Shield className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="font-display text-[17px] font-bold tracking-tight text-[#0F172A] whitespace-nowrap">
            Phish Desk
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-md text-[#475569] hover:bg-[#F1F3F6] hover:text-[#0F172A]"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Main navigation">
        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-[#64748B]">
            Campus Safety
          </p>
          <ul className="space-y-0.5">
            {primaryItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleNav(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#EEF2FF] text-[#1D4ED8]'
                        : 'text-[#334155] hover:bg-[#F1F3F6] hover:text-[#0F172A]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && (
                      <span
                        className={`text-xs font-mono tabular-nums ${
                          isActive ? 'text-[#1D4ED8]' : 'text-[#64748B]'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-[#64748B]">
            Analysis & Training
          </p>
          <ul className="space-y-0.5">
            {workspaceItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleNav(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#EEF2FF] text-[#1D4ED8]'
                        : 'text-[#334155] hover:bg-[#F1F3F6] hover:text-[#0F172A]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && item.count > 0 && (
                      <span
                        className={`text-xs font-mono tabular-nums ${
                          isActive ? 'text-[#1D4ED8]' : 'text-[#B45309] font-semibold'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Role switcher in sidebar footer */}
      <div className="p-4 border-t border-[#E2E6EC] shrink-0">
        <p className="text-[11px] font-medium text-[#64748B] mb-2">Active Workspace Mode</p>
        <div
          className="grid grid-cols-2 gap-1 p-1 bg-[#F1F3F6] rounded-lg"
          role="group"
          aria-label="Workspace mode"
        >
          <button
            type="button"
            onClick={() => onChangeRole('student')}
            className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              role === 'student'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Student
          </button>
          <button
            type="button"
            onClick={() => onChangeRole('reviewer')}
            className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              role === 'reviewer'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Reviewer
          </button>
        </div>
        <p className="mt-2.5 text-[11px] leading-relaxed text-[#64748B]">
          Saved locally in this browser. Switch to Reviewer to issue verdicts.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            className="fixed inset-0 bg-[#0F172A]/40"
            aria-label="Dismiss menu overlay"
            onClick={onCloseMobile}
          />
          <aside className="relative w-64 max-w-[82vw] h-full z-10 shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
