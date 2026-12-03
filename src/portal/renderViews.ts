import {
  ASSETS,
  AuditLogEvent,
  ClassInchargeAssignment,
  ClassSection,
  DailyTrendPoint,
  DEFAULT_ANNUAL_LEAVE_LIMIT,
  DEFAULT_RELATIVE_PASSWORD,
  deriveSchoolPrefix,
  formatSchoolUserId,
  GRADE_CATALOG,
  LEAVE_ISSUE_REASONS,
  LOCKED_MODULES,
  LockedModuleItem,
  MonthlyCatalogPoint,
  PasswordResetRequest,
  ProvisionedUser,
  SchoolPlanType,
  SchoolTenant,
  StudentLeaveRequest,
  StudentRecentDay,
  StudentSubjectStat,
  StudentYearSummary,
  SubjectClass,
  SuperAdminOverviewPayload,
  TeacherAllocation,
  ThemeMode,
  UserLeaveQuota,
  UserNotification,
  UserProfile,
  UserRole,
  WatchlistStudent,
  YearAnalyticsPayload,
} from '../types/markit';

export type AdminTab =
  | 'overview'
  | 'registry'
  | 'analytics'
  | 'incharges'
  | 'subjects'
  | 'directory'
  | 'reports'
  | 'modules'
  | 'profile';
export type TeacherTab = 'today' | 'leaves' | 'subjects' | 'alerts' | 'modules' | 'profile';
export type StudentTab = 'today' | 'classes' | 'leave' | 'modules' | 'profile';
export type SuperAdminTab = 'schools' | 'create';

export interface OfflineQueuedAction {
  id: string;
  label: string;
  endpoint: string;
  method: string;
  body: Record<string, unknown>;
  createdAt: string;
}

export interface PortalState {
  showSplash: boolean;
  theme: ThemeMode;
  routePath: string;
  isAuthenticated: boolean;
  adminSetupRequired: boolean;
  forceLoginMode: boolean;
  isOnline: boolean;
  isSyncingOffline: boolean;
  offlineQueue: OfflineQueuedAction[];
  deviceId: string;
  busyAction: string | null;
  currentUser: UserProfile;
  selectedDate: string;
  selectedYear: number;
  annualLeaveLimit: number;
  availableDates: string[];
  dailyTrend: DailyTrendPoint[];
  classes: ClassSection[];
  classIncharges: ClassInchargeAssignment[];
  subjectClasses: SubjectClass[];
  yearAnalytics: YearAnalyticsPayload | null;
  studentYearSummary: StudentYearSummary | null;
  studentLeaveQuota: UserLeaveQuota | null;
  leaveRequests: StudentLeaveRequest[];
  passwordResetRequests: PasswordResetRequest[];
  teacherAllocations: TeacherAllocation[];
  auditEvents: AuditLogEvent[];
  watchlist: WatchlistStudent[];
  directory: ProvisionedUser[];
  notifications: UserNotification[];
  studentRecentDays: StudentRecentDay[];
  studentSubjects: StudentSubjectStat[];
  adminTab: AdminTab;
  teacherTab: TeacherTab;
  studentTab: StudentTab;
  superAdminTab: SuperAdminTab;
  superAdminOverview: SuperAdminOverviewPayload | null;
  editingSchool: SchoolTenant | null;
  createSchoolPlanType: SchoolPlanType;
  createSchoolCustomDays: number;
  factoryResetModalOpen: boolean;
  onboardingSlide: number;
  analyticsViewMode: 'class' | 'student';
  analyticsClassFilter: string;
  analyticsStudentId: string;
  analyticsStudentSearch: string;
  activeClassId: string | null;
  teacherReviewStage: boolean;
  auditFilter: 'all' | 'edit' | 'leave' | 'roster';
  gradeFilter: string;
  subjectGradeFilter: string;
  dirSearch: string;
  classStatusFilter: 'all' | 'marked' | 'pending';
  registryClassSearch: string;
  inspectingClassId: string | null;
  inspectStudentSearch: string;
  inspectStatusFilter: 'all' | 'P' | 'A' | 'L';
  leaveModalStudentId: string | null;
  lockedModuleModal: LockedModuleItem | null;
  mobileDrawerOpen: boolean;
  notifPanelOpen: boolean;
  forgotModalOpen: boolean;
  forgotStatusText: string | null;
  apiBaseUrl: string;
  backendUnreachable: boolean;
  toast: string | null;
  loginUserId: string;
  loginPassword: string;
  showLoginPassword: boolean;
  matchingSchoolsForLogin: Array<{ id: string; code: string; name: string }>;
  selectedLoginSchoolId: string;
  setupAdminId: string;
  setupAdminName: string;
  setupAdminPassword: string;
  loginError: string | null;
  schoolLockNotice: {
    schoolName: string;
    message: string;
    isAdmin: boolean;
    isExpired: boolean;
  } | null;
  passwordModalUser: {
    id: string;
    name: string;
    className: string;
    currentPassword?: string;
  } | null;
  bulkPasswordScope: 'all' | 'students' | 'teachers' | 'class';
  lockingSchool: SchoolTenant | null;
  issuedCred: { id: string; name: string; className: string; password: string } | null;
}

