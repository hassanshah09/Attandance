import {
  ASSETS,
  AuditLogEvent,
  ClassSection,
  DailyTrendPoint,
  GRADE_CATALOG,
  LEAVE_ISSUE_REASONS,
  ProvisionedUser,
  StudentLeaveRequest,
  StudentRecentDay,
  StudentSubjectStat,
  TeacherAllocation,
  ThemeMode,
  UserNotification,
  UserProfile,
  UserRole,
  WatchlistStudent,
} from '../types/markit';

export type AdminTab = 'overview' | 'registry' | 'directory' | 'roster' | 'reports';
export type TeacherTab = 'today' | 'alerts' | 'profile';
export type StudentTab = 'today' | 'classes' | 'leave' | 'profile';

export interface PortalState {
  theme: ThemeMode;
  routePath: string;
  isAuthenticated: boolean;
  adminSetupRequired: boolean;
  currentUser: UserProfile;
  selectedDate: string;
  availableDates: string[];
  dailyTrend: DailyTrendPoint[];
  classes: ClassSection[];
  leaveRequests: StudentLeaveRequest[];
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
  activeClassId: string | null;
  teacherReviewStage: boolean;
  auditFilter: 'all' | 'edit' | 'leave' | 'roster';
  gradeFilter: string;
  dirSearch: string;
  classStatusFilter: 'all' | 'marked' | 'pending';
  inspectingClassId: string | null;
  editingTeacherId: string | null;
  leaveModalStudentId: string | null;
  mobileDrawerOpen: boolean;
  firebaseEmail: string | null;
  toast: string | null;
  loginError: string | null;
  issuedCred: { id: string; name: string; className: string; password: string } | null;
}

