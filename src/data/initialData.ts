import type {
  Announcement,
  AttendanceRecord,
  Employee,
  LeaveRequest,
  PayrollRun,
  PlanOption,
  WorkTarget,
} from '../types/worktrack';

export function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getCurrentMonthKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function getCurrentTimeLabel(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function offsetDateISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getInitialEmployees(): Employee[] {
  return [
    {
      id: 'emp_1',
      name: 'Rahul Sharma',
      email: 'rahul.sharma@worktrack.demo',
      phone: '+91 98765 43210',
      department: 'IT',
      designation: 'Senior Full-Stack Engineer',
      salary: 45000,
      hra: 18000,
      allowances: 6500,
      status: 'Active',
    },
    {
      id: 'emp_2',
      name: 'Priya Verma',
      email: 'priya.verma@worktrack.demo',
      phone: '+91 98112 22334',
      department: 'HR',
      designation: 'People Operations Lead',
      salary: 36000,
      hra: 14400,
      allowances: 5000,
      status: 'Active',
    },
    {
      id: 'emp_3',
      name: 'Amit Kumar',
      email: 'amit.kumar@worktrack.demo',
      phone: '+91 99201 88776',
      department: 'Sales',
      designation: 'Enterprise Account Manager',
      salary: 42000,
      hra: 16800,
      allowances: 8000,
      status: 'Active',
    },
    {
      id: 'emp_4',
      name: 'Neha Singh',
      email: 'neha.singh@worktrack.demo',
      phone: '+91 97650 11223',
      department: 'Finance',
      designation: 'Payroll & Compliance Analyst',
      salary: 38000,
      hra: 15200,
      allowances: 5500,
      status: 'Active',
    },
    {
      id: 'emp_5',
      name: 'Rohit Patel',
      email: 'rohit.patel@worktrack.demo',
      phone: '+91 98980 55443',
      department: 'IT',
      designation: 'Frontend QA Specialist',
      salary: 32000,
      hra: 12800,
      allowances: 4200,
      status: 'Active',
    },
  ];
}

export function getInitialAttendance(): AttendanceRecord[] {
  const today = getTodayISO();
  const yesterday = offsetDateISO(-1);
  return [
    {
      id: `att_emp_1_${today}`,
      employeeId: 'emp_1',
      date: today,
      status: 'Present',
      checkIn: '09:14 am',
      checkOut: '',
      overtimeHours: 1.5,
    },
    {
      id: `att_emp_2_${today}`,
      employeeId: 'emp_2',
      date: today,
      status: 'Present',
      checkIn: '09:05 am',
      checkOut: '',
      overtimeHours: 0,
    },
    {
      id: `att_emp_3_${today}`,
      employeeId: 'emp_3',
      date: today,
      status: 'Half-Day',
      checkIn: '09:30 am',
      checkOut: '01:45 pm',
      overtimeHours: 0,
    },
    {
      id: `att_emp_4_${today}`,
      employeeId: 'emp_4',
      date: today,
      status: 'Present',
      checkIn: '09:20 am',
      checkOut: '',
      overtimeHours: 2,
    },
    {
      id: `att_emp_1_${yesterday}`,
      employeeId: 'emp_1',
      date: yesterday,
      status: 'Present',
      checkIn: '09:10 am',
      checkOut: '06:35 pm',
      overtimeHours: 1,
    },
    {
      id: `att_emp_5_${yesterday}`,
      employeeId: 'emp_5',
      date: yesterday,
      status: 'Absent',
      checkIn: '',
      checkOut: '',
      overtimeHours: 0,
    },
  ];
}

export function getInitialLeaves(): LeaveRequest[] {
  return [
    {
      id: 'leave_1',
      employeeId: 'emp_5',
      employeeName: 'Rohit Patel',
      type: 'Casual Leave',
      fromDate: offsetDateISO(1),
      toDate: offsetDateISO(2),
      reason: 'Family travel commitment in Ahmedabad.',
      status: 'Pending',
    },
    {
      id: 'leave_2',
      employeeId: 'emp_3',
      employeeName: 'Amit Kumar',
      type: 'Sick Leave',
      fromDate: offsetDateISO(-3),
      toDate: offsetDateISO(-3),
      reason: 'Medical checkup and recovery rest.',
      status: 'Approved',
    },
  ];
}

export function getInitialTargets(): WorkTarget[] {
  const today = getTodayISO();
  const tomorrow = offsetDateISO(1);
  return [
    {
      id: 'tgt_1',
      employeeId: 'emp_1',
      title: 'API Security & Rate-Limit Audit',
      description: 'Audit all REST endpoints, add schema validation, and document response latency.',
      category: 'Engineering',
      targetUnits: 12,
      completedUnits: 9,
      unitLabel: 'Endpoints',
      allocatedMinutes: 180,
      elapsedMinutes: 125,
      deadlineDate: today,
      deadlineTime: '18:00',
      priority: 'High',
      status: 'In Progress',
    },
    {
      id: 'tgt_2',
      employeeId: 'emp_2',
      title: 'Q4 Candidate Onboarding Verification',
      description: 'Verify KYC documents, bank details, and issue welcome packets for new hires.',
      category: 'HR Operations',
      targetUnits: 8,
      completedUnits: 8,
      unitLabel: 'Profiles',
      allocatedMinutes: 120,
      elapsedMinutes: 105,
      deadlineDate: today,
      deadlineTime: '16:30',
      priority: 'Normal',
      status: 'Completed',
    },
    {
      id: 'tgt_3',
      employeeId: 'emp_3',
      title: 'Enterprise Client Renewal Calls',
      description: 'Complete follow-up proposals and renewal confirmation calls for tier-1 accounts.',
      category: 'Sales',
      targetUnits: 25,
      completedUnits: 14,
      unitLabel: 'Calls',
      allocatedMinutes: 240,
      elapsedMinutes: 130,
      deadlineDate: today,
      deadlineTime: '19:00',
      priority: 'Urgent',
      status: 'In Progress',
    },
    {
      id: 'tgt_4',
      employeeId: 'emp_4',
      title: 'Monthly Payroll & TDS Reconciliation',
      description: 'Reconcile attendance LOP deductions and verify PF challan sheets before payout.',
      category: 'Finance',
      targetUnits: 40,
      completedUnits: 28,
      unitLabel: 'Vouchers',
      allocatedMinutes: 150,
      elapsedMinutes: 95,
      deadlineDate: tomorrow,
      deadlineTime: '17:00',
      priority: 'High',
      status: 'In Progress',
    },
    {
      id: 'tgt_5',
      employeeId: 'emp_5',
      title: 'Responsive Dark Mode QA Sweep',
      description: 'Verify contrast ratios and mobile table scrolling across all dashboard modules.',
      category: 'QA Testing',
      targetUnits: 15,
      completedUnits: 0,
      unitLabel: 'Screens',
      allocatedMinutes: 90,
      elapsedMinutes: 0,
      deadlineDate: tomorrow,
      deadlineTime: '14:00',
      priority: 'Normal',
      status: 'Pending',
    },
  ];
}

export function getInitialAnnouncements(): Announcement[] {
  return [
    {
      id: 'ann_1',
      title: 'Monthly Payroll Cut-off & Attendance Lock',
      message:
        'Please ensure all daily check-ins, overtime logs, and leave approvals are updated before the 28th at 5:00 PM so payroll disbursement runs on schedule.',
      authorName: 'Priya Verma · HR',
      createdAtLabel: getTodayISO(),
    },
    {
      id: 'ann_2',
      title: 'Weekly Work Target Review',
      message:
        'Department leads will review unit completion velocity and allocated time budgets every Friday at 4:00 PM.',
      authorName: 'Management Desk',
      createdAtLabel: offsetDateISO(-2),
    },
  ];
}

export function getInitialPayrollRuns(): PayrollRun[] {
  return [];
}

export const PLAN_OPTIONS: PlanOption[] = [
  {
    id: 'monthly',
    label: 'Monthly Growth',
    audience: 'For early-stage teams',
    amount: 549,
    days: 30,
    limitNote: 'Up to 50 employees · Full payroll & target planner',
  },
  {
    id: 'quarterly',
    label: 'Quarterly Scale',
    audience: 'For growing operations',
    amount: 1400,
    days: 90,
    limitNote: 'Up to 150 employees · Priority cloud sync & CSV exports',
  },
  {
    id: 'halfyearly',
    label: 'Half-Yearly Pro',
    audience: 'For multi-branch teams',
    amount: 3100,
    days: 180,
    limitNote: 'Up to 400 employees · Department analytics & payslips',
  },
  {
    id: 'yearly',
    label: 'Annual Enterprise',
    audience: 'For full-scale organizations',
    amount: 6400,
    days: 365,
    limitNote: 'Unlimited employees · Dedicated SLA & audit exports',
  },
];

export function exportToCSV(filename: string, headers: string[], rows: (string | number)[][]): void {
  const allRows = [headers, ...rows];
  const csvContent = allRows
    .map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\r\n');

  const blob = new Blob(['\uFEFF' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