export function esc(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

type IconName =
  | 'overview'
  | 'classes'
  | 'directory'
  | 'roster'
  | 'audit'
  | 'schedule'
  | 'alerts'
  | 'profile'
  | 'home'
  | 'subjects'
  | 'leave'
  | 'menu'
  | 'close'
  | 'bell'
  | 'bell-ring'
  | 'sun'
  | 'moon'
  | 'logout'
  | 'calendar'
  | 'download'
  | 'send'
  | 'shield'
  | 'check-circle'
  | 'alert'
  | 'users'
  | 'search'
  | 'key'
  | 'chart'
  | 'refresh'
  | 'arrow-left'
  | 'chevron-right'
  | 'user-plus'
  | 'graduation'
  | 'lock'
  | 'wifi-off'
  | 'copy'
  | 'trash'
  | 'upload'
  | 'grid'
  | 'eye'
  | 'eye-off';

function icon(name: IconName, cls = 'w-4 h-4'): string {
  const paths: Record<IconName, string> = {
    overview:
      '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    classes:
      '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9 14 2 2 4-4"/>',
    directory:
      '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M15 8h2"/><path d="M15 12h2"/><path d="M7 16h10"/>',
    roster:
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    audit:
      '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    schedule:
      '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
    alerts:
      '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    profile:
      '<circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/>',
    home:
      '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    subjects:
      '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    leave:
      '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M12 14v4"/><path d="M10 16h4"/>',
    menu:
      '<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/>',
    close:
      '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    bell:
      '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    'bell-ring':
      '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><path d="M4 2C2.8 3.7 2 5.7 2 8"/><path d="M22 8c0-2.3-.8-4.3-2-6"/>',
    sun:
      '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    moon:
      '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    logout:
      '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    calendar:
      '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    download:
      '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    send:
      '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    shield:
      '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    'check-circle':
      '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    alert:
      '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    users:
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    search:
      '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    key:
      '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    chart:
      '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    refresh:
      '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    'arrow-left':
      '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    'chevron-right':
      '<polyline points="9 18 15 12 9 6"/>',
    'user-plus':
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>',
    graduation:
      '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
    lock:
      '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    'wifi-off':
      '<line x1="2" y1="2" x2="22" y2="22"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M2 8.82a15 15 0 0 1 4.17-2.65"/><path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76"/><path d="M16.85 11.25a10 10 0 0 1 2.22 1.68"/><path d="M5 13a10 10 0 0 1 5.24-2.76"/><line x1="12" y1="20" x2="12.01" y2="20"/>',
    copy:
      '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    trash:
      '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    upload:
      '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    grid:
      '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
    eye:
      '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    'eye-off':
      '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/>',
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="${cls}" aria-hidden="true">${paths[name]}</svg>`;
}

function busyBtnContent(state: PortalState, actionKey: string, label: string): string {
  if (state.busyAction === actionKey) {
    return `<span class="spinner-ring"></span><span>Please wait...</span>`;
  }
  return label;
}

function renderWheelGraph(
  present: number,
  absent: number,
  leave: number,
  heading: string,
  subtitle: string
): string {
  const total = present + absent + leave;
  const pct = total > 0 ? Math.round((present / total) * 100) : 100;
  const r = 52;
  const c = 2 * Math.PI * r;
  const pLen = total > 0 ? (present / total) * c : c;
  const aLen = total > 0 ? (absent / total) * c : 0;
  const lLen = total > 0 ? (leave / total) * c : 0;

  return `
    <div class="card-surface p-5 space-y-4">
      <div>
        <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">${esc(heading)}</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">${esc(subtitle)}</p>
      </div>
      <div class="flex flex-col sm:flex-row items-center gap-6">
        <div class="relative w-36 h-36 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 132 132" class="w-full h-full -rotate-90" aria-label="Attendance Wheel Graph">
            <circle cx="66" cy="66" r="${r}" fill="none" stroke="currentColor" class="text-slate-100 dark:text-slate-800" stroke-width="14" />
            ${
              total > 0
                ? `
              <circle cx="66" cy="66" r="${r}" fill="none" stroke="#059669" stroke-width="14"
                stroke-dasharray="${pLen.toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="0" />
              ${
                aLen > 0
                  ? `<circle cx="66" cy="66" r="${r}" fill="none" stroke="#dc2626" stroke-width="14"
                      stroke-dasharray="${aLen.toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="${(-pLen).toFixed(2)}" />`
                  : ''
              }
              ${
                lLen > 0
                  ? `<circle cx="66" cy="66" r="${r}" fill="none" stroke="#d97706" stroke-width="14"
                      stroke-dasharray="${lLen.toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="${(-(pLen + aLen)).toFixed(2)}" />`
                  : ''
              }
            `
                : `<circle cx="66" cy="66" r="${r}" fill="none" stroke="#059669" stroke-width="14" stroke-dasharray="${c.toFixed(2)} ${c.toFixed(2)}" />`
            }
          </svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span class="font-display text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">${pct}%</span>
            <span class="text-[11px] font-medium text-slate-500 dark:text-slate-400">Present</span>
          </div>
        </div>
        <div class="flex-1 w-full space-y-2.5 text-xs">
          <div class="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 flex items-center justify-between">
            <span class="inline-flex items-center gap-2 font-semibold text-emerald-900 dark:text-emerald-200">
              <span class="w-2.5 h-2.5 rounded-full bg-emerald-600"></span> Present Days
            </span>
            <span class="font-mono font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">${present}</span>
          </div>
          <div class="p-2.5 rounded-xl bg-red-50/70 dark:bg-red-950/30 border border-red-200/70 dark:border-red-800/50 flex items-center justify-between">
            <span class="inline-flex items-center gap-2 font-semibold text-red-900 dark:text-red-200">
              <span class="w-2.5 h-2.5 rounded-full bg-red-600"></span> Absent / Off Days
            </span>
            <span class="font-mono font-bold text-red-800 dark:text-red-300 tabular-nums">${absent}</span>
          </div>
          <div class="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 flex items-center justify-between">
            <span class="inline-flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-200">
              <span class="w-2.5 h-2.5 rounded-full bg-amber-600"></span> Leave Days
            </span>
            <span class="font-mono font-bold text-amber-800 dark:text-amber-300 tabular-nums">${leave}</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderMonthlyCatalogGraph(points: MonthlyCatalogPoint[], heading: string, subtitle: string): string {
  const activeMonths = points.filter((m) => m.present + m.absent + m.leave > 0);
  const displayList = activeMonths.length > 0 ? points : points.slice(0, 6);
  return `
    <div class="card-surface p-5 space-y-4">
      <div class="flex items-center justify-between gap-2">
        <div>
          <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">${esc(heading)}</h3>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">${esc(subtitle)}</p>
        </div>
        <span class="text-[11px] font-medium text-slate-500 dark:text-slate-400">Day-Wise %</span>
      </div>
      <div class="grid grid-cols-6 sm:grid-cols-12 gap-2 items-end h-44 pt-4 border-b border-slate-200 dark:border-slate-800 pb-2">
        ${displayList
          .map((m) => {
            const total = m.present + m.absent + m.leave;
            const heightPct = total > 0 ? Math.max(12, Math.round(m.rate)) : 6;
            const barColor =
              total === 0
                ? 'bg-slate-200 dark:bg-slate-800'
                : m.rate >= 85
                ? 'bg-emerald-600 dark:bg-emerald-500'
                : m.rate >= 65
                ? 'bg-amber-500'
                : 'bg-red-500';
            return `
              <div class="flex flex-col items-center justify-end h-full gap-1.5" title="${esc(m.label)}: ${m.present} Present, ${m.absent} Absent, ${m.leave} Leave">
                <span class="text-[10px] font-mono font-semibold text-slate-600 dark:text-slate-300 tabular-nums">${total > 0 ? `${Math.round(m.rate)}%` : '—'}</span>
                <div class="w-full max-w-[26px] flex-1 flex items-end justify-center bg-slate-100/70 dark:bg-slate-900 rounded-md overflow-hidden">
                  <div class="w-full ${barColor} rounded-t-md transition-all" style="height:${heightPct}%"></div>
                </div>
                <span class="text-[10px] font-semibold text-slate-500 dark:text-slate-400">${esc(m.label)}</span>
              </div>
            `;
          })
          .join('')}
      </div>
      <div class="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
        <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm bg-emerald-600"></span> 85%+ Good</span>
        <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm bg-amber-500"></span> 65–84% Moderate</span>
        <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm bg-red-500"></span> Below 65% Low</span>
      </div>
    </div>
  `;
}

export function renderSplashScreen(state: PortalState): string {
  const slide = Math.max(0, Math.min(3, state.onboardingSlide || 0));

  const slides = [
    {
      badge: 'Welcome to MarkIt',
      title: 'Smart School Attendance',
      subtitle: 'Complete daily roll call, leave tracking & campus administration platform.',
      items: [
        {
          icon: 'classes',
          title: 'Live Day-Wise Roll Call',
          desc: 'Class teachers mark Present, Absent or Leave in seconds with real-time sync.',
        },
        {
          icon: 'roster',
          title: 'Class Incharges & Roster',
          desc: 'Dedicated daily attendance rosters assigned to each grade section.',
        },
        {
          icon: 'chart',
          title: 'Yearly Analytics & Attendance Wheel',
          desc: 'Visual monthly catalogs, day counts, and individual student progress.',
        },
      ],
    },
    {
      badge: 'Attendance & Leaves',
      title: 'Automated Leave Approval',
      subtitle: 'Students apply with one tap, and approved leaves auto-mark Present.',
      items: [
        {
          icon: 'leave',
          title: 'Annual Student Quota Limits',
          desc: 'Track yearly leave usage with policy limits (Sick, Family, Urgent).',
        },
        {
          icon: 'check-circle',
          title: 'Auto-Present on Approval',
          desc: 'Accepted leave automatically updates roll call and marks student Present.',
        },
        {
          icon: 'alert',
          title: 'Instant Absence Alerts',
          desc: 'Parents & students receive instant notifications if marked absent.',
        },
      ],
    },
    {
      badge: 'Multi-School Isolation',
      title: 'Dedicated Campus Portals',
      subtitle: 'Each school operates privately with its own Admin, Faculty & Students.',
      items: [
        {
          icon: 'shield',
          title: 'Zero Data Cross-Talk',
          desc: 'Complete database isolation between different registered schools.',
        },
        {
          icon: 'lock',
          title: 'Time Plans & Whole-School Lock',
          desc: 'Monthly, Yearly, and Lifetime access plans with 1-click lock protection.',
        },
        {
          icon: 'users',
          title: 'User Capacity Control',
          desc: 'Enforce custom student and teacher capacity limits per school portal.',
        },
      ],
    },
    {
      badge: 'Roadmap & Future',
      title: 'Milestone Modules Coming Soon',
      subtitle: 'Exciting new features unlocking in upcoming releases for all schools.',
      items: [
        {
          icon: 'subjects',
          title: 'Courses & Syllabus Tracker',
          desc: 'Term study outlines, chapters, worksheets, and teacher notes uploads.',
        },
        {
          icon: 'audit',
          title: 'Fee Vouchers & Challans',
          desc: 'Monthly fee receipts, challan generation, and automated dues reminders.',
        },
        {
          icon: 'chart',
          title: 'Exams, Reports & Timetables',
          desc: 'Report card generation, term exam grading, and campus bell timetable.',
        },
      ],
    },
  ];

  const current = slides[slide];

  return `
    <div class="min-h-screen bg-gradient-to-br from-[#061333] via-[#091d4a] to-[#0d2a6b] text-white flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      <div class="absolute inset-0 opacity-20 pointer-events-none" style="background: radial-gradient(circle at 50% 30%, rgba(251,191,36,0.35), transparent 60%);"></div>

      <div class="relative z-10 flex flex-col items-center text-center max-w-md w-full space-y-5 animate-enter">
        <div class="w-full flex items-center justify-between text-xs px-1">
          <span class="text-amber-300 font-semibold uppercase tracking-wider text-[11px]">${esc(current.badge)}</span>
          <button type="button" data-action="skip-splash" class="text-slate-300 hover:text-white font-medium cursor-pointer">Skip to Login &rarr;</button>
        </div>

        <div class="relative">
          <div class="w-20 h-20 rounded-2xl bg-[#091d4a] p-1 shadow-2xl border-2 border-amber-400/80 overflow-hidden mx-auto">
            <img src="${ASSETS.logo}" alt="MarkIt Logo" class="w-full h-full object-cover rounded-xl" />
          </div>
        </div>

        <div class="space-y-1">
          <h1 class="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">${esc(current.title)}</h1>
          <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">${esc(current.subtitle)}</p>
        </div>

        <div class="w-full grid grid-cols-1 gap-2.5 text-left">
          ${current.items
            .map(
              (item) => `
            <div class="p-3.5 rounded-2xl bg-white/8 border border-white/12 flex items-start gap-3">
              <span class="w-8 h-8 rounded-xl bg-amber-400/15 text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
                ${icon(item.icon as any, 'w-4 h-4')}
              </span>
              <div class="min-w-0">
                <p class="text-xs font-bold text-white">${esc(item.title)}</p>
                <p class="text-[11px] text-slate-300 leading-normal mt-0.5">${esc(item.desc)}</p>
              </div>
            </div>
          `
            )
            .join('')}
        </div>

        <!-- Step Dots Indicator -->
        <div class="flex items-center justify-center gap-2 pt-1">
          ${[0, 1, 2, 3]
            .map(
              (i) => `
            <button
              type="button"
              data-onboarding-dot="${i}"
              aria-label="Go to slide ${i + 1}"
              class="h-2 rounded-full transition-all cursor-pointer ${
                i === slide ? 'w-6 bg-amber-400' : 'w-2 bg-white/30 hover:bg-white/50'
              }"
            ></button>
          `
            )
            .join('')}
        </div>

        <!-- Carousel Actions -->
        <div class="w-full flex items-center gap-2.5 pt-1">
          ${
            slide > 0
              ? `<button type="button" data-action="prev-onboarding" class="h-11 px-4 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
                  ${icon('arrow-left', 'w-4 h-4')}
                  <span>Back</span>
                </button>`
              : ''
          }
          <button
            type="button"
            data-action="${slide < 3 ? 'next-onboarding' : 'skip-splash'}"
            class="flex-1 h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#071947] font-display font-bold text-sm inline-flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
          >
            <span>${slide < 3 ? 'Continue' : 'Get Started'}</span>
            ${icon('chevron-right', 'w-4 h-4')}
          </button>
        </div>
      </div>
    </div>
  `;
}

function renderOfflineBanner(state: PortalState): string {
  if (state.isOnline && state.offlineQueue.length === 0) return '';
  if (!state.isOnline) {
    return `
      <div class="mx-4 sm:mx-6 mt-4 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200 flex flex-wrap items-center justify-between gap-3 animate-enter">
        <div class="flex items-center gap-2.5 text-xs font-semibold">
          <span class="w-8 h-8 rounded-lg bg-amber-200/70 dark:bg-amber-900 text-amber-800 dark:text-amber-200 flex items-center justify-center shrink-0">
            ${icon('wifi-off', 'w-4 h-4')}
          </span>
          <div>
            <p>No Internet Connection — Working Offline</p>
            <p class="font-normal text-[11px] opacity-85">Saved changes (${state.offlineQueue.length} waiting) will upload automatically when internet comes back.</p>
          </div>
        </div>
      </div>
    `;
  }
  return `
    <div class="mx-4 sm:mx-6 mt-4 p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-950 dark:text-blue-100 flex flex-wrap items-center justify-between gap-3 animate-enter">
      <div class="flex items-center gap-2.5 text-xs font-semibold">
        <span class="spinner-ring text-blue-600 dark:text-blue-300"></span>
        <span>Internet is back! ${state.offlineQueue.length} offline change(s) ready to save.</span>
      </div>
      <button type="button" data-action="sync-offline-now" class="h-8 px-3 rounded-lg bg-[#0a2463] text-white text-xs font-semibold cursor-pointer">
        ${state.isSyncingOffline ? 'Saving...' : 'Sync Now'}
      </button>
    </div>
  `;
}

export function renderLoginScreen(state: PortalState): string {
  const isAdminRoute = state.routePath.startsWith('/admin') || state.routePath.startsWith('/principal');
  const showSetupForm = state.adminSetupRequired && !state.forceLoginMode;
  const title = showSetupForm
    ? 'First-Time Admin Setup'
    : isAdminRoute
    ? 'Admin & Principal Login'
    : 'Sign in to MarkIt';

  return `
    <div class="min-h-screen bg-white dark:bg-[#070d1b] flex flex-col">
      <header class="topbar-suited px-4 sm:px-8 h-16 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-[#091d4a] p-0.5 border border-amber-400/50 overflow-hidden shadow-sm">
            <img src="${ASSETS.logo}" alt="MarkIt Logo" class="w-full h-full object-cover rounded-lg" />
          </div>
          <div class="leading-tight">
            <span class="font-display font-bold text-base text-slate-900 dark:text-white block">MarkIt</span>
            <span class="text-[11px] text-slate-500 dark:text-slate-400">School Attendance Portal</span>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            data-action="toggle-theme"
            aria-label="Toggle theme"
            class="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-amber-300 text-xs font-semibold inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            ${icon(state.theme === 'light' ? 'moon' : 'sun', 'w-4 h-4')}
            <span>${state.theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
          </button>
        </div>
      </header>

      ${renderOfflineBanner(state)}
      ${
        state.backendUnreachable
          ? `<div class="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800 px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
              <span><strong>Connection issue:</strong> Unable to reach the school server right now. Check your internet connection and try again.</span>
            </div>`
          : ''
      }

      <main class="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div class="w-full max-w-[430px] card-surface overflow-hidden">
          <div class="h-1.5 bg-gradient-to-r from-[#0a2463] via-[#13368a] to-amber-400"></div>
          <div class="p-6 sm:p-8 space-y-6">
            <div class="space-y-1.5">
              <div class="inline-flex items-center gap-2 text-xs font-semibold text-[#0a2463] dark:text-amber-400">
                ${icon('lock', 'w-3.5 h-3.5')}
                <span>${showSetupForm ? 'Initial Setup' : 'Portal Sign In'}</span>
              </div>
              <h1 class="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">${title}</h1>
              <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                ${
                  showSetupForm
                    ? 'Create your Admin & Principal account once to get started.'
                    : 'Enter your User ID and password to access your portal.'
                }
              </p>
            </div>

            ${
              state.schoolLockNotice
                ? `<div data-school-lock-notice class="p-4 rounded-xl ${
                    state.schoolLockNotice.isAdmin
                      ? 'bg-amber-50 dark:bg-amber-950/50 border-2 border-amber-400 dark:border-amber-600 text-amber-950 dark:text-amber-100'
                      : 'bg-red-50 dark:bg-red-950/50 border-2 border-red-300 dark:border-red-700 text-red-900 dark:text-red-100'
                  } space-y-1.5 animate-enter">
                    <div class="flex items-center gap-2 font-display text-sm font-bold">
                      ${icon('lock', 'w-4 h-4 shrink-0')}
                      <span>${esc(
                        state.schoolLockNotice.isAdmin
                          ? state.schoolLockNotice.isExpired
                            ? 'Notice: Paid Plan / Trial Completed'
                            : 'Super Admin Notice — School Locked'
                          : 'Whole School Portal Locked'
                      )}</span>
                    </div>
                    <p class="text-[11px] font-semibold opacity-80">${esc(state.schoolLockNotice.schoolName)}</p>
                    <p class="text-xs leading-relaxed font-medium">${esc(state.schoolLockNotice.message)}</p>
                  </div>`
                : state.loginError && state.busyAction !== 'login' && state.busyAction !== 'setup-admin'
                ? `<div data-login-error class="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-200 font-medium flex items-center gap-2.5 animate-enter">
                    ${icon('alert', 'w-4 h-4 shrink-0')}
                    <span>${esc(state.loginError)}</span>
                  </div>`
                : ''
            }

            ${
              showSetupForm
                ? `
              <form id="setup-admin-form" class="space-y-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">Admin ID</label>
                  <input name="adminId" data-action="setup-admin-id" value="${esc(state.setupAdminId)}" required autocomplete="username" class="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a2463]/30 focus:border-[#0a2463]" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">Full Name</label>
                  <input name="name" data-action="setup-admin-name" value="${esc(state.setupAdminName)}" required class="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a2463]/30 focus:border-[#0a2463]" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">Password (min 6 characters)</label>
                  <div class="relative">
                    <input name="password" data-action="setup-admin-password" type="${state.showLoginPassword ? 'text' : 'password'}" value="${esc(state.setupAdminPassword)}" required minlength="6" autocomplete="new-password" placeholder="Create a password" class="w-full h-11 pl-3.5 pr-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a2463]/30 focus:border-[#0a2463]" />
                    <button type="button" data-action="toggle-login-password" aria-label="${state.showLoginPassword ? 'Hide password' : 'Show password'}" class="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer">
                      ${icon(state.showLoginPassword ? 'eye-off' : 'eye', 'w-4 h-4')}
                    </button>
                  </div>
                </div>
                <button type="submit" ${state.busyAction === 'setup-admin' ? 'disabled' : ''} class="w-full h-11 rounded-xl bg-[#0a2463] hover:bg-[#13368a] disabled:opacity-75 disabled:cursor-wait text-white font-display font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer">
                  ${busyBtnContent(state, 'setup-admin', 'Create Admin &amp; Start')}
                </button>
                <div class="pt-1 text-center">
                  <button type="button" data-action="switch-to-login" class="text-xs font-semibold text-[#0a2463] dark:text-amber-400 hover:underline cursor-pointer">
                    Teacher or Student? Sign In instead
                  </button>
                </div>
              </form>
            `
                : `
              <form id="login-form" class="space-y-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">User ID</label>
                  <input name="userId" data-action="login-user-id" value="${esc(state.loginUserId)}" required autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Enter your User ID" class="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a2463]/30 focus:border-[#0a2463]" />
                </div>
                <div>
                  <div class="flex items-center justify-between mb-1.5">
                    <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200">Password</label>
                    <button type="button" data-action="open-forgot-modal" class="text-xs font-semibold text-[#0a2463] dark:text-amber-400 hover:underline cursor-pointer">Forgot Password?</button>
                  </div>
                  <div class="relative">
                    <input name="password" data-action="login-password" type="${state.showLoginPassword ? 'text' : 'password'}" value="${esc(state.loginPassword)}" required autocomplete="current-password" placeholder="Enter your password" class="w-full h-11 pl-3.5 pr-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a2463]/30 focus:border-[#0a2463]" />
                    <button type="button" data-action="toggle-login-password" aria-label="${state.showLoginPassword ? 'Hide password' : 'Show password'}" class="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer">
                      ${icon(state.showLoginPassword ? 'eye-off' : 'eye', 'w-4 h-4')}
                    </button>
                  </div>
                </div>
                ${
                  state.matchingSchoolsForLogin.length > 0
                    ? `<div>
                        <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">Select Your School</label>
                        <select name="schoolId" data-action="select-login-school" class="w-full h-11 px-3 rounded-xl border border-amber-400 dark:border-amber-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm">
                          ${state.matchingSchoolsForLogin
                            .map(
                              (s) =>
                                `<option value="${esc(s.id)}" ${s.id === state.selectedLoginSchoolId ? 'selected' : ''}>${esc(s.name)} (${esc(s.code)})</option>`
                            )
                            .join('')}
                        </select>
                      </div>`
                    : ''
                }
                <button type="submit" ${state.busyAction === 'login' ? 'disabled' : ''} class="w-full h-11 rounded-xl bg-[#0a2463] hover:bg-[#13368a] disabled:opacity-75 disabled:cursor-wait text-white font-display font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm">
                  ${busyBtnContent(state, 'login', `<span>Sign In</span>${icon('chevron-right', 'w-4 h-4 text-amber-400')}`)}
                </button>
                ${
                  state.adminSetupRequired
                    ? `<div class="pt-1 text-center">
                        <button type="button" data-action="switch-to-setup" class="text-xs font-semibold text-[#0a2463] dark:text-amber-400 hover:underline cursor-pointer">
                          First-time Admin? Create Admin Account
                        </button>
                      </div>`
                    : ''
                }
              </form>
            `
            }
          </div>
        </div>
      </main>

      ${
        state.forgotModalOpen
          ? `
        <div class="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div class="w-full max-w-md card-surface p-6 space-y-4 animate-enter">
            <div class="flex items-center justify-between">
              <h3 class="font-display text-lg font-bold text-slate-900 dark:text-white">Forgot Password?</h3>
              <button type="button" data-action="close-forgot-modal" class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 cursor-pointer">${icon('close', 'w-4 h-4')}</button>
            </div>
            <p class="text-xs text-slate-600 dark:text-slate-300">Ask your School Admin to approve a password reset for your ID.</p>
            <form id="login-forgot-form" class="space-y-3">
              <input name="userId" required placeholder="Enter your User ID" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs" />
              <input name="reason" placeholder="Short note for Admin (optional)" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs" />
              ${
                state.matchingSchoolsForLogin.length > 0
                  ? `<select name="schoolId" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs">
                      ${state.matchingSchoolsForLogin
                        .map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${esc(s.code)})</option>`)
                        .join('')}
                    </select>`
                  : ''
              }
              <div class="flex gap-2">
                <button type="submit" class="flex-1 h-10 rounded-xl bg-[#0a2463] text-white text-xs font-semibold cursor-pointer">
                  ${busyBtnContent(state, 'forgot-login', 'Ask Admin to Reset')}
                </button>
                <button type="button" data-action="check-forgot-status" class="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                  Check Status
                </button>
              </div>
            </form>
            ${
              state.forgotStatusText
                ? `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200">${esc(state.forgotStatusText)}</div>`
                : ''
            }
          </div>
        </div>
      `
          : ''
      }
    </div>
  `;
}

function getNavItems(role: UserRole): Array<{ id: string; label: string; shortLabel: string; iconName: IconName }> {
  if (role === 'superadmin') {
    return [
      { id: 'schools', label: 'All Schools', shortLabel: 'Schools', iconName: 'overview' },
      { id: 'create', label: 'Add School', shortLabel: 'Add', iconName: 'user-plus' },
    ];
  }
  if (role === 'admin') {
    return [
      { id: 'overview', label: 'Dashboard', shortLabel: 'Home', iconName: 'overview' },
      { id: 'registry', label: "Today's Attendance", shortLabel: 'Today', iconName: 'classes' },
      { id: 'analytics', label: 'Yearly Attendance', shortLabel: 'Yearly', iconName: 'chart' },
      { id: 'reports', label: 'Leaves & Settings', shortLabel: 'Leaves', iconName: 'audit' },
      { id: 'directory', label: 'Users & Passwords', shortLabel: 'Users', iconName: 'directory' },
      { id: 'incharges', label: 'Class Teachers', shortLabel: 'Teachers', iconName: 'roster' },
      { id: 'subjects', label: 'Class Subjects', shortLabel: 'Subjects', iconName: 'subjects' },
      { id: 'modules', label: 'More Features', shortLabel: 'More', iconName: 'grid' },
      { id: 'profile', label: 'My Profile', shortLabel: 'Profile', iconName: 'profile' },
    ];
  }
  if (role === 'teacher') {
    return [
      { id: 'today', label: 'Daily Attendance', shortLabel: 'Attendance', iconName: 'classes' },
      { id: 'leaves', label: 'Leave Requests', shortLabel: 'Leaves', iconName: 'leave' },
      { id: 'subjects', label: 'Subjects I Teach', shortLabel: 'Subjects', iconName: 'subjects' },
      { id: 'alerts', label: 'Notifications', shortLabel: 'Alerts', iconName: 'alerts' },
      { id: 'modules', label: 'More Features', shortLabel: 'More', iconName: 'grid' },
      { id: 'profile', label: 'My Profile', shortLabel: 'Profile', iconName: 'profile' },
    ];
  }
  return [
    { id: 'today', label: 'My Attendance', shortLabel: 'Home', iconName: 'home' },
    { id: 'classes', label: 'My Subjects', shortLabel: 'Subjects', iconName: 'subjects' },
    { id: 'leave', label: 'Apply Leave', shortLabel: 'Leave', iconName: 'leave' },
    { id: 'modules', label: 'More Features', shortLabel: 'More', iconName: 'grid' },
    { id: 'profile', label: 'My Profile', shortLabel: 'Profile', iconName: 'profile' },
  ];
}

function renderNotificationDrawer(state: PortalState): string {
  if (!state.notifPanelOpen) return '';
  const unread = state.notifications.filter((n) => !n.read);
  return `
    <div class="fixed inset-0 z-50 flex justify-end">
      <div data-action="close-notif-panel" class="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"></div>
      <div class="relative z-10 w-full max-w-md h-full bg-white dark:bg-[#0f172a] border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col animate-enter">
        <div class="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">Notifications (${unread.length} unread)</h3>
              <p class="text-[11px] text-slate-500 dark:text-slate-400">Signed in as: <span class="font-mono font-semibold">${esc(state.currentUser.id)}</span></p>
            </div>
            <div class="flex items-center gap-2">
              ${
                unread.length > 0
                  ? `<button type="button" data-action="mark-all-read" class="h-8 px-3 rounded-lg bg-[#0a2463] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer">Mark All Read</button>`
                  : ''
              }
              <button type="button" data-action="close-notif-panel" class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer">
                ${icon('close', 'w-4 h-4')}
              </button>
            </div>
          </div>
        </div>
        <div class="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          ${
            state.notifications.length === 0
              ? `<div class="p-10 text-center text-xs text-slate-500">No notifications yet.</div>`
              : state.notifications
                  .map(
                    (n) => `
                  <div class="p-4 ${n.read ? 'opacity-65' : 'bg-blue-50/40 dark:bg-blue-950/20'} flex items-start justify-between gap-3">
                    <div class="space-y-1 min-w-0">
                      <div class="flex items-center gap-2">
                        ${!n.read ? `<span class="w-2 h-2 rounded-full bg-amber-500 shrink-0"></span>` : ''}
                        <p class="text-xs font-bold text-slate-900 dark:text-white">${esc(n.title)}</p>
                      </div>
                      <p class="text-xs text-slate-600 dark:text-slate-300">${esc(n.message)}</p>
                      <p class="text-[11px] font-mono text-slate-400">${esc(n.createdAt)}</p>
                    </div>
                    ${
                      !n.read
                        ? `<button type="button" data-mark-notif-read="${esc(n.id)}" class="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-[#0a2463] dark:text-amber-300 shrink-0 cursor-pointer">Mark Read</button>`
                        : `<span class="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold shrink-0">Read</span>`
                    }
                  </div>
                `
                  )
                  .join('')
          }
        </div>
      </div>
    </div>
  `;
}

function renderLockedModuleModal(state: PortalState): string {
  const m = state.lockedModuleModal;
  if (!m) return '';
  return `
    <div class="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div class="w-full max-w-md card-surface p-6 space-y-4 animate-enter">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <span class="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center">
              ${icon('lock', 'w-4 h-4')}
            </span>
            <div>
              <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">${esc(m.title)}</h3>
              <span class="text-[11px] font-semibold text-amber-700 dark:text-amber-400">Coming Soon</span>
            </div>
          </div>
          <button type="button" data-action="close-locked-modal" class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 cursor-pointer">${icon('close', 'w-4 h-4')}</button>
        </div>
        <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">${esc(m.description)}</p>
        <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
          This module is locked for now while daily attendance, leaves, class teachers, and subjects are active.
        </div>
        <button type="button" data-action="close-locked-modal" class="w-full h-10 rounded-xl bg-[#0a2463] text-white text-xs font-semibold cursor-pointer">
          Got It
        </button>
      </div>
    </div>
  `;
}

function renderLockedModulesGrid(): string {
  return `
    <div class="space-y-4">
      <div>
        <h2 class="font-display text-xl font-bold text-slate-900 dark:text-white">More School Features</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Upcoming modules locked for future updates — click any card to preview</p>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        ${LOCKED_MODULES.map(
          (m) => `
          <button type="button" data-open-locked-module="${esc(m.id)}" class="card-surface p-5 text-left space-y-2.5 hover:border-[#0a2463] dark:hover:border-amber-400 transition-colors cursor-pointer">
            <div class="flex items-start justify-between gap-2">
              <span class="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                ${icon('lock', 'w-4 h-4')}
              </span>
              <span class="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[10px] font-bold">Coming Soon</span>
            </div>
            <h3 class="font-display text-sm font-bold text-slate-900 dark:text-white">${esc(m.title)}</h3>
            <p class="text-xs text-slate-500 dark:text-slate-400">${esc(m.subtitle)}</p>
          </button>
        `
        ).join('')}
      </div>
    </div>
  `;
}

export function renderAppShell(state: PortalState): string {
  const role = state.currentUser.role;
  const navItems = getNavItems(role);
  const activeTab =
    role === 'superadmin'
      ? state.superAdminTab
      : role === 'admin'
      ? state.adminTab
      : role === 'teacher'
      ? state.teacherTab
      : state.studentTab;
  const unreadCount = state.notifications.filter((n) => !n.read).length;
  const displayName = state.currentUser.nickname || state.currentUser.name;
  const schoolName =
    state.currentUser.schoolName || state.currentUser.campusName || 'MarkIt School Portal';

  const roleHeaderTitle =
    role === 'superadmin'
      ? 'Super Admin Control'
      : role === 'admin'
      ? schoolName
      : role === 'teacher'
      ? `${schoolName} · Teacher Portal`
      : `${schoolName} · Student Portal`;

  const roleSubtitle =
    role === 'superadmin'
      ? 'Multi-School Platform'
      : schoolName;

  const sidebarContent = `
    <div class="h-full flex flex-col justify-between p-4 overflow-y-auto">
      <div>
        <div class="flex items-center justify-between gap-2 px-2 py-1.5">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-9 h-9 rounded-xl bg-[#091d4a] p-0.5 border border-amber-400/60 overflow-hidden shrink-0">
              <img src="${ASSETS.logo}" alt="MarkIt" class="w-full h-full object-cover rounded-lg" />
            </div>
            <div class="min-w-0">
              <span class="font-display font-bold text-sm text-white block leading-tight truncate">${esc(role === 'superadmin' ? 'MarkIt Owner' : schoolName)}</span>
              <span class="text-[11px] font-medium text-amber-300/90 block truncate">${esc(role === 'superadmin' ? roleSubtitle : `${state.currentUser.campusCode} · ${role === 'admin' ? 'Admin' : role === 'teacher' ? 'Teacher' : 'Student'}`)}</span>
            </div>
          </div>
          <button
            type="button"
            data-action="close-drawer"
            aria-label="Close navigation"
            class="lg:hidden w-9 h-9 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white flex items-center justify-center cursor-pointer"
          >
            ${icon('close', 'w-5 h-5')}
          </button>
        </div>

        <div class="my-4 border-t border-white/10"></div>

        <nav class="space-y-1">
          ${navItems
            .map((item) => {
              const active = item.id === activeTab;
              return `
                <button
                  type="button"
                  data-nav-tab="${item.id}"
                  class="w-full h-10 px-3 rounded-xl flex items-center justify-between text-xs sm:text-sm transition-colors cursor-pointer ${
                    active
                      ? 'bg-white/12 text-white font-semibold ring-1 ring-amber-400/40'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white font-medium'
                  }"
                >
                  <span class="flex items-center gap-3 min-w-0">
                    <span class="${active ? 'text-amber-400' : 'text-slate-400'} shrink-0">
                      ${icon(item.iconName, 'w-[18px] h-[18px]')}
                    </span>
                    <span class="truncate">${esc(item.label)}</span>
                  </span>
                  ${
                    item.id === 'alerts' && unreadCount > 0
                      ? `<span class="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-400 text-[#091d4a] tabular-nums">${unreadCount}</span>`
                      : ''
                  }
                </button>
              `;
            })
            .join('')}
        </nav>
      </div>

      <div class="space-y-2.5 pt-4 border-t border-white/10 mt-4">
        <div class="p-3 rounded-xl bg-white/8 border border-white/10 flex items-center gap-3">
          <div class="w-9 h-9 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 font-display font-bold text-xs flex items-center justify-center shrink-0">
            ${esc(state.currentUser.initials)}
          </div>
          <div class="min-w-0">
            <p class="text-xs font-semibold text-white truncate">${esc(displayName)}</p>
            <p class="text-[11px] font-mono text-slate-300 truncate">${esc(state.currentUser.id)}</p>
          </div>
        </div>
        <button
          type="button"
          data-action="logout"
          class="w-full h-10 rounded-xl bg-white/5 hover:bg-red-500/20 border border-white/10 hover:border-red-400/30 text-slate-200 hover:text-red-100 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          ${icon('logout', 'w-4 h-4')}
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  `;

  const tabletRail = `
    <aside class="hidden md:flex lg:hidden w-20 shrink-0 sidebar-navy-gold sticky top-0 h-screen flex-col items-center justify-between py-4 px-2 overflow-y-auto">
      <div class="flex flex-col items-center gap-4 w-full">
        <div class="w-10 h-10 rounded-xl bg-[#091d4a] p-0.5 border border-amber-400/50 overflow-hidden">
          <img src="${ASSETS.logo}" alt="MarkIt" class="w-full h-full object-cover rounded-lg" />
        </div>
        <nav class="flex flex-col gap-1 w-full items-center">
          ${navItems
            .map((item) => {
              const active = item.id === activeTab;
              return `
                <button
                  type="button"
                  data-nav-tab="${item.id}"
                  title="${esc(item.label)}"
                  class="w-16 py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                    active
                      ? 'bg-white/12 text-white ring-1 ring-amber-400/35'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }"
                >
                  <span class="${active ? 'text-amber-400' : 'text-slate-400'}">
                    ${icon(item.iconName, 'w-[17px] h-[17px]')}
                  </span>
                  <span class="text-[10px] font-medium truncate max-w-full">${esc(item.shortLabel)}</span>
                </button>
              `;
            })
            .join('')}
        </nav>
      </div>
      <div class="flex flex-col items-center gap-2 w-full pt-2">
        <button
          type="button"
          data-action="logout"
          title="Sign Out"
          class="w-12 h-11 rounded-xl bg-white/5 hover:bg-red-500/20 border border-white/10 text-slate-300 hover:text-red-100 flex items-center justify-center cursor-pointer"
        >
          ${icon('logout', 'w-4 h-4')}
        </button>
      </div>
    </aside>
  `;

  const mobileBarItems = navItems.slice(0, 5);
  const mobileGridClass =
    mobileBarItems.length === 5 ? 'grid-cols-5' : mobileBarItems.length === 4 ? 'grid-cols-4' : 'grid-cols-3';
  const mobileBottomNav = `
    <nav class="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#091d4a] border-t border-white/10 px-1 grid ${mobileGridClass} items-center">
      ${mobileBarItems
        .map((item) => {
          const active = item.id === activeTab;
          return `
            <button
              type="button"
              data-nav-tab="${item.id}"
              class="h-12 mx-0.5 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                active ? 'bg-white/12 text-white' : 'text-slate-300'
              }"
            >
              <span class="relative ${active ? 'text-amber-400' : 'text-slate-400'}">
                ${icon(item.iconName, 'w-[19px] h-[19px]')}
                ${
                  item.id === 'alerts' && unreadCount > 0
                    ? `<span class="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-amber-400"></span>`
                    : ''
                }
              </span>
              <span class="text-[10px] font-medium truncate max-w-[68px] ${active ? 'text-amber-300 font-semibold' : 'text-slate-300'}">${esc(item.shortLabel)}</span>
            </button>
          `;
        })
        .join('')}
    </nav>
  `;

  let bodyHtml = '';
  if (role === 'superadmin') {
    bodyHtml = renderSuperAdminContent(state);
  } else if (role === 'admin') {
    bodyHtml = renderAdminContent(state);
  } else if (role === 'teacher') {
    bodyHtml = renderTeacherContent(state);
  } else {
    bodyHtml = renderStudentContent(state);
  }

  return `
    <div class="min-h-screen flex bg-white dark:bg-[#070d1b] text-slate-900 dark:text-slate-100">
      <aside class="hidden lg:block w-64 shrink-0 sidebar-navy-gold sticky top-0 h-screen">
        ${sidebarContent}
      </aside>

      ${tabletRail}

      ${
        state.mobileDrawerOpen
          ? `
        <div class="fixed inset-0 z-50 lg:hidden flex">
          <div data-action="close-drawer" class="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"></div>
          <aside class="relative w-72 max-w-[85vw] h-full sidebar-navy-gold z-10 shadow-2xl">
            ${sidebarContent}
          </aside>
        </div>
      `
          : ''
      }

      ${renderNotificationDrawer(state)}
      ${renderLockedModuleModal(state)}
      ${renderFactoryResetModal(state)}
      ${renderUserPasswordModal(state)}
      ${renderLockSchoolModal(state)}
      ${renderEditSchoolModal(state)}

      <div class="flex-1 min-w-0 flex flex-col bg-white dark:bg-[#070d1b]">
        <header class="topbar-suited sticky top-0 z-30 h-14 sm:h-16 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <button
              type="button"
              data-action="open-drawer"
              aria-label="Open menu"
              class="lg:hidden w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:bg-slate-50 cursor-pointer shrink-0"
            >
              ${icon('menu', 'w-5 h-5')}
            </button>
            <div class="min-w-0">
              <h1 class="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                ${esc(roleHeaderTitle)}
              </h1>
              <p class="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                ${esc(displayName)} · ${esc(state.selectedDate)}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            ${
              role !== 'superadmin'
                ? `<button
              type="button"
              data-action="open-notif-panel"
              title="Open Notifications"
              class="relative h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              ${icon('bell', 'w-4 h-4')}
              <span class="hidden sm:inline">Alerts</span>
              ${
                unreadCount > 0
                  ? `<span class="px-1.5 py-0.5 rounded-md bg-[#0a2463] text-amber-300 text-[10px] font-bold tabular-nums">${unreadCount}</span>`
                  : ''
              }
            </button>`
                : ''
            }
            <button
              type="button"
              data-action="toggle-theme"
              aria-label="Toggle theme"
              class="w-10 h-10 sm:w-auto sm:px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-amber-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              ${icon(state.theme === 'light' ? 'moon' : 'sun', 'w-4 h-4')}
              <span class="hidden md:inline">${state.theme === 'light' ? 'Dark' : 'Light'}</span>
            </button>
            <button
              type="button"
              data-action="logout"
              title="Sign Out"
              aria-label="Sign Out"
              class="h-10 px-2.5 sm:px-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/60 text-red-700 dark:text-red-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              ${icon('logout', 'w-4 h-4')}
              <span class="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        ${renderOfflineBanner(state)}

        <main class="flex-1 p-4 sm:p-6 lg:p-8 pb-24 md:pb-8 max-w-7xl w-full mx-auto space-y-5 bg-white dark:bg-[#070d1b]">
          ${bodyHtml}
        </main>
      </div>

      ${mobileBottomNav}
    </div>
  `;
}

