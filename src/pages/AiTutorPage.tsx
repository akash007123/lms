import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { CheckSquare, MessageSquarePlus, Plus, Send, Square, Trash2 } from 'lucide-react';
import type { RootState } from '../app/store';
import { apiRequest } from '../lib/api';
import { PageHeader } from '../components/ui/PageHeader';

interface Message {
  role: 'user' | 'assistant';
  text: string;
}

interface TutorThread {
  id: string;
  title: string;
  subject: string;
  mode: 'student_tutor' | 'teacher_assistant' | 'executive_advisor';
  messages: Message[];
  updatedAt?: string;
}

interface StudyTask {
  id: string;
  title: string;
  subject: string;
  dueDate: string;
  priority: 'High' | 'Medium' | 'Low';
  completed: boolean;
}

const STARTERS = [
  'Explain wave-particle duality using a simple double-slit analogy',
  'Walk me through why Raft prevents split-brain leader elections',
  'Summarize how CRISPR-Cas9 identifies its target DNA sequence',
  'Create a 5-day revision checklist for linear algebra eigenvalues',
];

const SUBJECTS = ['Physics', 'Computer Science', 'Biological Sciences', 'Mathematics', 'Electrical Engineering', 'Administration'];

export function AiTutorPage() {
  const user = useSelector((s: RootState) => s.auth.user);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'chat' | 'plan'>('chat');
  const [subject, setSubject] = useState('Physics');
  const [mode, setMode] = useState<'student_tutor' | 'teacher_assistant' | 'executive_advisor'>(
    user?.role === 'teacher' ? 'teacher_assistant' : user?.role === 'principal' || user?.role === 'admin' ? 'executive_advisor' : 'student_tutor'
  );
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Study plan form state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState('Physics');
  const [taskDue, setTaskDue] = useState(new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10));
  const [taskPriority, setTaskPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');

  const { data: threadsData } = useQuery({
    queryKey: ['entity', 'tutorThreads', user?.id],
    queryFn: () => apiRequest<{ items: TutorThread[] }>('/api/entities/tutorThreads'),
  });

  const { data: tasksData } = useQuery({
    queryKey: ['entity', 'studyTasks', user?.id],
    queryFn: () => apiRequest<{ items: StudyTask[] }>('/api/entities/studyTasks'),
  });

  const saveThreadMutation = useMutation({
    mutationFn: async (payload: { id?: string | null; title: string; subject: string; mode: string; messages: Message[] }) => {
      if (payload.id) {
        return apiRequest<TutorThread>(`/api/entities/tutorThreads/${payload.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: payload.title,
            subject: payload.subject,
            mode: payload.mode,
            messages: payload.messages,
          }),
        });
      }
      return apiRequest<TutorThread>('/api/entities/tutorThreads', {
        method: 'POST',
        body: JSON.stringify({
          title: payload.title,
          subject: payload.subject,
          mode: payload.mode,
          messages: payload.messages,
        }),
      });
    },
    onSuccess: (saved) => {
      setActiveThreadId(saved.id);
      queryClient.invalidateQueries({ queryKey: ['entity', 'tutorThreads'] });
    },
  });

  const deleteThreadMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/entities/tutorThreads/${id}`, { method: 'DELETE' }),
    onSuccess: (_, id) => {
      if (activeThreadId === id) {
        setActiveThreadId(null);
        setMessages([]);
      }
      queryClient.invalidateQueries({ queryKey: ['entity', 'tutorThreads'] });
    },
  });

  const createTaskMutation = useMutation({
    mutationFn: () =>
      apiRequest<StudyTask>('/api/entities/studyTasks', {
        method: 'POST',
        body: JSON.stringify({
          title: taskTitle.trim(),
          subject: taskSubject,
          dueDate: taskDue,
          priority: taskPriority,
          completed: false,
        }),
      }),
    onSuccess: () => {
      setTaskTitle('');
      queryClient.invalidateQueries({ queryKey: ['entity', 'studyTasks'] });
    },
  });

  const toggleTaskMutation = useMutation({
    mutationFn: (task: StudyTask) =>
      apiRequest<StudyTask>(`/api/entities/studyTasks/${task.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed: !task.completed }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'studyTasks'] });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/entities/studyTasks/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'studyTasks'] });
    },
  });

  function startNewChat() {
    setActiveThreadId(null);
    setMessages([]);
    setError('');
  }

  function selectThread(thread: TutorThread) {
    setActiveThreadId(thread.id);
    setSubject(thread.subject || 'Physics');
    setMode(thread.mode || 'student_tutor');
    setMessages(Array.isArray(thread.messages) ? thread.messages : []);
    setError('');
  }

  async function sendPrompt(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;
    setError('');
    const nextHistory = [...messages, { role: 'user' as const, text: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    try {
      const res = await apiRequest<{ reply: string }>('/api/ai/tutor', {
        method: 'POST',
        body: JSON.stringify({
          prompt: trimmed,
          subject,
          mode,
          history: messages.slice(-8),
        }),
      });
      const updatedMessages: Message[] = [...nextHistory, { role: 'assistant', text: res.reply }];
      setMessages(updatedMessages);
      const title =
        messages.length === 0
          ? trimmed.slice(0, 60)
          : threadsData?.items.find((t) => t.id === activeThreadId)?.title || trimmed.slice(0, 60);
      saveThreadMutation.mutate({
        id: activeThreadId,
        title,
        subject,
        mode,
        messages: updatedMessages,
      });
    } catch (err) {
      setError((err as Error).message);
      // Persist the user prompt thread even when live Gemini key is not configured
      const title =
        messages.length === 0
          ? trimmed.slice(0, 60)
          : threadsData?.items.find((t) => t.id === activeThreadId)?.title || trimmed.slice(0, 60);
      saveThreadMutation.mutate({
        id: activeThreadId,
        title,
        subject,
        mode,
        messages: nextHistory,
      });
    } finally {
      setLoading(false);
    }
  }

  const threads = threadsData?.items || [];
  const tasks = tasksData?.items || [];
  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Gemini AI Learning Assistant"
        title="AI Tutor & Study Plan"
        description="Ask subject questions with saved conversation history, or manage a personal study checklist synced to your account."
        actions={
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                activeTab === 'chat'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              AI Tutor Chat
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('plan')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                activeTab === 'plan'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              My Study Plan ({tasks.length - completedCount})
            </button>
          </div>
        }
      />

      {activeTab === 'plan' ? (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Personal Study Checklist</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Private to your account · {completedCount} of {tasks.length} completed
                </p>
              </div>
              {tasks.length > 0 && (
                <div className="w-36 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-indigo-700 dark:bg-indigo-500 transition-all"
                    style={{ width: `${Math.round((completedCount / tasks.length) * 100)}%` }}
                  />
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (taskTitle.trim()) createTaskMutation.mutate();
              }}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
            >
              <input
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Add study goal (e.g., Derive Schrödinger equation for infinite well)…"
                className="sm:col-span-5 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <select
                value={taskSubject}
                onChange={(e) => setTaskSubject(e.target.value)}
                aria-label="Task subject"
                className="sm:col-span-2 px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input
                type="date"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value)}
                aria-label="Due date"
                className="sm:col-span-2 px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as 'High' | 'Medium' | 'Low')}
                aria-label="Task priority"
                className="sm:col-span-1 px-2 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value="High">High</option>
                <option value="Medium">Med</option>
                <option value="Low">Low</option>
              </select>
              <button
                type="submit"
                disabled={!taskTitle.trim() || createTaskMutation.isPending}
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Task
              </button>
            </form>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-2">
              {tasks.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
                  No study tasks yet. Add your first revision milestone above.
                </p>
              ) : (
                tasks.map((task) => (
                  <div key={task.id} className="py-3 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleTaskMutation.mutate(task)}
                      className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      {task.completed ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className={`text-sm font-medium ${task.completed ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                          {task.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {task.subject} · Due {task.dueDate} · {task.priority} priority
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTaskMutation.mutate(task.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                      aria-label="Delete study task"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {[
                { id: 'student_tutor', label: 'Student Tutor' },
                { id: 'teacher_assistant', label: 'Teacher Assistant' },
                { id: 'executive_advisor', label: 'Executive Advisor' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id as typeof mode)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    mode === m.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              aria-label="Subject context"
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Saved Conversation Sidebar */}
            <aside className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col max-h-[560px] overflow-hidden">
              <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900 dark:text-white">Saved Threads</span>
                <button
                  type="button"
                  onClick={startNewChat}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer"
                >
                  <MessageSquarePlus className="w-3 h-3" />
                  New Chat
                </button>
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {threads.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500 dark:text-slate-400">
                    Your conversations will be saved here automatically.
                  </p>
                ) : (
                  threads.map((t) => (
                    <div
                      key={t.id}
                      className={`flex items-start justify-between gap-2 px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                        activeThreadId === t.id ? 'bg-indigo-50/70 dark:bg-indigo-500/10' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => selectThread(t)}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <p className="text-xs font-medium text-slate-900 dark:text-white truncate">{t.title}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t.subject} · {Array.isArray(t.messages) ? t.messages.length : 0} msgs
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteThreadMutation.mutate(t.id)}
                        className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer"
                        aria-label="Delete conversation"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </aside>

            {/* Main Chat Surface */}
            <div className="lg:col-span-9 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col min-h-[480px] max-h-[560px]">
              <div className="flex-1 p-5 space-y-4 overflow-y-auto">
                {messages.length === 0 ? (
                  <div className="py-10 space-y-5 max-w-2xl mx-auto">
                    <div className="text-center space-y-1">
                      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                        Start a guided session in {subject}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Choose a prompt below or type any concept, problem, or teaching goal.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {STARTERS.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => sendPrompt(s)}
                          className="p-3.5 text-left rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-xs text-slate-700 dark:text-slate-300 leading-relaxed cursor-pointer"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((m, idx) => (
                    <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                        {m.role === 'user' ? 'You' : 'Gemini Tutor'}
                      </span>
                      <div
                        className={`max-w-3xl px-4 py-3 rounded-xl text-sm whitespace-pre-wrap leading-relaxed ${
                          m.role === 'user'
                            ? 'bg-indigo-700 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  ))
                )}
                {loading && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 animate-pulse">Drafting explanation…</p>
                )}
                {error && (
                  <div className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
                    {error}
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendPrompt(input);
                }}
                className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask a question about any topic or request a worked example…"
                  className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600/30"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || loading}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  Ask
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
