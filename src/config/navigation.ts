import type { NavItem, UserRole } from '../types';
import type { HubTab } from '../components/ui/HubTabs';

const ALL: UserRole[] = ['super_admin', 'admin', 'principal', 'teacher', 'student'];
const LEADERSHIP: UserRole[] = ['super_admin', 'admin', 'principal'];
const STAFF: UserRole[] = ['super_admin', 'admin', 'principal', 'teacher'];

export const NAV_GROUPS = [
  'Overview',
  'Academics',
  'Classroom & Exams',
  'AI Suite',
  'Campus & Comms',
  'Administration',
] as const;

// Consolidated, role-focused primary sidebar (every sibling module remains reachable via hub tabs & Quick Jump)
export const NAV_ITEMS: NavItem[] = [
  // Overview
  { id: 'dashboard', label: 'Dashboard', path: '/', group: 'Overview', roles: ALL, icon: 'LayoutDashboard', description: 'Role-specific KPIs, charts, and daily schedule' },
  { id: 'analytics', label: 'Analytics & Risk', path: '/analytics', group: 'Overview', roles: ALL, icon: 'TrendingUp', description: 'Academic metrics and AI early-warning insights' },

  // Academics
  { id: 'courses', label: 'Courses & Content', path: '/courses', group: 'Academics', roles: ALL, icon: 'BookOpen', description: 'Courses, syllabus, materials, and recorded lectures' },
  { id: 'institutions', label: 'Institutions', path: '/institutions', group: 'Academics', roles: LEADERSHIP, icon: 'Building2', description: 'Multi-tenant school & college organizations' },
  { id: 'people', label: 'People Directory', path: '/students', group: 'Academics', roles: STAFF, icon: 'Users', description: 'Students, faculty roster, and parent contacts' },
  { id: 'structure', label: 'Departments & Classes', path: '/departments', group: 'Academics', roles: ALL, icon: 'Layers', description: 'Departments, class sections, and subjects' },

  // Classroom & Exams
  { id: 'classroom', label: 'Live Classroom', path: '/classroom', group: 'Classroom & Exams', roles: ALL, icon: 'Video', description: 'Digital classroom and live Socket.IO sessions' },
  { id: 'coursework', label: 'Coursework', path: '/assignments', group: 'Classroom & Exams', roles: ALL, icon: 'ClipboardList', description: 'Assignments and daily homework exercises' },
  { id: 'exams', label: 'Examinations', path: '/online-exam', group: 'Classroom & Exams', roles: ALL, icon: 'FileCheck2', description: 'Online exam portal, schedules, and question bank' },
  { id: 'results', label: 'Results & Records', path: '/results', group: 'Classroom & Exams', roles: ALL, icon: 'Award', description: 'Grades, printable report cards, and certificates' },
  { id: 'attendance', label: 'Attendance', path: '/attendance', group: 'Classroom & Exams', roles: ALL, icon: 'CalendarCheck', description: 'Bulk daily roll-call register and logs' },
  { id: 'timetable', label: 'Timetable', path: '/timetable', group: 'Classroom & Exams', roles: ALL, icon: 'Clock', description: 'Weekly visual class timetable grid' },

  // AI Suite
  { id: 'ai-tutor', label: 'AI Student Tutor', path: '/ai-tutor', group: 'AI Suite', roles: ALL, icon: 'Bot', description: 'Interactive Gemini tutoring across every subject' },
  { id: 'ai-rag', label: 'RAG Knowledge Base', path: '/ai-rag', group: 'AI Suite', roles: ALL, icon: 'SearchCheck', description: 'Upload documents & query via vector search' },
  { id: 'ai-studio', label: 'AI Tools Studio', path: '/ai-studio', group: 'AI Suite', roles: ALL, icon: 'Wand2', description: 'Content studio, question papers, quizzes, and grading' },
  { id: 'ai-voice', label: 'AI Voice Assistant', path: '/ai-voice', group: 'AI Suite', roles: ALL, icon: 'Mic', description: 'Speech synthesis & spoken question transcription' },

  // Campus & Comms
  { id: 'fees', label: 'Fees & Receipts', path: '/fees', group: 'Campus & Comms', roles: ['super_admin', 'admin', 'principal', 'student'], icon: 'CreditCard', description: 'Invoices, settlements, and printable receipts' },
  { id: 'calendar', label: 'Calendar & Events', path: '/calendar', group: 'Campus & Comms', roles: ALL, icon: 'CalendarDays', description: 'Monthly academic calendar and campus events' },
  { id: 'campus', label: 'Campus Services', path: '/library', group: 'Campus & Comms', roles: ALL, icon: 'BookCopy', description: 'Library, transport, hostel, and counseling support' },
  { id: 'community', label: 'Community & Chat', path: '/messages', group: 'Campus & Comms', roles: ALL, icon: 'MessageSquare', description: 'Real-time chat, forums, announcements & leaderboard' },

  // Administration
  { id: 'reports', label: 'Reports & Exports', path: '/reports', group: 'Administration', roles: LEADERSHIP, icon: 'Download', description: 'One-click CSV exports and AI executive briefs' },
  { id: 'settings', label: 'System Settings', path: '/settings', group: 'Administration', roles: LEADERSHIP, icon: 'Settings', description: 'Academic year, grading policy & vector index config' },
  { id: 'audit-logs', label: 'Audit Logs', path: '/audit-logs', group: 'Administration', roles: LEADERSHIP, icon: 'ShieldCheck', description: 'Security events, mutations, and RBAC activity trail' },
];