function renderDatePickerBar(state: PortalState): string {
  return `
    <div class="card-surface px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <span class="text-slate-500 dark:text-slate-400 shrink-0">${icon('calendar', 'w-4 h-4')}</span>
        <label class="text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">Choose Date</label>
        <input
          type="date"
          data-action="change-date"
          value="${esc(state.selectedDate)}"
          class="h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-medium text-slate-900 dark:text-white"
        />
      </div>
      <div class="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
        ${state.availableDates
          .slice(0, 4)
          .map(
            (d) => `
          <button
            type="button"
            data-date-chip="${esc(d)}"
            class="h-9 px-3 rounded-lg text-xs font-mono font-medium shrink-0 transition-colors cursor-pointer ${
              d === state.selectedDate
                ? 'bg-[#0a2463] text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }"
          >
            ${esc(d)}
          </button>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}

function renderPasswordResetRequestsCard(state: PortalState): string {
  const pendingResets = state.passwordResetRequests.filter((r) => r.status === 'Pending');
  if (pendingResets.length === 0) return '';
  return `
    <div class="card-surface p-5 space-y-3 border-amber-300 dark:border-amber-700 animate-enter">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="text-amber-600 dark:text-amber-400">${icon('key', 'w-4 h-4')}</span>
          <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">Password Reset Requests (${pendingResets.length})</h3>
        </div>
        <span class="text-[11px] font-medium text-slate-500 dark:text-slate-400">Shows if requested from Login or Profile</span>
      </div>
      <div class="space-y-2.5">
        ${pendingResets
          .map(
            (r) => `
          <div class="p-3.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="min-w-0 space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <p class="text-sm font-bold text-slate-900 dark:text-white">${esc(r.userName)} (<span class="font-mono">${esc(r.userId)}</span>)</p>
                <span class="px-2 py-0.5 rounded-md text-[11px] font-bold ${
                  r.source === 'login_side'
                    ? 'bg-blue-100 text-blue-900 dark:bg-blue-900/60 dark:text-blue-200'
                    : 'bg-purple-100 text-purple-900 dark:bg-purple-900/60 dark:text-purple-200'
                }">
                  ${r.source === 'login_side' ? 'Requested from Login Screen' : 'Requested from Inside App'}
                </span>
              </div>
              <p class="text-xs text-slate-600 dark:text-slate-300">${esc(r.className)} · ${esc(r.requestedAt)}${r.reason ? ` · "${esc(r.reason)}"` : ''}</p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <input id="reset-custom-${esc(r.id)}" placeholder="${DEFAULT_RELATIVE_PASSWORD}" class="w-28 h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono" />
              <button type="button" data-approve-reset="${esc(r.id)}" class="h-9 px-3 rounded-lg bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold cursor-pointer">Accept</button>
              <button type="button" data-reject-reset="${esc(r.id)}" class="h-9 px-3 rounded-lg border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-semibold cursor-pointer">Reject</button>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}

function renderLeaveReviewCard(leaves: StudentLeaveRequest[], heading: string): string {
  const pendingLeaves = leaves.filter((l) => l.status === 'Pending');
  const reviewedLeaves = leaves.filter((l) => l.status !== 'Pending').slice(0, 20);
  const allOrdered = [...pendingLeaves, ...reviewedLeaves];
  if (allOrdered.length === 0) {
    return `
      <div class="card-surface p-6 text-center text-xs text-slate-500">
        No student leave requests yet.
      </div>
    `;
  }
  return `
    <div class="card-surface p-5 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">${esc(heading)} (${pendingLeaves.length} waiting)</h3>
        <span class="text-[11px] text-slate-500 dark:text-slate-400">Accepting a leave automatically marks the student Present</span>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        ${allOrdered
          .map((r) => {
            const quotaLabel = r.annualLimit
              ? `Yearly leaves used: ${r.annualUsedAfter ?? 0} / ${r.annualLimit}`
              : '';
            return `
          <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex flex-col justify-between gap-3">
            <div class="min-w-0 text-xs space-y-1">
              <div class="flex items-center justify-between gap-2">
                <p class="font-bold text-slate-900 dark:text-white truncate">${esc(r.studentName)} (${esc(r.studentId)})</p>
                <span class="px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                  r.status === 'Approved'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : r.status === 'Rejected'
                    ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                }">${r.status === 'Approved' ? 'Accepted' : r.status === 'Rejected' ? 'Rejected' : 'Waiting'}</span>
              </div>
              <p class="text-slate-600 dark:text-slate-300 font-medium">${esc(r.gradeSection)} · ${esc(r.type)} · ${esc(r.fromDate)}${r.toDate !== r.fromDate ? ` → ${esc(r.toDate)}` : ''} (${r.days} day${r.days > 1 ? 's' : ''})</p>
              <p class="text-slate-600 dark:text-slate-300">${esc(r.reason)}</p>
              ${quotaLabel ? `<p class="text-[11px] font-mono text-slate-500 dark:text-slate-400">${esc(quotaLabel)}</p>` : ''}
              ${r.autoMarkedPresent ? `<p class="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">Attendance automatically marked Present</p>` : ''}
            </div>
            ${
              r.status === 'Pending'
                ? `<div class="flex items-center gap-2 pt-1">
                    <button type="button" data-approve-leave="${esc(r.id)}" class="flex-1 h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">Accept &amp; Mark Present</button>
                    <button type="button" data-reject-leave="${esc(r.id)}" class="h-9 px-3.5 rounded-lg border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-semibold cursor-pointer">Reject</button>
                  </div>`
                : `<p class="text-[11px] text-slate-400">Reviewed ${r.reviewedBy ? `by ${esc(r.reviewedBy)}` : ''}</p>`
            }
          </div>
        `;
          })
          .join('')}
      </div>
    </div>
  `;
}

