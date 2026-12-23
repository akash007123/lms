import { Download } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { showToast } from '../app/uiSlice';
import { downloadCsvExport } from '../lib/api';
import { PageHeader } from '../components/ui/PageHeader';

const EXPORT_DATASETS = [
  { key: 'students', title: 'Student Directory & Risk Profiles', desc: 'Enrollment IDs, attendance rates, GPA, fee status, and guardian details.' },
  { key: 'teachers', title: 'Faculty & Staff Roster', desc: 'Departments, designations, teaching workloads, and student ratings.' },
  { key: 'attendance', title: 'Attendance Register', desc: 'Daily attendance logs filtered by institutional scope.' },
  { key: 'results', title: 'Examination Results & Grades', desc: 'Published scores, letter grades, and 4.0 GPA point calculations.' },
  { key: 'fees', title: 'Fees & Invoices Ledger', desc: 'Invoice totals, payments received, overdue balances, and categories.' },
  { key: 'courses', title: 'Course Catalog', desc: 'Active courses, module counts, enrollment, and completion percentages.' },
  { key: 'library', title: 'Library Inventory', desc: 'Catalog titles, ISBN records, total copies, and available stock.' },
  { key: 'events', title: 'Academic Events', desc: 'Symposiums, workshops, attendance estimates, and venues.' },
];

export function ReportsPage() {
  const dispatch = useDispatch();

  async function handleExport(key: string) {
    try {
      await downloadCsvExport(key);
      dispatch(showToast({ message: `Downloaded scholaris_${key}.csv`, kind: 'success' }));
    } catch (err) {
      dispatch(showToast({ message: (err as Error).message, kind: 'error' }));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Compliance & BI"
        title="Reports & Data Exports"
        description="Download formula-safe CSV exports for institutional audits, accreditation submissions, and spreadsheet analytics. All exports are recorded in audit logs."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {EXPORT_DATASETS.map((d) => (
          <div
            key={d.key}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-1.5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{d.title}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{d.desc}</p>
            </div>
            <button
              type="button"
              onClick={() => handleExport(d.key)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
