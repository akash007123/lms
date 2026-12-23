import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { showToast } from '../app/uiSlice';
import { apiRequest } from '../lib/api';
import { PageHeader } from '../components/ui/PageHeader';

export function SettingsPage() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  const { data: statusData } = useQuery({
    queryKey: ['system-status'],
    queryFn: () =>
      apiRequest<{
        database: {
          mode: string;
          database: string;
          vectorSearchMode: string;
          vectorIndexName: string;
          vectorIndexDefinition: Record<string, unknown>;
          mongoUriConfigured: boolean;
        };
        geminiConfigured: boolean;
      }>('/api/dashboard/system-status'),
  });

  const { data: settingsData } = useQuery({
    queryKey: ['entity', 'settings'],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/settings'),
  });

  const current = settingsData?.items?.[0] || {};
  const [form, setForm] = useState<Record<string, string | number>>({});

  const saveMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/api/entities/settings/${String(current.id || 'set_primary')}`, {
        method: 'PATCH',
        body: JSON.stringify({
          institutionName: form.institutionName ?? current.institutionName,
          academicYear: form.academicYear ?? current.academicYear,
          currentTerm: form.currentTerm ?? current.currentTerm,
          minAttendancePercent: Number(form.minAttendancePercent ?? current.minAttendancePercent ?? 75),
          ragChunkSize: Number(form.ragChunkSize ?? current.ragChunkSize ?? 700),
          ragOverlap: Number(form.ragOverlap ?? current.ragOverlap ?? 120),
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'settings'] });
      dispatch(showToast({ message: 'Institutional settings saved.', kind: 'success' }));
    },
    onError: (err: Error) => dispatch(showToast({ message: err.message, kind: 'error' })),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Platform Configuration"
        title="System Settings & Infrastructure"
        description="Configure academic calendar defaults, RAG chunking parameters, and review MongoDB Atlas Vector Search connection details."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-3">
            Institutional Policy
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate();
            }}
            className="grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Institution Name</label>
              <input
                value={String(form.institutionName ?? current.institutionName ?? '')}
                onChange={(e) => setForm((s) => ({ ...s, institutionName: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Academic Year</label>
              <input
                value={String(form.academicYear ?? current.academicYear ?? '')}
                onChange={(e) => setForm((s) => ({ ...s, academicYear: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Current Term</label>
              <input
                value={String(form.currentTerm ?? current.currentTerm ?? '')}
                onChange={(e) => setForm((s) => ({ ...s, currentTerm: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Minimum Attendance (%)</label>
              <input
                type="number"
                value={String(form.minAttendancePercent ?? current.minAttendancePercent ?? 75)}
                onChange={(e) => setForm((s) => ({ ...s, minAttendancePercent: Number(e.target.value) }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">RAG Chunk Size (chars)</label>
              <input
                type="number"
                value={String(form.ragChunkSize ?? current.ragChunkSize ?? 700)}
                onChange={(e) => setForm((s) => ({ ...s, ragChunkSize: Number(e.target.value) }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end pt-2">
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer"
              >
                {saveMutation.isPending ? 'Saving…' : 'Save Settings'}
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Database & Vector Search</h2>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Active Storage Mode</dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-white">
                  {statusData?.database.mode === 'mongo' ? 'MongoDB Atlas' : 'Built-in Document Engine'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Database Name</dt>
                <dd className="font-mono text-slate-900 dark:text-white">{statusData?.database.database}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Vector Search Path</dt>
                <dd className="text-right text-slate-900 dark:text-white">{statusData?.database.vectorSearchMode}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Vector Index Name</dt>
                <dd className="font-mono text-slate-900 dark:text-white">{statusData?.database.vectorIndexName}</dd>
              </div>
            </dl>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800 leading-relaxed">
              Set <code className="font-mono">MONGODB_URI</code> in your server environment to switch seamlessly to MongoDB Atlas with native <code className="font-mono">$vectorSearch</code>.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Atlas Vector Index Definition</h2>
            <pre className="p-3 rounded-lg bg-slate-950 text-slate-200 font-mono text-[11px] overflow-x-auto max-h-56">
              {JSON.stringify(statusData?.database.vectorIndexDefinition || {}, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
