import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BrainCircuit,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Settings as SettingsIcon,
  Ticket as TicketIcon,
  Workflow,
  X,
  type LucideIcon,
} from 'lucide-react';
import { getIntegrations } from '../config';
import { cn, Pill } from './ui';

const NAV: { to: string; label: string; icon: LucideIcon; end?: boolean }[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/chat', label: 'Support Chat', icon: MessageSquare },
  { to: '/tickets', label: 'Tickets', icon: TicketIcon },
  { to: '/insights', label: 'AI Insights', icon: BrainCircuit },
  { to: '/workflows', label: 'Workflows', icon: Workflow },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

function Brand() {
  return (
    <div className="flex items-center gap-2.5 px-5 py-5">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow">
        <MessageSquare className="h-5 w-5" aria-hidden />
      </div>
      <div className="leading-tight">
        <p className="text-base font-semibold text-slate-900">SupportFlow</p>
        <p className="text-xs font-medium text-violet-600">AI Operations</p>
      </div>
    </div>
  );
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex-1 space-y-1 px-3" aria-label="Main">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition',
              isActive
                ? 'bg-gradient-to-r from-blue-50 to-violet-50 text-violet-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
            )
          }
        >
          <Icon className="h-5 w-5" aria-hidden />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const integrations = getIntegrations();
  const required = integrations.filter((i) => i.required);
  const configured = required.filter((i) => i.configured).length;
  const allConfigured = configured === required.length;

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <Brand />
        <SidebarNav />
        <div className="m-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
          MVP demo. Data is stored in this browser (LocalStorage).
        </div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between">
              <Brand />
              <button
                type="button"
                className="mr-3 rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <SidebarNav onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden text-sm text-slate-500 lg:block">AI-Powered Customer Support & Operations</div>
          <NavLink to="/settings" aria-label="Integration status">
            <Pill tone={allConfigured ? 'green' : 'amber'}>
              <span className={cn('h-1.5 w-1.5 rounded-full', allConfigured ? 'bg-emerald-500' : 'bg-amber-500')} />
              {allConfigured ? 'n8n webhooks configured' : `Demo mode · ${configured}/${required.length} webhooks`}
            </Pill>
          </NavLink>
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