export function esc(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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
  | 'cloud'
  | 'refresh'
  | 'arrow-left'
  | 'chevron-right'
  | 'user-plus'
  | 'graduation'
  | 'lock';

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
    cloud:
      '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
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
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="${cls}" aria-hidden="true">${paths[name]}</svg>`;
}

export function renderLoginScreen(state: PortalState): string {
  const isAdminRoute = state.routePath.startsWith('/admin') || state.routePath.startsWith('/principal');
  const title = state.adminSetupRequired
    ? 'Initialize Campus Admin'
    : isAdminRoute
    ? 'Admin & Principal Sign In'
    : 'Sign in to MarkIt';

  return `
    <div class="min-h-screen bg-white dark:bg-[#070d1b] flex flex-col">
      <header class="topbar-suited px-4 sm:px-8 h-16 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl bg-[#091d4a] text-amber-400 flex items-center justify-center shadow-sm">
            ${icon('shield', 'w-5 h-5')}
          </div>
          <div class="leading-tight">
            <span class="font-display font-bold text-base text-slate-900 dark:text-white block">MarkIt</span>
            <span class="text-[11px] text-slate-500 dark:text-slate-400">Campus Attendance Portal</span>
          </div>
        </div>
        <button
          type="button"
          data-action="toggle-theme"
          aria-label="Toggle theme"
          class="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          ${icon(state.theme === 'light' ? 'moon' : 'sun', 'w-4 h-4')}
          <span class="hidden sm:inline">${state.theme === 'light' ? 'Dark' : 'Light'}</span>
        </button>
      </header>

      <main class="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div class="w-full max-w-[420px] card-surface overflow-hidden">
          <div class="p-6 sm:p-8 space-y-6">
            <div class="space-y-1.5">
              <div class="inline-flex items-center gap-2 text-xs font-medium text-[#0a2463] dark:text-amber-400">
                ${icon('lock', 'w-3.5 h-3.5')}
                <span>${state.adminSetupRequired ? 'First-Time Setup' : 'Authorized Campus Access'}</span>
              </div>
              <h1 class="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">${title}</h1>
              <p class="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                ${
                  state.adminSetupRequired
                    ? 'Create your master Admin & Principal account to provision Student & Teacher IDs.'
                    : 'Enter your assigned Student ID, Teacher ID, or Admin/Principal credentials.'
                }
              </p>
            </div>

            ${
              state.loginError
                ? `<div class="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 text-xs text-red-700 dark:text-red-300 font-medium flex items-center gap-2.5">
                    ${icon('alert', 'w-4 h-4 shrink-0')}
                    <span>${esc(state.loginError)}</span>
                  </div>`
                : ''
            }

            ${
              state.adminSetupRequired
                ? `
              <form id="setup-admin-form" class="space-y-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Admin ID</label>
                  <input name="adminId" value="admin" required class="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a2463]/20 focus:border-[#0a2463]" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Full Name</label>
                  <input name="name" value="Campus Admin &amp; Principal" required class="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a2463]/20 focus:border-[#0a2463]" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Password (min 6 chars)</label>
                  <input name="password" type="password" required minlength="6" placeholder="Create strong password" class="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a2463]/20 focus:border-[#0a2463]" />
                </div>
                <button type="submit" class="w-full h-11 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white font-display font-semibold text-sm transition-colors cursor-pointer">
                  Create Admin &amp; Launch
                </button>
              </form>
            `
                : `
              <form id="login-form" class="space-y-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">User ID</label>
                  <input name="userId" required placeholder="Enter your User ID" class="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a2463]/20 focus:border-[#0a2463]" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Password</label>
                  <input name="password" type="password" required placeholder="Enter assigned password" class="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a2463]/20 focus:border-[#0a2463]" />
                </div>
                <button type="submit" class="w-full h-11 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white font-display font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer">
                  <span>Sign In</span>
                  ${icon('chevron-right', 'w-4 h-4 text-amber-400')}
                </button>
              </form>
            `
            }
          </div>
        </div>
      </main>
    </div>
  `;
}

function getNavItems(role: UserRole): Array<{ id: string; label: string; shortLabel: string; iconName: IconName }> {
  if (role === 'admin') {
    return [
      { id: 'overview', label: 'Overview', shortLabel: 'Overview', iconName: 'overview' },
      { id: 'registry', label: 'Live Classes', shortLabel: 'Classes', iconName: 'classes' },
      { id: 'directory', label: 'IDs & Promote', shortLabel: 'IDs', iconName: 'directory' },
      { id: 'roster', label: 'Roster', shortLabel: 'Roster', iconName: 'roster' },
      { id: 'reports', label: 'Audit Log', shortLabel: 'Audit', iconName: 'audit' },
    ];
  }
  if (role === 'teacher') {
    return [
      { id: 'today', label: "Today's Classes", shortLabel: 'Classes', iconName: 'schedule' },
      { id: 'alerts', label: 'Alerts & Reminders', shortLabel: 'Alerts', iconName: 'alerts' },
      { id: 'profile', label: 'Profile', shortLabel: 'Profile', iconName: 'profile' },
    ];
  }
  return [
    { id: 'today', label: 'Home', shortLabel: 'Home', iconName: 'home' },
    { id: 'classes', label: 'My Subjects', shortLabel: 'Subjects', iconName: 'subjects' },
    { id: 'leave', label: 'Apply Leave', shortLabel: 'Leave', iconName: 'leave' },
    { id: 'profile', label: 'Profile', shortLabel: 'Profile', iconName: 'profile' },
  ];
}

export function renderAppShell(state: PortalState): string {
  const role = state.currentUser.role;
  const navItems = getNavItems(role);
  const activeTab = role === 'admin' ? state.adminTab : role === 'teacher' ? state.teacherTab : state.studentTab;
  const unreadCount = state.notifications.filter((n) => !n.read).length;

  const roleHeaderTitle =
    role === 'admin'
      ? 'Admin & Principal'
      : role === 'teacher'
      ? 'Faculty Workspace'
      : 'Student Portal';

  const roleSubtitle =
    role === 'admin'
      ? 'Admin & Principal'
      : role === 'teacher'
      ? 'Faculty Portal'
      : 'Student Portal';

  const sidebarContent = `
    <div class="h-full flex flex-col justify-between p-4">
      <div>
        <div class="flex items-center justify-between gap-2 px-2 py-1.5">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl bg-white/10 border border-amber-400/35 text-amber-400 flex items-center justify-center shrink-0">
              ${icon('shield', 'w-5 h-5')}
            </div>
            <div>
              <span class="font-display font-bold text-base text-white block leading-tight">MarkIt</span>
              <span class="text-[11px] font-medium text-amber-300/90 block">${roleSubtitle}</span>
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
                  class="w-full h-11 px-3 rounded-xl flex items-center justify-between text-sm transition-colors cursor-pointer ${
                    active
                      ? 'bg-white/12 text-white font-semibold ring-1 ring-amber-400/35'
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

      <div class="space-y-2.5 pt-4 border-t border-white/10">
        <div class="p-3 rounded-xl bg-white/8 border border-white/10 flex items-center gap-3">
          <div class="w-9 h-9 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 font-display font-bold text-xs flex items-center justify-center shrink-0">
            ${esc(state.currentUser.initials)}
          </div>
          <div class="min-w-0">
            <p class="text-xs font-semibold text-white truncate">${esc(state.currentUser.name)}</p>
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

  // Tablet Compact Navigation Rail (md to lg)
  const tabletRail = `
    <aside class="hidden md:flex lg:hidden w-20 shrink-0 sidebar-navy-gold sticky top-0 h-screen flex-col items-center justify-between py-4 px-2">
      <div class="flex flex-col items-center gap-5 w-full">
        <div class="w-10 h-10 rounded-xl bg-white/10 border border-amber-400/35 text-amber-400 flex items-center justify-center">
          ${icon('shield', 'w-5 h-5')}
        </div>
        <nav class="flex flex-col gap-1.5 w-full items-center">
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
                    ${icon(item.iconName, 'w-[18px] h-[18px]')}
                  </span>
                  <span class="text-[10px] font-medium truncate max-w-full">${esc(item.shortLabel)}</span>
                </button>
              `;
            })
            .join('')}
        </nav>
      </div>
      <div class="flex flex-col items-center gap-2 w-full">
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

  // Mobile Fixed Bottom Navigation Bar (< md)
  const mobileGridClass =
    navItems.length === 5 ? 'grid-cols-5' : navItems.length === 4 ? 'grid-cols-4' : 'grid-cols-3';
  const mobileBottomNav = `
    <nav class="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#091d4a] border-t border-white/10 px-1 grid ${mobileGridClass} items-center">
      ${navItems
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
  if (role === 'admin') {
    bodyHtml = renderAdminContent(state);
  } else if (role === 'teacher') {
    bodyHtml = renderTeacherContent(state);
  } else {
    bodyHtml = renderStudentContent(state);
  }

  return `
    <div class="min-h-screen flex bg-white dark:bg-[#070d1b] text-slate-900 dark:text-slate-100">
      <!-- Desktop Persistent Midnight Navy Sidebar -->
      <aside class="hidden lg:block w-64 shrink-0 sidebar-navy-gold sticky top-0 h-screen">
        ${sidebarContent}
      </aside>

      <!-- Tablet Compact Icon Rail -->
      ${tabletRail}

      <!-- Mobile Slide-Out Drawer -->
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

      <div class="flex-1 min-w-0 flex flex-col bg-white dark:bg-[#070d1b]">
        <!-- Crisp Frosted Top Bar -->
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
                ${roleHeaderTitle}
              </h1>
              <p class="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                ${esc(state.currentUser.name)} · ${esc(state.selectedDate)}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-action="enable-push"
              title="Enable Push Alerts"
              class="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span class="text-amber-600 dark:text-amber-400">${icon('bell-ring', 'w-4 h-4')}</span>
              <span class="hidden md:inline">Enable Alerts</span>
            </button>
            <button
              type="button"
              data-action="read-alerts"
              title="Notifications"
              class="relative h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              ${icon('bell', 'w-4 h-4')}
              <span class="hidden sm:inline">Alerts</span>
              ${
                unreadCount > 0
                  ? `<span class="px-1.5 py-0.5 rounded-md bg-[#0a2463] text-amber-300 text-[10px] font-bold tabular-nums">${unreadCount}</span>`
                  : ''
              }
            </button>
            <button
              type="button"
              data-action="toggle-theme"
              aria-label="Toggle theme"
              class="w-10 h-10 sm:w-auto sm:px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              ${icon(state.theme === 'light' ? 'moon' : 'sun', 'w-4 h-4')}
              <span class="hidden md:inline">${state.theme === 'light' ? 'Dark' : 'Light'}</span>
            </button>
          </div>
        </header>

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
        <label class="text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">Date</label>
        <input
          type="date"
          data-action="change-date"
          value="${esc(state.selectedDate)}"
          class="h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-medium text-slate-800 dark:text-slate-200"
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
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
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

