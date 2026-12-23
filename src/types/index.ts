export type UserRole = 'super_admin' | 'admin' | 'principal' | 'teacher' | 'student';

export interface AuthUser {
  id: string;
  institutionId: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  title?: string;
  classSection?: string;
  status: string;
  avatarInitials?: string;
}

export interface NavItem {
  id: string;
  label: string;
  path: string;
  group: string;
  roles: UserRole[];
  icon: string;
  description?: string;
}

export interface DashboardMetric {
  label: string;
  value: string;
  detail: string;
}

export interface ColumnDef<T = Record<string, unknown>> {
  key: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  mono?: boolean;
  render?: (row: T) => React.ReactNode;
}

export interface FormFieldDef {
  name: string;
  label: string;
  type: 'text' | 'number' | 'email' | 'select' | 'date' | 'textarea';
  placeholder?: string;
  required?: boolean;
  options?: Array<{ label: string; value: string }>;
  defaultValue?: string | number;
}
