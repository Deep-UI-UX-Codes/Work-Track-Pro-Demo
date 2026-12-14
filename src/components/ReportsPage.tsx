import React from 'react';
import { motion } from 'motion/react';
import { Download } from 'lucide-react';
import { exportToCSV } from '../data/initialData';
import { formatDuration } from '../lib/payrollUtils';
import type {
  AttendanceRecord,
  Employee,
  WorkTarget,
} from '../types/worktrack';

interface ReportsPageProps {
  employees: Employee[];
  attendance: AttendanceRecord[];
  targets: WorkTarget[];
}

export const ReportsPage: React.FC<ReportsPageProps> = ({
  employees,
  attendance,
  targets,
}) => {
  const rows = employees.map((emp) => {
    const empAtt = attendance.filter((a) => a.employeeId === emp.id);
    const present = empAtt.filter((a) => a.status === 'Present').length;
    const halfDay = empAtt.filter((a) => a.status === 'Half-Day').length;
    const absent = empAtt.filter((a) => a.status === 'Absent').length;
    const leave = empAtt.filter((a) => a.status === 'Leave').length;
    const total = empAtt.length;
    const attRate =
      total > 0 ? Math.round(((present + halfDay * 0.5) / total) * 100) : 0;

    const empTargets = targets.filter((t) => t.employeeId === emp.id);
    const targetUnits = empTargets.reduce((s, t) => s + t.targetUnits, 0);
    const completedUnits = empTargets.reduce(
      (s, t) => s + Math.min(t.targetUnits, t.completedUnits),
      0
    );
    const targetRate =
      targetUnits > 0 ? Math.round((completedUnits / targetUnits) * 100) : 0;
    const totalAllocated = empTargets.reduce((s, t) => s + t.allocatedMinutes, 0);

    return {
      emp,
      present,
      halfDay,
      absent,
      leave,
      attRate,
      targetUnits,
      completedUnits,
      targetRate,
      totalAllocated,
    };
  });

  const handleExportAttendance = () => {
    exportToCSV(
      'WorkTrack-Pro-Attendance.csv',
      ['Employee Name', 'Department', 'Date', 'Status', 'Check In', 'Check Out', 'Overtime Hours'],
      attendance.map((a) => {
        const emp = employees.find((e) => e.id === a.employeeId);
        return [
          emp?.name || 'Unknown',
          emp?.department || '',
          a.date,
          a.status,
          a.checkIn || '',
          a.checkOut || '',
          a.overtimeHours || 0,
        ];
      })
    );
  };

  const handleExportTargets = () => {
    exportToCSV(
      'WorkTrack-Pro-Work-Targets.csv',
      [
        'Assignee',
        'Title',
        'Category',
        'Completed Units',
        'Target Units',
        'Unit',
        'Elapsed Minutes',
        'Allocated Minutes',
        'Deadline',
        'Priority',
        'Status',
      ],
      targets.map((t) => {
        const emp = employees.find((e) => e.id === t.employeeId);
        return [
          emp?.name || 'Unknown',
          t.title,
          t.category,
          t.completedUnits,
          t.targetUnits,
          t.unitLabel,
          t.elapsedMinutes,
          t.allocatedMinutes,
          `${t.deadlineDate} ${t.deadlineTime}`,
          t.priority,
          t.status,
        ];
      })
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Performance & Attendance Reports</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Combined attendance consistency and work-target completion analytics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportAttendance}
            className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Attendance CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportTargets}
            className="h-10 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Targets CSV</span>
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        {rows.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
            No employee records available to report.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 pr-4 font-semibold">Employee</th>
                  <th className="py-3 px-4 font-semibold text-right">Present</th>
                  <th className="py-3 px-4 font-semibold text-right">Half-Day</th>
                  <th className="py-3 px-4 font-semibold text-right">Absent</th>
                  <th className="py-3 px-4 font-semibold text-right">Leave</th>
                  <th className="py-3 px-4 font-semibold text-right">Attendance %</th>
                  <th className="py-3 px-4 font-semibold text-right">Target Units</th>
                  <th className="py-3 px-4 font-semibold text-right">Time Budget</th>
                  <th className="py-3 pl-4 font-semibold text-right">Target %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {rows.map((r) => (
                  <tr
                    key={r.emp.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 pr-4">
                      <div className="font-semibold">{r.emp.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {r.emp.department}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">{r.present}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">{r.halfDay}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">{r.absent}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">{r.leave}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold">
                      {r.attRate}%
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                      {r.completedUnits} / {r.targetUnits}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                      {formatDuration(r.totalAllocated)}
                    </td>
                    <td className="py-3.5 pl-4 text-right font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                      {r.targetRate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
};
