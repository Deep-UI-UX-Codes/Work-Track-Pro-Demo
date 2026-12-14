export type UserRole = 'HR' | 'Management' | 'Employee';

export type PageKey =
  | 'dashboard'
  | 'employees'
  | 'attendance'
  | 'targets'
  | 'payroll'
  | 'leaves'
  | 'announcements'
  | 'reports'
  | 'settings';

export type AuthMode = 'demo' | 'cloud';

export interface WorkspaceMeta {
  ownerUid: string;
  companyName: string;
  currency: 'INR' | 'USD';
}

export interface Employee {
  id: string;
  ownerUid?: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  salary: number;
  hra: number;
  allowances: number;
  status: 'Active' | 'On Leave' | 'Inactive';
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Half-Day' | 'Leave';

export interface AttendanceRecord {
  id: string;
  ownerUid?: string;
  employeeId: string;
  date: string;
  status: AttendanceStatus;
  checkIn: string;
  checkOut: string;
  overtimeHours: number;
}

export type LeaveType = 'Casual Leave' | 'Sick Leave' | 'Paid Leave' | 'Unpaid Leave';
export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected';

export interface LeaveRequest {
  id: string;
  ownerUid?: string;
  employeeId: string;
  employeeName: string;
  type: LeaveType;
  fromDate: string;
  toDate: string;
  reason: string;
  status: LeaveStatus;
}

export type TargetPriority = 'Normal' | 'High' | 'Urgent';
export type TargetStatus = 'Pending' | 'In Progress' | 'Completed';

export interface WorkTarget {
  id: string;
  ownerUid?: string;
  employeeId: string;
  title: string;
  description: string;
  category: string;
  targetUnits: number;
  completedUnits: number;
  unitLabel: string;
  allocatedMinutes: number;
  elapsedMinutes: number;
  deadlineDate: string;
  deadlineTime: string;
  priority: TargetPriority;
  status: TargetStatus;
}

export type PayrollStatus = 'Draft' | 'Processed' | 'Paid';

export interface PayrollRun {
  id: string;
  ownerUid?: string;
  employeeId: string;
  monthKey: string;
  baseSalary: number;
  hra: number;
  allowances: number;
  overtimePay: number;
  bonus: number;
  lopDeduction: number;
  pfDeduction: number;
  taxDeduction: number;
  netPay: number;
  payableDays: number;
  status: PayrollStatus;
}

export interface Announcement {
  id: string;
  ownerUid?: string;
  title: string;
  message: string;
  authorName: string;
  createdAtLabel: string;
}

export interface PlanOption {
  id: 'monthly' | 'quarterly' | 'halfyearly' | 'yearly';
  label: string;
  audience: string;
  amount: number;
  days: number;
  limitNote: string;
}

export const FIELD_LIMITS = {
  NAME_MAX: 100,
  EMAIL_MAX: 160,
  PHONE_MAX: 30,
  DEPT_MAX: 60,
  DESIGNATION_MAX: 80,
  TITLE_MAX: 140,
  DESC_MAX: 600,
  REASON_MAX: 400,
  MESSAGE_MAX: 1000,
  UNIT_MAX: 40,
  UTR_REGEX: /^[A-Za-z0-9]{8,30}$/,
} as const;