function renderAdminContent(state: PortalState): string {
  const marked = state.classes.filter((c) => c.status === 'marked');
  const pending = state.classes.filter((c) => c.status !== 'marked');
  const markedStudents = marked.flatMap((c) => c.students);
  const present = markedStudents.filter((s) => s.status === 'P').length;
  const absent = markedStudents.filter((s) => s.status === 'A').length;
  const leave = markedStudents.filter((s) => s.status === 'L').length;
  const rate = markedStudents.length > 0 ? ((present / markedStudents.length) * 100).toFixed(1) : '—';

  if (state.adminTab === 'overview') {
    const yearStats = state.yearAnalytics;
    const pendingLeavesCount = state.leaveRequests.filter((l) => l.status === 'Pending').length;
    return `
      ${renderDatePickerBar(state)}
      ${renderPasswordResetRequestsCard(state)}

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="font-display text-xl font-bold text-slate-900 dark:text-white">${esc(state.currentUser.schoolName || state.currentUser.campusName)} · Summary</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Simple day-wise overview for ${esc(state.selectedDate)} · ${pendingLeavesCount} leave request(s) waiting${state.currentUser.schoolExpiresAt ? ` · Access valid until ${esc(state.currentUser.schoolExpiresAt.slice(0, 10))}` : ''}</p>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <button type="button" data-nav-tab="analytics" class="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            ${icon('chart', 'w-4 h-4')}
            <span>Yearly Records</span>
          </button>
          <button data-action="export-attendance-csv" class="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
            ${icon('download', 'w-4 h-4')}
            <span>Download Excel</span>
          </button>
          <button data-action="sync-cloud-db" class="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-[#0a2463] dark:text-amber-300 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
            ${icon('upload', 'w-4 h-4')}
            <span>${busyBtnContent(state, 'sync-cloud', 'Save to Cloud')}</span>
          </button>
          ${
            pending.length > 0
              ? `<button data-action="broadcast-reminder" class="h-10 px-4 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
                  <span class="text-amber-400">${icon('send', 'w-4 h-4')}</span>
                  <span>${busyBtnContent(state, 'broadcast', `Remind Pending (${pending.length})`)}</span>
                </button>`
              : ''
          }
        </div>
      </div>

      <div class="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div class="card-surface p-4 flex items-start justify-between gap-2">
          <div>
            <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Present Rate</span>
            <p class="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">${rate}${rate === '—' ? '' : '%'}</p>
          </div>
          <div class="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-[#0a2463] dark:text-amber-400 flex items-center justify-center shrink-0">
            ${icon('overview', 'w-4 h-4')}
          </div>
        </div>
        <div class="card-surface p-4 flex items-start justify-between gap-2">
          <div>
            <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Classes Done</span>
            <p class="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">${marked.length} / ${state.classes.length}</p>
          </div>
          <div class="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-[#0a2463] dark:text-amber-400 flex items-center justify-center shrink-0">
            ${icon('classes', 'w-4 h-4')}
          </div>
        </div>
        <div class="card-surface p-4 flex items-start justify-between gap-2">
          <div>
            <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Present Today</span>
            <p class="font-display text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">${present}</p>
          </div>
          <div class="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            ${icon('check-circle', 'w-4 h-4')}
          </div>
        </div>
        <div class="card-surface p-4 flex items-start justify-between gap-2">
          <div>
            <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Absent · Leave</span>
            <p class="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">${absent} <span class="text-sm font-medium text-slate-400">A</span> · ${leave} <span class="text-sm font-medium text-slate-400">L</span></p>
          </div>
          <div class="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            ${icon('alert', 'w-4 h-4')}
          </div>
        </div>
      </div>

      ${
        yearStats
          ? `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          ${renderWheelGraph(
            yearStats.overallPresent,
            yearStats.overallAbsent,
            yearStats.overallLeave,
            `School Attendance Wheel (${yearStats.year})`,
            'Overall year-to-date day-wise attendance breakdown'
          )}
          ${renderMonthlyCatalogGraph(
            yearStats.monthlyCatalog,
            `Monthly Attendance Catalog (${yearStats.year})`,
            'Month-by-month percentage of students present'
          )}
        </div>
      `
          : ''
      }

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-7 card-surface p-5 space-y-4">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="text-amber-600 dark:text-amber-400">${icon('schedule', 'w-4 h-4')}</span>
              <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">Classes Waiting for Roll Call (${pending.length})</h3>
            </div>
            <span class="text-xs text-slate-500">Tap Remind to alert Class Teacher</span>
          </div>
          ${
            pending.length === 0
              ? `<div class="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 text-xs font-medium text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5">
                  ${icon('check-circle', 'w-4 h-4 shrink-0')}
                  <span>All classes finished attendance for ${esc(state.selectedDate)}.</span>
                </div>`
              : `<div class="divide-y divide-slate-100 dark:divide-slate-800">
                  ${pending
                    .map(
                      (c) => `
                    <div class="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                      <div class="min-w-0">
                        <p class="text-sm font-semibold text-slate-900 dark:text-white truncate">${esc(c.gradeLabel)} · Daily Attendance</p>
                        <p class="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">Class Teacher: ${esc(c.teacherName)} (${esc(c.teacherId)}) · ${c.totalStudents} students</p>
                      </div>
                      <button data-nudge-class="${esc(c.id)}" class="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#0a2463] hover:text-[#0a2463] dark:hover:text-amber-300 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer">
                        <span class="text-amber-600 dark:text-amber-400">${icon('bell-ring', 'w-3.5 h-3.5')}</span>
                        <span>Remind</span>
                      </button>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
          }
        </div>

        <div class="lg:col-span-5 card-surface p-5 space-y-4">
          <div class="flex items-center gap-2">
            <span class="text-[#0a2463] dark:text-amber-400">${icon('alert', 'w-4 h-4')}</span>
            <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">Students Marked Absent Today</h3>
          </div>
          ${
            state.watchlist.length === 0
              ? `<p class="text-xs text-slate-500 py-2">No students flagged as absent today.</p>`
              : state.watchlist
                  .slice(0, 6)
                  .map(
                    (w) => `
                  <div class="p-3 rounded-xl bg-red-50/60 dark:bg-red-950/25 border border-red-200/80 dark:border-red-900/60 flex items-center justify-between gap-2 text-xs">
                    <div class="min-w-0">
                      <p class="font-semibold text-red-900 dark:text-red-200 truncate">${esc(w.name)} · ${esc(w.id)}</p>
                      <p class="text-red-700 dark:text-red-300 mt-0.5">${esc(w.gradeSection)} · ${w.consecutiveDays}d absent</p>
                    </div>
                    <button data-notify-guardian="${esc(w.id)}" ${w.notified ? 'disabled' : ''} class="h-9 px-3 rounded-lg bg-white dark:bg-slate-900 border border-red-200 dark:border-red-800 font-semibold shrink-0 cursor-pointer disabled:opacity-50">
                      ${w.notified ? 'Alerted' : 'Notify Parent'}
                    </button>
                  </div>
                `
                  )
                  .join('')
          }
        </div>
      </div>
    `;
  }

  if (state.adminTab === 'analytics') {
    const ya = state.yearAnalytics;
    if (!ya) {
      return `<div class="card-surface p-6 text-xs text-slate-500">Loading yearly attendance records...</div>`;
    }

    const filteredStudents = ya.students.filter((s) => {
      const classOk = state.analyticsClassFilter === 'All' || s.className === state.analyticsClassFilter;
      const q = state.analyticsStudentSearch.trim().toLowerCase();
      const searchOk =
        !q ||
        s.studentId.toLowerCase().includes(q) ||
        s.studentName.toLowerCase().includes(q) ||
        (s.nickname && s.nickname.toLowerCase().includes(q));
      return classOk && searchOk;
    });

    const selectedStudent =
      ya.students.find((s) => s.studentId.toLowerCase() === state.analyticsStudentId.toLowerCase()) ||
      filteredStudents[0] ||
      ya.students[0];

    const selectedClassObj =
      state.analyticsClassFilter === 'All'
        ? null
        : ya.byClass.find((c) => c.gradeName === state.analyticsClassFilter) || null;

    const classMonthlyCatalog = (() => {
      if (state.analyticsClassFilter === 'All') return ya.monthlyCatalog;
      const months = ya.monthlyCatalog.map((m, idx) => {
        const p = filteredStudents.reduce((a, s) => a + (s.monthlyCatalog[idx]?.present || 0), 0);
        const ab = filteredStudents.reduce((a, s) => a + (s.monthlyCatalog[idx]?.absent || 0), 0);
        const lv = filteredStudents.reduce((a, s) => a + (s.monthlyCatalog[idx]?.leave || 0), 0);
        const tot = p + ab + lv;
        return {
          ...m,
          present: p,
          absent: ab,
          leave: lv,
          rate: tot > 0 ? Number(((p / tot) * 100).toFixed(1)) : 0,
        };
      });
      return months;
    })();

    const wheelP = selectedClassObj ? selectedClassObj.presentMarks : ya.overallPresent;
    const wheelA = selectedClassObj ? selectedClassObj.absentMarks : ya.overallAbsent;
    const wheelL = selectedClassObj ? selectedClassObj.leaveMarks : ya.overallLeave;
    const wheelRate = selectedClassObj ? selectedClassObj.attendanceRate : ya.overallRate;

    return `
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="font-display text-xl font-bold text-slate-900 dark:text-white">Yearly Attendance Records (${ya.year})</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Easy view by Class or by Student — showing Present days, Absences (holidays), and Leave quota</p>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <select data-action="change-analytics-year" class="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-semibold text-slate-900 dark:text-white">
            ${ya.availableYears
              .map((yr) => `<option value="${yr}" ${yr === ya.year ? 'selected' : ''}>Year ${yr}</option>`)
              .join('')}
          </select>
          <div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button type="button" data-analytics-mode="class" class="h-8 px-3.5 rounded-lg text-xs font-semibold cursor-pointer ${
              state.analyticsViewMode === 'class'
                ? 'bg-[#0a2463] text-white'
                : 'text-slate-700 dark:text-slate-300'
            }">By Class</button>
            <button type="button" data-analytics-mode="student" class="h-8 px-3.5 rounded-lg text-xs font-semibold cursor-pointer ${
              state.analyticsViewMode === 'student'
                ? 'bg-[#0a2463] text-white'
                : 'text-slate-700 dark:text-slate-300'
            }">By Student</button>
          </div>
        </div>
      </div>

      ${
        state.analyticsViewMode === 'class'
          ? `
        <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button type="button" data-analytics-class="All" class="h-9 px-3.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
            state.analyticsClassFilter === 'All'
              ? 'bg-amber-400 text-[#091d4a]'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
          }">All Classes</button>
          ${GRADE_CATALOG.map(
            (g) => `
            <button type="button" data-analytics-class="${esc(g.name)}" class="h-9 px-3.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
              state.analyticsClassFilter === g.name
                ? 'bg-[#0a2463] text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }">${esc(g.name)}</button>
          `
          ).join('')}
        </div>

        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div class="card-surface p-4"><span class="text-xs text-slate-500">Attendance %</span><p class="font-display text-2xl font-bold text-[#0a2463] dark:text-amber-400 tabular-nums mt-1">${wheelRate}%</p></div>
          <div class="card-surface p-4"><span class="text-xs text-slate-500">Days Present</span><p class="font-display text-2xl font-bold text-emerald-600 tabular-nums mt-1">${wheelP}</p></div>
          <div class="card-surface p-4"><span class="text-xs text-slate-500">Total Absences</span><p class="font-display text-2xl font-bold text-red-600 tabular-nums mt-1">${wheelA}</p></div>
          <div class="card-surface p-4"><span class="text-xs text-slate-500">Yearly Leave Limit</span><p class="font-display text-2xl font-bold text-amber-600 tabular-nums mt-1">${ya.annualLeaveLimit} / yr</p></div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          ${renderWheelGraph(
            wheelP,
            wheelA,
            wheelL,
            `${state.analyticsClassFilter === 'All' ? 'Whole School' : state.analyticsClassFilter} Wheel Graph`,
            `Day-wise attendance ratio for ${ya.year}`
          )}
          ${renderMonthlyCatalogGraph(
            classMonthlyCatalog,
            `Monthly Attendance Catalog (${ya.year})`,
            `Month-by-month attendance for ${state.analyticsClassFilter}`
          )}
        </div>

        ${
          state.analyticsClassFilter === 'All'
            ? `
          <div class="card-surface p-5 space-y-3">
            <h3 class="font-display text-base font-bold">Class-by-Class Summary (${ya.year})</h3>
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead class="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <tr>
                    <th class="py-2.5 pr-3">Class</th>
                    <th class="py-2.5 pr-3">Class Teacher</th>
                    <th class="py-2.5 pr-3">Students</th>
                    <th class="py-2.5 pr-3">Present</th>
                    <th class="py-2.5 pr-3">Absences</th>
                    <th class="py-2.5 pr-3">Rate</th>
                    <th class="py-2.5">Open</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                  ${ya.byClass
                    .map(
                      (c) => `
                    <tr>
                      <td class="py-2.5 pr-3 font-semibold text-slate-900 dark:text-white">${esc(c.gradeName)}</td>
                      <td class="py-2.5 pr-3 text-slate-600 dark:text-slate-300">${esc(c.classInchargeName)}</td>
                      <td class="py-2.5 pr-3 font-mono">${c.totalStudents}</td>
                      <td class="py-2.5 pr-3 font-mono text-emerald-700 dark:text-emerald-400 font-semibold">${c.presentMarks}</td>
                      <td class="py-2.5 pr-3 font-mono text-red-600 dark:text-red-400 font-semibold">${c.absentMarks}</td>
                      <td class="py-2.5 pr-3 font-mono font-bold">${c.attendanceRate}%</td>
                      <td class="py-2.5"><button type="button" data-analytics-class="${esc(c.gradeName)}" class="text-[#0a2463] dark:text-amber-400 font-semibold hover:underline cursor-pointer">View Students</button></td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
        `
            : `
          <div class="card-surface p-5 space-y-3">
            <h3 class="font-display text-base font-bold">${esc(state.analyticsClassFilter)} Students (${filteredStudents.length})</h3>
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead class="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <tr>
                    <th class="py-2.5 pr-3">Student</th>
                    <th class="py-2.5 pr-3">Present</th>
                    <th class="py-2.5 pr-3">Holidays / Absent</th>
                    <th class="py-2.5 pr-3">Leaves Sent</th>
                    <th class="py-2.5 pr-3">Quota Used</th>
                    <th class="py-2.5 pr-3">Rate</th>
                    <th class="py-2.5">Details</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                  ${filteredStudents
                    .map(
                      (s) => `
                    <tr>
                      <td class="py-2.5 pr-3"><span class="font-semibold text-slate-900 dark:text-white">${esc(s.studentName)}</span> <span class="font-mono text-slate-500">(${esc(s.studentId)})</span></td>
                      <td class="py-2.5 pr-3 font-mono text-emerald-700 dark:text-emerald-400 font-semibold">${s.presentDays}d</td>
                      <td class="py-2.5 pr-3 font-mono text-red-600 dark:text-red-400 font-semibold">${s.absentDays}d</td>
                      <td class="py-2.5 pr-3 font-mono">${s.leaveRequestsSent} (${s.leaveApproved} OK)</td>
                      <td class="py-2.5 pr-3 font-mono">${s.leaveDaysUsed} / ${s.annualLeaveLimit}</td>
                      <td class="py-2.5 pr-3 font-mono font-bold">${s.attendanceRate}%</td>
                      <td class="py-2.5"><button type="button" data-pick-analytics-student="${esc(s.studentId)}" class="px-2.5 py-1 rounded-lg bg-[#0a2463] text-white text-[11px] font-semibold cursor-pointer">Open Card</button></td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
        `
        }
      `
          : `
        <div class="card-surface p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div class="relative flex-1">
            <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">${icon('search', 'w-4 h-4')}</span>
            <input data-action="analytics-student-search" value="${esc(state.analyticsStudentSearch)}" placeholder="Type student name or ID (e.g. Std0001)..." class="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs" />
          </div>
          <select data-action="select-analytics-student" class="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:w-72">
            ${filteredStudents
              .slice(0, 100)
              .map(
                (s) =>
                  `<option value="${esc(s.studentId)}" ${selectedStudent?.studentId === s.studentId ? 'selected' : ''}>${esc(s.studentId)} — ${esc(s.studentName)} (${esc(s.className)})</option>`
              )
              .join('')}
          </select>
        </div>

        ${
          selectedStudent
            ? `
          <div class="card-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 class="font-display text-lg font-bold text-slate-900 dark:text-white">${esc(selectedStudent.studentName)} ${selectedStudent.nickname ? `(${esc(selectedStudent.nickname)})` : ''}</h3>
              <p class="text-xs text-slate-500 mt-0.5 font-mono">${esc(selectedStudent.studentId)} · ${esc(selectedStudent.className)} · Class Teacher: ${esc(selectedStudent.classInchargeName)}</p>
            </div>
            <div class="text-left sm:text-right">
              <span class="text-[11px] text-slate-500 block">Yearly Attendance Rate</span>
              <span class="font-display text-2xl font-bold text-[#0a2463] dark:text-amber-400 tabular-nums">${selectedStudent.attendanceRate}%</span>
            </div>
          </div>

          <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div class="card-surface p-4"><span class="text-xs text-slate-500">Present Days</span><p class="font-display text-2xl font-bold text-emerald-600 tabular-nums mt-1">${selectedStudent.presentDays}</p></div>
            <div class="card-surface p-4"><span class="text-xs text-slate-500">Holidays / Absences</span><p class="font-display text-2xl font-bold text-red-600 tabular-nums mt-1">${selectedStudent.absentDays}</p></div>
            <div class="card-surface p-4"><span class="text-xs text-slate-500">Leaves Submitted</span><p class="font-display text-2xl font-bold text-amber-600 tabular-nums mt-1">${selectedStudent.leaveRequestsSent} <span class="text-xs font-normal text-slate-500">(${selectedStudent.leaveApproved} OK)</span></p></div>
            <div class="card-surface p-4"><span class="text-xs text-slate-500">Yearly Leave Quota</span><p class="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">${selectedStudent.leaveDaysUsed} / ${selectedStudent.annualLeaveLimit}</p><p class="text-[11px] text-slate-500 mt-0.5">${selectedStudent.remainingLeaves} days left</p></div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
            ${renderWheelGraph(
              selectedStudent.presentDays,
              selectedStudent.absentDays,
              selectedStudent.leaveDays,
              `${selectedStudent.studentName} · Attendance Wheel`,
              `Day-wise record in ${ya.year}`
            )}
            ${renderMonthlyCatalogGraph(
              selectedStudent.monthlyCatalog,
              'Monthly Attendance Catalog',
              `Day-wise monthly record for ${selectedStudent.studentId}`
            )}
          </div>

          <div class="card-surface p-5 space-y-3">
            <h3 class="font-display text-base font-bold">Recent Day-by-Day Attendance</h3>
            <div class="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
              ${
                selectedStudent.recentDays.length === 0
                  ? `<p class="text-xs text-slate-500 py-3">No marked attendance days recorded yet.</p>`
                  : selectedStudent.recentDays
                      .map(
                        (d) => `
                    <div class="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <p class="font-semibold text-slate-900 dark:text-white">${esc(d.dateKey)} (${esc(d.dateLabel)})</p>
                        <p class="text-slate-500">${esc(d.teacher)}${d.note ? ` · ${esc(d.note)}` : ''}</p>
                      </div>
                      <span class="font-bold ${
                        d.status === 'Present'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : d.status === 'Absent'
                          ? 'text-red-700 dark:text-red-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }">${esc(d.status)}</span>
                    </div>
                  `
                      )
                      .join('')
              }
            </div>
          </div>
        `
            : ''
        }
      `
      }
    `;
  }

  if (state.adminTab === 'registry') {
    const markedClasses = state.classes.filter((c) => c.status === 'marked');
    const pendingClasses = state.classes.filter((c) => c.status !== 'marked');
    const totalCampusStudents = state.classes.reduce((sum, c) => sum + c.students.length, 0);
    const totalPresent = state.classes.reduce(
      (sum, c) => sum + c.students.filter((s) => s.status === 'P').length,
      0
    );
    const totalAbsent = state.classes.reduce(
      (sum, c) => sum + c.students.filter((s) => s.status === 'A').length,
      0
    );
    const totalLeave = state.classes.reduce(
      (sum, c) => sum + c.students.filter((s) => s.status === 'L').length,
      0
    );
    const completionPct =
      state.classes.length > 0 ? Math.round((markedClasses.length / state.classes.length) * 100) : 0;
    const campusPresentPct =
      totalCampusStudents > 0 ? ((totalPresent / totalCampusStudents) * 100).toFixed(1) : '0.0';

    const query = state.registryClassSearch.trim().toLowerCase();
    const filtered = state.classes.filter((c) => {
      const matchesStatus =
        state.classStatusFilter === 'all'
          ? true
          : state.classStatusFilter === 'marked'
          ? c.status === 'marked'
          : c.status !== 'marked';
      if (!matchesStatus) return false;
      if (!query) return true;
      return (
        c.gradeLabel.toLowerCase().includes(query) ||
        c.code.toLowerCase().includes(query) ||
        c.teacherName.toLowerCase().includes(query) ||
        c.teacherId.toLowerCase().includes(query) ||
        c.room.toLowerCase().includes(query)
      );
    });

    const inspecting = state.classes.find((c) => c.id === state.inspectingClassId);
    const inspectQuery = state.inspectStudentSearch.trim().toLowerCase();
    const inspectingFilteredStudents = inspecting
      ? inspecting.students.filter((s) => {
          if (state.inspectStatusFilter !== 'all' && s.status !== state.inspectStatusFilter) return false;
          if (!inspectQuery) return true;
          return (
            s.name.toLowerCase().includes(inspectQuery) ||
            s.id.toLowerCase().includes(inspectQuery) ||
            s.roll.toLowerCase().includes(inspectQuery) ||
            (s.guardianName || '').toLowerCase().includes(inspectQuery)
          );
        })
      : [];

    return `
      ${renderDatePickerBar(state)}

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div class="card-surface p-4 flex items-start justify-between gap-3">
          <div>
            <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Classes Marked</span>
            <p class="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">${markedClasses.length} <span class="text-sm font-medium text-slate-400">/ ${state.classes.length}</span></p>
            <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">${completionPct}% roll call complete</p>
          </div>
          <div class="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-[#0a2463] dark:text-amber-400 flex items-center justify-center shrink-0">
            ${icon('classes', 'w-4 h-4')}
          </div>
        </div>
        <div class="card-surface p-4 flex items-start justify-between gap-3">
          <div>
            <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Total Present</span>
            <p class="font-display text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">${totalPresent}</p>
            <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">${campusPresentPct}% of ${totalCampusStudents} students</p>
          </div>
          <div class="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            ${icon('check-circle', 'w-4 h-4')}
          </div>
        </div>
        <div class="card-surface p-4 flex items-start justify-between gap-3">
          <div>
            <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Absent &amp; Leave</span>
            <p class="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">${totalAbsent} <span class="text-xs font-semibold text-rose-600 dark:text-rose-400">A</span> · ${totalLeave} <span class="text-xs font-semibold text-amber-600 dark:text-amber-400">L</span></p>
            <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Campus-wide on ${esc(state.selectedDate)}</p>
          </div>
          <div class="w-9 h-9 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 flex items-center justify-center shrink-0">
            ${icon('alert', 'w-4 h-4')}
          </div>
        </div>
        <div class="card-surface p-4 flex items-start justify-between gap-3">
          <div>
            <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Waiting Roll Call</span>
            <p class="font-display text-2xl font-bold ${pendingClasses.length > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'} mt-1 tabular-nums">${pendingClasses.length}</p>
            <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">${pendingClasses.length > 0 ? 'Awaiting class teacher' : 'All classes submitted'}</p>
          </div>
          <div class="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
            ${icon('schedule', 'w-4 h-4')}
          </div>
        </div>
      </div>

      <div class="card-surface p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2.5">
          <div class="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
            ${(
              [
                { id: 'all', label: `All (${state.classes.length})` },
                { id: 'marked', label: `Done (${markedClasses.length})` },
                { id: 'pending', label: `Waiting (${pendingClasses.length})` },
              ] as const
            )
              .map(
                (f) => `
              <button type="button" data-class-filter="${f.id}" class="h-9 px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  state.classStatusFilter === f.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }">${f.label}</button>
            `
              )
              .join('')}
          </div>
          <div class="relative min-w-[220px] flex-1 sm:w-64 sm:flex-initial">
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">${icon('search', 'w-4 h-4')}</span>
            <input
              type="text"
              data-action="registry-class-search"
              value="${esc(state.registryClassSearch)}"
              placeholder="Search class or teacher..."
              class="w-full h-10 pl-9 ${state.registryClassSearch ? 'pr-8' : 'pr-3'} rounded-xl border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-[#0a2463]/20"
            />
            ${
              state.registryClassSearch
                ? `<button type="button" data-action="clear-registry-search" aria-label="Clear class search" class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer">${icon('close', 'w-3.5 h-3.5')}</button>`
                : ''
            }
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2 shrink-0">
          ${
            pendingClasses.length > 0
              ? `<button type="button" data-action="broadcast-reminder" class="h-10 px-3.5 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-950/70 text-amber-900 dark:text-amber-200 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer">
                  ${icon('send', 'w-3.5 h-3.5')}
                  <span>${busyBtnContent(state, 'broadcast', `Remind Waiting (${pendingClasses.length})`)}</span>
                </button>`
              : ''
          }
          <button type="button" data-action="export-attendance-csv" class="h-10 px-4 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer">
            ${icon('download', 'w-4 h-4 text-amber-400')}
            <span>Download Excel (.csv)</span>
          </button>
        </div>
      </div>

      ${
        inspecting
          ? (() => {
              const inspPresent = inspecting.students.filter((s) => s.status === 'P').length;
              const inspAbsent = inspecting.students.filter((s) => s.status === 'A').length;
              const inspLeave = inspecting.students.filter((s) => s.status === 'L').length;
              return `
        <div class="card-surface p-5 space-y-4 animate-enter border-[#0a2463]/25 dark:border-amber-400/25">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2.5">
                <h3 class="font-display text-lg font-bold text-slate-900 dark:text-white">${esc(inspecting.gradeLabel)} Student Roster</h3>
                <span class="inline-flex items-center gap-1 text-xs font-semibold ${
                  inspecting.status === 'marked'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }">
                  ${icon(inspecting.status === 'marked' ? 'check-circle' : 'schedule', 'w-3.5 h-3.5')}
                  <span>${inspecting.status === 'marked' ? `Marked${inspecting.submittedTime ? ` · ${esc(inspecting.submittedTime)}` : ''}` : 'Waiting for Teacher'}</span>
                </span>
              </div>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
                ${esc(inspecting.teacherName)} (${esc(inspecting.teacherId)}) · ${esc(inspecting.room)} · ${esc(state.selectedDate)} · <span class="tabular-nums font-medium text-slate-700 dark:text-slate-200">${inspPresent} Present · ${inspAbsent} Absent · ${inspLeave} Leave · ${inspecting.students.length} Total</span>
              </p>
            </div>
            <button type="button" data-inspect-class="" class="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1.5 self-start sm:self-center whitespace-nowrap shrink-0 cursor-pointer">
              ${icon('close', 'w-3.5 h-3.5')}
              <span>Close Roster</span>
            </button>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2.5">
            <div class="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
              ${(
                [
                  { id: 'all', label: `All (${inspecting.students.length})` },
                  { id: 'P', label: `Present (${inspPresent})` },
                  { id: 'A', label: `Absent (${inspAbsent})` },
                  { id: 'L', label: `Leave (${inspLeave})` },
                ] as const
              )
                .map(
                  (tab) => `
                <button type="button" data-inspect-status="${tab.id}" class="h-8 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    state.inspectStatusFilter === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }">${tab.label}</button>
              `
                )
                .join('')}
            </div>
            <div class="relative w-full sm:w-64">
              <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">${icon('search', 'w-4 h-4')}</span>
              <input
                type="text"
                data-action="inspect-student-search"
                value="${esc(state.inspectStudentSearch)}"
                placeholder="Search student or ID..."
                class="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-[#0a2463]/20"
              />
            </div>
          </div>

          ${
            inspectingFilteredStudents.length === 0
              ? `<div class="py-8 text-center text-xs text-slate-500 dark:text-slate-400">No students match the selected filter.</div>`
              : `<div data-scroll-box="inspect-roster" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto pr-1">
                  ${inspectingFilteredStudents
                    .map((s) => {
                      const statusLabel = s.status === 'P' ? 'Present' : s.status === 'A' ? 'Absent' : 'Leave';
                      const statusTone =
                        s.status === 'P'
                          ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60'
                          : s.status === 'A'
                          ? 'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60'
                          : 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60';
                      return `
                      <div class="px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex items-center justify-between gap-2.5 text-xs">
                        <div class="min-w-0">
                          <p class="font-semibold text-slate-900 dark:text-white truncate">${esc(s.name)}</p>
                          <p class="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">${esc(s.id)}${s.remark ? ` · ${esc(s.remark)}` : s.leaveReason ? ` · ${esc(s.leaveReason)}` : ''}</p>
                        </div>
                        <span class="px-2 py-1 rounded-md text-[11px] font-semibold shrink-0 ${statusTone}">${statusLabel}</span>
                      </div>
                    `;
                    })
                    .join('')}
                </div>`
          }
        </div>
      `;
            })()
          : ''
      }

      ${
        filtered.length === 0
          ? `<div class="card-surface p-8 text-center space-y-3">
              <p class="font-display text-base font-bold text-slate-900 dark:text-white">No classes found</p>
              <p class="text-xs text-slate-500 dark:text-slate-400">Try clearing your search or switching back to all classes.</p>
              <button type="button" data-action="reset-registry-filters" class="h-9 px-4 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold cursor-pointer">Show All Classes</button>
            </div>`
          : `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              ${filtered
                .map((c) => {
                  const total = c.students.length;
                  const p = c.students.filter((s) => s.status === 'P').length;
                  const a = c.students.filter((s) => s.status === 'A').length;
                  const l = c.students.filter((s) => s.status === 'L').length;
                  const ratePct = total > 0 ? Math.round((p / total) * 100) : 0;
                  const isMarked = c.status === 'marked';
                  const isInspecting = state.inspectingClassId === c.id;
                  return `
                    <div class="card-surface p-5 flex flex-col justify-between gap-4 ${
                      isInspecting ? 'ring-2 ring-[#0a2463]/30 dark:ring-amber-400/35' : ''
                    }">
                      <div class="space-y-3">
                        <div class="flex items-start justify-between gap-3">
                          <div class="min-w-0">
                            <h3 class="font-display text-base font-bold text-slate-900 dark:text-white leading-snug">${esc(c.gradeLabel)}</h3>
                            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">Daily Attendance · ${esc(c.room || c.code)}</p>
                          </div>
                          <span class="inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                            isMarked
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }">
                            ${icon(isMarked ? 'check-circle' : 'schedule', 'w-3.5 h-3.5')}
                            <span>${isMarked ? 'Done' : 'Waiting'}</span>
                          </span>
                        </div>

                        <div class="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                          <span class="truncate font-medium">${esc(c.teacherName)}</span>
                          <span class="font-mono text-[11px] text-slate-400 dark:text-slate-500 shrink-0 tabular-nums">${esc(c.teacherCode || c.teacherId)}</span>
                        </div>

                        <div class="grid grid-cols-4 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-center">
                          <div>
                            <p class="font-mono text-base font-bold text-emerald-700 dark:text-emerald-400 tabular-nums leading-tight">${p}</p>
                            <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Present</p>
                          </div>
                          <div>
                            <p class="font-mono text-base font-bold text-rose-700 dark:text-rose-400 tabular-nums leading-tight">${a}</p>
                            <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Absent</p>
                          </div>
                          <div>
                            <p class="font-mono text-base font-bold text-amber-700 dark:text-amber-400 tabular-nums leading-tight">${l}</p>
                            <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Leave</p>
                          </div>
                          <div>
                            <p class="font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums leading-tight">${total}</p>
                            <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Total</p>
                          </div>
                        </div>

                        <div class="space-y-1.5">
                          <div class="flex items-center justify-between text-[11px]">
                            <span class="text-slate-500 dark:text-slate-400">${isMarked ? (c.submittedTime ? `Submitted at ${esc(c.submittedTime)}` : 'Submitted') : 'Awaiting roll call'}</span>
                            <span class="font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums">${ratePct}%</span>
                          </div>
                          <div class="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div class="h-full rounded-full transition-all ${
                              isMarked ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-amber-400/70 dark:bg-amber-500/60'
                            }" style="width: ${ratePct}%"></div>
                          </div>
                        </div>
                      </div>

                      <div class="flex items-center gap-2 pt-1">
                        <button type="button" data-inspect-class="${isInspecting ? '' : esc(c.id)}" class="flex-1 h-10 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                          isInspecting
                            ? 'bg-[#0a2463] text-white'
                            : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#0a2463] hover:text-[#0a2463] dark:hover:border-amber-400 dark:hover:text-amber-300'
                        }">
                          <span>${isInspecting ? 'Hide Students' : `View Students (${total})`}</span>
                          ${icon('chevron-right', 'w-3.5 h-3.5')}
                        </button>
                        ${
                          !isMarked
                            ? `<button type="button" data-nudge-class="${esc(c.id)}" title="Send reminder to ${esc(c.teacherName)}" class="h-10 px-3 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-950/70 text-amber-800 dark:text-amber-300 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer">
                                ${icon('send', 'w-3.5 h-3.5')}
                                <span>Remind</span>
                              </button>`
                            : ''
                        }
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>`
      }
    `;
  }

  if (state.adminTab === 'incharges') {
    const teachers = state.directory.filter((u) => u.role === 'teacher');
    return `
      <div>
        <h2 class="font-display text-xl font-bold text-slate-900 dark:text-white">Class Teachers (Daily Attendance Only)</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Choose one Class Teacher for each class. Only that teacher marks daily roll call — subject teachers do not mark attendance.</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${state.classIncharges
          .map(
            (inc) => `
          <div class="card-surface p-4 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-10 h-10 rounded-full bg-[#0a2463] text-amber-300 font-display font-bold text-xs flex items-center justify-center shrink-0">
                  ${esc(inc.teacherInitials)}
                </div>
                <div class="min-w-0">
                  <h3 class="font-display text-sm font-bold text-slate-900 dark:text-white">${esc(inc.gradeName)}</h3>
                  <p class="text-xs text-slate-500 dark:text-slate-400 truncate">${inc.totalStudents} active students · Current: ${esc(inc.teacherName)}</p>
                </div>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <select id="incharge-select-${esc(inc.gradeCode)}" class="flex-1 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs">
                ${teachers
                  .map(
                    (t) =>
                      `<option value="${esc(t.id)}" ${t.id.toLowerCase() === inc.teacherId.toLowerCase() ? 'selected' : ''}>${esc(t.name)} (${esc(t.id)})</option>`
                  )
                  .join('')}
              </select>
              <button type="button" data-assign-incharge="${esc(inc.gradeCode)}" class="h-10 px-4 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold shrink-0 cursor-pointer">
                Save
              </button>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }

  if (state.adminTab === 'subjects') {
    const teachers = state.directory.filter((u) => u.role === 'teacher');
    const filteredSubjects = state.subjectClasses.filter(
      (s) => state.subjectGradeFilter === 'All' || s.className === state.subjectGradeFilter
    );
    return `
      <div>
        <h2 class="font-display text-xl font-bold text-slate-900 dark:text-white">Class Subjects (Separate From Attendance)</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Add subjects for any class — all active students in that class join automatically so they can see their subjects and teacher intro.</p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form id="create-subject-form" class="lg:col-span-4 card-surface p-5 space-y-3.5 h-fit">
          <h3 class="font-display text-sm font-bold text-slate-900 dark:text-white">Add Subject to a Class</h3>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Class</label>
            <select name="className" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs">
              ${GRADE_CATALOG.map(
                (g) =>
                  `<option value="${esc(g.name)}" ${state.subjectGradeFilter === g.name ? 'selected' : ''}>${esc(g.name)}</option>`
              ).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Subject Name</label>
            <input name="subjectName" required placeholder="e.g. English Reading, Mathematics" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Subject Teacher</label>
            <select name="teacherId" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs">
              ${teachers.map((t) => `<option value="${esc(t.id)}">${esc(t.name)} (${esc(t.id)})</option>`).join('')}
            </select>
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            <input name="schedule" placeholder="09:00 – 09:45" class="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs" />
            <input name="room" placeholder="Room 102" class="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs" />
          </div>
          <button type="submit" class="w-full h-10 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold cursor-pointer">
            ${busyBtnContent(state, 'create-subject', 'Save Subject Class')}
          </button>
        </form>

        <div class="lg:col-span-8 space-y-3">
          <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button type="button" data-subject-grade="All" class="h-9 px-3 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
              state.subjectGradeFilter === 'All'
                ? 'bg-amber-400 text-[#091d4a]'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }">All Classes</button>
            ${GRADE_CATALOG.map(
              (g) => `
              <button type="button" data-subject-grade="${esc(g.name)}" class="h-9 px-3 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                state.subjectGradeFilter === g.name
                  ? 'bg-[#0a2463] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }">${esc(g.name)}</button>
            `
            ).join('')}
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            ${
              filteredSubjects.length === 0
                ? `<div class="md:col-span-2 card-surface p-6 text-xs text-slate-500">No subjects added for this class yet.</div>`
                : filteredSubjects
                    .map(
                      (sc) => `
                  <div class="card-surface p-4 space-y-2.5">
                    <div class="flex items-start justify-between gap-2">
                      <div>
                        <span class="text-[11px] font-bold text-[#0a2463] dark:text-amber-400">${esc(sc.className)}</span>
                        <h4 class="font-display text-sm font-bold text-slate-900 dark:text-white">${esc(sc.subjectName)}</h4>
                      </div>
                      <button type="button" data-delete-subject="${esc(sc.id)}" title="Remove Subject" class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center justify-center cursor-pointer">
                        ${icon('trash', 'w-3.5 h-3.5')}
                      </button>
                    </div>
                    <p class="text-xs text-slate-600 dark:text-slate-300">Teacher: <strong>${esc(sc.teacherName)}</strong> (${esc(sc.teacherId)})</p>
                    <p class="text-[11px] font-mono text-slate-500">${esc(sc.schedule)} · ${esc(sc.room)} · ${sc.enrolledCount} students enrolled</p>
                  </div>
                `
                    )
                    .join('')
            }
          </div>
        </div>
      </div>
    `;
  }

  if (state.adminTab === 'directory') {
    const users = state.directory.filter((u) => {
      const groupOk =
        state.gradeFilter === 'Teachers'
          ? u.role === 'teacher'
          : u.role === 'student' && u.className === state.gradeFilter;
      const q = state.dirSearch.trim().toLowerCase();
      const searchOk =
        !q ||
        u.id.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        (u.assignedPassword && u.assignedPassword.toLowerCase().includes(q));
      return groupOk && searchOk;
    });

    const isStudentClassTab = state.gradeFilter !== 'Teachers';

    return `
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="font-display text-xl font-bold text-slate-900 dark:text-white">Users, Passwords &amp; Next Class</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">View every Student &amp; Teacher ID and Password, add active users, or move a class up</p>
        </div>
        ${
          isStudentClassTab
            ? `<div class="flex items-center gap-2 flex-wrap">
                <button data-bulk-excel="${esc(state.gradeFilter)}" class="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                  ${icon('download', 'w-4 h-4')}
                  <span>Download Excel (${esc(state.gradeFilter)})</span>
                </button>
                <button data-promote-class="${esc(state.gradeFilter)}" class="h-10 px-4 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                  ${icon('graduation', 'w-4 h-4 text-amber-400')}
                  <span>Move ${esc(state.gradeFilter)} to Next Class</span>
                </button>
              </div>`
            : ''
        }
      </div>

      ${
        state.issuedCred
          ? `
        <div class="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-3 text-xs animate-enter">
          <div class="flex items-center gap-2.5">
            <span class="text-emerald-700 dark:text-emerald-400">${icon('key', 'w-4 h-4')}</span>
            <div>
              <strong class="text-emerald-900 dark:text-emerald-200">Saved Login:</strong>
              <span class="font-mono ml-1.5 text-slate-800 dark:text-slate-200">ID: <strong>${esc(state.issuedCred.id)}</strong> · Password: <strong>${esc(state.issuedCred.password)}</strong></span>
            </div>
          </div>
          <button data-action="dismiss-cred" class="text-emerald-800 dark:text-emerald-300 font-semibold cursor-pointer">Hide</button>
        </div>
      `
          : ''
      }

      <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button data-grade-filter="Teachers" class="h-9 px-3.5 rounded-lg text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
          state.gradeFilter === 'Teachers'
            ? 'bg-amber-400 text-[#091d4a]'
            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
        }">Teachers</button>
        ${GRADE_CATALOG.map(
          (g) => `
          <button data-grade-filter="${esc(g.name)}" class="h-9 px-3.5 rounded-lg text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
            state.gradeFilter === g.name
              ? 'bg-[#0a2463] text-white'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
          }">${esc(g.name)}</button>
        `
        ).join('')}
      </div>

      ${(() => {
        const prefix = deriveSchoolPrefix(
          state.currentUser.schoolName || state.currentUser.campusName,
          state.currentUser.campusCode
        );
        const computeNextId = (role: 'student' | 'teacher') => {
          const tag = role === 'teacher' ? 'TCH' : 'STD';
          const re = new RegExp(`^(?:${prefix})?(?:${tag}|teacher)(\\d+)$`, 'i');
          let max = 0;
          const used = new Set(state.directory.map((d) => d.id.toLowerCase()));
          for (const d of state.directory) {
            if (d.role !== role) continue;
            const m = re.exec(d.id.trim());
            if (m) {
              const n = parseInt(m[1], 10);
              if (!Number.isNaN(n) && n > max) max = n;
            }
          }
          let seq = max + 1;
          let nextId = formatSchoolUserId(prefix, role, seq);
          while (used.has(nextId.toLowerCase())) {
            seq++;
            nextId = formatSchoolUserId(prefix, role, seq);
          }
          return nextId;
        };
        const suggestedStudentId = computeNextId('student');
        const suggestedTeacherId = computeNextId('teacher');
        const defaultAutoId = isStudentClassTab ? suggestedStudentId : suggestedTeacherId;
        return `
      <div class="card-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-slate-50/70 dark:bg-slate-900/60">
        <div class="flex items-center gap-2.5">
          <span class="w-8 h-8 rounded-lg bg-[#0a2463] text-amber-300 font-display font-bold flex items-center justify-center shrink-0">${esc(prefix)}</span>
          <div>
            <p class="font-semibold text-slate-900 dark:text-white">School ID Prefix: <span class="font-mono text-[#0a2463] dark:text-amber-300">${esc(prefix)}</span></p>
            <p class="text-[11px] text-slate-500 dark:text-slate-400">Auto-generated IDs: Students <span class="font-mono font-semibold">${esc(suggestedStudentId)}</span> · Teachers <span class="font-mono font-semibold">${esc(suggestedTeacherId)}</span> · Default Password: <span class="font-mono font-semibold">${DEFAULT_RELATIVE_PASSWORD}</span></p>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-4 space-y-5">
          <form id="provision-user-form" class="card-surface p-5 space-y-3.5 h-fit" data-next-student-id="${esc(suggestedStudentId)}" data-next-teacher-id="${esc(suggestedTeacherId)}">
            <div class="flex items-center gap-2">
              <span class="text-[#0a2463] dark:text-amber-400">${icon('user-plus', 'w-4 h-4')}</span>
              <h3 class="font-display text-sm font-bold">Add or Update User</h3>
            </div>
            <select name="role" data-action="provision-role-change" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs">
              <option value="student" ${isStudentClassTab ? 'selected' : ''}>Student (${isStudentClassTab ? esc(state.gradeFilter) : 'Nursery'})</option>
              <option value="teacher" ${!isStudentClassTab ? 'selected' : ''}>Teacher</option>
            </select>
            <div>
              <input name="id" value="${esc(defaultAutoId)}" placeholder="Auto ID (e.g. ${esc(defaultAutoId)})" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono" />
              <p class="text-[10px] text-slate-400 mt-1">Leave auto ID or clear to auto-assign next <span class="font-mono">${esc(prefix)}STD/TCH</span> ID.</p>
            </div>
            <input name="name" required placeholder="Full Name" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs" />
            <input name="password" placeholder="Password (default: ${DEFAULT_RELATIVE_PASSWORD})" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono" />
            <button type="submit" class="w-full h-10 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer">
              ${busyBtnContent(state, 'provision-user', 'Create Active Login')}
            </button>
          </form>

          <form id="bulk-password-form" class="card-surface p-5 space-y-3.5 h-fit">
            <div class="flex items-center gap-2">
              <span class="text-[#0a2463] dark:text-amber-400">${icon('key', 'w-4 h-4')}</span>
              <h3 class="font-display text-sm font-bold">Bulk &amp; Class-Wise Passwords</h3>
            </div>
            <p class="text-[11px] text-slate-500 dark:text-slate-400">Change passwords for the whole school, all teachers, or a specific class at once.</p>
            <div>
              <label class="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Target Group</label>
              <select name="scope" data-action="bulk-pwd-scope-change" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs">
                <option value="all" ${state.bulkPasswordScope === 'all' ? 'selected' : ''}>Whole School (All Students &amp; Teachers)</option>
                <option value="students" ${state.bulkPasswordScope === 'students' ? 'selected' : ''}>All Students Only</option>
                <option value="teachers" ${state.bulkPasswordScope === 'teachers' ? 'selected' : ''}>All Teachers Only</option>
                <option value="class" ${state.bulkPasswordScope === 'class' ? 'selected' : ''}>Specific Class (Class-Wise)</option>
              </select>
            </div>
            ${
              state.bulkPasswordScope === 'class'
                ? `<div>
                    <label class="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Select Class</label>
                    <select name="className" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs">
                      ${GRADE_CATALOG.map(
                        (g) =>
                          `<option value="${esc(g.name)}" ${state.gradeFilter === g.name ? 'selected' : ''}>${esc(g.name)}</option>`
                      ).join('')}
                    </select>
                  </div>`
                : ''
            }
            <div>
              <label class="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">New Password (min 4 chars)</label>
              <input name="password" required minlength="4" value="${DEFAULT_RELATIVE_PASSWORD}" placeholder="Enter new password" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono" />
            </div>
            <button type="submit" ${state.busyAction === 'bulk-pwd' ? 'disabled' : ''} class="w-full h-10 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#091d4a] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer">
              ${busyBtnContent(state, 'bulk-pwd', 'Apply Bulk Password Change')}
            </button>
          </form>
        </div>

        <div class="lg:col-span-8 card-surface p-5 space-y-3 h-fit">
          <div class="relative">
            <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">${icon('search', 'w-4 h-4')}</span>
            <input data-action="dir-search" value="${esc(state.dirSearch)}" placeholder="Search by ID, name, or password..." class="w-full h-10 pl-10 pr-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs" />
          </div>
          <div class="divide-y divide-slate-100 dark:divide-slate-800 max-h-[600px] overflow-y-auto">
            ${
              users.length === 0
                ? `<p class="py-8 text-center text-xs text-slate-500">No users matched your search in ${esc(state.gradeFilter)}.</p>`
                : users
                    .slice(0, 120)
                    .map((u) => {
                      const pwd = u.assignedPassword || DEFAULT_RELATIVE_PASSWORD;
                      return `
                    <div class="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                      <div class="min-w-0 space-y-1">
                        <p class="font-semibold text-slate-900 dark:text-white truncate">${esc(u.name)} <span class="text-slate-500 font-normal">· ${esc(u.className)} ${u.isActive ? '· Active' : '· Inactive'}</span></p>
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono text-[11px]">ID: <strong>${esc(u.id)}</strong></span>
                          <span class="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-300 font-mono text-[11px]">Password: <strong>${esc(pwd)}</strong></span>
                        </div>
                      </div>
                      <div class="flex items-center gap-1.5 shrink-0">
                        <button type="button" data-copy-cred="${esc(`${u.id} / ${pwd}`)}" class="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#0a2463] text-xs font-medium inline-flex items-center gap-1 cursor-pointer" title="Copy ID & Password">
                          ${icon('copy', 'w-3.5 h-3.5')}
                          <span>Copy</span>
                        </button>
                        <button type="button" data-open-pwd-modal="${esc(u.id)}" class="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#0a2463] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
                          ${icon('key', 'w-3.5 h-3.5')}
                          <span>Change / Reset</span>
                        </button>
                      </div>
                    </div>
                  `;
                    })
                    .join('')
            }
          </div>
        </div>
      </div>
      `;
      })()}
    `;
  }

  if (state.adminTab === 'modules') {
    return renderLockedModulesGrid();
  }

  if (state.adminTab === 'profile') {
    return renderPasswordProfile(state);
  }

  // 'reports' tab: Leaves (Accept/Reject + Annual Limit Setting) + Password Resets + Activity Feed
  const filteredAudits = state.auditEvents.filter((e) => state.auditFilter === 'all' || e.category === state.auditFilter);
  const editCount = state.auditEvents.filter((e) => e.category === 'edit').length;
  const leaveCount = state.auditEvents.filter((e) => e.category === 'leave').length;

  return `
    ${renderPasswordResetRequestsCard(state)}

    <div class="card-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">Database Backup &amp; Cloud Transfer</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Download a full database backup (.json) or restore your existing records directly into this live database.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <button type="button" data-action="download-db-backup" class="h-10 px-4 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer">
          ${icon('download', 'w-4 h-4 text-amber-400')}
          <span>${busyBtnContent(state, 'db-backup', 'Download Database (.json)')}</span>
        </button>
        <label class="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#0a2463] text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer">
          ${icon('upload', 'w-4 h-4')}
          <span>${state.busyAction === 'db-restore' ? 'Restoring...' : 'Restore Database (.json)'}</span>
          <input type="file" accept="application/json,.json" data-action="restore-db-input" class="hidden" />
        </label>
      </div>
    </div>

    <div class="card-surface p-5 border-red-200 dark:border-red-900/60 bg-red-50/35 dark:bg-red-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h3 class="font-display text-base font-bold text-red-900 dark:text-red-200">Reset School to Brand New</h3>
        <p class="text-xs text-red-700 dark:text-red-300/90 mt-0.5">Deletes every Teacher ID &amp; password, every Student ID &amp; password, all attendance history, leaves, and subjects. Only your Principal Admin account stays.</p>
      </div>
      <button type="button" data-action="open-factory-reset-modal" class="h-10 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer">
        ${icon('trash', 'w-4 h-4')}
        <span>Reset Everything</span>
      </button>
    </div>

    <div class="card-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">Yearly Student Leave Limit</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Maximum leave days each student can submit per year</p>
      </div>
      <form id="leave-policy-form" class="flex items-center gap-2 shrink-0">
        <input name="annualLeaveLimit" type="number" min="1" max="60" value="${state.annualLeaveLimit || DEFAULT_ANNUAL_LEAVE_LIMIT}" class="w-24 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono font-bold" />
        <button type="submit" class="h-10 px-4 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold cursor-pointer">Save Limit</button>
      </form>
    </div>

    ${renderLeaveReviewCard(state.leaveRequests, 'Student Leave Requests')}

    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="font-display text-lg font-bold text-slate-900 dark:text-white">Recent School Activity</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">${state.auditEvents.length} Updates · ${editCount} Attendance Edits · ${leaveCount} Leaves</p>
      </div>
      <div class="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
        ${(
          [
            ['all', 'All'],
            ['edit', 'Attendance'],
            ['leave', 'Leaves'],
            ['roster', 'Users & Resets'],
          ] as const
        )
          .map(
            ([k, lbl]) => `
          <button data-audit-filter="${k}" class="h-8 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              state.auditFilter === k
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }">${lbl}</button>
        `
          )
          .join('')}
      </div>
    </div>

    <div class="card-surface divide-y divide-slate-100 dark:divide-slate-800">
      ${
        filteredAudits.length === 0
          ? `<div class="p-8 text-center text-xs text-slate-500">No activity recorded yet.</div>`
          : filteredAudits
              .map(
                (evt) => `
              <div class="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="space-y-1 min-w-0">
                  <p class="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    <span class="font-sans font-semibold text-[#0a2463] dark:text-amber-400">${esc(evt.badgeLabel)}</span> · ${esc(evt.timestamp)} · ${esc(evt.dateLabel)}
                  </p>
                  <p class="text-sm font-semibold text-slate-900 dark:text-white">${esc(evt.title)}</p>
                  <p class="text-xs text-slate-600 dark:text-slate-300">${esc(evt.target)} · ${esc(evt.changeSummary)}</p>
                  <p class="text-[11px] text-slate-500">By: ${esc(evt.actor)}</p>
                </div>
                <div class="shrink-0">
                  ${
                    evt.acknowledged
                      ? `<span class="inline-flex items-center gap-1 text-xs font-medium text-slate-500">${icon('check-circle', 'w-3.5 h-3.5 text-emerald-600')} Seen</span>`
                      : `<button data-ack-audit="${esc(evt.id)}" class="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#0a2463] text-xs font-semibold cursor-pointer">Mark Seen</button>`
                  }
                </div>
              </div>
            `
              )
              .join('')
      }
    </div>
  `;
}

