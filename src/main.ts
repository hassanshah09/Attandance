import './index.css';
import {
  AttendanceStatus,
  DEFAULT_ANNUAL_LEAVE_LIMIT,
  FEATURE_ONBOARDING_VERSION,
  getTodayDateKey,
  LOCKED_MODULES,
  PLATFORM_LAUNCH_DATE,
  SchoolPlanType,
  SchoolTenant,
  StudentFeeLockNotice,
  SuperAdminOverviewPayload,
  UserProfile,
} from './types/markit';
import {
  clearDeviceUserInServiceWorker,
  getNotificationPermissionState,
  registerNotificationServiceWorker,
  requestPushPermission,
  subscribeToWebPush,
  syncDeviceUserToServiceWorker,
  triggerDeviceNotification,
  unsubscribeFromWebPush,
} from './utils/notifications';
import {
  AdminTab,
  esc,
  OfflineQueuedAction,
  PortalState,
  renderAppShell,
  renderLoginScreen,
  renderSplashScreen,
  StudentTab,
  SuperAdminTab,
  TeacherTab,
} from './portal/renderViews';
import {
  autoSyncActiveWorkspaceToFirestore,
  syncWorkspaceSnapshotToFirestore,
} from './services/firestoreSync';

const EMPTY_PROFILE: UserProfile = {
  id: '',
  role: 'student',
  name: 'Guest',
  title: 'MarkIt Portal',
  subtitle: 'Not Signed In',
  initials: 'MK',
  campusCode: 'MK-01',
  campusName: 'MarkIt School Portal',
};

const STORAGE_TOKEN_KEY = 'markit_auth_token';
const STORAGE_DEVICE_ID_KEY = 'markit_device_id';
const STORAGE_ACTIVE_USER_KEY = 'markit_active_user_id';
const STORAGE_OFFLINE_QUEUE_KEY = 'markit_offline_queue';
const STORAGE_CACHED_WS_PREFIX = 'markit_cached_ws_';
const STORAGE_API_BASE_KEY = 'markit_api_base_url';

function normalizeBaseUrl(raw: unknown): string {
  const cleaned = String(raw || '').trim().replace(/\/+$/, '');
  return /^https?:\/\/[^/\s]+/i.test(cleaned) ? cleaned : '';
}

function getConfiguredApiBaseUrl(): string {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_API_BASE_KEY) : '';
  const fromSaved = normalizeBaseUrl(saved);
  if (fromSaved) return fromSaved;
  const fromEnv = normalizeBaseUrl((import.meta as { env?: Record<string, string> }).env?.VITE_API_BASE_URL);
  return fromEnv;
}

function buildApiUrl(path: string): string {
  const base = getConfiguredApiBaseUrl();
  return base ? `${base}${path}` : path;
}

