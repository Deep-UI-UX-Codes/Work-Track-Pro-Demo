import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Moon, ShieldCheck, Sun, Users } from 'lucide-react';
import type { Employee, UserRole } from '../types/worktrack';

interface LoginScreenProps {
  employees: Employee[];
  isDark: boolean;
  onToggleTheme: () => void;
  onStartDemo: (role: UserRole, employeeId?: string) => void;
  onGoogleSignIn: () => Promise<void>;
  onOpenPremium: () => void;
  authLoading: boolean;
  authError: string;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  employees,
  isDark,
  onToggleTheme,
  onStartDemo,
  onGoogleSignIn,
  onOpenPremium,
  authLoading,
  authError,
}) => {
  const [role, setRole] = useState<UserRole>('HR');
  const [selectedEmpId, setSelectedEmpId] = useState<string>(employees[0]?.id || 'emp_1');

  const handleDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartDemo(role, role === 'Employee' ? selectedEmpId : undefined);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between transition-colors">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <div className="w-9 h-9 rounded-lg bg-blue-600 text-white font-bold text-lg grid place-items-center">
            W
          </div>
          <span className="text-lg font-bold tracking-tight">WorkTrack Pro</span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 text-sm font-medium whitespace-nowrap shrink-0"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenPremium}
            className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-sm font-semibold whitespace-nowrap shrink-0"
          >
            View Plans
          </button>
        </div>
      </header>

      <main className="w-full max-w-6xl mx-auto px-6 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 space-y-6"
        >
          <p className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400">
            Workforce Operations · Payroll · Target Tracking
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight text-balance">
            Manage employees, payroll runs, and timed work targets in one workspace.
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
            Assign exact output quotas with duration budgets, track daily check-ins and leaves, and generate attendance-synced monthly payroll sheets with printable payslips.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="pt-3">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Work Targets
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Define who does how much work in how many minutes.
              </p>
            </div>
            <div className="pt-3">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Automated Payroll
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Prorated days, LOP, overtime, PF, tax, and payslips.
              </p>
            </div>
            <div className="pt-3">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Role Workspaces
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Switch between HR, Management, and Employee views.
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight">Open Interactive Workspace</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Start instantly in Free Demo mode or sign in with Google to save to your cloud database.
              </p>
            </div>

            <form onSubmit={handleDemoSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Select Demo Role
                </label>
                <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
                  {(['HR', 'Management', 'Employee'] as UserRole[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        role === r
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {r === 'HR' ? 'HR Admin' : r}
                    </button>
                  ))}
                </div>
              </div>

              {role === 'Employee' && (
                <div>
                  <label
                    htmlFor="demo-employee-select"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Demo Employee Account
                  </label>
                  <select
                    id="demo-employee-select"
                    value={selectedEmpId}
                    onChange={(e) => setSelectedEmpId(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} — {emp.department} ({emp.designation})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="submit"
                className="w-full h-11 px-5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Users className="w-4 h-4" />
                <span>Start Free Demo as {role === 'HR' ? 'HR Admin' : role}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
              <span className="px-3 text-xs font-medium text-slate-400 dark:text-slate-500">
                Or sync with Cloud Workspace
              </span>
              <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
            </div>

            <div className="space-y-3">
              <button
                type="button"
                disabled={authLoading}
                onClick={onGoogleSignIn}
                className="w-full h-11 px-5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>{authLoading ? 'Connecting...' : 'Sign in with Google'}</span>
              </button>

              {authError && (
                <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                  {authError}
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span>Demo mode saves locally in your browser.</span>
              <button
                type="button"
                onClick={onOpenPremium}
                className="text-blue-600 dark:text-blue-400 font-semibold hover:underline whitespace-nowrap shrink-0"
              >
                Upgrade from ₹549/mo
              </button>
            </div>
          </div>
        </motion.div>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-6 py-5 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800">
        <span>WorkTrack Pro · Workforce & Payroll Suite</span>
        <span>Responsive Light & Dark Workspace</span>
      </footer>
    </div>
  );
};
