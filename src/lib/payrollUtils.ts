import type { AttendanceRecord, Employee, LeaveRequest, PayrollRun } from '../types/worktrack';

export function formatCurrency(amount: number, currency: 'INR' | 'USD' = 'INR'): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  if (currency === 'USD') {
    return `$${safe.toLocaleString('en-US')}`;
  }
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function formatDuration(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function getDaysInMonth(monthKey: string): number {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr) || new Date().getFullYear();
  const m = Number(mStr) || new Date().getMonth() + 1;
  return new Date(y, m, 0).getDate();
}

export function computeEmployeePayroll(
  emp: Employee,
  monthKey: string,
  attendance: AttendanceRecord[],
  leaves: LeaveRequest[],
  existing?: PayrollRun
): PayrollRun {
  const totalDays = getDaysInMonth(monthKey);
  const monthAtt = attendance.filter(
    (a) => a.employeeId === emp.id && a.date.startsWith(monthKey)
  );

  let absentDays = 0;
  let halfDays = 0;
  let overtimeHours = 0;

  for (const rec of monthAtt) {
    if (rec.status === 'Absent') absentDays += 1;
    if (rec.status === 'Half-Day') halfDays += 0.5;
    overtimeHours += Number(rec.overtimeHours) || 0;
  }

  const unpaidLeaves = leaves.filter(
    (l) =>
      l.employeeId === emp.id &&
      l.type === 'Unpaid Leave' &&
      l.status === 'Approved' &&
      (l.fromDate.startsWith(monthKey) || l.toDate.startsWith(monthKey))
  ).length;

  const lopDays = Math.min(totalDays, absentDays + halfDays + unpaidLeaves);
  const payableDays = Math.max(0, Number((totalDays - lopDays).toFixed(1)));

  const baseSalary = Math.max(0, emp.salary);
  const hra = Math.max(0, emp.hra || Math.round(baseSalary * 0.4));
  const allowances = Math.max(0, emp.allowances || Math.round(baseSalary * 0.15));
  const grossMonthly = baseSalary + hra + allowances;

  const perDayGross = grossMonthly / totalDays;
  const lopDeduction = Math.round(perDayGross * lopDays);

  const hourlyRate = baseSalary / (26 * 8);
  const calculatedOvertime = Math.round(overtimeHours * hourlyRate * 1.5);
  const overtimePay = existing ? existing.overtimePay : calculatedOvertime;
  const bonus = existing ? existing.bonus : 0;

  const defaultPf = baseSalary >= 15000 ? 1800 : Math.round(baseSalary * 0.12);
  const defaultTax = grossMonthly > 50000 ? Math.round((grossMonthly - 50000) * 0.1) + 200 : 200;

  const pfDeduction = existing ? existing.pfDeduction : defaultPf;
  const taxDeduction = existing ? existing.taxDeduction : defaultTax;

  const totalEarnings = baseSalary + hra + allowances + overtimePay + bonus;
  const totalDeductions = lopDeduction + pfDeduction + taxDeduction;
  const netPay = Math.max(0, Math.round(totalEarnings - totalDeductions));

  return {
    id: existing?.id || `pay_${emp.id}_${monthKey}`,
    employeeId: emp.id,
    monthKey,
    baseSalary,
    hra,
    allowances,
    overtimePay,
    bonus,
    lopDeduction,
    pfDeduction,
    taxDeduction,
    netPay,
    payableDays,
    status: existing?.status || 'Draft',
  };
}
