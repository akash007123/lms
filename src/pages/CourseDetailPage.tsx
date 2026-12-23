import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowLeft, BookOpen, CheckCircle2, FileText, PlayCircle, ClipboardList } from 'lucide-react';
import type { RootState } from '../app/store';
import { showToast } from '../app/uiSlice';
import { apiRequest } from '../lib/api';
import { canEditCollection } from '../lib/permissions';
import { StatusText } from '../components/ui/PageHeader';

type TabId = 'syllabus' | 'materials' | 'videos' | 'assessments';

export function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const user = useSelector((s: RootState) => s.auth.user);
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const canEdit = canEditCollection(user?.role, 'curriculum');

  const [tab, setTab] = useState<TabId>('syllabus');

  const { data: coursesData, isLoading } = useQuery({
    queryKey: ['entity', 'courses'],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/courses'),
  });
  const { data: curriculumData } = useQuery({
    queryKey: ['entity', 'curriculum'],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/curriculum'),
  });
  const { data: materialsData } = useQuery({
    queryKey: ['entity', 'materials'],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/materials'),
  });
  const { data: videosData } = useQuery({
    queryKey: ['entity', 'videos'],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/videos'),
  });
  const { data: assignmentsData } = useQuery({
    queryKey: ['entity', 'assignments'],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/assignments'),
  });
  const { data: examsData } = useQuery({
    queryKey: ['entity', 'exams'],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/exams'),
  });

  const toggleUnitMutation = useMutation({
    mutationFn: (unit: Record<string, unknown>) => {
      const done = unit.status === 'Completed';
      return apiRequest(`/api/entities/curriculum/${String(unit.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: done ? 'In Progress' : 'Completed',
          progress: done ? 60 : 100,
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'curriculum'] });
      dispatch(showToast({ message: 'Syllabus unit progress updated.', kind: 'success' }));
    },
    onError: (err: Error) => dispatch(showToast({ message: err.message, kind: 'error' })),
  });

  const course = (coursesData?.items || []).find((c) => String(c.id) === id);

  if (isLoading) {
    return <div className="h-64 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />;
  }

  if (!course) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 max-w-lg mx-auto text-center space-y-3">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-white">Course Not Found</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">This course may have been removed or belongs to another tenant.</p>
        <Link to="/courses" className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Courses
        </Link>
      </div>
    );
  }

  const courseCode = String(course.code || '').toLowerCase();
  const courseDept = String(course.department || '').toLowerCase();
  const courseTitle = String(course.title || '').toLowerCase();

  const units = (curriculumData?.items || []).filter((u) => {
    const subj = String(u.subject || '').toLowerCase();
    return subj.includes(courseTitle.split(' ')[0]) || subj.includes(courseDept.split(' ')[0]) || subj.includes(courseCode);
  });
  const materials = (materialsData?.items || []).filter((m) =>
    String(m.subject || '').toLowerCase().includes(courseDept.split(' ')[0])
  );
  const videos = (videosData?.items || []).filter((v) =>
    String(v.course || '').toLowerCase() === courseCode
  );
  const assignments = (assignmentsData?.items || []).filter((a) =>
    String(a.course || '').toLowerCase() === courseCode
  );
  const exams = (examsData?.items || []).filter((e) =>
    String(e.course || '').toLowerCase() === courseCode
  );

  const tabs: Array<{ id: TabId; label: string; count: number; icon: typeof BookOpen }> = [
    { id: 'syllabus', label: 'Syllabus & Units', count: units.length, icon: BookOpen },
    { id: 'materials', label: 'Materials & Notes', count: materials.length, icon: FileText },
    { id: 'videos', label: 'Recorded Lectures', count: videos.length, icon: PlayCircle },
    { id: 'assessments', label: 'Assignments & Exams', count: assignments.length + exams.length, icon: ClipboardList },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/courses"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-indigo-700 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Course Catalog
        </Link>
        <Link
          to="/ai-tutor"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-700 hover:bg-indigo-800 text-white"
        >
          Ask AI Tutor
        </Link>
      </div>

      {/* Course Hero Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 aspect-[16/9] lg:aspect-auto bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <img
            src={String(course.banner || '/src/assets/images/course_banner_physics_1797942892253.jpg')}
            alt={String(course.title)}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-7 p-6 lg:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
              <span>{String(course.code)}</span>
              <span aria-hidden="true">·</span>
              <span>{String(course.department)}</span>
              <span aria-hidden="true">·</span>
              <StatusText value={String(course.status || 'Active')} />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tracking-tight">
              {String(course.title)}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
              {String(course.description || 'Structured academic course workspace.')}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Instructor</p>
              <p className="text-xs font-semibold text-slate-900 dark:text-white mt-0.5 truncate">{String(course.instructor)}</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Enrolled</p>
              <p className="text-sm font-mono font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">{Number(course.enrolled || 0)}</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Modules</p>
              <p className="text-sm font-mono font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">{Number(course.modules || 0)}</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Completion</p>
              <p className="text-sm font-mono font-semibold text-indigo-700 dark:text-indigo-400 tabular-nums mt-0.5">{Number(course.completion || 0)}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-indigo-700 dark:border-indigo-400 text-indigo-800 dark:text-indigo-300'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">{t.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      {tab === 'syllabus' && (
        <div className="space-y-3">
          {units.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-500 dark:text-slate-400">
              No syllabus units linked to this course yet. Add units in Curriculum & Syllabus.
            </div>
          ) : (
            units.map((u) => (
              <div
                key={String(u.id)}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">{Number(u.hours || 0)} hrs</span>
                    <span aria-hidden="true">·</span>
                    <StatusText value={String(u.status || 'Scheduled')} />
                  </div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{String(u.unit)}</h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{String(u.topics || '')}</p>
                  <div className="pt-2 max-w-sm">
                    <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-700 dark:bg-indigo-500 rounded-full"
                        style={{ width: `${Number(u.progress || 0)}%` }}
                      />
                    </div>
                  </div>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    disabled={toggleUnitMutation.isPending}
                    onClick={() => toggleUnitMutation.mutate(u)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    {u.status === 'Completed' ? 'Reopen Unit' : 'Mark Completed'}
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'materials' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
          {materials.length === 0 ? (
            <p className="p-6 text-sm text-slate-500 dark:text-slate-400">No study materials uploaded for this department yet.</p>
          ) : (
            materials.map((m) => (
              <div key={String(m.id)} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{String(m.title)}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {String(m.type)} · {String(m.size || '—')} · {String(m.uploadedBy || 'Faculty')}
                  </p>
                </div>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {Number(m.downloads || 0)} downloads
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'videos' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {videos.length === 0 ? (
            <div className="col-span-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-500 dark:text-slate-400">
              No recorded lectures published for {String(course.code)} yet.
            </div>
          ) : (
            videos.map((v) => (
              <article key={String(v.id)} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="aspect-[16/9] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <img
                    src={String(v.thumbnail || course.banner)}
                    alt={String(v.title)}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 space-y-1">
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {String(v.duration)} · {Number(v.views || 0)} views
                  </p>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{String(v.title)}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{String(v.instructor)}</p>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'assessments' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Assignments</h2>
              <Link to="/assignments" className="text-xs text-indigo-700 dark:text-indigo-400 hover:underline">Manage all</Link>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {assignments.length === 0 ? (
                <p className="p-5 text-xs text-slate-500 dark:text-slate-400">No active assignments.</p>
              ) : (
                assignments.map((a) => (
                  <div key={String(a.id)} className="p-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{String(a.title)}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        Due {String(a.dueDate)} · {Number(a.submitted || 0)}/{Number(a.totalStudents || 0)} submitted
                      </p>
                    </div>
                    <StatusText value={String(a.status || 'Open')} />
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Examinations</h2>
              <Link to="/online-exam" className="text-xs text-indigo-700 dark:text-indigo-400 hover:underline">Open exam portal</Link>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {exams.length === 0 ? (
                <p className="p-5 text-xs text-slate-500 dark:text-slate-400">No scheduled exams.</p>
              ) : (
                exams.map((e) => (
                  <div key={String(e.id)} className="p-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{String(e.title)}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {String(e.date)} · {Number(e.durationMin || 0)} min · {Number(e.totalMarks || 0)} marks
                      </p>
                    </div>
                    <StatusText value={String(e.status || 'Scheduled')} />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