function renderAdminContent(state: PortalState): string {
  const marked = state.classes.filter((c) => c.status === 'marked');
  const pending = state.classes.filter((c) => c.status !== 'marked');
  const markedStudents = marked.flatMap((c) => c.students);
  const present = markedStudents.filter((s) => s.status === 'P').length;
  const absent = markedStudents.filter((s) => s.status === 'A').length;
  const leave = markedStudents.filter((s) => s.status === 'L').length;
  const rate = markedStudents.length > 0 ? ((present / markedStudents.length) * 100).toFixed(1) : '—';

  if (state.adminTab === 'overview') {
    return `
      ${renderDatePickerBar(state)}

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="font-display text-xl font-bold text-slate-900 dark:text-white">Campus Attendance Overview</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Live cross-device roll call · ${esc(state.selectedDate)}</p>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <button data-action="export-attendance-csv" class="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
            ${icon('download', 'w-4 h-4')}
            <span>Export Excel (.csv)</span>
          </button>
          ${
            pending.length > 0
              ? `<button data-action="broadcast-reminder" class="h-10 px-4 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
                  <span class="text-amber-400">${icon('send', 'w-4 h-4')}</span>
                  <span>Remind Pending (${pending.length})</span>
                </button>`
              : ''
          }
        </div>
      </div>

      <div class="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div class="card-surface p-4 flex items-start justify-between gap-2">
          <div>
            <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Attendance Rate</span>
            <p class="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">${rate}${rate === '—' ? '' : '%'}</p>
          </div>
          <div class="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-[#0a2463] dark:text-amber-400 flex items-center justify-center shrink-0">
            ${icon('overview', 'w-4 h-4')}
          </div>
        </div>
        <div class="card-surface p-4 flex items-start justify-between gap-2">
          <div>
            <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Classes Marked</span>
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

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-7 card-surface p-5 space-y-4">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="text-amber-600 dark:text-amber-400">${icon('schedule', 'w-4 h-4')}</span>
              <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">Pending Submissions (${pending.length})</h3>
            </div>
            <span class="text-xs text-slate-500">Live teacher reminders</span>
          </div>
          ${
            pending.length === 0
              ? `<div class="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 text-xs font-medium text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5">
                  ${icon('check-circle', 'w-4 h-4 shrink-0')}
                  <span>All classes have submitted attendance for ${esc(state.selectedDate)}.</span>
                </div>`
              : `<div class="divide-y divide-slate-100 dark:divide-slate-800">
                  ${pending
                    .map(
                      (c) => `
                    <div class="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                      <div class="min-w-0">
                        <p class="text-sm font-semibold text-slate-900 dark:text-white truncate">${esc(c.gradeLabel)} · ${esc(c.subject)}</p>
                        <p class="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">${esc(c.teacherName)} · ${esc(c.teacherId)} · ${c.totalStudents} students</p>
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
            <span class="text-[#0a2463] dark:text-amber-400">${icon('cloud', 'w-4 h-4')}</span>
            <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">Cloud Firestore &amp; Watchlist</h3>
          </div>
          ${
            state.firebaseEmail
              ? `<div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
                  <span class="font-medium text-slate-700 dark:text-slate-200 truncate">Synced: ${esc(state.firebaseEmail)}</span>
                  <button data-action="sync-firestore" class="h-9 px-3 rounded-lg bg-[#0a2463] text-white font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer">
                    ${icon('refresh', 'w-3.5 h-3.5')}
                    <span>Sync</span>
                  </button>
                </div>`
              : `<div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3 text-xs">
                  <span class="text-slate-600 dark:text-slate-300">Connect Google to mirror daily records to Cloud Firestore</span>
                  <button data-action="link-google" class="h-9 px-3.5 rounded-lg bg-[#0a2463] hover:bg-[#13368a] text-white font-semibold shrink-0 cursor-pointer">Connect</button>
                </div>`
          }
          <div class="space-y-2">
            <p class="text-xs font-semibold text-slate-500 dark:text-slate-400">Attendance Watchlist</p>
            ${
              state.watchlist.length === 0
                ? `<p class="text-xs text-slate-500 py-2">No students currently flagged for consecutive absences.</p>`
                : state.watchlist
                    .map(
                      (w) => `
                    <div class="p-3 rounded-xl bg-red-50/60 dark:bg-red-950/25 border border-red-200/80 dark:border-red-900/60 flex items-center justify-between gap-2 text-xs">
                      <div class="min-w-0">
                        <p class="font-semibold text-red-900 dark:text-red-200 truncate">${esc(w.name)} · ${esc(w.id)}</p>
                        <p class="text-red-700 dark:text-red-300 mt-0.5">${esc(w.gradeSection)} · ${w.consecutiveDays}d absent</p>
                      </div>
                      <button data-notify-guardian="${esc(w.id)}" ${w.notified ? 'disabled' : ''} class="h-9 px-3 rounded-lg bg-white dark:bg-slate-900 border border-red-200 dark:border-red-800 font-semibold shrink-0 cursor-pointer disabled:opacity-50">
                        ${w.notified ? 'Notified' : 'Alert'}
                      </button>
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

  if (state.adminTab === 'registry') {
    const filtered = state.classes.filter((c) =>
      state.classStatusFilter === 'all' ? true : state.classStatusFilter === 'marked' ? c.status === 'marked' : c.status !== 'marked'
    );
    const inspecting = state.classes.find((c) => c.id === state.inspectingClassId);

    return `
      ${renderDatePickerBar(state)}
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
          ${(['all', 'marked', 'pending'] as const)
            .map(
              (f) => `
            <button data-class-filter="${f}" class="h-9 px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                state.classStatusFilter === f
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }">${f === 'all' ? 'All Classes' : f === 'marked' ? 'Submitted' : 'Pending'}</button>
          `
            )
            .join('')}
        </div>
        <button data-action="export-attendance-csv" class="h-10 px-4 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
          ${icon('download', 'w-4 h-4 text-amber-400')}
          <span>Export Excel (.csv)</span>
        </button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        ${filtered
          .map((c) => {
            const p = c.students.filter((s) => s.status === 'P').length;
            const a = c.students.filter((s) => s.status === 'A').length;
            const l = c.students.filter((s) => s.status === 'L').length;
            return `
              <div class="card-surface p-4 space-y-3">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <h3 class="font-display text-sm font-bold text-slate-900 dark:text-white truncate">${esc(c.gradeLabel)} · ${esc(c.subject)}</h3>
                    <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">${esc(c.teacherName)} · ${esc(c.teacherId)}</p>
                  </div>
                  <span class="inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                    c.status === 'marked'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }">
                    ${icon(c.status === 'marked' ? 'check-circle' : 'schedule', 'w-3.5 h-3.5')}
                    <span>${c.status === 'marked' ? 'Marked' : 'Pending'}</span>
                  </span>
                </div>
                <div class="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums pt-1 border-t border-slate-100 dark:border-slate-800">
                  Present ${p} · Absent ${a} · Leave ${l} · Total ${c.students.length}
                </div>
                <button data-inspect-class="${esc(c.id)}" class="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#0a2463] hover:text-[#0a2463] dark:hover:text-amber-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
                  <span>Inspect Student Roll</span>
                  ${icon('chevron-right', 'w-3.5 h-3.5')}
                </button>
              </div>
            `;
          })
          .join('')}
      </div>

      ${
        inspecting
          ? `
        <div class="card-surface p-5 space-y-4">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h3 class="font-display text-base font-bold">${esc(inspecting.gradeLabel)} Student Breakdown</h3>
              <p class="text-xs text-slate-500">${esc(state.selectedDate)} · ${inspecting.students.length} students</p>
            </div>
            <button data-inspect-class="" class="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer">
              ${icon('close', 'w-3.5 h-3.5')}
              <span>Close</span>
            </button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto">
            ${inspecting.students
              .map(
                (s) => `
              <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 flex items-center justify-between text-xs">
                <div class="min-w-0">
                  <p class="font-semibold text-slate-900 dark:text-white truncate">${esc(s.name)}</p>
                  <p class="font-mono text-[11px] text-slate-500">${esc(s.id)}</p>
                </div>
                <span class="w-7 h-7 rounded-lg font-bold inline-flex items-center justify-center shrink-0 ${
                  s.status === 'P'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : s.status === 'A'
                    ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                }">${s.status}</span>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `
          : ''
      }
    `;
  }

  if (state.adminTab === 'directory') {
    const users = state.directory.filter((u) => {
      const gradeOk = u.role === 'teacher' ? true : u.className === state.gradeFilter;
      const q = state.dirSearch.trim().toLowerCase();
      const searchOk = !q || u.id.toLowerCase().includes(q) || u.name.toLowerCase().includes(q);
      return gradeOk && searchOk;
    });

    return `
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="font-display text-xl font-bold text-slate-900 dark:text-white">IDs, Excel Sheets &amp; Promotion</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Issue login credentials and download class Excel CSV sheets</p>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <button data-bulk-excel="${esc(state.gradeFilter)}" class="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
            ${icon('download', 'w-4 h-4 text-amber-600 dark:text-amber-400')}
            <span>Issue &amp; Excel (${esc(state.gradeFilter)})</span>
          </button>
          <button data-promote-class="${esc(state.gradeFilter)}" class="h-10 px-4 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
            ${icon('graduation', 'w-4 h-4 text-amber-400')}
            <span>Promote ${esc(state.gradeFilter)}</span>
          </button>
        </div>
      </div>

      ${
        state.issuedCred
          ? `
        <div class="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-3 text-xs">
          <div class="flex items-center gap-2.5">
            ${icon('key', 'w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0')}
            <div>
              <strong class="text-emerald-900 dark:text-emerald-200">Issued Credential:</strong>
              <span class="font-mono ml-1.5 text-slate-800 dark:text-slate-200">${esc(state.issuedCred.id)} · Password: <strong>${esc(state.issuedCred.password)}</strong></span>
            </div>
          </div>
          <button data-action="dismiss-cred" class="text-emerald-800 dark:text-emerald-300 font-semibold cursor-pointer">Dismiss</button>
        </div>
      `
          : ''
      }

      <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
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

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form id="provision-user-form" class="lg:col-span-4 card-surface p-5 space-y-3.5">
          <div class="flex items-center gap-2">
            <span class="text-[#0a2463] dark:text-amber-400">${icon('user-plus', 'w-4 h-4')}</span>
            <h3 class="font-display text-sm font-bold">Provision New ID</h3>
          </div>
          <select name="role" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
            <option value="student">Student (${esc(state.gradeFilter)})</option>
            <option value="teacher">Teacher (Faculty)</option>
          </select>
          <input name="id" required placeholder="User ID" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
          <input name="name" required placeholder="Full Name" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
          <input name="password" placeholder="Custom Password (optional)" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
          <button type="submit" class="w-full h-10 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold cursor-pointer">Create &amp; Issue ID</button>
        </form>

        <div class="lg:col-span-8 card-surface p-5 space-y-3">
          <div class="relative">
            <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">${icon('search', 'w-4 h-4')}</span>
            <input data-action="dir-search" value="${esc(state.dirSearch)}" placeholder="Search ID or name..." class="w-full h-10 pl-10 pr-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
          </div>
          <div class="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto">
            ${users
              .slice(0, 80)
              .map(
                (u) => `
              <div class="py-3 flex items-center justify-between gap-2 text-xs">
                <div class="min-w-0">
                  <p class="font-semibold text-slate-900 dark:text-white truncate">${esc(u.name)} <span class="font-mono font-normal text-slate-500">· ${esc(u.id)}</span></p>
                  <p class="text-[11px] text-slate-500 mt-0.5">${esc(u.className)} · ${u.hasPassword ? 'Active' : 'Pending Activation'}</p>
                </div>
                ${
                  u.role !== 'admin'
                    ? `<button data-reset-pwd="${esc(u.id)}" class="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#0a2463] text-xs font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer">
                        ${icon('key', 'w-3.5 h-3.5')}
                        <span>Reset Pwd</span>
                      </button>`
                    : ''
                }
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  if (state.adminTab === 'roster') {
    const editing = state.teacherAllocations.find((t) => t.teacherId === state.editingTeacherId);
    return `
      <div>
        <h2 class="font-display text-xl font-bold text-slate-900 dark:text-white">Teacher Roster Assignment</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Assign grade sections and notify faculty immediately</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${state.teacherAllocations
          .map(
            (t) => `
          <div class="card-surface p-5 space-y-3">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <h3 class="font-display text-sm font-bold text-slate-900 dark:text-white truncate">${esc(t.name)} · <span class="font-mono font-normal text-slate-500">${esc(t.teacherId)}</span></h3>
                <p class="text-xs text-slate-500 mt-0.5">${esc(t.subject)} · ${esc(t.wing)}</p>
              </div>
              <button data-edit-roster="${esc(t.teacherId)}" class="h-9 px-3 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold shrink-0 cursor-pointer">
                Edit Sections
              </button>
            </div>
            <div class="text-xs font-mono text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
              ${
                t.assignedSectionCodes.length === 0
                  ? `<span class="text-slate-400 font-sans">No sections assigned</span>`
                  : `Sections: ${t.assignedSectionCodes.map((c) => esc(c)).join(' · ')}`
              }
            </div>
          </div>
        `
          )
          .join('')}
      </div>

      ${
        editing
          ? `
        <form id="roster-assign-form" data-teacher-id="${esc(editing.teacherId)}" class="card-surface p-5 space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="font-display text-base font-bold">Assign Sections — ${esc(editing.name)}</h3>
            <button type="button" data-edit-roster="" class="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer">Cancel</button>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
            ${GRADE_CATALOG.map((g) => {
              const checked = editing.assignedSectionCodes.includes(g.code);
              return `
                <label class="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                  <input type="checkbox" name="code" value="${esc(g.code)}" ${checked ? 'checked' : ''} class="accent-[#0a2463]" />
                  <span>${esc(g.name)} (${esc(g.code)})</span>
                </label>
              `;
            }).join('')}
          </div>
          <button type="submit" class="h-10 px-5 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold cursor-pointer">
            Publish Roster Update
          </button>
        </form>
      `
          : ''
      }
    `;
  }

  const filteredAudits = state.auditEvents.filter((e) => state.auditFilter === 'all' || e.category === state.auditFilter);
  const editCount = state.auditEvents.filter((e) => e.category === 'edit').length;
  const leaveCount = state.auditEvents.filter((e) => e.category === 'leave').length;

  return `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="font-display text-xl font-bold text-slate-900 dark:text-white">Audit Log &amp; Leave Feed</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Institutional compliance, edits, and leave approvals</p>
      </div>
      <div class="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
        ${state.auditEvents.length} Events · ${editCount} Edits · ${leaveCount} Leave Issues
      </div>
    </div>

    <div class="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
      ${(
        [
          ['all', 'All Events'],
          ['edit', 'Attendance Edits'],
          ['leave', 'Leave Issues'],
          ['roster', 'Roster Changes'],
        ] as const
      )
        .map(
          ([k, lbl]) => `
        <button data-audit-filter="${k}" class="h-9 px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            state.auditFilter === k
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }">${lbl}</button>
      `
        )
        .join('')}
    </div>

    ${
      state.leaveRequests.length > 0
        ? `
      <div class="card-surface p-5 space-y-3">
        <h3 class="font-display text-sm font-bold">Student Leave Requests (${state.leaveRequests.length})</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${state.leaveRequests
            .map(
              (r) => `
            <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-3">
              <div class="min-w-0 text-xs">
                <p class="font-semibold text-slate-900 dark:text-white truncate">${esc(r.studentName)} · ${esc(r.studentId)} · ${esc(r.type)}</p>
                <p class="text-slate-500 truncate mt-0.5">${esc(r.fromDate)} → ${esc(r.toDate)} (${r.days}d)</p>
                <p class="text-slate-600 dark:text-slate-300 truncate mt-0.5">${esc(r.reason)}</p>
              </div>
              <div class="shrink-0">
                ${
                  r.status === 'Pending'
                    ? `<button data-approve-leave="${esc(r.id)}" class="h-9 px-3.5 rounded-lg bg-[#0a2463] text-white text-xs font-semibold cursor-pointer">Approve</button>`
                    : `<span class="text-xs font-semibold text-emerald-700 dark:text-emerald-400">${esc(r.status)}</span>`
                }
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `
        : ''
    }

    <div class="card-surface divide-y divide-slate-100 dark:divide-slate-800">
      ${
        filteredAudits.length === 0
          ? `<div class="p-8 text-center text-xs text-slate-500">No audit events recorded yet. Events populate automatically as attendance, leaves, and credentials are updated.</div>`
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
                  <p class="text-[11px] text-slate-500">Actor: ${esc(evt.actor)}</p>
                </div>
                <div class="shrink-0">
                  ${
                    evt.acknowledged
                      ? `<span class="inline-flex items-center gap-1 text-xs font-medium text-slate-500">${icon('check-circle', 'w-3.5 h-3.5 text-emerald-600')} Acknowledged</span>`
                      : `<button data-ack-audit="${esc(evt.id)}" class="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#0a2463] text-xs font-semibold cursor-pointer">Acknowledge</button>`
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
            <h2 class="font-display text-lg font-bold">Review &amp; Submit — ${esc(activeClass.gradeLabel)}</h2>
            <p class="text-xs text-slate-500 mt-0.5">${esc(state.selectedDate)} · ${esc(activeClass.subject)}</p>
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
          ${icon('send', 'w-4 h-4 text-amber-400')}
          <span>Submit Attendance &amp; Notify Admin</span>
        </button>
      `;
    }

    return `
      <div class="card-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="font-display text-lg font-bold">${esc(activeClass.gradeLabel)} · ${esc(activeClass.subject)}</h2>
          <p class="text-xs text-slate-500 mt-0.5">${esc(state.selectedDate)} · ${activeClass.students.length} students</p>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <button data-batch-class="${esc(activeClass.id)}" data-batch-status="P" class="h-10 px-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold cursor-pointer">All P</button>
          <button data-batch-class="${esc(activeClass.id)}" data-batch-status="A" class="h-10 px-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 text-xs font-semibold cursor-pointer">All A</button>
          <button data-action="proceed-review" class="h-10 px-4 rounded-xl bg-[#0a2463] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <span>Review &amp; Submit</span>
            ${icon('chevron-right', 'w-3.5 h-3.5 text-amber-400')}
          </button>
          <button data-action="exit-rollcall" class="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">Exit</button>
        </div>
      </div>

      ${
        leaveStudent
          ? `
        <div class="card-surface p-5 space-y-3 border-amber-300 dark:border-amber-700">
          <div class="flex items-center justify-between">
            <h3 class="font-display text-sm font-bold">Select Leave Reason — ${esc(leaveStudent.name)}</h3>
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
              <p class="text-xs font-mono text-slate-500 mt-0.5">${esc(s.id)} · ${esc(s.rollCode)}</p>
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
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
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

  if (state.teacherTab === 'alerts') {
    return `
      <div class="flex items-center justify-between gap-2">
        <h2 class="font-display text-xl font-bold">Reminders &amp; Notifications</h2>
        <button data-action="read-alerts" class="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">Mark All Read</button>
      </div>
      <div class="card-surface divide-y divide-slate-100 dark:divide-slate-800">
        ${
          state.notifications.length === 0
            ? `<div class="p-8 text-center text-xs text-slate-500">No alerts yet. Admin reminders appear here in real time.</div>`
            : state.notifications
                .map(
                  (n) => `
              <div class="p-4 flex items-start gap-3">
                <div class="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-[#0a2463] dark:text-amber-400 flex items-center justify-center shrink-0">
                  ${icon('bell', 'w-4 h-4')}
                </div>
                <div class="min-w-0">
                  <p class="text-sm font-semibold text-slate-900 dark:text-white">${esc(n.title)}</p>
                  <p class="text-xs text-slate-600 dark:text-slate-300 mt-0.5">${esc(n.message)}</p>
                  <p class="text-[11px] font-mono text-slate-400 mt-1">${esc(n.createdAt)}</p>
                </div>
              </div>
            `
                )
                .join('')
        }
      </div>
    `;
  }

  if (state.teacherTab === 'profile') {
    return renderPasswordProfile(state);
  }

  const myClasses = state.classes.filter((c) => c.teacherId.toLowerCase() === state.currentUser.id.toLowerCase());
  return `
    ${renderDatePickerBar(state)}
    <h2 class="font-display text-xl font-bold">Assigned Classes (${myClasses.length})</h2>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      ${
        myClasses.length === 0
          ? `<div class="card-surface p-6 text-xs text-slate-500">No sections assigned yet. Ask Admin to allocate sections to ${esc(state.currentUser.id)}.</div>`
          : myClasses
              .map(
                (c) => `
            <div class="card-surface p-5 space-y-4">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <h3 class="font-display text-base font-bold text-slate-900 dark:text-white">${esc(c.gradeLabel)} · ${esc(c.subject)}</h3>
                  <p class="text-xs text-slate-500 mt-0.5">${esc(c.room)} · ${esc(c.timeRange)} · ${c.totalStudents} students</p>
                </div>
                <span class="inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                  c.status === 'marked' ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                }">
                  ${icon(c.status === 'marked' ? 'check-circle' : 'schedule', 'w-3.5 h-3.5')}
                  <span>${c.status === 'marked' ? 'Submitted' : 'Pending'}</span>
                </span>
              </div>
              <button data-open-class="${esc(c.id)}" class="w-full h-11 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer">
                <span>${c.status === 'marked' ? 'Edit Attendance (24h Window)' : 'Start Roll Call'}</span>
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
  const present = state.studentRecentDays.filter((d) => d.status === 'Present').length;
  const absent = state.studentRecentDays.filter((d) => d.status === 'Absent').length;
  const leave = state.studentRecentDays.filter((d) => d.status === 'Late').length;
  const total = present + absent + leave;
  const rate = total > 0 ? ((present / total) * 100).toFixed(1) : '100.0';

  if (state.studentTab === 'leave') {
    const mine = state.leaveRequests.filter((r) => r.studentId.toLowerCase() === state.currentUser.id.toLowerCase());
    return `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form id="student-leave-form" class="lg:col-span-6 card-surface p-5 space-y-3.5">
          <div class="flex items-center gap-2">
            <span class="text-[#0a2463] dark:text-amber-400">${icon('leave', 'w-4 h-4')}</span>
            <h2 class="font-display text-lg font-bold">Apply for Leave</h2>
          </div>
          <select name="type" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
            <option value="Sick">Sick Leave</option>
            <option value="Family">Family Emergency</option>
            <option value="Other">Other</option>
          </select>
          <div class="grid grid-cols-2 gap-3">
            <input name="fromDate" type="date" value="${esc(state.selectedDate)}" required class="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
            <input name="toDate" type="date" value="${esc(state.selectedDate)}" required class="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
          </div>
          <textarea name="reason" rows="3" required placeholder="Reason for leave..." class="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"></textarea>
          <button type="submit" class="w-full h-11 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold cursor-pointer">Submit Leave Request</button>
        </form>

        <div class="lg:col-span-6 card-surface p-5 space-y-3">
          <h3 class="font-display text-base font-bold">Leave History (${mine.length})</h3>
          <div class="divide-y divide-slate-100 dark:divide-slate-800">
            ${
              mine.length === 0
                ? `<p class="text-xs text-slate-500 py-4">No leave requests submitted yet.</p>`
                : mine
                    .map(
                      (r) => `
                  <div class="py-3 flex items-center justify-between gap-3 text-xs">
                    <div class="min-w-0">
                      <p class="font-semibold text-slate-900 dark:text-white">${esc(r.type)} · ${esc(r.fromDate)}</p>
                      <p class="text-slate-500 truncate mt-0.5">${esc(r.reason)}</p>
                    </div>
                    <span class="font-semibold shrink-0 ${
                      r.status === 'Approved' ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                    }">${esc(r.status)}</span>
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
      <h2 class="font-display text-xl font-bold">Subject-Wise Attendance</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${
          state.studentSubjects.length === 0
            ? `<div class="card-surface p-6 text-xs text-slate-500">Subject breakdowns populate once teachers submit attendance.</div>`
            : state.studentSubjects
                .map(
                  (s) => `
              <div class="card-surface p-5 space-y-2.5">
                <div class="flex items-center justify-between">
                  <span class="font-semibold text-sm text-slate-900 dark:text-white">${esc(s.subject)}</span>
                  <span class="font-mono font-bold text-sm text-[#0a2463] dark:text-amber-400 tabular-nums">${s.percentage.toFixed(1)}%</span>
                </div>
                <div class="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div class="h-full bg-[#0a2463] dark:bg-amber-400 rounded-full" style="width:${Math.min(100, Math.max(0, s.percentage))}%"></div>
                </div>
                <p class="text-xs text-slate-500">${esc(s.teacher)} · ${esc(s.room)} · ${s.attended}/${s.total}</p>
              </div>
            `
                )
                .join('')
        }
      </div>
    `;
  }

  if (state.studentTab === 'profile') {
    return renderPasswordProfile(state);
  }

  return `
    <div class="card-surface p-5 flex items-center justify-between gap-4">
      <div>
        <h2 class="font-display text-xl font-bold text-slate-900 dark:text-white">Hello, ${esc(state.currentUser.name)}</h2>
        <p class="text-xs text-slate-500 mt-0.5">${esc(state.currentUser.className || state.currentUser.subtitle)} · ${esc(state.currentUser.id)}</p>
      </div>
      <div class="text-right">
        <span class="text-[11px] text-slate-500 block">Overall</span>
        <span class="font-display text-2xl font-bold text-[#0a2463] dark:text-amber-400 tabular-nums">${total > 0 ? `${rate}%` : '—'}</span>
      </div>
    </div>
    <div class="grid grid-cols-3 gap-3 sm:gap-4">
      <div class="card-surface p-4 text-center"><span class="text-xs text-slate-500">Present</span><p class="font-display text-2xl font-bold text-emerald-600 tabular-nums mt-1">${present}</p></div>
      <div class="card-surface p-4 text-center"><span class="text-xs text-slate-500">Absent</span><p class="font-display text-2xl font-bold text-red-600 tabular-nums mt-1">${absent}</p></div>
      <div class="card-surface p-4 text-center"><span class="text-xs text-slate-500">Leave</span><p class="font-display text-2xl font-bold text-amber-600 tabular-nums mt-1">${leave}</p></div>
    </div>
    <div class="card-surface p-5 space-y-3">
      <h3 class="font-display text-base font-bold">Recent Activity</h3>
      <div class="divide-y divide-slate-100 dark:divide-slate-800">
        ${
          state.studentRecentDays.length === 0
            ? `<p class="text-xs text-slate-500 py-3">No marked sessions yet. Records appear live as your teacher submits roll call.</p>`
            : state.studentRecentDays
                .map(
                  (d) => `
              <div class="py-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p class="font-semibold text-slate-900 dark:text-white">${esc(d.subject)} · ${esc(d.dateLabel)}</p>
                  <p class="text-slate-500 mt-0.5">${esc(d.teacher)} · ${esc(d.period)}</p>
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
  return `
    <div class="max-w-lg space-y-4">
      <div class="card-surface p-5 flex items-center gap-3.5">
        <div class="w-11 h-11 rounded-full bg-[#0a2463] text-amber-400 font-display font-bold text-sm flex items-center justify-center shrink-0">
          ${esc(state.currentUser.initials)}
        </div>
        <div>
          <h2 class="font-display text-lg font-bold">${esc(state.currentUser.name)}</h2>
          <p class="text-xs font-mono text-slate-500">${esc(state.currentUser.id)} · ${esc(state.currentUser.className || state.currentUser.subtitle)}</p>
        </div>
      </div>
      <form id="change-password-form" class="card-surface p-5 space-y-3.5">
        <div class="flex items-center gap-2">
          <span class="text-[#0a2463] dark:text-amber-400">${icon('key', 'w-4 h-4')}</span>
          <h3 class="font-display text-sm font-bold">Change Portal Password</h3>
        </div>
        <input name="newPassword" type="password" required minlength="6" placeholder="New password (min 6 chars)" class="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
        <button type="submit" class="h-10 px-4 rounded-xl bg-[#0a2463] hover:bg-[#13368a] text-white text-xs font-semibold cursor-pointer">Update Password</button>
      </form>
    </div>
  `;
}
