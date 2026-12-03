import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { challansApi } from '../api/challans';
import {
  LayoutDashboard,
  BarChart3,
  Car,
  AlertTriangle,
  Receipt,
  Users,
  Sliders,
  FileText,
  Sparkles,
  Bot,
  LogOut,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { openAiCopilot } from './ai/AiChatbotWidget';

const NAV_GROUPS = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/reports', label: 'Reports', icon: BarChart3, adminOnly: true },
    ],
  },
  {
    id: 'records',
    label: 'Records',
    items: [
      { to: '/vehicles', label: 'Vehicles', icon: Car },
      { to: '/violations', label: 'Violations', icon: AlertTriangle },
      { to: '/challans', label: 'Challans', icon: Receipt, showUnpaidBadge: true },
    ],
  },
  {
    id: 'administration',
    label: 'Administration',
    adminOnly: true,
    items: [
      { to: '/officers', label: 'Officers', icon: Users },
      { to: '/fines', label: 'Fines Schedule', icon: Sliders },
      { to: '/audit', label: 'Audit Trail', icon: FileText },
      { to: '/ai-insights', label: 'AI Insights', icon: Sparkles },
    ],
  },
];

export function Sidebar({ mobileOpen = false, onCloseMobile }) {
  const { isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [unpaidCount, setUnpaidCount] = useState(0);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    challansApi
      .list({ pageSize: 1 }, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted && res?.counts?.unpaid !== undefined) {
          setUnpaidCount(res.counts.unpaid);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItemClass = ({ isActive }) =>
    `group relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
      isActive
        ? 'bg-navy-800 text-white font-semibold'
        : 'text-slate-300 hover:text-white hover:bg-navy-800/60'
    }`;

  const sidebarWidth = collapsed ? 'w-20' : 'w-64';

  const content = (
    <div
      className={`flex flex-col h-full bg-navy-900 text-slate-100 ${sidebarWidth} border-r border-navy-800 transition-all duration-300 select-none`}
    >
      <div className="flex items-center justify-between p-4 sm:p-5 border-b border-navy-800">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-amber-400 text-navy-900 flex items-center justify-center font-bold text-xl shadow-md shrink-0">
            TMS
          </div>
          {!collapsed && (
            <div className="truncate">
              <h1 className="text-base font-bold text-white tracking-tight leading-tight">
                TMS AI
              </h1>
              <p className="text-xs text-amber-400 font-medium">Intelligent Console</p>
            </div>
          )}
        </div>

        {mobileOpen ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="p-1.5 text-slate-400 hover:text-white rounded-lg md:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden md:flex p-1.5 text-slate-400 hover:text-white hover:bg-navy-800 rounded-lg transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {NAV_GROUPS.filter((group) => !group.adminOnly || isAdmin).map((group) => {
          const visibleItems = group.items.filter((item) => !item.adminOnly || isAdmin);
          return (
            <div key={group.id} className="space-y-1">
              {!collapsed && (
                <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  {group.label}
                </p>
              )}
              {visibleItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onCloseMobile}
                    className={navItemClass}
                    title={item.label}
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-amber-400 rounded-r" />
                        )}
                        <Icon
                          className={`w-5 h-5 shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-400'}`}
                        />
                        {!collapsed &&
                          (item.showUnpaidBadge ? (
                            <span className="flex-1 flex items-center justify-between">
                              <span>{item.label}</span>
                              {unpaidCount > 0 && (
                                <span className="px-2 py-0.5 text-xs font-bold bg-rose-500 text-white rounded-full">
                                  {unpaidCount}
                                </span>
                              )}
                            </span>
                          ) : (
                            <span>{item.label}</span>
                          ))}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </div>

      <div className="p-3 border-t border-navy-800 space-y-1.5">
        <button
          type="button"
          onClick={() => {
            onCloseMobile?.();
            openAiCopilot();
          }}
          aria-label="Open AI Copilot"
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-amber-400/15 text-amber-300 hover:bg-amber-400/25 hover:text-amber-200 transition"
        >
          <Bot className="w-5 h-5 text-amber-400 shrink-0" />
          {!collapsed && <span>AI Copilot Chat</span>}
        </button>

        <button
          type="button"
          onClick={handleLogout}
          aria-label="Sign out"
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-navy-800 transition"
        >
          <LogOut className="w-5 h-5 text-rose-400 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:flex flex-col shrink-0 h-screen sticky top-0 z-30">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <button
            type="button"
            aria-label="Close navigation overlay"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
          />
          <div className="relative z-10">{content}</div>
        </div>
      )}
    </>
  );
}
