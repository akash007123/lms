import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../../app/store';
import { showToast } from '../../app/uiSlice';
import { apiRequest, downloadCsvExport } from '../../lib/api';
import { canEditCollection } from '../../lib/permissions';
import type { ColumnDef, FormFieldDef } from '../../types';
import { DataTable } from './DataTable';
import { Modal } from './Modal';
import { PageHeader } from './PageHeader';

interface EntityCrudPageProps {
  collection: string;
  endpoint?: string;
  title: string;
  description: string;
  meta?: string;
  columns: ColumnDef<Record<string, unknown>>[];
  fields: FormFieldDef[];
  statusFilterOptions?: string[];
  addLabel?: string;
  summaryStrip?: (rows: Record<string, unknown>[]) => React.ReactNode;
  allowExport?: boolean;
  readOnlyOverride?: boolean;
}

export function EntityCrudPage({
  collection,
  endpoint,
  title,
  description,
  meta,
  columns,
  fields,
  statusFilterOptions,
  addLabel = 'Add New',
  summaryStrip,
  allowExport = true,
  readOnlyOverride = false,
}: EntityCrudPageProps) {
  const user = useSelector((s: RootState) => s.auth.user);
  const tenantOverride = useSelector((s: RootState) => s.auth.institutionOverride);
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  const apiUrl = endpoint || `/api/entities/${collection}`;
  const canWrite = !readOnlyOverride && canEditCollection(user?.role, collection);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [formState, setFormState] = useState<Record<string, string | number>>({});

  const { data, isLoading, error } = useQuery({
    queryKey: ['entity', collection, tenantOverride],
    queryFn: () => apiRequest<{ items: Record<string, unknown>[]; total: number }>(apiUrl),
  });

  const rows = data?.items || [];

  const saveMutation = useMutation({
    mutationFn: (payload: Record<string, string | number>) => {
      if (editing && editing.id) {
        return apiRequest(`${apiUrl}/${String(editing.id)}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      }
      return apiRequest(apiUrl, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', collection] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      setModalOpen(false);
      setEditing(null);
      dispatch(
        showToast({
          message: editing ? `${title} record updated.` : `New ${title.toLowerCase()} record saved.`,
          kind: 'success',
        })
      );
    },
    onError: (err: Error) => {
      dispatch(showToast({ message: err.message, kind: 'error' }));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`${apiUrl}/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', collection] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      dispatch(showToast({ message: 'Record deleted.', kind: 'info' }));
    },
    onError: (err: Error) => {
      dispatch(showToast({ message: err.message, kind: 'error' }));
    },
  });

  function openCreate() {
    setEditing(null);
    const initial: Record<string, string | number> = {};
    for (const f of fields) {
      initial[f.name] = f.defaultValue ?? '';
    }
    setFormState(initial);
    setModalOpen(true);
  }

  function openEdit(row: Record<string, unknown>) {
    setEditing(row);
    const initial: Record<string, string | number> = {};
    for (const f of fields) {
      initial[f.name] = (row[f.name] as string | number | undefined) ?? f.defaultValue ?? '';
    }
    setFormState(initial);
    setModalOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const coerced: Record<string, string | number> = {};
    for (const f of fields) {
      const val = formState[f.name];
      coerced[f.name] = f.type === 'number' ? Number(val || 0) : String(val ?? '');
    }
    saveMutation.mutate(coerced);
  }

  async function handleExport() {
    try {
      await downloadCsvExport(collection);
      dispatch(showToast({ message: `Exported ${collection}.csv`, kind: 'success' }));
    } catch (err) {
      dispatch(showToast({ message: (err as Error).message, kind: 'error' }));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} meta={meta} />

      {summaryStrip && summaryStrip(rows)}

      {error ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300">
          {(error as Error).message}
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          isLoading={isLoading}
          statusFilterOptions={statusFilterOptions}
          canWrite={canWrite}
          addLabel={addLabel}
          onAdd={openCreate}
          onEdit={openEdit}
          onDelete={(row) => {
            if (row.id) deleteMutation.mutate(String(row.id));
          }}
          onExport={allowExport && !endpoint ? handleExport : undefined}
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${title}` : addLabel}
        description="Changes are saved directly to the backend database and recorded in audit logs."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fields.map((field) => (
              <div key={field.name} className={field.type === 'textarea' ? 'sm:col-span-2' : ''}>
                <label
                  htmlFor={`field-${field.name}`}
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {field.label}
                  {field.required && <span className="text-red-500 ml-0.5">*</span>}
                </label>
                {field.type === 'select' ? (
                  <select
                    id={`field-${field.name}`}
                    required={field.required}
                    value={String(formState[field.name] ?? '')}
                    onChange={(e) => setFormState((s) => ({ ...s, [field.name]: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600/30"
                  >
                    <option value="">Select…</option>
                    {field.options?.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'textarea' ? (
                  <textarea
                    id={`field-${field.name}`}
                    rows={3}
                    required={field.required}
                    placeholder={field.placeholder}
                    value={String(formState[field.name] ?? '')}
                    onChange={(e) => setFormState((s) => ({ ...s, [field.name]: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600/30"
                  />
                ) : (
                  <input
                    id={`field-${field.name}`}
                    type={field.type}
                    required={field.required}
                    placeholder={field.placeholder}
                    value={String(formState[field.name] ?? '')}
                    onChange={(e) => setFormState((s) => ({ ...s, [field.name]: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600/30"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-60 cursor-pointer"
            >
              {saveMutation.isPending ? 'Saving…' : editing ? 'Save Changes' : 'Create Record'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
