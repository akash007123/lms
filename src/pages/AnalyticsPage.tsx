import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { RootState } from '../app/store';
import { apiRequest } from '../lib/api';
import { PageHeader, StatusText } from '../components/ui/PageHeader';

interface AnalyticsPageProps {
  mode: 'performance' | 'predictive';
}

export function AnalyticsPage({ mode }: AnalyticsPageProps) {
  const theme = useSelector((s: RootState) => s.ui.theme);
  const [aiReport, setAiReport] = useState('');
  const [aiError, setAiError] = useState('');

  const { data } = useQuery({
    queryKey: ['dashboard-summary', 'analytics'],
    queryFn: () =>
      apiRequest<{
        departmentPerformance: Array<{ department: string; gpa: number; attendance: number; students: number }>;
        atRiskStudents: Array<Record<string, unknown>>;
        enrollmentTrend: Array<{ month: string; attendance: number; avgScore: number }>;
      }>('/api/dashboard/summary'),
  });

  const generateMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ output: string }>('/api/ai/studio', {
        method: 'POST',
        body: JSON.stringify({
          contentType: mode === 'predictive' ? 'performance_analysis' : 'management_report',
          topic: mode === 'predictive' ? 'Student Risk Detection & Attendance Recovery' : 'Quarterly Academic Performance Overview',
          subject: 'Institutional Analytics',
          level: 'Executive Leadership',
        }),
      }),
    onSuccess: (res) => {
      setAiError('');
      setAiReport(res.output);
    },
    onError: (err: Error) => {
      setAiError(err.message);
    },
  });

  const gridColor = theme === 'dark' ? '#1E293B' : '#E2E8F0';
  const tickColor = theme === 'dark' ? '#94A3B8' : '#64748B';

  return (
    <div className="space-y-6">
      <PageHeader
        meta={mode === 'predictive' ? 'AI Early-Warning System' : 'Academic Intelligence'}
        title={mode === 'predictive' ? 'AI Predictive Analytics & Risk Insights' : 'Student Performance Analytics'}
        description={
          mode === 'predictive'
            ? 'Identify learners trending below attendance or GPA thresholds and generate grounded intervention plans with Gemini.'
            : 'Departmental grade distributions, attendance benchmarks, and institutional trend comparisons.'
        }
        actions={
          <button
            type="button"
            disabled={generateMutation.isPending}
            onClick={() => generateMutation.mutate()}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {generateMutation.isPending ? 'Generating Brief…' : 'Generate AI Report'}
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
            Attendance by Department (%)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Minimum policy threshold is 75%</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.departmentPerformance || []}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="department" stroke={tickColor} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis domain={[70, 100]} stroke={tickColor} fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#0F172A' : '#FFFFFF',
                    borderColor: gridColor,
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="attendance" name="Attendance %" fill="#0284C7" radius={[4, 4, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Intervention Queue</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Learners flagged by attendance & GPA thresholds</p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(data?.atRiskStudents || []).length === 0 ? (
              <p className="px-5 py-10 text-xs text-slate-500 dark:text-slate-400 text-center">
                All tracked learners are currently within nominal thresholds.
              </p>
            ) : (
              (data?.atRiskStudents || []).map((s) => (
                <div key={String(s.id)} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{String(s.name)}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {String(s.department)} · {String(s.classSection)} · Fee {String(s.feeStatus)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-xs text-slate-900 dark:text-white tabular-nums">
                      {String(s.attendance)}% · GPA {String(s.gpa)}
                    </p>
                    <StatusText value={String(s.riskLevel)} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {aiError && (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300">
          {aiError}
        </div>
      )}

      {aiReport && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Gemini AI Institutional Brief
            </h2>
            <button
              type="button"
              onClick={() => window.print()}
              className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Print Report
            </button>
          </div>
          <div className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
            {aiReport}
          </div>
        </div>
      )}
    </div>
  );
}
