import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import { Database } from 'lucide-react';
import type { RootState } from '../app/store';
import { showToast } from '../app/uiSlice';
import { canEditCollection } from '../lib/permissions';
import { apiRequest } from '../lib/api';
import { PageHeader } from '../components/ui/PageHeader';

interface QuizItem {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

interface Flashcard {
  front: string;
  back: string;
  hint?: string;
}

export function AiQuizPage() {
  const user = useSelector((s: RootState) => s.auth.user);
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const canSaveQuestions = canEditCollection(user?.role, 'questions');

  const [mode, setMode] = useState<'quiz' | 'flashcards'>('quiz');
  const [topic, setTopic] = useState('Distributed Consensus (Raft)');
  const [subject, setSubject] = useState('Computer Science');
  const [quizItems, setQuizItems] = useState<QuizItem[]>([]);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [selected, setSelected] = useState<Record<number, string>>({});
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: () =>
      apiRequest<{ items?: QuizItem[]; cards?: Flashcard[] }>('/api/ai/quiz-flashcards', {
        method: 'POST',
        body: JSON.stringify({ topic, subject, mode, count: 5 }),
      }),
    onSuccess: (res) => {
      setError('');
      setSelected({});
      setFlipped({});
      if (mode === 'quiz') setQuizItems(res.items || []);
      else setCards(res.cards || []);
    },
    onError: (err: Error) => setError(err.message),
  });

  const saveQuizMutation = useMutation({
    mutationFn: async () => {
      for (const item of quizItems) {
        await apiRequest('/api/entities/questions', {
          method: 'POST',
          body: JSON.stringify({
            subject,
            topic,
            type: 'MCQ',
            difficulty: 'Medium',
            marks: 2,
            prompt: item.question,
            options: item.options,
            answer: item.correctAnswer,
          }),
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'questions'] });
      dispatch(showToast({ message: `Saved ${quizItems.length} quiz questions to Question Bank.`, kind: 'success' }));
    },
    onError: (err: Error) => dispatch(showToast({ message: err.message, kind: 'error' })),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Active Recall & Practice"
        title="AI Quiz & Flashcard Generator"
        description="Generate self-check quizzes with instant explanations or active-recall flashcards, and save quiz items to your Question Bank."
        actions={
          mode === 'quiz' && quizItems.length > 0 && canSaveQuestions ? (
            <button
              type="button"
              disabled={saveQuizMutation.isPending}
              onClick={() => saveQuizMutation.mutate()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5" />
              {saveQuizMutation.isPending ? 'Saving…' : 'Save to Question Bank'}
            </button>
          ) : undefined
        }
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-end gap-4"
      >
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0">
          {(['quiz', 'flashcards'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                mode === m ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="flex-1">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Topic</label>
          <input
            required
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>

        <div className="w-full lg:w-52">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Subject</label>
          <input
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>

        <button
          type="submit"
          disabled={mutation.isPending}
          className="px-4 py-2.5 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          {mutation.isPending ? 'Generating…' : mode === 'quiz' ? 'Generate Quiz' : 'Generate Flashcards'}
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {mode === 'quiz' && quizItems.length > 0 && (
        <div className="space-y-4 max-w-3xl">
          {quizItems.map((item, idx) => {
            const pick = selected[idx];
            return (
              <div
                key={idx}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
              >
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {idx + 1}. {item.question}
                </p>
                <div className="space-y-2">
                  {item.options.map((opt) => {
                    const isPicked = pick === opt;
                    const isCorrect = pick && opt === item.correctAnswer;
                    const isWrong = isPicked && opt !== item.correctAnswer;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSelected((s) => ({ ...s, [idx]: opt }))}
                        className={`w-full text-left px-3.5 py-2 text-sm rounded-lg border cursor-pointer ${
                          isCorrect
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                            : isWrong
                              ? 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200'
                              : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {pick && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 pt-1">{item.explanation}</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {mode === 'flashcards' && cards.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((card, idx) => {
            const showBack = flipped[idx];
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setFlipped((f) => ({ ...f, [idx]: !f[idx] }))}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 min-h-[190px] text-left flex flex-col justify-between gap-4 hover:border-indigo-400 transition-colors cursor-pointer"
              >
                <span className="text-xs font-medium text-indigo-700 dark:text-indigo-400">
                  {showBack ? 'Answer · Tap to flip back' : `Card ${idx + 1} · Tap to reveal`}
                </span>
                <p className="text-sm font-medium text-slate-900 dark:text-white leading-relaxed">
                  {showBack ? card.back : card.front}
                </p>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {!showBack && card.hint ? `Hint: ${card.hint}` : ''}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