function buildWsUrl(token: string, dateKey: string): string {
  const base = getConfiguredApiBaseUrl();
  const qs = `token=${encodeURIComponent(token)}&dateKey=${encodeURIComponent(dateKey)}`;
  if (base) {
    const u = new URL(base);
    const proto = u.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${u.host}/ws?${qs}`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws?${qs}`;
}

function getOrCreateDeviceId(): string {
  const existing = localStorage.getItem(STORAGE_DEVICE_ID_KEY);
  if (existing && existing.length >= 6) return existing;
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const randHex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const generated =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? `web-${crypto.randomUUID()}`
      : `web-${Date.now().toString(36)}-${randHex}`;
  localStorage.setItem(STORAGE_DEVICE_ID_KEY, generated);
  return generated;
}

function loadOfflineQueue(): OfflineQueuedAction[] {
  try {
    const raw = localStorage.getItem(STORAGE_OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOfflineQueue(queue: OfflineQueuedAction[]) {
  try {
    localStorage.setItem(STORAGE_OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // ignore storage quota errors
  }
}

const deviceId = getOrCreateDeviceId();

const state: PortalState = {
  showSplash: false,
  onboardingSlide: 0,
  theme: (localStorage.getItem('markit_theme_mode') as 'light' | 'dark') || 'light',
  routePath: window.location.pathname.toLowerCase(),
  isAuthenticated: false,
  adminSetupRequired: false,
  forceLoginMode: false,
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  isSyncingOffline: false,
  offlineQueue: loadOfflineQueue(),
  deviceId,
  busyAction: null,
  currentUser: EMPTY_PROFILE,
  selectedDate: getTodayDateKey(),
  selectedYear: new Date().getFullYear(),
  annualLeaveLimit: DEFAULT_ANNUAL_LEAVE_LIMIT,
  availableDates: [getTodayDateKey()],
  dailyTrend: [],
  classes: [],
  classIncharges: [],
  subjectClasses: [],
  enabledSections: [],
  timetableSlots: [],
  bankAccounts: [],
  feeChallans: [],
  schoolLogo: undefined,
  platformLaunchDate: PLATFORM_LAUNCH_DATE,
  postLoginOnboardingOpen: false,
  postLoginSlide: 0,
  feeLockNotice: null,
  invoiceChallanId: null,
  scholarshipModalChallanId: null,
  scholarshipPreviewPercent: 0,
  editFeeModalChallanId: null,
  openFeeMenuId: null,
  feeSearch: '',
  feeStatusFilter: 'all',
  feeClassFilter: 'All',
  feeLaunchScope: 'class',
  timetableGradeFilter: 'Nursery',
  editingTimetableSlot: null,
  timetableModalOpen: false,
  sectionGradeFilter: 'Nursery',
  yearAnalytics: null,
  studentYearSummary: null,
  studentLeaveQuota: null,
  leaveRequests: [],
  passwordResetRequests: [],
  teacherAllocations: [],
  auditEvents: [],
  watchlist: [],
  directory: [],
  notifications: [],
  studentRecentDays: [],
  studentSubjects: [],
  adminTab: 'overview',
  teacherTab: 'today',
  studentTab: 'today',
  superAdminTab: 'schools',
  superAdminOverview: null,
  editingSchool: null,
  createSchoolPlanType: 'yearly',
  createSchoolCustomDays: 30,
  factoryResetModalOpen: false,
  matchingSchoolsForLogin: [],
  selectedLoginSchoolId: '',
  analyticsViewMode: 'class',
  analyticsClassFilter: 'All',
  analyticsStudentId: '',
  analyticsStudentSearch: '',
  activeClassId: null,
  teacherReviewStage: false,
  auditFilter: 'all',
  gradeFilter: 'Nursery',
  subjectGradeFilter: 'All',
  dirSearch: '',
  classStatusFilter: 'all',
  registryClassSearch: '',
  inspectingClassId: null,
  inspectStudentSearch: '',
  inspectStatusFilter: 'all',
  leaveModalStudentId: null,
  lockedModuleModal: null,
  mobileDrawerOpen: false,
  notifPanelOpen: false,
  forgotModalOpen: false,
  forgotStatusText: null,
  apiBaseUrl: getConfiguredApiBaseUrl(),
  backendUnreachable: false,
  toast: null,
  loginUserId: '',
  loginPassword: '',
  showLoginPassword: false,
  setupAdminId: 'admin',
  setupAdminName: 'Tariq Mahmood',
  setupAdminPassword: '',
  loginError: null,
  schoolLockNotice: null,
  passwordModalUser: null,
  bulkPasswordScope: 'all',
  lockingSchool: null,
  issuedCred: null,
};

let authToken: string | null = localStorage.getItem(STORAGE_TOKEN_KEY);
let ws: WebSocket | null = null;
let devicePollTimer: number | null = null;
let lastRenderedAuth = false;
const alertedNotifIds = new Set<string>();

function applyThemeClass() {
  document.documentElement.classList.toggle('dark', state.theme === 'dark');
}

function showToast(msg: string) {
  state.toast = msg;
  render();
  window.setTimeout(() => {
    if (state.toast === msg) {
      state.toast = null;
      render();
    }
  }, 3600);
}

function handleForcedSchoolLock(params: {
  schoolName?: string;
  message?: string;
  isAdmin: boolean;
  isExpired: boolean;
}) {
  if (ws) {
    try {
      ws.close();
    } catch {
      // ignore
    }
    ws = null;
  }
  authToken = null;
  alertedNotifIds.clear();
  localStorage.removeItem(STORAGE_TOKEN_KEY);
  localStorage.removeItem(STORAGE_ACTIVE_USER_KEY);
  const schoolName = params.schoolName || state.currentUser.schoolName || state.currentUser.campusName || 'School Portal';
  const defaultMsg = params.isAdmin
    ? 'You are out of your paid plan or your school portal was locked by Super Admin.'
    : `Portal access for ${schoolName} is currently locked. Neither students nor teachers can access the portal right now. Contact your School Principal.`;
  state.isAuthenticated = false;
  state.currentUser = EMPTY_PROFILE;
  state.notifications = [];
  state.mobileDrawerOpen = false;
  state.notifPanelOpen = false;
  state.activeClassId = null;
  state.teacherReviewStage = false;
  state.passwordModalUser = null;
  state.lockingSchool = null;
  state.editingSchool = null;
  state.loginError = null;
  state.schoolLockNotice = {
    schoolName,
    message: params.isAdmin ? params.message || defaultMsg : defaultMsg,
    isAdmin: params.isAdmin,
    isExpired: params.isExpired,
  };
  void clearDeviceUserInServiceWorker();
  render();
}

function handleForcedFeeLock(feeNotice: StudentFeeLockNotice) {
  if (ws) {
    try {
      ws.close();
    } catch {
      // ignore
    }
    ws = null;
  }
  authToken = null;
  alertedNotifIds.clear();
  localStorage.removeItem(STORAGE_TOKEN_KEY);
  localStorage.removeItem(STORAGE_ACTIVE_USER_KEY);
  state.isAuthenticated = false;
  state.currentUser = EMPTY_PROFILE;
  state.notifications = [];
  state.mobileDrawerOpen = false;
  state.notifPanelOpen = false;
  state.postLoginOnboardingOpen = false;
  state.activeClassId = null;
  state.teacherReviewStage = false;
  state.schoolLockNotice = null;
  state.loginError = null;
  state.feeLockNotice = feeNotice;
  void clearDeviceUserInServiceWorker();
  render();
}

function handleAccountResetForced(reason?: string) {
  if (ws) {
    try {
      ws.close();
    } catch {
      // ignore
    }
    ws = null;
  }
  authToken = null;
  alertedNotifIds.clear();
  localStorage.removeItem(STORAGE_TOKEN_KEY);
  localStorage.removeItem(STORAGE_ACTIVE_USER_KEY);
  state.isAuthenticated = false;
  state.currentUser = EMPTY_PROFILE;
  state.notifications = [];
  state.mobileDrawerOpen = false;
  state.notifPanelOpen = false;
  state.postLoginOnboardingOpen = false;
  state.feeLockNotice = null;
  state.schoolLockNotice = null;
  state.loginError = reason || 'Your account was reset by School Admin.';
  void clearDeviceUserInServiceWorker();
  render();
}

function maybeOpenPostLoginOnboarding(userId: string) {
  if (!userId) return;
  const key = `markit_onboard_${FEATURE_ONBOARDING_VERSION}_${userId.toLowerCase()}`;
  if (localStorage.getItem(key) !== '1') {
    state.postLoginOnboardingOpen = true;
    state.postLoginSlide = 0;
  }
}

function markPostLoginOnboardingDone() {
  if (state.currentUser?.id) {
    const key = `markit_onboard_${FEATURE_ONBOARDING_VERSION}_${state.currentUser.id.toLowerCase()}`;
    localStorage.setItem(key, '1');
  }
  state.postLoginOnboardingOpen = false;
  state.postLoginSlide = 0;
}

async function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format'));
      img.onload = () => {
        const maxDim = 260;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || maxDim) * scale));
        const h = Math.max(1, Math.round((img.height || maxDim) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const pngUrl = canvas.toDataURL('image/png');
        resolve(pngUrl.length > 350_000 ? canvas.toDataURL('image/jpeg', 0.85) : pngUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function downloadInvoiceHtml(challanId: string) {
  const invoiceEl = document.getElementById('printable-family-invoice');
  if (!invoiceEl) return;
  const challan =
    state.feeChallans.find((c) => c.id === challanId) ||
    state.feeLockNotice?.challans.find((c) => c.id === challanId);
  const fileTag = (challan?.challanNo || challanId).replace(/[^A-Za-z0-9_-]/g, '_');
  const htmlDoc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Family Invoice - ${fileTag}</title>
<script src="https://cdn.tailwindcss.com"></script>
<style>body{font-family:system-ui,-apple-system,sans-serif;background:#f8fafc;padding:24px;}@media print{body{background:#fff;padding:0;}}</style>
</head>
<body>
<div style="max-width:740px;margin:0 auto;">${invoiceEl.outerHTML}</div>
</body>
</html>`;
  const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Family_Invoice_${fileTag}.html`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Family Invoice downloaded');
}

function cacheWorkspaceLocally(payload: { user: UserProfile; workspace: Record<string, unknown> }) {
  try {
    localStorage.setItem(
      `${STORAGE_CACHED_WS_PREFIX}${payload.user.id.toLowerCase()}`,
      JSON.stringify(payload)
    );
    localStorage.setItem(STORAGE_ACTIVE_USER_KEY, payload.user.id);
  } catch {
    // ignore storage quota errors
  }
}

function loadCachedWorkspaceForRememberedUser(): { user: UserProfile; workspace: Record<string, unknown> } | null {
  try {
    const activeId = localStorage.getItem(STORAGE_ACTIVE_USER_KEY);
    if (!activeId) return null;
    const raw = localStorage.getItem(`${STORAGE_CACHED_WS_PREFIX}${activeId.toLowerCase()}`);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function api(path: string, opts: RequestInit = {}) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((opts.headers as Record<string, string>) || {}),
  };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  try {
    const resp = await fetch(buildApiUrl(path), { ...opts, headers });
    const contentType = (resp.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      state.backendUnreachable = true;
      return {
        ok: false,
        status: resp.status,
        data: {
          error: `Backend API returned HTTP ${resp.status || 500} instead of JSON. Ensure Cloudflare Workers + MARKIT_DO is deployed, or click "Server" above.`,
        },
        networkError: false,
      };
    }
    const data = await resp.json().catch(() => ({}));
    state.backendUnreachable = false;
    if (!state.isOnline) {
      state.isOnline = true;
    }
    if (resp.status === 403 && data?.feeLocked && data?.feeNotice && path !== '/api/auth/login' && authToken) {
      handleForcedFeeLock(data.feeNotice as StudentFeeLockNotice);
    }
    if (resp.status === 403 && data?.schoolLocked && path !== '/api/auth/login' && authToken) {
      const wasAdmin = state.currentUser.role === 'admin' || data.blockedRole === 'admin';
      handleForcedSchoolLock({
        schoolName: data.schoolName,
        message: data.notice || data.error,
        isAdmin: wasAdmin,
        isExpired: Boolean(data.schoolExpired),
      });
    }
    return { ok: resp.ok, status: resp.status, data, networkError: false };
  } catch {
    state.isOnline = false;
    return { ok: false, status: 0, data: { error: 'No internet connection' }, networkError: true };
  }
}

async function reloadSuperAdminOverview() {
  if (state.currentUser.role !== 'superadmin' || !state.isOnline) return;
  state.busyAction = 'refresh-superadmin';
  render();
  const res = await api('/api/superadmin/overview');
  state.busyAction = null;
  if (res.ok && res.data) {
    state.superAdminOverview = res.data;
  }
  render();
}

function applyWorkspace(payload: { user: UserProfile; workspace: Record<string, unknown> }) {
  const w = payload.workspace as Record<string, any>;
  state.isAuthenticated = true;
  state.currentUser = payload.user;
  if (w.superAdminOverview) state.superAdminOverview = w.superAdminOverview;
  if (payload.user.role === 'superadmin' && !state.superAdminOverview && state.isOnline) {
    void reloadSuperAdminOverview();
  }
  if (w.selectedDate) state.selectedDate = w.selectedDate;
  if (w.availableDates) state.availableDates = w.availableDates;
  if (w.dailyTrend) state.dailyTrend = w.dailyTrend;
  if (typeof w.annualLeaveLimit === 'number') state.annualLeaveLimit = w.annualLeaveLimit;
  state.classes = w.classes || [];
  state.classIncharges = w.classIncharges || [];
  state.subjectClasses = w.subjectClasses || [];
  state.enabledSections = w.enabledSections || [];
  state.timetableSlots = w.timetableSlots || [];
  state.bankAccounts = w.bankAccounts || [];
  state.feeChallans = w.feeChallans || [];
  state.schoolLogo = w.schoolLogo ?? payload.user.schoolLogo ?? undefined;
  if (w.platformLaunchDate) state.platformLaunchDate = w.platformLaunchDate;
  if (w.yearAnalytics) {
    state.yearAnalytics = w.yearAnalytics;
  } else if (payload.user.role !== 'admin') {
    state.yearAnalytics = null;
  }
  state.studentYearSummary = w.studentYearSummary || null;
  state.studentLeaveQuota = w.studentLeaveQuota || null;
  state.leaveRequests = w.leaveRequests || [];
  state.passwordResetRequests = w.passwordResetRequests || [];
  state.teacherAllocations = w.teacherAllocations || [];
  state.auditEvents = w.auditEvents || [];
  state.watchlist = w.watchlist || [];
  state.directory = w.directory || [];
  state.notifications = w.notifications || [];
  state.studentRecentDays = w.studentRecentDays || [];
  state.studentSubjects = w.studentSubjects || [];
  if (state.yearAnalytics?.students?.length && !state.analyticsStudentId) {
    state.analyticsStudentId = state.yearAnalytics.students[0].studentId;
  }
  cacheWorkspaceLocally(payload);
  if (payload.user.role === 'admin' && state.isOnline) {
    autoSyncActiveWorkspaceToFirestore({
      dateKey: state.selectedDate,
      classes: state.classes,
      leaveRequests: state.leaveRequests,
      auditLogs: state.auditEvents,
      teacherAllocations: state.teacherAllocations,
      passwordResetRequests: state.passwordResetRequests,
      notifications: state.notifications,
    });
  }
}

function enqueueOfflineAction(action: Omit<OfflineQueuedAction, 'id' | 'createdAt'>) {
  const suffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Date.now().toString(36);
  const next: OfflineQueuedAction = {
    ...action,
    id: `off-${Date.now()}-${suffix}`,
    createdAt: new Date().toISOString(),
  };
  state.offlineQueue = [...state.offlineQueue, next];
  saveOfflineQueue(state.offlineQueue);
}

async function callOrQueueMutation(
  label: string,
  endpoint: string,
  body: Record<string, unknown>,
  optimisticUpdate?: () => void
) {
  if (!navigator.onLine || !state.isOnline) {
    optimisticUpdate?.();
    enqueueOfflineAction({ label, endpoint, method: 'POST', body });
    if (state.isAuthenticated) {
      cacheWorkspaceLocally({
        user: state.currentUser,
        workspace: {
          selectedDate: state.selectedDate,
          availableDates: state.availableDates,
          dailyTrend: state.dailyTrend,
          annualLeaveLimit: state.annualLeaveLimit,
          classes: state.classes,
          classIncharges: state.classIncharges,
          subjectClasses: state.subjectClasses,
          enabledSections: state.enabledSections,
          timetableSlots: state.timetableSlots,
          bankAccounts: state.bankAccounts,
          feeChallans: state.feeChallans,
          schoolLogo: state.schoolLogo,
          platformLaunchDate: state.platformLaunchDate,
          yearAnalytics: state.yearAnalytics,
          studentYearSummary: state.studentYearSummary,
          studentLeaveQuota: state.studentLeaveQuota,
          leaveRequests: state.leaveRequests,
          passwordResetRequests: state.passwordResetRequests,
          teacherAllocations: state.teacherAllocations,
          auditEvents: state.auditEvents,
          watchlist: state.watchlist,
          directory: state.directory,
          notifications: state.notifications,
          studentRecentDays: state.studentRecentDays,
          studentSubjects: state.studentSubjects,
        },
      });
    }
    showToast(`Offline: ${label} saved on device and will sync when internet returns.`);
    return { queued: true, ok: true, data: {} as Record<string, any> };
  }

  const res = await api(endpoint, {
    method: 'POST',
    body: JSON.stringify(body),
  });

  if (res.networkError) {
    optimisticUpdate?.();
    enqueueOfflineAction({ label, endpoint, method: 'POST', body });
    if (state.isAuthenticated) {
      cacheWorkspaceLocally({
        user: state.currentUser,
        workspace: {
          selectedDate: state.selectedDate,
          availableDates: state.availableDates,
          dailyTrend: state.dailyTrend,
          annualLeaveLimit: state.annualLeaveLimit,
          classes: state.classes,
          classIncharges: state.classIncharges,
          subjectClasses: state.subjectClasses,
          enabledSections: state.enabledSections,
          timetableSlots: state.timetableSlots,
          bankAccounts: state.bankAccounts,
          feeChallans: state.feeChallans,
          schoolLogo: state.schoolLogo,
          platformLaunchDate: state.platformLaunchDate,
          yearAnalytics: state.yearAnalytics,
          studentYearSummary: state.studentYearSummary,
          studentLeaveQuota: state.studentLeaveQuota,
          leaveRequests: state.leaveRequests,
          passwordResetRequests: state.passwordResetRequests,
          teacherAllocations: state.teacherAllocations,
          auditEvents: state.auditEvents,
          watchlist: state.watchlist,
          directory: state.directory,
          notifications: state.notifications,
          studentRecentDays: state.studentRecentDays,
          studentSubjects: state.studentSubjects,
        },
      });
    }
    showToast(`Connection lost: ${label} saved offline.`);
    return { queued: true, ok: true, data: {} as Record<string, any> };
  }

  return { queued: false, ok: res.ok, data: res.data || {} };
}

async function flushOfflineQueue() {
  if (state.isSyncingOffline || state.offlineQueue.length === 0) return;
  if (!navigator.onLine || !authToken) return;

  state.isSyncingOffline = true;
  render();

  const remaining: OfflineQueuedAction[] = [];
  let syncedCount = 0;

  for (let i = 0; i < state.offlineQueue.length; i++) {
    const item = state.offlineQueue[i];
    const res = await api(item.endpoint, {
      method: item.method || 'POST',
      body: JSON.stringify(item.body),
    });
    if (res.networkError) {
      remaining.push(...state.offlineQueue.slice(i));
      break;
    }
    if (res.ok || res.status < 500) {
      syncedCount++;
    }
  }

  state.offlineQueue = remaining;
  saveOfflineQueue(remaining);
  state.isSyncingOffline = false;

  if (syncedCount > 0) {
    await reloadWorkspace();
    autoSyncActiveWorkspaceToFirestore({
      dateKey: state.selectedDate,
      classes: state.classes,
      leaveRequests: state.leaveRequests,
      auditLogs: state.auditEvents,
      teacherAllocations: state.teacherAllocations,
      passwordResetRequests: state.passwordResetRequests,
      notifications: state.notifications,
    });
    showToast(`Internet restored! Synced ${syncedCount} offline update(s) to server & Cloud.`);
  } else {
    render();
  }
}

async function bindActiveDeviceUser(userId: string) {
  localStorage.setItem(STORAGE_ACTIVE_USER_KEY, userId);
  await syncDeviceUserToServiceWorker(state.deviceId, userId, getConfiguredApiBaseUrl());
  if (authToken && state.isOnline) {
    await api('/api/device/register', {
      method: 'POST',
      body: JSON.stringify({ deviceId: state.deviceId }),
    });
    if (getNotificationPermissionState() === 'granted') {
      void subscribeToWebPush(getConfiguredApiBaseUrl(), authToken, state.deviceId);
    }
  }
}

const STORAGE_NOTIF_PROMPTED_KEY = 'markit_notif_prompted';
let notifPromptAttached = false;

async function promptNotificationPermissionNow() {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    localStorage.setItem(STORAGE_NOTIF_PROMPTED_KEY, '1');
    if (authToken && state.isOnline) {
      void subscribeToWebPush(getConfiguredApiBaseUrl(), authToken, state.deviceId);
    }
    return;
  }
  if (Notification.permission === 'denied') {
    localStorage.setItem(STORAGE_NOTIF_PROMPTED_KEY, '1');
    return;
  }
  const perm = await requestPushPermission();
  if (perm !== 'default') {
    localStorage.setItem(STORAGE_NOTIF_PROMPTED_KEY, '1');
    if (perm === 'granted' && authToken && state.isOnline) {
      void subscribeToWebPush(getConfiguredApiBaseUrl(), authToken, state.deviceId);
    }
  }
}

function setupFirstOpenNotificationPermissionPrompt() {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'default' || localStorage.getItem(STORAGE_NOTIF_PROMPTED_KEY)) {
    return;
  }
  // Try immediately when website opens; if browser requires a tap/click gesture, ask on first interaction
  void promptNotificationPermissionNow().then(() => {
    if (Notification.permission === 'default' && !notifPromptAttached) {
      notifPromptAttached = true;
      const onFirstGesture = () => {
        localStorage.setItem(STORAGE_NOTIF_PROMPTED_KEY, '1');
        void promptNotificationPermissionNow();
      };
      window.addEventListener('pointerdown', onFirstGesture, { once: true });
      window.addEventListener('keydown', onFirstGesture, { once: true });
    }
  });
}

async function pollDeviceNotifications() {
  if (!state.isAuthenticated || !state.currentUser.id || !state.isOnline) return;
  const activeId = state.currentUser.id;
  const res = await api(
    `/api/device/notifications?deviceId=${encodeURIComponent(state.deviceId)}&userId=${encodeURIComponent(activeId)}`
  );
  if (!res.ok || !res.data?.authorized) return;
  if (state.currentUser.id.toLowerCase() !== activeId.toLowerCase()) return;

  const list = Array.isArray(res.data.notifications) ? res.data.notifications : [];
  for (const n of list) {
    if (!n.read && n.id && !alertedNotifIds.has(n.id)) {
      alertedNotifIds.add(n.id);
      void triggerDeviceNotification(n.title || 'MarkIt Alert', n.message || '', `markit-${n.id}`);
    }
  }
}

function connectWs() {
  if (!authToken || !state.isOnline || state.backendUnreachable) return;
  if (ws) {
    ws.close();
    ws = null;
  }
  try {
    ws = new WebSocket(buildWsUrl(authToken, state.selectedDate));
  } catch {
    ws = null;
    return;
  }
  ws.onmessage = (ev) => {
    try {
      const msg = JSON.parse(ev.data) as {
        type?: string;
        error?: string;
        schoolLocked?: boolean;
        feeLocked?: boolean;
        feeNotice?: StudentFeeLockNotice | null;
        workspace?: Record<string, unknown>;
        user?: UserProfile;
        pushAlert?: {
          title: string;
          body: string;
          tag?: string;
          targetRole?: string;
          targetUserIds?: string[];
        } | null;
      };
      if (msg.type === 'fee:locked' && msg.feeNotice) {
        handleForcedFeeLock(msg.feeNotice);
        return;
      }
      if (msg.type === 'account:reset') {
        handleAccountResetForced(msg.error || 'Your account was reset by School Admin.');
        return;
      }
      if (msg.type === 'school:locked') {
        const wasAdmin = state.currentUser.role === 'admin';
        handleForcedSchoolLock({
          schoolName: state.currentUser.schoolName || state.currentUser.campusName,
          message: msg.error || 'Portal locked by Super Admin.',
          isAdmin: wasAdmin,
          isExpired: false,
        });
        return;
      }
      if (msg.type === 'workspace:sync') {
        if (msg.user && msg.workspace) {
          if (state.currentUser.id && msg.user.id.toLowerCase() !== state.currentUser.id.toLowerCase()) {
            return;
          }
          applyWorkspace({ user: msg.user, workspace: msg.workspace });
        } else {
          void reloadWorkspace();
        }
        if (msg.pushAlert && state.isAuthenticated) {
          const roleOk = !msg.pushAlert.targetRole || msg.pushAlert.targetRole === state.currentUser.role;
          const userOk =
            !msg.pushAlert.targetUserIds?.length ||
            msg.pushAlert.targetUserIds.some((id) => id.toLowerCase() === state.currentUser.id.toLowerCase());
          if (roleOk && userOk) {
            void triggerDeviceNotification(msg.pushAlert.title, msg.pushAlert.body, msg.pushAlert.tag);
            showToast(`${msg.pushAlert.title}: ${msg.pushAlert.body}`);
          }
        }
        render();
      }
    } catch {
      // ignore invalid frames
    }
  };
}

async function reloadWorkspace() {
  if (!authToken) return;
  const res = await api(
    `/api/workspace?dateKey=${encodeURIComponent(state.selectedDate)}&year=${state.selectedYear}`
  );
  if (res.ok && res.data?.workspace) {
    applyWorkspace(res.data);
    render();
  } else if (res.status === 401) {
    authToken = null;
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(STORAGE_ACTIVE_USER_KEY);
    state.isAuthenticated = false;
    state.currentUser = EMPTY_PROFILE;
    void clearDeviceUserInServiceWorker();
    render();
  } else if (res.networkError) {
    const cached = loadCachedWorkspaceForRememberedUser();
    if (cached) {
      applyWorkspace(cached);
      render();
    }
  }
}

let loadingYearAnalytics = false;
async function fetchYearAnalytics(year = state.selectedYear) {
  if (!authToken || state.currentUser.role !== 'admin' || !state.isOnline || loadingYearAnalytics) return;
  loadingYearAnalytics = true;
  try {
    const res = await api(`/api/admin/analytics/year?year=${year}`);
    if (res.ok && res.data && typeof res.data.year === 'number') {
      state.yearAnalytics = res.data;
      if (state.yearAnalytics?.students?.length && !state.analyticsStudentId) {
        state.analyticsStudentId = state.yearAnalytics.students[0].studentId;
      }
      render();
    }
  } finally {
    loadingYearAnalytics = false;
  }
}

function downloadExcelCsv(filename: string, rows: string[]) {
  const csv = '\uFEFF' + rows.join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function render() {
  const root = document.getElementById('app');
  if (!root) return;
  applyThemeClass();

  const authChanged = lastRenderedAuth !== state.isAuthenticated;
  lastRenderedAuth = state.isAuthenticated;
  const savedScrollX = authChanged ? 0 : window.scrollX;
  const savedScrollY = authChanged ? 0 : window.scrollY;
  const savedBoxScrolls = new Map<string, number>();
  if (!authChanged) {
    document.querySelectorAll<HTMLElement>('[data-scroll-box]').forEach((box) => {
      const key = box.dataset.scrollBox;
      if (key) savedBoxScrolls.set(key, box.scrollTop);
    });
  }

  const activeEl = document.activeElement as HTMLInputElement | null;
  const focusAction = activeEl?.dataset?.action;
  const preserveFocus =
    focusAction === 'dir-search' ||
    focusAction === 'fee-search' ||
    focusAction === 'scholarship-percent-input' ||
    focusAction === 'analytics-student-search' ||
    focusAction === 'registry-class-search' ||
    focusAction === 'inspect-student-search' ||
    focusAction === 'login-user-id' ||
    focusAction === 'login-password' ||
    focusAction === 'setup-admin-id' ||
    focusAction === 'setup-admin-name' ||
    focusAction === 'setup-admin-password';
  const selStart = preserveFocus && activeEl ? activeEl.selectionStart : null;

  const content = state.showSplash
    ? renderSplashScreen(state)
    : state.isAuthenticated
    ? renderAppShell(state)
    : renderLoginScreen(state);

  root.innerHTML =
    content +
    (state.toast
      ? `<div class="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 px-4 py-3 rounded-xl bg-[#091d4a] text-white border border-amber-400/35 text-xs font-semibold shadow-lg flex items-center gap-2 animate-enter"><span class="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0"></span><span>${esc(state.toast)}</span></div>`
      : '');

  bindEvents();

  if (authChanged) {
    window.scrollTo(0, 0);
  } else {
    window.scrollTo(savedScrollX, savedScrollY);
    savedBoxScrolls.forEach((top, key) => {
      const nextBox = document.querySelector<HTMLElement>(`[data-scroll-box="${key}"]`);
      if (nextBox) nextBox.scrollTop = top;
    });
  }

  if (preserveFocus && focusAction) {
    const nextInput = document.querySelector<HTMLInputElement>(`[data-action="${focusAction}"]`);
    if (nextInput) {
      nextInput.focus();
      if (selStart !== null && nextInput.type !== 'password') {
        try {
          nextInput.setSelectionRange(selStart, selStart);
        } catch {
          // ignore input types that reject selection range
        }
      } else if (selStart !== null) {
        try {
          nextInput.setSelectionRange(selStart, selStart);
        } catch {
          // ignore
        }
      }
    }
  }
}

async function handleSignOut() {
  const tokenToRevoke = authToken;
  ws?.close();
  ws = null;
  authToken = null;
  alertedNotifIds.clear();
  localStorage.removeItem(STORAGE_TOKEN_KEY);
  localStorage.removeItem(STORAGE_ACTIVE_USER_KEY);
  state.isAuthenticated = false;
  state.currentUser = EMPTY_PROFILE;
  state.notifications = [];
  state.mobileDrawerOpen = false;
  state.notifPanelOpen = false;
  state.activeClassId = null;
  state.teacherReviewStage = false;
  state.loginPassword = '';
  state.loginError = null;
  state.schoolLockNotice = null;
  state.feeLockNotice = null;
  state.postLoginOnboardingOpen = false;
  state.invoiceChallanId = null;
  state.scholarshipModalChallanId = null;
  state.editFeeModalChallanId = null;
  state.openFeeMenuId = null;
  state.timetableModalOpen = false;
  state.editingTimetableSlot = null;
  state.passwordModalUser = null;
  state.lockingSchool = null;
  state.editingSchool = null;
  state.showLoginPassword = false;
  state.forceLoginMode = false;
  await unsubscribeFromWebPush(getConfiguredApiBaseUrl(), state.deviceId);
  await clearDeviceUserInServiceWorker();
  if (tokenToRevoke && navigator.onLine) {
    fetch(buildApiUrl('/api/device/unregister'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenToRevoke}`,
      },
      body: JSON.stringify({ deviceId: state.deviceId }),
    }).catch(() => undefined);
    fetch(buildApiUrl('/api/auth/logout'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenToRevoke}`,
      },
      body: JSON.stringify({ deviceId: state.deviceId }),
    }).catch(() => undefined);
  }
  render();
}

function bindEvents() {
  document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (state.busyAction === 'login') return;
    const fd = new FormData(e.target as HTMLFormElement);
    const userId = String(fd.get('userId') || '').trim();
    const password = String(fd.get('password') || '');
    state.loginUserId = userId;
    state.loginPassword = password;
    state.loginError = null;
    state.schoolLockNotice = null;
    state.feeLockNotice = null;
    state.busyAction = 'login';
    render();
    const schoolId = state.selectedLoginSchoolId || undefined;
    const res = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ userId, password, schoolId, dateKey: state.selectedDate, deviceId: state.deviceId }),
    });
    state.busyAction = null;
    if (res.ok && res.data.token) {
      authToken = res.data.token;
      localStorage.setItem(STORAGE_TOKEN_KEY, authToken!);
      localStorage.setItem('markit_onboarding_done', '1');
      alertedNotifIds.clear();
      state.loginError = null;
      state.schoolLockNotice = null;
      state.feeLockNotice = null;
      state.loginUserId = '';
      state.loginPassword = '';
      state.matchingSchoolsForLogin = [];
      state.selectedLoginSchoolId = '';
      state.showLoginPassword = false;
      state.showSplash = false;
      state.forgotModalOpen = false;
      state.forgotStatusText = null;
      state.adminTab = 'overview';
      state.teacherTab = 'today';
      state.studentTab = 'today';
      state.superAdminTab = 'schools';
      applyWorkspace(res.data);
      maybeOpenPostLoginOnboarding(res.data.user.id);
      render();
      void bindActiveDeviceUser(res.data.user.id);
      if (res.data.user.role === 'admin' && !state.yearAnalytics) {
        void fetchYearAnalytics();
      }
      if (res.data.user.role === 'superadmin') {
        void reloadSuperAdminOverview();
      }
      connectWs();
      void pollDeviceNotifications();
    } else if (res.status === 403 && res.data?.feeLocked && res.data?.feeNotice) {
      state.feeLockNotice = res.data.feeNotice as StudentFeeLockNotice;
      state.schoolLockNotice = null;
      state.loginError = null;
      render();
    } else if (res.status === 403 && res.data?.schoolLocked) {
      state.schoolLockNotice = {
        schoolName: res.data.schoolName || 'School Portal',
        message: res.data.notice || res.data.error || 'Portal is locked by Super Admin.',
        isAdmin: res.data.blockedRole === 'admin',
        isExpired: Boolean(res.data.schoolExpired),
      };
      state.feeLockNotice = null;
      state.loginError = null;
      render();
    } else if (res.data?.requiresSchoolSelection) {
      state.matchingSchoolsForLogin = res.data.matchingSchools || [];
      state.selectedLoginSchoolId = state.matchingSchoolsForLogin[0]?.id || '';
      state.loginError = res.data.error || 'Please select your school campus';
      render();
    } else if (res.data?.adminSetupRequired) {
      state.adminSetupRequired = true;
      state.loginError = null;
      state.setupAdminId = userId || 'admin';
      state.setupAdminPassword = password;
      render();
    } else {
      state.loginError = res.data?.error || 'Invalid ID or password';
      render();
    }
  });

  document.getElementById('setup-admin-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (state.busyAction === 'setup-admin') return;
    const fd = new FormData(e.target as HTMLFormElement);
    const adminId = String(fd.get('adminId') || 'admin').trim() || 'admin';
    const name = String(fd.get('name') || 'Tariq Mahmood').trim() || 'Tariq Mahmood';
    const password = String(fd.get('password') || '');
    state.setupAdminId = adminId;
    state.setupAdminName = name;
    state.setupAdminPassword = password;
    state.loginError = null;
    state.busyAction = 'setup-admin';
    render();
    const res = await api('/api/auth/setup-admin', {
      method: 'POST',
      body: JSON.stringify({
        adminId,
        name,
        password,
        deviceId: state.deviceId,
      }),
    });
    state.busyAction = null;
    if (res.ok && res.data.token) {
      authToken = res.data.token;
      localStorage.setItem(STORAGE_TOKEN_KEY, authToken!);
      state.adminSetupRequired = false;
      state.loginError = null;
      state.setupAdminPassword = '';
      state.showLoginPassword = false;
      state.showSplash = false;
      applyWorkspace(res.data);
      maybeOpenPostLoginOnboarding(res.data.user.id);
      render();
      void bindActiveDeviceUser(res.data.user.id);
      if (res.data.user.role === 'admin' && !state.yearAnalytics) {
        void fetchYearAnalytics();
      }
      connectWs();
    } else {
      state.loginError = res.data?.error || 'Setup failed';
      render();
    }
  });

  document.getElementById('login-forgot-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const userId = String(fd.get('userId') || '').trim();
    const reason = String(fd.get('reason') || '').trim();
    if (!userId) return;
    state.busyAction = 'forgot-login';
    render();
    const res = await api('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ userId, source: 'login_side', reason }),
    });
    state.busyAction = null;
    if (res.ok) {
      state.forgotStatusText = `Request sent to Admin (from Login Screen) for ${userId}. Status: Pending Approval.`;
      render();
    } else {
      state.forgotStatusText = res.data?.error || 'Could not send reset request';
      render();
    }
  });

  document.getElementById('provision-user-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const role = String(fd.get('role') || 'student');
    const className = state.gradeFilter === 'Teachers' ? 'Nursery' : state.gradeFilter;
    state.busyAction = 'provision-user';
    render();
    const res = await api('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify({
        id: String(fd.get('id') || '').trim(),
        role,
        name: String(fd.get('name') || '').trim(),
        className,
        password: String(fd.get('password') || '').trim() || undefined,
      }),
    });
    state.busyAction = null;
    if (res.ok) {
      state.issuedCred = {
        id: res.data.user.id,
        name: res.data.user.name,
        className: res.data.user.className,
        password: res.data.issuedPassword,
      };
      await reloadWorkspace();
      showToast(`Active login saved: ${res.data.user.id} (${res.data.issuedPassword})`);
    } else {
      render();
      showToast(res.data?.error || 'Could not create user');
    }
  });

  document.getElementById('bulk-password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (state.busyAction === 'bulk-pwd') return;
    const fd = new FormData(e.target as HTMLFormElement);
    const scope = String(fd.get('scope') || 'all') as PortalState['bulkPasswordScope'];
    const className = fd.get('className') ? String(fd.get('className')) : undefined;
    const password = String(fd.get('password') || '').trim();
    if (password.length < 4) {
      showToast('Password must be at least 4 characters');
      return;
    }
    state.busyAction = 'bulk-pwd';
    render();
    const res = await api('/api/admin/passwords/bulk', {
      method: 'POST',
      body: JSON.stringify({ scope, className, password }),
    });
    state.busyAction = null;
    if (res.ok && res.data) {
      await reloadWorkspace();
      showToast(
        `Updated ${res.data.updatedCount ?? 0} password(s) for ${res.data.targetLabel || scope} → ${res.data.password}`
      );
    } else {
      render();
      showToast(res.data?.error || 'Could not update passwords');
    }
  });

  document.getElementById('single-user-password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (state.busyAction === 'single-pwd') return;
    const fd = new FormData(e.target as HTMLFormElement);
    const userId = String(fd.get('userId') || '').trim();
    const password = String(fd.get('password') || '').trim();
    if (!userId || password.length < 4) {
      showToast('Password must be at least 4 characters');
      return;
    }
    state.busyAction = 'single-pwd';
    render();
    const res = await api(`/api/admin/users/${encodeURIComponent(userId)}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
    state.busyAction = null;
    if (res.ok && res.data) {
      state.passwordModalUser = null;
      state.issuedCred = {
        id: res.data.user.id,
        name: res.data.user.name,
        className: res.data.user.className,
        password: res.data.issuedPassword,
      };
      await reloadWorkspace();
      showToast(`Password saved for ${res.data.user.id}: ${res.data.issuedPassword}`);
    } else {
      render();
      showToast(res.data?.error || 'Could not save password');
    }
  });

  document.getElementById('create-subject-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    state.busyAction = 'create-subject';
    render();
    const res = await api('/api/admin/subjects', {
      method: 'POST',
      body: JSON.stringify({
        className: String(fd.get('className') || 'Nursery'),
        subjectName: String(fd.get('subjectName') || '').trim(),
        teacherId: String(fd.get('teacherId') || ''),
        schedule: String(fd.get('schedule') || '').trim() || undefined,
        room: String(fd.get('room') || '').trim() || undefined,
      }),
    });
    state.busyAction = null;
    if (res.ok) {
      await reloadWorkspace();
      showToast(`Subject added (${res.data.enrolledCount} students enrolled automatically)`);
    } else {
      render();
      showToast(res.data?.error || 'Could not add subject');
    }
  });

  document.getElementById('leave-policy-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const limit = Number(fd.get('annualLeaveLimit') || DEFAULT_ANNUAL_LEAVE_LIMIT);
    const res = await api('/api/admin/leave-policy', {
      method: 'POST',
      body: JSON.stringify({ annualLeaveLimit: limit }),
    });
    if (res.ok) {
      await reloadWorkspace();
      showToast(`Annual leave limit saved: ${res.data.annualLeaveLimit} days/year`);
    } else {
      showToast(res.data?.error || 'Invalid leave limit');
    }
  });

  document.getElementById('student-leave-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const type = String(fd.get('type') || 'Sick') as 'Sick' | 'Family' | 'Other';
    const fromDate = String(fd.get('fromDate') || state.selectedDate);
    const toDate = String(fd.get('toDate') || state.selectedDate);
    const reason = String(fd.get('reason') || '');
    state.busyAction = 'submit-leave';
    render();

    const out = await callOrQueueMutation(
      'Leave request',
      '/api/student/leaves',
      { type, fromDate, toDate, reason },
      () => {
        state.leaveRequests = [
          {
            id: `LR-LOCAL-${Date.now()}`,
            studentId: state.currentUser.id,
            studentName: state.currentUser.name,
            gradeSection: state.currentUser.className || 'Class',
            type,
            fromDate,
            toDate,
            days: 1,
            reason,
            status: 'Pending',
            submittedAt: 'Saved Offline',
          },
          ...state.leaveRequests,
        ];
      }
    );
    state.busyAction = null;
    if (!out.queued && out.ok) {
      await reloadWorkspace();
      showToast('Leave request sent to Class Teacher & Admin');
    } else if (!out.ok) {
      render();
      showToast(out.data?.error || 'Could not submit leave');
    } else {
      render();
    }
  });

  document.getElementById('update-profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const name = String(fd.get('name') || '').trim();
    const nickname = String(fd.get('nickname') || '').trim();
    const bio = String(fd.get('bio') || '').trim();
    const subjectDetailsField = fd.get('subjectDetails');
    const subjectDetails =
      subjectDetailsField !== null ? String(subjectDetailsField).trim() : undefined;
    const newPassword = String(fd.get('newPassword') || '').trim();
    state.busyAction = 'update-profile';
    render();
    const payloadBody: Record<string, unknown> = {
      name,
      nickname,
      bio,
      ...(subjectDetails !== undefined ? { subjectDetails } : {}),
      ...(newPassword ? { newPassword } : {}),
    };
    const out = await callOrQueueMutation('Profile update', '/api/auth/update-profile', payloadBody, () => {
      state.currentUser = {
        ...state.currentUser,
        name: name || state.currentUser.name,
        nickname: nickname || undefined,
        bio: bio || undefined,
        ...(subjectDetails !== undefined ? { subjectDetails: subjectDetails || undefined } : {}),
      };
    });
    state.busyAction = null;
    if (!out.queued && out.ok) {
      await reloadWorkspace();
      showToast(newPassword ? 'Profile & new password saved!' : 'Profile updated!');
    } else if (!out.ok) {
      render();
      showToast(out.data?.error || 'Could not update profile');
    } else {
      render();
    }
  });

  document.querySelectorAll<HTMLElement>('[data-nav-tab]').forEach((el) => {
    el.onclick = () => {
      const tab = el.dataset.navTab!;
      if (state.currentUser.role === 'superadmin') {
        state.superAdminTab = tab as SuperAdminTab;
      } else if (state.currentUser.role === 'admin') {
        state.adminTab = tab as AdminTab;
      } else if (state.currentUser.role === 'teacher') {
        state.teacherTab = tab as TeacherTab;
      } else {
        state.studentTab = tab as StudentTab;
      }
      state.activeClassId = null;
      state.mobileDrawerOpen = false;
      render();
      if (state.currentUser.role === 'admin' && state.adminTab === 'analytics' && !state.yearAnalytics) {
        void fetchYearAnalytics();
      }
      window.scrollTo(0, 0);
    };
  });

  document.querySelectorAll<HTMLElement>('[data-action]').forEach((el) => {
    const act = el.dataset.action;
    if (act === 'skip-splash') {
      el.onclick = () => {
        localStorage.setItem('markit_onboarding_done', '1');
        state.showSplash = false;
        render();
      };
    } else if (act === 'next-onboarding') {
      el.onclick = () => {
        if ((state.onboardingSlide || 0) < 3) {
          state.onboardingSlide = (state.onboardingSlide || 0) + 1;
        } else {
          localStorage.setItem('markit_onboarding_done', '1');
          state.showSplash = false;
        }
        render();
      };
    } else if (act === 'prev-onboarding') {
      el.onclick = () => {
        state.onboardingSlide = Math.max(0, (state.onboardingSlide || 0) - 1);
        render();
      };
    } else if (act === 'skip-post-onboarding') {
      el.onclick = () => {
        markPostLoginOnboardingDone();
        render();
      };
    } else if (act === 'next-post-onboarding') {
      el.onclick = () => {
        state.postLoginSlide = (state.postLoginSlide || 0) + 1;
        render();
      };
    } else if (act === 'prev-post-onboarding') {
      el.onclick = () => {
        state.postLoginSlide = Math.max(0, (state.postLoginSlide || 0) - 1);
        render();
      };
    } else if (act === 'refresh-superadmin') {
      el.onclick = async () => {
        await reloadSuperAdminOverview();
      };
    } else if (act === 'create-plan-change') {
      el.onchange = () => {
        state.createSchoolPlanType = (el as HTMLSelectElement).value as SchoolPlanType;
        render();
      };
    } else if (act === 'open-factory-reset-modal') {
      el.onclick = () => {
        state.factoryResetModalOpen = true;
        render();
      };
    } else if (act === 'close-factory-reset-modal') {
      el.onclick = () => {
        state.factoryResetModalOpen = false;
        render();
      };
    } else if (act === 'close-edit-school') {
      el.onclick = () => {
        state.editingSchool = null;
        render();
      };
    } else if (act === 'close-pwd-modal') {
      el.onclick = () => {
        state.passwordModalUser = null;
        render();
      };
    } else if (act === 'close-lock-school') {
      el.onclick = () => {
        state.lockingSchool = null;
        render();
      };
    } else if (act === 'provision-role-change') {
      el.onchange = () => {
        const form = el.closest('form') as HTMLFormElement | null;
        const idInput = form?.querySelector<HTMLInputElement>('input[name="id"]');
        if (!form || !idInput) return;
        const nextStudentId = form.dataset.nextStudentId || '';
        const nextTeacherId = form.dataset.nextTeacherId || '';
        const role = (el as HTMLSelectElement).value;
        const nextAuto = role === 'teacher' ? nextTeacherId : nextStudentId;
        const cur = idInput.value.trim();
        if (!cur || cur === nextStudentId || cur === nextTeacherId) {
          idInput.value = nextAuto;
        }
        idInput.placeholder = `Auto ID (e.g. ${nextAuto})`;
      };
    } else if (act === 'bulk-pwd-scope-change') {
      el.onchange = () => {
        state.bulkPasswordScope = (el as HTMLSelectElement).value as PortalState['bulkPasswordScope'];
        render();
      };
    } else if (act === 'select-login-school') {
      el.onchange = () => {
        state.selectedLoginSchoolId = (el as HTMLSelectElement).value;
      };
    } else if (act === 'login-user-id') {
      el.oninput = () => {
        state.loginUserId = (el as HTMLInputElement).value;
        if (state.loginError) {
          state.loginError = null;
          document.querySelector('[data-login-error]')?.remove();
        }
      };
    } else if (act === 'login-password') {
      el.oninput = () => {
        state.loginPassword = (el as HTMLInputElement).value;
        if (state.loginError) {
          state.loginError = null;
          document.querySelector('[data-login-error]')?.remove();
        }
      };
    } else if (act === 'setup-admin-id') {
      el.oninput = () => {
        state.setupAdminId = (el as HTMLInputElement).value;
        if (state.loginError) {
          state.loginError = null;
          document.querySelector('[data-login-error]')?.remove();
        }
      };
    } else if (act === 'setup-admin-name') {
      el.oninput = () => {
        state.setupAdminName = (el as HTMLInputElement).value;
      };
    } else if (act === 'setup-admin-password') {
      el.oninput = () => {
        state.setupAdminPassword = (el as HTMLInputElement).value;
        if (state.loginError) {
          state.loginError = null;
          document.querySelector('[data-login-error]')?.remove();
        }
      };
    } else if (act === 'toggle-login-password') {
      el.onclick = () => {
        state.showLoginPassword = !state.showLoginPassword;
        render();
      };
    } else if (act === 'switch-to-login') {
      el.onclick = () => {
        state.forceLoginMode = true;
        state.loginError = null;
        render();
      };
    } else if (act === 'switch-to-setup') {
      el.onclick = () => {
        state.forceLoginMode = false;
        state.loginError = null;
        render();
      };
    } else if (act === 'toggle-theme') {
      el.onclick = () => {
        state.theme = state.theme === 'light' ? 'dark' : 'light';
        localStorage.setItem('markit_theme_mode', state.theme);
        render();
      };
    } else if (act === 'logout') {
      el.onclick = () => {
        void handleSignOut();
      };
    } else if (act === 'open-drawer') {
      el.onclick = () => {
        state.mobileDrawerOpen = true;
        render();
      };
    } else if (act === 'close-drawer') {
      el.onclick = () => {
        state.mobileDrawerOpen = false;
        render();
      };
    } else if (act === 'open-notif-panel') {
      el.onclick = () => {
        state.notifPanelOpen = true;
        render();
      };
    } else if (act === 'close-notif-panel') {
      el.onclick = () => {
        state.notifPanelOpen = false;
        render();
      };
    } else if (act === 'close-locked-modal') {
      el.onclick = () => {
        state.lockedModuleModal = null;
        render();
      };
    } else if (act === 'mark-all-read') {
      el.onclick = async () => {
        await api('/api/notifications/read', { method: 'POST' });
        state.notifications = state.notifications.map((n) => ({ ...n, read: true }));
        render();
        showToast('All notifications marked as read');
      };
    } else if (act === 'sync-offline-now') {
      el.onclick = () => {
        void flushOfflineQueue();
      };
    } else if (act === 'open-forgot-modal') {
      el.onclick = () => {
        state.forgotModalOpen = true;
        state.forgotStatusText = null;
        render();
      };
    } else if (act === 'close-forgot-modal') {
      el.onclick = () => {
        state.forgotModalOpen = false;
        render();
      };
    } else if (act === 'check-forgot-status') {
      el.onclick = async () => {
        const input = document.querySelector<HTMLInputElement>('#login-forgot-form input[name="userId"]');
        const userId = input?.value.trim() || '';
        if (!userId) {
          state.forgotStatusText = 'Please enter your User ID first.';
          render();
          return;
        }
        const res = await api(`/api/auth/forgot-status?userId=${encodeURIComponent(userId)}`);
        if (res.ok && res.data?.found) {
          state.forgotStatusText = res.data.hint || `Status: ${res.data.status}`;
        } else {
          state.forgotStatusText = 'No password reset request found for that User ID.';
        }
        render();
      };
    } else if (act === 'inner-forgot-password') {
      el.onclick = async () => {
        const res = await api('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({
            userId: state.currentUser.id,
            source: 'inner_side',
            reason: 'Requested from My Profile screen',
          }),
        });
        showToast(res.ok ? 'Reset request sent to Admin (from Inside App)!' : res.data?.error || 'Could not send request');
      };
    } else if (act === 'change-date') {
      el.onchange = async () => {
        state.selectedDate = (el as HTMLInputElement).value;
        ws?.send(JSON.stringify({ type: 'set-date', dateKey: state.selectedDate }));
        await reloadWorkspace();
      };
    } else if (act === 'change-analytics-year') {
      el.onchange = async () => {
        state.selectedYear = Number((el as HTMLSelectElement).value) || new Date().getFullYear();
        await reloadWorkspace();
      };
    } else if (act === 'analytics-student-search') {
      el.oninput = () => {
        state.analyticsStudentSearch = (el as HTMLInputElement).value;
        render();
      };
    } else if (act === 'select-analytics-student') {
      el.onchange = () => {
        state.analyticsStudentId = (el as HTMLSelectElement).value;
        render();
      };
    } else if (act === 'broadcast-reminder') {
      el.onclick = async () => {
        state.busyAction = 'broadcast';
        render();
        await api('/api/admin/broadcast', {
          method: 'POST',
          body: JSON.stringify({ dateKey: state.selectedDate }),
        });
        state.busyAction = null;
        render();
        showToast('Reminder sent to pending Class Teachers');
      };
    } else if (act === 'export-attendance-csv') {
      el.onclick = () => {
        const rows = ['Date,Class,Class Teacher,Status,Student ID,Student Name,Attendance'];
        state.classes.forEach((c) => {
          c.students.forEach((s) => {
            rows.push(
              `${state.selectedDate},${c.gradeLabel},"${c.teacherName}",${c.status},${s.id},"${s.name}",${s.status}`
            );
          });
        });
        downloadExcelCsv(`MarkIt_Attendance_${state.selectedDate}.csv`, rows);
        showToast('Attendance Excel sheet downloaded');
      };
    } else if (act === 'download-db-backup') {
      el.onclick = async () => {
        if (state.busyAction === 'db-backup') return;
        state.busyAction = 'db-backup';
        render();
        try {
          const res = await api('/api/admin/db-backup');
          if (!res.ok) {
            showToast(res.data?.error || 'Could not download database backup');
            return;
          }
          const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `markit-database-backup-${getTodayDateKey()}.json`;
          a.click();
          URL.revokeObjectURL(url);
          showToast('Full database backup (.json) downloaded');
        } finally {
          state.busyAction = null;
          render();
        }
      };
    } else if (act === 'restore-db-input') {
      el.onchange = async () => {
        const inputEl = el as HTMLInputElement;
        const file = inputEl.files?.[0];
        if (!file) return;
        state.busyAction = 'db-restore';
        render();
        try {
          const text = await file.text();
          const parsed = JSON.parse(text);
          const res = await api('/api/admin/db-restore', {
            method: 'POST',
            body: JSON.stringify(parsed),
          });
          if (res.ok) {
            await reloadWorkspace();
            showToast(`Database restored (${res.data.usersCount} accounts live)`);
          } else {
            showToast(res.data?.error || 'Could not restore database');
          }
        } catch {
          showToast('Invalid JSON backup file');
        } finally {
          inputEl.value = '';
          state.busyAction = null;
          render();
        }
      };
    } else if (act === 'sync-cloud-db') {
      el.onclick = async () => {
        if (state.busyAction === 'sync-cloud') return;
        state.busyAction = 'sync-cloud';
        render();
        try {
          const out = await syncWorkspaceSnapshotToFirestore({
            dateKey: state.selectedDate,
            classes: state.classes,
            leaveRequests: state.leaveRequests,
            auditLogs: state.auditEvents,
            teacherAllocations: state.teacherAllocations,
            passwordResetRequests: state.passwordResetRequests,
            notifications: state.notifications,
            promptLogin: true,
          });
          showToast(`Saved ${out.syncedClasses} classes & ${out.syncedLeaves} leaves to Cloud Firestore`);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Cloud sync cancelled or failed';
          showToast(msg.length > 90 ? 'Please sign in with your Admin Google account to sync' : msg);
        } finally {
          state.busyAction = null;
          render();
        }
      };
    } else if (act === 'dismiss-cred') {
      el.onclick = () => {
        state.issuedCred = null;
        render();
      };
    } else if (act === 'dir-search') {
      el.oninput = () => {
        state.dirSearch = (el as HTMLInputElement).value;
        render();
      };
    } else if (act === 'registry-class-search') {
      el.oninput = () => {
        state.registryClassSearch = (el as HTMLInputElement).value;
        render();
      };
    } else if (act === 'clear-registry-search') {
      el.onclick = () => {
        state.registryClassSearch = '';
        render();
      };
    } else if (act === 'reset-registry-filters') {
      el.onclick = () => {
        state.classStatusFilter = 'all';
        state.registryClassSearch = '';
        render();
      };
    } else if (act === 'inspect-student-search') {
      el.oninput = () => {
        state.inspectStudentSearch = (el as HTMLInputElement).value;
        render();
      };
    } else if (act === 'proceed-review') {
      el.onclick = () => {
        state.teacherReviewStage = true;
        render();
      };
    } else if (act === 'back-to-mark') {
      el.onclick = () => {
        state.teacherReviewStage = false;
        render();
      };
    } else if (act === 'exit-rollcall') {
      el.onclick = () => {
        state.activeClassId = null;
        state.teacherReviewStage = false;
        render();
      };
    } else if (act === 'upload-school-logo') {
      el.onchange = async () => {
        const inputEl = el as HTMLInputElement;
        const file = inputEl.files?.[0];
        if (!file) return;
        state.busyAction = 'upload-logo';
        render();
        try {
          const logoUrl = await resizeImageToDataUrl(file);
          const res = await api('/api/admin/school-logo', {
            method: 'POST',
            body: JSON.stringify({ logoUrl }),
          });
          if (res.ok) {
            state.schoolLogo = res.data.schoolLogo;
            state.currentUser = { ...state.currentUser, schoolLogo: res.data.schoolLogo };
            await reloadWorkspace();
            showToast('Custom school logo saved!');
          } else {
            showToast(res.data?.error || 'Could not save school logo');
          }
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Failed to process image');
        } finally {
          inputEl.value = '';
          state.busyAction = null;
          render();
        }
      };
    } else if (act === 'reset-school-logo') {
      el.onclick = async () => {
        state.busyAction = 'upload-logo';
        render();
        const res = await api('/api/admin/school-logo', {
          method: 'POST',
          body: JSON.stringify({ logoUrl: null }),
        });
        state.busyAction = null;
        if (res.ok) {
          state.schoolLogo = undefined;
          state.currentUser = { ...state.currentUser, schoolLogo: undefined };
          await reloadWorkspace();
          showToast('School logo reset to default');
        } else {
          render();
          showToast(res.data?.error || 'Could not reset logo');
        }
      };
    } else if (act === 'section-grade-filter') {
      el.onchange = () => {
        state.sectionGradeFilter = (el as HTMLSelectElement).value || 'Nursery';
        render();
      };
    } else if (act === 'timetable-grade-filter') {
      el.onchange = () => {
        state.timetableGradeFilter = (el as HTMLSelectElement).value || 'Nursery';
        render();
      };
    } else if (act === 'open-timetable-modal') {
      el.onclick = () => {
        state.editingTimetableSlot = null;
        state.timetableModalOpen = true;
        render();
      };
    } else if (act === 'close-timetable-modal') {
      el.onclick = () => {
        state.editingTimetableSlot = null;
        state.timetableModalOpen = false;
        render();
      };
    } else if (act === 'fee-launch-scope') {
      el.onchange = () => {
        state.feeLaunchScope = (el as HTMLSelectElement).value as PortalState['feeLaunchScope'];
        render();
      };
    } else if (act === 'fee-search') {
      el.oninput = () => {
        state.feeSearch = (el as HTMLInputElement).value;
        render();
      };
    } else if (act === 'fee-status-filter') {
      el.onchange = () => {
        state.feeStatusFilter = (el as HTMLSelectElement).value as PortalState['feeStatusFilter'];
        render();
      };
    } else if (act === 'fee-class-filter') {
      el.onchange = () => {
        state.feeClassFilter = (el as HTMLSelectElement).value || 'All';
        render();
      };
    } else if (act === 'close-scholarship-modal') {
      el.onclick = () => {
        state.scholarshipModalChallanId = null;
        render();
      };
    } else if (act === 'scholarship-percent-input') {
      el.oninput = () => {
        state.scholarshipPreviewPercent = Math.max(0, Math.min(100, Number((el as HTMLInputElement).value) || 0));
        render();
      };
    } else if (act === 'close-edit-fee-modal') {
      el.onclick = () => {
        state.editFeeModalChallanId = null;
        render();
      };
    } else if (act === 'close-invoice-modal') {
      el.onclick = () => {
        state.invoiceChallanId = null;
        render();
      };
    } else if (act === 'print-invoice') {
      el.onclick = () => {
        window.print();
      };
    }
  });

  document.querySelectorAll<HTMLElement>('[data-open-locked-module]').forEach((el) => {
    el.onclick = () => {
      const mod = LOCKED_MODULES.find((m) => m.id === el.dataset.openLockedModule);
      if (mod) {
        state.lockedModuleModal = mod;
        render();
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-analytics-mode]').forEach((el) => {
    el.onclick = () => {
      state.analyticsViewMode = el.dataset.analyticsMode as 'class' | 'student';
      render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-analytics-class]').forEach((el) => {
    el.onclick = () => {
      state.analyticsClassFilter = el.dataset.analyticsClass!;
      render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-pick-analytics-student]').forEach((el) => {
    el.onclick = () => {
      state.analyticsStudentId = el.dataset.pickAnalyticsStudent!;
      state.analyticsViewMode = 'student';
      render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-assign-incharge]').forEach((el) => {
    el.onclick = async () => {
      const gradeCode = el.dataset.assignIncharge!;
      const sel = document.getElementById(`incharge-select-${gradeCode}`) as HTMLSelectElement | null;
      const teacherId = sel?.value || '';
      if (!teacherId) return;
      const res = await api('/api/admin/incharge', {
        method: 'POST',
        body: JSON.stringify({ gradeCode, teacherId }),
      });
      if (res.ok) {
        await reloadWorkspace();
        showToast(`Class Teacher updated for ${res.data.grade?.name || gradeCode}`);
      } else {
        showToast(res.data?.error || 'Could not update Class Teacher');
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-subject-grade]').forEach((el) => {
    el.onclick = () => {
      state.subjectGradeFilter = el.dataset.subjectGrade!;
      render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-delete-subject]').forEach((el) => {
    el.onclick = async () => {
      const id = el.dataset.deleteSubject!;
      const res = await api(`/api/admin/subjects/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (res.ok) {
        await reloadWorkspace();
        showToast('Subject removed');
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-mark-notif-read]').forEach((el) => {
    el.onclick = async () => {
      const id = el.dataset.markNotifRead!;
      await api(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' });
      state.notifications = state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
      render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-approve-reset]').forEach((el) => {
    el.onclick = async () => {
      const reqId = el.dataset.approveReset!;
      const customInput = document.getElementById(`reset-custom-${reqId}`) as HTMLInputElement | null;
      const newPassword = customInput?.value.trim() || undefined;
      const res = await api(`/api/admin/password-resets/${encodeURIComponent(reqId)}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ action: 'approve', newPassword }),
      });
      if (res.ok) {
        await reloadWorkspace();
        showToast(`Approved reset · Password set to ${res.data.issuedPassword || 'academy123'}`);
      } else {
        showToast(res.data?.error || 'Could not approve reset');
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-reject-reset]').forEach((el) => {
    el.onclick = async () => {
      const reqId = el.dataset.rejectReset!;
      const res = await api(`/api/admin/password-resets/${encodeURIComponent(reqId)}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ action: 'reject' }),
      });
      if (res.ok) {
        await reloadWorkspace();
        showToast('Password reset declined');
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-copy-cred]').forEach((el) => {
    el.onclick = async () => {
      const text = el.dataset.copyCred || '';
      try {
        await navigator.clipboard.writeText(text);
        showToast(`Copied: ${text}`);
      } catch {
        showToast(text);
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-date-chip]').forEach((el) => {
    el.onclick = async () => {
      state.selectedDate = el.dataset.dateChip!;
      ws?.send(JSON.stringify({ type: 'set-date', dateKey: state.selectedDate }));
      await reloadWorkspace();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-nudge-class]').forEach((el) => {
    el.onclick = async () => {
      if (el.dataset.pending === '1') return;
      el.dataset.pending = '1';
      try {
        await api(`/api/admin/nudge/${el.dataset.nudgeClass}`, {
          method: 'POST',
          body: JSON.stringify({ dateKey: state.selectedDate }),
        });
        showToast('Reminder sent to Class Teacher');
      } finally {
        delete el.dataset.pending;
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-notify-guardian]').forEach((el) => {
    el.onclick = async () => {
      if (el.dataset.pending === '1') return;
      el.dataset.pending = '1';
      try {
        await api(`/api/admin/watchlist/${el.dataset.notifyGuardian}/notify`, { method: 'POST' });
        await reloadWorkspace();
        showToast('Parent notified');
      } finally {
        delete el.dataset.pending;
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-class-filter]').forEach((el) => {
    el.onclick = () => {
      state.classStatusFilter = el.dataset.classFilter as 'all' | 'marked' | 'pending';
      render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-inspect-class]').forEach((el) => {
    el.onclick = () => {
      state.inspectingClassId = el.dataset.inspectClass || null;
      state.inspectStudentSearch = '';
      state.inspectStatusFilter = 'all';
      render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-inspect-status]').forEach((el) => {
    el.onclick = () => {
      state.inspectStatusFilter = (el.dataset.inspectStatus as 'all' | 'P' | 'A' | 'L') || 'all';
      render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-grade-filter]').forEach((el) => {
    el.onclick = () => {
      state.gradeFilter = el.dataset.gradeFilter!;
      render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-bulk-excel]').forEach((el) => {
    el.onclick = async () => {
      const cls = el.dataset.bulkExcel!;
      const res = await api('/api/admin/bulk-activate', {
        method: 'POST',
        body: JSON.stringify({ className: cls, reissueAll: true }),
      });
      if (res.ok && Array.isArray(res.data.issued) && res.data.issued.length > 0) {
        const rows = ['Student ID,Student Name,Class,Assigned Password,Portal URL'];
        res.data.issued.forEach((item: { id: string; name: string; className: string; password: string }) => {
          rows.push(`${item.id},"${item.name}",${item.className},${item.password},${window.location.origin}/student`);
        });
        downloadExcelCsv(`${cls.replace(/\s+/g, '_')}_Credentials.csv`, rows);
        await reloadWorkspace();
        showToast(`Excel sheet downloaded for ${res.data.issued.length} students`);
      } else {
        showToast(`No students found in ${cls}`);
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-promote-class]').forEach((el) => {
    el.onclick = async () => {
      const res = await api('/api/admin/promote-class', {
        method: 'POST',
        body: JSON.stringify({ fromClassName: el.dataset.promoteClass }),
      });
      await reloadWorkspace();
      showToast(res.ok ? `Moved ${res.data.promotedCount} students to next class` : res.data?.error || 'Failed');
    };
  });

  document.querySelectorAll<HTMLElement>('[data-open-pwd-modal]').forEach((el) => {
    el.onclick = () => {
      const targetId = el.dataset.openPwdModal;
      const found = state.directory.find((u) => u.id === targetId);
      if (found) {
        state.passwordModalUser = {
          id: found.id,
          name: found.name,
          className: found.className,
          currentPassword: found.assignedPassword,
        };
        render();
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-reset-pwd-default]').forEach((el) => {
    el.onclick = async () => {
      const targetId = el.dataset.resetPwdDefault;
      if (!targetId) return;
      state.busyAction = 'single-pwd';
      render();
      const res = await api(`/api/admin/users/${encodeURIComponent(targetId)}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      state.busyAction = null;
      if (res.ok && res.data) {
        state.passwordModalUser = null;
        state.issuedCred = {
          id: res.data.user.id,
          name: res.data.user.name,
          className: res.data.user.className,
          password: res.data.issuedPassword,
        };
        await reloadWorkspace();
        showToast(`Password reset for ${res.data.user.id}: ${res.data.issuedPassword}`);
      } else {
        render();
        showToast(res.data?.error || 'Could not reset password');
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-reset-pwd]').forEach((el) => {
    el.onclick = async () => {
      const res = await api(`/api/admin/users/${el.dataset.resetPwd}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      if (res.ok) {
        state.issuedCred = {
          id: res.data.user.id,
          name: res.data.user.name,
          className: res.data.user.className,
          password: res.data.issuedPassword,
        };
        await reloadWorkspace();
        showToast(`Password reset for ${res.data.user.id}: ${res.data.issuedPassword}`);
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-audit-filter]').forEach((el) => {
    el.onclick = () => {
      state.auditFilter = el.dataset.auditFilter as PortalState['auditFilter'];
      render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-approve-leave]').forEach((el) => {
    el.onclick = async () => {
      const res = await api(`/api/leaves/${el.dataset.approveLeave}/status`, {
        method: 'POST',
        body: JSON.stringify({ status: 'Approved' }),
      });
      if (res.ok) {
        await reloadWorkspace();
        showToast('Leave accepted & attendance marked as Leave (L)');
      } else {
        showToast(res.data?.error || 'Could not accept leave');
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-reject-leave]').forEach((el) => {
    el.onclick = async () => {
      const res = await api(`/api/leaves/${el.dataset.rejectLeave}/status`, {
        method: 'POST',
        body: JSON.stringify({ status: 'Rejected' }),
      });
      if (res.ok) {
        await reloadWorkspace();
        showToast('Leave rejected');
      } else {
        showToast(res.data?.error || 'Could not reject leave');
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-ack-audit]').forEach((el) => {
    el.onclick = async () => {
      await api(`/api/admin/audits/${el.dataset.ackAudit}/ack`, { method: 'POST' });
      await reloadWorkspace();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-open-class]').forEach((el) => {
    el.onclick = () => {
      state.activeClassId = el.dataset.openClass!;
      state.teacherReviewStage = false;
      render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-batch-class]').forEach((el) => {
    el.onclick = async () => {
      const classId = el.dataset.batchClass!;
      const status = el.dataset.batchStatus as AttendanceStatus;
      const out = await callOrQueueMutation(
        'Batch attendance',
        '/api/teacher/attendance/batch',
        { classId, status, dateKey: state.selectedDate },
        () => {
          state.classes = state.classes.map((c) =>
            c.id === classId ? { ...c, students: c.students.map((s) => ({ ...s, status })) } : c
          );
        }
      );
      if (!out.queued) await reloadWorkspace();
      else render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-mark-student]').forEach((el) => {
    el.onclick = async () => {
      const studentId = el.dataset.markStudent!;
      const status = el.dataset.markStatus as AttendanceStatus;
      if (status === 'L') {
        state.leaveModalStudentId = studentId;
        render();
        return;
      }
      const classId = state.activeClassId!;
      const out = await callOrQueueMutation(
        `Mark ${studentId}`,
        '/api/teacher/attendance/student',
        { classId, studentId, status, dateKey: state.selectedDate },
        () => {
          state.classes = state.classes.map((c) =>
            c.id === classId
              ? {
                  ...c,
                  students: c.students.map((s) =>
                    s.id === studentId ? { ...s, status, leaveReason: undefined } : s
                  ),
                }
              : c
          );
        }
      );
      if (!out.queued) await reloadWorkspace();
      else render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-mark-leave-reason]').forEach((el) => {
    el.onclick = async () => {
      const leaveReason = el.dataset.markLeaveReason!;
      const studentId = el.dataset.studentId!;
      const classId = state.activeClassId!;
      state.leaveModalStudentId = null;
      const out = await callOrQueueMutation(
        `Leave mark ${studentId}`,
        '/api/teacher/attendance/student',
        { classId, studentId, status: 'L', leaveReason, dateKey: state.selectedDate },
        () => {
          state.classes = state.classes.map((c) =>
            c.id === classId
              ? {
                  ...c,
                  students: c.students.map((s) =>
                    s.id === studentId ? { ...s, status: 'L', leaveReason } : s
                  ),
                }
              : c
          );
        }
      );
      if (!out.queued) await reloadWorkspace();
      else render();
    };
  });

  document.querySelector('[data-close-leave-sheet]')?.addEventListener('click', () => {
    state.leaveModalStudentId = null;
    render();
  });

  document.querySelectorAll<HTMLElement>('[data-submit-class]').forEach((el) => {
    el.onclick = async () => {
      const classId = el.dataset.submitClass!;
      state.busyAction = 'submit-class';
      render();
      const out = await callOrQueueMutation(
        `Save class attendance`,
        '/api/teacher/attendance/submit',
        { classId, dateKey: state.selectedDate },
        () => {
          state.classes = state.classes.map((c) => (c.id === classId ? { ...c, status: 'marked' } : c));
          state.activeClassId = null;
          state.teacherReviewStage = false;
        }
      );
      state.busyAction = null;
      if (!out.queued && out.ok) {
        state.activeClassId = null;
        state.teacherReviewStage = false;
        await reloadWorkspace();
        showToast('Attendance saved & Admin notified!');
      } else {
        render();
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-onboarding-dot]').forEach((el) => {
    el.onclick = () => {
      const idx = Number(el.dataset.onboardingDot);
      if (!Number.isNaN(idx)) {
        state.onboardingSlide = Math.max(0, Math.min(3, idx));
        render();
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-post-onboard-dot]').forEach((el) => {
    el.onclick = () => {
      const idx = Number(el.dataset.postOnboardDot);
      if (!Number.isNaN(idx)) {
        state.postLoginSlide = Math.max(0, idx);
        render();
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-leave-preset]').forEach((el) => {
    el.onclick = () => {
      const dateStr = el.dataset.leavePreset;
      if (!dateStr) return;
      const form = document.getElementById('student-leave-form') as HTMLFormElement | null;
      const fromInput = form?.querySelector<HTMLInputElement>('input[name="fromDate"]');
      const toInput = form?.querySelector<HTMLInputElement>('input[name="toDate"]');
      if (fromInput) fromInput.value = dateStr;
      if (toInput) toInput.value = dateStr;
    };
  });

  document.getElementById('school-logo-url-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const logoUrl = String(fd.get('logoUrl') || '').trim();
    if (!logoUrl) return;
    state.busyAction = 'upload-logo';
    render();
    const res = await api('/api/admin/school-logo', {
      method: 'POST',
      body: JSON.stringify({ logoUrl }),
    });
    state.busyAction = null;
    if (res.ok) {
      state.schoolLogo = res.data.schoolLogo;
      state.currentUser = { ...state.currentUser, schoolLogo: res.data.schoolLogo };
      await reloadWorkspace();
      showToast('Custom school logo URL saved!');
    } else {
      render();
      showToast(res.data?.error || 'Could not update school logo');
    }
  });

  document.getElementById('swap-incharge-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const codeA = String(fd.get('codeA') || '').trim();
    const codeB = String(fd.get('codeB') || '').trim();
    if (!codeA || !codeB) return;
    state.busyAction = 'swap-incharge';
    render();
    const res = await api('/api/admin/incharge/swap', {
      method: 'POST',
      body: JSON.stringify({ codeA, codeB }),
    });
    state.busyAction = null;
    if (res.ok) {
      await reloadWorkspace();
      showToast(`Swapped Class Teachers (${codeA} ↔ ${codeB})`);
    } else {
      render();
      showToast(res.data?.error || 'Could not swap class teachers');
    }
  });

  document.querySelectorAll<HTMLElement>('[data-toggle-section]').forEach((el) => {
    el.onclick = async () => {
      const gradeCode = el.dataset.toggleSection;
      const sectionLetter = el.dataset.sectionLetter;
      const active = el.dataset.nextActive === 'true';
      if (!gradeCode || !sectionLetter) return;
      const res = await api('/api/admin/sections', {
        method: 'POST',
        body: JSON.stringify({ gradeCode, sectionLetter, active }),
      });
      if (res.ok) {
        await reloadWorkspace();
        showToast(`Section ${sectionLetter} ${active ? 'enabled' : 'disabled'}`);
      } else {
        showToast(res.data?.error || 'Could not update section');
      }
    };
  });

  document.querySelectorAll<HTMLSelectElement>('[data-student-section]').forEach((el) => {
    el.onchange = async () => {
      const studentId = el.dataset.studentSection;
      const sectionLetter = el.value;
      if (!studentId || !sectionLetter) return;
      const res = await api('/api/admin/students/assign-section', {
        method: 'POST',
        body: JSON.stringify({ studentId, sectionLetter }),
      });
      if (res.ok) {
        await reloadWorkspace();
        showToast(`${studentId} moved to Section ${res.data.sectionCode}`);
      } else {
        showToast(res.data?.error || 'Could not assign section');
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-reset-account]').forEach((el) => {
    el.onclick = async () => {
      const targetId = el.dataset.resetAccount;
      if (!targetId) return;
      const res = await api(`/api/admin/users/${encodeURIComponent(targetId)}/reset-account`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      if (res.ok && res.data) {
        state.issuedCred = {
          id: res.data.user.id,
          name: res.data.user.name || '(Blank — Reset ID)',
          className: res.data.user.className || '',
          password: res.data.issuedPassword,
        };
        await reloadWorkspace();
        showToast(`ID ${res.data.user.id} wiped & reset (Password: ${res.data.issuedPassword})`);
      } else {
        showToast(res.data?.error || 'Could not reset ID');
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-edit-timetable-slot]').forEach((el) => {
    el.onclick = () => {
      const slotId = el.dataset.editTimetableSlot;
      const found = state.timetableSlots.find((t) => t.id === slotId);
      if (found) {
        state.editingTimetableSlot = found;
        state.timetableModalOpen = true;
        render();
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-delete-timetable-slot]').forEach((el) => {
    el.onclick = async () => {
      const slotId = el.dataset.deleteTimetableSlot;
      if (!slotId) return;
      const res = await api(`/api/admin/timetable/${encodeURIComponent(slotId)}`, { method: 'DELETE' });
      if (res.ok) {
        await reloadWorkspace();
        showToast('Timetable slot removed');
      } else {
        showToast(res.data?.error || 'Could not delete timetable slot');
      }
    };
  });

  document.getElementById('timetable-slot-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const fd = new FormData(form);
    const id = fd.get('id') ? String(fd.get('id')) : undefined;
    const className = String(fd.get('className') || 'Nursery');
    const periodNumber = Number(fd.get('periodNumber') || 1);
    const isBreak = form.querySelector<HTMLInputElement>('input[name="isBreak"]')?.checked ?? false;
    const subjectName = String(fd.get('subjectName') || '').trim();
    const teacherId = String(fd.get('teacherId') || '').trim() || undefined;
    const startTime = String(fd.get('startTime') || '').trim();
    const endTime = String(fd.get('endTime') || '').trim();
    const room = String(fd.get('room') || '').trim() || undefined;
    state.busyAction = 'save-timetable';
    render();
    const res = await api('/api/admin/timetable', {
      method: 'POST',
      body: JSON.stringify({
        id,
        className,
        periodNumber,
        isBreak,
        subjectName,
        teacherId,
        startTime,
        endTime,
        room,
      }),
    });
    state.busyAction = null;
    if (res.ok) {
      state.timetableModalOpen = false;
      state.editingTimetableSlot = null;
      state.timetableGradeFilter = className;
      await reloadWorkspace();
      showToast('Timetable slot saved!');
    } else {
      render();
      showToast(res.data?.error || 'Could not save timetable slot');
    }
  });

  document.querySelectorAll<HTMLElement>('[data-bank-preset]').forEach((el) => {
    el.onclick = () => {
      const prov = el.dataset.bankPreset || 'easypaisa';
      const label = el.dataset.bankLabel || 'Easypaisa';
      const form = document.getElementById('bank-account-form') as HTMLFormElement | null;
      const sel = form?.querySelector<HTMLSelectElement>('select[name="provider"]');
      const nameInput = form?.querySelector<HTMLInputElement>('input[name="bankName"]');
      if (sel) sel.value = prov;
      if (nameInput) nameInput.value = label;
    };
  });

  document.getElementById('bank-account-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    state.busyAction = 'save-bank';
    render();
    const res = await api('/api/admin/banks', {
      method: 'POST',
      body: JSON.stringify({
        provider: String(fd.get('provider') || 'easypaisa'),
        bankName: String(fd.get('bankName') || '').trim(),
        accountTitle: String(fd.get('accountTitle') || '').trim(),
        accountNumber: String(fd.get('accountNumber') || '').trim(),
        iban: String(fd.get('iban') || '').trim() || undefined,
      }),
    });
    state.busyAction = null;
    if (res.ok) {
      await reloadWorkspace();
      showToast('Payment bank account added!');
    } else {
      render();
      showToast(res.data?.error || 'Could not save bank account');
    }
  });

  document.querySelectorAll<HTMLElement>('[data-delete-bank]').forEach((el) => {
    el.onclick = async () => {
      const bankId = el.dataset.deleteBank;
      if (!bankId) return;
      const res = await api(`/api/admin/banks/${encodeURIComponent(bankId)}`, { method: 'DELETE' });
      if (res.ok) {
        await reloadWorkspace();
        showToast('Bank account removed');
      } else {
        showToast(res.data?.error || 'Could not remove bank account');
      }
    };
  });

  document.getElementById('launch-fees-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const fd = new FormData(form);
    const scope = String(fd.get('scope') || state.feeLaunchScope || 'class');
    const autoLockOnOverdue = form.querySelector<HTMLInputElement>('input[name="autoLockOnOverdue"]')?.checked ?? true;
    state.busyAction = 'launch-fees';
    render();
    const res = await api('/api/admin/fees/launch', {
      method: 'POST',
      body: JSON.stringify({
        scope,
        className: fd.get('className') ? String(fd.get('className')) : undefined,
        sectionCode: fd.get('sectionCode') ? String(fd.get('sectionCode')) : undefined,
        studentId: fd.get('studentId') ? String(fd.get('studentId')) : undefined,
        title: String(fd.get('title') || 'Monthly Tuition Fee').trim(),
        monthLabel: String(fd.get('monthLabel') || '').trim(),
        issueDate: String(fd.get('issueDate') || getTodayDateKey()),
        dueDate: String(fd.get('dueDate') || ''),
        tuitionFee: Number(fd.get('tuitionFee') || 0),
        examFee: Number(fd.get('examFee') || 0),
        otherFee: Number(fd.get('otherFee') || 0),
        lateFine: Number(fd.get('lateFine') || 0),
        autoLockOnOverdue,
      }),
    });
    state.busyAction = null;
    if (res.ok) {
      await reloadWorkspace();
      showToast(`Launched ${res.data.createdCount} Fee Challan(s)!`);
    } else {
      render();
      showToast(res.data?.error || 'Could not launch fees');
    }
  });

  document.querySelectorAll<HTMLElement>('[data-toggle-fee-menu]').forEach((el) => {
    el.onclick = () => {
      const id = el.dataset.toggleFeeMenu || null;
      state.openFeeMenuId = state.openFeeMenuId === id ? null : id;
      render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-open-scholarship-modal]').forEach((el) => {
    el.onclick = () => {
      const id = el.dataset.openScholarshipModal || null;
      const ch = state.feeChallans.find((c) => c.id === id);
      state.openFeeMenuId = null;
      state.scholarshipModalChallanId = id;
      state.scholarshipPreviewPercent = ch?.scholarshipPercent ?? 0;
      render();
    };
  });

  document.getElementById('scholarship-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const challanId = form.dataset.challanId;
    if (!challanId) return;
    const fd = new FormData(form);
    const scholarshipPercent = Math.max(0, Math.min(100, Number(fd.get('scholarshipPercent') || 0)));
    const scholarshipReason = String(fd.get('scholarshipReason') || '').trim();
    state.busyAction = 'save-scholarship';
    render();
    const res = await api(`/api/admin/fees/${encodeURIComponent(challanId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ scholarshipPercent, scholarshipReason }),
    });
    state.busyAction = null;
    if (res.ok) {
      state.scholarshipModalChallanId = null;
      await reloadWorkspace();
      showToast(`${scholarshipPercent}% Scholarship applied! New Net Payable: Rs. ${res.data.challan.netAmount.toLocaleString()}`);
    } else {
      render();
      showToast(res.data?.error || 'Could not apply scholarship');
    }
  });

  document.querySelectorAll<HTMLElement>('[data-open-edit-fee-modal]').forEach((el) => {
    el.onclick = () => {
      state.openFeeMenuId = null;
      state.editFeeModalChallanId = el.dataset.openEditFeeModal || null;
      render();
    };
  });

  document.getElementById('edit-fee-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const challanId = form.dataset.challanId;
    if (!challanId) return;
    const fd = new FormData(form);
    const autoLockOnOverdue = form.querySelector<HTMLInputElement>('input[name="autoLockOnOverdue"]')?.checked ?? true;
    state.busyAction = 'save-edit-fee';
    render();
    const res = await api(`/api/admin/fees/${encodeURIComponent(challanId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        title: String(fd.get('title') || '').trim(),
        issueDate: String(fd.get('issueDate') || ''),
        dueDate: String(fd.get('dueDate') || ''),
        tuitionFee: Number(fd.get('tuitionFee') || 0),
        examFee: Number(fd.get('examFee') || 0),
        otherFee: Number(fd.get('otherFee') || 0),
        lateFine: Number(fd.get('lateFine') || 0),
        status: String(fd.get('status') || 'Unpaid'),
        autoLockOnOverdue,
      }),
    });
    state.busyAction = null;
    if (res.ok) {
      state.editFeeModalChallanId = null;
      await reloadWorkspace();
      showToast('Fee challan updated!');
    } else {
      render();
      showToast(res.data?.error || 'Could not update fee challan');
    }
  });

  document.querySelectorAll<HTMLElement>('[data-fee-mark-status]').forEach((el) => {
    el.onclick = async () => {
      const challanId = el.dataset.feeMarkStatus;
      const nextStatus = el.dataset.nextStatus;
      if (!challanId || !nextStatus) return;
      state.openFeeMenuId = null;
      const res = await api(`/api/admin/fees/${encodeURIComponent(challanId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        await reloadWorkspace();
        showToast(`Fee challan marked ${nextStatus}`);
      } else {
        showToast(res.data?.error || 'Could not update fee status');
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-fee-lock-student]').forEach((el) => {
    el.onclick = async () => {
      const studentId = el.dataset.feeLockStudent;
      const locked = el.dataset.nextLocked === 'true';
      if (!studentId) return;
      state.openFeeMenuId = null;
      const res = await api(`/api/admin/students/${encodeURIComponent(studentId)}/fee-lock`, {
        method: 'POST',
        body: JSON.stringify({ locked }),
      });
      if (res.ok) {
        await reloadWorkspace();
        showToast(`${studentId} portal ${locked ? 'locked for pending fee' : 'unlocked'}`);
      } else {
        showToast(res.data?.error || 'Could not update fee lock');
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-open-invoice]').forEach((el) => {
    el.onclick = () => {
      state.openFeeMenuId = null;
      state.invoiceChallanId = el.dataset.openInvoice || null;
      render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-download-invoice]').forEach((el) => {
    el.onclick = () => {
      const id = el.dataset.downloadInvoice;
      if (id) downloadInvoiceHtml(id);
    };
  });

  document.querySelectorAll<HTMLFormElement>('[data-submit-fee-proof]').forEach((form) => {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const challanId = form.dataset.submitFeeProof;
      if (!challanId) return;
      const fd = new FormData(form);
      const bankProvider = String(fd.get('bankProvider') || 'easypaisa');
      const paymentReference = String(fd.get('paymentReference') || '').trim();
      if (!paymentReference) return;
      const res = await api(`/api/student/fees/${encodeURIComponent(challanId)}/submit-proof`, {
        method: 'POST',
        body: JSON.stringify({ bankProvider, paymentReference }),
      });
      if (res.ok) {
        await reloadWorkspace();
        showToast('Payment proof sent to Principal for verification!');
      } else {
        showToast(res.data?.error || 'Could not submit payment proof');
      }
    };
  });

  document.getElementById('lockscreen-fee-proof-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.feeLockNotice) return;
    const fd = new FormData(e.target as HTMLFormElement);
    const challanId = String(fd.get('challanId') || '').trim();
    const bankProvider = String(fd.get('bankProvider') || 'easypaisa');
    const paymentReference = String(fd.get('paymentReference') || '').trim();
    if (!challanId || !paymentReference) return;
    state.busyAction = 'lockscreen-proof';
    render();
    const res = await api(`/api/student/fees/${encodeURIComponent(challanId)}/submit-proof`, {
      method: 'POST',
      body: JSON.stringify({
        studentId: state.feeLockNotice.studentId,
        schoolId: state.selectedLoginSchoolId || undefined,
        bankProvider,
        paymentReference,
      }),
    });
    state.busyAction = null;
    if (res.ok && res.data?.challan) {
      state.feeLockNotice = {
        ...state.feeLockNotice,
        challans: state.feeLockNotice.challans.map((c) =>
          c.id === challanId ? { ...c, ...res.data.challan } : c
        ),
      };
      showToast('Payment TRX sent to Principal! Portal unlocks once verified.');
    } else {
      showToast(res.data?.error || 'Could not submit TRX proof');
    }
    render();
  });

  document.querySelectorAll<HTMLElement>('[data-open-lock-school]').forEach((el) => {
    el.onclick = () => {
      const schoolId = el.dataset.openLockSchool;
      const found = state.superAdminOverview?.schools.find((s) => s.id === schoolId);
      if (found) {
        state.lockingSchool = found;
        render();
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-lock-preset]').forEach((el) => {
    el.onclick = () => {
      const preset = el.dataset.lockPreset || '';
      const ta = document.querySelector<HTMLTextAreaElement>(
        '#superadmin-lock-school-form textarea[name="lockReason"]'
      );
      if (ta) {
        ta.value = preset;
        ta.focus();
      }
    };
  });

  document.getElementById('superadmin-lock-school-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (state.busyAction === 'lock-school') return;
    const fd = new FormData(e.target as HTMLFormElement);
    const schoolId = String(fd.get('schoolId') || '').trim();
    const lockReason = String(fd.get('lockReason') || '').trim();
    if (!schoolId) return;
    state.busyAction = 'lock-school';
    render();
    const res = await api(`/api/superadmin/schools/${encodeURIComponent(schoolId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        isLocked: true,
        lockReason: lockReason || 'Portal locked by Super Admin.',
      }),
    });
    state.busyAction = null;
    if (res.ok && res.data) {
      state.superAdminOverview = res.data.overview;
      state.lockingSchool = null;
      showToast('Whole school locked — Admin, Teachers & Students blocked');
    } else {
      showToast(res.data?.error || 'Failed to lock school');
    }
    render();
  });

  document.querySelectorAll<HTMLElement>('[data-toggle-school-lock]').forEach((el) => {
    el.onclick = async () => {
      const schoolId = el.dataset.toggleSchoolLock;
      const nextLock = el.dataset.nextLock === 'true';
      if (!schoolId) return;
      state.busyAction = `lock-${schoolId}`;
      render();
      const res = await api(`/api/superadmin/schools/${encodeURIComponent(schoolId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          isLocked: nextLock,
          lockReason: nextLock ? 'Portal locked by Super Admin' : undefined,
        }),
      });
      state.busyAction = null;
      if (res.ok && res.data) {
        state.superAdminOverview = res.data.overview;
        showToast(nextLock ? 'School portal locked' : 'School portal unlocked');
      } else {
        showToast(res.data?.error || 'Failed to update school lock status');
      }
      render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-extend-school]').forEach((el) => {
    el.onclick = async () => {
      const schoolId = el.dataset.extendSchool;
      const extendDays = Number(el.dataset.extendDays);
      if (!schoolId || Number.isNaN(extendDays)) return;
      state.busyAction = `extend-${schoolId}`;
      render();
      const res = await api(`/api/superadmin/schools/${encodeURIComponent(schoolId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ extendDays }),
      });
      state.busyAction = null;
      if (res.ok && res.data) {
        state.superAdminOverview = res.data.overview;
        showToast(`Extended access by +${extendDays} days`);
      } else {
        showToast(res.data?.error || 'Failed to extend school access');
      }
      render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-edit-school]').forEach((el) => {
    el.onclick = () => {
      const schoolId = el.dataset.editSchool;
      const found = state.superAdminOverview?.schools.find((s) => s.id === schoolId);
      if (found) {
        state.editingSchool = found;
        render();
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-expire-school]').forEach((el) => {
    el.onclick = async () => {
      const schoolId = el.dataset.expireSchool;
      if (!schoolId) return;
      const form = document.getElementById('superadmin-edit-school-form') as HTMLFormElement | null;
      const lockReasonInput = form?.querySelector<HTMLInputElement>('input[name="lockReason"]');
      const lockReason = lockReasonInput?.value.trim() || undefined;
      state.busyAction = 'edit-school';
      render();
      const res = await api(`/api/superadmin/schools/${encodeURIComponent(schoolId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          expireNow: true,
          ...(lockReason ? { lockReason } : {}),
        }),
      });
      state.busyAction = null;
      if (res.ok && res.data) {
        state.superAdminOverview = res.data.overview;
        state.editingSchool = null;
        showToast('School trial/plan expired immediately — Whole school locked');
      } else {
        showToast(res.data?.error || 'Failed to expire school plan');
      }
      render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-delete-school]').forEach((el) => {
    el.onclick = async () => {
      const schoolId = el.dataset.deleteSchool;
      if (!schoolId) return;
      if (
        !window.confirm(
          'Are you sure you want to completely delete this school and all its records? This cannot be undone.'
        )
      ) {
        return;
      }
      state.busyAction = 'edit-school';
      render();
      const res = await api(`/api/superadmin/schools/${encodeURIComponent(schoolId)}`, {
        method: 'DELETE',
      });
      state.busyAction = null;
      if (res.ok) {
        state.editingSchool = null;
        await reloadSuperAdminOverview();
        showToast('School deleted successfully');
      } else {
        showToast(res.data?.error || 'Failed to delete school');
      }
      render();
    };
  });

  document.getElementById('superadmin-create-school-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const fd = new FormData(form);
    const name = String(fd.get('name') || '').trim();
    const code = String(fd.get('code') || '').trim();
    const principalName = String(fd.get('principalName') || '').trim();
    const adminId = String(fd.get('adminId') || '').trim();
    const adminPassword = String(fd.get('adminPassword') || '').trim();
    const seedMode = (String(fd.get('seedMode') || 'empty')) as 'empty' | 'demo';
    const planType = (String(fd.get('planType') || 'yearly')) as SchoolPlanType;
    const customDays = fd.get('customDays') ? Number(fd.get('customDays')) : undefined;
    const maxStudents = fd.get('maxStudents') ? Number(fd.get('maxStudents')) : 500;
    const maxTeachers = fd.get('maxTeachers') ? Number(fd.get('maxTeachers')) : 50;

    state.busyAction = 'create-school';
    render();
    const res = await api('/api/superadmin/schools', {
      method: 'POST',
      body: JSON.stringify({
        name,
        code: code || undefined,
        principalName,
        adminId,
        adminPassword,
        seedMode,
        planType,
        customDays,
        maxStudents,
        maxTeachers,
      }),
    });
    state.busyAction = null;
    if (res.ok && res.data) {
      state.superAdminOverview = res.data.overview;
      state.superAdminTab = 'schools';
      showToast(`School "${res.data.school.name}" created successfully!`);
    } else {
      showToast(res.data?.error || 'Failed to create school');
    }
    render();
  });

  document.getElementById('superadmin-edit-school-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const fd = new FormData(form);
    const schoolId = String(fd.get('schoolId') || '');
    if (!schoolId) return;

    const name = String(fd.get('name') || '').trim();
    const code = String(fd.get('code') || '').trim();
    const principalName = String(fd.get('principalName') || '').trim();
    const adminId = String(fd.get('adminId') || '').trim();
    const adminPassword = String(fd.get('adminPassword') || '').trim();
    const planType = String(fd.get('planType') || '') as SchoolPlanType | '';
    const lockReason = String(fd.get('lockReason') || '').trim();
    const maxStudents = fd.get('maxStudents') ? Number(fd.get('maxStudents')) : undefined;
    const maxTeachers = fd.get('maxTeachers') ? Number(fd.get('maxTeachers')) : undefined;

    state.busyAction = 'edit-school';
    render();
    const res = await api(`/api/superadmin/schools/${encodeURIComponent(schoolId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        name,
        code,
        principalName,
        adminId,
        ...(adminPassword ? { adminPassword } : {}),
        ...(planType ? { planType } : {}),
        lockReason: lockReason || undefined,
        ...(maxStudents ? { maxStudents } : {}),
        ...(maxTeachers ? { maxTeachers } : {}),
      }),
    });
    state.busyAction = null;
    if (res.ok && res.data) {
      state.superAdminOverview = res.data.overview;
      state.editingSchool = null;
      showToast('School updated successfully');
    } else {
      showToast(res.data?.error || 'Failed to update school');
    }
    render();
  });

  document.getElementById('factory-reset-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const fd = new FormData(form);
    const confirmText = String(fd.get('confirmText') || '').trim();
    if (confirmText.toUpperCase() !== 'RESET') {
      showToast('Please type RESET exactly to confirm');
      return;
    }
    state.busyAction = 'factory-reset';
    render();
    const res = await api('/api/admin/factory-reset', {
      method: 'POST',
      body: JSON.stringify({ confirmText: 'RESET' }),
    });
    state.busyAction = null;
    if (res.ok && res.data) {
      state.factoryResetModalOpen = false;
      applyWorkspace(res.data);
      showToast('All school records wiped clean to fresh state!');
    } else {
      showToast(res.data?.error || 'Failed to reset school data');
    }
    render();
  });
}

async function bootstrap() {
  window.addEventListener('online', () => {
    state.isOnline = true;
    render();
    connectWs();
    void flushOfflineQueue();
    void pollDeviceNotifications();
  });

  window.addEventListener('offline', () => {
    state.isOnline = false;
    render();
  });

  void registerNotificationServiceWorker();
  setupFirstOpenNotificationPermissionPrompt();
  render();

  const statusRes = await api('/api/auth/status');
  if (statusRes.ok) {
    state.adminSetupRequired = Boolean(statusRes.data?.adminSetupRequired);
  } else if (statusRes.networkError) {
    state.isOnline = false;
  }

  if (authToken) {
    state.showSplash = false;
    if (state.isOnline) {
      await reloadWorkspace();
      if (state.isAuthenticated) {
        state.showSplash = false;
        void bindActiveDeviceUser(state.currentUser.id);
        if (state.currentUser.role === 'admin' && !state.yearAnalytics) {
          void fetchYearAnalytics();
        }
        if (state.currentUser.role === 'superadmin') {
          void reloadSuperAdminOverview();
        }
        connectWs();
        void flushOfflineQueue();
        void pollDeviceNotifications();
      }
    } else {
      const cached = loadCachedWorkspaceForRememberedUser();
      if (cached) {
        applyWorkspace(cached);
        state.showSplash = false;
      }
    }
  } else {
    void clearDeviceUserInServiceWorker();
  }

  devicePollTimer = window.setInterval(() => {
    if (state.isAuthenticated && state.isOnline) {
      void pollDeviceNotifications();
    }
  }, 20000);
  void devicePollTimer;

  render();
}

void bootstrap();