function renderTeacherContent(state: PortalState): string {
  const activeClass = state.classes.find((c) => c.id === state.activeClassId);
  if (activeClass) {
    const leaveStudent = activeClass.students.find((s) => s.id === state.leaveModalStudentId);
    if (state.teacherReviewStage) {
      const p = activeClass.students.filter((s) => s.status === 'P').length;
      const a = activeClass.students.filter((s) => s.status === 'A').length;
      const l = activeClass.students.filter((s) => s.status === 'L').length;
      return `
        <div class="card-surface p-5 flex items-center justify-between gap-3">
          <div>
            <h2 class="font-display text-lg font-bold">Review &amp; Save — ${esc(activeClass.gradeLabel)}</h2>
            <p class="text-xs text-slate-500 mt-0.5">${esc(state.selectedDate)} · Daily Attendance</p>
          </div>
          <button data-action="back-to-mark" class="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            ${icon('arrow-left', 'w-3.5 h-3.5')}
            <span>Back</span>
          </button>
        </div>
        <div class="grid grid-cols-3 gap-3 sm:gap-4">
          <div class="card-surface p-4 text-center"><span class="text-xs text-slate-500">Present</span><p class="font-display text-2xl font-bold text-emerald-600 tabular-nums mt-1">${p}</p></div>
          <div class="card-surface p-4 text-center"><span class="text-xs text-slate-500">Absent</span><p class="font-display text-2xl font-bold text-red-600 tabular-nums mt-1">${a}</p></div>
          <div class="card-surface p-4 text-center"><span class="text-xs text-slate-500">Leave</span><p class="font-display text-2xl font-bold text-amber-600 tabular-nums mt-1">${l}</p></div>
        </div>
        <button data-submit-class="${esc(activeClass.id)}" class="w-full h-12 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white font-display font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer">
          ${busyBtnContent(state, 'submit-class', `${icon('send', 'w-4 h-4 text-amber-400')}<span>Save Attendance &amp; Alert Admin</span>`)}
        </button>
      `;
    }

    return `
      <div class="card-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="font-display text-lg font-bold">${esc(activeClass.gradeLabel)} · Daily Attendance</h2>
          <p class="text-xs text-slate-500 mt-0.5">${esc(state.selectedDate)} · ${activeClass.students.length} active students</p>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <button data-batch-class="${esc(activeClass.id)}" data-batch-status="P" class="h-10 px-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold cursor-pointer">All Present</button>
          <button data-batch-class="${esc(activeClass.id)}" data-batch-status="A" class="h-10 px-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 text-xs font-semibold cursor-pointer">All Absent</button>
          <button data-action="proceed-review" class="h-10 px-4 rounded-xl bg-[#0a2463] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <span>Review &amp; Save</span>
            ${icon('chevron-right', 'w-3.5 h-3.5 text-amber-400')}
          </button>
          <button data-action="exit-rollcall" class="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">Exit</button>
        </div>
      </div>

      ${
        leaveStudent
          ? `
        <div class="card-surface p-5 space-y-3 border-amber-300 dark:border-amber-700 animate-enter">
          <div class="flex items-center justify-between">
            <h3 class="font-display text-sm font-bold">Choose Leave Reason — ${esc(leaveStudent.name)}</h3>
            <button data-close-leave-sheet class="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer">Cancel</button>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
            ${LEAVE_ISSUE_REASONS.map(
              (r) => `
              <button data-mark-leave-reason="${esc(r.label)}" data-student-id="${esc(leaveStudent.id)}" class="p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#0a2463] text-xs font-semibold text-left cursor-pointer">${esc(r.label)}</button>
            `
            ).join('')}
          </div>
        </div>
      `
          : ''
      }

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        ${activeClass.students
          .map(
            (s) => `
          <div class="card-surface p-4 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-sm font-semibold text-slate-900 dark:text-white truncate">${esc(s.name)}</p>
              <p class="text-xs font-mono text-slate-500 mt-0.5">${esc(s.id)}${s.remark ? ` · ${esc(s.remark)}` : ''}</p>
              ${s.status === 'L' && s.leaveReason ? `<p class="text-[11px] text-amber-700 dark:text-amber-400 font-medium mt-0.5">${esc(s.leaveReason)}</p>` : ''}
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              ${(['P', 'A', 'L'] as const)
                .map(
                  (st) => `
                <button
                  data-mark-student="${esc(s.id)}"
                  data-mark-status="${st}"
                  class="w-11 h-11 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    s.status === st
                      ? st === 'P'
                        ? 'bg-emerald-600 text-white'
                        : st === 'A'
                        ? 'bg-red-600 text-white'
                        : 'bg-amber-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                  }"
                >${st}</button>
              `
                )
                .join('')}
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }

  if (state.teacherTab === 'leaves') {
    return `
      <div>
        <h2 class="font-display text-xl font-bold text-slate-900 dark:text-white">Student Leave Requests</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Accepting a leave automatically marks that student Present for the leave day(s)</p>
      </div>
      ${renderLeaveReviewCard(state.leaveRequests, 'Leave Requests for Your Class')}
    `;
  }

  if (state.teacherTab === 'subjects') {
    return `
      <div>
        <h2 class="font-display text-xl font-bold text-slate-900 dark:text-white">Subjects I Teach (${state.subjectClasses.length})</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Subject classes assigned by Admin (separate from daily attendance)</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${
          state.subjectClasses.length === 0
            ? `<div class="card-surface p-6 text-xs text-slate-500">No subjects assigned to you yet.</div>`
            : state.subjectClasses
                .map(
                  (sc) => `
              <div class="card-surface p-5 space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <span class="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-bold text-[#0a2463] dark:text-amber-300">${esc(sc.className)}</span>
                  <span class="text-xs font-mono text-slate-500">${sc.enrolledCount} students</span>
                </div>
                <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">${esc(sc.subjectName)}</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">${esc(sc.schedule)} · ${esc(sc.room)}</p>
              </div>
            `
                )
                .join('')
        }
      </div>
    `;
  }

  if (state.teacherTab === 'alerts') {
    return `
      <div class="flex items-center justify-between gap-2">
        <h2 class="font-display text-xl font-bold">Notifications &amp; Reminders</h2>
        <button data-action="mark-all-read" class="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">Mark All Read</button>
      </div>
      <div class="card-surface divide-y divide-slate-100 dark:divide-slate-800">
        ${
          state.notifications.length === 0
            ? `<div class="p-8 text-center text-xs text-slate-500">No notifications yet.</div>`
            : state.notifications
                .map(
                  (n) => `
              <div class="p-4 flex items-start justify-between gap-3 ${n.read ? 'opacity-65' : ''}">
                <div class="flex items-start gap-3 min-w-0">
                  <div class="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-[#0a2463] dark:text-amber-400 flex items-center justify-center shrink-0">
                    ${icon('bell', 'w-4 h-4')}
                  </div>
                  <div class="min-w-0">
                    <p class="text-sm font-semibold text-slate-900 dark:text-white">${esc(n.title)}</p>
                    <p class="text-xs text-slate-600 dark:text-slate-300 mt-0.5">${esc(n.message)}</p>
                    <p class="text-[11px] font-mono text-slate-400 mt-1">${esc(n.createdAt)}</p>
                  </div>
                </div>
                ${
                  !n.read
                    ? `<button type="button" data-mark-notif-read="${esc(n.id)}" class="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold shrink-0 cursor-pointer">Mark Read</button>`
                    : `<span class="text-xs text-emerald-600 font-semibold shrink-0">Read</span>`
                }
              </div>
            `
                )
                .join('')
        }
      </div>
    `;
  }

  if (state.teacherTab === 'modules') {
    return renderLockedModulesGrid();
  }

  if (state.teacherTab === 'profile') {
    return renderPasswordProfile(state);
  }

  const myClasses = state.classes.filter((c) => c.teacherId.toLowerCase() === state.currentUser.id.toLowerCase());
  const pendingLeaves = state.leaveRequests.filter((l) => l.status === 'Pending').length;
  return `
    ${renderDatePickerBar(state)}
    <div class="flex items-center justify-between gap-3 flex-wrap">
      <div>
        <h2 class="font-display text-xl font-bold">${esc(state.currentUser.schoolName || state.currentUser.campusName)} · Daily Roll Call (${myClasses.length})</h2>
        <p class="text-xs text-slate-500 mt-0.5">As Class Teacher, you take one daily roll call for your assigned class(es)</p>
      </div>
      ${
        pendingLeaves > 0
          ? `<button type="button" data-nav-tab="leaves" class="h-9 px-3.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-xs font-semibold cursor-pointer">${pendingLeaves} Leave Request(s) Waiting</button>`
          : ''
      }
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      ${
        myClasses.length === 0
          ? `<div class="card-surface p-6 text-xs text-slate-500">You are not assigned as Class Teacher for any class yet. Check "Subjects I Teach" or contact Admin.</div>`
          : myClasses
              .map(
                (c) => `
            <div class="card-surface p-5 space-y-4">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">${esc(c.gradeLabel)} · Daily Attendance</h3>
                  <p class="text-xs text-slate-500 mt-0.5">${esc(c.room)} · ${esc(c.timeRange)} · ${c.totalStudents} students</p>
                </div>
                <span class="inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                  c.status === 'marked' ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                }">
                  ${icon(c.status === 'marked' ? 'check-circle' : 'schedule', 'w-3.5 h-3.5')}
                  <span>${c.status === 'marked' ? 'Done' : 'Pending'}</span>
                </span>
              </div>
              <button data-open-class="${esc(c.id)}" class="w-full h-11 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer">
                <span>${c.status === 'marked' ? 'Update Today\'s Attendance' : 'Mark Daily Attendance'}</span>
                ${icon('chevron-right', 'w-4 h-4 text-amber-400')}
              </button>
            </div>
          `
              )
              .join('')
      }
    </div>
  `;
}

function renderStudentContent(state: PortalState): string {
  const ys = state.studentYearSummary;
  const quota = state.studentLeaveQuota;
  const present = ys ? ys.presentDays : state.studentRecentDays.filter((d) => d.status === 'Present').length;
  const absent = ys ? ys.absentDays : state.studentRecentDays.filter((d) => d.status === 'Absent').length;
  const leave = ys ? ys.leaveDays : state.studentRecentDays.filter((d) => d.status === 'Leave' || d.status === 'Late').length;
  const rate = ys ? ys.attendanceRate.toFixed(1) : present + absent + leave > 0 ? ((present / (present + absent + leave)) * 100).toFixed(1) : '100.0';
  const greetingName = state.currentUser.nickname || state.currentUser.name;

  if (state.studentTab === 'leave') {
    const mine = state.leaveRequests.filter((r) => r.studentId.toLowerCase() === state.currentUser.id.toLowerCase());
    const used = quota?.usedDays ?? 0;
    const limit = quota?.limit ?? state.annualLeaveLimit ?? DEFAULT_ANNUAL_LEAVE_LIMIT;
    const remaining = Math.max(0, limit - used);
    const limitReached = remaining <= 0;

    return `
      <div class="card-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="font-display text-base font-bold text-slate-900 dark:text-white">Annual Leave Limit (${quota?.year || new Date().getFullYear()})</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">You can request up to ${limit} leave days per year. Approved leaves automatically mark you Present.</p>
        </div>
        <div class="text-left sm:text-right shrink-0">
          <span class="font-display text-xl font-bold tabular-nums ${limitReached ? 'text-red-600' : 'text-[#0a2463] dark:text-amber-400'}">${used} / ${limit} Used</span>
          <p class="text-xs font-medium ${limitReached ? 'text-red-600' : 'text-emerald-700 dark:text-emerald-400'}">${remaining} leave day(s) left</p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form id="student-leave-form" class="lg:col-span-6 card-surface p-5 space-y-3.5">
          <div class="flex items-center gap-2">
            <span class="text-[#0a2463] dark:text-amber-400">${icon('leave', 'w-4 h-4')}</span>
            <h2 class="font-display text-lg font-bold">Apply for Leave</h2>
          </div>
          ${
            limitReached
              ? `<div class="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-200">You have reached your yearly limit of ${limit} leaves. Contact Admin if there is an emergency.</div>`
              : ''
          }
          <select name="type" ${limitReached ? 'disabled' : ''} class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs">
            <option value="Sick">Sick Leave</option>
            <option value="Family">Family Emergency</option>
            <option value="Other">Other</option>
          </select>
          <div class="grid grid-cols-2 gap-3">
            <input name="fromDate" type="date" value="${esc(state.selectedDate)}" ${limitReached ? 'disabled' : ''} required class="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs" />
            <input name="toDate" type="date" value="${esc(state.selectedDate)}" ${limitReached ? 'disabled' : ''} required class="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs" />
          </div>
          <textarea name="reason" rows="3" ${limitReached ? 'disabled' : ''} required placeholder="Write reason for leave..." class="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs"></textarea>
          <button type="submit" ${limitReached ? 'disabled' : ''} class="w-full h-11 rounded-xl bg-[#0a2463] hover:bg-[#13368a] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer">
            ${busyBtnContent(state, 'submit-leave', 'Send Leave Request')}
          </button>
        </form>

        <div class="lg:col-span-6 card-surface p-5 space-y-3">
          <h3 class="font-display text-base font-bold">My Leave History (${mine.length})</h3>
          <div class="divide-y divide-slate-100 dark:divide-slate-800">
            ${
              mine.length === 0
                ? `<p class="text-xs text-slate-500 py-4">No leave requests sent yet.</p>`
                : mine
                    .map(
                      (r) => `
                  <div class="py-3 flex items-center justify-between gap-3 text-xs">
                    <div class="min-w-0">
                      <p class="font-semibold text-slate-900 dark:text-white">${esc(r.type)} · ${esc(r.fromDate)} (${r.days}d)</p>
                      <p class="text-slate-500 truncate mt-0.5">${esc(r.reason)}</p>
                      ${r.autoMarkedPresent ? `<p class="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mt-0.5">Marked Present automatically</p>` : ''}
                    </div>
                    <span class="font-semibold shrink-0 ${
                      r.status === 'Approved'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : r.status === 'Rejected'
                        ? 'text-red-700 dark:text-red-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }">${r.status === 'Approved' ? 'Accepted' : r.status === 'Rejected' ? 'Rejected' : 'Waiting'}</span>
                  </div>
                `
                    )
                    .join('')
            }
          </div>
        </div>
      </div>
    `;
  }

  if (state.studentTab === 'classes') {
    return `
      <div>
        <h2 class="font-display text-xl font-bold text-slate-900 dark:text-white">My Class Subjects &amp; Teachers</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Subjects for ${esc(state.currentUser.className || 'your class')} · Attendance is marked day-wise by your Class Teacher</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${
          state.subjectClasses.length === 0
            ? `<div class="card-surface p-6 text-xs text-slate-500">No subjects added for ${esc(state.currentUser.className || 'your class')} yet.</div>`
            : state.subjectClasses
                .map(
                  (sc) => `
              <div class="card-surface p-5 space-y-3">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">${esc(sc.subjectName)}</h3>
                    <p class="text-xs font-mono text-slate-500 mt-0.5">${esc(sc.schedule)} · ${esc(sc.room)}</p>
                  </div>
                  <div class="w-10 h-10 rounded-full bg-[#0a2463] text-amber-300 font-display font-bold text-xs flex items-center justify-center shrink-0">
                    ${esc(sc.teacherInitials)}
                  </div>
                </div>
                <div class="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs">
                  <p class="font-semibold text-slate-900 dark:text-white">Teacher: ${esc(sc.teacherName)}</p>
                  ${sc.teacherSubjectDetails ? `<p class="text-[#0a2463] dark:text-amber-300 font-medium">${esc(sc.teacherSubjectDetails)}</p>` : ''}
                  ${sc.teacherBio ? `<p class="text-slate-500 dark:text-slate-400 leading-relaxed">${esc(sc.teacherBio)}</p>` : ''}
                </div>
              </div>
            `
                )
                .join('')
        }
      </div>
    `;
  }

  if (state.studentTab === 'modules') {
    return renderLockedModulesGrid();
  }

  if (state.studentTab === 'profile') {
    return renderPasswordProfile(state);
  }

  const usedLeaves = quota?.usedDays ?? ys?.leaveDaysUsed ?? 0;
  const maxLeaves = quota?.limit ?? ys?.annualLeaveLimit ?? state.annualLeaveLimit ?? DEFAULT_ANNUAL_LEAVE_LIMIT;

  return `
    <div class="card-surface p-6 bg-gradient-to-r from-[#0a2463] to-[#13368a] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg border border-amber-400/40">
      <div class="space-y-1">
        <span class="px-2.5 py-1 rounded-full bg-amber-400 text-[#071947] text-xs font-extrabold uppercase tracking-wider inline-block">Assigned Class Portal</span>
        <h2 class="font-display text-3xl font-extrabold tracking-tight text-white">${esc(state.currentUser.className || 'Student Class')}</h2>
        <p class="text-xs text-slate-200">Student ID: <span class="font-mono font-bold text-amber-300">${esc(state.currentUser.id)}</span> · School: ${esc(state.currentUser.schoolName || state.currentUser.campusName)}</p>
      </div>
      <div class="text-left sm:text-right shrink-0">
        <span class="text-xs text-slate-300 block font-medium">Attendance Rate</span>
        <span class="font-display text-3xl font-extrabold text-amber-400 tabular-nums">${rate}%</span>
      </div>
    </div>

    <div class="card-surface p-4 flex items-center justify-between gap-4">
      <div>
        <h2 class="font-display text-lg font-bold text-slate-900 dark:text-white">Hello, ${esc(greetingName)}</h2>
        <p class="text-xs text-slate-500 mt-0.5">${esc(state.currentUser.schoolName || state.currentUser.campusName)} · ${esc(state.currentUser.className || state.currentUser.subtitle)} · Leave Quota: ${usedLeaves}/${maxLeaves} used</p>
      </div>
      <div class="text-right">
        <span class="text-[11px] text-slate-500 block">Day-Wise Rate</span>
        <span class="font-display text-2xl font-bold text-[#0a2463] dark:text-amber-400 tabular-nums">${rate}%</span>
      </div>
    </div>

    <div class="grid grid-cols-3 gap-3 sm:gap-4">
      <div class="card-surface p-4 text-center"><span class="text-xs text-slate-500">Present Days</span><p class="font-display text-2xl font-bold text-emerald-600 tabular-nums mt-1">${present}</p></div>
      <div class="card-surface p-4 text-center"><span class="text-xs text-slate-500">Absent / Off</span><p class="font-display text-2xl font-bold text-red-600 tabular-nums mt-1">${absent}</p></div>
      <div class="card-surface p-4 text-center"><span class="text-xs text-slate-500">Leaves Left</span><p class="font-display text-2xl font-bold text-amber-600 tabular-nums mt-1">${Math.max(0, maxLeaves - usedLeaves)} / ${maxLeaves}</p></div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      ${renderWheelGraph(
        present,
        absent,
        leave,
        'My Attendance Wheel',
        'Your yearly day-wise attendance breakdown'
      )}
      ${
        ys
          ? renderMonthlyCatalogGraph(
              ys.monthlyCatalog,
              'My Monthly Attendance Catalog',
              'See how your daily attendance looks each month'
            )
          : ''
      }
    </div>

    <div class="card-surface p-5 space-y-3">
      <h3 class="font-display text-base font-bold">Recent Days (Day-Wise Roll Call)</h3>
      <div class="divide-y divide-slate-100 dark:divide-slate-800">
        ${
          state.studentRecentDays.length === 0
            ? `<p class="text-xs text-slate-500 py-3">No attendance saved yet. Updates show here when your Class Teacher marks daily attendance.</p>`
            : state.studentRecentDays
                .map(
                  (d) => `
              <div class="py-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p class="font-semibold text-slate-900 dark:text-white">${esc(d.dateLabel)} (${esc(d.dateKey)})</p>
                  <p class="text-slate-500 mt-0.5">${esc(d.teacher)}${d.note ? ` · ${esc(d.note)}` : ''}</p>
                </div>
                <span class="font-semibold ${
                  d.status === 'Present'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : d.status === 'Absent'
                    ? 'text-red-700 dark:text-red-400'
                    : 'text-amber-700 dark:text-amber-400'
                }">${esc(d.status)}</span>
              </div>
            `
                )
                .join('')
        }
      </div>
    </div>
  `;
}

