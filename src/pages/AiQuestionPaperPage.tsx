import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { Database, Printer, CalendarPlus } from 'lucide-react';
import { showToast } from '../app/uiSlice';
import { apiRequest } from '../lib/api';
import { PageHeader } from '../components/ui/PageHeader';

interface GeneratedPaper {
  title: string;
  subject: string;
  durationMinutes: number;
  totalMarks: number;
  instructions: string[];
  questions: Array<{
    number: number;
    type: string;
    difficulty: string;
    marks: number;
    prompt: string;
    options?: string[];
    answerKey: string;
  }>;
}

export function AiQuestionPaperPage() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  const [subject, setSubject] = useState('Physics');
  const [topic, setTopic] = useState('Wave Optics & Quantum Mechanics');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard' | 'Balanced'>('Balanced');
  const [totalMarks, setTotalMarks] = useState(50);
  const [questionCount, setQuestionCount] = useState(6);
  const [showKey, setShowKey] = useState(false);
  const [paper, setPaper] = useState<GeneratedPaper | null>(null);
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: () =>
      apiRequest<GeneratedPaper>('/api/ai/question-paper', {
        method: 'POST',
        body: JSON.stringify({ subject, topic, difficulty, totalMarks, questionCount }),
      }),
    onSuccess: (res) => {
      setError('');
      setPaper(res);
    },
    onError: (err: Error) => setError(err.message),
  });

  const saveBankMutation = useMutation({
    mutationFn: async () => {
      if (!paper) return;
      for (const q of paper.questions) {
        await apiRequest('/api/entities/questions', {
          method: 'POST',
          body: JSON.stringify({
            subject: paper.subject,
            topic,
            difficulty: q.difficulty || 'Medium',
            type: q.options && q.options.length > 0 ? 'MCQ' : q.type || 'Short Answer',
            marks: Number(q.marks || 5),
            prompt: q.prompt,
            options: q.options || [],
            answer: q.answerKey,
          }),
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'questions'] });
      dispatch(showToast({ message: `Saved ${paper?.questions.length || 0} questions to Question Bank.`, kind: 'success' }));
    },
    onError: (err: Error) => dispatch(showToast({ message: err.message, kind: 'error' })),
  });

  const saveExamMutation = useMutation({
    mutationFn: () => {
      if (!paper) return Promise.resolve();
      const date = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);
      return apiRequest('/api/entities/exams', {
        method: 'POST',
        body: JSON.stringify({
          title: paper.title,
          course: paper.subject.toUpperCase().slice(0, 6),
          date,
          durationMin: paper.durationMinutes || 90,
          totalMarks: paper.totalMarks || totalMarks,
          mode: 'Hybrid',
          venue: 'Exam Hall / Portal',
          status: 'Scheduled',
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'exams'] });
      dispatch(showToast({ message: 'Scheduled exam saved to Examinations.', kind: 'success' }));
    },
    onError: (err: Error) => dispatch(showToast({ message: err.message, kind: 'error' })),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Structured JSON Exam Blueprint"
        title="AI Question Paper Generator"
        description="Generate balanced exam papers with answer keys and save them directly to your Question Bank or Examinations schedule."
        actions={
          paper ? (
            <div className="no-print flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={saveBankMutation.isPending}
                onClick={() => saveBankMutation.mutate()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                {saveBankMutation.isPending ? 'Saving…' : 'Save to Bank'}
              </button>
              <button
                type="button"
                disabled={saveExamMutation.isPending}
                onClick={() => saveExamMutation.mutate()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                Schedule Exam
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print
              </button>
            </div>
          ) : undefined
        }
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
        className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 md:grid-cols-6 gap-4 items-end"
      >
        <div className="md:col-span-1">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Subject</label>
          <input
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Topics</label>
          <input
            required
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Difficulty</label>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option>Balanced</option>
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Marks / Count</label>
          <div className="flex gap-1.5">
            <input
              type="number"
              min={10}
              max={200}
              value={totalMarks}
              onChange={(e) => setTotalMarks(Number(e.target.value))}
              className="w-1/2 px-2 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="number"
              min={3}
              max={20}
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-1/2 px-2 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={mutation.isPending}
          className="py-2.5 px-4 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          {mutation.isPending ? 'Generating…' : 'Generate Paper'}
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {paper && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">{paper.title}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {paper.subject} · Duration {paper.durationMinutes} min · Total {paper.totalMarks} marks
              </p>
            </div>
            <label className="no-print inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={showKey} onChange={(e) => setShowKey(e.target.checked)} />
              Show answer key
            </label>
          </div>

          <ul className="list-disc pl-5 text-xs text-slate-600 dark:text-slate-400 space-y-1">
            {paper.instructions.map((ins, i) => (
              <li key={i}>{ins}</li>
            ))}
          </ul>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {paper.questions.map((q) => (
              <div key={q.number} className="py-4 space-y-2">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    {q.number}. {q.prompt}
                  </p>
                  <span className="font-mono text-xs text-slate-500 shrink-0 tabular-nums">
                    [{q.marks}m · {q.difficulty}]
                  </span>
                </div>
                {Array.isArray(q.options) && q.options.length > 0 && (
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-4 text-xs text-slate-600 dark:text-slate-300">
                    {q.options.map((o, idx) => (
                      <li key={idx}>
                        {String.fromCharCode(65 + idx)}. {o}
                      </li>
                    ))}
                  </ul>
                )}
                {showKey && (
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 pl-4">
                    Answer Key: {q.answerKey}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
