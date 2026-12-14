export interface DirtyDozenCase {
  id: string;
  description: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_SECURITY_CASES: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    description: 'Unauthenticated read on workspace employees',
    path: '/workspaces/ws_1/employees/emp_1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    description: 'Unverified email creating workspace',
    path: '/workspaces/uid_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { ownerUid: 'uid_1', companyName: 'Test Co', currency: 'INR' },
  },
  {
    id: 'DD-03',
    description: 'Cross-tenant list on another owner workspace',
    path: '/workspaces/other_uid/employees',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    description: 'Oversized 1500-char document ID poisoning',
    path: `/workspaces/uid_1/employees/${'a'.repeat(1500)}`,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    description: 'Shadow field privilege escalation on user profile',
    path: '/users/uid_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'uid_1', displayName: 'A', email: 'a@b.com', workspaceId: 'uid_1', isAdmin: true },
  },
  {
    id: 'DD-06',
    description: 'Timestamp spoofing on employee creation',
    path: '/workspaces/uid_1/employees/emp_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { ownerUid: 'uid_1', name: 'Spoof', department: 'IT', salary: 30000, status: 'Active', createdAt: '2020-01-01' },
  },
  {
    id: 'DD-07',
    description: 'Mutating immutable ownerUid on update',
    path: '/workspaces/uid_1/employees/emp_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { ownerUid: 'attacker_uid' },
  },
  {
    id: 'DD-08',
    description: 'Negative salary poisoning',
    path: '/workspaces/uid_1/employees/emp_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { ownerUid: 'uid_1', name: 'Neg', department: 'IT', salary: -50000, status: 'Active' },
  },
  {
    id: 'DD-09',
    description: 'Oversized work target title exceeding 140 chars',
    path: '/workspaces/uid_1/targets/t_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { title: 'x'.repeat(300), targetUnits: 10, allocatedMinutes: 60 },
  },
  {
    id: 'DD-10',
    description: 'Updating paid payroll status without admin privilege',
    path: '/workspaces/uid_1/payroll/p_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'Draft', netPay: 999999 },
  },
  {
    id: 'DD-11',
    description: 'Self-approving payment request on create',
    path: '/paymentRequests/req_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'uid_1', name: 'User', email: 'u@x.com', plan: 'yearly', amount: 6400, utr: 'UTR12345678', status: 'approved' },
  },
  {
    id: 'DD-12',
    description: 'Client modifying existing paymentRequest',
    path: '/paymentRequests/req_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'approved' },
  },
];
