import crypto from 'node:crypto';
import {
  type DispatchEmailLog,
  getTodayDateKey,
  PLATFORM_LAUNCH_DATE,
  type SchoolPlanType,
  type SchoolTenant,
  type StudentFeeLockNotice,
  type SuperAdminOverviewPayload,
  type UserNotification,
  type UserProfile,
  type UserRole,
} from '../src/types/markit.ts';
import {
  type DeviceBinding,
  hashPassword,
  MarkItStore,
  type PersistedSession,
  type StoredUserRecord,
  type StorePersistence,
  verifyPassword,
} from './store.ts';

export const SUPERADMIN_SCHOOL_ID = '__superadmin__';
const REGISTRY_KV_KEY = 'mt_registry';
const SESSIONS_KV_KEY = 'mt_sessions';
const DEFAULT_PRIMARY_SCHOOL_ID = 'school-main';

interface SuperAdminRecord {
  id: string;
  name: string;
  passwordHash: string;
}

interface TenantRegistryState {
  version: number;
  superAdmin: SuperAdminRecord;
  schools: SchoolTenant[];
  emailLogs?: DispatchEmailLog[];
}

interface GlobalSessionsState {
  sessions: Record<string, PersistedSession>;
  deviceBindings: Record<string, { deviceId: string; userId: string; schoolId: string; updatedAt: number }>;
}

export interface MultiTenantManagerOptions {
  persistence: StorePersistence;
  adminPasscode?: string;
}

export function computePlanExpiresAt(
  planType: SchoolPlanType,
  customDays?: number,
  fromMs = Date.now()
): string | null {
  if (planType === 'lifetime') return null;
  const days =
    planType === 'monthly'
      ? 30
      : planType === 'yearly'
      ? 365
      : Math.max(1, Math.min(3650, Math.round(Number(customDays) || 30)));
  return new Date(fromMs + days * 86_400_000).toISOString();
}

export function getTenantBlockStatus(tenant: SchoolTenant): {
  blocked: boolean;
  locked: boolean;
  expired: boolean;
  reason?: string;
} {
  const locked = Boolean(tenant.isLocked);
  const expiresMs = tenant.expiresAt ? Date.parse(tenant.expiresAt) : NaN;
  const expired = tenant.expiresAt !== null && Number.isFinite(expiresMs) && Date.now() > expiresMs;
  if (locked) {
    return {
      blocked: true,
      locked: true,
      expired,
      reason:
        tenant.lockReason?.trim() ||
        `You are out of paid plan or access has been locked for ${tenant.name}. Please contact Super Admin (${tenant.code}).`,
    };
  }
  if (expired) {
    return {
      blocked: true,
      locked: false,
      expired: true,
      reason:
        tenant.lockReason?.trim() ||
        `You are out of your paid plan — your trial or subscription time for ${tenant.name} has completed. Contact Super Admin to renew access.`,
    };
  }
  return { blocked: false, locked: false, expired: false };
}

export class MarkItMultiTenantManager {
  private persistence: StorePersistence;
  private adminPasscode: string;
  private registry!: TenantRegistryState;
  private sessionsState!: GlobalSessionsState;
  private schoolStores = new Map<string, MarkItStore>();
  private fallbackKv = new Map<string, string>();

  constructor(options: MultiTenantManagerOptions) {
    this.persistence = options.persistence;
    this.adminPasscode = (options.adminPasscode || '').trim();
    this.init();
  }

  private readKv(key: string): string | null {
    if (this.persistence.loadKey) return this.persistence.loadKey(key);
    return this.fallbackKv.get(key) ?? null;
  }

  private writeKv(key: string, json: string) {
    if (this.persistence.saveKey) {
      this.persistence.saveKey(key, json);
      return;
    }
    this.fallbackKv.set(key, json);
  }

  private removeKv(key: string) {
    if (this.persistence.deleteKey) {
      this.persistence.deleteKey(key);
      return;
    }
    this.fallbackKv.delete(key);
  }

  private saveRegistry() {
    this.writeKv(REGISTRY_KV_KEY, JSON.stringify(this.registry));
  }

  private saveGlobalSessions() {
    this.writeKv(SESSIONS_KV_KEY, JSON.stringify(this.sessionsState));
  }

  private createSchoolPersistence(schoolId: string): StorePersistence {
    const key = `school:${schoolId}`;
    return {
      loadRaw: () => this.readKv(key),
      saveRaw: (json: string) => this.writeKv(key, json),
      loadSessionsRaw: () => JSON.stringify({ sessions: {}, deviceBindings: {} }),
      saveSessionsRaw: () => {
        // Global session store manages active auth tokens across tenants
      },
    };
  }

