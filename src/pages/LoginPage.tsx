import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { ArrowRight } from 'lucide-react';
import { setSession } from '../app/authSlice';
import { showToast } from '../app/uiSlice';
import { apiRequest } from '../lib/api';
import type { AuthUser, UserRole } from '../types';

const HERO_IMG = '/src/assets/images/campus_hero_auth_1797942888556.jpg';

interface RoleOption {
  id: UserRole;
  label: string;
  summary: string;
}

export function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'demo' | 'login' | 'register'>('demo');
  const [demoEnabled, setDemoEnabled] = useState(true);
  const [roles, setRoles] = useState<RoleOption[]>([
    { id: 'super_admin', label: 'Super Admin', summary: 'Multi-tenant platform governance, institutions & security' },
    { id: 'admin', label: 'Admin', summary: 'Campus ERP, users, fees, transport, hostel & settings' },
    { id: 'principal', label: 'Principal', summary: 'Academic oversight, analytics, attendance & faculty reports' },
    { id: 'teacher', label: 'Teacher', summary: 'Courses, live classes, AI studio, grading & attendance' },
    { id: 'student', label: 'Student', summary: 'Learning workspace, exams, AI tutor, RAG & voice study' },
  ]);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [regRole, setRegRole] = useState<Exclude<UserRole, 'super_admin'>>('student');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ demoModeEnabled: boolean; roles: RoleOption[] }>('/api/auth/config')
      .then((res) => {
        setDemoEnabled(res.demoModeEnabled);
        if (Array.isArray(res.roles) && res.roles.length > 0) setRoles(res.roles);
        if (!res.demoModeEnabled) setTab('login');
      })
      .catch(() => {
        // Keep defaults if config fetch fails briefly during boot
      });
  }, []);

  async function enterDemoRole(role: UserRole) {
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/demo-session', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      dispatch(setSession(res));
      dispatch(showToast({ message: `Signed in as ${res.user.name}`, kind: 'success' }));
      navigate('/');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (tab === 'login') {
        const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        dispatch(setSession(res));
      } else {
        const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, password, role: regRole }),
        });
        dispatch(setSession(res));
      }
      navigate('/');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-[#0B1120]">
      {/* Left Architectural Visual Panel */}
      <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 overflow-hidden bg-slate-900">
        <img
          src={HERO_IMG}
          alt="Modern university library atrium with natural daylight"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/20" />
        <div className="relative z-10 p-12 xl:p-16 flex flex-col justify-between h-full w-full text-white">
          <div className="font-display text-xl font-bold tracking-tight">Scholaris</div>
          <div className="max-w-xl space-y-5">
            <h1 className="font-display text-4xl xl:text-5xl font-semibold leading-tight tracking-tight [text-wrap:balance]">
              Enterprise learning, campus operations, and grounded AI in one workspace.
            </h1>
            <p className="text-sm xl:text-base text-slate-200 leading-relaxed max-w-lg">
              Multi-tenant role-based dashboards for institutions, faculty, and scholars—powered by MongoDB Atlas Vector Search, Gemini tutoring agents, and real-time classrooms.
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-slate-300 border-t border-white/20">
              <span>5 Role Workspaces</span>
              <span aria-hidden="true">·</span>
              <span>RAG Vector Search</span>
              <span aria-hidden="true">·</span>
              <span>Real-Time Classrooms</span>
              <span aria-hidden="true">·</span>
              <span>Multi-Tenant Ready</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-6 py-10 sm:px-12 xl:px-16">
        <div className="w-full max-w-md mx-auto space-y-6">
          <div className="space-y-1.5">
            <p className="lg:hidden font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white mb-4">
              Scholaris
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Access your workspace
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Choose a role workspace or sign in with your institutional account.
            </p>
          </div>

          {/* Segmented Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {demoEnabled && (
              <button
                type="button"
                onClick={() => {
                  setTab('demo');
                  setError('');
                }}
                className={`flex-1 px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'demo'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Role Workspaces
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError('');
              }}
              className={`flex-1 px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'login'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError('');
              }}
              className={`flex-1 px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'register'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {tab === 'demo' && demoEnabled ? (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
              {roles.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  disabled={loading}
                  onClick={() => enterDemoRole(r.id)}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors disabled:opacity-60 cursor-pointer group"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{r.label}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{r.summary}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-700 dark:group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                </button>
              ))}
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {tab === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Dr. Sarah Jenkins"
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600/30"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Institutional Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@meridian.edu"
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600/30"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={tab === 'register' ? 8 : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={tab === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600/30"
                />
              </div>

              {tab === 'register' && (
                <div>
                  <label htmlFor="auth-role" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Account Role
                  </label>
                  <select
                    id="auth-role"
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as Exclude<UserRole, 'super_admin'>)}
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600/30"
                  >
                    <option value="student">Student</option>
                    <option value="teacher">Teacher</option>
                    <option value="principal">Principal</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Authenticating…' : tab === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
