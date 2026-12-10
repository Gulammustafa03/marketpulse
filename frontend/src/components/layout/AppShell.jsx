import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Users,
  Target,
  Megaphone,
  CheckSquare,
  Bell,
  ShieldCheck,
  Globe,
  Menu,
  X,
  Gem,
  LogOut,
  UserCircle2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocketNotifications } from '../../context/SocketContext';

const ALL_ROLES = ['Admin', 'Sales Manager', 'Sales Representative', 'Marketing Manager'];

const NAV_SECTIONS = [
  {
    label: 'Intelligence',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, badge: 'M7', roles: ALL_ROLES },
      { to: '/companies', label: 'Companies', icon: Building2, badge: 'M2', roles: ALL_ROLES },
      { to: '/contacts', label: 'Contacts', icon: Users, badge: 'M3', roles: ALL_ROLES },
      {
        to: '/leads',
        label: 'Leads Pipeline',
        icon: Target,
        badge: 'M3',
        roles: ['Admin', 'Sales Manager', 'Sales Representative'],
      },
    ],
  },
  {
    label: 'Go-To-Market',
    items: [
      {
        to: '/campaigns',
        label: 'Campaigns',
        icon: Megaphone,
        badge: 'M6',
        roles: ['Admin', 'Marketing Manager', 'Sales Manager'],
      },
      {
        to: '/tasks',
        label: 'Follow-Up Tasks',
        icon: CheckSquare,
        badge: 'M8',
        roles: ['Admin', 'Sales Manager', 'Sales Representative'],
      },
      { to: '/notifications', label: 'Notifications', icon: Bell, badge: 'M8', roles: ALL_ROLES },
    ],
  },
  {
    label: 'Administration',
    items: [
      { to: '/users', label: 'User Management', icon: ShieldCheck, badge: 'M1', roles: ['Admin'] },
      { to: '/profile', label: 'Profile & Security', icon: UserCircle2, badge: 'M1', roles: ALL_ROLES },
      { to: '/erp-demo', label: 'AureliaERP Demo', icon: Globe, badge: 'M4', roles: ALL_ROLES },
    ],
  },
];

export function AppShell({ children, apiStatus }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const { unreadCount } = useSocketNotifications();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#111318] text-[#E6E4DD]">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#B47B2B] text-white shadow-sm">
            <Gem className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-white">MarketPulse</div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-[#9CA3AF]">
              ABM Intelligence
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1 text-gray-400 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Role-Scoped Navigation */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {NAV_SECTIONS.map((section) => {
          const visibleItems = section.items.filter(
            (item) => !user || item.roles.includes(user.role)
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={section.label}>
              <div className="mb-2 px-2.5 font-mono text-[10px] font-medium uppercase tracking-widest text-[#7E8594]">
                {section.label}
              </div>
              <ul className="space-y-1">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === '/'}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                            isActive
                              ? 'bg-white/10 text-white shadow-[inset_2px_0_0_#B47B2B]'
                              : 'text-[#A8AEB9] hover:bg-white/5 hover:text-white'
                          }`
                        }
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0 text-[#C79A52]" />
                          <span>{item.label}</span>
                        </span>
                        <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-[#8E94A0]">
                          {item.to === '/notifications' && unreadCount > 0
                            ? `${unreadCount}`
                            : item.badge}
                        </span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Active User Footer */}
      <div className="border-t border-white/10 p-4">
        {user && (
          <div className="mb-3 rounded-lg bg-white/5 p-3">
            <div className="truncate text-xs font-semibold text-white">{user.name}</div>
            <div className="mt-0.5 truncate font-mono text-[10px] text-[#E3BA78]">{user.role}</div>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-[#D1D5DB] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F6F2] text-[#111318]">
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shrink-0">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E4E1D8] bg-white/90 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#E4E1D8] p-1.5 text-[#111318] hover:bg-[#F0EEE8] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[#5B616E]">
              <span className="font-mono uppercase tracking-wider text-[#B47B2B]">MarketPulse</span>
              <span>/</span>
              <span className="font-medium text-[#111318]">
                {user ? `${user.role} Workspace` : 'Workspace'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/notifications"
              className="relative rounded-lg border border-[#E4E1D8] bg-[#FAF9F6] p-1.5 text-[#111318] hover:border-[#B47B2B]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B47B2B] px-1 font-mono text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
            <div className="flex items-center gap-2 rounded-full border border-[#E4E1D8] bg-[#FAF9F6] px-3 py-1 text-xs">
              <span
                className={`h-2 w-2 rounded-full ${
                  apiStatus?.connected ? 'bg-[#0F766E]' : 'bg-[#B45309]'
                }`}
              />
              <span className="font-mono text-[11px] text-[#3F4450]">
                {apiStatus?.connected ? 'MongoDB Live' : 'Checking API'}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
