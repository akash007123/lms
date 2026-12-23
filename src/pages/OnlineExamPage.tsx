import { useCallback, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { Clock, CheckCircle2, RotateCcw } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { showToast } from '../app/uiSlice';
import { PageHeader, StatusText } from '../components/ui/PageHeader';

interface QuestionRow {
  id: string;
  subject: string;
  topic: string;
  difficulty: string;
  type: string;
  marks: number;
  prompt: string;
  options?: string[];
}

interface GradedResponse {
  result: Record<string, unknown>;
  earnedMarks: number;
  totalMarks: number;
  grade: string;
  gpaPoints: number;
  breakdown: Array<{
    questionId: string;
    selectedAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    marksAwarded: number;
    maxMarks: number;
  }>;
}

export function OnlineExamPage() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ['entity', 'questions', 'exam-portal'],
    queryFn: () => apiRequest<{ items: QuestionRow[] }>('/api/entities/questions'),
  });

  const { data: resultsData } = useQuery({
    queryKey: ['entity', 'results', 'exam-history'],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/results'),
  });

  const allMcqs = (data?.items || []).filter((q) => Array.isArray(q.options) && q.options.length > 0);
  const subjects = ['All', ...Array.from(new Set(allMcqs.map((q) => q.subject)))];

  const [subject, setSubject] = useState('All');
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [graded, setGraded] = useState<GradedResponse | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(600);

  const mcqs = allMcqs.filter((q) => subject === 'All' || q.subject === subject);
  const totalMarks = mcqs.reduce((a, q) => a + Number(q.marks || 2), 0);

  const submitMutation = useMutation({
    mutationFn: () =>
      apiRequest<GradedResponse>('/api/exams/submit', {
        method: 'POST',
        body: JSON.stringify({
          subject,
          examTitle: subject === 'All' ? 'Mixed Online Assessment' : `${subject} Online Assessment`,
          answers,
        }),
      }),
    onSuccess: (res) => {
      setGraded(res);
      queryClient.invalidateQueries({ queryKey: ['entity', 'results'] });
      queryClient.invalidateQueries({ queryKey: ['entity', 'leaderboard'] });
      dispatch(
        showToast({
          message: `Exam graded & saved to Results (${res.earnedMarks}/${res.totalMarks} · ${res.grade})`,
          kind: 'success',
        })
      );
    },
    onError: (err: Error) => dispatch(showToast({ message: err.message, kind: 'error' })),
  });

  const handleSubmit = useCallback(() => {
    if (!graded && !submitMutation.isPending && mcqs.length > 0) {
      submitMutation.mutate();
    }
  }, [graded, submitMutation, mcqs.length]);

  useEffect(() => {
    if (!started || graded) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          handleSubmit();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [started, graded, handleSubmit]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const breakdownMap = new Map((graded?.breakdown || []).map((b) => [b.questionId, b]));
  const pastOnline = (resultsData?.items || []).filter((r) => r.source === 'online_exam').slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Server-Graded Assessment Portal"
        title="Online Examination"
        description="Complete timed multiple-choice assessments graded on the server. Answer keys remain hidden until submission and results persist directly to your transcript."
        actions={
          started && !graded ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
              <Clock className="w-4 h-4 text-indigo-700 dark:text-indigo-400" />
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </div>
          ) : undefined
        }
      />

      {!started ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-5">
            <div className="space-y-2">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Configure Your Assessment
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Select a subject scope below. Submissions are verified server-side against the question bank, saved permanently to Results & Grades, and award XP on the leaderboard.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Subject Scope</label>
              <div className="flex flex-wrap gap-2">
                {subjects.map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setSubject(sub)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                      subject === sub
                        ? 'border-indigo-700 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-800 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 py-4 border-y border-slate-200 dark:border-slate-800 text-sm">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Questions</p>
                <p className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">{mcqs.length}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Total Marks</p>
                <p className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">{totalMarks}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Duration</p>
                <p className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">10:00 min</p>
              </div>
            </div>

            <button
              type="button"
              disabled={mcqs.length === 0}
              onClick={() => {
                setAnswers({});
                setGraded(null);
                setSecondsLeft(600);
                setStarted(true);
              }}
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 cursor-pointer"
            >
              Start Examination
            </button>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden h-fit">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Recent Saved Attempts</h2>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {pastOnline.length === 0 ? (
                <p className="p-5 text-xs text-slate-500 dark:text-slate-400">
                  Your completed online assessments will appear here after server grading.
                </p>
              ) : (
                pastOnline.map((r) => (
                  <div key={String(r.id)} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 dark:text-white truncate">{String(r.exam)}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {String(r.score)}/{String(r.maxScore)} · Grade {String(r.grade)}
                      </p>
                    </div>
                    <StatusText value="Published" />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5 max-w-3xl">
          {graded && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Result Saved — Grade {graded.grade}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    Score: {graded.earnedMarks} / {graded.totalMarks} marks · GPA Equivalent: {graded.gpaPoints.toFixed(1)} · Recorded to transcript
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStarted(false);
                  setGraded(null);
                  setAnswers({});
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Back to Portal
              </button>
            </div>
          )}

          {mcqs.map((q, idx) => {
            const chosen = answers[q.id];
            const itemBreak = breakdownMap.get(q.id);
            return (
              <div
                key={q.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    Question {idx + 1} · {q.subject} · {q.difficulty}
                  </span>
                  <span className="font-mono tabular-nums">{q.marks} marks</span>
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-white leading-relaxed">{q.prompt}</p>
                <div className="space-y-2">
                  {(q.options || []).map((opt) => {
                    const isSelected = chosen === opt;
                    const isCorrect = Boolean(graded && itemBreak?.correctAnswer === opt);
                    const isWrong = Boolean(graded && isSelected && itemBreak?.correctAnswer !== opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={Boolean(graded)}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        className={`w-full text-left px-4 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer disabled:cursor-default ${
                          isCorrect
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                            : isWrong
                              ? 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200'
                              : isSelected
                                ? 'border-indigo-700 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-900 dark:text-indigo-200'
                                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {!graded && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {Object.keys(answers).length} of {mcqs.length} answered
              </p>
              <button
                type="button"
                disabled={submitMutation.isPending}
                onClick={handleSubmit}
                className="px-5 py-2.5 text-sm font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 cursor-pointer"
              >
                {submitMutation.isPending ? 'Grading on Server…' : 'Submit & Grade'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
