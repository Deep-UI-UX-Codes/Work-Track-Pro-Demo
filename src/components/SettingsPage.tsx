import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import type { AuthMode, UserRole } from '../types/worktrack';

interface SettingsPageProps {
  authMode: AuthMode;
  userName: string;
  userEmail: string;
  role: UserRole;
  companyName: string;
  currency: 'INR' | 'USD';
  isDark: boolean;
  onToggleTheme: () => void;
  onUpdateWorkspace: (companyName: string, currency: 'INR' | 'USD') => Promise<void>;
  onResetDemo: () => void;
  onOpenPremium: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  authMode,
  userName,
  userEmail,
  role,
  companyName,
  currency,
  isDark,
  onToggleTheme,
  onUpdateWorkspace,
  onResetDemo,
  onOpenPremium,
}) => {
  const [nameInput, setNameInput] = useState(companyName);
  const [currencyInput, setCurrencyInput] = useState<'INR' | 'USD'>(currency);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice('');
    try {
      await onUpdateWorkspace(nameInput.trim() || 'WorkTrack Pro Workspace', currencyInput);
      setSavedNotice('Workspace settings saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6 max-w-3xl"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Appearance, workspace currency, and account configuration.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold">Theme Appearance</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Switch between crisp light canvas and dark slate mode.
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          <span>{isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
        </button>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
      >
        <h2 className="text-base font-semibold">Organization & Payroll Preferences</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Company / Workspace Name</label>
            <input
              type="text"
              required
              maxLength={120}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Payroll Currency</label>
            <select
              value={currencyInput}
              onChange={(e) => setCurrencyInput(e.target.value as 'INR' | 'USD')}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 pt-2">
          <span className="text-xs text-emerald-600 dark:text-emerald-400">
            {savedNotice}
          </span>
          <button
            type="submit"
            disabled={saving}
            className="h-10 px-5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <h2 className="text-base font-semibold">Account Session</h2>
        <div className="text-sm space-y-1 text-slate-600 dark:text-slate-300">
          <div>
            <span className="text-slate-500 dark:text-slate-400">Active User: </span>
            <strong>{userName}</strong> ({role})
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Storage Mode: </span>
            <strong>
              {authMode === 'cloud'
                ? `Cloud Firestore (${userEmail})`
                : 'Local Browser Demo Storage'}
            </strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onOpenPremium}
            className="h-10 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
          >
            Upgrade Plan
          </button>

          {authMode === 'demo' && (
            <button
              type="button"
              onClick={onResetDemo}
              className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Demo Data</span>
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};
