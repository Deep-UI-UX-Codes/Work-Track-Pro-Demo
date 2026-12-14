import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Clock, LogIn, LogOut } from 'lucide-react';
import { getCurrentTimeLabel, getTodayISO } from '../data/initialData';
import type {
  AttendanceRecord,
  AttendanceStatus,
  Employee,
  UserRole,
} from '../types/worktrack';

interface AttendancePageProps {
  role: UserRole;
  activeEmployeeId?: string;
  employees: Employee[];
  attendance: AttendanceRecord[];
  onUpsertAttendance: (rec: AttendanceRecord, isNew: boolean) => Promise<void>;
}

export const AttendancePage: React.FC<AttendancePageProps> = ({
  role,
  activeEmployeeId,
  employees,
  attendance,
  onUpsertAttendance,
}) => {
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [nowClock, setNowClock] = useState(getCurrentTimeLabel());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowClock(getCurrentTimeLabel());
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const canManageAll = role === 'HR' || role === 'Management';
  const today = getTodayISO();

  const selfEmp =
    employees.find((e) => e.id === activeEmployeeId) || employees[0] || null;
  const selfRecord = selfEmp
    ? attendance.find((a) => a.employeeId === selfEmp.id && a.date === today)
    : undefined;

  const visibleEmployees =
    role === 'Employee' && activeEmployeeId
      ? employees.filter((e) => e.id === activeEmployeeId)
      : employees;

  const handleSelfCheckIn = async () => {
    if (!selfEmp || selfRecord) return;
    await onUpsertAttendance(
      {
        id: `att_${selfEmp.id}_${today}`,
        employeeId: selfEmp.id,
        date: today,
        status: 'Present',
        checkIn: getCurrentTimeLabel(),
        checkOut: '',
        overtimeHours: 0,
      },
      true
    );
  };

  const handleSelfCheckOut = async () => {
    if (!selfEmp || !selfRecord || selfRecord.checkOut) return;
    await onUpsertAttendance(
      {
        ...selfRecord,
        checkOut: getCurrentTimeLabel(),
      },
      false
    );
  };

  const handleMarkStatus = async (empId: string, status: AttendanceStatus) => {
    const existing = attendance.find(
      (a) => a.employeeId === empId && a.date === selectedDate
    );
    if (existing) {
      await onUpsertAttendance(
        {
          ...existing,
          status,
          checkIn:
            status === 'Present' || status === 'Half-Day'
              ? existing.checkIn || getCurrentTimeLabel()
              : '',
        },
        false
      );
    } else {
      await onUpsertAttendance(
        {
          id: `att_${empId}_${selectedDate}`,
          employeeId: empId,
          date: selectedDate,
          status,
          checkIn:
            status === 'Present' || status === 'Half-Day' ? getCurrentTimeLabel() : '',
          checkOut: '',
          overtimeHours: 0,
        },
        true
      );
    }
  };

  const handleOvertimeChange = async (empId: string, hours: number) => {
    const safeHours = Math.max(0, Math.min(24, Number(hours) || 0));
    const existing = attendance.find(
      (a) => a.employeeId === empId && a.date === selectedDate
    );
    if (existing) {
      await onUpsertAttendance({ ...existing, overtimeHours: safeHours }, false);
    } else {
      await onUpsertAttendance(
        {
          id: `att_${empId}_${selectedDate}`,
          employeeId: empId,
          date: selectedDate,
          status: 'Present',
          checkIn: getCurrentTimeLabel(),
          checkOut: '',
          overtimeHours: safeHours,
        },
        true
      );
    }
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
          <h1 className="text-2xl font-bold tracking-tight">Attendance</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Daily check-in, check-out, and overtime logs feeding payroll.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="att-date-picker" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Roster Date
          </label>
          <input
            id="att-date-picker"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {selfEmp && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              Self Check-In · {selfEmp.name}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-xl font-bold font-mono tabular-nums flex items-center gap-2">
                <Clock className="w-5 h-5 text-slate-400" />
                {nowClock}
              </span>
              <span className="text-sm text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                {selfRecord
                  ? `In: ${selfRecord.checkIn || '—'} · Out: ${selfRecord.checkOut || 'Active shift'}`
                  : 'Not checked in for today'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={Boolean(selfRecord)}
              onClick={handleSelfCheckIn}
              className="h-10 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors flex items-center gap-2 disabled:opacity-40 whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" />
              <span>Check In</span>
            </button>
            <button
              type="button"
              disabled={!selfRecord || Boolean(selfRecord.checkOut)}
              onClick={handleSelfCheckOut}
              className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm font-semibold transition-colors flex items-center gap-2 disabled:opacity-40 whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span>Check Out</span>
            </button>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <h2 className="text-base font-semibold mb-4">
          Attendance Sheet · <span className="font-mono">{selectedDate}</span>
        </h2>

        {visibleEmployees.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
            No employees found in workspace.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 pr-4 font-semibold">Employee</th>
                  <th className="py-3 px-4 font-semibold">Department</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Check In</th>
                  <th className="py-3 px-4 font-semibold">Check Out</th>
                  <th className="py-3 px-4 font-semibold">Overtime (hrs)</th>
                  {canManageAll && <th className="py-3 pl-4 font-semibold text-right">Mark</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {visibleEmployees.map((emp) => {
                  const rec = attendance.find(
                    (a) => a.employeeId === emp.id && a.date === selectedDate
                  );
                  const status = rec?.status || 'Pending';

                  return (
                    <tr
                      key={emp.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 pr-4 font-semibold">{emp.name}</td>
                      <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                        {emp.department}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs font-semibold ${
                            status === 'Present'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : status === 'Absent'
                              ? 'text-red-600 dark:text-red-400'
                              : status === 'Half-Day'
                              ? 'text-amber-600 dark:text-amber-400'
                              : status === 'Leave'
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs">
                        {rec?.checkIn || '—'}
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs">
                        {rec?.checkOut || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        {canManageAll ? (
                          <input
                            type="number"
                            min={0}
                            max={12}
                            step={0.5}
                            value={rec?.overtimeHours ?? 0}
                            onChange={(e) =>
                              handleOvertimeChange(emp.id, Number(e.target.value))
                            }
                            aria-label={`Overtime hours for ${emp.name}`}
                            className="w-20 h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono tabular-nums"
                          />
                        ) : (
                          <span className="font-mono tabular-nums text-xs">
                            {rec?.overtimeHours ?? 0}
                          </span>
                        )}
                      </td>
                      {canManageAll && (
                        <td className="py-3.5 pl-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            {(['Present', 'Half-Day', 'Absent', 'Leave'] as AttendanceStatus[]).map(
                              (st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => handleMarkStatus(emp.id, st)}
                                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                                    status === st
                                      ? 'bg-blue-600 text-white'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                  }`}
                                >
                                  {st}
                                </button>
                              )
                            )}
                          </div>
                        </td>
                      )}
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