// Extended index for Quick Jump Search so every single route remains directly searchable
export const SEARCH_MODULES: NavItem[] = [
  ...NAV_ITEMS,
  { id: 'ai-predictive', label: 'AI Risk Insights', path: '/ai-predictive', group: 'Overview', roles: STAFF, icon: 'Radar', description: 'Early warning attendance & grade risk' },
  { id: 'curriculum', label: 'Curriculum & Syllabus', path: '/curriculum', group: 'Academics', roles: ALL, icon: 'FileText', description: 'Units, topics, and syllabus progress' },
  { id: 'materials', label: 'Learning Materials', path: '/materials', group: 'Academics', roles: ALL, icon: 'FolderOpen', description: 'Lecture decks, notes, and workbooks' },
  { id: 'videos', label: 'Recorded Lectures', path: '/videos', group: 'Academics', roles: ALL, icon: 'PlayCircle', description: 'Video archive' },
  { id: 'teachers', label: 'Faculty & Staff', path: '/teachers', group: 'Academics', roles: STAFF, icon: 'GraduationCap', description: 'Faculty roster & workloads' },
  { id: 'parents', label: 'Parent Portal', path: '/parents', group: 'Academics', roles: ALL, icon: 'UsersRound', description: 'Guardian contacts & alerts' },
  { id: 'classes', label: 'Classes & Sections', path: '/classes', group: 'Academics', roles: ALL, icon: 'BookMarked', description: 'Cohorts and rooms' },
  { id: 'subjects', label: 'Subjects', path: '/subjects', group: 'Academics', roles: ALL, icon: 'Library', description: 'Core & elective subjects' },
  { id: 'live-classes', label: 'Live Online Classes', path: '/live-classes', group: 'Classroom & Exams', roles: ALL, icon: 'Video', description: 'Real-time sessions' },
  { id: 'homework', label: 'Homework', path: '/homework', group: 'Classroom & Exams', roles: ALL, icon: 'NotebookPen', description: 'Daily practice exercises' },
  { id: 'exams-schedule', label: 'Exam Schedule', path: '/exams', group: 'Classroom & Exams', roles: ALL, icon: 'FileCheck2', description: 'Scheduled exam dates & venues' },
  { id: 'question-bank', label: 'Question Bank', path: '/question-bank', group: 'Classroom & Exams', roles: STAFF, icon: 'Database', description: 'Reusable question library' },
  { id: 'report-cards', label: 'Report Cards', path: '/report-cards', group: 'Classroom & Exams', roles: ALL, icon: 'Printer', description: 'Printable academic transcripts' },
  { id: 'certificates', label: 'Certificates', path: '/certificates', group: 'Classroom & Exams', roles: ALL, icon: 'BadgeCheck', description: 'Verified honors & awards' },
  { id: 'ai-question-paper', label: 'AI Question Paper', path: '/ai-question-paper', group: 'AI Suite', roles: STAFF, icon: 'FileSpreadsheet', description: 'Exam paper generator' },
  { id: 'ai-quiz', label: 'AI Quiz & Flashcards', path: '/ai-quiz', group: 'AI Suite', roles: ALL, icon: 'Layers3', description: 'Practice quizzes & active recall' },
  { id: 'ai-evaluator', label: 'AI Answer Evaluator', path: '/ai-evaluator', group: 'AI Suite', roles: STAFF, icon: 'CheckSquare', description: 'Rubric-based grading assistant' },
  { id: 'transport', label: 'Transport', path: '/transport', group: 'Campus & Comms', roles: ALL, icon: 'Bus', description: 'Bus routes & vehicles' },
  { id: 'hostel', label: 'Hostel', path: '/hostel', group: 'Campus & Comms', roles: ['super_admin', 'admin', 'principal', 'student'], icon: 'Home', description: 'Residence halls & rooms' },
  { id: 'support', label: 'Support & Counseling', path: '/support', group: 'Campus & Comms', roles: ALL, icon: 'LifeBuoy', description: 'Advising & wellbeing tickets' },
  { id: 'forums', label: 'Discussion Forums', path: '/forums', group: 'Campus & Comms', roles: ALL, icon: 'MessagesSquare', description: 'Course Q&A threads' },
  { id: 'notifications', label: 'Announcements', path: '/notifications', group: 'Campus & Comms', roles: ALL, icon: 'Bell', description: 'Institutional broadcasts' },
  { id: 'gamification', label: 'Leaderboard & XP', path: '/gamification', group: 'Campus & Comms', roles: ALL, icon: 'Trophy', description: 'Streaks, badges & XP' },
];

