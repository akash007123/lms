import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCheck } from 'lucide-react';
import type { RootState } from '../app/store';
import { showToast } from '../app/uiSlice';
import { apiRequest } from '../lib/api';
import { canEditCollection } from '../lib/permissions';
import { PageHeader } from '../components/ui/PageHeader';
import { AttendanceModule } from '../config/crudModules';

type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused';
const STATUSES: AttendanceStatus[] = ['Present', 'Absent', 'Late', 'Excused'];

export function AttendancePage() {
  const user = useSelector((s: RootState) => s.auth.user);
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const canMark = canEditCollection(user?.role, 'attendance');

  const [view, setView] = useState<'rollcall' | 'log'>(canMark ? 'rollcall' : 'log');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [section, setSection] = useState('CS-2026-A');
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({});

  const { data: studentsData } = useQuery({
    queryKey: ['entity', 'students'],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/students'),
    enabled: canMark,
  });

  const { data: attendanceData } = useQuery({
    queryKey: ['entity', 'attendance'],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/attendance'),
  });

  const students = studentsData?.items || [];
  const sections = Array.from(new Set(students.map((s) => String(s.classSection || '')).filter(Boolean)));
  const activeSection = sections.includes(section) ? section : sections[0] || section;
  const roster = students.filter((s) => String(s.classSection) === activeSection);

  // Sync existing marks when date or section changes
  useEffect(() => {
    const existing = (attendanceData?.items || []).filter(
      (a) => String(a.date) === date && String(a.classSection) === activeSection
    );
    const next: Record<string, AttendanceStatus> = {};
    for (const st of roster) {
      const match = existing.find((e) => String(e.rollNo) === String(st.rollNo));
      next[String(st.rollNo)] = (match?.status as AttendanceStatus) || 'Present';
    }
    setMarks(next);
  }, [date, activeSection, attendanceData?.items, roster.length]);

  const bulkSaveMutation = useMutation({
    mutationFn: () =>
      apiRequest('/api/attendance/bulk', {
        method: 'POST',
        body: JSON.stringify({
          date,
          classSection: activeSection,
          records: roster.map((s) => ({
            rollNo: String(s.rollNo),
            studentName: String(s.name),
            status: marks[String(s.rollNo)] || 'Present',
          })),
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'attendance'] });
      dispatch(showToast({ message: `Saved roll-call for ${activeSection} (${date}).`, kind: 'success' }));
    },
    onError: (err: Error) => dispatch(showToast({ message: err.message, kind: 'error' })),
  });

  function markAll(status: AttendanceStatus) {
    const next: Record<string, AttendanceStatus> = {};
    for (const s of roster) next[String(s.rollNo)] = status;
    setMarks(next);
  }

  const presentCount = roster.filter((s) => (marks[String(s.rollNo)] || 'Present') === 'Present').length;
  const absentCount = roster.filter((s) => marks[String(s.rollNo)] === 'Absent').length;
  const lateCount = roster.filter((s) => marks[String(s.rollNo)] === 'Late').length;

  return (
    <div className="space-y-6">
      {canMark && (
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setView('rollcall')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
              view === 'rollcall'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Daily Roll-Call
          </button>
          <button
            type="button"
            onClick={() => setView('log')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
              view === 'log'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Attendance Log
          </button>
        </div>
      )}

      {view === 'rollcall' && canMark ? (
        <div className="space-y-6">
          <PageHeader
            meta="Interactive Register"
            title="Bulk Attendance Roll-Call"
            description="Select a date and class section to mark Present, Absent, Late, or Excused for the entire cohort in one step."
            actions={
              <button
                type="button"
                disabled={roster.length === 0 || bulkSaveMutation.isPending}
                onClick={() => bulkSaveMutation.mutate()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                {bulkSaveMutation.isPending ? 'Saving…' : 'Save Roll-Call'}
              </button>
            }
          />

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Class Section</label>
                <select
                  value={activeSection}
                  onChange={(e) => setSection(e.target.value)}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                >
                  {sections.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 pb-2 tabular-nums">
                {presentCount} Present · {lateCount} Late · {absentCount} Absent
              </div>
            </div>
            <button
              type="button"
              onClick={() => markAll('Present')}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Mark All Present
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {roster.length === 0 ? (
              <p className="p-6 text-sm text-slate-500 dark:text-slate-400">No students found in {activeSection}.</p>
            ) : (
              roster.map((st) => {
                const roll = String(st.rollNo);
                const current = marks[roll] || 'Present';
                return (
                  <div
                    key={roll}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{String(st.name)}</p>
                      <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        {roll} · Term avg {String(st.attendance)}%
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {STATUSES.map((s) => {
                        const active = current === s;
                        const activeClass =
                          s === 'Present'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : s === 'Absent'
                              ? 'bg-red-600 text-white border-red-600'
                              : s === 'Late'
                                ? 'bg-amber-600 text-white border-amber-600'
                                : 'bg-indigo-700 text-white border-indigo-700';
                        return (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setMarks((prev) => ({ ...prev, [roll]: s }))}
                            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                              active
                                ? activeClass
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <AttendanceModule />
      )}
    </div>
  );
}
