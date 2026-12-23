import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Building2,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import type { RootState } from '../../app/store';
import { clearSession, setInstitutionOverride } from '../../app/authSlice';
import {
  clearToast,
  setNotificationsOpen,
  setSearchOpen,
  setSidebarOpen,
  showToast,
  toggleTheme,
} from '../../app/uiSlice';
import { HUB_TABS, NAV_GROUPS, NAV_ITEMS, SEARCH_MODULES } from '../../config/navigation';
import { getAccessibleNavItems, ROLE_LABELS } from '../../lib/permissions';
import { disconnectSocket } from '../../lib/socket';
import { DynamicIcon } from '../Icon';
import { apiRequest } from '../../lib/api';

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const user = useSelector((s: RootState) => s.auth.user);
  const institutionOverride = useSelector((s: RootState) => s.auth.institutionOverride);
  const { theme, sidebarOpen, notificationsOpen, searchOpen, toast } = useSelector((s: RootState) => s.ui);
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [navSearch, setNavSearch] = useState('');

  const accessibleItems = getAccessibleNavItems(NAV_ITEMS, user?.role);
  const searchableItems = getAccessibleNavItems(SEARCH_MODULES, user?.role);

  function isNavActive(itemPath: string): boolean {
    if (itemPath === '/') return location.pathname === '/';
    if (location.pathname === itemPath || location.pathname.startsWith(`${itemPath}/`)) return true;
    // Highlight parent hub link when on any child tab route
    for (const tabs of Object.values(HUB_TABS)) {
      const hasPrimary = tabs.some((t) => t.path === itemPath);
      const hasCurrent = tabs.some((t) => t.path === location.pathname);
      if (hasPrimary && hasCurrent) return true;
    }
    return false;
  }

  const currentItem =
    searchableItems.find((i) => location.pathname === i.path || (i.path !== '/' && location.pathname.startsWith(`${i.path}/`))) ||
    accessibleItems[0];

  const { data: notifData } = useQuery({
    queryKey: ['entity', 'notifications', 'shell', institutionOverride],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/notifications'),
    enabled: Boolean(user),
  });

  const { data: institutionsData } = useQuery({
    queryKey: ['institutions', 'switcher'],
    queryFn: () => apiRequest<{ items: Array<{ id: string; name: string; code?: string }> }>('/api/institutions'),
    enabled: user?.role === 'super_admin',
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => dispatch(clearToast()), 3600);
    return () => clearTimeout(t);
  }, [toast, dispatch]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  async function handleLogout() {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session regardless
    }
    disconnectSocket();
    queryClient.clear();
    dispatch(clearSession());
    navigate('/login');
  }

  async function handleTenantSwitch(nextId: string) {
    const normalized = nextId === '*' ? null : nextId;
    try {
      await apiRequest('/api/auth/switch-tenant', {
        method: 'POST',
        body: JSON.stringify({ institutionId: nextId }),
      });
      dispatch(setInstitutionOverride(normalized));
      queryClient.invalidateQueries();
      const targetName =
        nextId === '*'
          ? 'All Institutions'
          : institutionsData?.items.find((i) => i.id === nextId)?.name || nextId;
      dispatch(showToast({ message: `Workspace switched to ${targetName}.`, kind: 'info' }));
    } catch (err) {
      dispatch(showToast({ message: (err as Error).message, kind: 'error' }));
    }
  }

  const unreadCount = (notifData?.items || []).filter((n) => !n.read).length;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <NavLink to="/" className="font-display font-bold text-lg tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
          Scholaris
        </NavLink>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Super Admin Tenant Switcher */}
      {user?.role === 'super_admin' && (institutionsData?.items || []).length > 0 && (
        <div className="px-3 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400 px-1 mb-1">
            <Building2 className="w-3 h-3" />
            Active Tenant
          </label>
          <select
            aria-label="Switch active institution tenant"
            value={institutionOverride || '*'}
            onChange={(e) => handleTenantSwitch(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600/30"
          >
            <option value="*">All Institutions</option>
            {(institutionsData?.items || []).map((inst) => (
              <option key={inst.id} value={inst.id}>
                {inst.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => {
          const items = accessibleItems.filter((i) => i.group === group);
          if (items.length === 0) return null;
          const isCollapsed = collapsedGroups[group];
          return (
            <div key={group}>
              <button
                type="button"
                onClick={() =>
                  setCollapsedGroups((prev) => ({ ...prev, [group]: !prev[group] }))
                }
                className="w-full px-2.5 pb-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors cursor-pointer"
              >
                <span>{group}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${isCollapsed ? '-rotate-90' : ''}`}
                />
              </button>
              {!isCollapsed && (
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const active = isNavActive(item.path);
                    return (
                      <li key={item.id}>
                        <NavLink
                          to={item.path}
                          className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-800 dark:text-indigo-300'
                              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                          }`}
                        >
                          <DynamicIcon name={item.icon} className="w-4 h-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center justify-between gap-2 px-2 py-1.5">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{user?.name}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {user ? ROLE_LABELS[user.role] : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            title="Sign out"
            className="p-2 rounded-lg text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      <aside
        className={`no-print hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200 overflow-hidden ${
          sidebarOpen ? 'w-64' : 'w-0'
        }`}
      >
        <div className="w-64 h-full">{sidebarContent}</div>
      </aside>

      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="no-print fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/50"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.18 }}
              className="relative z-10 w-64 max-w-[82vw] h-full"
            >
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth < 1024) setMobileMenuOpen(true);
                else dispatch(setSidebarOpen(!sidebarOpen));
              }}
              aria-label="Toggle navigation sidebar"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 dark:text-slate-500 truncate">{currentItem?.group}</span>
              <span className="text-slate-300 dark:text-slate-700">/</span>
              <span className="font-medium text-slate-900 dark:text-white truncate">{currentItem?.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => dispatch(setSearchOpen(true))}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-slate-300 dark:hover:border-slate-600 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Jump to module…</span>
            </button>

            <button
              type="button"
              onClick={() => dispatch(toggleTheme())}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => dispatch(setNotificationsOpen(!notificationsOpen))}
              aria-label="Toggle notifications"
              className="relative p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-indigo-700 dark:bg-indigo-400" />
              )}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              Switch Role
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Notifications Drawer */}
      <AnimatePresence>
        {notificationsOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => dispatch(setNotificationsOpen(false))}
              className="fixed inset-0 bg-slate-950/40"
            />
            <motion.div
              initial={{ x: 340 }}
              animate={{ x: 0 }}
              exit={{ x: 340 }}
              transition={{ duration: 0.18 }}
              className="relative z-10 w-80 max-w-[92vw] h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col"
            >
              <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Announcements</h2>
                <button
                  type="button"
                  onClick={() => dispatch(setNotificationsOpen(false))}
                  aria-label="Close notifications"
                  className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {(notifData?.items || []).map((n) => (
                  <div key={String(n.id)} className="p-4 space-y-1">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {String(n.category || 'Update')} · {String(n.audience || 'All')}
                    </p>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{String(n.title)}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{String(n.body)}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Module Quick Jump Modal (searches all 51 modules) */}
      <AnimatePresence>
        {searchOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => dispatch(setSearchOpen(false))}
              className="fixed inset-0 bg-slate-950/50"
            />
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="relative z-10 w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden"
            >
              <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  autoFocus
                  type="text"
                  value={navSearch}
                  onChange={(e) => setNavSearch(e.target.value)}
                  placeholder="Search any LMS module, AI tool, or ERP screen…"
                  className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => dispatch(setSearchOpen(false))}
                  aria-label="Close module search"
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto p-2">
                {searchableItems
                  .filter(
                    (i) =>
                      i.label.toLowerCase().includes(navSearch.toLowerCase()) ||
                      i.group.toLowerCase().includes(navSearch.toLowerCase())
                  )
                  .map((item) => (
                    <button
                      key={`${item.id}_${item.path}`}
                      type="button"
                      onClick={() => {
                        navigate(item.path);
                        setNavSearch('');
                        dispatch(setSearchOpen(false));
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <DynamicIcon name={item.icon} className="w-4 h-4 text-indigo-700 dark:text-indigo-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{item.label}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{item.group}</p>
                      </div>
                    </button>
                  ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            role="status"
            className={`no-print fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg border text-xs font-medium shadow-lg ${
              toast.kind === 'error'
                ? 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
                : toast.kind === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-slate-900 dark:bg-white border-slate-800 dark:border-slate-200 text-white dark:text-slate-900'
            }`}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
