import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { RootState } from '../app/store';
import { showToast } from '../app/uiSlice';
import { apiRequest } from '../lib/api';
import { canEditCollection } from '../lib/permissions';
import { PageHeader, StatusText } from '../components/ui/PageHeader';
import { Modal } from '../components/ui/Modal';
import { EventsModule } from '../config/crudModules';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface CalendarItem {
  id: string;
  date: string;
  title: string;
  kind: 'event' | 'exam';
  meta: string;
  status: string;
}

export function CalendarEventsPage({ defaultView = 'calendar' }: { defaultView?: 'calendar' | 'list' }) {
  const user = useSelector((s: RootState) => s.auth.user);
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const canCreate = canEditCollection(user?.role, 'events');

  const [view, setView] = useState<'calendar' | 'list'>(defaultView);
  const [cursor, setCursor] = useState(() => new Date(2026, 11, 1)); // Dec 2026 matches seed data
  const [selectedDate, setSelectedDate] = useState<string>('2026-12-29');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    date: '2026-12-29',
    category: 'Academic',
    venue: 'Main Auditorium',
    organizer: user?.department || 'Academic Affairs',
    attendees: 120,
  });

  const { data: eventsData } = useQuery({
    queryKey: ['entity', 'events'],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/events'),
  });

  const { data: examsData } = useQuery({
    queryKey: ['entity', 'exams'],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/exams'),
  });

  const addMutation = useMutation({
    mutationFn: () =>
      apiRequest('/api/entities/events', {
        method: 'POST',
        body: JSON.stringify({ ...form, status: 'Published' }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'events'] });
      setModalOpen(false);
      setForm({ ...form, title: '' });
      dispatch(showToast({ message: 'Event added to academic calendar.', kind: 'success' }));
    },
    onError: (err: Error) => dispatch(showToast({ message: err.message, kind: 'error' })),
  });

  const items: CalendarItem[] = [
    ...(eventsData?.items || []).map((e) => ({
      id: String(e.id),
      date: String(e.date || '').slice(0, 10),
      title: String(e.title),
      kind: 'event' as const,
      meta: `${String(e.category || 'Event')} · ${String(e.venue || 'Campus')}`,
      status: String(e.status || 'Published'),
    })),
    ...(examsData?.items || []).map((e) => ({
      id: `exam_${String(e.id)}`,
      date: String(e.date || '').slice(0, 10),
      title: String(e.title),
      kind: 'exam' as const,
      meta: `Exam · ${String(e.course || '')} · ${String(e.venue || 'Portal')}`,
      status: String(e.status || 'Scheduled'),
    })),
  ];

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const cells: Array<{ day: number | null; iso: string }> = [];
  for (let i = 0; i < firstDay; i++) cells.push({ day: null, iso: `empty_${i}` });
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, iso });
  }

  const dayItems = items.filter((i) => i.date === selectedDate);

  return (
    <div className="space-y-6">
      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setView('calendar')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
            view === 'calendar'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Monthly Calendar
        </button>
        <button
          type="button"
          onClick={() => setView('list')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
            view === 'list'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Events Directory
        </button>
      </div>

      {view === 'calendar' ? (
        <div className="space-y-6">
          <PageHeader
            meta="Unified Academic Schedule"
            title="Academic Calendar"
            description="Browse institutional events, workshops, and examination windows across a unified monthly calendar."
            actions={
              canCreate ? (
                <button
                  type="button"
                  onClick={() => {
                    setForm((f) => ({ ...f, date: selectedDate }));
                    setModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Event
                </button>
              ) : undefined
            }
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{monthLabel}</h2>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Previous month"
                    onClick={() => setCursor(new Date(year, month - 1, 1))}
                    className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next month"
                    onClick={() => setCursor(new Date(year, month + 1, 1))}
                    className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50">
                {WEEKDAYS.map((w) => (
                  <div key={w} className="py-2 text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {w}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800">
                {cells.map((cell) => {
                  if (cell.day === null) {
                    return <div key={cell.iso} className="min-h-[82px] bg-slate-50/40 dark:bg-slate-950/20" />;
                  }
                  const matches = items.filter((i) => i.date === cell.iso);
                  const isSelected = selectedDate === cell.iso;
                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => setSelectedDate(cell.iso)}
                      className={`min-h-[82px] p-2 text-left flex flex-col gap-1 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50/80 dark:bg-indigo-500/15'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          isSelected
                            ? 'font-bold text-indigo-700 dark:text-indigo-300'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {cell.day}
                      </span>
                      <div className="space-y-0.5 w-full">
                        {matches.slice(0, 2).map((m) => (
                          <p
                            key={m.id}
                            className={`text-[10px] leading-tight truncate font-medium ${
                              m.kind === 'exam'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-indigo-700 dark:text-indigo-400'
                            }`}
                          >
                            {m.title}
                          </p>
                        ))}
                        {matches.length > 2 && (
                          <p className="text-[10px] text-slate-400">+{matches.length - 2} more</p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden h-fit">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white font-mono">{selectedDate}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {dayItems.length} scheduled item{dayItems.length === 1 ? '' : 's'}
                </p>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {dayItems.length === 0 ? (
                  <p className="p-5 text-xs text-slate-500 dark:text-slate-400">
                    Nothing scheduled for this date.
                  </p>
                ) : (
                  dayItems.map((item) => (
                    <div key={item.id} className="p-4 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-indigo-700 dark:text-indigo-400">
                          {item.kind === 'exam' ? 'Examination' : 'Event'}
                        </span>
                        <StatusText value={item.status} />
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{item.meta}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <EventsModule />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Calendar Event">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Event Title</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Date</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm((s) => ({ ...s, date: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm((s) => ({ ...s, category: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option>Academic</option>
                <option>Workshop</option>
                <option>Community</option>
                <option>Competition</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Venue</label>
              <input
                required
                value={form.venue}
                onChange={(e) => setForm((s) => ({ ...s, venue: e.target.value }))}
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
              Publish Event
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
