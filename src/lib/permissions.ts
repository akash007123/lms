import type { UserRole, NavItem } from '../types';

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  principal: 'Principal',
  teacher: 'Teacher',
  student: 'Student',
};

export function hasRoleAccess(userRole: UserRole | undefined, allowedRoles: UserRole[]): boolean {
  if (!userRole) return false;
  return allowedRoles.includes(userRole);
}

export function canEditCollection(userRole: UserRole | undefined, collection: string): boolean {
  if (!userRole) return false;
  const writeMatrix: Record<string, UserRole[]> = {
    institutions: ['super_admin'],
    students: ['super_admin', 'admin', 'principal'],
    teachers: ['super_admin', 'admin', 'principal'],
    departments: ['super_admin', 'admin', 'principal'],
    classes: ['super_admin', 'admin', 'principal'],
    subjects: ['super_admin', 'admin', 'principal'],
    courses: ['super_admin', 'admin', 'principal', 'teacher'],
    curriculum: ['super_admin', 'admin', 'principal', 'teacher'],
    materials: ['super_admin', 'admin', 'principal', 'teacher'],
    videos: ['super_admin', 'admin', 'principal', 'teacher'],
    assignments: ['super_admin', 'admin', 'principal', 'teacher'],
    homework: ['super_admin', 'admin', 'principal', 'teacher'],
    exams: ['super_admin', 'admin', 'principal', 'teacher'],
    questions: ['super_admin', 'admin', 'principal', 'teacher'],
    results: ['super_admin', 'admin', 'principal', 'teacher'],
    attendance: ['super_admin', 'admin', 'principal', 'teacher'],
    timetable: ['super_admin', 'admin', 'principal'],
    liveClasses: ['super_admin', 'admin', 'principal', 'teacher'],
    fees: ['super_admin', 'admin'],
    library: ['super_admin', 'admin'],
    transport: ['super_admin', 'admin'],
    hostel: ['super_admin', 'admin'],
    certificates: ['super_admin', 'admin', 'principal'],
    events: ['super_admin', 'admin', 'principal', 'teacher'],
    support: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    notifications: ['super_admin', 'admin', 'principal', 'teacher'],
    discussions: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    guardians: ['super_admin', 'admin', 'principal'],
    settings: ['super_admin', 'admin'],
  };
  const allowed = writeMatrix[collection];
  return allowed ? allowed.includes(userRole) : false;
}

export function getAccessibleNavItems(items: NavItem[], role: UserRole | undefined): NavItem[] {
  if (!role) return [];
  return items.filter((item) => item.roles.includes(role));
}

export function computeGradeFromScore(score: number, maxScore = 100): { grade: string; gpa: number } {
  const pct = maxScore > 0 ? (score / maxScore) * 100 : 0;
  if (pct >= 93) return { grade: 'A+', gpa: 4.0 };
  if (pct >= 88) return { grade: 'A', gpa: 3.7 };
  if (pct >= 82) return { grade: 'B+', gpa: 3.3 };
  if (pct >= 75) return { grade: 'B', gpa: 3.0 };
  if (pct >= 60) return { grade: 'C', gpa: 2.3 };
  return { grade: 'F', gpa: 0.0 };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export function formatShortDate(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
