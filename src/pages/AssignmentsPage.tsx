import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { CheckCircle2, ClipboardList, ExternalLink, FileCheck2, Plus, Send, X } from 'lucide-react';
import type { RootState } from '../app/store';
import { apiRequest } from '../lib/api';
import { PageHeader, StatusText } from '../components/ui/PageHeader';
import { AssignmentsModule } from '../config/crudModules';

interface AssignmentItem {
  id: string;
  title: string;
  course: string;
  dueDate: string;
  maxMarks?: number;
  submitted?: number;
  totalStudents?: number;
  instructions?: string;
  status: string;
}

interface SubmissionItem {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  course: string;
  studentId: string;
  studentName: string;
  responseText: string;
  attachmentUrl?: string;
  maxScore: number;
  score: number | null;
  grade?: string;
  feedback?: string;
  gradedBy?: string;
  status: string;
  submittedAt: string;
}

export function AssignmentsPage() {
  const user = useSelector((s: RootState) => s.auth.user);
  const tenantOverride = useSelector((s: RootState) => s.auth.institutionOverride);
  const isStaff = Boolean(user && ['super_admin', 'admin', 'principal', 'teacher'].includes(user.role));
  const queryClient = useQueryClient();

  const [view, setView] = useState<'board' | 'table'>('board');
  const [submitTarget, setSubmitTarget] = useState<AssignmentItem | null>(null);
  const [responseText, setResponseText] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [reviewTarget, setReviewTarget] = useState<AssignmentItem | null>(null);
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, { score: string; feedback: string }>>({});
  const [createOpen, setCreateOpen] = useState(false);
  const [newAssignment, setNewAssignment] = useState({
    title: '',
    course: '',
    dueDate: new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10),
    maxMarks: 100,
    instructions: '',
  });
  const [feedbackBanner, setFeedbackBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const { data: assignmentsData, isLoading } = useQuery({
    queryKey: ['entity', 'assignments', tenantOverride],
    queryFn: () => apiRequest<{ items: AssignmentItem[] }>('/api/entities/assignments'),
  });

  const { data: submissionsData } = useQuery({
    queryKey: ['entity', 'submissions', tenantOverride],
    queryFn: () => apiRequest<{ items: SubmissionItem[] }>('/api/entities/submissions'),
  });

  const submitMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { responseText: string; attachmentUrl: string } }) =>
      apiRequest<SubmissionItem>(`/api/assignments/${id}/submit`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'submissions'] });
      queryClient.invalidateQueries({ queryKey: ['entity', 'assignments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      setFeedbackBanner({ kind: 'ok', text: 'Your work has been submitted and recorded.' });
      setSubmitTarget(null);
      setResponseText('');
      setAttachmentUrl('');
    },
    onError: (err: Error) => {
      setFeedbackBanner({ kind: 'err', text: err.message });
    },
  });

  const gradeMutation = useMutation({
    mutationFn: ({ id, score, feedback }: { id: string; score: number; feedback: string }) =>
      apiRequest<SubmissionItem>(`/api/submissions/${id}/grade`, {
        method: 'POST',
        body: JSON.stringify({ score, feedback }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'submissions'] });
      queryClient.invalidateQueries({ queryKey: ['entity', 'results'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      setFeedbackBanner({ kind: 'ok', text: 'Grade saved and synced to official results.' });
    },
    onError: (err: Error) => {
      setFeedbackBanner({ kind: 'err', text: err.message });
    },
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest<AssignmentItem>('/api/entities/assignments', {
        method: 'POST',
        body: JSON.stringify({
          title: newAssignment.title.trim(),
          course: newAssignment.course.trim() || 'GENERAL',
          dueDate: newAssignment.dueDate,
          maxMarks: Number(newAssignment.maxMarks) || 100,
          instructions: newAssignment.instructions.trim(),
          submitted: 0,
          totalStudents: 32,
          status: 'Open',
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'assignments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      setCreateOpen(false);
      setNewAssignment({
        title: '',
        course: '',
        dueDate: new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10),
        maxMarks: 100,
        instructions: '',
      });
      setFeedbackBanner({ kind: 'ok', text: 'Assignment published to the board.' });
    },
    onError: (err: Error) => {
      setFeedbackBanner({ kind: 'err', text: err.message });
    },
  });

  const assignments = assignmentsData?.items || [];
  const submissions = submissionsData?.items || [];

  const mySubmissionByAssignment = new Map<string, SubmissionItem>();
  const submissionsByAssignment = new Map<string, SubmissionItem[]>();
  for (const sub of submissions) {
    if (user && sub.studentId === user.id) {
      mySubmissionByAssignment.set(sub.assignmentId, sub);
    }
    const list = submissionsByAssignment.get(sub.assignmentId) || [];
    list.push(sub);
    submissionsByAssignment.set(sub.assignmentId, list);
  }

  function openSubmitModal(assignment: AssignmentItem) {
    const existing = mySubmissionByAssignment.get(assignment.id);
    setResponseText(existing?.responseText || '');
    setAttachmentUrl(existing?.attachmentUrl || '');
    setSubmitTarget(assignment);
    setFeedbackBanner(null);
  }

  function openReviewModal(assignment: AssignmentItem) {
    const list = submissionsByAssignment.get(assignment.id) || [];
    const nextDrafts: Record<string, { score: string; feedback: string }> = {};
    for (const s of list) {
      nextDrafts[s.id] = {
        score: s.score != null ? String(s.score) : '',
        feedback: s.feedback || '',
      };
    }
    setGradeDrafts(nextDrafts);
    setReviewTarget(assignment);
    setFeedbackBanner(null);
  }

  const totalOpen = assignments.filter((a) => a.status !== 'Completed' && a.status !== 'Closed').length;
  const totalGraded = submissions.filter((s) => s.status === 'Graded').length;
  const totalPendingReview = submissions.filter((s) => s.status === 'Submitted' || s.status === 'Resubmitted').length;

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Coursework & Grading"
        title="Assignments & Submissions"
        description={
          isStaff
            ? 'Publish coursework, review incoming student submissions, and post grades directly into official transcripts.'
            : 'Track active deadlines, submit written responses or links, and review faculty feedback.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setView('board')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  view === 'board'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Interactive Board
              </button>
              <button
                type="button"
                onClick={() => setView('table')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  view === 'table'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Assignments Table
              </button>
            </div>
            {isStaff && view === 'board' && (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Assignment
              </button>
            )}
          </div>
        }
      />

      {feedbackBanner && (
        <div
          className={`px-4 py-3 rounded-lg border text-xs flex items-center justify-between gap-3 ${
            feedbackBanner.kind === 'ok'
              ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
              : 'border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
          }`}
        >
          <span>{feedbackBanner.text}</span>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="text-current opacity-70 hover:opacity-100 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {view === 'table' ? (
        <AssignmentsModule />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Open Assignments</p>
              <p className="mt-1 font-display text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {totalOpen}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isStaff ? 'Awaiting Review' : 'My Submitted Work'}
              </p>
              <p className="mt-1 font-display text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {isStaff ? totalPendingReview : submissions.length}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Graded Submissions</p>
              <p className="mt-1 font-display text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {totalGraded}
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <div key={i} className="h-44 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
              ))}
            </div>
          ) : assignments.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
              <ClipboardList className="w-8 h-8 mx-auto text-slate-400" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">No assignments posted yet</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isStaff ? 'Use Create Assignment to publish coursework for this institution.' : 'Check back once your instructor publishes coursework.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {assignments.map((assignment) => {
                const mine = mySubmissionByAssignment.get(assignment.id);
                const allSubs = submissionsByAssignment.get(assignment.id) || [];
                const pendingCount = allSubs.filter((s) => s.status !== 'Graded').length;
                const maxMarks = Number(assignment.maxMarks || 100);

                return (
                  <article
                    key={assignment.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="font-mono text-slate-500 dark:text-slate-400">
                          {assignment.course} · {maxMarks} pts
                        </span>
                        <StatusText value={mine ? mine.status : assignment.status} />
                      </div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                        {assignment.title}
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {assignment.instructions ||
                          'Complete the required problem set or written analysis and submit before the listed deadline.'}
                      </p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span className="tabular-nums">Due {assignment.dueDate}</span>
                        <span className="tabular-nums">
                          {Number(assignment.submitted || 0)}
                          {assignment.totalStudents ? ` / ${assignment.totalStudents}` : ''} submitted
                        </span>
                      </div>

                      {mine && mine.status === 'Graded' && (
                        <div className="p-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/60 text-xs space-y-1">
                          <div className="flex items-center justify-between font-semibold text-emerald-800 dark:text-emerald-300">
                            <span className="inline-flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Score: {mine.score} / {mine.maxScore} ({mine.grade})
                            </span>
                            {mine.gradedBy && <span className="font-normal opacity-80">{mine.gradedBy}</span>}
                          </div>
                          {mine.feedback && (
                            <p className="text-emerald-900/80 dark:text-emerald-200/80">{mine.feedback}</p>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {isStaff ? (
                          <button
                            type="button"
                            onClick={() => openReviewModal(assignment)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" />
                            Review Submissions ({allSubs.length}
                            {pendingCount > 0 ? ` · ${pendingCount} new` : ''})
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openSubmitModal(assignment)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            {mine ? 'Update Submission' : 'Submit Work'}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Create Assignment Modal (Staff) */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Create Assignment</h2>
              <button type="button" onClick={() => setCreateOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (newAssignment.title.trim()) createMutation.mutate();
              }}
              className="p-5 space-y-4 text-xs"
            >
              <label className="block space-y-1">
                <span className="font-medium text-slate-700 dark:text-slate-300">Assignment Title</span>
                <input
                  required
                  value={newAssignment.title}
                  onChange={(e) => setNewAssignment((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g., Wavefunction Normalization Problem Set"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Course Code</span>
                  <input
                    required
                    value={newAssignment.course}
                    onChange={(e) => setNewAssignment((p) => ({ ...p, course: e.target.value }))}
                    placeholder="PHYS-301"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Due Date</span>
                  <input
                    type="date"
                    required
                    value={newAssignment.dueDate}
                    onChange={(e) => setNewAssignment((p) => ({ ...p, dueDate: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Max Marks</span>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    required
                    value={newAssignment.maxMarks}
                    onChange={(e) => setNewAssignment((p) => ({ ...p, maxMarks: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-medium text-slate-700 dark:text-slate-300">Instructions</span>
                <textarea
                  rows={3}
                  value={newAssignment.instructions}
                  onChange={(e) => setNewAssignment((p) => ({ ...p, instructions: e.target.value }))}
                  placeholder="Outline deliverables, rubric criteria, and expected format…"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </label>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-medium disabled:opacity-50 cursor-pointer"
                >
                  {createMutation.isPending ? 'Publishing…' : 'Publish Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Submission Modal */}
      {submitTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Submit Assignment</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {submitTarget.title} · {submitTarget.course}
                </p>
              </div>
              <button type="button" onClick={() => setSubmitTarget(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitMutation.mutate({
                  id: submitTarget.id,
                  payload: { responseText, attachmentUrl },
                });
              }}
              className="p-5 space-y-4 text-xs"
            >
              <label className="block space-y-1">
                <span className="font-medium text-slate-700 dark:text-slate-300">Your Response / Solution Summary</span>
                <textarea
                  required
                  rows={5}
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  placeholder="Write your solution steps, conclusions, or project overview…"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-medium text-slate-700 dark:text-slate-300">Supporting Link (Optional)</span>
                <input
                  type="url"
                  value={attachmentUrl}
                  onChange={(e) => setAttachmentUrl(e.target.value)}
                  placeholder="https://docs.example.edu/your-report"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </label>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSubmitTarget(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitMutation.isPending || !responseText.trim()}
                  className="px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-medium disabled:opacity-50 cursor-pointer"
                >
                  {submitMutation.isPending ? 'Submitting…' : 'Submit Work'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Teacher Review & Grading Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[85vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Review Submissions</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {reviewTarget.title} · Max {reviewTarget.maxMarks || 100} points
                </p>
              </div>
              <button type="button" onClick={() => setReviewTarget(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              {(submissionsByAssignment.get(reviewTarget.id) || []).length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
                  No student submissions have been turned in for this assignment yet.
                </p>
              ) : (
                (submissionsByAssignment.get(reviewTarget.id) || []).map((sub) => {
                  const draft = gradeDrafts[sub.id] || {
                    score: sub.score != null ? String(sub.score) : '',
                    feedback: sub.feedback || '',
                  };
                  return (
                    <div
                      key={sub.id}
                      className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-semibold text-slate-900 dark:text-white">{sub.studentName}</span>
                          <span className="text-slate-500 dark:text-slate-400 ml-2 tabular-nums">
                            {new Date(sub.submittedAt).toLocaleString()}
                          </span>
                        </div>
                        <StatusText value={sub.status} />
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 rounded-lg p-3 whitespace-pre-wrap leading-relaxed">
                        {sub.responseText}
                      </p>
                      {sub.attachmentUrl && (
                        <a
                          href={sub.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" />
                          View attached link
                        </a>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                        <input
                          type="number"
                          min={0}
                          max={sub.maxScore}
                          placeholder={`Score / ${sub.maxScore}`}
                          value={draft.score}
                          onChange={(e) =>
                            setGradeDrafts((prev) => ({
                              ...prev,
                              [sub.id]: { ...draft, score: e.target.value },
                            }))
                          }
                          className="sm:col-span-3 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white tabular-nums"
                        />
                        <input
                          type="text"
                          placeholder="Written feedback for the student…"
                          value={draft.feedback}
                          onChange={(e) =>
                            setGradeDrafts((prev) => ({
                              ...prev,
                              [sub.id]: { ...draft, feedback: e.target.value },
                            }))
                          }
                          className="sm:col-span-6 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          disabled={gradeMutation.isPending || draft.score.trim() === ''}
                          onClick={() =>
                            gradeMutation.mutate({
                              id: sub.id,
                              score: Number(draft.score),
                              feedback: draft.feedback,
                            })
                          }
                          className="sm:col-span-3 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white disabled:opacity-50 cursor-pointer"
                        >
                          Save Grade
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
