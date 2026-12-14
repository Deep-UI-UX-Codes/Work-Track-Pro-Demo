import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  CalendarOff,
  Clock,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Settings,
  Sun,
  Target,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AnnouncementsPage } from './components/AnnouncementsPage';
import { AttendancePage } from './components/AttendancePage';
import { DashboardPage } from './components/DashboardPage';
import { EmployeesPage } from './components/EmployeesPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LeavesPage } from './components/LeavesPage';
import { LoginScreen } from './components/LoginScreen';
import { PayrollPage } from './components/PayrollPage';
import { PremiumModal } from './components/PremiumModal';
import { ReportsPage } from './components/ReportsPage';
import { SettingsPage } from './components/SettingsPage';
import { TargetsPage } from './components/TargetsPage';
import {
  getInitialAnnouncements,
  getInitialAttendance,
  getInitialEmployees,
  getInitialLeaves,
  getInitialPayrollRuns,
  getInitialTargets,
  getTodayISO,
} from './data/initialData';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  createCloudAnnouncement,
  createCloudLeave,
  deleteCloudEmployee,
  deleteCloudTarget,
  ensureUserAndWorkspace,
  fetchWorkspaceCollections,
  saveCloudEmployee,
  saveCloudTarget,
  seedCloudSampleTeam,
  submitCloudPaymentRequest,
  updateCloudLeaveStatus,
  updateWorkspaceMeta,
  upsertCloudAttendance,
  upsertCloudPayroll,
} from './lib/firestoreStore';
import type {
  Announcement,
  AttendanceRecord,
  AuthMode,
  Employee,
  LeaveRequest,
  PageKey,
  PayrollRun,
  PlanOption,
  UserRole,
  WorkTarget,
} from './types/worktrack';

const DEMO_DATA_KEY = 'worktrack_pro_demo_v2';
const THEME_KEY = 'worktrack_pro_theme';

interface DemoStorage {
  companyName: string;
  currency: 'INR' | 'USD';
  employees: Employee[];
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  targets: WorkTarget[];
  payroll: PayrollRun[];
  announcements: Announcement[];
}

function loadDemoStorage(): DemoStorage {
  try {
    const raw = localStorage.getItem(DEMO_DATA_KEY);
    if (raw) {
      return JSON.parse(raw) as DemoStorage;
    }
  } catch {
    // ignore storage errors
  }
  return {
    companyName: 'WorkTrack Pro Demo',
    currency: 'INR',
    employees: getInitialEmployees(),
    attendance: getInitialAttendance(),
    leaves: getInitialLeaves(),
    targets: getInitialTargets(),
    payroll: getInitialPayrollRuns(),
    announcements: getInitialAnnouncements(),
  };
}

