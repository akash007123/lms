import { NavLink, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from '../../app/store';
import type { UserRole } from '../../types';

export interface HubTab {
  label: string;
  path: string;
  roles?: UserRole[];
}

interface HubTabsProps {
  tabs: HubTab[];
}

export function HubTabs({ tabs }: HubTabsProps) {
  const role = useSelector((s: RootState) => s.auth.user?.role);
  const location = useLocation();
  const visible = tabs.filter((t) => !t.roles || (role && t.roles.includes(role)));
  if (visible.length <= 1) return null;

  return (
    <div className="no-print border-b border-slate-200 dark:border-slate-800 mb-6 -mt-2 overflow-x-auto">
      <nav aria-label="Section tabs" className="flex items-center gap-1 min-w-max">
        {visible.map((tab) => {
          const active =
            location.pathname === tab.path ||
            (tab.path !== '/' && location.pathname.startsWith(`${tab.path}/`));
          return (
            <NavLink
              key={tab.path}
              to={tab.path}
              className={`px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                active
                  ? 'border-indigo-700 dark:border-indigo-400 text-indigo-800 dark:text-indigo-300'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {tab.label}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