  private init() {
    const rawReg = this.readKv(REGISTRY_KV_KEY);
    const rawSess = this.readKv(SESSIONS_KV_KEY);

    if (rawSess) {
      try {
        const parsedSess = JSON.parse(rawSess) as Partial<GlobalSessionsState>;
        this.sessionsState = {
          sessions: parsedSess.sessions && typeof parsedSess.sessions === 'object' ? parsedSess.sessions : {},
          deviceBindings:
            parsedSess.deviceBindings && typeof parsedSess.deviceBindings === 'object'
              ? parsedSess.deviceBindings
              : {},
        };
      } catch {
        this.sessionsState = { sessions: {}, deviceBindings: {} };
      }
    } else {
      this.sessionsState = { sessions: {}, deviceBindings: {} };
    }

    if (rawReg) {
      try {
        const parsedReg = JSON.parse(rawReg) as Partial<TenantRegistryState>;
        if (parsedReg.superAdmin && Array.isArray(parsedReg.schools) && parsedReg.schools.length > 0) {
          this.registry = {
            version: parsedReg.version || 1,
            superAdmin: parsedReg.superAdmin,
            schools: parsedReg.schools,
          };
          const mainSchool = this.registry.schools.find((s) => s.id === DEFAULT_PRIMARY_SCHOOL_ID);
          if (!mainSchool) {
            const primaryStore = this.getSchoolStore(DEFAULT_PRIMARY_SCHOOL_ID);
            const adminRec = primaryStore?.getAdminUser();
            this.registry.schools.unshift({
              id: DEFAULT_PRIMARY_SCHOOL_ID,
              code: 'MK-01',
              name: 'MarkIt Model Academy',
              principalName: adminRec?.name || 'Tariq Mahmood',
              adminId: adminRec?.id || 'admin',
              planType: 'lifetime',
              startsAt: new Date().toISOString(),
              expiresAt: null,
              isLocked: false,
              maxStudents: 3900,
              maxTeachers: 100,
              createdAt: new Date().toISOString(),
              logoUrl: primaryStore?.getSchoolLogo(),
            });
            this.saveRegistry();
          } else {
            let regChanged = false;
            if ((mainSchool.maxStudents || 0) < 3900) {
              mainSchool.maxStudents = 3900;
              regChanged = true;
            }
            if ((mainSchool.maxTeachers || 0) < 100) {
              mainSchool.maxTeachers = 100;
              regChanged = true;
            }
            const primaryStore = this.getSchoolStore(DEFAULT_PRIMARY_SCHOOL_ID);
            const logo = primaryStore?.getSchoolLogo();
            if (logo && mainSchool.logoUrl !== logo) {
              mainSchool.logoUrl = logo;
              regChanged = true;
            }
            if (regChanged) this.saveRegistry();
          }
          return;
        }
      } catch {
        // fallback to fresh bootstrap below
      }
    }

    // First boot / migration from single-tenant database
    const nowIso = new Date().toISOString();
    const superAdminHash = hashPassword('Hassan@9');
    const legacyRaw = this.persistence.loadRaw();
    let legacySessions: Record<string, PersistedSession> = {};
    let legacyBindings: Record<string, DeviceBinding> = {};

    if (legacyRaw) {
      this.writeKv(`school:${DEFAULT_PRIMARY_SCHOOL_ID}`, legacyRaw);
      try {
        const legacyParsed = JSON.parse(legacyRaw) as {
          sessions?: Record<string, PersistedSession>;
          deviceBindings?: Record<string, DeviceBinding>;
        };
        if (legacyParsed.sessions) legacySessions = legacyParsed.sessions;
        if (legacyParsed.deviceBindings) legacyBindings = legacyParsed.deviceBindings;
      } catch {
        // ignore parse issue
      }
    }

    if (this.persistence.loadSessionsRaw) {
      try {
        const legacySessRaw = this.persistence.loadSessionsRaw();
        if (legacySessRaw) {
          const parsedLegacySess = JSON.parse(legacySessRaw) as {
            sessions?: Record<string, PersistedSession>;
            deviceBindings?: Record<string, DeviceBinding>;
          };
          if (parsedLegacySess.sessions) {
            legacySessions = { ...legacySessions, ...parsedLegacySess.sessions };
          }
          if (parsedLegacySess.deviceBindings) {
            legacyBindings = { ...legacyBindings, ...parsedLegacySess.deviceBindings };
          }
        }
      } catch {
        // ignore
      }
    }

    for (const [tok, sess] of Object.entries(legacySessions)) {
      this.sessionsState.sessions[tok] = {
        ...sess,
        schoolId: sess.schoolId || DEFAULT_PRIMARY_SCHOOL_ID,
      };
    }
    for (const [devId, b] of Object.entries(legacyBindings)) {
      this.sessionsState.deviceBindings[devId] = {
        ...b,
        schoolId: DEFAULT_PRIMARY_SCHOOL_ID,
      };
    }

    const primaryStore = new MarkItStore({
      persistence: this.createSchoolPersistence(DEFAULT_PRIMARY_SCHOOL_ID),
      adminPasscode: this.adminPasscode,
      seedMode: 'demo',
      schoolId: DEFAULT_PRIMARY_SCHOOL_ID,
      schoolName: 'MarkIt Model Academy',
      schoolCode: 'MK-01',
      initialAdmin: {
        adminId: 'admin',
        principalName: 'Tariq Mahmood',
        passwordHash: hashPassword('admin123'),
      },
    });

    // Ensure admin123 works immediately if legacy store never completed initial setup
    const existingAdmin = primaryStore.getAdminUser();
    if (!existingAdmin?.passwordHash || primaryStore.isAdminSetupRequired()) {
      primaryStore.updateAdminCredentials({
        adminId: existingAdmin?.id || 'admin',
        principalName: existingAdmin?.name || 'Tariq Mahmood',
        password: 'admin123',
      });
    }
    this.schoolStores.set(DEFAULT_PRIMARY_SCHOOL_ID, primaryStore);

    const resolvedAdmin = primaryStore.getAdminUser();
    this.registry = {
      version: 1,
      superAdmin: {
        id: 'Hassan',
        name: 'Hassan',
        passwordHash: superAdminHash,
      },
      schools: [
        {
          id: DEFAULT_PRIMARY_SCHOOL_ID,
          code: 'MK-01',
          name: 'MarkIt Model Academy',
          principalName: resolvedAdmin?.name || 'Tariq Mahmood',
          adminId: resolvedAdmin?.id || 'admin',
          planType: 'lifetime',
          startsAt: nowIso,
          expiresAt: null,
          isLocked: false,
          maxStudents: 3900,
          maxTeachers: 100,
          createdAt: nowIso,
          logoUrl: primaryStore.getSchoolLogo(),
        },
      ],
    };

    this.saveRegistry();
    this.saveGlobalSessions();
  }