function renderPasswordProfile(state: PortalState): string {
  const isTeacher = state.currentUser.role === 'teacher';
  const isStudent = state.currentUser.role === 'student';
  return `
    <div class="max-w-xl space-y-4">
      <div class="card-surface p-5 flex items-center gap-3.5">
        <div class="w-12 h-12 rounded-full bg-[#0a2463] text-amber-400 font-display font-bold text-sm flex items-center justify-center shrink-0">
          ${esc(state.currentUser.initials)}
        </div>
        <div class="min-w-0">
          <h2 class="font-display text-lg font-bold text-slate-900 dark:text-white truncate">${esc(state.currentUser.nickname || state.currentUser.name)}</h2>
          <p class="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">${esc(state.currentUser.id)} · ${esc(state.currentUser.className || state.currentUser.subtitle)}</p>
        </div>
      </div>

      <form id="update-profile-form" class="card-surface p-5 space-y-3.5">
        <div class="flex items-center gap-2">
          <span class="text-[#0a2463] dark:text-amber-400">${icon('profile', 'w-4 h-4')}</span>
          <h3 class="font-display text-sm font-bold">Edit My Profile &amp; Password</h3>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
          <input name="name" value="${esc(state.currentUser.name)}" required minlength="2" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">${isStudent ? 'Nickname (shown across your Student portal)' : 'Nickname / Short Title (optional)'}</label>
          <input name="nickname" value="${esc(state.currentUser.nickname || '')}" placeholder="e.g. Ahsan" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs" />
        </div>
        ${
          isTeacher
            ? `<div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Subjects &amp; Teaching Details (visible to Students)</label>
                <input name="subjectDetails" value="${esc(state.currentUser.subjectDetails || '')}" placeholder="e.g. Algebra, Geometry & Problem Solving" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs" />
              </div>`
            : ''
        }
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Short Bio / Intro</label>
          <textarea name="bio" rows="2" placeholder="Write a short introduction..." class="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs">${esc(state.currentUser.bio || '')}</textarea>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">New Password (leave empty to keep current; old password stops working once changed)</label>
          <input name="newPassword" type="password" minlength="6" placeholder="Minimum 6 characters" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs" />
        </div>
        <div class="flex flex-wrap items-center gap-2 pt-1">
          <button type="submit" class="h-10 px-4 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold cursor-pointer">
            ${busyBtnContent(state, 'update-profile', 'Save Profile')}
          </button>
          <button type="button" data-action="inner-forgot-password" class="h-10 px-3.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs font-semibold cursor-pointer">
            Forgot Password? Ask Admin
          </button>
        </div>
      </form>

      <div class="card-surface p-4 flex items-center justify-between gap-3 text-xs">
        <div>
          <p class="font-semibold text-slate-900 dark:text-white">Device Link Active</p>
          <p class="text-slate-500 dark:text-slate-400 mt-0.5">This device sends private alerts only for <span class="font-mono font-semibold">${esc(state.currentUser.id)}</span>.</p>
        </div>
        <span class="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-mono text-[11px] shrink-0">Active</span>
      </div>
    </div>
  `;
}

