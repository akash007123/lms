import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { Award, Printer, X } from 'lucide-react';
import type { RootState } from '../app/store';
import { apiRequest } from '../lib/api';
import { PageHeader } from '../components/ui/PageHeader';

interface ReportCardPageProps {
  mode: 'report-card' | 'certificates';
}

export function ReportCardPage({ mode }: ReportCardPageProps) {
  const user = useSelector((s: RootState) => s.auth.user);
  const tenantOverride = useSelector((s: RootState) => s.auth.institutionOverride);
  const canIssue = Boolean(user && ['super_admin', 'admin', 'principal'].includes(user.role));
  const queryClient = useQueryClient();

  const { data: summary } = useQuery({
    queryKey: ['dashboard-summary', user?.role, tenantOverride],
    queryFn: () => apiRequest<{ activeInstitution?: { id: string; name: string; code?: string } }>('/api/dashboard/summary'),
  });

  const { data: resultsData } = useQuery({
    queryKey: ['entity', 'results', 'report', tenantOverride],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/results'),
    enabled: mode === 'report-card',
  });

  const { data: certData } = useQuery({
    queryKey: ['entity', 'certificates', 'view', tenantOverride],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/certificates'),
    enabled: mode === 'certificates',
  });

  const [issueOpen, setIssueOpen] = useState(false);
  const [certForm, setCertForm] = useState({
    title: 'Academic Excellence Honor',
    recipient: '',
    category: 'Academic Honors',
    issueDate: new Date().toISOString().slice(0, 10),
  });

  const issueMutation = useMutation({
    mutationFn: () =>
      apiRequest('/api/entities/certificates', {
        method: 'POST',
        body: JSON.stringify({
          title: certForm.title.trim(),
          recipient: certForm.recipient.trim(),
          category: certForm.category.trim(),
          issueDate: certForm.issueDate,
          certNo: `CERT-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
          status: 'Issued',
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'certificates'] });
      setIssueOpen(false);
      setCertForm({
        title: 'Academic Excellence Honor',
        recipient: '',
        category: 'Academic Honors',
        issueDate: new Date().toISOString().slice(0, 10),
      });
    },
  });

  const institutionName = summary?.activeInstitution?.name || 'Active Institution';
  const students = Array.from(new Set((resultsData?.items || []).map((r) => String(r.studentName))));
  const [selectedStudent, setSelectedStudent] = useState<string>('');
  const activeStudent = selectedStudent && students.includes(selectedStudent) ? selectedStudent : students[0] || user?.name || 'Student';
  const studentRows = (resultsData?.items || []).filter((r) => String(r.studentName) === activeStudent);

  const avgGpa = studentRows.length
    ? (studentRows.reduce((a, r) => a + Number(r.gpaPoints || 0), 0) / studentRows.length).toFixed(2)
    : '0.00';

  if (mode === 'certificates') {
    return (
      <div className="space-y-6">
        <PageHeader
          meta={`Verified Credentials · ${institutionName}`}
          title="Certificate Management"
          description="Issue, preview, and print official academic honors, completion records, and fellowship awards."
          actions={
            <div className="no-print flex items-center gap-2">
              {canIssue && (
                <button
                  type="button"
                  onClick={() => setIssueOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Award className="w-3.5 h-3.5" />
                  Issue Certificate
                </button>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Certificates
              </button>
            </div>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {(certData?.items || []).length === 0 ? (
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-xs text-slate-500 dark:text-slate-400">
              No certificates issued yet for {institutionName}.
            </div>
          ) : (
            (certData?.items || []).map((cert) => (
              <div
                key={String(cert.id)}
                className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-8 flex flex-col justify-between gap-8"
              >
                <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <p className="text-xs font-medium text-indigo-700 dark:text-indigo-400">
                    {institutionName} · {String(cert.category)}
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                    {String(cert.title)}
                  </h2>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Presented to</p>
                  <p className="font-display text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
                    {String(cert.recipient)}
                  </p>
                </div>
                <div className="flex items-end justify-between text-xs text-slate-500 dark:text-slate-400 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <span className="font-mono">{String(cert.certNo)}</span>
                  <span className="tabular-nums">Issued {String(cert.issueDate)}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {issueOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Issue Certificate</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{institutionName}</p>
                </div>
                <button type="button" onClick={() => setIssueOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (certForm.title.trim() && certForm.recipient.trim()) issueMutation.mutate();
                }}
                className="p-5 space-y-4 text-xs"
              >
                <label className="block space-y-1">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Recipient Name</span>
                  <input
                    required
                    value={certForm.recipient}
                    onChange={(e) => setCertForm((p) => ({ ...p, recipient: e.target.value }))}
                    placeholder="e.g., Olivia Grant"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Certificate Title</span>
                  <input
                    required
                    value={certForm.title}
                    onChange={(e) => setCertForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g., Dean's Honor Roll Distinction"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Category</span>
                    <select
                      value={certForm.category}
                      onChange={(e) => setCertForm((p) => ({ ...p, category: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    >
                      <option value="Academic Honors">Academic Honors</option>
                      <option value="Course Completion">Course Completion</option>
                      <option value="Research Fellowship">Research Fellowship</option>
                      <option value="Leadership Award">Leadership Award</option>
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Issue Date</span>
                    <input
                      type="date"
                      required
                      value={certForm.issueDate}
                      onChange={(e) => setCertForm((p) => ({ ...p, issueDate: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </label>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setIssueOpen(false)} className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer">
                    Cancel
                  </button>
                  <button type="submit" disabled={issueMutation.isPending} className="px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-medium disabled:opacity-50 cursor-pointer">
                    {issueMutation.isPending ? 'Issuing…' : 'Issue Credential'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        meta={`Official Transcripts · ${institutionName}`}
        title="Report Card Generation"
        description="Generate clean, printable academic report cards computed directly from published exam and assignment scores."
        actions={
          <div className="no-print flex items-center gap-2">
            {students.length > 0 && (
              <select
                value={activeStudent}
                onChange={(e) => setSelectedStudent(e.target.value)}
                aria-label="Select student report card"
                className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {students.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Report Card
            </button>
          </div>
        }
      />

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 max-w-3xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div>
            <p className="font-display font-bold text-lg text-slate-900 dark:text-white">Scholaris Academic Transcript</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{institutionName} · Winter Semester 2026–2027</p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{activeStudent}</p>
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {String(studentRows[0]?.rollNo || '—')}
            </p>
          </div>
        </div>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500">
              <th className="py-2.5">Course</th>
              <th className="py-2.5">Assessment</th>
              <th className="py-2.5 text-right">Score</th>
              <th className="py-2.5 text-right">Grade</th>
              <th className="py-2.5 text-right">GPA Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {studentRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  No published assessment records found for this student.
                </td>
              </tr>
            ) : (
              studentRows.map((row) => (
                <tr key={String(row.id)}>
                  <td className="py-3 font-mono text-xs">{String(row.course)}</td>
                  <td className="py-3">{String(row.exam)}</td>
                  <td className="py-3 text-right font-mono tabular-nums">
                    {String(row.score)} / {String(row.maxScore)}
                  </td>
                  <td className="py-3 text-right font-semibold">{String(row.grade)}</td>
                  <td className="py-3 text-right font-mono tabular-nums">{Number(row.gpaPoints || 0).toFixed(1)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">Verified Institutional Record · 4.0 Scale</span>
          <span className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums">
            Term GPA: {avgGpa}
          </span>
        </div>
      </div>
    </div>
  );
}