  public getSchools(): SchoolTenant[] {
    return this.registry.schools;
  }

  public getSchoolById(schoolId?: string | null): SchoolTenant | undefined {
    if (!schoolId) return undefined;
    return this.registry.schools.find((s) => s.id === schoolId);
  }

  public getSchoolStore(schoolId: string): MarkItStore | null {
    const tenant = this.getSchoolById(schoolId);
    if (!tenant) return null;
    const cached = this.schoolStores.get(schoolId);
    if (cached) return cached;

    const store = new MarkItStore({
      persistence: this.createSchoolPersistence(schoolId),
      adminPasscode: schoolId === DEFAULT_PRIMARY_SCHOOL_ID ? this.adminPasscode : '',
      seedMode: 'empty',
      schoolId,
      schoolName: tenant.name,
      schoolCode: tenant.code,
      initialAdmin: {
        adminId: tenant.adminId,
        principalName: tenant.principalName,
        passwordHash: null,
      },
    });
    this.schoolStores.set(schoolId, store);
    return store;
  }

  public toSuperAdminProfile(): UserProfile {
    return {
      id: this.registry.superAdmin.id,
      role: 'superadmin',
      name: this.registry.superAdmin.name,
      nickname: 'Platform Owner',
      bio: 'Multi-School Platform Super Administrator managing school portals, plans, expiry, and access locks.',
      title: 'Super Admin · Multi-School Control',
      subtitle: 'All Registered Schools & Access Licensing',
      initials: 'HS',
      className: 'Platform Control',
      sectionCode: 'SUPER',
      campusCode: 'ALL',
      campusName: 'MarkIt Multi-School Control',
      schoolId: SUPERADMIN_SCHOOL_ID,
      schoolName: 'MarkIt Multi-School Control',
      schoolExpiresAt: null,
    };
  }

  public getSuperAdminUserRecord(): StoredUserRecord {
    return {
      id: this.registry.superAdmin.id,
      role: 'superadmin',
      name: this.registry.superAdmin.name,
      nickname: 'Platform Owner',
      className: 'Platform Control',
      sectionCode: 'SUPER',
      passwordHash: this.registry.superAdmin.passwordHash,
      visiblePassword: null,
      isActive: true,
    };
  }

  public toSchoolUserProfile(user: StoredUserRecord, tenant: SchoolTenant): UserProfile {
    const display = user.nickname || user.name || user.id;
    const parts = display.replace(/^(Sir|Ms\.|Mr\.|Ustadh)\s+/i, '').trim().split(/\s+/);
    const initials =
      parts
        .slice(0, 2)
        .map((p) => p[0] || '')
        .join('')
        .toUpperCase() || 'MK';
    const storeLogo = this.getSchoolStore(tenant.id)?.getSchoolLogo() || tenant.logoUrl;
    const secLabel = user.sectionCode
      ? `${user.className} · Section ${user.sectionCode}`
      : user.className;

    return {
      id: user.id,
      role: user.role,
      name: user.name,
      nickname: user.nickname,
      bio: user.bio,
      subjectDetails: user.subjectDetails,
      title:
        user.role === 'admin'
          ? `Principal · ${tenant.name}`
          : user.role === 'teacher'
          ? `${user.subjectDetails || user.subject || 'Faculty'} Teacher`
          : `${secLabel} · ${user.id}`,
      subtitle:
        user.role === 'admin'
          ? `${tenant.name} (${tenant.code})`
          : user.role === 'teacher'
          ? `${tenant.name} · ${user.subjectDetails || user.subject || 'Faculty'}`
          : `${tenant.name} · ${secLabel}`,
      className: user.className,
      sectionCode: user.sectionCode,
      sectionLabel: secLabel,
      initials,
      campusCode: tenant.code,
      campusName: tenant.name,
      schoolId: tenant.id,
      schoolName: tenant.name,
      schoolLogo: storeLogo,
      schoolExpiresAt: tenant.expiresAt,
    };
  }

