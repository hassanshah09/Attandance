import { onAuthStateChanged, signInWithPopup } from 'firebase/auth';
import './index.css';
import { auth, googleProvider } from './firebase';
import {
  ensureAdminMemberDoc,
  subscribeFirestoreDailyAttendance,
  syncClassAttendanceToFirestore,
} from './services/firestoreSync';
import {
  ASSETS,
  AttendanceStatus,
  getTodayDateKey,
  UserProfile,
} from './types/markit';
import {
  registerNotificationServiceWorker,
  requestPushPermission,
  triggerDeviceNotification,
} from './utils/notifications';
import {
  AdminTab,
  PortalState,
  renderAppShell,
  renderLoginScreen,
  StudentTab,
  TeacherTab,
} from './portal/renderViews';

const EMPTY_PROFILE: UserProfile = {
  id: '',
  role: 'student',
  name: 'Guest',
  title: 'MarkIt Portal',
  subtitle: 'Not Signed In',
  avatarUrl: ASSETS.logo,
  initials: 'MK',
  campusCode: 'MK-01',
  campusName: 'MarkIt Campus Portal',
};

const state: PortalState = {
  theme: (localStorage.getItem('markit_theme_mode') as 'light' | 'dark') || 'light',
  routePath: window.location.pathname.toLowerCase(),
  isAuthenticated: false,
  adminSetupRequired: false,
  currentUser: EMPTY_PROFILE,
  selectedDate: getTodayDateKey(),
  availableDates: [getTodayDateKey()],
  dailyTrend: [],
  classes: [],
  leaveRequests: [],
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
  activeClassId: null,
  teacherReviewStage: false,
  auditFilter: 'all',
  gradeFilter: 'Nursery',
  dirSearch: '',
  classStatusFilter: 'all',
  inspectingClassId: null,
  editingTeacherId: null,
  leaveModalStudentId: null,
  mobileDrawerOpen: false,
  firebaseEmail: null,
  toast: null,
  loginError: null,
  issuedCred: null,
};

let authToken: string | null = localStorage.getItem('markit_auth_token');
let ws: WebSocket | null = null;
let firestoreUnsub: (() => void) | null = null;

function applyThemeClass() {
  document.documentElement.classList.toggle('dark', state.theme === 'dark');
}

function showToast(msg: string) {
  state.toast = msg;
  render();
  setTimeout(() => {
    if (state.toast === msg) {
      state.toast = null;
      render();
    }
  }, 3500);
}

async function api(path: string, opts: RequestInit = {}) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((opts.headers as Record<string, string>) || {}),
  };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  const resp = await fetch(path, { ...opts, headers });
  const data = await resp.json().catch(() => ({}));
  return { ok: resp.ok, status: resp.status, data };
}

function applyWorkspace(payload: { user: UserProfile; workspace: Record<string, unknown> }) {
  const w = payload.workspace as Record<string, any>;
  state.isAuthenticated = true;
  state.currentUser = payload.user;
  if (w.selectedDate) state.selectedDate = w.selectedDate;
  if (w.availableDates) state.availableDates = w.availableDates;
  if (w.dailyTrend) state.dailyTrend = w.dailyTrend;
  state.classes = w.classes || [];
  state.leaveRequests = w.leaveRequests || [];
  state.teacherAllocations = w.teacherAllocations || [];
  state.auditEvents = w.auditEvents || [];
  state.watchlist = w.watchlist || [];
  state.directory = w.directory || [];
  state.notifications = w.notifications || [];
  state.studentRecentDays = w.studentRecentDays || [];
  state.studentSubjects = w.studentSubjects || [];
}

