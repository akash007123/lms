import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { store, type RootState } from './app/store';
import { clearSession, setSession } from './app/authSlice';
import { apiRequest } from './lib/api';
import { AppShell } from './components/layout/AppShell';
import { HubTabs, type HubTab } from './components/ui/HubTabs';
import { HUB_TABS } from './config/navigation';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { CoursesPage } from './pages/CoursesPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { OnlineExamPage } from './pages/OnlineExamPage';
import { AttendancePage } from './pages/AttendancePage';
import { TimetablePage } from './pages/TimetablePage';
import { CalendarEventsPage } from './pages/CalendarEventsPage';
import { FeesPage } from './pages/FeesPage';
import { MessagingPage } from './pages/MessagingPage';
import { LiveClassroomPage } from './pages/LiveClassroomPage';
import { ReportCardPage } from './pages/ReportCardPage';
import { SettingsPage } from './pages/SettingsPage';
import { ReportsPage } from './pages/ReportsPage';
import { VideosPage } from './pages/VideosPage';
import { AssignmentsPage } from './pages/AssignmentsPage';
import { AiTutorPage } from './pages/AiTutorPage';
import { AiRagPage } from './pages/AiRagPage';
import { AiStudioPage } from './pages/AiStudioPage';
import { AiQuestionPaperPage } from './pages/AiQuestionPaperPage';
import { AiQuizPage } from './pages/AiQuizPage';
import { AiEvaluatorPage } from './pages/AiEvaluatorPage';
import { AiVoicePage } from './pages/AiVoicePage';
import {
  AuditLogsModule,
  ClassesModule,
  CurriculumModule,
  DepartmentsModule,
  ExamsModule,
  ForumsModule,
  GamificationModule,
  HomeworkModule,
  HostelModule,
  InstitutionsModule,
  LibraryModule,
  MaterialsModule,
  NotificationsModule,
  ParentsModule,
  QuestionBankModule,
  ResultsModule,
  StudentsModule,
  SubjectsModule,
  SupportModule,
  TeachersModule,
  TransportModule,
} from './config/crudModules';
import type { AuthUser, UserRole } from './types';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 25_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function RoleGuard({ roles, children }: { roles?: UserRole[]; children: React.ReactNode }) {
  const user = useSelector((s: RootState) => s.auth.user);
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 max-w-lg mx-auto mt-10 text-center space-y-2">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-white">Access Restricted</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Your current role does not have permission to open this module.
        </p>
      </div>
    );
  }
  return <>{children}</>;
}

function WithHub({ tabs, children }: { tabs: HubTab[]; children: React.ReactNode }) {
  return (
    <>
      <HubTabs tabs={tabs} />
      {children}
    </>
  );
}