interface NavItem {
  key: PageKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'employees', label: 'Employees', icon: Users, roles: ['HR', 'Management'] },
  { key: 'attendance', label: 'Attendance', icon: Clock },
  { key: 'targets', label: 'Work Targets', icon: Target },
  { key: 'payroll', label: 'Payroll', icon: Wallet, roles: ['HR', 'Management'] },
  { key: 'leaves', label: 'Leaves', icon: CalendarOff },
  { key: 'announcements', label: 'Notices', icon: Megaphone },
  { key: 'reports', label: 'Reports', icon: BarChart3, roles: ['HR', 'Management'] },
  { key: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
    } catch {
      // ignore
    }
    return false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    void testConnection();
  }, []);

  const [demoStore, setDemoStore] = useState<DemoStorage>(() => loadDemoStorage());
  useEffect(() => {
    try {
      localStorage.setItem(DEMO_DATA_KEY, JSON.stringify(demoStore));
    } catch {
      // ignore
    }
  }, [demoStore]);

  const [authReady, setAuthReady] = useState(false);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [role, setRole] = useState<UserRole>('HR');
  const [activeEmployeeId, setActiveEmployeeId] = useState<string | undefined>(undefined);
  const [activePage, setActivePage] = useState<PageKey>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [premiumOpen, setPremiumOpen] = useState(false);

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [cloudLoading, setCloudLoading] = useState(false);
  const [toast, setToast] = useState<string>('');

  const [cloudCompanyName, setCloudCompanyName] = useState('WorkTrack Pro Workspace');
  const [cloudCurrency, setCloudCurrency] = useState<'INR' | 'USD'>('INR');
  const [cloudEmployees, setCloudEmployees] = useState<Employee[]>([]);
  const [cloudAttendance, setCloudAttendance] = useState<AttendanceRecord[]>([]);
  const [cloudLeaves, setCloudLeaves] = useState<LeaveRequest[]>([]);
  const [cloudTargets, setCloudTargets] = useState<WorkTarget[]>([]);
  const [cloudPayroll, setCloudPayroll] = useState<PayrollRun[]>([]);
  const [cloudAnnouncements, setCloudAnnouncements] = useState<Announcement[]>([]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? '' : curr)), 3000);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCloudUser(user);
      setAuthReady(true);
      if (user) {
        setCloudLoading(true);
        try {
          const meta = await ensureUserAndWorkspace(
            user.uid,
            user.displayName || 'Workspace Admin',
            user.email || ''
          );
          setCloudCompanyName(meta.companyName);
          setCloudCurrency(meta.currency);
          const data = await fetchWorkspaceCollections(user.uid);
          setCloudEmployees(data.employees);
          setCloudAttendance(data.attendance);
          setCloudLeaves(data.leaves);
          setCloudTargets(data.targets);
          setCloudPayroll(data.payroll);
          setCloudAnnouncements(data.announcements);
          setAuthMode('cloud');
          setRole('HR');
          setActiveEmployeeId(undefined);
        } catch (err) {
          setAuthError(err instanceof Error ? err.message : 'Unable to load workspace.');
        } finally {
          setCloudLoading(false);
        }
      }
    });
    return unsub;
  }, []);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleStartDemo = (selectedRole: UserRole, empId?: string) => {
    setAuthMode('demo');
    setRole(selectedRole);
    setActiveEmployeeId(selectedRole === 'Employee' ? empId : undefined);
    setActivePage('dashboard');
    setMobileMenuOpen(false);
  };

  const handleSignOut = async () => {
    if (authMode === 'cloud' && cloudUser) {
      await signOut(auth);
    }
    setAuthMode(null);
    setMobileMenuOpen(false);
  };

  const isCloud = authMode === 'cloud' && Boolean(cloudUser);
  const employees = isCloud ? cloudEmployees : demoStore.employees;
  const attendance = isCloud ? cloudAttendance : demoStore.attendance;
  const leaves = isCloud ? cloudLeaves : demoStore.leaves;
  const targets = isCloud ? cloudTargets : demoStore.targets;
  const payroll = isCloud ? cloudPayroll : demoStore.payroll;
  const announcements = isCloud ? cloudAnnouncements : demoStore.announcements;
  const companyName = isCloud ? cloudCompanyName : demoStore.companyName;
  const currency = isCloud ? cloudCurrency : demoStore.currency;

  const userName = isCloud
    ? cloudUser?.displayName || 'Workspace Admin'
    : role === 'Employee'
    ? employees.find((e) => e.id === activeEmployeeId)?.name || 'Employee'
    : role === 'HR'
    ? 'HR Admin'
    : 'Operations Manager';

  const handleSaveEmployee = async (emp: Employee, isNew: boolean) => {
    if (isCloud && cloudUser) {
      const saved = await saveCloudEmployee(cloudUser.uid, emp, isNew);
      setCloudEmployees((prev) =>
        isNew ? [...prev, saved] : prev.map((x) => (x.id === saved.id ? saved : x))
      );
    } else {
      setDemoStore((prev) => ({
        ...prev,
        employees: isNew
          ? [...prev.employees, emp]
          : prev.employees.map((x) => (x.id === emp.id ? emp : x)),
      }));
    }
    showToast(isNew ? 'Employee added.' : 'Employee updated.');
  };

  const handleDeleteEmployee = async (id: string) => {
    if (isCloud && cloudUser) {
      await deleteCloudEmployee(cloudUser.uid, id);
      setCloudEmployees((prev) => prev.filter((x) => x.id !== id));
    } else {
      setDemoStore((prev) => ({
        ...prev,
        employees: prev.employees.filter((x) => x.id !== id),
      }));
    }
    showToast('Employee removed.');
  };

  const handleUpsertAttendance = async (rec: AttendanceRecord, isNew: boolean) => {
    if (isCloud && cloudUser) {
      const saved = await upsertCloudAttendance(cloudUser.uid, rec, isNew);
      setCloudAttendance((prev) =>
        isNew ? [...prev, saved] : prev.map((x) => (x.id === saved.id ? saved : x))
      );
    } else {
      setDemoStore((prev) => ({
        ...prev,
        attendance: isNew
          ? [...prev.attendance, rec]
          : prev.attendance.map((x) => (x.id === rec.id ? rec : x)),
      }));
    }
    showToast('Attendance updated.');
  };

  const handleCreateLeave = async (leave: Omit<LeaveRequest, 'id'>) => {
    if (isCloud && cloudUser) {
      const saved = await createCloudLeave(cloudUser.uid, leave);
      setCloudLeaves((prev) => [saved, ...prev]);
    } else {
      setDemoStore((prev) => ({
        ...prev,
        leaves: [{ ...leave, id: `leave_${Date.now()}` }, ...prev.leaves],
      }));
    }
    showToast('Leave request submitted.');
  };

  const handleUpdateLeaveStatus = async (id: string, status: 'Approved' | 'Rejected') => {
    if (isCloud && cloudUser) {
      await updateCloudLeaveStatus(cloudUser.uid, id, status);
      setCloudLeaves((prev) => prev.map((x) => (x.id === id ? { ...x, status } : x)));
    } else {
      setDemoStore((prev) => ({
        ...prev,
        leaves: prev.leaves.map((x) => (x.id === id ? { ...x, status } : x)),
      }));
    }
    showToast(`Leave ${status.toLowerCase()}.`);
  };

  const handleSaveTarget = async (target: WorkTarget, isNew: boolean) => {
    if (isCloud && cloudUser) {
      const saved = await saveCloudTarget(cloudUser.uid, target, isNew);
      setCloudTargets((prev) =>
        isNew ? [saved, ...prev] : prev.map((x) => (x.id === saved.id ? saved : x))
      );
    } else {
      setDemoStore((prev) => ({
        ...prev,
        targets: isNew
          ? [target, ...prev.targets]
          : prev.targets.map((x) => (x.id === target.id ? target : x)),
      }));
    }
    if (isNew) showToast('Work target assigned.');
  };

  const handleDeleteTarget = async (id: string) => {
    if (isCloud && cloudUser) {
      await deleteCloudTarget(cloudUser.uid, id);
      setCloudTargets((prev) => prev.filter((x) => x.id !== id));
    } else {
      setDemoStore((prev) => ({
        ...prev,
        targets: prev.targets.filter((x) => x.id !== id),
      }));
    }
    showToast('Work target deleted.');
  };

  const handleUpsertPayroll = async (run: PayrollRun, isNew: boolean) => {
    if (isCloud && cloudUser) {
      const saved = await upsertCloudPayroll(cloudUser.uid, run, isNew);
      setCloudPayroll((prev) =>
        isNew ? [...prev, saved] : prev.map((x) => (x.id === saved.id ? saved : x))
      );
    } else {
      setDemoStore((prev) => ({
        ...prev,
        payroll: isNew
          ? [...prev.payroll, run]
          : prev.payroll.map((x) => (x.id === run.id ? run : x)),
      }));
    }
    showToast(`Payroll saved (${run.status}).`);
  };

  const handlePublishAnnouncement = async (
    title: string,
    message: string,
    authorName: string
  ) => {
    if (isCloud && cloudUser) {
      const saved = await createCloudAnnouncement(cloudUser.uid, title, message, authorName);
      setCloudAnnouncements((prev) => [saved, ...prev]);
    } else {
      setDemoStore((prev) => ({
        ...prev,
        announcements: [
          {
            id: `ann_${Date.now()}`,
            title,
            message,
            authorName,
            createdAtLabel: getTodayISO(),
          },
          ...prev.announcements,
        ],
      }));
    }
    showToast('Announcement published.');
  };

  const handleUpdateWorkspace = async (nextName: string, nextCurrency: 'INR' | 'USD') => {
    if (isCloud && cloudUser) {
      await updateWorkspaceMeta(cloudUser.uid, nextName, nextCurrency);
      setCloudCompanyName(nextName);
      setCloudCurrency(nextCurrency);
    } else {
      setDemoStore((prev) => ({
        ...prev,
        companyName: nextName,
        currency: nextCurrency,
      }));
    }
    showToast('Preferences saved.');
  };

  const handleSeedCloudTeam = async () => {
    if (!cloudUser) return;
    setCloudLoading(true);
    try {
      await seedCloudSampleTeam(cloudUser.uid);
      const data = await fetchWorkspaceCollections(cloudUser.uid);
      setCloudEmployees(data.employees);
      setCloudAttendance(data.attendance);
      setCloudLeaves(data.leaves);
      setCloudTargets(data.targets);
      setCloudPayroll(data.payroll);
      setCloudAnnouncements(data.announcements);
      showToast('Sample team loaded to Firestore.');
    } finally {
      setCloudLoading(false);
    }
  };

  const handleResetDemo = () => {
    const fresh: DemoStorage = {
      companyName: 'WorkTrack Pro Demo',
      currency: 'INR',
      employees: getInitialEmployees(),
      attendance: getInitialAttendance(),
      leaves: getInitialLeaves(),
      targets: getInitialTargets(),
      payroll: getInitialPayrollRuns(),
      announcements: getInitialAnnouncements(),
    };
    setDemoStore(fresh);
    showToast('Demo data restored.');
  };

  const handleSubmitPayment = async (payload: {
    name: string;
    email: string;
    plan: PlanOption['id'];
    amount: number;
    utr: string;
  }) => {
    if (isCloud && cloudUser) {
      await submitCloudPaymentRequest(
        cloudUser.uid,
        payload.name,
        payload.email,
        payload.plan,
        payload.amount,
        payload.utr
      );
    }
  };

  const visibleNav = NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(role));
  const currentNavLabel = NAV_ITEMS.find((n) => n.key === activePage)?.label || 'Dashboard';

  return (
    <ErrorBoundary>
      {!authReady ? (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
          Loading WorkTrack Pro...
        </div>
      ) : !authMode ? (
        <LoginScreen
          employees={demoStore.employees}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          onStartDemo={handleStartDemo}
          onGoogleSignIn={handleGoogleSignIn}
          onOpenPremium={() => setPremiumOpen(true)}
          authLoading={authLoading}
          authError={authError}
        />
      ) : (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex transition-colors">
          <aside className="no-print hidden lg:flex lg:flex-col w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4 sticky top-0 h-screen">
            <div className="flex items-center gap-3 px-2 py-2 mb-4">
              <div className="w-9 h-9 rounded-lg bg-blue-600 text-white font-bold grid place-items-center shrink-0">
                W
              </div>
              <span className="text-base font-bold tracking-tight truncate">
                {companyName}
              </span>
            </div>

            <div className="px-3 py-3 mb-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-sm font-semibold truncate">{userName}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {role} · {isCloud ? 'Cloud Sync' : 'Demo Mode'}
              </div>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setActivePage(item.key)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={handleSignOut}
              className="mt-4 w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Sign Out</span>
            </button>
          </aside>

          <AnimatePresence>
            {mobileMenuOpen && (
              <div className="fixed inset-0 z-50 lg:hidden flex">
                <div
                  className="fixed inset-0 bg-slate-950/60"
                  onClick={() => setMobileMenuOpen(false)}
                />
                <motion.aside
                  initial={{ x: -260 }}
                  animate={{ x: 0 }}
                  exit={{ x: -260 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="relative w-64 max-w-[80vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4 flex flex-col h-full z-10"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-bold grid place-items-center">
                        W
                      </div>
                      <span className="font-bold text-sm truncate">{companyName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen(false)}
                      aria-label="Close navigation menu"
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <nav className="flex-1 space-y-1 overflow-y-auto">
                    {visibleNav.map((item) => {
                      const Icon = item.icon;
                      const active = activePage === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => {
                            setActivePage(item.key);
                            setMobileMenuOpen(false);
                          }}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                            active
                              ? 'bg-blue-600 text-white'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </nav>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="mt-4 w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </motion.aside>
              </div>
            )}
          </AnimatePresence>

          <div className="flex-1 min-w-0 flex flex-col">
            <header className="no-print sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation menu"
                  className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <div className="text-sm font-semibold truncate">
                  <span className="text-slate-400 dark:text-slate-500 hidden sm:inline">
                    WorkTrack Pro /{' '}
                  </span>
                  <span>{currentNavLabel}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!isCloud && (
                  <select
                    value={role === 'Employee' ? `emp:${activeEmployeeId}` : role}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val.startsWith('emp:')) {
                        setRole('Employee');
                        setActiveEmployeeId(val.replace('emp:', ''));
                        if (activePage === 'employees' || activePage === 'payroll' || activePage === 'reports') {
                          setActivePage('dashboard');
                        }
                      } else {
                        setRole(val as UserRole);
                        setActiveEmployeeId(undefined);
                      }
                    }}
                    aria-label="Switch demo role"
                    className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold max-w-[160px] truncate"
                  >
                    <option value="HR">HR Admin</option>
                    <option value="Management">Management</option>
                    {employees.map((e) => (
                      <option key={e.id} value={`emp:${e.id}`}>
                        {e.name} (Emp)
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={() => setIsDark((d) => !d)}
                  aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                  className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
                </button>
              </div>
            </header>

            <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
              {cloudLoading ? (
                <div className="space-y-4">
                  <div className="h-8 w-56 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map((n) => (
                      <div
                        key={n}
                        className="h-28 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse"
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {activePage === 'dashboard' && (
                    <DashboardPage
                      userName={userName}
                      role={role}
                      activeEmployeeId={activeEmployeeId}
                      currency={currency}
                      employees={employees}
                      attendance={attendance}
                      leaves={leaves}
                      targets={targets}
                      payroll={payroll}
                      onNavigate={setActivePage}
                      onSeedSampleTeam={isCloud ? handleSeedCloudTeam : undefined}
                      isCloudEmpty={isCloud && employees.length === 0}
                    />
                  )}

                  {activePage === 'employees' && (
                    <EmployeesPage
                      role={role}
                      currency={currency}
                      employees={employees}
                      onSaveEmployee={handleSaveEmployee}
                      onDeleteEmployee={handleDeleteEmployee}
                    />
                  )}

                  {activePage === 'attendance' && (
                    <AttendancePage
                      role={role}
                      activeEmployeeId={activeEmployeeId}
                      employees={employees}
                      attendance={attendance}
                      onUpsertAttendance={handleUpsertAttendance}
                    />
                  )}

                  {activePage === 'targets' && (
                    <TargetsPage
                      role={role}
                      activeEmployeeId={activeEmployeeId}
                      employees={employees}
                      targets={targets}
                      onSaveTarget={handleSaveTarget}
                      onDeleteTarget={handleDeleteTarget}
                    />
                  )}

                  {activePage === 'payroll' && (
                    <PayrollPage
                      role={role}
                      companyName={companyName}
                      currency={currency}
                      employees={employees}
                      attendance={attendance}
                      leaves={leaves}
                      payroll={payroll}
                      onUpsertPayroll={handleUpsertPayroll}
                    />
                  )}

                  {activePage === 'leaves' && (
                    <LeavesPage
                      role={role}
                      activeEmployeeId={activeEmployeeId}
                      employees={employees}
                      leaves={leaves}
                      onCreateLeave={handleCreateLeave}
                      onUpdateLeaveStatus={handleUpdateLeaveStatus}
                    />
                  )}

                  {activePage === 'announcements' && (
                    <AnnouncementsPage
                      role={role}
                      userName={userName}
                      announcements={announcements}
                      onPublish={handlePublishAnnouncement}
                    />
                  )}

                  {activePage === 'reports' && (
                    <ReportsPage
                      employees={employees}
                      attendance={attendance}
                      targets={targets}
                    />
                  )}

                  {activePage === 'settings' && (
                    <SettingsPage
                      authMode={authMode}
                      userName={userName}
                      userEmail={cloudUser?.email || ''}
                      role={role}
                      companyName={companyName}
                      currency={currency}
                      isDark={isDark}
                      onToggleTheme={() => setIsDark((d) => !d)}
                      onUpdateWorkspace={handleUpdateWorkspace}
                      onResetDemo={handleResetDemo}
                      onOpenPremium={() => setPremiumOpen(true)}
                    />
                  )}
                </>
              )}
            </main>
          </div>

          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                transition={{ duration: 0.16 }}
                className="no-print fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold shadow-lg"
              >
                {toast}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <PremiumModal
        open={premiumOpen}
        onClose={() => setPremiumOpen(false)}
        defaultName={cloudUser?.displayName || ''}
        defaultEmail={cloudUser?.email || ''}
        isCloudSignedIn={Boolean(cloudUser)}
        onSubmitPayment={handleSubmitPayment}
      />
    </ErrorBoundary>
  );
}