  public getSuperAdminWorkspace(): {
    selectedDate: string;
    availableDates: string[];
    dailyTrend: [];
    annualLeaveLimit: number;
    classes: [];
    classIncharges: [];
    subjectClasses: [];
    teacherAllocations: [];
    enabledSections: [];
    timetableSlots: [];
    bankAccounts: [];
    feeChallans: [];
    leaveRequests: [];
    passwordResetRequests: [];
    auditEvents: [];
    watchlist: [];
    broadcastSentAt: null;
    notifications: UserNotification[];
    directory: [];
    platformLaunchDate: string;
    superAdminOverview: SuperAdminOverviewPayload;
  } {
    return {
      selectedDate: getTodayDateKey(),
      availableDates: [getTodayDateKey()],
      dailyTrend: [],
      annualLeaveLimit: 12,
      classes: [],
      classIncharges: [],
      subjectClasses: [],
      teacherAllocations: [],
      enabledSections: [],
      timetableSlots: [],
      bankAccounts: [],
      feeChallans: [],
      leaveRequests: [],
      passwordResetRequests: [],
      auditEvents: [],
      watchlist: [],
      broadcastSentAt: null,
      notifications: [],
      directory: [],
      platformLaunchDate: PLATFORM_LAUNCH_DATE,
      superAdminOverview: this.getSuperAdminOverview(),
    };
  }

  public getSuperAdminOverview(): SuperAdminOverviewPayload {
    let activeSchools = 0;
    let lockedSchools = 0;
    let expiredSchools = 0;
    let totalTeachers = 0;
    let totalStudents = 0;

    const sessionCountsBySchool = new Map<string, number>();
    for (const sess of Object.values(this.sessionsState.sessions)) {
      if (sess.schoolId && sess.schoolId !== SUPERADMIN_SCHOOL_ID) {
        sessionCountsBySchool.set(sess.schoolId, (sessionCountsBySchool.get(sess.schoolId) || 0) + 1);
      }
    }

    const enriched: SchoolTenant[] = this.registry.schools.map((tenant) => {
      const store = this.getSchoolStore(tenant.id);
      const stats = store
        ? store.getStats()
        : { teacherCount: 0, studentCount: 0, activeSessions: 0, factoryResetDone: false };
      const block = getTenantBlockStatus(tenant);
      if (block.locked) lockedSchools++;
      else if (block.expired) expiredSchools++;
      else activeSchools++;

      totalTeachers += stats.teacherCount;
      totalStudents += stats.studentCount;

      return {
        ...tenant,
        teacherCount: stats.teacherCount,
        studentCount: stats.studentCount,
        activeSessions: sessionCountsBySchool.get(tenant.id) || 0,
        factoryResetDone: stats.factoryResetDone,
      };
    });

    return {
      schools: enriched,
      totals: {
        totalSchools: enriched.length,
        activeSchools,
        lockedSchools,
        expiredSchools,
        totalTeachers,
        totalStudents,
      },
    };
  }

  public authenticateLogin(params: {
    userId: string;
    password: string;
    schoolId?: string;
  }):
    | { kind: 'superadmin' }
    | { kind: 'school_user'; tenant: SchoolTenant; store: MarkItStore; user: StoredUserRecord }
    | { kind: 'blocked'; tenant: SchoolTenant; userRole: UserRole; expired: boolean; error: string }
    | { kind: 'fee_blocked'; tenant: SchoolTenant; feeNotice: StudentFeeLockNotice }
    | {
        kind: 'disambiguate';
        matchingSchools: Array<{ id: string; code: string; name: string }>;
      }
    | { kind: 'invalid' } {
    const cleanId = params.userId.trim();
    const cleanPwd = params.password;
    if (!cleanId || !cleanPwd) return { kind: 'invalid' };

    // 1. Check Super Admin first (Hassan / Hassan@9)
    if (
      cleanId.toLowerCase() === this.registry.superAdmin.id.toLowerCase() &&
      verifyPassword(cleanPwd, this.registry.superAdmin.passwordHash)
    ) {
      return { kind: 'superadmin' };
    }

    const isEmail = cleanId.includes('@');
    const lowerId = cleanId.toLowerCase();

    // 2. Check target school (if user picked school from disambiguation dropdown)
    if (params.schoolId) {
      const tenant = this.getSchoolById(params.schoolId);
      if (!tenant) return { kind: 'invalid' };
      const store = this.getSchoolStore(tenant.id);
      if (!store) return { kind: 'invalid' };
      let user = store.authenticateUser(cleanId, cleanPwd, { deferSave: true });
      if (!user && isEmail) {
        if (tenant.adminEmail && tenant.adminEmail.toLowerCase() === lowerId) {
          const admin = store.getUsers().find((u) => u.role === 'admin');
          if (admin && verifyPassword(cleanPwd, admin.passwordHash)) {
            user = admin;
          }
        }
        if (!user) {
          const found = store.getUsers().find((u) => u.email && u.email.toLowerCase() === lowerId);
          if (found && verifyPassword(cleanPwd, found.passwordHash)) {
            user = found;
          }
        }
      }
      if (!user) return { kind: 'invalid' };
      const block = getTenantBlockStatus(tenant);
      if (block.blocked) {
        return {
          kind: 'blocked',
          tenant,
          userRole: user.role,
          expired: block.expired,
          error: block.reason || 'School portal is locked.',
        };
      }
      const feeNotice = store.getStudentFeeLockStatus(user);
      if (feeNotice) {
        return { kind: 'fee_blocked', tenant, feeNotice };
      }
      store.authenticateUser(cleanId, cleanPwd, { deferSave: false });
      return { kind: 'school_user', tenant, store, user };
    }

    // 3. Search across all registered schools
    const matches: Array<{
      tenant: SchoolTenant;
      store: MarkItStore;
      user: StoredUserRecord;
      block: ReturnType<typeof getTenantBlockStatus>;
    }> = [];

    for (const tenant of this.registry.schools) {
      const store = this.getSchoolStore(tenant.id);
      if (!store) continue;
      let user = store.authenticateUser(cleanId, cleanPwd, { deferSave: true });
      if (!user && isEmail) {
        if (tenant.adminEmail && tenant.adminEmail.toLowerCase() === lowerId) {
          const admin = store.getUsers().find((u) => u.role === 'admin');
          if (admin && verifyPassword(cleanPwd, admin.passwordHash)) {
            user = admin;
          }
        }
        if (!user) {
          const found = store.getUsers().find((u) => u.email && u.email.toLowerCase() === lowerId);
          if (found && verifyPassword(cleanPwd, found.passwordHash)) {
            user = found;
          }
        }
      }
      if (user) {
        matches.push({
          tenant,
          store,
          user,
          block: getTenantBlockStatus(tenant),
        });
      }
    }

    if (matches.length === 0) return { kind: 'invalid' };
    if (matches.length > 1) {
      return {
        kind: 'disambiguate',
        matchingSchools: matches.map((m) => ({
          id: m.tenant.id,
          code: m.tenant.code,
          name: m.tenant.name,
        })),
      };
    }

    const single = matches[0];
    if (single.block.blocked) {
      return {
        kind: 'blocked',
        tenant: single.tenant,
        userRole: single.user.role,
        expired: single.block.expired,
        error: single.block.reason || 'School portal is locked.',
      };
    }
    const feeNotice = single.store.getStudentFeeLockStatus(single.user);
    if (feeNotice) {
      return { kind: 'fee_blocked', tenant: single.tenant, feeNotice };
    }
    // Persist activation if needed
    single.store.authenticateUser(cleanId, cleanPwd, { deferSave: false });
    return {
      kind: 'school_user',
      tenant: single.tenant,
      store: single.store,
      user: single.user,
    };
  }

