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
  LogOut,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export function Sidebar({ mobileOpen = false, onCloseMobile }) {
  const { isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [unpaidCount, setUnpaidCount] = useState(0);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    let mounted = true;
    challansApi
      .list({ pageSize: 1 })
      .then((res) => {
        if (mounted && res?.counts?.unpaid !== undefined) {
          setUnpaidCount(res.counts.unpaid);
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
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
    <div className={`flex flex-col h-full bg-navy-900 text-slate-100 ${sidebarWidth} border-r border-navy-800 transition-all duration-300 select-none`}>
      {/* Brand Header */}
      <div className="flex items-center justify-between p-4 sm:p-5 border-b border-navy-800">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-amber-400 text-navy-900 flex items-center justify-center font-bold text-xl shadow-md shrink-0">
            TMS
          </div>
          {!collapsed && (
            <div className="truncate">
              <h1 className="text-base font-bold text-white tracking-tight leading-tight">TMS</h1>
              <p className="text-xs text-slate-400 font-medium">Traffic Console</p>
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

      {/* Nav Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {/* 1. Overview */}
        <div className="space-y-1">
          {!collapsed && (
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Overview
            </p>
          )}
          <NavLink to="/dashboard" onClick={onCloseMobile} className={navItemClass} title="Dashboard">
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-amber-400 rounded-r" />
                )}
                <LayoutDashboard className={`w-5 h-5 shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                {!collapsed && <span>Dashboard</span>}
              </>
            )}
          </NavLink>

          {isAdmin && (
            <NavLink to="/reports" onClick={onCloseMobile} className={navItemClass} title="Reports">
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-amber-400 rounded-r" />
                  )}
                  <BarChart3 className={`w-5 h-5 shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                  {!collapsed && <span>Reports</span>}
                </>
              )}
            </NavLink>
          )}
        </div>

        {/* 2. Records */}
        <div className="space-y-1">
          {!collapsed && (
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Records
            </p>
          )}
          <NavLink to="/vehicles" onClick={onCloseMobile} className={navItemClass} title="Vehicles">
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-amber-400 rounded-r" />
                )}
                <Car className={`w-5 h-5 shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                {!collapsed && <span>Vehicles</span>}
              </>
            )}
          </NavLink>

          <NavLink to="/violations" onClick={onCloseMobile} className={navItemClass} title="Violations">
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-amber-400 rounded-r" />
                )}
                <AlertTriangle className={`w-5 h-5 shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                {!collapsed && <span>Violations</span>}
              </>
            )}
          </NavLink>

          <NavLink to="/challans" onClick={onCloseMobile} className={navItemClass} title="Challans">
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-amber-400 rounded-r" />
                )}
                <Receipt className={`w-5 h-5 shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                {!collapsed && (
                  <span className="flex-1 flex items-center justify-between">
                    <span>Challans</span>
                    {unpaidCount > 0 && (
                      <span className="px-2 py-0.5 text-xs font-bold bg-rose-500 text-white rounded-full">
                        {unpaidCount}
                      </span>
                    )}
                  </span>
                )}
              </>
            )}
          </NavLink>
        </div>

        {/* 3. Administration (Admin only) */}
        {isAdmin && (
          <div className="space-y-1">
            {!collapsed && (
              <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Administration
              </p>
            )}
            <NavLink to="/officers" onClick={onCloseMobile} className={navItemClass} title="Officers">
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-amber-400 rounded-r" />
                  )}
                  <Users className={`w-5 h-5 shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                  {!collapsed && <span>Officers</span>}
                </>
              )}
            </NavLink>

            <NavLink to="/fines" onClick={onCloseMobile} className={navItemClass} title="Fines Schedule">
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-amber-400 rounded-r" />
                  )}
                  <Sliders className={`w-5 h-5 shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                  {!collapsed && <span>Fines Schedule</span>}
                </>
              )}
            </NavLink>

            <NavLink to="/audit" onClick={onCloseMobile} className={navItemClass} title="Audit Trail">
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-amber-400 rounded-r" />
                  )}
                  <FileText className={`w-5 h-5 shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                  {!collapsed && <span>Audit Trail</span>}
                </>
              )}
            </NavLink>
          </div>
        )}
      </div>

      {/* Footer Profile & Logout */}
      <div className="p-3 border-t border-navy-800">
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
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col shrink-0 h-screen sticky top-0 z-30">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
          />
          <div className="relative z-10">{content}</div>
        </div>
      )}
    </>
  );
}