function connectWs() {
  if (!authToken) return;
  if (ws) {
    ws.close();
    ws = null;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(
    `${proto}//${window.location.host}/ws?token=${encodeURIComponent(authToken)}&dateKey=${encodeURIComponent(state.selectedDate)}`
  );
  ws.onmessage = (ev) => {
    try {
      const msg = JSON.parse(ev.data) as {
        type?: string;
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
      if (msg.type === 'workspace:sync') {
        if (msg.user && msg.workspace) {
          applyWorkspace({ user: msg.user, workspace: msg.workspace });
        } else {
          void reloadWorkspace();
        }
        if (msg.pushAlert) {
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
  const res = await api(`/api/workspace?dateKey=${encodeURIComponent(state.selectedDate)}`);
  if (res.ok && res.data?.workspace) {
    applyWorkspace(res.data);
    render();
  } else if (res.status === 401) {
    authToken = null;
    localStorage.removeItem('markit_auth_token');
    state.isAuthenticated = false;
    render();
  }
}

function attachFirestoreListener() {
  if (firestoreUnsub) {
    firestoreUnsub();
    firestoreUnsub = null;
  }
  if (!state.firebaseEmail) return;
  firestoreUnsub = subscribeFirestoreDailyAttendance(state.selectedDate, () => {
    void reloadWorkspace();
  });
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
  const content = state.isAuthenticated ? renderAppShell(state) : renderLoginScreen(state);
  root.innerHTML =
    content +
    (state.toast
      ? `<div class="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 px-4 py-3 rounded-xl bg-[#091d4a] text-white border border-amber-400/35 text-xs font-semibold shadow-lg flex items-center gap-2"><span class="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0"></span><span>${state.toast}</span></div>`
      : '');
  bindEvents();
}

function bindEvents() {
  document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const userId = String(fd.get('userId') || '').trim();
    const password = String(fd.get('password') || '');
    const res = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ userId, password, dateKey: state.selectedDate }),
    });
    if (res.ok && res.data.token) {
      authToken = res.data.token;
      localStorage.setItem('markit_auth_token', authToken!);
      state.loginError = null;
      applyWorkspace(res.data);
      connectWs();
      render();
    } else {
      state.loginError = res.data?.error || 'Invalid ID or password';
      render();
    }
  });

  document.getElementById('setup-admin-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const res = await api('/api/auth/setup-admin', {
      method: 'POST',
      body: JSON.stringify({
        adminId: String(fd.get('adminId') || 'admin'),
        name: String(fd.get('name') || 'Campus Admin & Principal'),
        password: String(fd.get('password') || ''),
      }),
    });
    if (res.ok && res.data.token) {
      authToken = res.data.token;
      localStorage.setItem('markit_auth_token', authToken!);
      state.adminSetupRequired = false;
      state.loginError = null;
      applyWorkspace(res.data);
      connectWs();
      render();
    } else {
      state.loginError = res.data?.error || 'Setup failed';
      render();
    }
  });

  document.getElementById('provision-user-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const role = String(fd.get('role') || 'student');
    const res = await api('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify({
        id: String(fd.get('id') || '').trim(),
        role,
        name: String(fd.get('name') || '').trim(),
        className: state.gradeFilter,
        password: String(fd.get('password') || '').trim() || undefined,
      }),
    });
    if (res.ok) {
      state.issuedCred = {
        id: res.data.user.id,
        name: res.data.user.name,
        className: res.data.user.className,
        password: res.data.issuedPassword,
      };
      await reloadWorkspace();
      showToast(`Issued ID ${res.data.user.id}`);
    } else {
      showToast(res.data?.error || 'Could not create ID');
    }
  });

  document.getElementById('roster-assign-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const teacherId = form.dataset.teacherId || '';
    const sectionCodes = Array.from(form.querySelectorAll<HTMLInputElement>('input[name="code"]:checked')).map(
      (i) => i.value
    );
    await api('/api/admin/allocations', {
      method: 'POST',
      body: JSON.stringify({ teacherId, sectionCodes, publish: true }),
    });
    state.editingTeacherId = null;
    await reloadWorkspace();
    showToast(`Published roster update for ${teacherId}`);
  });

  document.getElementById('student-leave-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const fromDate = String(fd.get('fromDate') || state.selectedDate);
    const toDate = String(fd.get('toDate') || state.selectedDate);
    const res = await api('/api/student/leaves', {
      method: 'POST',
      body: JSON.stringify({
        type: String(fd.get('type') || 'Sick'),
        fromDate,
        toDate,
        days: 1,
        reason: String(fd.get('reason') || ''),
      }),
    });
    if (res.ok) {
      await reloadWorkspace();
      showToast('Leave request sent to Teacher & Admin');
    }
  });

  document.getElementById('change-password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const res = await api('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ newPassword: String(fd.get('newPassword') || '') }),
    });
    showToast(res.ok ? 'Password updated' : res.data?.error || 'Update failed');
  });

  document.querySelectorAll<HTMLElement>('[data-nav-tab]').forEach((el) => {
    el.onclick = () => {
      const tab = el.dataset.navTab!;
      if (state.currentUser.role === 'admin') state.adminTab = tab as AdminTab;
      else if (state.currentUser.role === 'teacher') state.teacherTab = tab as TeacherTab;
      else state.studentTab = tab as StudentTab;
      state.activeClassId = null;
      state.mobileDrawerOpen = false;
      render();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-action]').forEach((el) => {
    const act = el.dataset.action;
    if (act === 'toggle-theme') {
      el.onclick = () => {
        state.theme = state.theme === 'light' ? 'dark' : 'light';
        localStorage.setItem('markit_theme_mode', state.theme);
        render();
      };
    } else if (act === 'logout') {
      el.onclick = () => {
        ws?.close();
        ws = null;
        authToken = null;
        localStorage.removeItem('markit_auth_token');
        state.isAuthenticated = false;
        state.mobileDrawerOpen = false;
        render();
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
    } else if (act === 'enable-push') {
      el.onclick = async () => {
        const perm = await requestPushPermission();
        showToast(perm === 'granted' ? 'Push alerts enabled!' : `Notification status: ${perm}`);
      };
    } else if (act === 'read-alerts') {
      el.onclick = async () => {
        await api('/api/notifications/read', { method: 'POST' });
        state.notifications = state.notifications.map((n) => ({ ...n, read: true }));
        if (state.currentUser.role === 'teacher') state.teacherTab = 'alerts';
        if (state.currentUser.role === 'admin') state.adminTab = 'reports';
        render();
      };
    } else if (act === 'change-date') {
      el.onchange = async () => {
        state.selectedDate = (el as HTMLInputElement).value;
        ws?.send(JSON.stringify({ type: 'set-date', dateKey: state.selectedDate }));
        await reloadWorkspace();
        attachFirestoreListener();
      };
    } else if (act === 'broadcast-reminder') {
      el.onclick = async () => {
        await api('/api/admin/broadcast', {
          method: 'POST',
          body: JSON.stringify({ dateKey: state.selectedDate }),
        });
        showToast('Broadcast push reminder sent to pending teachers');
      };
    } else if (act === 'export-attendance-csv') {
      el.onclick = () => {
        const rows = ['Date,Section,Grade,Subject,Teacher,Status,Student ID,Student Name,Attendance'];
        state.classes.forEach((c) => {
          c.students.forEach((s) => {
            rows.push(
              `${state.selectedDate},${c.code},${c.gradeLabel},"${c.subject}","${c.teacherName}",${c.status},${s.id},"${s.name}",${s.status}`
            );
          });
        });
        downloadExcelCsv(`MarkIt_Attendance_${state.selectedDate}.csv`, rows);
        showToast('Attendance Excel sheet downloaded');
      };
    } else if (act === 'link-google') {
      el.onclick = async () => {
        try {
          const cred = await signInWithPopup(auth, googleProvider);
          await ensureAdminMemberDoc();
          state.firebaseEmail = cred.user.email || cred.user.displayName || 'Connected';
          attachFirestoreListener();
          render();
          showToast('Cloud Firestore connected');
        } catch {
          showToast('Google Sign-In cancelled');
        }
      };
    } else if (act === 'sync-firestore') {
      el.onclick = async () => {
        for (const c of state.classes.filter((x) => x.status === 'marked')) {
          await syncClassAttendanceToFirestore(state.selectedDate, c);
        }
        showToast('Synced marked classes to Cloud Firestore');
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
    }
  });

  document.querySelectorAll<HTMLElement>('[data-date-chip]').forEach((el) => {
    el.onclick = async () => {
      state.selectedDate = el.dataset.dateChip!;
      ws?.send(JSON.stringify({ type: 'set-date', dateKey: state.selectedDate }));
      await reloadWorkspace();
      attachFirestoreListener();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-nudge-class]').forEach((el) => {
    el.onclick = async () => {
      await api(`/api/admin/nudge/${el.dataset.nudgeClass}`, {
        method: 'POST',
        body: JSON.stringify({ dateKey: state.selectedDate }),
      });
      showToast('Push reminder sent to teacher');
    };
  });

  document.querySelectorAll<HTMLElement>('[data-notify-guardian]').forEach((el) => {
    el.onclick = async () => {
      await api(`/api/admin/watchlist/${el.dataset.notifyGuardian}/notify`, { method: 'POST' });
      await reloadWorkspace();
      showToast('Guardian notified');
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
      showToast(res.ok ? `Promoted ${res.data.promotedCount} students` : res.data?.error || 'Promotion failed');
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
      }
    };
  });

  document.querySelectorAll<HTMLElement>('[data-edit-roster]').forEach((el) => {
    el.onclick = () => {
      state.editingTeacherId = el.dataset.editRoster || null;
      render();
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
      await api(`/api/leaves/${el.dataset.approveLeave}/status`, {
        method: 'POST',
        body: JSON.stringify({ status: 'Approved' }),
      });
      await reloadWorkspace();
      showToast('Leave approved');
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
      await api('/api/teacher/attendance/batch', {
        method: 'POST',
        body: JSON.stringify({
          classId: el.dataset.batchClass,
          status: el.dataset.batchStatus,
          dateKey: state.selectedDate,
        }),
      });
      await reloadWorkspace();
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
      await api('/api/teacher/attendance/student', {
        method: 'POST',
        body: JSON.stringify({
          classId: state.activeClassId,
          studentId,
          status,
          dateKey: state.selectedDate,
        }),
      });
      await reloadWorkspace();
    };
  });

  document.querySelectorAll<HTMLElement>('[data-mark-leave-reason]').forEach((el) => {
    el.onclick = async () => {
      const leaveReason = el.dataset.markLeaveReason!;
      const studentId = el.dataset.studentId!;
      state.leaveModalStudentId = null;
      await api('/api/teacher/attendance/student', {
        method: 'POST',
        body: JSON.stringify({
          classId: state.activeClassId,
          studentId,
          status: 'L',
          leaveReason,
          dateKey: state.selectedDate,
        }),
      });
      await reloadWorkspace();
    };
  });

  document.querySelector('[data-close-leave-sheet]')?.addEventListener('click', () => {
    state.leaveModalStudentId = null;
    render();
  });

  document.querySelectorAll<HTMLElement>('[data-submit-class]').forEach((el) => {
    el.onclick = async () => {
      const classId = el.dataset.submitClass!;
      const res = await api('/api/teacher/attendance/submit', {
        method: 'POST',
        body: JSON.stringify({ classId, dateKey: state.selectedDate }),
      });
      if (res.ok) {
        const cls = state.classes.find((c) => c.id === classId);
        if (cls && state.firebaseEmail) {
          await syncClassAttendanceToFirestore(state.selectedDate, { ...cls, status: 'marked' });
        }
        state.activeClassId = null;
        state.teacherReviewStage = false;
        await reloadWorkspace();
        showToast('Attendance submitted & Admin notified!');
      }
    };
  });
}

async function bootstrap() {
  void registerNotificationServiceWorker();
  onAuthStateChanged(auth, (fbUser) => {
    state.firebaseEmail = fbUser?.email || fbUser?.displayName || null;
    attachFirestoreListener();
  });

  const statusRes = await api('/api/auth/status');
  if (statusRes.ok) {
    state.adminSetupRequired = Boolean(statusRes.data?.adminSetupRequired);
  }
  if (authToken) {
    await reloadWorkspace();
    if (state.isAuthenticated) connectWs();
  }
  render();
}

void bootstrap();
