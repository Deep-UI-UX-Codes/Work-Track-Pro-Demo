import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Clock,
  Minus,
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { getTodayISO } from '../data/initialData';
import { formatDuration } from '../lib/payrollUtils';
import {
  FIELD_LIMITS,
  type Employee,
  type TargetPriority,
  type TargetStatus,
  type UserRole,
  type WorkTarget,
} from '../types/worktrack';

interface TargetsPageProps {
  role: UserRole;
  activeEmployeeId?: string;
  employees: Employee[];
  targets: WorkTarget[];
  onSaveTarget: (target: WorkTarget, isNew: boolean) => Promise<void>;
  onDeleteTarget: (id: string) => Promise<void>;
}

export const TargetsPage: React.FC<TargetsPageProps> = ({
  role,
  activeEmployeeId,
  employees,
  targets,
  onSaveTarget,
  onDeleteTarget,
}) => {
  const canAssign = role === 'HR' || role === 'Management';
  const today = getTodayISO();

  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | TargetStatus>('All');
  const [empFilter, setEmpFilter] = useState<string>('All');
  const [runningTargetId, setRunningTargetId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [employeeId, setEmployeeId] = useState(employees[0]?.id || '');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Operations');
  const [targetUnits, setTargetUnits] = useState(10);
  const [unitLabel, setUnitLabel] = useState('Tasks');
  const [budgetHours, setBudgetHours] = useState(2);
  const [budgetMins, setBudgetMins] = useState(0);
  const [deadlineDate, setDeadlineDate] = useState(today);
  const [deadlineTime, setDeadlineTime] = useState('18:00');
  const [priority, setPriority] = useState<TargetPriority>('Normal');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (!runningTargetId) return;
    const interval = window.setInterval(() => {
      const current = targets.find((t) => t.id === runningTargetId);
      if (!current || current.status === 'Completed') {
        setRunningTargetId(null);
        return;
      }
      void onSaveTarget(
        {
          ...current,
          elapsedMinutes: current.elapsedMinutes + 1,
          status: current.status === 'Pending' ? 'In Progress' : current.status,
        },
        false
      );
    }, 60000);
    return () => window.clearInterval(interval);
  }, [runningTargetId, targets, onSaveTarget]);

  const roleTargets =
    role === 'Employee' && activeEmployeeId
      ? targets.filter((t) => t.employeeId === activeEmployeeId)
      : targets;

  const filteredTargets = roleTargets.filter((t) => {
    const emp = employees.find((e) => e.id === t.employeeId);
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      (emp?.name || '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
    const matchesEmp = empFilter === 'All' || t.employeeId === empFilter;
    return matchesQ && matchesStatus && matchesEmp;
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const assignedEmp = employeeId || employees[0]?.id;
    if (!assignedEmp || !title.trim()) return;

    const totalMinutes = Math.max(5, Number(budgetHours) * 60 + Number(budgetMins));
    setSaving(true);
    try {
      await onSaveTarget(
        {
          id: `tgt_${Date.now()}`,
          employeeId: assignedEmp,
          title: title.trim(),
          description: description.trim(),
          category: category.trim() || 'Operations',
          targetUnits: Math.max(1, Number(targetUnits) || 1),
          completedUnits: 0,
          unitLabel: unitLabel.trim() || 'Tasks',
          allocatedMinutes: totalMinutes,
          elapsedMinutes: 0,
          deadlineDate,
          deadlineTime,
          priority,
          status: 'Pending',
        },
        true
      );
      setTitle('');
      setDescription('');
      setFormOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const adjustUnits = async (t: WorkTarget, delta: number) => {
    const nextUnits = Math.max(0, Math.min(t.targetUnits * 2, t.completedUnits + delta));
    const nextStatus: TargetStatus =
      nextUnits >= t.targetUnits
        ? 'Completed'
        : nextUnits > 0
        ? 'In Progress'
        : 'Pending';

    if (nextStatus === 'Completed' && runningTargetId === t.id) {
      setRunningTargetId(null);
    }

    await onSaveTarget(
      {
        ...t,
        completedUnits: nextUnits,
        status: nextStatus,
      },
      false
    );
  };

  const updateStatus = async (t: WorkTarget, status: TargetStatus) => {
    if (status === 'Completed' && runningTargetId === t.id) {
      setRunningTargetId(null);
    }
    await onSaveTarget(
      {
        ...t,
        status,
        completedUnits:
          status === 'Completed' && t.completedUnits < t.targetUnits
            ? t.targetUnits
            : t.completedUnits,
      },
      false
    );
  };

  const addQuickMinutes = async (t: WorkTarget, mins: number) => {
    await onSaveTarget(
      {
        ...t,
        elapsedMinutes: Math.max(0, t.elapsedMinutes + mins),
        status: t.status === 'Pending' ? 'In Progress' : t.status,
      },
      false
    );
  };

  const workloadEmployees =
    role === 'Employee' && activeEmployeeId
      ? employees.filter((e) => e.id === activeEmployeeId)
      : employees;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Work Targets & Task Planner</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Assign who handles what work, exact output quantity, and time budget per task.
          </p>
        </div>

        {canAssign && (
          <button
            type="button"
            onClick={() => setFormOpen((v) => !v)}
            className="h-10 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{formOpen ? 'Close Form' : 'Assign Work Target'}</span>
          </button>
        )}
      </div>

      {workloadEmployees.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {workloadEmployees.map((emp) => {
            const empTargets = targets.filter((t) => t.employeeId === emp.id);
            const activeCount = empTargets.filter((t) => t.status !== 'Completed').length;
            const totalUnits = empTargets.reduce((s, t) => s + t.targetUnits, 0);
            const doneUnits = empTargets.reduce(
              (s, t) => s + Math.min(t.targetUnits, t.completedUnits),
              0
            );
            const remainingMins = empTargets
              .filter((t) => t.status !== 'Completed')
              .reduce((s, t) => s + Math.max(0, t.allocatedMinutes - t.elapsedMinutes), 0);

            return (
              <button
                key={emp.id}
                type="button"
                onClick={() =>
                  role !== 'Employee' &&
                  setEmpFilter((prev) => (prev === emp.id ? 'All' : emp.id))
                }
                className={`text-left p-4 rounded-xl border transition-colors ${
                  empFilter === emp.id
                    ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-600'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="text-sm font-semibold truncate">{emp.name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {emp.department} · {activeCount} open
                </div>
                <div className="mt-2.5 flex items-center justify-between text-xs font-mono tabular-nums">
                  <span>
                    {doneUnits}/{totalUnits} units
                  </span>
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">
                    {formatDuration(remainingMins)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {formOpen && canAssign && (
          <motion.form
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            onSubmit={handleCreate}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold">Assign New Work Target</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Define assignee, deliverable quantity, and time budget.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Who (Assignee)</label>
                <select
                  required
                  value={employeeId || employees[0]?.id || ''}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1.5">What Work (Task Title)</label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.TITLE_MAX}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Process April Vendor Invoices"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Category</label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Finance / Sales / IT"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">How Much (Target Units)</label>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  required
                  value={targetUnits}
                  onChange={(e) => setTargetUnits(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Unit Name</label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.UNIT_MAX}
                  value={unitLabel}
                  onChange={(e) => setUnitLabel(e.target.value)}
                  placeholder="Calls, Invoices, Modules..."
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Time Budget (Hours / Mins)</label>
                <div className="grid grid-cols-2 gap-2">
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      max={200}
                      value={budgetHours}
                      onChange={(e) => setBudgetHours(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full h-10 px-3 pr-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <span className="text-xs text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2">
                      hr
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={budgetMins}
                      onChange={(e) =>
                        setBudgetMins(Math.max(0, Math.min(59, Number(e.target.value) || 0)))
                      }
                      className="w-full h-10 px-3 pr-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <span className="text-xs text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2">
                      m
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TargetPriority)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="Normal">Normal</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Deadline Date</label>
                <input
                  type="date"
                  required
                  value={deadlineDate}
                  onChange={(e) => setDeadlineDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Deadline Time</label>
                <input
                  type="time"
                  value={deadlineTime}
                  onChange={(e) => setDeadlineTime(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1.5">Execution Instructions</label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.DESC_MAX}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Quality criteria, handoff details, or checkpoints..."
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || employees.length === 0}
                className="h-10 px-5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {saving ? 'Assigning...' : 'Assign Work Target'}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search target or assignee..."
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {role !== 'Employee' && (
              <select
                value={empFilter}
                onChange={(e) => setEmpFilter(e.target.value)}
                aria-label="Filter targets by employee"
                className="h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="All">All Employees</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
            {(['All', 'Pending', 'In Progress', 'Completed'] as const).map((st) => (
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

        {filteredTargets.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No work targets match this view.
            </p>
            {canAssign && (
              <button
                type="button"
                onClick={() => setFormOpen(true)}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
              >
                Assign Work Target
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredTargets.map((t) => {
              const emp = employees.find((e) => e.id === t.employeeId);
              const pct = Math.min(
                100,
                Math.round((t.completedUnits / Math.max(1, t.targetUnits)) * 100)
              );
              const remainingMins = t.allocatedMinutes - t.elapsedMinutes;
              const isOverTime = remainingMins < 0;
              const isRunning = runningTargetId === t.id;

              return (
                <div
                  key={t.id}
                  className="py-5 first:pt-1 last:pb-1 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <h3 className="text-base font-semibold">{t.title}</h3>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {t.category} · Due {t.deadlineDate} {t.deadlineTime}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          t.priority === 'Urgent'
                            ? 'text-red-600 dark:text-red-400'
                            : t.priority === 'High'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {t.priority} Priority
                      </span>
                    </div>

                    {t.description && (
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        {t.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        Assignee:{' '}
                        <strong className="text-slate-900 dark:text-slate-100">
                          {emp?.name || 'Unassigned'}
                        </strong>
                      </span>
                      <span className="font-mono tabular-nums">
                        Output:{' '}
                        <strong className="text-slate-900 dark:text-slate-100">
                          {t.completedUnits} / {t.targetUnits} {t.unitLabel}
                        </strong>{' '}
                        ({pct}%)
                      </span>
                      <span
                        className={`font-mono tabular-nums flex items-center gap-1 ${
                          isOverTime ? 'text-red-600 dark:text-red-400 font-semibold' : ''
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {isOverTime
                          ? `Over budget by ${formatDuration(Math.abs(remainingMins))}`
                          : `${formatDuration(remainingMins)} left of ${formatDuration(
                              t.allocatedMinutes
                            )}`}
                      </span>
                    </div>

                    <div className="h-2 max-w-xl rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${
                          t.status === 'Completed'
                            ? 'bg-emerald-600 dark:bg-emerald-500'
                            : 'bg-blue-600 dark:bg-blue-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="inline-flex items-center border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden bg-slate-50 dark:bg-slate-950">
                      <button
                        type="button"
                        onClick={() => adjustUnits(t, -1)}
                        aria-label="Decrease completed units"
                        className="h-9 px-2.5 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-mono tabular-nums font-semibold">
                        {t.completedUnits}/{t.targetUnits}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustUnits(t, 1)}
                        aria-label="Increase completed units"
                        className="h-9 px-2.5 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {t.status !== 'Completed' && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setRunningTargetId((prev) => (prev === t.id ? null : t.id))
                          }
                          className={`h-9 px-3 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                            isRunning
                              ? 'bg-amber-600 hover:bg-amber-700 text-white'
                              : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {isRunning ? (
                            <>
                              <Pause className="w-3.5 h-3.5" />
                              <span>Timer Active</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5" />
                              <span>Start Timer</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => addQuickMinutes(t, 15)}
                          title="Log 15 minutes worked"
                          className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-mono hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          +15m
                        </button>
                      </>
                    )}

                    <select
                      value={t.status}
                      onChange={(e) => updateStatus(t, e.target.value as TargetStatus)}
                      aria-label={`Status for ${t.title}`}
                      className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>

                    {t.status !== 'Completed' && (
                      <button
                        type="button"
                        onClick={() => updateStatus(t, 'Completed')}
                        aria-label={`Mark ${t.title} complete`}
                        className="h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Done</span>
                      </button>
                    )}

                    {canAssign && (
                      <button
                        type="button"
                        onClick={() => onDeleteTarget(t.id)}
                        aria-label={`Delete target ${t.title}`}
                        className="h-9 px-2.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </motion.div>
  );
};
