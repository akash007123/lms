import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { Save } from 'lucide-react';
import { showToast } from '../app/uiSlice';
import { computeGradeFromScore } from '../lib/permissions';
import { apiRequest } from '../lib/api';
import { PageHeader } from '../components/ui/PageHeader';

interface EvalResult {
  awardedMarks: number;
  maxMarks: number;
  percentage: number;
  strengths: string[];
  improvements: string[];
  feedbackSummary: string;
}

export function AiEvaluatorPage() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  const [studentName, setStudentName] = useState('Aarav Patel');
  const [courseCode, setCourseCode] = useState('PHYS-301');
  const [examTitle, setExamTitle] = useState('Short Answer Evaluation');
  const [question, setQuestion] = useState('Explain why the Heisenberg uncertainty principle prevents a particle from being completely stationary inside a finite potential well.');
  const [rubric, setRubric] = useState('Mention Δx·Δp ≥ ħ/2, finite localization Δx implies nonzero momentum spread Δp, and therefore minimum kinetic energy > 0.');
  const [studentAnswer, setStudentAnswer] = useState('');
  const [maxMarks, setMaxMarks] = useState(10);
  const [result, setResult] = useState<EvalResult | null>(null);
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: () =>
      apiRequest<EvalResult>('/api/ai/evaluate-answer', {
        method: 'POST',
        body: JSON.stringify({ question, rubric, studentAnswer, maxMarks }),
      }),
    onSuccess: (res) => {
      setError('');
      setResult(res);
    },
    onError: (err: Error) => setError(err.message),
  });

  const saveResultMutation = useMutation({
    mutationFn: () => {
      if (!result) return Promise.resolve();
      const g = computeGradeFromScore(result.awardedMarks, result.maxMarks || 1);
      return apiRequest('/api/entities/results', {
        method: 'POST',
        body: JSON.stringify({
          studentName: studentName.trim() || 'Student',
          rollNo: 'AI-EVAL',
          course: courseCode.trim() || 'GENERAL',
          exam: examTitle.trim() || 'AI Rubric Evaluation',
          score: result.awardedMarks,
          maxScore: result.maxMarks,
          grade: g.grade,
          gpaPoints: g.gpa,
          status: 'Published',
          feedback: result.feedbackSummary,
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'results'] });
      dispatch(showToast({ message: `Saved grade for ${studentName} to Results & Grades.`, kind: 'success' }));
    },
    onError: (err: Error) => dispatch(showToast({ message: err.message, kind: 'error' })),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Grading & Feedback"
        title="AI Answer Evaluation Assistant"
        description="Evaluate subjective responses against custom rubrics and record awarded marks directly into Results & Grades."
        actions={
          result ? (
            <button
              type="button"
              disabled={saveResultMutation.isPending}
              onClick={() => saveResultMutation.mutate()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              {saveResultMutation.isPending ? 'Saving…' : 'Record in Results'}
            </button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Student Name</label>
          <input
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Course Code</label>
          <input
            value={courseCode}
            onChange={(e) => setCourseCode(e.target.value)}
            className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Assessment Label</label>
          <input
            value={examTitle}
            onChange={(e) => setExamTitle(e.target.value)}
            className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
          className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Question Prompt</label>
            <textarea
              rows={2}
              required
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Grading Rubric / Key Points</label>
            <textarea
              rows={2}
              value={rubric}
              onChange={(e) => setRubric(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Student Answer</label>
            <textarea
              rows={5}
              required
              value={studentAnswer}
              onChange={(e) => setStudentAnswer(e.target.value)}
              placeholder="Paste the student's written answer here for rubric evaluation…"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="flex items-end justify-between gap-4">
            <div className="w-28">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Max Marks</label>
              <input
                type="number"
                min={1}
                max={100}
                value={maxMarks}
                onChange={(e) => setMaxMarks(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <button
              type="submit"
              disabled={mutation.isPending || !studentAnswer.trim()}
              className="px-5 py-2.5 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 cursor-pointer"
            >
              {mutation.isPending ? 'Evaluating…' : 'Evaluate Answer'}
            </button>
          </div>
        </form>

        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-3">
            Rubric Evaluation Report
          </h2>
          {error ? (
            <div className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          ) : !result ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Submit a student response to view objective marks, strengths, and feedback.
            </p>
          ) : (
            <div className="space-y-5">
              <div className="flex items-baseline justify-between">
                <p className="font-display text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
                  {result.awardedMarks} / {result.maxMarks}
                </p>
                <span className="font-mono text-sm font-semibold text-indigo-700 dark:text-indigo-400 tabular-nums">
                  {result.percentage}%
                </span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{result.feedbackSummary}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <h3 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">Strengths</h3>
                  <ul className="list-disc pl-4 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    {result.strengths.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-2">Areas to Improve</h3>
                  <ul className="list-disc pl-4 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    {result.improvements.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
