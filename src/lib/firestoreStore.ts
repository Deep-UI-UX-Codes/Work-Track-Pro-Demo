import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  getInitialAnnouncements,
  getInitialAttendance,
  getInitialEmployees,
  getInitialLeaves,
  getInitialTargets,
} from '../data/initialData';
import type {
  Announcement,
  AttendanceRecord,
  Employee,
  LeaveRequest,
  PayrollRun,
  WorkTarget,
  WorkspaceMeta,
} from '../types/worktrack';
import { FIELD_LIMITS } from '../types/worktrack';
import { db, handleFirestoreError, OperationType } from './firebase';

function safeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function clampStr(v: string, max: number): string {
  return String(v ?? '').trim().slice(0, max);
}

export async function ensureUserAndWorkspace(
  uid: string,
  displayName: string,
  email: string
): Promise<WorkspaceMeta> {
  const userPath = `users/${uid}`;
  const wsPath = `workspaces/${uid}`;
  let workspaceMeta: WorkspaceMeta = {
    ownerUid: uid,
    companyName: 'WorkTrack Pro Workspace',
    currency: 'INR',
  };

  try {
    const userSnap = await getDoc(doc(db, 'users', uid));
    if (!userSnap.exists()) {
      await setDoc(doc(db, 'users', uid), {
        uid,
        displayName: clampStr(displayName || 'Workspace Admin', FIELD_LIMITS.NAME_MAX),
        email: clampStr(email, FIELD_LIMITS.EMAIL_MAX),
        workspaceId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }

  try {
    const wsSnap = await getDoc(doc(db, 'workspaces', uid));
    if (!wsSnap.exists()) {
      await setDoc(doc(db, 'workspaces', uid), {
        ownerUid: uid,
        companyName: workspaceMeta.companyName,
        currency: workspaceMeta.currency,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = wsSnap.data();
      workspaceMeta = {
        ownerUid: String(data.ownerUid || uid),
        companyName: String(data.companyName || 'WorkTrack Pro Workspace'),
        currency: data.currency === 'USD' ? 'USD' : 'INR',
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, wsPath);
  }

  return workspaceMeta;
}

export async function updateWorkspaceMeta(
  uid: string,
  companyName: string,
  currency: 'INR' | 'USD'
): Promise<void> {
  const path = `workspaces/${uid}`;
  try {
    await updateDoc(doc(db, 'workspaces', uid), {
      ownerUid: uid,
      companyName: clampStr(companyName || 'WorkTrack Pro Workspace', 120),
      currency,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchWorkspaceCollections(uid: string): Promise<{
  employees: Employee[];
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  targets: WorkTarget[];
  payroll: PayrollRun[];
  announcements: Announcement[];
}> {
  const base = `workspaces/${uid}`;

  const loadList = async <T>(sub: string): Promise<T[]> => {
    const path = `${base}/${sub}`;
    try {
      const q = query(
        collection(db, 'workspaces', uid, sub),
        where('ownerUid', '==', uid),
        limit(100)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  };

  const [employees, attendance, leaves, targets, payroll, rawAnnouncements] = await Promise.all([
    loadList<Employee>('employees'),
    loadList<AttendanceRecord>('attendance'),
    loadList<LeaveRequest>('leaves'),
    loadList<WorkTarget>('targets'),
    loadList<PayrollRun>('payroll'),
    loadList<Announcement & { createdAt?: { toDate?: () => Date } }>('announcements'),
  ]);

  const announcements: Announcement[] = rawAnnouncements.map((a) => ({
    id: a.id,
    ownerUid: a.ownerUid,
    title: a.title,
    message: a.message,
    authorName: a.authorName,
    createdAtLabel: a.createdAt?.toDate ? a.createdAt.toDate().toISOString().slice(0, 10) : 'Recent',
  }));

  return { employees, attendance, leaves, targets, payroll, announcements };
}

export async function seedCloudSampleTeam(uid: string): Promise<void> {
  const batch = writeBatch(db);
  const employees = getInitialEmployees();
  const targets = getInitialTargets().slice(0, 3);
  const attendance = getInitialAttendance().slice(0, 2);

  for (const emp of employees) {
    const ref = doc(db, 'workspaces', uid, 'employees', emp.id);
    batch.set(ref, {
      ownerUid: uid,
      name: clampStr(emp.name, FIELD_LIMITS.NAME_MAX),
      email: clampStr(emp.email, FIELD_LIMITS.EMAIL_MAX),
      phone: clampStr(emp.phone, FIELD_LIMITS.PHONE_MAX),
      department: clampStr(emp.department, FIELD_LIMITS.DEPT_MAX),
      designation: clampStr(emp.designation, FIELD_LIMITS.DESIGNATION_MAX),
      salary: Number(emp.salary) || 0,
      hra: Number(emp.hra) || 0,
      allowances: Number(emp.allowances) || 0,
      status: emp.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const t of targets) {
    const ref = doc(db, 'workspaces', uid, 'targets', t.id);
    batch.set(ref, {
      ownerUid: uid,
      employeeId: t.employeeId,
      title: clampStr(t.title, FIELD_LIMITS.TITLE_MAX),
      description: clampStr(t.description, FIELD_LIMITS.DESC_MAX),
      category: clampStr(t.category, 60),
      targetUnits: Math.max(1, Number(t.targetUnits) || 1),
      completedUnits: Math.max(0, Number(t.completedUnits) || 0),
      unitLabel: clampStr(t.unitLabel, FIELD_LIMITS.UNIT_MAX),
      allocatedMinutes: Math.max(5, Number(t.allocatedMinutes) || 30),
      elapsedMinutes: Math.max(0, Number(t.elapsedMinutes) || 0),
      deadlineDate: t.deadlineDate,
      deadlineTime: t.deadlineTime,
      priority: t.priority,
      status: t.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const a of attendance) {
    const ref = doc(db, 'workspaces', uid, 'attendance', a.id.replace(/[^a-zA-Z0-9_-]/g, '_'));
    batch.set(ref, {
      ownerUid: uid,
      employeeId: a.employeeId,
      date: a.date,
      status: a.status,
      checkIn: a.checkIn,
      checkOut: a.checkOut,
      overtimeHours: Number(a.overtimeHours) || 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `workspaces/${uid}/seed`);
  }
}

export async function saveCloudEmployee(uid: string, emp: Employee, isNew: boolean): Promise<Employee> {
  const id = isNew ? safeId('emp') : emp.id;
  const path = `workspaces/${uid}/employees/${id}`;
  const payload = {
    ownerUid: uid,
    name: clampStr(emp.name, FIELD_LIMITS.NAME_MAX),
    email: clampStr(emp.email, FIELD_LIMITS.EMAIL_MAX),
    phone: clampStr(emp.phone, FIELD_LIMITS.PHONE_MAX),
    department: clampStr(emp.department, FIELD_LIMITS.DEPT_MAX),
    designation: clampStr(emp.designation, FIELD_LIMITS.DESIGNATION_MAX),
    salary: Math.max(0, Number(emp.salary) || 0),
    hra: Math.max(0, Number(emp.hra) || 0),
    allowances: Math.max(0, Number(emp.allowances) || 0),
    status: emp.status,
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'workspaces', uid, 'employees', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'workspaces', uid, 'employees', id), payload);
    }
    return { ...emp, id, ownerUid: uid };
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCloudEmployee(uid: string, id: string): Promise<void> {
  const path = `workspaces/${uid}/employees/${id}`;
  try {
    await deleteDoc(doc(db, 'workspaces', uid, 'employees', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function upsertCloudAttendance(uid: string, rec: AttendanceRecord, isNew: boolean): Promise<AttendanceRecord> {
  const id = rec.id.replace(/[^a-zA-Z0-9_-]/g, '_');
  const path = `workspaces/${uid}/attendance/${id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'workspaces', uid, 'attendance', id), {
        ownerUid: uid,
        employeeId: rec.employeeId,
        date: rec.date,
        status: rec.status,
        checkIn: clampStr(rec.checkIn, 20),
        checkOut: clampStr(rec.checkOut, 20),
        overtimeHours: Math.max(0, Math.min(24, Number(rec.overtimeHours) || 0)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'workspaces', uid, 'attendance', id), {
        status: rec.status,
        checkIn: clampStr(rec.checkIn, 20),
        checkOut: clampStr(rec.checkOut, 20),
        overtimeHours: Math.max(0, Math.min(24, Number(rec.overtimeHours) || 0)),
        updatedAt: serverTimestamp(),
      });
    }
    return { ...rec, id, ownerUid: uid };
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function createCloudLeave(uid: string, leave: Omit<LeaveRequest, 'id'>): Promise<LeaveRequest> {
  const id = safeId('leave');
  const path = `workspaces/${uid}/leaves/${id}`;
  try {
    await setDoc(doc(db, 'workspaces', uid, 'leaves', id), {
      ownerUid: uid,
      employeeId: leave.employeeId,
      employeeName: clampStr(leave.employeeName, FIELD_LIMITS.NAME_MAX),
      type: leave.type,
      fromDate: leave.fromDate,
      toDate: leave.toDate,
      reason: clampStr(leave.reason, FIELD_LIMITS.REASON_MAX),
      status: 'Pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ...leave, id, status: 'Pending', ownerUid: uid };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCloudLeaveStatus(
  uid: string,
  id: string,
  status: 'Approved' | 'Rejected'
): Promise<void> {
  const path = `workspaces/${uid}/leaves/${id}`;
  try {
    await updateDoc(doc(db, 'workspaces', uid, 'leaves', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveCloudTarget(uid: string, target: WorkTarget, isNew: boolean): Promise<WorkTarget> {
  const id = isNew ? safeId('tgt') : target.id;
  const path = `workspaces/${uid}/targets/${id}`;
  const payload = {
    ownerUid: uid,
    employeeId: target.employeeId,
    title: clampStr(target.title, FIELD_LIMITS.TITLE_MAX),
    description: clampStr(target.description, FIELD_LIMITS.DESC_MAX),
    category: clampStr(target.category || 'Operations', 60),
    targetUnits: Math.max(1, Number(target.targetUnits) || 1),
    completedUnits: Math.max(0, Number(target.completedUnits) || 0),
    unitLabel: clampStr(target.unitLabel || 'Tasks', FIELD_LIMITS.UNIT_MAX),
    allocatedMinutes: Math.max(5, Number(target.allocatedMinutes) || 30),
    elapsedMinutes: Math.max(0, Number(target.elapsedMinutes) || 0),
    deadlineDate: target.deadlineDate,
    deadlineTime: clampStr(target.deadlineTime || '18:00', 10),
    priority: target.priority,
    status: target.status,
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'workspaces', uid, 'targets', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'workspaces', uid, 'targets', id), payload);
    }
    return { ...target, id, ownerUid: uid };
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCloudTarget(uid: string, id: string): Promise<void> {
  const path = `workspaces/${uid}/targets/${id}`;
  try {
    await deleteDoc(doc(db, 'workspaces', uid, 'targets', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function upsertCloudPayroll(uid: string, run: PayrollRun, isNew: boolean): Promise<PayrollRun> {
  const id = run.id.replace(/[^a-zA-Z0-9_-]/g, '_');
  const path = `workspaces/${uid}/payroll/${id}`;
  const payload = {
    ownerUid: uid,
    employeeId: run.employeeId,
    monthKey: run.monthKey,
    baseSalary: Math.max(0, Number(run.baseSalary) || 0),
    hra: Math.max(0, Number(run.hra) || 0),
    allowances: Math.max(0, Number(run.allowances) || 0),
    overtimePay: Math.max(0, Number(run.overtimePay) || 0),
    bonus: Math.max(0, Number(run.bonus) || 0),
    lopDeduction: Math.max(0, Number(run.lopDeduction) || 0),
    pfDeduction: Math.max(0, Number(run.pfDeduction) || 0),
    taxDeduction: Math.max(0, Number(run.taxDeduction) || 0),
    netPay: Math.max(0, Number(run.netPay) || 0),
    payableDays: Math.max(0, Math.min(31, Number(run.payableDays) || 0)),
    status: run.status,
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'workspaces', uid, 'payroll', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'workspaces', uid, 'payroll', id), payload);
    }
    return { ...run, id, ownerUid: uid };
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function createCloudAnnouncement(
  uid: string,
  title: string,
  message: string,
  authorName: string
): Promise<Announcement> {
  const id = safeId('ann');
  const path = `workspaces/${uid}/announcements/${id}`;
  try {
    await setDoc(doc(db, 'workspaces', uid, 'announcements', id), {
      ownerUid: uid,
      title: clampStr(title, FIELD_LIMITS.TITLE_MAX),
      message: clampStr(message, FIELD_LIMITS.MESSAGE_MAX),
      authorName: clampStr(authorName, FIELD_LIMITS.NAME_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id,
      ownerUid: uid,
      title: clampStr(title, FIELD_LIMITS.TITLE_MAX),
      message: clampStr(message, FIELD_LIMITS.MESSAGE_MAX),
      authorName: clampStr(authorName, FIELD_LIMITS.NAME_MAX),
      createdAtLabel: new Date().toISOString().slice(0, 10),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function submitCloudPaymentRequest(
  uid: string,
  name: string,
  email: string,
  plan: 'monthly' | 'quarterly' | 'halfyearly' | 'yearly',
  amount: number,
  utr: string
): Promise<void> {
  const id = safeId('payreq');
  const path = `paymentRequests/${id}`;
  try {
    await setDoc(doc(db, 'paymentRequests', id), {
      uid,
      name: clampStr(name, FIELD_LIMITS.NAME_MAX),
      email: clampStr(email, FIELD_LIMITS.EMAIL_MAX),
      plan,
      amount,
      utr: utr.trim(),
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export function getDemoSeedSnapshot() {
  return {
    employees: getInitialEmployees(),
    attendance: getInitialAttendance(),
    leaves: getInitialLeaves(),
    targets: getInitialTargets(),
    announcements: getInitialAnnouncements(),
  };
}
