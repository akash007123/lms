import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import { ArrowUpRight } from 'lucide-react';
import type { RootState } from '../app/store';
import { apiRequest } from '../lib/api';
import { ROLE_LABELS } from '../lib/permissions';
import type { DashboardMetric } from '../types';
import { PageHeader, StatusText } from '../components/ui/PageHeader';

interface DashboardSummary {
  role: string;
  activeInstitution?: { id: string; name: string; code?: string };
  metrics: DashboardMetric[];
  enrollmentTrend: Array<{ month: string; attendance: number; avgScore: number; collection: number }>;
  departmentPerformance: Array<{ department: string; gpa: number; attendance: number; students: number }>;
  atRiskStudents: Array<Record<string, unknown>>;
  upcomingEvents: Array<Record<string, unknown>>;
  activeCourses: Array<Record<string, unknown>>;
  recentAttendance: Array<Record<string, unknown>>;
}

export function DashboardPage() {
  const user = useSelector((s: RootState) => s.auth.user);
  const tenantOverride = useSelector((s: RootState) => s.auth.institutionOverride);
  const theme = useSelector((s: RootState) => s.ui.theme);

  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard-summary', user?.role, tenantOverride],
    queryFn: () => apiRequest<DashboardSummary>('/api/dashboard/summary'),
  });

  const gridColor = theme === 'dark' ? '#1E293B' : '#E2E8F0';
  const tickColor = theme === 'dark' ? '#94A3B8' : '#64748B';

  const greetingName = (() => {
    const parts = (user?.name || 'Scholar').trim().split(/\s+/);
    if (parts.length >= 2 && /^(dr\.|prof\.|mr\.|ms\.|mrs\.)$/i.test(parts[0])) {
      return `${parts[0]} ${parts[1]}`;
    }
    return parts[0];
  })();

  return (
    <div className="space-y-6">
      <PageHeader
        meta={`${user ? ROLE_LABELS[user.role] : ''} Workspace · ${data?.activeInstitution?.name || 'Active Institution'}`}
        title={`Welcome back, ${greetingName}`}
        description="Real-time overview of academic progress, attendance health, institutional schedules, and AI-assisted learning tools."
        actions={
          <div className="flex items-center gap-2">
            <Link
              to="/ai-rag"
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              RAG Assistant
            </Link>
            <Link
              to={user?.role === 'student' ? '/ai-tutor' : '/ai-studio'}
              className="px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white whitespace-nowrap"
            >
              {user?.role === 'student' ? 'Open AI Tutor' : 'AI Content Studio'}
            </Link>
          </div>
        }
      />

      {error && (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300">
          {(error as Error).message}
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {(isLoading ? Array.from({ length: 4 }) : data?.metrics || []).map((metric, idx) => {
          const m = metric as DashboardMetric | undefined;
          return (
            <div
              key={idx}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5"
            >
              {isLoading || !m ? (
                <div className="space-y-3 animate-pulse">
                  <div className="h-3 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-7 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-3 w-32 bg-slate-100 dark:bg-slate-800 rounded" />
                </div>
              ) : (
                <>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{m.label}</p>
                  <p className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-900 dark:text-white tabular-nums">
                    {m.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{m.detail}</p>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Attendance & Assessment Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Six-month institutional trajectory (percentage scale)
              </p>
            </div>
          </div>
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.enrollmentTrend || []}>
                <defs>
                  <linearGradient id="attFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3730A3" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#3730A3" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284C7" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#0284C7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" stroke={tickColor} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis domain={[60, 100]} stroke={tickColor} fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#0F172A' : '#FFFFFF',
                    borderColor: gridColor,
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Area type="monotone" dataKey="attendance" name="Attendance %" stroke="#3730A3" strokeWidth={2} fill="url(#attFill)" />
                <Area type="monotone" dataKey="avgScore" name="Avg Score %" stroke="#0284C7" strokeWidth={2} fill="url(#scoreFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Department GPA Comparison
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Current semester mean GPA on 4.0 scale
            </p>
          </div>
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.departmentPerformance || []}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="department" stroke={tickColor} fontSize={11} tickLine={false} axisLine={false} />
                <YAxis domain={[0, 4]} stroke={tickColor} fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#0F172A' : '#FFFFFF',
                    borderColor: gridColor,
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="gpa" name="Mean GPA" fill="#3730A3" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Active Courses Showcase */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Active Courses</h2>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline"
          >
            View catalog <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {(data?.activeCourses || []).map((course) => (
            <Link
              key={String(course.id)}
              to={`/courses/${String(course.id)}`}
              className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
            >
              <div className="aspect-[16/9] overflow-hidden bg-slate-100 dark:bg-slate-800">
                <img
                  src={String(course.banner || '')}
                  alt={String(course.title)}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {String(course.code)} · {String(course.department)}
                  </p>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mt-1 line-clamp-2">
                    {String(course.title)}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {String(course.instructor)}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Progress</span>
                    <span className="font-mono font-medium text-slate-900 dark:text-white tabular-nums">
                      {Number(course.completion || 0)}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-700 dark:bg-indigo-500 rounded-full"
                      style={{ width: `${Number(course.completion || 0)}%` }}
                    />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Bottom Split: Risk Screening / Attendance & Upcoming Events */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                {user?.role === 'student' ? 'Recent Attendance Log' : 'Students Flagged for Review'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {user?.role === 'student'
                  ? 'Daily register entries recorded by faculty'
                  : 'Attendance below 78% or elevated academic risk'}
              </p>
            </div>
            <Link
              to={user?.role === 'student' ? '/attendance' : '/ai-predictive'}
              className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline whitespace-nowrap"
            >
              Inspect
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {user?.role === 'student'
              ? (data?.recentAttendance || []).slice(0, 5).map((row) => (
                  <div key={String(row.id)} className="px-5 py-3 flex items-center justify-between gap-4 text-sm">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">{String(row.classSection)}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {String(row.date)} · {String(row.markedBy)}
                      </p>
                    </div>
                    <StatusText value={String(row.status)} />
                  </div>
                ))
              : (data?.atRiskStudents || []).length === 0 ? (
                  <p className="px-5 py-8 text-xs text-slate-500 dark:text-slate-400 text-center">
                    No students currently flagged as high risk.
                  </p>
                ) : (
                  (data?.atRiskStudents || []).map((stu) => (
                    <div key={String(stu.id)} className="px-5 py-3 flex items-center justify-between gap-4 text-sm">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">{String(stu.name)}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {String(stu.rollNo)} · {String(stu.classSection)} · GPA {String(stu.gpa)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-xs text-slate-900 dark:text-white tabular-nums">
                          {String(stu.attendance)}% att.
                        </p>
                        <StatusText value={String(stu.riskLevel)} />
                      </div>
                    </div>
                  ))
                )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Upcoming Events</h2>
            <Link to="/events" className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline">
              Calendar
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(data?.upcomingEvents || []).map((ev) => (
              <div key={String(ev.id)} className="px-5 py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{String(ev.title)}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {String(ev.category)} · {String(ev.venue)}
                  </p>
                </div>
                <span className="font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums">
                  {String(ev.date)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