  public resolveForgotPasswordTarget(
    userIdInput: string,
    schoolId?: string
  ):
    | { ok: true; tenant: SchoolTenant; store: MarkItStore }
    | { disambiguate: Array<{ id: string; code: string; name: string }> }
    | { error: string } {
    const cleanId = userIdInput.trim();
    if (!cleanId) return { error: 'Please enter your User ID.' };
    if (cleanId.toLowerCase() === this.registry.superAdmin.id.toLowerCase()) {
      return { error: 'Super Admin password cannot be reset via forgot-password form.' };
    }
    if (schoolId) {
      const tenant = this.getSchoolById(schoolId);
      const store = tenant ? this.getSchoolStore(tenant.id) : null;
      if (!tenant || !store || !store.getUserById(cleanId)) {
        return { error: `No account found with ID "${cleanId}" in selected school.` };
      }
      return { ok: true, tenant, store };
    }
    const matches: Array<{ tenant: SchoolTenant; store: MarkItStore }> = [];
    for (const tenant of this.registry.schools) {
      const store = this.getSchoolStore(tenant.id);
      if (store && store.getUserById(cleanId)) {
        matches.push({ tenant, store });
      }
    }
    if (matches.length === 0) {
      return { error: `No account found with ID "${cleanId}". Please check your User ID.` };
    }
    if (matches.length > 1) {
      return {
        disambiguate: matches.map((m) => ({
          id: m.tenant.id,
          code: m.tenant.code,
          name: m.tenant.name,
        })),
      };
    }
    return { ok: true, tenant: matches[0].tenant, store: matches[0].store };
  }

  public saveSession(session: PersistedSession) {
    const keys = Object.keys(this.sessionsState.sessions);
    if (keys.length > 300) {
      const sorted = keys
        .map((k) => [k, this.sessionsState.sessions[k].createdAt] as const)
        .sort((a, b) => a[1] - b[1]);
      for (let i = 0; i < sorted.length - 220; i++) {
        delete this.sessionsState.sessions[sorted[i][0]];
      }
    }
    this.sessionsState.sessions[session.token] = session;
    if (session.deviceId && session.schoolId && session.schoolId !== SUPERADMIN_SCHOOL_ID) {
      const cleanDev = session.deviceId.trim().slice(0, 128);
      if (cleanDev) {
        this.sessionsState.deviceBindings[cleanDev] = {
          deviceId: cleanDev,
          userId: session.userId,
          schoolId: session.schoolId,
          updatedAt: Date.now(),
        };
      }
    }
    this.saveGlobalSessions();
  }

  public getSession(token: string): PersistedSession | undefined {
    return this.sessionsState.sessions[token];
  }

  public updateSessionDate(token: string, dateKey: string) {
    const sess = this.sessionsState.sessions[token];
    if (sess && sess.dateKey !== dateKey) {
      sess.dateKey = dateKey;
      this.saveGlobalSessions();
    }
  }

  public deleteSession(token: string) {
    if (this.sessionsState.sessions[token]) {
      delete this.sessionsState.sessions[token];
      this.saveGlobalSessions();
    }
  }

  public clearDeviceBinding(deviceId: string) {
    const cleanDev = deviceId.trim().slice(0, 128);
    if (!cleanDev) return;
    if (this.sessionsState.deviceBindings[cleanDev]) {
      delete this.sessionsState.deviceBindings[cleanDev];
      this.saveGlobalSessions();
    }
  }

