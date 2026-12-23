import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import { Plus, Search } from 'lucide-react';
import type { RootState } from '../app/store';
import { showToast } from '../app/uiSlice';
import { apiRequest } from '../lib/api';
import { canEditCollection } from '../lib/permissions';
import { Link } from 'react-router-dom';
import { PageHeader, StatusText } from '../components/ui/PageHeader';
import { Modal } from '../components/ui/Modal';

export function CoursesPage() {
  const user = useSelector((s: RootState) => s.auth.user);
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const canWrite = canEditCollection(user?.role, 'courses');

  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    code: '',
    title: '',
    instructor: user?.name || '',
    department: user?.department || 'Computer Science',
    modules: 10,
    description: '',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['entity', 'courses'],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/courses'),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/api/entities/courses', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          enrolled: 0,
          completion: 0,
          status: 'Active',
          banner: '/src/assets/images/course_banner_cs_1797942892704.jpg',
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'courses'] });
      setModalOpen(false);
      setForm({ code: '', title: '', instructor: user?.name || '', department: 'Computer Science', modules: 10, description: '' });
      dispatch(showToast({ message: 'Course published to catalog.', kind: 'success' }));
    },
    onError: (err: Error) => dispatch(showToast({ message: err.message, kind: 'error' })),
  });

  const rows = (data?.items || []).filter((c) =>
    `${c.code} ${c.title} ${c.department} ${c.instructor}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Academic Catalog"
        title="Course Management"
        description="Browse active courses, open full module workspaces, and monitor cohort completion rates."
        actions={
          canWrite ? (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Create Course
            </button>
          ) : undefined
        }
      />

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search courses by title, code, or faculty…"
          className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600/30"
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-72 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {rows.map((course) => (
            <Link
              key={String(course.id)}
              to={`/courses/${String(course.id)}`}
              className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 rounded-xl overflow-hidden flex flex-col transition-colors"
            >
              <div className="aspect-[16/9] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <img
                  src={String(course.banner || '/src/assets/images/course_banner_physics_1797942892253.jpg')}
                  alt={String(course.title)}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-500 dark:text-slate-400">
                      {String(course.code)} · {String(course.department)}
                    </span>
                    <StatusText value={String(course.status || 'Active')} />
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-indigo-400 transition-colors">
                    {String(course.title)}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                    {String(course.description || '')}
                  </p>
                </div>

                <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{String(course.instructor)}</span>
                    <span className="tabular-nums">
                      {Number(course.enrolled || 0)} enrolled · {Number(course.modules || 0)} modules
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-700 dark:bg-indigo-500 rounded-full"
                      style={{ width: `${Number(course.completion || 0)}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-medium text-indigo-700 dark:text-indigo-400 pt-0.5">
                    Open course workspace →
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Course">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Course Code</label>
              <input
                required
                value={form.code}
                onChange={(e) => setForm((s) => ({ ...s, code: e.target.value }))}
                placeholder="CS-305"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Department</label>
              <input
                required
                value={form.department}
                onChange={(e) => setForm((s) => ({ ...s, department: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Title</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
                placeholder="Operating Systems Architecture"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Instructor</label>
              <input
                required
                value={form.instructor}
                onChange={(e) => setForm((s) => ({ ...s, instructor: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Modules</label>
              <input
                type="number"
                min={1}
                value={form.modules}
                onChange={(e) => setForm((s) => ({ ...s, modules: Number(e.target.value) }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer"
            >
              {createMutation.isPending ? 'Saving…' : 'Publish Course'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
