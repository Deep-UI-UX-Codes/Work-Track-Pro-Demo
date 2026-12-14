import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Clock, Target, Wallet } from 'lucide-react';
import { formatCurrency, formatDuration, computeEmployeePayroll } from '../lib/payrollUtils';
import { getCurrentMonthKey, getTodayISO } from '../data/initialData';
import type {
  AttendanceRecord,
  Employee,
  LeaveRequest,
  PageKey,
  PayrollRun,
  UserRole,
  WorkTarget,
} from '../types/worktrack';

interface DashboardPageProps {
  userName: string;
  role: UserRole;
  activeEmployeeId?: string;
  currency: 'INR' | 'USD';
  employees: Employee[];
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  targets: WorkTarget[];
  payroll: PayrollRun[];
  onNavigate: (page: PageKey) => void;
  onSeedSampleTeam?: () => Promise<void>;
  isCloudEmpty?: boolean;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  userName,
  role,
  activeEmployeeId,
  currency,
  employees,
  attendance,
  leaves,
  targets,
  payroll,
  onNavigate,
  onSeedSampleTeam,
  isCloudEmpty,
}) => {
  const today = getTodayISO();
  const monthKey = getCurrentMonthKey();

  const todayAtt = attendance.filter((a) => a.date === today);
  const presentCount = todayAtt.filter((a) => a.status === 'Present').length;
  const halfDayCount = todayAtt.filter((a) => a.status === 'Half-Day').length;
  const absentCount = todayAtt.filter((a) => a.status === 'Absent').length;
  const leaveTodayCount = todayAtt.filter((a) => a.status === 'Leave').length;
  const unmarkedCount = Math.max(0, employees.length - todayAtt.length);

  const pendingLeaves = leaves.filter((l) => l.status === 'Pending').length;

  const visibleTargets =
    role === 'Employee' && activeEmployeeId
      ? targets.filter((t) => t.employeeId === activeEmployeeId)
      : targets;

  const totalTargetUnits = visibleTargets.reduce((sum, t) => sum + t.targetUnits, 0);
  const completedTargetUnits = visibleTargets.reduce(
    (sum, t) => sum + Math.min(t.targetUnits, t.completedUnits),
    0
  );
  const targetPercent =
    totalTargetUnits > 0 ? Math.round((completedTargetUnits / totalTargetUnits) * 100) : 0;

  const monthlyPayrollTotal = employees.reduce((sum, emp) => {
    const existing = payroll.find((p) => p.employeeId === emp.id && p.monthKey === monthKey);
    const calc = computeEmployeePayroll(emp, monthKey, attendance, leaves, existing);
    return sum + calc.netPay;
  }, 0);

  const chartBars = [
    { label: 'Present', count: presentCount, color: 'bg-emerald-600 dark:bg-emerald-500' },
    { label: 'Half-Day', count: halfDayCount, color: 'bg-amber-500 dark:bg-amber-400' },
    { label: 'On Leave', count: leaveTodayCount, color: 'bg-blue-600 dark:bg-blue-500' },
    { label: 'Absent', count: absentCount, color: 'bg-red-600 dark:bg-red-500' },
    { label: 'Pending', count: unmarkedCount, color: 'bg-slate-400 dark:bg-slate-600' },
  ];
  const maxBar = Math.max(1, ...chartBars.map((b) => b.count));

  const departmentStats = Array.from(
    employees.reduce((map, emp) => {
      const prev = map.get(emp.department) || { count: 0, salary: 0 };
      map.set(emp.department, { count: prev.count + 1, salary: prev.salary + emp.salary });
      return map;
    }, new Map<string, { count: number; salary: number }>())
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-balance">
            Welcome back, {userName}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Daily workforce attendance, active work targets, and payroll overview.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isCloudEmpty && onSeedSampleTeam && (
            <button
              type="button"
              onClick={onSeedSampleTeam}
              className="h-10 px-4 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-sm font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors whitespace-nowrap shrink-0"
            >
              Load Sample Team
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate(role === 'Employee' ? 'attendance' : 'targets')}
            className="h-10 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Target className="w-4 h-4" />
            <span>{role === 'Employee' ? 'My Attendance & Targets' : 'Assign Work Target'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Workforce
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums mt-2">
            {employees.length}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {departmentStats.length} active departments
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Present Today
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-2">
            {presentCount}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {absentCount} absent · {pendingLeaves} pending leaves
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Target Completion
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-2">
            {targetPercent}%
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {completedTargetUnits} / {totalTargetUnits} units delivered
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {role === 'Employee' ? 'Pending Leave Requests' : 'Est. Monthly Payroll'}
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums mt-2">
            {role === 'Employee'
              ? leaves.filter((l) => l.employeeId === activeEmployeeId && l.status === 'Pending').length
              : formatCurrency(monthlyPayrollTotal, currency)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {role === 'Employee' ? 'Tracked for current cycle' : `Net payable for ${monthKey}`}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold">Today&apos;s Attendance Breakdown</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Live headcount distribution for {today}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>Manage Attendance</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3.5 pt-2">
            {chartBars.map((bar) => {
              const pct = employees.length > 0 ? Math.round((bar.count / maxBar) * 100) : 0;
              return (
                <div key={bar.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {bar.label}
                    </span>
                    <span className="font-mono tabular-nums font-semibold">
                      {bar.count} staff
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: pct / 100 }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      style={{ transformOrigin: 'left' }}
                      className={`h-full w-full rounded-full ${bar.color}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {role !== 'Employee' && departmentStats.length > 0 && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Department Base Payroll Allocation
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('payroll')}
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>Open Payroll</span>
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {departmentStats.map(([dept, info]) => (
                  <div
                    key={dept}
                    className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  >
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {dept} · {info.count}
                    </div>
                    <div className="text-sm font-bold font-mono tabular-nums mt-1">
                      {formatCurrency(info.salary, currency)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold">Active Work Targets</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Who is delivering what & time budget
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('targets')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>All Targets</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {visibleTargets.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No work targets assigned yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('targets')}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
              >
                Create First Work Target
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {visibleTargets.slice(0, 5).map((t) => {
                const emp = employees.find((e) => e.id === t.employeeId);
                const pct = Math.min(100, Math.round((t.completedUnits / Math.max(1, t.targetUnits)) * 100));
                const remainingMins = Math.max(0, t.allocatedMinutes - t.elapsedMinutes);

                return (
                  <div key={t.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{t.title}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {emp?.name || 'Unassigned'} · {t.completedUnits}/{t.targetUnits} {t.unitLabel}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                          t.status === 'Completed'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : t.priority === 'Urgent'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 flex items-center gap-1 shrink-0">
                        <Clock className="w-3 h-3" />
                        {remainingMins > 0 ? `${formatDuration(remainingMins)} left` : formatDuration(t.allocatedMinutes)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-semibold">Today&apos;s Roster Status</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Quick check-in times across employees
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            View Attendance Log
          </button>
        </div>

        {employees.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
            Add employees to begin tracking daily attendance.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-semibold">Employee</th>
                  <th className="py-2.5 px-4 font-semibold">Department</th>
                  <th className="py-2.5 px-4 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold">Check In</th>
                  <th className="py-2.5 pl-4 font-semibold text-right">Check Out</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {employees.map((emp) => {
                  const rec = todayAtt.find((a) => a.employeeId === emp.id);
                  const status = rec?.status || 'Pending';
                  return (
                    <tr key={emp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="py-3 pr-4 font-medium">{emp.name}</td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{emp.department}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-semibold ${
                            status === 'Present'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : status === 'Absent'
                              ? 'text-red-600 dark:text-red-400'
                              : status === 'Half-Day'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs">
                        {rec?.checkIn || '—'}
                      </td>
                      <td className="py-3 pl-4 font-mono tabular-nums text-xs text-right">
                        {rec?.checkOut || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
};