  public registerDeviceUser(deviceId: string, userId: string, schoolId: string) {
    const cleanDev = deviceId.trim().slice(0, 128);
    if (!cleanDev || !userId || !schoolId || schoolId === SUPERADMIN_SCHOOL_ID) return;
    this.sessionsState.deviceBindings[cleanDev] = {
      deviceId: cleanDev,
      userId,
      schoolId,
      updatedAt: Date.now(),
    };
    this.saveGlobalSessions();
  }

  public getDeviceNotifications(deviceId: string, userId: string) {
    const cleanDev = deviceId.trim().slice(0, 128);
    const binding = this.sessionsState.deviceBindings[cleanDev];
    if (!binding) {
      return { authorized: false, activeUserId: null, notifications: [] };
    }
    const tenant = this.getSchoolById(binding.schoolId);
    if (!tenant || getTenantBlockStatus(tenant).blocked) {
      return { authorized: false, activeUserId: null, notifications: [] };
    }
    const store = this.getSchoolStore(tenant.id);
    if (!store) {
      return { authorized: false, activeUserId: null, notifications: [] };
    }
    const user = store.getUserById(binding.userId);
    const reqLower = userId.trim().toLowerCase();
    const boundLower = binding.userId.toLowerCase();
    const adminAliasOk =
      user?.role === 'admin' &&
      (reqLower === boundLower ||
        (tenant.id === DEFAULT_PRIMARY_SCHOOL_ID && (reqLower === 'admin' || reqLower === 'principal')));
    if (boundLower !== reqLower && !adminAliasOk) {
      return { authorized: false, activeUserId: binding.userId, notifications: [] };
    }
    const ws = store.getWorkspaceForUser(user || {
      id: binding.userId,
      role: 'student',
      name: binding.userId,
      className: '',
      sectionCode: '',
      passwordHash: null,
    }, undefined, undefined, { includeYearAnalytics: false });
    const unread = (ws.notifications || []).filter((n) => !n.read).slice(0, 20);
    return {
      authorized: true,
      activeUserId: binding.userId,
      notifications: unread,
    };
  }

  public redirectSchoolSessionUserIds(schoolId: string, redirectMap: Map<string, string>) {
    let changed = false;
    for (const sess of Object.values(this.sessionsState.sessions)) {
      if (sess.schoolId === schoolId) {
        const nextId = redirectMap.get(sess.userId.toLowerCase());
        if (nextId) {
          sess.userId = nextId;
          changed = true;
        }
      }
    }
    for (const b of Object.values(this.sessionsState.deviceBindings)) {
      if (b.schoolId === schoolId) {
        const nextId = redirectMap.get(b.userId.toLowerCase());
        if (nextId) {
          b.userId = nextId;
          changed = true;
        }
      }
    }
    if (changed) this.saveGlobalSessions();
  }

  public evictNonAdminSchoolSessions(schoolId: string, store: MarkItStore) {
    const admin = store.getAdminUser();
    const adminIds = new Set(
      [admin?.id || 'admin', ...(admin?.previousIds || [])].map((s) => s.toLowerCase())
    );
    let changed = false;
    for (const [tok, sess] of Object.entries(this.sessionsState.sessions)) {
      if (sess.schoolId === schoolId && !adminIds.has(sess.userId.toLowerCase())) {
        delete this.sessionsState.sessions[tok];
        changed = true;
      }
    }
    for (const [devId, binding] of Object.entries(this.sessionsState.deviceBindings)) {
      if (binding.schoolId === schoolId && !adminIds.has(binding.userId.toLowerCase())) {
        delete this.sessionsState.deviceBindings[devId];
        changed = true;
      }
    }
    if (changed) this.saveGlobalSessions();
  }

  public evictSingleSchoolUserSessions(schoolId: string, userId: string) {
    const targetLower = userId.trim().toLowerCase();
    let changed = false;
    for (const [tok, sess] of Object.entries(this.sessionsState.sessions)) {
      if (sess.schoolId === schoolId && sess.userId.toLowerCase() === targetLower) {
        delete this.sessionsState.sessions[tok];
        changed = true;
      }
    }
    for (const [devId, binding] of Object.entries(this.sessionsState.deviceBindings)) {
      if (binding.schoolId === schoolId && binding.userId.toLowerCase() === targetLower) {
        delete this.sessionsState.deviceBindings[devId];
        changed = true;
      }
    }
    if (changed) this.saveGlobalSessions();
  }

  public updateSchoolLogo(schoolId: string, logoUrl?: string) {
    const tenant = this.getSchoolById(schoolId);
    if (!tenant) return;
    tenant.logoUrl = logoUrl || undefined;
    this.saveRegistry();
  }

  public evictAllSchoolSessions(schoolId: string) {
    let changed = false;
    for (const [tok, sess] of Object.entries(this.sessionsState.sessions)) {
      if (sess.schoolId === schoolId) {
        delete this.sessionsState.sessions[tok];
        changed = true;
      }
    }
    for (const [devId, binding] of Object.entries(this.sessionsState.deviceBindings)) {
      if (binding.schoolId === schoolId) {
        delete this.sessionsState.deviceBindings[devId];
        changed = true;
      }
    }
    if (changed) this.saveGlobalSessions();
  }

