import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import { Copy, Check, FolderPlus } from 'lucide-react';
import type { RootState } from '../app/store';
import { showToast } from '../app/uiSlice';
import { canEditCollection } from '../lib/permissions';
import { apiRequest } from '../lib/api';
import { PageHeader } from '../components/ui/PageHeader';

const CONTENT_TYPES = [
  { id: 'lesson_plan', label: 'Lesson Plan' },
  { id: 'notes', label: 'Study Notes' },
  { id: 'summary', label: 'Executive Summary' },
  { id: 'presentation', label: 'Slide Deck Outline' },
  { id: 'assignment', label: 'Assignment & Rubric' },
  { id: 'study_plan', label: 'Personalized Study Plan' },
  { id: 'teaching_recommendations', label: 'Teaching Tips' },
  { id: 'management_report', label: 'Management Report' },
];

export function AiStudioPage() {
  const user = useSelector((s: RootState) => s.auth.user);
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const canSaveMaterial = canEditCollection(user?.role, 'materials');

  const [contentType, setContentType] = useState('lesson_plan');
  const [topic, setTopic] = useState('');
  const [subject, setSubject] = useState('Physics');
  const [level, setLevel] = useState('Undergraduate');
  const [details, setDetails] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const mutation = useMutation({
    mutationFn: () =>
      apiRequest<{ output: string }>('/api/ai/studio', {
        method: 'POST',
        body: JSON.stringify({ contentType, topic, subject, level, details }),
      }),
    onSuccess: (res) => {
      setError('');
      setOutput(res.output);
    },
    onError: (err: Error) => setError(err.message),
  });

  const saveMaterialMutation = useMutation({
    mutationFn: () => {
      const label = CONTENT_TYPES.find((c) => c.id === contentType)?.label || 'Reference Notes';
      return apiRequest('/api/entities/materials', {
        method: 'POST',
        body: JSON.stringify({
          title: `${topic} (${label})`,
          subject,
          type: label,
          size: `${Math.max(1, Math.round(output.length / 1024))} KB`,
          uploadedBy: user?.name || 'AI Studio',
          downloads: 0,
          content: output,
          updatedAt: new Date().toISOString().slice(0, 10),
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'materials'] });
      dispatch(showToast({ message: 'Saved generated content to Learning Materials.', kind: 'success' }));
    },
    onError: (err: Error) => dispatch(showToast({ message: err.message, kind: 'error' })),
  });

  function copyOutput() {
    navigator.clipboard.writeText(output).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Gemini Content Generation"
        title="AI Content Generation Studio"
        description="Produce structured lesson plans, revision notes, assignments, slide outlines, and reports—and save directly to Learning Materials."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (topic.trim()) mutation.mutate();
          }}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 h-fit"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Output Type</label>
            <div className="grid grid-cols-2 gap-1.5">
              {CONTENT_TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setContentType(t.id)}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors cursor-pointer ${
                    contentType === t.id
                      ? 'border-indigo-700 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-800 dark:text-indigo-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Topic</label>
            <input
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Young's Double-Slit Interference"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Subject</label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Level</label>
              <input
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Additional Guidance</label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Include lab safety check, worked equations, or target rubric criteria…"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <button
            type="submit"
            disabled={mutation.isPending || !topic.trim()}
            className="w-full py-2.5 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 cursor-pointer"
          >
            {mutation.isPending ? 'Generating Content…' : 'Generate Content'}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 min-h-[420px] flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3 mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Generated Output</h2>
            {output && (
              <div className="flex items-center gap-3">
                {canSaveMaterial && (
                  <button
                    type="button"
                    disabled={saveMaterialMutation.isPending}
                    onClick={() => saveMaterialMutation.mutate()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    {saveMaterialMutation.isPending ? 'Saving…' : 'Save to Materials'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={copyOutput}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}
          </div>
          {error ? (
            <div className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          ) : output ? (
            <div className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
              {output}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 m-auto text-center max-w-sm">
              Choose an output type, enter your topic, and generate publication-ready educational materials.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
