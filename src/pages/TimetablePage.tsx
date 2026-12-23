import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import { Plus, Trash2 } from 'lucide-react';
import type { RootState } from '../app/store';
import { showToast } from '../app/uiSlice';
import { apiRequest } from '../lib/api';
import { canEditCollection } from '../lib/permissions';
import { PageHeader } from '../components/ui/PageHeader';
import { Modal } from '../components/ui/Modal';
import { TimetableModule } from '../config/crudModules';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export function TimetablePage() {
  const user = useSelector((s: RootState) => s.auth.user);
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const canEdit = canEditCollection(user?.role, 'timetable');

  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [sectionFilter, setSectionFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    day: 'Monday',
    time: '10:30 – 11:45',
    subject: '',
    classSection: 'CS-2026-A',
    faculty: user?.name || '',
    room: '',
  });

  const { data } = useQuery({
    queryKey: ['entity', 'timetable'],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/timetable'),
  });

  const addMutation = useMutation({
    mutationFn: () =>
      apiRequest('/api/entities/timetable', {
        method: 'POST',
        body: JSON.stringify(form),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'timetable'] });
      setModalOpen(false);
      setForm({ day: 'Monday', time: '10:30 – 11:45', subject: '', classSection: 'CS-2026-A', faculty: user?.name || '', room: '' });
      dispatch(showToast({ message: 'Schedule slot added.', kind: 'success' }));
    },
    onError: (err: Error) => dispatch(showToast({ message: err.message, kind: 'error' })),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/entities/timetable/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'timetable'] });
      dispatch(showToast({ message: 'Slot removed.', kind: 'info' }));
    },
  });

  const allSlots = data?.items || [];
  const sections = ['All', ...Array.from(new Set(allSlots.map((s) => String(s.classSection || '')).filter(Boolean)))];
  const filtered = allSlots.filter((s) => sectionFilter === 'All' || String(s.classSection) === sectionFilter);

  return (
    <div className="space-y-6">
      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setView('grid')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
            view === 'grid'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Weekly Grid
        </button>
        <button
          type="button"
          onClick={() => setView('table')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
            view === 'table'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Schedule Table
        </button>
      </div>

      {view === 'grid' ? (
        <div className="space-y-5">
          <PageHeader
            meta="Weekly Planner"
            title="Class Timetable"
            description="Visual Monday-to-Friday schedule across classrooms, sections, and assigned faculty."
            actions={
              canEdit ? (
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Slot
                </button>
              ) : undefined
            }
          />

          <div className="flex flex-wrap items-center gap-2">
            {sections.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSectionFilter(sec)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                  sectionFilter === sec
                    ? 'border-indigo-700 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-800 dark:text-indigo-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {DAYS.map((day) => {
              const daySlots = filtered
                .filter((s) => String(s.day) === day)
                .sort((a, b) => String(a.time).localeCompare(String(b.time)));
              return (
                <div
                  key={day}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <h2 className="text-xs font-semibold text-slate-900 dark:text-white">{day}</h2>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">{daySlots.length}</span>
                  </div>
                  <div className="p-3 space-y-2.5 flex-1">
                    {daySlots.length === 0 ? (
                      <p className="text-xs text-slate-400 dark:text-slate-500 py-4 text-center">No classes</p>
                    ) : (
                      daySlots.map((slot) => (
                        <div
                          key={String(slot.id)}
                          className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 space-y-1 group"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-mono text-[11px] text-indigo-700 dark:text-indigo-400 tabular-nums">
                              {String(slot.time)}
                            </p>
                            {canEdit && (
                              <button
                                type="button"
                                aria-label="Remove slot"
                                onClick={() => deleteMutation.mutate(String(slot.id))}
                                className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-600 cursor-pointer transition-opacity"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">{String(slot.subject)}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {String(slot.classSection)} · {String(slot.room)}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{String(slot.faculty)}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <TimetableModule />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Timetable Slot">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Day</label>
              <select
                value={form.day}
                onChange={(e) => setForm((s) => ({ ...s, day: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Time Slot</label>
              <input
                required
                value={form.time}
                onChange={(e) => setForm((s) => ({ ...s, time: e.target.value }))}
                placeholder="10:30 – 11:45"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Subject</label>
              <input
                required
                value={form.subject}
                onChange={(e) => setForm((s) => ({ ...s, subject: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Section</label>
              <input
                required
                value={form.classSection}
                onChange={(e) => setForm((s) => ({ ...s, classSection: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Room</label>
              <input
                required
                value={form.room}
                onChange={(e) => setForm((s) => ({ ...s, room: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Faculty</label>
              <input
                required
                value={form.faculty}
                onChange={(e) => setForm((s) => ({ ...s, faculty: e.target.value }))}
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
              disabled={addMutation.isPending}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer"
            >
              Save Slot
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
