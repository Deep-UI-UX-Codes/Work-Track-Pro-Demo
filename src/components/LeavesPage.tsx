import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, X } from 'lucide-react';
import { getTodayISO } from '../data/initialData';
import {
  FIELD_LIMITS,
  type Employee,
  type LeaveRequest,
  type LeaveType,
  type UserRole,
} from '../types/worktrack';

interface LeavesPageProps {
  role: UserRole;
  activeEmployeeId?: string;
  employees: Employee[];
  leaves: LeaveRequest[];
  onCreateLeave: (leave: Omit<LeaveRequest, 'id'>) => Promise<void>;
  onUpdateLeaveStatus: (id: string, status: 'Approved' | 'Rejected') => Promise<void>;
}

export const LeavesPage: React.FC<LeavesPageProps> = ({
  role,
  activeEmployeeId,
  employees,
  leaves,
  onCreateLeave,
  onUpdateLeaveStatus,
}) => {
  const today = getTodayISO();
  const defaultEmp =
    employees.find((e) => e.id === activeEmployeeId) || employees[0];

  const [employeeId, setEmployeeId] = useState(defaultEmp?.id || '');
  const [type, setType] = useState<LeaveType>('Casual Leave');
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [reason, setReason] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');
  const [submitting, setSubmitting] = useState(false);

  const canApprove = role === 'HR' || role === 'Management';

  const visibleLeaves = leaves.filter((l) => {
    const matchesRole = role !== 'Employee' || l.employeeId === activeEmployeeId;
    const matchesFilter = statusFilter === 'All' || l.status === statusFilter;
    return matchesRole && matchesFilter;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmp =
      role === 'Employee'
        ? employees.find((x) => x.id === activeEmployeeId)
        : employees.find((x) => x.id === (employeeId || employees[0]?.id));
    if (!targetEmp || !reason.trim()) return;

    setSubmitting(true);
    try {
      await onCreateLeave({
        employeeId: targetEmp.id,
        employeeName: targetEmp.name,
        type,
        fromDate,
        toDate: toDate < fromDate ? fromDate : toDate,
        reason: reason.trim(),
        status: 'Pending',
      });
      setReason('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Leave Management</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Submit leave requests and manage approvals. Unpaid leaves sync to monthly payroll.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
      >
        <h2 className="text-base font-semibold">Apply for Leave</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {role !== 'Employee' && (
            <div>
              <label className="block text-xs font-semibold mb-1.5">Employee</label>
              <select
                value={employeeId || employees[0]?.id || ''}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1.5">Leave Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as LeaveType)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="Casual Leave">Casual Leave</option>
              <option value="Sick Leave">Sick Leave</option>
              <option value="Paid Leave">Paid Leave</option>
              <option value="Unpaid Leave">Unpaid Leave (LOP)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">From Date</label>
            <input
              type="date"
              required
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">To Date</label>
            <input
              type="date"
              required
              min={fromDate}
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <div className="flex-1">
            <label className="block text-xs font-semibold mb-1.5">Reason</label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.REASON_MAX}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Brief reason for leave..."
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <button
            type="submit"
            disabled={submitting || employees.length === 0}
            className="h-10 px-5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {submitting ? 'Submitting...' : 'Submit Request'}
          </button>
        </div>
      </form>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Leave Requests</h2>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
            {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {visibleLeaves.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
            No leave requests found for this filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 pr-4 font-semibold">Employee</th>
                  <th className="py-3 px-4 font-semibold">Type</th>
                  <th className="py-3 px-4 font-semibold">Dates</th>
                  <th className="py-3 px-4 font-semibold">Reason</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  {canApprove && <th className="py-3 pl-4 font-semibold text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {visibleLeaves.map((l) => (
                  <tr
                    key={l.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 pr-4 font-semibold">{l.employeeName}</td>
                    <td className="py-3.5 px-4">{l.type}</td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs">
                      {l.fromDate} → {l.toDate}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs truncate text-slate-600 dark:text-slate-300">
                      {l.reason}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs font-semibold ${
                          l.status === 'Approved'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : l.status === 'Rejected'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {l.status}
                      </span>
                    </td>
                    {canApprove && (
                      <td className="py-3.5 pl-4 text-right">
                        {l.status === 'Pending' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onUpdateLeaveStatus(l.id, 'Approved')}
                              className="px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateLeaveStatus(l.id, 'Rejected')}
                              className="px-2.5 py-1.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Reviewed</span>
                        )}
                      </td>
                    )}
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