export const HUB_TABS: Record<string, HubTab[]> = {
  analytics: [
    { label: 'Performance Analytics', path: '/analytics' },
    { label: 'AI Risk Insights', path: '/ai-predictive', roles: STAFF },
  ],
  academics: [
    { label: 'Courses', path: '/courses' },
    { label: 'Curriculum & Syllabus', path: '/curriculum' },
    { label: 'Learning Materials', path: '/materials' },
    { label: 'Recorded Lectures', path: '/videos' },
  ],
  people: [
    { label: 'Students', path: '/students', roles: STAFF },
    { label: 'Faculty & Staff', path: '/teachers', roles: STAFF },
    { label: 'Parent Portal', path: '/parents' },
  ],
  structure: [
    { label: 'Departments', path: '/departments' },
    { label: 'Classes & Sections', path: '/classes' },
    { label: 'Subjects', path: '/subjects' },
  ],
  classroom: [
    { label: 'Digital Classroom', path: '/classroom' },
    { label: 'Live Online Classes', path: '/live-classes' },
  ],
  coursework: [
    { label: 'Assignments', path: '/assignments' },
    { label: 'Homework', path: '/homework' },
  ],
  exams: [
    { label: 'Online Examination', path: '/online-exam' },
    { label: 'Exam Schedule', path: '/exams' },
    { label: 'Question Bank', path: '/question-bank', roles: STAFF },
  ],
  results: [
    { label: 'Results & Grades', path: '/results' },
    { label: 'Report Cards', path: '/report-cards' },
    { label: 'Certificates', path: '/certificates' },
  ],
  aiTools: [
    { label: 'Content Studio', path: '/ai-studio' },
    { label: 'Quiz & Flashcards', path: '/ai-quiz' },
    { label: 'Question Paper', path: '/ai-question-paper', roles: STAFF },
    { label: 'Answer Evaluator', path: '/ai-evaluator', roles: STAFF },
  ],
  campus: [
    { label: 'Library', path: '/library' },
    { label: 'Transport', path: '/transport' },
    { label: 'Hostel', path: '/hostel', roles: ['super_admin', 'admin', 'principal', 'student'] },
    { label: 'Support & Counseling', path: '/support' },
  ],
  community: [
    { label: 'Messaging', path: '/messages' },
    { label: 'Discussion Forums', path: '/forums' },
    { label: 'Announcements', path: '/notifications' },
    { label: 'Leaderboard & XP', path: '/gamification' },
  ],
};