function renderFactoryResetModal(state: PortalState): string {
  if (!state.factoryResetModalOpen) return '';
  return `
    <div class="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div class="w-full max-w-md card-surface p-6 space-y-4 animate-enter">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <span class="w-9 h-9 rounded-xl bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-300 flex items-center justify-center">
              ${icon('alert', 'w-4 h-4')}
            </span>
            <div>
              <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">Confirm Complete Reset</h3>
              <p class="text-[11px] text-slate-500">${esc(state.currentUser.schoolName || state.currentUser.campusName)}</p>
            </div>
          </div>
          <button type="button" data-action="close-factory-reset-modal" class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 cursor-pointer">${icon('close', 'w-4 h-4')}</button>
        </div>
        <div class="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200 leading-relaxed">
          This permanently removes all Teachers, all Students (their IDs &amp; passwords), all daily attendance records, leaves, subjects, and notifications for this school. Only your Admin login stays active.
        </div>
        <form id="factory-reset-form" class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Type <span class="font-mono font-bold text-red-600">RESET</span> to confirm</label>
            <input name="confirmText" required autocomplete="off" placeholder="RESET" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-mono" />
          </div>
          <div class="flex gap-2">
            <button type="button" data-action="close-factory-reset-modal" class="flex-1 h-10 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
              Cancel
            </button>
            <button type="submit" ${state.busyAction === 'factory-reset' ? 'disabled' : ''} class="flex-1 h-10 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer">
              ${busyBtnContent(state, 'factory-reset', 'Wipe &amp; Reset All')}
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function formatSchoolExpiryLabel(school: SchoolTenant): {
  label: string;
  tone: 'active' | 'locked' | 'expired';
  planSummary: string;
} {
  const isExpired =
    school.expiresAt !== null &&
    Number.isFinite(Date.parse(school.expiresAt)) &&
    Date.now() > Date.parse(school.expiresAt);
  const planTitle =
    school.planType === 'lifetime'
      ? 'Lifetime'
      : school.planType === 'yearly'
      ? 'Yearly'
      : school.planType === 'monthly'
      ? 'Monthly'
      : 'Custom';

  if (school.isLocked) {
    return {
      label: 'Locked (Whole School Blocked)',
      tone: 'locked',
      planSummary: `${planTitle}${school.expiresAt ? ` · Until ${school.expiresAt.slice(0, 10)}` : ' · Unlimited'}`,
    };
  }
  if (isExpired && school.expiresAt) {
    return {
      label: `Expired (${school.expiresAt.slice(0, 10)})`,
      tone: 'expired',
      planSummary: `${planTitle} · Renewal Needed`,
    };
  }
  if (!school.expiresAt) {
    return { label: 'Active · Lifetime', tone: 'active', planSummary: 'Unlimited Access' };
  }
  const daysLeft = Math.max(0, Math.ceil((Date.parse(school.expiresAt) - Date.now()) / 86_400_000));
  return {
    label: `Active · ${daysLeft}d left`,
    tone: 'active',
    planSummary: `${planTitle} · Expires ${school.expiresAt.slice(0, 10)}`,
  };
}

function renderSuperAdminContent(state: PortalState): string {
  const overview = state.superAdminOverview;
  const schools = overview?.schools || [];
  const totals = overview?.totals || {
    totalSchools: schools.length,
    activeSchools: schools.length,
    lockedSchools: 0,
    expiredSchools: 0,
    totalTeachers: 0,
    totalStudents: 0,
  };

  if (state.superAdminTab === 'create') {
    return `
      <div class="max-w-2xl space-y-5">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h2 class="font-display text-xl font-bold text-slate-900 dark:text-white">Provision New School Portal</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Each school gets its own isolated Admin, Teacher &amp; Student portal with zero shared records.</p>
          </div>
          <button type="button" data-nav-tab="schools" class="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            ${icon('arrow-left', 'w-4 h-4')}
            <span>All Schools</span>
          </button>
        </div>

        <form id="superadmin-create-school-form" class="card-surface p-6 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">School Name *</label>
              <input name="name" required minlength="2" placeholder="e.g. Beacon Light Academy" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">School Code (optional)</label>
              <input name="code" placeholder="e.g. BLA-02" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Principal / Admin Name *</label>
              <input name="principalName" required minlength="2" placeholder="e.g. Mrs. Nadia Farooq" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Admin Login ID *</label>
              <input name="adminId" required minlength="3" placeholder="e.g. beacon_admin" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Admin Password *</label>
              <input name="adminPassword" type="text" required minlength="4" placeholder="Minimum 4 characters" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Starter Campus Mode</label>
              <select name="seedMode" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
                <option value="empty">Fresh Empty School (0 Teachers, 0 Students)</option>
                <option value="demo">Sample Starter School (Demo Faculty &amp; Classes)</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Access Plan Duration *</label>
              <select name="planType" data-action="create-plan-change" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
                <option value="monthly" ${state.createSchoolPlanType === 'monthly' ? 'selected' : ''}>Monthly (30 Days)</option>
                <option value="yearly" ${state.createSchoolPlanType === 'yearly' ? 'selected' : ''}>Yearly (365 Days)</option>
                <option value="custom" ${state.createSchoolPlanType === 'custom' ? 'selected' : ''}>Custom Days</option>
                <option value="lifetime" ${state.createSchoolPlanType === 'lifetime' ? 'selected' : ''}>Lifetime (No Expiry)</option>
              </select>
            </div>
            ${
              state.createSchoolPlanType === 'custom'
                ? `<div>
                    <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Number of Days</label>
                    <input name="customDays" type="number" min="1" max="3650" value="${state.createSchoolCustomDays}" required class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
                  </div>`
                : `<div class="flex items-end pb-1">
                    <p class="text-[11px] text-slate-500 dark:text-slate-400">When expired or locked, Admin, Teachers &amp; Students of that school cannot access the portal.</p>
                  </div>`
            }
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Max Students Capacity *</label>
              <input name="maxStudents" type="number" min="10" max="10000" value="500" required class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
              <p class="text-[10px] text-slate-400 mt-0.5">Enforces maximum student enrollments.</p>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Max Teachers Capacity *</label>
              <input name="maxTeachers" type="number" min="1" max="1000" value="50" required class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
              <p class="text-[10px] text-slate-400 mt-0.5">Enforces maximum faculty accounts.</p>
            </div>
          </div>

          <button type="submit" ${state.busyAction === 'create-school' ? 'disabled' : ''} class="w-full h-11 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer">
            ${busyBtnContent(state, 'create-school', 'Create Isolated School Portal')}
          </button>
        </form>
      </div>
    `;
  }

  return `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="font-display text-xl font-bold text-slate-900 dark:text-white">Multi-School Platform Control</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Grant time-bound access, manage school portals, and lock or unlock an entire school anytime.</p>
      </div>
      <div class="flex items-center gap-2">
        <button type="button" data-action="refresh-superadmin" class="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
          ${icon('refresh', 'w-4 h-4')}
          <span>Refresh</span>
        </button>
        <button type="button" data-nav-tab="create" class="h-10 px-4 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
          ${icon('user-plus', 'w-4 h-4 text-amber-400')}
          <span>Add School</span>
        </button>
      </div>
    </div>

    <div class="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
      <div class="card-surface p-4 flex items-start justify-between gap-2">
        <div>
          <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Total Schools</span>
          <p class="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">${totals.totalSchools}</p>
        </div>
        <div class="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-[#0a2463] dark:text-amber-400 flex items-center justify-center shrink-0">
          ${icon('overview', 'w-4 h-4')}
        </div>
      </div>
      <div class="card-surface p-4 flex items-start justify-between gap-2">
        <div>
          <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Active Portals</span>
          <p class="font-display text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">${totals.activeSchools}</p>
        </div>
        <div class="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
          ${icon('check-circle', 'w-4 h-4')}
        </div>
      </div>
      <div class="card-surface p-4 flex items-start justify-between gap-2">
        <div>
          <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Locked / Expired</span>
          <p class="font-display text-2xl font-bold text-red-600 dark:text-red-400 mt-1 tabular-nums">${totals.lockedSchools + totals.expiredSchools}</p>
        </div>
        <div class="w-9 h-9 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
          ${icon('lock', 'w-4 h-4')}
        </div>
      </div>
      <div class="card-surface p-4 flex items-start justify-between gap-2">
        <div>
          <span class="text-xs font-medium text-slate-500 dark:text-slate-400">All Enrolled Users</span>
          <p class="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">${totals.totalStudents + totals.totalTeachers}</p>
        </div>
        <div class="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-[#0a2463] dark:text-amber-400 flex items-center justify-center shrink-0">
          ${icon('users', 'w-4 h-4')}
        </div>
      </div>
    </div>

    <div class="space-y-3">
      ${schools.length === 0
        ? `
        <div class="card-surface p-8 text-center space-y-3">
          <div class="w-12 h-12 rounded-2xl bg-amber-400/10 text-amber-500 mx-auto flex items-center justify-center">
            ${icon('overview', 'w-6 h-6')}
          </div>
          <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">No Schools Loaded</h3>
          <p class="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">Click Refresh to synchronize with the server, or Add School to provision your first isolated campus portal.</p>
          <div class="flex items-center justify-center gap-2 pt-1">
            <button type="button" data-action="refresh-superadmin" class="h-9 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">Refresh</button>
            <button type="button" data-nav-tab="create" class="h-9 px-4 rounded-xl bg-[#0a2463] text-white text-xs font-semibold cursor-pointer">+ Add School</button>
          </div>
        </div>
        `
        : schools
            .map((school) => {
              const status = formatSchoolExpiryLabel(school);
              const statusClass =
                status.tone === 'active'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : status.tone === 'locked'
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-amber-700 dark:text-amber-400';

              return `
            <div class="card-surface p-5 space-y-4">
              <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div class="space-y-1 min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <h3 class="font-display text-base font-bold text-slate-900 dark:text-white truncate">${esc(school.name)}</h3>
                    <span class="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">${esc(school.code)}</span>
                  </div>
                  <p class="text-xs text-slate-600 dark:text-slate-300">
                    Principal: <strong>${esc(school.principalName)}</strong> · Admin Login ID: <span class="font-mono font-bold text-[#0a2463] dark:text-amber-300">${esc(school.adminId)}</span>
                  </p>
                  <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs pt-0.5">
                    <span class="font-semibold ${statusClass}">${esc(status.label)}</span>
                    <span class="text-slate-500 dark:text-slate-400">${esc(status.planSummary)}</span>
                    <span class="text-slate-600 dark:text-slate-300 tabular-nums">Capacity: ${school.teacherCount ?? 0}/${school.maxTeachers ?? 50} Teachers · ${school.studentCount ?? 0}/${school.maxStudents ?? 500} Students</span>
                  </div>
                </div>

                <div class="flex flex-wrap items-center gap-2 shrink-0">
                  ${
                    school.isLocked
                      ? `<button
                          type="button"
                          data-toggle-school-lock="${esc(school.id)}"
                          data-next-lock="false"
                          class="h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          ${icon('lock', 'w-3.5 h-3.5')}
                          <span>Unlock School</span>
                        </button>`
                      : `<button
                          type="button"
                          data-open-lock-school="${esc(school.id)}"
                          class="h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer bg-red-600 hover:bg-red-700 text-white"
                        >
                          ${icon('lock', 'w-3.5 h-3.5')}
                          <span>Lock Whole School</span>
                        </button>`
                  }
                  <button
                    type="button"
                    data-extend-school="${esc(school.id)}"
                    data-extend-days="30"
                    class="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#0a2463] text-xs font-semibold cursor-pointer"
                  >
                    +30 Days
                  </button>
                  <button
                    type="button"
                    data-extend-school="${esc(school.id)}"
                    data-extend-days="365"
                    class="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#0a2463] text-xs font-semibold cursor-pointer"
                  >
                    +1 Year
                  </button>
                  <button
                    type="button"
                    data-edit-school="${esc(school.id)}"
                    class="h-9 px-3.5 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold cursor-pointer"
                  >
                    Manage / Password
                  </button>
                </div>
              </div>
            </div>
          `;
            })
            .join('')}
    </div>
  `;
}

function renderEditSchoolModal(state: PortalState): string {
  const s = state.editingSchool;
  if (!s) return '';
  return `
    <div class="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div class="w-full max-w-lg card-surface p-6 space-y-4 animate-enter max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">Manage School · ${esc(s.name)}</h3>
            <p class="text-[11px] text-slate-500 font-mono">${esc(s.code)} · ${esc(s.id)}</p>
          </div>
          <button type="button" data-action="close-edit-school" class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 cursor-pointer">${icon('close', 'w-4 h-4')}</button>
        </div>

        <form id="superadmin-edit-school-form" class="space-y-3">
          <input type="hidden" name="schoolId" value="${esc(s.id)}" />
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">School Name</label>
              <input name="name" value="${esc(s.name)}" required minlength="2" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">School Code</label>
              <input name="code" value="${esc(s.code)}" required minlength="2" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Principal Name</label>
              <input name="principalName" value="${esc(s.principalName)}" required minlength="2" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Admin Login ID</label>
              <input name="adminId" value="${esc(s.adminId)}" required minlength="3" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">New Admin Password (optional)</label>
              <input name="adminPassword" type="text" minlength="4" placeholder="Leave blank to keep current" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Reset Plan Duration</label>
              <select name="planType" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
                <option value="">Keep current expiry</option>
                <option value="monthly">Set Monthly (30 Days from now)</option>
                <option value="yearly">Set Yearly (365 Days from now)</option>
                <option value="lifetime">Set Lifetime (No Expiry)</option>
              </select>
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Max Students Limit</label>
              <input name="maxStudents" type="number" min="10" max="10000" value="${s.maxStudents ?? 500}" required class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Max Teachers Limit</label>
              <input name="maxTeachers" type="number" min="1" max="1000" value="${s.maxTeachers ?? 50}" required class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Lock Notice (shown if locked)</label>
            <input name="lockReason" value="${esc(s.lockReason || '')}" placeholder="e.g. Subscription paused by Super Admin" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
          </div>
          <div class="flex flex-wrap items-center gap-2 pt-2">
            <button type="submit" ${state.busyAction === 'edit-school' ? 'disabled' : ''} class="flex-1 h-10 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold cursor-pointer">
              ${busyBtnContent(state, 'edit-school', 'Save School Changes')}
            </button>
            <button type="button" data-expire-school="${esc(s.id)}" class="h-10 px-3 rounded-xl border border-amber-400 dark:border-amber-700 text-amber-800 dark:text-amber-300 text-xs font-semibold cursor-pointer">
              Expire Trial Now
            </button>
            ${
              s.id !== 'school-main'
                ? `<button type="button" data-delete-school="${esc(s.id)}" class="h-10 px-3.5 rounded-xl border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-semibold cursor-pointer">Delete School</button>`
                : ''
            }
          </div>
        </form>
      </div>
    </div>
  `;
}

function renderUserPasswordModal(state: PortalState): string {
  const target = state.passwordModalUser;
  if (!target) return '';
  return `
    <div class="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div class="w-full max-w-md card-surface p-6 space-y-4 animate-enter">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">Change Password · ${esc(target.name)}</h3>
            <p class="text-[11px] text-slate-500 font-mono">${esc(target.id)} · ${esc(target.className)}</p>
          </div>
          <button type="button" data-action="close-pwd-modal" class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 cursor-pointer">${icon('close', 'w-4 h-4')}</button>
        </div>
        <form id="single-user-password-form" class="space-y-3">
          <input type="hidden" name="userId" value="${esc(target.id)}" />
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">New Password (min 4 characters)</label>
            <input name="password" required minlength="4" value="${esc(target.currentPassword || DEFAULT_RELATIVE_PASSWORD)}" placeholder="Enter new password" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
          </div>
          <div class="flex flex-wrap items-center gap-2 pt-1">
            <button type="submit" ${state.busyAction === 'single-pwd' ? 'disabled' : ''} class="flex-1 h-10 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold cursor-pointer">
              ${busyBtnContent(state, 'single-pwd', 'Save Password')}
            </button>
            <button type="button" data-reset-pwd-default="${esc(target.id)}" class="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">
              Reset to ${DEFAULT_RELATIVE_PASSWORD}
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function renderLockSchoolModal(state: PortalState): string {
  const s = state.lockingSchool;
  if (!s) return '';
  const defaultNotice =
    s.lockReason?.trim() ||
    'You are out of your paid plan — your trial or paid access period has completed. Please contact Super Admin to renew.';
  return `
    <div class="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div class="w-full max-w-md card-surface p-6 space-y-4 animate-enter">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">Lock Whole School · ${esc(s.name)}</h3>
            <p class="text-[11px] text-slate-500">Blocks Admin, all Teachers &amp; all Students from logging in or using the portal.</p>
          </div>
          <button type="button" data-action="close-lock-school" class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 cursor-pointer">${icon('close', 'w-4 h-4')}</button>
        </div>
        <form id="superadmin-lock-school-form" class="space-y-3">
          <input type="hidden" name="schoolId" value="${esc(s.id)}" />
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Admin Notice Message *</label>
            <textarea name="lockReason" rows="3" required placeholder="Enter notice shown when Admin tries to access..." class="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">${esc(defaultNotice)}</textarea>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <button type="button" data-lock-preset="You are out of your paid plan — your trial period has completed. Contact Super Admin to renew." class="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] cursor-pointer hover:border-[#0a2463]">Trial Completed</button>
            <button type="button" data-lock-preset="You are out of paid subscription time. Renew your school plan with Super Admin to restore access." class="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] cursor-pointer hover:border-[#0a2463]">Out of Paid Time</button>
            <button type="button" data-lock-preset="Portal temporarily suspended by Super Admin. Contact platform support." class="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] cursor-pointer hover:border-[#0a2463]">Admin Suspended</button>
          </div>
          <div class="flex gap-2 pt-1">
            <button type="button" data-action="close-lock-school" class="flex-1 h-10 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" ${state.busyAction === 'lock-school' ? 'disabled' : ''} class="flex-1 h-10 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer">
              ${busyBtnContent(state, 'lock-school', 'Lock Whole School')}
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}