function AppRoutes() {
  const dispatch = useDispatch();
  const { user, bootstrapped } = useSelector((s: RootState) => s.auth);

  // Restore verified httpOnly cookie session across full page refreshes
  useEffect(() => {
    let cancelled = false;
    apiRequest<{ user: AuthUser; token: string; institutionOverride?: string | null }>('/api/auth/me')
      .then((res) => {
        if (!cancelled) {
          dispatch(setSession(res));
        }
      })
      .catch(() => {
        if (!cancelled) {
          dispatch(clearSession());
        }
      });
    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  if (!bootstrapped) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0B1120]">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Loading workspace…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="/" element={<DashboardPage />} />

        {/* Analytics Hub */}
        <Route path="/analytics" element={<WithHub tabs={HUB_TABS.analytics}><AnalyticsPage mode="performance" /></WithHub>} />
        <Route path="/ai-predictive" element={<RoleGuard roles={['super_admin', 'admin', 'principal', 'teacher']}><WithHub tabs={HUB_TABS.analytics}><AnalyticsPage mode="predictive" /></WithHub></RoleGuard>} />

        {/* Institutions & People Hub */}
        <Route path="/institutions" element={<RoleGuard roles={['super_admin', 'admin', 'principal']}><InstitutionsModule /></RoleGuard>} />
        <Route path="/students" element={<RoleGuard roles={['super_admin', 'admin', 'principal', 'teacher']}><WithHub tabs={HUB_TABS.people}><StudentsModule /></WithHub></RoleGuard>} />
        <Route path="/teachers" element={<RoleGuard roles={['super_admin', 'admin', 'principal', 'teacher']}><WithHub tabs={HUB_TABS.people}><TeachersModule /></WithHub></RoleGuard>} />
        <Route path="/parents" element={<WithHub tabs={HUB_TABS.people}><ParentsModule /></WithHub>} />

        {/* Structure Hub */}
        <Route path="/departments" element={<WithHub tabs={HUB_TABS.structure}><DepartmentsModule /></WithHub>} />
        <Route path="/classes" element={<WithHub tabs={HUB_TABS.structure}><ClassesModule /></WithHub>} />
        <Route path="/subjects" element={<WithHub tabs={HUB_TABS.structure}><SubjectsModule /></WithHub>} />

        {/* Academics & Course Workspace Hub */}
        <Route path="/courses" element={<WithHub tabs={HUB_TABS.academics}><CoursesPage /></WithHub>} />
        <Route path="/courses/:id" element={<CourseDetailPage />} />
        <Route path="/curriculum" element={<WithHub tabs={HUB_TABS.academics}><CurriculumModule /></WithHub>} />
        <Route path="/materials" element={<WithHub tabs={HUB_TABS.academics}><MaterialsModule /></WithHub>} />
        <Route path="/videos" element={<WithHub tabs={HUB_TABS.academics}><VideosPage /></WithHub>} />

        {/* Classroom Hub */}
        <Route path="/classroom" element={<WithHub tabs={HUB_TABS.classroom}><LiveClassroomPage mode="digital" /></WithHub>} />
        <Route path="/live-classes" element={<WithHub tabs={HUB_TABS.classroom}><LiveClassroomPage mode="live" /></WithHub>} />

        {/* Coursework Hub */}
        <Route path="/assignments" element={<WithHub tabs={HUB_TABS.coursework}><AssignmentsPage /></WithHub>} />
        <Route path="/homework" element={<WithHub tabs={HUB_TABS.coursework}><HomeworkModule /></WithHub>} />

        {/* Examinations Hub */}
        <Route path="/online-exam" element={<WithHub tabs={HUB_TABS.exams}><OnlineExamPage /></WithHub>} />
        <Route path="/exams" element={<WithHub tabs={HUB_TABS.exams}><ExamsModule /></WithHub>} />
        <Route path="/question-bank" element={<RoleGuard roles={['super_admin', 'admin', 'principal', 'teacher']}><WithHub tabs={HUB_TABS.exams}><QuestionBankModule /></WithHub></RoleGuard>} />

        {/* Results & Records Hub */}
        <Route path="/results" element={<WithHub tabs={HUB_TABS.results}><ResultsModule /></WithHub>} />
        <Route path="/report-cards" element={<WithHub tabs={HUB_TABS.results}><ReportCardPage mode="report-card" /></WithHub>} />
        <Route path="/certificates" element={<WithHub tabs={HUB_TABS.results}><ReportCardPage mode="certificates" /></WithHub>} />

        {/* Dedicated Interactive Attendance & Timetable */}
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/timetable" element={<TimetablePage />} />

        {/* AI Suite */}
        <Route path="/ai-tutor" element={<AiTutorPage />} />
        <Route path="/ai-rag" element={<AiRagPage />} />
        <Route path="/ai-studio" element={<WithHub tabs={HUB_TABS.aiTools}><AiStudioPage /></WithHub>} />
        <Route path="/ai-quiz" element={<WithHub tabs={HUB_TABS.aiTools}><AiQuizPage /></WithHub>} />
        <Route path="/ai-question-paper" element={<RoleGuard roles={['super_admin', 'admin', 'principal', 'teacher']}><WithHub tabs={HUB_TABS.aiTools}><AiQuestionPaperPage /></WithHub></RoleGuard>} />
        <Route path="/ai-evaluator" element={<RoleGuard roles={['super_admin', 'admin', 'principal', 'teacher']}><WithHub tabs={HUB_TABS.aiTools}><AiEvaluatorPage /></WithHub></RoleGuard>} />
        <Route path="/ai-voice" element={<AiVoicePage />} />

        {/* Campus Operations & Finance */}
        <Route path="/fees" element={<RoleGuard roles={['super_admin', 'admin', 'principal', 'student']}><FeesPage /></RoleGuard>} />
        <Route path="/calendar" element={<CalendarEventsPage defaultView="calendar" />} />
        <Route path="/events" element={<CalendarEventsPage defaultView="list" />} />
        <Route path="/library" element={<WithHub tabs={HUB_TABS.campus}><LibraryModule /></WithHub>} />
        <Route path="/transport" element={<WithHub tabs={HUB_TABS.campus}><TransportModule /></WithHub>} />
        <Route path="/hostel" element={<RoleGuard roles={['super_admin', 'admin', 'principal', 'student']}><WithHub tabs={HUB_TABS.campus}><HostelModule /></WithHub></RoleGuard>} />
        <Route path="/support" element={<WithHub tabs={HUB_TABS.campus}><SupportModule /></WithHub>} />

        {/* Community Hub */}
        <Route path="/messages" element={<WithHub tabs={HUB_TABS.community}><MessagingPage /></WithHub>} />
        <Route path="/forums" element={<WithHub tabs={HUB_TABS.community}><ForumsModule /></WithHub>} />
        <Route path="/notifications" element={<WithHub tabs={HUB_TABS.community}><NotificationsModule /></WithHub>} />
        <Route path="/gamification" element={<WithHub tabs={HUB_TABS.community}><GamificationModule /></WithHub>} />

        {/* Administration */}
        <Route path="/reports" element={<RoleGuard roles={['super_admin', 'admin', 'principal']}><ReportsPage /></RoleGuard>} />
        <Route path="/settings" element={<RoleGuard roles={['super_admin', 'admin', 'principal']}><SettingsPage /></RoleGuard>} />
        <Route path="/audit-logs" element={<RoleGuard roles={['super_admin', 'admin', 'principal']}><AuditLogsModule /></RoleGuard>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </QueryClientProvider>
    </Provider>
  );
}
