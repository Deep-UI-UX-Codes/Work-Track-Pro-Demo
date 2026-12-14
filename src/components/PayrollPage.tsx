import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCheck, Download, FileText, Printer, SlidersHorizontal, X } from 'lucide-react';
import { exportToCSV, getCurrentMonthKey } from '../data/initialData';
import { computeEmployeePayroll, formatCurrency } from '../lib/payrollUtils';
import type {
  AttendanceRecord,
  Employee,
  LeaveRequest,
  PayrollRun,
  PayrollStatus,
  UserRole,
} from '../types/worktrack';

interface PayrollPageProps {
  role: UserRole;
  companyName: string;
  currency: 'INR' | 'USD';
  employees: Employee[];
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  payroll: PayrollRun[];
  onUpsertPayroll: (run: PayrollRun, isNew: boolean) => Promise<void>;
}

export const PayrollPage: React.FC<PayrollPageProps> = ({
  role,
  companyName,
  currency,
  employees,
  attendance,
  leaves,
  payroll,
  onUpsertPayroll,
}) => {
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey());
  const [editingRun, setEditingRun] = useState<PayrollRun | null>(null);
  const [payslipRun, setPayslipRun] = useState<{ run: PayrollRun; emp: Employee } | null>(null);
  const [bulkProcessing, setBulkProcessing] = useState(false);

  const canManage = role === 'HR';

  const rows = employees.map((emp) => {
    const existing = payroll.find(
      (p) => p.employeeId === emp.id && p.monthKey === monthKey
    );
    const computed = computeEmployeePayroll(emp, monthKey, attendance, leaves, existing);
    return { emp, run: computed, isPersisted: Boolean(existing) };
  });

  const totalGross = rows.reduce(
    (s, r) =>
      s +
      r.run.baseSalary +
      r.run.hra +
      r.run.allowances +
      r.run.overtimePay +
      r.run.bonus,
    0
  );
  const totalDeductions = rows.reduce(
    (s, r) => s + r.run.lopDeduction + r.run.pfDeduction + r.run.taxDeduction,
    0
  );
  const totalNet = rows.reduce((s, r) => s + r.run.netPay, 0);
  const paidCount = rows.filter((r) => r.run.status === 'Paid').length;

  const handleBulkStatus = async (status: PayrollStatus) => {
    if (!canManage) return;
    setBulkProcessing(true);
    try {
      for (const { run, isPersisted } of rows) {
        if (run.status === 'Paid' && status !== 'Paid') continue;
        await onUpsertPayroll({ ...run, status }, !isPersisted);
      }
    } finally {
      setBulkProcessing(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRun) return;
    const totalEarnings =
      editingRun.baseSalary +
      editingRun.hra +
      editingRun.allowances +
      editingRun.overtimePay +
      editingRun.bonus;
    const totalDed =
      editingRun.lopDeduction + editingRun.pfDeduction + editingRun.taxDeduction;
    const netPay = Math.max(0, Math.round(totalEarnings - totalDed));

    const isPersisted = payroll.some((p) => p.id === editingRun.id);
    await onUpsertPayroll({ ...editingRun, netPay }, !isPersisted);
    setEditingRun(null);
  };

  const handleExportCSV = () => {
    exportToCSV(
      `WorkTrack-Payroll-${monthKey}.csv`,
      [
        'Month',
        'Employee',
        'Department',
        'Payable Days',
        'Basic Salary',
        'HRA',
        'Allowances',
        'Overtime Pay',
        'Bonus',
        'LOP Deduction',
        'PF Deduction',
        'Tax Deduction',
        'Net Pay',
        'Status',
      ],
      rows.map(({ emp, run }) => [
        monthKey,
        emp.name,
        emp.department,
        run.payableDays,
        run.baseSalary,
        run.hra,
        run.allowances,
        run.overtimePay,
        run.bonus,
        run.lopDeduction,
        run.pfDeduction,
        run.taxDeduction,
        run.netPay,
        run.status,
      ])
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Payroll Engine</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Attendance-synced monthly salary calculation, statutory deductions, and printable payslips.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={monthKey}
            onChange={(e) => setMonthKey(e.target.value)}
            aria-label="Payroll month"
            className="h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
          />

          <button
            type="button"
            onClick={handleExportCSV}
            className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>

          {canManage && (
            <>
              <button
                type="button"
                disabled={bulkProcessing || rows.length === 0}
                onClick={() => handleBulkStatus('Processed')}
                className="h-10 px-4 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-sm font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors whitespace-nowrap disabled:opacity-50"
              >
                Process Cycle
              </button>
              <button
                type="button"
                disabled={bulkProcessing || rows.length === 0}
                onClick={() => handleBulkStatus('Paid')}
                className="h-10 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
              >
                <CheckCheck className="w-4 h-4" />
                <span>Mark All Paid</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Gross Earnings
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-2">
            {formatCurrency(totalGross, currency)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Basic + HRA + Allowances + Overtime
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Deductions
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-red-600 dark:text-red-400 mt-2">
            {formatCurrency(totalDeductions, currency)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            LOP + PF + Income / Prof. Tax
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Net Payable Outlay
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-2">
            {formatCurrency(totalNet, currency)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Disbursement for {monthKey}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Payout Progress
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-2">
            {paidCount} / {rows.length}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Employees marked Paid
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        {rows.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
            Add employees to compute monthly payroll.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 pr-4 font-semibold">Employee</th>
                  <th className="py-3 px-4 font-semibold text-right">Payable Days</th>
                  <th className="py-3 px-4 font-semibold text-right">Fixed CTC</th>
                  <th className="py-3 px-4 font-semibold text-right">OT + Bonus</th>
                  <th className="py-3 px-4 font-semibold text-right">Deductions</th>
                  <th className="py-3 px-4 font-semibold text-right">Net Pay</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 pl-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {rows.map(({ emp, run, isPersisted }) => {
                  const fixed = run.baseSalary + run.hra + run.allowances;
                  const extras = run.overtimePay + run.bonus;
                  const ded = run.lopDeduction + run.pfDeduction + run.taxDeduction;

                  return (
                    <tr
                      key={emp.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 pr-4">
                        <div className="font-semibold">{emp.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {emp.department} · {emp.designation || 'Staff'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        {run.payableDays}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        {formatCurrency(fixed, currency)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                        +{formatCurrency(extras, currency)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-red-600 dark:text-red-400">
                        -{formatCurrency(ded, currency)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold">
                        {formatCurrency(run.netPay, currency)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs font-semibold ${
                            run.status === 'Paid'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : run.status === 'Processed'
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {run.status}
                        </span>
                      </td>
                      <td className="py-3.5 pl-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPayslipRun({ run, emp })}
                            className="h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Payslip</span>
                          </button>

                          {canManage && (
                            <>
                              <button
                                type="button"
                                onClick={() => setEditingRun({ ...run })}
                                title="Adjust overtime, bonus, or deductions"
                                className="h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
                              >
                                <SlidersHorizontal className="w-3.5 h-3.5" />
                                <span>Adjust</span>
                              </button>
                              {run.status !== 'Paid' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpsertPayroll({ ...run, status: 'Paid' }, !isPersisted)
                                  }
                                  className="h-8 px-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                                >
                                  Pay
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AnimatePresence>
        {editingRun && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
            <motion.form
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.16 }}
              onSubmit={handleSaveEdit}
              className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 text-slate-900 dark:text-slate-100"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Adjust Payroll Breakdown</h2>
                <button
                  type="button"
                  onClick={() => setEditingRun(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Overtime Pay</label>
                  <input
                    type="number"
                    min={0}
                    value={editingRun.overtimePay}
                    onChange={(e) =>
                      setEditingRun({
                        ...editingRun,
                        overtimePay: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Performance Bonus</label>
                  <input
                    type="number"
                    min={0}
                    value={editingRun.bonus}
                    onChange={(e) =>
                      setEditingRun({
                        ...editingRun,
                        bonus: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">LOP Deduction</label>
                  <input
                    type="number"
                    min={0}
                    value={editingRun.lopDeduction}
                    onChange={(e) =>
                      setEditingRun({
                        ...editingRun,
                        lopDeduction: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">PF Deduction</label>
                  <input
                    type="number"
                    min={0}
                    value={editingRun.pfDeduction}
                    onChange={(e) =>
                      setEditingRun({
                        ...editingRun,
                        pfDeduction: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Tax / TDS</label>
                  <input
                    type="number"
                    min={0}
                    value={editingRun.taxDeduction}
                    onChange={(e) =>
                      setEditingRun({
                        ...editingRun,
                        taxDeduction: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Status</label>
                  <select
                    value={editingRun.status}
                    onChange={(e) =>
                      setEditingRun({
                        ...editingRun,
                        status: e.target.value as PayrollStatus,
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Processed">Processed</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="text-sm font-semibold font-mono tabular-nums">
                  Recalculated Net:{' '}
                  {formatCurrency(
                    Math.max(
                      0,
                      editingRun.baseSalary +
                        editingRun.hra +
                        editingRun.allowances +
                        editingRun.overtimePay +
                        editingRun.bonus -
                        (editingRun.lopDeduction +
                          editingRun.pfDeduction +
                          editingRun.taxDeduction)
                    ),
                    currency
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingRun(null)}
                    className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                  >
                    Save Adjustment
                  </button>
                </div>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {payslipRun && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.16 }}
              className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 text-slate-900 dark:text-slate-100"
            >
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                    {companyName}
                  </div>
                  <h2 className="text-xl font-bold mt-0.5">
                    Salary Payslip · {payslipRun.run.monthKey}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {payslipRun.emp.name} · {payslipRun.emp.department} ·{' '}
                    {payslipRun.emp.designation || 'Employee'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setPayslipRun(null)}
                  className="no-print p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-6 text-sm">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Earnings
                  </div>
                  <div className="flex justify-between">
                    <span>Basic Salary</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(payslipRun.run.baseSalary, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>HRA</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(payslipRun.run.hra, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Allowances</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(payslipRun.run.allowances, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Overtime Pay</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(payslipRun.run.overtimePay, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Bonus</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(payslipRun.run.bonus, currency)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Deductions
                  </div>
                  <div className="flex justify-between">
                    <span>LOP ({payslipRun.run.payableDays} payable days)</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(payslipRun.run.lopDeduction, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Provident Fund (PF)</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(payslipRun.run.pfDeduction, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tax & TDS</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(payslipRun.run.taxDeduction, currency)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Net Disbursable Pay ({payslipRun.run.status})
                  </div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(payslipRun.run.netPay, currency)}
                  </div>
                </div>

                <div className="no-print flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="h-10 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print Payslip</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