  public createSchool(params: {
    name: string;
    code?: string;
    principalName: string;
    adminId: string;
    adminPassword: string;
    adminEmail?: string;
    logoUrl?: string;
    planType: SchoolPlanType;
    customDays?: number;
    maxStudents?: number;
    maxTeachers?: number;
    seedMode?: 'empty' | 'demo';
  }): { school: SchoolTenant } | { error: string } {
    const cleanName = params.name.trim();
    const cleanPrincipal = params.principalName.trim();
    const cleanAdminId = params.adminId.trim();
    const cleanPassword = params.adminPassword.trim();
    const cleanEmail = params.adminEmail?.trim().toLowerCase() || undefined;
    const cleanLogo = params.logoUrl?.trim() || undefined;

    if (cleanName.length < 2) return { error: 'School name must be at least 2 characters.' };
    if (cleanPrincipal.length < 2) return { error: 'Principal name must be at least 2 characters.' };
    if (cleanAdminId.length < 3) return { error: 'School Admin ID must be at least 3 characters.' };
    if (cleanAdminId.toLowerCase() === this.registry.superAdmin.id.toLowerCase()) {
      return { error: 'That ID is reserved for Super Admin.' };
    }
    if (cleanPassword.length < 4) {
      return { error: 'Admin password must be at least 4 characters.' };
    }

    const baseSlug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 20) || 'school';
    const schoolId = `school-${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;
    const cleanCode =
      params.code?.trim().toUpperCase().slice(0, 16) ||
      `MK-${String(this.registry.schools.length + 1).padStart(2, '0')}`;

    if (this.registry.schools.some((s) => s.code.toLowerCase() === cleanCode.toLowerCase())) {
      return { error: `School code "${cleanCode}" is already used.` };
    }

    const nowIso = new Date().toISOString();
    const expiresAt = computePlanExpiresAt(params.planType, params.customDays);

    const tenant: SchoolTenant = {
      id: schoolId,
      code: cleanCode,
      name: cleanName,
      principalName: cleanPrincipal,
      adminId: cleanAdminId,
      adminEmail: cleanEmail,
      logoUrl: cleanLogo,
      planType: params.planType,
      startsAt: nowIso,
      expiresAt,
      isLocked: false,
      maxStudents: Number(params.maxStudents) > 0 ? Number(params.maxStudents) : 500,
      maxTeachers: Number(params.maxTeachers) > 0 ? Number(params.maxTeachers) : 50,
      createdAt: nowIso,
    };

    const store = new MarkItStore({
      persistence: this.createSchoolPersistence(schoolId),
      adminPasscode: '',
      seedMode: params.seedMode === 'demo' ? 'demo' : 'empty',
      schoolId,
      schoolName: cleanName,
      schoolCode: cleanCode,
      initialAdmin: {
        adminId: cleanAdminId,
        principalName: cleanPrincipal,
        passwordHash: hashPassword(cleanPassword),
      },
    });

    if (cleanLogo) {
      store.setSchoolLogo(cleanLogo, cleanAdminId);
    }

    const adminUser = store.getUsers().find((u) => u.role === 'admin');
    if (adminUser && cleanEmail) {
      adminUser.email = cleanEmail;
    }

    this.schoolStores.set(schoolId, store);
    this.registry.schools.push(tenant);
    this.saveRegistry();

    // Dispatch welcome email if admin email provided
    if (cleanEmail) {
      this.dispatchAccessEmail({
        toEmail: cleanEmail,
        recipientName: cleanPrincipal,
        recipientRole: 'admin',
        schoolName: cleanName,
        schoolCode: cleanCode,
        subject: `🎓 Portal Access Granted: Welcome to MarkIt LMS — ${cleanName}`,
        bodySnippet: `Your administrative access for ${cleanName} is now active. Log in with your email or Admin ID (${cleanAdminId}).`,
        loginUrl: `/?school=${schoolId}`,
        credentials: {
          loginIdOrEmail: cleanEmail,
          temporaryPassword: cleanPassword,
          schoolCode: cleanCode,
        },
      });
    }

    return { school: tenant };
  }

  public getEmailLogs(): DispatchEmailLog[] {
    return this.registry.emailLogs || [];
  }

  public dispatchAccessEmail(params: {
    toEmail: string;
    recipientName: string;
    recipientRole: 'admin' | 'teacher' | 'student';
    schoolName: string;
    schoolCode: string;
    subject: string;
    bodySnippet: string;
    loginUrl: string;
    credentials: {
      loginIdOrEmail: string;
      temporaryPassword?: string;
      schoolCode?: string;
    };
  }): DispatchEmailLog {
    const log: DispatchEmailLog = {
      id: `EML-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      toEmail: params.toEmail.trim().toLowerCase(),
      recipientName: params.recipientName.trim(),
      recipientRole: params.recipientRole,
      schoolName: params.schoolName,
      schoolCode: params.schoolCode,
      subject: params.subject,
      bodySnippet: params.bodySnippet,
      loginUrl: params.loginUrl,
      credentials: params.credentials,
      sentAt: new Date().toISOString(),
      status: 'Sent',
    };
    if (!this.registry.emailLogs) this.registry.emailLogs = [];
    this.registry.emailLogs.unshift(log);
    this.registry.emailLogs = this.registry.emailLogs.slice(0, 100);
    this.saveRegistry();
    return log;
  }

  public updateSchool(
    schoolId: string,
    updates: {
      name?: string;
      code?: string;
      principalName?: string;
      adminId?: string;
      adminPassword?: string;
      adminEmail?: string;
      logoUrl?: string;
      isLocked?: boolean;
      lockReason?: string;
      planType?: SchoolPlanType;
      customDays?: number;
      extendDays?: number;
      expireNow?: boolean;
      maxStudents?: number;
      maxTeachers?: number;
    }
  ): { school: SchoolTenant } | { error: string } {
    const tenant = this.getSchoolById(schoolId);
    if (!tenant) return { error: 'School not found.' };

    const store = this.getSchoolStore(schoolId);
    if (!store) return { error: 'School database not found.' };

    if (updates.name && updates.name.trim().length >= 2) {
      tenant.name = updates.name.trim();
    }
    if (updates.code && updates.code.trim().length >= 2) {
      const nextCode = updates.code.trim().toUpperCase().slice(0, 16);
      const duplicate = this.registry.schools.find(
        (s) => s.id !== schoolId && s.code.toLowerCase() === nextCode.toLowerCase()
      );
      if (duplicate) return { error: `School code "${nextCode}" is already in use.` };
      tenant.code = nextCode;
    }
    if (updates.principalName && updates.principalName.trim().length >= 2) {
      tenant.principalName = updates.principalName.trim();
    }
    if (updates.adminId && updates.adminId.trim().length >= 3) {
      const nextAdminId = updates.adminId.trim();
      if (nextAdminId.toLowerCase() === this.registry.superAdmin.id.toLowerCase()) {
        return { error: 'Reserved Super Admin ID cannot be assigned to a school.' };
      }
      tenant.adminId = nextAdminId;
    }
    if (updates.adminEmail !== undefined) {
      tenant.adminEmail = updates.adminEmail?.trim().toLowerCase() || undefined;
      const adminUser = store.getUsers().find((u) => u.role === 'admin');
      if (adminUser) {
        adminUser.email = tenant.adminEmail;
      }
    }
    if (updates.logoUrl !== undefined) {
      tenant.logoUrl = updates.logoUrl?.trim() || undefined;
      store.setSchoolLogo(tenant.logoUrl || null, tenant.adminId);
    }
    if (updates.adminPassword && updates.adminPassword.trim().length > 0 && updates.adminPassword.trim().length < 4) {
      return { error: 'Admin password must be at least 4 characters.' };
    }

    if (
      updates.principalName ||
      updates.adminId ||
      (updates.adminPassword && updates.adminPassword.trim().length >= 4)
    ) {
      const updatedAdmin = store.updateAdminCredentials({
        adminId: updates.adminId,
        principalName: updates.principalName,
        password: updates.adminPassword,
      });
      if (updatedAdmin) {
        tenant.adminId = updatedAdmin.id;
        tenant.principalName = updatedAdmin.name;
      }
    }

    if (typeof updates.isLocked === 'boolean') {
      tenant.isLocked = updates.isLocked;
      tenant.lockReason = updates.isLocked
        ? updates.lockReason?.trim() || `Portal locked by Super Admin`
        : undefined;
      if (updates.isLocked) {
        this.evictAllSchoolSessions(schoolId);
      }
    } else if (updates.lockReason !== undefined) {
      tenant.lockReason = updates.lockReason.trim() || undefined;
    }

    if (typeof updates.maxStudents === 'number' && updates.maxStudents > 0) {
      tenant.maxStudents = Math.round(updates.maxStudents);
    }
    if (typeof updates.maxTeachers === 'number' && updates.maxTeachers > 0) {
      tenant.maxTeachers = Math.round(updates.maxTeachers);
    }

    if (updates.expireNow) {
      tenant.planType = 'custom';
      tenant.expiresAt = new Date(Date.now() - 60_000).toISOString();
      if (updates.lockReason?.trim()) {
        tenant.lockReason = updates.lockReason.trim();
      }
      this.evictAllSchoolSessions(schoolId);
    } else if (updates.planType) {
      tenant.planType = updates.planType;
      tenant.startsAt = new Date().toISOString();
      tenant.expiresAt = computePlanExpiresAt(updates.planType, updates.customDays);
    } else if (typeof updates.extendDays === 'number' && Number.isFinite(updates.extendDays) && updates.extendDays > 0) {
      const baseMs =
        tenant.expiresAt && Date.parse(tenant.expiresAt) > Date.now()
          ? Date.parse(tenant.expiresAt)
          : Date.now();
      tenant.expiresAt = new Date(baseMs + Math.round(updates.extendDays) * 86_400_000).toISOString();
      if (tenant.planType === 'lifetime') tenant.planType = 'custom';
    }

    this.saveRegistry();
    return { school: tenant };
  }

  public deleteSchool(schoolId: string): { ok: true } | { error: string } {
    if (schoolId === DEFAULT_PRIMARY_SCHOOL_ID) {
      return { error: 'Primary school cannot be deleted. You can lock it or reset its data inside Admin panel.' };
    }
    const idx = this.registry.schools.findIndex((s) => s.id === schoolId);
    if (idx === -1) return { error: 'School not found.' };
    this.evictAllSchoolSessions(schoolId);
    this.schoolStores.delete(schoolId);
    this.removeKv(`school:${schoolId}`);
    this.registry.schools.splice(idx, 1);
    this.saveRegistry();
    return { ok: true };
  }
}
