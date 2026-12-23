interface PageHeaderProps {
  title: string;
  description?: string;
  meta?: string;
  actions?: React.ReactNode;
}

export function PageHeader({ title, description, meta, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
      <div className="space-y-1">
        {meta && (
          <p className="text-xs font-medium text-indigo-700 dark:text-indigo-400">{meta}</p>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function StatusText({ value }: { value: string | undefined }) {
  const raw = String(value || 'Active');
  const lower = raw.toLowerCase();
  const labelMap: Record<string, string> = {
    indexed: 'Indexed',
    processing: 'Processing',
    pending_embeddings: 'Pending Embeddings',
    active: 'Active',
    trial: 'Trial',
    suspended: 'Suspended',
    info: 'Info',
    warning: 'Warning',
    critical: 'Critical',
  };
  const display = labelMap[lower] || raw;
  const tone =
    ['active', 'paid', 'present', 'completed', 'published', 'issued', 'on time', 'available', 'low', 'resolved', 'indexed', 'live'].includes(lower)
      ? 'text-emerald-700 dark:text-emerald-400'
      : ['overdue', 'absent', 'high', 'failed', 'suspended', 'delayed 6m', 'critical'].includes(lower)
        ? 'text-red-700 dark:text-red-400'
        : ['partial', 'medium', 'late', 'grading', 'review', 'in review', 'low stock', 'pending_embeddings', 'open', 'scheduled', 'upcoming', 'warning'].includes(lower)
          ? 'text-amber-700 dark:text-amber-400'
          : 'text-slate-600 dark:text-slate-300';

  return <span className={`text-xs font-medium ${tone}`}>{display}</span>;
}
