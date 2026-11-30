import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  AttendanceStatus,
  AuditLogEvent,
  ClassSection,
  DailyTrendPoint,
  getTodayDateKey,
  GRADE_CATALOG,
  ProvisionedUser,
  StudentLeaveRequest,
  StudentRecentDay,
  StudentRosterItem,
  StudentSubjectStat,
  TeacherAllocation,
  UserNotification,
  UserRole,
  WatchlistStudent,
} from '../src/types/markit';

export interface StoredUserRecord {
  id: string;
  role: UserRole;
  name: string;
  className: string;
  sectionCode: string;
  subject?: string;
  guardianName?: string;
  guardianContact?: string;
  passwordHash: string | null;
  previousIds?: string[];
  promotedAt?: string;
}

export interface StoreState {
  adminSetupDone: boolean;
  users: StoredUserRecord[];
  classes: ClassSection[];
  attendanceByDate: Record<string, ClassSection[]>;
  teacherAllocations: TeacherAllocation[];
  leaveRequests: StudentLeaveRequest[];
  auditEvents: AuditLogEvent[];
  watchlist: WatchlistStudent[];
  notifications: UserNotification[];
  broadcastSentAt: string | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'markit-store.json');

export function formatNowTime(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash || !password) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export function safeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function generateIssuedPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.randomBytes(8);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

function getGradeEntryForStudentNumber(num: number) {
  return (
    GRADE_CATALOG.find((g) => num >= g.rangeStart && num <= g.rangeEnd) ?? GRADE_CATALOG[0]
  );
}

function makeInitialUsers(): StoredUserRecord[] {
  const users: StoredUserRecord[] = [
    {
      id: 'admin',
      role: 'admin',
      name: 'Campus Admin & Principal',
      className: 'Administration',
      sectionCode: 'ALL',
      passwordHash: null,
    },
    {
      id: 'teacher014',
      role: 'teacher',
      name: 'Sir Imran Farooq',
      className: 'Faculty',
      sectionCode: 'NUR',
      subject: 'Mathematics',
      passwordHash: null,
    },
    {
      id: 'teacher022',
      role: 'teacher',
      name: 'Ms. Hina Qureshi',
      className: 'Faculty',
      sectionCode: 'C1',
      subject: 'Science & Physics',
      passwordHash: null,
    },
    {
      id: 'teacher007',
      role: 'teacher',
      name: 'Ustadh Salman Arshad',
      className: 'Faculty',
      sectionCode: 'C2',
      subject: 'General Studies',
      passwordHash: null,
    },
    {
      id: 'teacher031',
      role: 'teacher',
      name: 'Mr. Daniyal Tariq',
      className: 'Faculty',
      sectionCode: 'C8',
      subject: 'Computer Studies',
      passwordHash: null,
    },
  ];

  // Generate additional teacher slots teacher001..teacher010 if not already present
  for (let i = 1; i <= 10; i++) {
    const tid = `teacher${String(i).padStart(3, '0')}`;
    if (!users.some((u) => u.id === tid)) {
      users.push({
        id: tid,
        role: 'teacher',
        name: `Faculty Member ${String(i).padStart(2, '0')}`,
        className: 'Faculty',
        sectionCode: GRADE_CATALOG[i % GRADE_CATALOG.length].code,
        subject: i % 2 === 0 ? 'English & Humanities' : 'STEM Studies',
        passwordHash: null,
      });
    }
  }

  // Generate 1,300 structured Student IDs: Std0001..Std1300
  // Std0001..Std0100 -> Nursery, Std0101..Std0200 -> Class 1, ..., Std1201..Std1300 -> Class 12
  for (let i = 1; i <= 1300; i++) {
    const entry = getGradeEntryForStudentNumber(i);
    const id = `Std${String(i).padStart(4, '0')}`;
    users.push({
      id,
      role: 'student',
      name: `Student ${String(i).padStart(4, '0')}`,
      className: entry.name,
      sectionCode: `${entry.code}-A`,
      guardianName: `Guardian ${String(i).padStart(4, '0')}`,
      guardianContact: `+92 300 ${String(5500000 + i)}`,
      passwordHash: null,
      previousIds: [],
    });
  }

  return users;
}

function buildRosterForGrade(gradeName: string, users: StoredUserRecord[]): StudentRosterItem[] {
  const gradeStudents = users
    .filter((u) => u.role === 'student' && u.className === gradeName)
    .slice(0, 12);

  return gradeStudents.map((stu, idx) => {
    const parts = stu.name.split(' ');
    const initials = parts
      .slice(0, 2)
      .map((p) => p[0] || '')
      .join('')
      .toUpperCase();
    return {
      id: stu.id,
      roll: String(idx + 1).padStart(2, '0'),
      rollCode: stu.id,
      name: stu.name,
      guardianName: stu.guardianName || 'Parent / Guardian',
      initials: initials || 'ST',
      status: 'P' as AttendanceStatus,
    };
  });
}

function makeInitialClasses(users: StoredUserRecord[]): ClassSection[] {
  const teachers = [
    { id: 'teacher014', name: 'Sir Imran Farooq', code: 'FAC-014', subject: 'Core Curriculum' },
    { id: 'teacher022', name: 'Ms. Hina Qureshi', code: 'FAC-022', subject: 'Science & Maths' },
    { id: 'teacher007', name: 'Ustadh Salman Arshad', code: 'FAC-007', subject: 'Languages' },
    { id: 'teacher031', name: 'Mr. Daniyal Tariq', code: 'FAC-031', subject: 'Computing' },
  ];

  return GRADE_CATALOG.map((g, idx) => {
    const t = teachers[idx % teachers.length];
    const students = buildRosterForGrade(g.name, users);
    const totalInGrade = users.filter(
      (u) => u.role === 'student' && u.className === g.name
    ).length;

    return {
      id: `cls-${g.code.toLowerCase()}`,
      code: g.code,
      gradeGroup: idx >= 10 ? 'g10' : idx >= 9 ? 'g9' : 'g8',
      gradeLabel: g.name,
      sectionLabel: `${g.name} · Std${String(g.rangeStart).padStart(4, '0')}–${String(g.rangeEnd).padStart(4, '0')}`,
      subject: t.subject,
      room: `Room ${101 + idx}`,
      period: `Period ${(idx % 6) + 1}`,
      timeRange: '08:00 – 08:45',
      teacherId: t.id,
      teacherName: t.name,
      teacherCode: t.code,
      totalStudents: totalInGrade,
      status: 'pending',
      lateCount: 0,
      students,
    };
  });
}

function makeInitialAllocations(): TeacherAllocation[] {
  return [
    {
      teacherId: 'teacher014',
      name: 'Sir Imran Farooq',
      initials: 'IF',
      subject: 'Core Curriculum',
      wing: 'Primary & Senior',
      assignedSectionCodes: ['NUR', 'C4', 'C8', 'C12'],
    },
    {
      teacherId: 'teacher022',
      name: 'Ms. Hina Qureshi',
      initials: 'HQ',
      subject: 'Science & Maths',
      wing: 'Middle & High',
      assignedSectionCodes: ['C1', 'C5', 'C9'],
    },
    {
      teacherId: 'teacher007',
      name: 'Ustadh Salman Arshad',
      initials: 'SA',
      subject: 'Languages',
      wing: 'Junior & Middle',
      assignedSectionCodes: ['C2', 'C6', 'C10'],
    },
    {
      teacherId: 'teacher031',
      name: 'Mr. Daniyal Tariq',
      initials: 'DT',
      subject: 'Computing',
      wing: 'Senior Wing',
      assignedSectionCodes: ['C3', 'C7', 'C11'],
    },
  ];
}

function cloneClassesForDate(templateClasses: ClassSection[], dateKey: string): ClassSection[] {
  return templateClasses.map((cls) => ({
    ...cls,
    dateKey,
    status: 'pending',
    submittedTime: undefined,
    submittedAtMs: undefined,
    lastSyncedAt: undefined,
    overdueMinutes: undefined,
    students: cls.students.map((s) => ({
      ...s,
      status: 'P',
      remark: undefined,
      leaveReason: undefined,
    })),
  }));
}

function createDefaultStore(): StoreState {
  const users = makeInitialUsers();
  const baseClasses = makeInitialClasses(users);
  const todayKey = getTodayDateKey();
  return {
    adminSetupDone: false,
    users,
    classes: baseClasses,
    attendanceByDate: {
      [todayKey]: cloneClassesForDate(baseClasses, todayKey),
    },
    teacherAllocations: makeInitialAllocations(),
    leaveRequests: [],
    auditEvents: [],
    watchlist: [],
    notifications: [],
    broadcastSentAt: null,
  };
}

export class MarkItStore {
  private state: StoreState;

  constructor() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      try {
        const raw = fs.readFileSync(STORE_PATH, 'utf8');
        const parsed = JSON.parse(raw) as Partial<StoreState>;
        const fallback = createDefaultStore();
        const todayKey = getTodayDateKey();
        const baseClasses =
          Array.isArray(parsed.classes) && parsed.classes.length > 0
            ? parsed.classes
            : fallback.classes;
        const attendanceByDate =
          parsed.attendanceByDate && typeof parsed.attendanceByDate === 'object'
            ? parsed.attendanceByDate
            : { [todayKey]: baseClasses.map((c) => ({ ...c, dateKey: todayKey })) };

        this.state = {
          adminSetupDone: Boolean(parsed.adminSetupDone),
          users: Array.isArray(parsed.users) && parsed.users.length > 0 ? parsed.users : fallback.users,
          classes: baseClasses,
          attendanceByDate,
          teacherAllocations:
            Array.isArray(parsed.teacherAllocations) && parsed.teacherAllocations.length > 0
              ? parsed.teacherAllocations
              : fallback.teacherAllocations,
          leaveRequests: Array.isArray(parsed.leaveRequests) ? parsed.leaveRequests : [],
          auditEvents: Array.isArray(parsed.auditEvents) ? parsed.auditEvents : [],
          watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : [],
          notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
          broadcastSentAt: parsed.broadcastSentAt ?? null,
        };
      } catch {
        this.state = createDefaultStore();
        this.save();
      }
    } else {
      this.state = createDefaultStore();
      this.save();
    }
  }

  private save() {
    fs.writeFileSync(STORE_PATH, JSON.stringify(this.state, null, 2), 'utf8');
  }

  public isAdminSetupRequired(): boolean {
    const envPass = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPass.length > 0) return false;
    const adminUser = this.state.users.find((u) => u.role === 'admin');
    return !this.state.adminSetupDone || !adminUser?.passwordHash;
  }

  public setupInitialAdmin(password: string, adminId = 'admin', name = 'Campus Admin & Principal'): StoredUserRecord {
    const trimmedId = adminId.trim() || 'admin';
    let admin = this.state.users.find((u) => u.role === 'admin');
    const hashed = hashPassword(password);
    const unifiedAliases = ['admin', 'principal'].filter(
      (alias) => alias.toLowerCase() !== trimmedId.toLowerCase()
    );
    if (!admin) {
      admin = {
        id: trimmedId,
        role: 'admin',
        name: name.trim() || 'Campus Admin & Principal',
        className: 'Administration',
        sectionCode: 'ALL',
        passwordHash: hashed,
        previousIds: unifiedAliases,
      };
      this.state.users.unshift(admin);
    } else {
      admin.id = trimmedId;
      admin.name = name.trim() || admin.name;
      admin.passwordHash = hashed;
      admin.previousIds = unifiedAliases;
    }
    this.state.adminSetupDone = true;
    this.save();
    return admin;
  }

  public authenticateUser(idInput: string, passwordInput: string): StoredUserRecord | null {
    const normalized = idInput.trim();
    if (!normalized || !passwordInput) return null;

    const lower = normalized.toLowerCase();
    const isUnifiedAdminAlias = lower === 'admin' || lower === 'principal';

    // Optional server-side ADMIN_PASSCODE override for unified Admin & Principal login
    const envAdminPass = (process.env.ADMIN_PASSCODE || '').trim();
    if (envAdminPass.length > 0 && isUnifiedAdminAlias) {
      if (safeEqualStrings(passwordInput, envAdminPass)) {
        const admin = this.state.users.find((u) => u.role === 'admin');
        if (admin) return admin;
      }
      return null;
    }

    const user =
      this.state.users.find(
        (u) =>
          u.id.toLowerCase() === lower ||
          (u.previousIds && u.previousIds.some((p) => p.toLowerCase() === lower))
      ) || (isUnifiedAdminAlias ? this.state.users.find((u) => u.role === 'admin') : undefined);

    if (!user) return null;
    if (!verifyPassword(passwordInput, user.passwordHash)) return null;
    return user;
  }

  public getUserById(userId: string): StoredUserRecord | undefined {
    const lower = userId.trim().toLowerCase();
    return (
      this.state.users.find(
        (u) =>
          u.id.toLowerCase() === lower ||
          (u.previousIds && u.previousIds.some((p) => p.toLowerCase() === lower))
      ) ||
      (lower === 'admin' || lower === 'principal'
        ? this.state.users.find((u) => u.role === 'admin')
        : undefined)
    );
  }

  public toPublicUser(u: StoredUserRecord): ProvisionedUser {
    return {
      id: u.id,
      role: u.role,
      name: u.name,
      className: u.className,
      sectionCode: u.sectionCode,
      subject: u.subject,
      guardianName: u.guardianName,
      guardianContact: u.guardianContact,
      hasPassword: Boolean(u.passwordHash),
      previousIds: u.previousIds,
      promotedAt: u.promotedAt,
    };
  }

  private sanitizeDateKey(dateKey?: string): string {
    if (dateKey && /^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
    return getTodayDateKey();
  }

  public getClassesForDate(dateKey?: string): ClassSection[] {
    const key = this.sanitizeDateKey(dateKey);
    if (!this.state.attendanceByDate[key]) {
      this.state.attendanceByDate[key] = cloneClassesForDate(this.state.classes, key);
      this.save();
    }
    return this.state.attendanceByDate[key];
  }

  public getAvailableDates(): string[] {
    const set = new Set([getTodayDateKey(), ...Object.keys(this.state.attendanceByDate)]);
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }

  public getDailyTrend(): DailyTrendPoint[] {
    const dates = Object.keys(this.state.attendanceByDate).sort().slice(-7);
    return dates.map((dKey) => {
      const dayClasses = this.state.attendanceByDate[dKey] || [];
      const marked = dayClasses.filter((c) => c.status === 'marked');
      const totalStu = marked.reduce((acc, c) => acc + c.students.length, 0);
      const presentStu = marked.reduce(
        (acc, c) => acc + c.students.filter((s) => s.status === 'P').length,
        0
      );
      const dt = new Date(`${dKey}T12:00:00`);
      const day = dt.toLocaleDateString('en-US', { weekday: 'short' });
      return {
        dateKey: dKey,
        day,
        rate: totalStu > 0 ? Number(((presentStu / totalStu) * 100).toFixed(1)) : 0,
        markedClasses: marked.length,
        totalClasses: dayClasses.length,
      };
    });
  }

  private computeStudentHistory(user: StoredUserRecord): {
    studentRecentDays: StudentRecentDay[];
    studentSubjects: StudentSubjectStat[];
  } {
    const dates = Object.keys(this.state.attendanceByDate).sort((a, b) => b.localeCompare(a));
    const recent: StudentRecentDay[] = [];
    const subjMap = new Map<
      string,
      { subject: string; teacher: string; attended: number; total: number; room: string; schedule: string }
    >();

    for (const dKey of dates) {
      const dayClasses = this.state.attendanceByDate[dKey] || [];
      for (const cls of dayClasses) {
        const stu = cls.students.find((s) => s.id.toLowerCase() === user.id.toLowerCase());
        if (!stu && cls.gradeLabel !== user.className) continue;
        if (cls.status !== 'marked') continue;

        const effectiveStatus = stu?.status ?? 'P';
        const dt = new Date(`${dKey}T12:00:00`);
        const dayNum = String(dt.getDate()).padStart(2, '0');
        const dateLabel = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        recent.push({
          id: `${dKey}-${cls.id}`,
          dateKey: dKey,
          dayNumber: dayNum,
          subject: cls.subject,
          dateLabel,
          teacher: cls.teacherName,
          period: cls.period,
          status: effectiveStatus === 'P' ? 'Present' : effectiveStatus === 'A' ? 'Absent' : 'Late',
          note: stu?.leaveReason || stu?.remark,
        });

        const existing = subjMap.get(cls.subject) || {
          subject: cls.subject,
          teacher: cls.teacherName,
          attended: 0,
          total: 0,
          room: cls.room,
          schedule: cls.timeRange,
        };
        existing.total += 1;
        if (effectiveStatus === 'P') existing.attended += 1;
        subjMap.set(cls.subject, existing);
      }
    }

    const studentSubjects: StudentSubjectStat[] = Array.from(subjMap.values()).map((s) => ({
      ...s,
      percentage: s.total > 0 ? Number(((s.attended / s.total) * 100).toFixed(1)) : 100,
    }));

    return {
      studentRecentDays: recent.slice(0, 14),
      studentSubjects,
    };
  }

  public getWorkspaceForUser(user: StoredUserRecord, dateKeyInput?: string) {
    const selectedDate = this.sanitizeDateKey(dateKeyInput);
    const dayClasses = this.getClassesForDate(selectedDate);
    const availableDates = this.getAvailableDates();
    const dailyTrend = this.getDailyTrend();

    const baseNotifications = this.state.notifications.filter((n) => {
      if (n.targetUserId === 'ALL') return true;
      if (user.role === 'admin' && (n.targetUserId === 'admin' || n.targetUserId === 'principal')) {
        return true;
      }
      return n.targetUserId.toLowerCase() === user.id.toLowerCase();
    });

    if (user.role === 'admin') {
      return {
        selectedDate,
        availableDates,
        dailyTrend,
        classes: dayClasses,
        teacherAllocations: this.state.teacherAllocations,
        leaveRequests: this.state.leaveRequests,
        auditEvents: this.state.auditEvents,
        watchlist: this.state.watchlist,
        broadcastSentAt: this.state.broadcastSentAt,
        notifications: baseNotifications,
        directory: this.state.users
          .filter((u) => u.role !== 'admin')
          .map((u) => this.toPublicUser(u)),
      };
    }

    if (user.role === 'teacher') {
      const alloc = this.state.teacherAllocations.find(
        (t) => t.teacherId.toLowerCase() === user.id.toLowerCase()
      );
      const allowedCodes = alloc ? alloc.assignedSectionCodes : [];
      const visibleClasses = dayClasses.filter(
        (c) => c.teacherId.toLowerCase() === user.id.toLowerCase() || allowedCodes.includes(c.code)
      );
      return {
        selectedDate,
        availableDates,
        dailyTrend: [],
        classes: visibleClasses,
        teacherAllocations: alloc ? [alloc] : [],
        leaveRequests: this.state.leaveRequests,
        auditEvents: this.state.auditEvents.slice(0, 15),
        watchlist: [],
        broadcastSentAt: this.state.broadcastSentAt,
        notifications: baseNotifications,
        directory: [],
      };
    }

    // Student role: only their own data & per-day attendance summary
    const myLeaveRequests = this.state.leaveRequests.filter(
      (l) => l.studentId.toLowerCase() === user.id.toLowerCase()
    );
    const myClasses = dayClasses.filter((c) => c.gradeLabel === user.className);
    const { studentRecentDays, studentSubjects } = this.computeStudentHistory(user);
    return {
      selectedDate,
      availableDates,
      dailyTrend: [],
      studentRecentDays,
      studentSubjects,
      classes: myClasses,
      teacherAllocations: [],
      leaveRequests: myLeaveRequests,
      auditEvents: [],
      watchlist: [],
      broadcastSentAt: null,
      notifications: baseNotifications,
      directory: [],
    };
  }

  public addAudit(
    evt: Omit<AuditLogEvent, 'id' | 'timestamp' | 'dateLabel' | 'acknowledged'>
  ): AuditLogEvent {
    const time = formatNowTime();
    const record: AuditLogEvent = {
      ...evt,
      id: `AUD-${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: time,
      dateLabel: `${time} · Today`,
      acknowledged: false,
    };
    this.state.auditEvents = [record, ...this.state.auditEvents].slice(0, 200);
    return record;
  }

  public provisionOrUpdateUser(params: {
    id: string;
    role: 'student' | 'teacher';
    name: string;
    className: string;
    password?: string;
    subject?: string;
    guardianName?: string;
    guardianContact?: string;
    actorId: string;
  }): { user: ProvisionedUser; issuedPassword?: string } {
    const trimmedId = params.id.trim();
    const existing = this.state.users.find((u) => u.id.toLowerCase() === trimmedId.toLowerCase());
    const gradeEntry = GRADE_CATALOG.find((g) => g.name === params.className);
    const sectionCode =
      params.role === 'teacher'
        ? gradeEntry?.code || 'GEN'
        : `${gradeEntry?.code || 'NUR'}-A`;

    const issuedPassword = params.password && params.password.trim().length > 0
      ? params.password.trim()
      : !existing?.passwordHash
      ? generateIssuedPassword()
      : undefined;

    if (existing) {
      existing.name = params.name.trim() || existing.name;
      existing.role = params.role;
      existing.className = params.role === 'teacher' ? 'Faculty' : params.className;
      existing.sectionCode = sectionCode;
      if (params.subject !== undefined) existing.subject = params.subject.trim();
      if (params.guardianName !== undefined) existing.guardianName = params.guardianName.trim();
      if (params.guardianContact !== undefined) existing.guardianContact = params.guardianContact.trim();
      if (issuedPassword) {
        existing.passwordHash = hashPassword(issuedPassword);
      }
      this.syncClassRosterForGrade(existing.className);
      this.syncTeacherAllocationEntry(existing);
      this.addAudit({
        category: 'roster',
        badgeLabel: 'Credential Updated',
        title: `Account Updated (${existing.id})`,
        target: `${existing.name} (${existing.id})`,
        actor: `Admin (${params.actorId})`,
        changeSummary: `${existing.role} · ${existing.className}`,
        reason: issuedPassword ? 'Password issued & profile updated' : 'Profile updated by Admin',
      });
      this.save();
      return { user: this.toPublicUser(existing), issuedPassword };
    }

    const created: StoredUserRecord = {
      id: trimmedId,
      role: params.role,
      name: params.name.trim(),
      className: params.role === 'teacher' ? 'Faculty' : params.className,
      sectionCode,
      subject: params.subject?.trim(),
      guardianName: params.guardianName?.trim() || 'Parent / Guardian',
      guardianContact: params.guardianContact?.trim() || '',
      passwordHash: issuedPassword ? hashPassword(issuedPassword) : null,
      previousIds: [],
    };
    this.state.users.push(created);
    this.syncClassRosterForGrade(created.className);
    this.syncTeacherAllocationEntry(created);
    this.addAudit({
      category: 'roster',
      badgeLabel: 'ID Created',
      title: `New ${created.role} ID Provisioned`,
      target: `${created.name} (${created.id})`,
      actor: `Admin (${params.actorId})`,
      changeSummary: `Assigned to ${created.className}`,
      reason: 'Created by Admin Credential Manager',
    });
    this.save();
    return { user: this.toPublicUser(created), issuedPassword };
  }

  public resetUserPassword(userId: string, customPassword: string | undefined, actorId: string) {
    const user = this.state.users.find((u) => u.id.toLowerCase() === userId.toLowerCase());
    if (!user || user.role === 'admin') return null;
    const issuedPassword =
      customPassword && customPassword.trim().length >= 4
        ? customPassword.trim()
        : generateIssuedPassword();
    user.passwordHash = hashPassword(issuedPassword);
    this.addAudit({
      category: 'roster',
      badgeLabel: 'Password Issued',
      title: `Credential Reset (${user.id})`,
      target: `${user.name} (${user.id})`,
      actor: `Admin (${actorId})`,
      changeSummary: 'New portal password generated',
      reason: 'Admin issued login credentials',
    });
    this.save();
    return { user: this.toPublicUser(user), issuedPassword };
  }

  public bulkActivateClassPasswords(className: string, actorId: string, reissueAll = false) {
    const targets = this.state.users.filter(
      (u) => u.role === 'student' && u.className === className && (reissueAll || !u.passwordHash)
    );
    const issued: Array<{ id: string; name: string; className: string; password: string }> = [];
    targets.forEach((stu) => {
      const pwd = generateIssuedPassword();
      stu.passwordHash = hashPassword(pwd);
      issued.push({ id: stu.id, name: stu.name, className: stu.className, password: pwd });
    });
    if (issued.length > 0) {
      this.addAudit({
        category: 'roster',
        badgeLabel: reissueAll ? 'Excel Sheet Issued' : 'Batch Credentials',
        title: `Issued ${issued.length} Student Passwords`,
        target: `${className} Roster`,
        actor: `Admin (${actorId})`,
        changeSummary: `${issued.length} accounts ${reissueAll ? 'issued for Excel distribution' : 'activated'}`,
        reason: `Batch password activation for ${className}`,
      });
      this.save();
    }
    return issued;
  }

  private syncTeacherAllocationEntry(user: StoredUserRecord) {
    if (user.role !== 'teacher') return;
    const exists = this.state.teacherAllocations.some(
      (t) => t.teacherId.toLowerCase() === user.id.toLowerCase()
    );
    if (!exists) {
      const initials = user.name
        .split(' ')
        .slice(0, 2)
        .map((p) => p[0] || '')
        .join('')
        .toUpperCase();
      this.state.teacherAllocations.push({
        teacherId: user.id,
        name: user.name,
        initials: initials || 'TR',
        subject: user.subject || 'General Curriculum',
        wing: 'Campus Wing',
        assignedSectionCodes: user.sectionCode ? [user.sectionCode] : [],
      });
    }
  }

  private syncClassRosterForGrade(gradeName: string) {
    const applyToClassList = (list: ClassSection[]) => {
      const cls = list.find((c) => c.gradeLabel === gradeName);
      if (!cls) return;
      const allInGrade = this.state.users.filter(
        (u) => u.role === 'student' && u.className === gradeName
      );
      cls.totalStudents = allInGrade.length;
      const existingById = new Map(cls.students.map((s) => [s.id, s]));
      const activeNamed = allInGrade.filter((u) => u.passwordHash !== null);
      const previewPool =
        activeNamed.length >= 12
          ? activeNamed.slice(0, 30)
          : [...activeNamed, ...allInGrade.filter((u) => u.passwordHash === null)].slice(0, 15);

      cls.students = previewPool.map((stu, idx) => {
        const prev = existingById.get(stu.id);
        const initials = stu.name
          .split(' ')
          .slice(0, 2)
          .map((p) => p[0] || '')
          .join('')
          .toUpperCase();
        return {
          id: stu.id,
          roll: String(idx + 1).padStart(2, '0'),
          rollCode: stu.id,
          name: stu.name,
          guardianName: stu.guardianName || 'Parent / Guardian',
          initials: initials || 'ST',
          status: prev?.status ?? 'P',
          remark: prev?.remark,
          leaveReason: prev?.leaveReason,
        };
      });
    };

    applyToClassList(this.state.classes);
    Object.values(this.state.attendanceByDate).forEach((dayClasses) => {
      applyToClassList(dayClasses);
    });
  }

  public promoteClass(fromClassName: string, actorId: string) {
    const currentEntry = GRADE_CATALOG.find((g) => g.name === fromClassName);
    if (!currentEntry || !currentEntry.nextGrade) {
      return { error: 'This class cannot be promoted further.' };
    }
    const nextEntry = GRADE_CATALOG.find((g) => g.name === currentEntry.nextGrade);
    if (!nextEntry) {
      return { error: 'Target promotion grade not found.' };
    }

    const candidates = this.state.users.filter(
      (u) => u.role === 'student' && u.className === fromClassName
    );
    if (candidates.length === 0) {
      return { error: `No students currently assigned to ${fromClassName}.` };
    }

    const nowTime = formatNowTime();
    const idRedirects: Array<{ oldId: string; newId: string; name: string }> = [];
    let nextFallbackNum = nextEntry.rangeStart;

    const findUnusedTargetId = (preferredNum: number): string => {
      const preferredId = `Std${String(preferredNum).padStart(4, '0')}`;
      const conflict = this.state.users.find(
        (u) =>
          u.id.toLowerCase() === preferredId.toLowerCase() &&
          u.className !== fromClassName &&
          (u.passwordHash !== null || u.name !== `Student ${String(preferredNum).padStart(4, '0')}`)
      );
      if (!conflict) {
        this.state.users = this.state.users.filter(
          (u) => !(u.id.toLowerCase() === preferredId.toLowerCase() && u.className !== fromClassName)
        );
        return preferredId;
      }
      while (true) {
        const candidateId = `Std${String(nextFallbackNum).padStart(4, '0')}`;
        nextFallbackNum++;
        const taken = this.state.users.some((u) => u.id.toLowerCase() === candidateId.toLowerCase());
        if (!taken) return candidateId;
      }
    };

    candidates.forEach((stu) => {
      const oldId = stu.id;
      const match = /^Std(\d+)$/i.exec(oldId);
      let newId = oldId;
      if (match) {
        const oldNum = parseInt(match[1], 10);
        const offsetInBlock = ((oldNum - currentEntry.rangeStart) % 100 + 100) % 100;
        const preferredNum = nextEntry.rangeStart + offsetInBlock;
        newId = findUnusedTargetId(preferredNum);
      }

      if (oldId !== newId) {
        stu.previousIds = [...(stu.previousIds || []), oldId];
        if (stu.name === `Student ${oldId.replace(/\D/g, '').padStart(4, '0')}`) {
          stu.name = `Student ${newId.replace(/\D/g, '').padStart(4, '0')}`;
        }
        stu.id = newId;
      }

      stu.className = nextEntry.name;
      stu.sectionCode = `${nextEntry.code}-A`;
      stu.promotedAt = `${nowTime} · Today`;

      idRedirects.push({ oldId, newId, name: stu.name });

      this.state.leaveRequests.forEach((lr) => {
        if (lr.studentId === oldId) {
          lr.studentId = newId;
          lr.gradeSection = nextEntry.name;
        }
      });

      this.state.notifications.unshift({
        id: `NTF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        targetUserId: newId,
        type: 'promotion',
        title: `Promoted to ${nextEntry.name}`,
        message: `You have been promoted from ${fromClassName} to ${nextEntry.name}. Your updated Student ID is ${newId}.`,
        createdAt: `${nowTime} · Today`,
        read: false,
      });
    });

    this.state.notifications = this.state.notifications.slice(0, 500);
    this.syncClassRosterForGrade(fromClassName);
    this.syncClassRosterForGrade(nextEntry.name);

    this.addAudit({
      category: 'promotion',
      badgeLabel: 'Class Promoted',
      secondaryBadge: `${candidates.length} Students`,
      title: `${fromClassName} → ${nextEntry.name}`,
      target: `${fromClassName} (${candidates.length} students promoted)`,
      actor: `Admin (${actorId})`,
      changeSummary: `${fromClassName} → ${nextEntry.name} (IDs updated to ${nextEntry.rangeStart}–${nextEntry.rangeEnd})`,
      fromValue: fromClassName,
      toValue: nextEntry.name,
      reason: 'Annual / Term class promotion executed with automatic ID progression & live notifications',
    });

    this.save();
    return {
      promotedCount: candidates.length,
      fromClassName,
      toClassName: nextEntry.name,
      idRedirects,
    };
  }

  public updateLiveAttendance(params: {
    classId: string;
    studentId: string;
    status: AttendanceStatus;
    remark?: string;
    leaveReason?: string;
    dateKey?: string;
    actorId: string;
    actorName: string;
  }) {
    const key = this.sanitizeDateKey(params.dateKey);
    const dayClasses = this.getClassesForDate(key);
    const cls = dayClasses.find((c) => c.id === params.classId);
    if (!cls) return null;
    const stu = cls.students.find((s) => s.id === params.studentId);
    if (!stu) return null;

    const prevStatus = stu.status;
    stu.status = params.status;
    stu.remark = params.remark !== undefined ? params.remark : params.status === 'P' ? undefined : stu.remark;
    stu.leaveReason =
      params.leaveReason !== undefined
        ? params.leaveReason
        : params.status === 'L'
        ? stu.leaveReason
        : undefined;

    const now = formatNowTime();
    cls.lastSyncedAt = now;
    if (cls.status !== 'marked') {
      cls.status = 'marked';
      cls.submittedTime = now;
      cls.submittedAtMs = Date.now();
    }

    if (params.status === 'L' && params.leaveReason) {
      this.addAudit({
        category: 'leave',
        badgeLabel: 'Direct Leave',
        secondaryBadge: key,
        title: 'Direct Leave Logged',
        target: `${stu.name} (${stu.id} · ${cls.gradeLabel})`,
        actor: `${params.actorName} (${params.actorId})`,
        changeSummary: `${prevStatus} → L (Leave)`,
        fromValue: prevStatus,
        toValue: 'L (Leave)',
        reason: `[${key}] Issue: ${params.leaveReason}${params.remark ? ` (${params.remark})` : ''}`,
      });
    } else if (prevStatus !== params.status) {
      this.addAudit({
        category: 'edit',
        badgeLabel: 'Live Attendance',
        secondaryBadge: key,
        title: 'Live Roll Call Update',
        target: `${stu.name} (${stu.id} · ${cls.gradeLabel})`,
        actor: `${params.actorName} (${params.actorId})`,
        changeSummary: `${prevStatus} → ${params.status}`,
        fromValue: prevStatus,
        toValue: params.status,
        reason: `[${key}] ${params.remark || 'Real-time roll call update'}`,
      });
    }

    this.recomputeWatchlistFromClasses(key);
    this.save();
    return { cls, dateKey: key };
  }

  public batchMarkAttendance(params: {
    classId: string;
    status: AttendanceStatus;
    dateKey?: string;
    actorId: string;
    actorName: string;
  }) {
    const key = this.sanitizeDateKey(params.dateKey);
    const dayClasses = this.getClassesForDate(key);
    const cls = dayClasses.find((c) => c.id === params.classId);
    if (!cls) return null;
    cls.students = cls.students.map((s) => ({
      ...s,
      status: params.status,
      remark: params.status === 'P' ? undefined : s.remark,
    }));
    const now = formatNowTime();
    cls.lastSyncedAt = now;
    cls.status = 'marked';
    cls.submittedTime = now;
    cls.submittedAtMs = Date.now();
    this.recomputeWatchlistFromClasses(key);
    this.save();
    return { cls, dateKey: key };
  }

  public submitClassAttendance(params: {
    classId: string;
    dateKey?: string;
    actorId: string;
    actorName: string;
  }) {
    const key = this.sanitizeDateKey(params.dateKey);
    const dayClasses = this.getClassesForDate(key);
    const cls = dayClasses.find((c) => c.id === params.classId);
    if (!cls) return null;
    const now = formatNowTime();
    const wasMarked = cls.status === 'marked';
    cls.status = 'marked';
    cls.submittedTime = now;
    cls.submittedAtMs = cls.submittedAtMs ?? Date.now();
    cls.lastSyncedAt = now;
    cls.overdueMinutes = undefined;

    const absentOrLeave = cls.students.filter((s) => s.status !== 'P').length;
    const presentCount = cls.students.length - absentOrLeave;
    this.addAudit({
      category: 'edit',
      badgeLabel: wasMarked ? '24h Edit Synced' : 'Roll Call Submitted',
      secondaryBadge: key,
      title: wasMarked ? 'Attendance Updated (24h Window)' : 'Class Roll Call Submitted',
      target: `${cls.gradeLabel} · ${cls.subject}`,
      actor: `${params.actorName} (${params.actorId})`,
      changeSummary: `${presentCount}/${cls.students.length} Present · ${absentOrLeave} Exceptions`,
      reason: `Saved for ${key} and synced live to Admin Command`,
    });

    const adminNotif: UserNotification = {
      id: `NTF-${Date.now()}-${cls.code}`,
      targetUserId: 'admin',
      type: 'attendance',
      title: `Attendance Done · ${cls.gradeLabel}`,
      message: `${cls.gradeLabel} (${key}) marked by ${params.actorName}: ${presentCount}/${cls.students.length} Present, ${absentOrLeave} Exceptions.`,
      createdAt: `${now} · ${key}`,
      read: false,
    };
    this.state.notifications = [adminNotif, ...this.state.notifications].slice(0, 500);

    this.recomputeWatchlistFromClasses(key);
    this.save();
    return { cls, dateKey: key, adminNotification: adminNotif };
  }

  private recomputeWatchlistFromClasses(dateKey?: string) {
    const dayClasses = this.getClassesForDate(dateKey);
    const flagged: WatchlistStudent[] = [];
    dayClasses.forEach((cls) => {
      cls.students.forEach((stu) => {
        if (stu.status === 'A') {
          const existing = this.state.watchlist.find((w) => w.id === stu.id);
          flagged.push({
            id: stu.id,
            name: stu.name,
            gradeSection: cls.gradeLabel,
            consecutiveDays: existing ? existing.consecutiveDays : 1,
            lastPresent: existing ? existing.lastPresent : 'Previous Session',
            guardianContact: 'On file',
            notified: existing?.notified ?? false,
          });
        }
      });
    });
    this.state.watchlist = flagged.slice(0, 50);
  }

  public publishTeacherRoster(teacherId: string, sectionCodes: string[], actorId: string) {
    const alloc = this.state.teacherAllocations.find(
      (t) => t.teacherId.toLowerCase() === teacherId.toLowerCase()
    );
    if (!alloc) return null;
    const prevCodes = [...alloc.assignedSectionCodes];
    alloc.assignedSectionCodes = [...sectionCodes];
    if (alloc.pendingSlot && sectionCodes.includes(alloc.pendingSlot.code)) {
      alloc.pendingSlot = undefined;
    }

    const applyRoster = (list: ClassSection[]) => {
      list.forEach((cls) => {
        if (sectionCodes.includes(cls.code)) {
          cls.teacherId = alloc.teacherId;
          cls.teacherName = alloc.name;
          cls.newlyAssigned = !prevCodes.includes(cls.code);
        }
      });
    };
    applyRoster(this.state.classes);
    Object.values(this.state.attendanceByDate).forEach(applyRoster);

    this.addAudit({
      category: 'roster',
      badgeLabel: 'Roster Change',
      title: `Roster Updated for ${alloc.name}`,
      target: sectionCodes.join(', ') || 'No Classes',
      actor: `Admin (${actorId})`,
      changeSummary: `${prevCodes.length} → ${sectionCodes.length} classes`,
      fromValue: prevCodes.join(', ') || 'None',
      toValue: sectionCodes.join(', ') || 'None',
      reason: 'Roster assignment published across faculty devices',
    });

    const teacherNotif: UserNotification = {
      id: `NTF-${Date.now()}-RST`,
      targetUserId: alloc.teacherId,
      type: 'system',
      title: 'Class Roster Updated',
      message: `Admin updated your assigned classes: ${sectionCodes.join(', ') || 'None'}.`,
      createdAt: `${formatNowTime()} · Today`,
      read: false,
    };
    this.state.notifications = [teacherNotif, ...this.state.notifications].slice(0, 500);

    this.save();
    return alloc;
  }

  public submitStudentLeave(
    student: StoredUserRecord,
    req: {
      type: 'Sick' | 'Family' | 'Other';
      fromDate: string;
      toDate: string;
      days: number;
      reason: string;
      attachmentName?: string;
    }
  ): StudentLeaveRequest {
    const item: StudentLeaveRequest = {
      id: `LR-${Math.floor(200 + Math.random() * 800)}`,
      studentId: student.id,
      studentName: student.name,
      gradeSection: student.className,
      type: req.type,
      fromDate: req.fromDate,
      toDate: req.toDate,
      days: req.days,
      reason: req.reason,
      attachmentName: req.attachmentName,
      submittedAt: `Today, ${formatNowTime()}`,
      status: 'Pending',
    };
    this.state.leaveRequests = [item, ...this.state.leaveRequests];
    this.addAudit({
      category: 'leave',
      badgeLabel: 'Student Leave',
      secondaryBadge: 'Awaiting Review',
      title: 'Student Leave Application',
      target: `${student.name} (${student.id} · ${student.className})`,
      actor: `${student.name} (Student Portal)`,
      changeSummary: `${req.type} Leave (${req.days}d)`,
      reason: req.reason,
    });
    const adminNotif: UserNotification = {
      id: `NTF-${Date.now()}-LR`,
      targetUserId: 'admin',
      type: 'leave',
      title: `Leave Request · ${student.name}`,
      message: `${student.name} (${student.id} · ${student.className}) applied for ${req.type} leave (${req.days}d).`,
      createdAt: `${formatNowTime()} · Today`,
      read: false,
    };
    this.state.notifications = [adminNotif, ...this.state.notifications].slice(0, 500);
    this.save();
    return item;
  }

  public updateLeaveStatus(leaveId: string, status: StudentLeaveRequest['status'], actorId: string) {
    const lr = this.state.leaveRequests.find((l) => l.id === leaveId);
    if (!lr) return null;
    lr.status = status;
    this.addAudit({
      category: 'leave',
      badgeLabel: `Leave ${status}`,
      title: `Leave Request ${status}`,
      target: `${lr.studentName} (${lr.studentId})`,
      actor: `Admin (${actorId})`,
      changeSummary: `Status → ${status}`,
      toValue: status,
      reason: lr.reason,
    });
    this.state.notifications.unshift({
      id: `NTF-${Date.now()}`,
      targetUserId: lr.studentId,
      type: 'leave',
      title: `Leave Request ${status}`,
      message: `Your ${lr.type} leave (${lr.fromDate}) was marked ${status}.`,
      createdAt: `${formatNowTime()} · Today`,
      read: false,
    });
    this.save();
    return lr;
  }

  public acknowledgeAudit(id: string) {
    const evt = this.state.auditEvents.find((e) => e.id === id);
    if (!evt) return null;
    evt.acknowledged = true;
    this.save();
    return evt;
  }

  public nudgeTeacher(classId: string, actorId: string, dateKey?: string) {
    const key = this.sanitizeDateKey(dateKey);
    const dayClasses = this.getClassesForDate(key);
    const cls = dayClasses.find((c) => c.id === classId);
    if (!cls) return null;
    this.addAudit({
      category: 'edit',
      badgeLabel: 'Reminder Sent',
      secondaryBadge: key,
      title: 'Roll Call Reminder',
      target: `${cls.gradeLabel} (${cls.teacherName})`,
      actor: `Admin (${actorId})`,
      changeSummary: 'Reminder dispatched to teacher handset',
      reason: `Roll call pending for ${cls.period} (${key})`,
    });
    const teacherNotif: UserNotification = {
      id: `NTF-${Date.now()}-${cls.code}`,
      targetUserId: cls.teacherId,
      type: 'attendance',
      title: `Attendance Reminder · ${cls.gradeLabel}`,
      message: `Admin Reminder: Please mark and submit attendance for ${cls.gradeLabel} (${key}).`,
      createdAt: `${formatNowTime()} · ${key}`,
      read: false,
    };
    this.state.notifications = [teacherNotif, ...this.state.notifications].slice(0, 500);
    this.save();
    return { cls, notification: teacherNotif, dateKey: key };
  }

  public broadcastReminder(actorId: string, dateKey?: string) {
    const key = this.sanitizeDateKey(dateKey);
    const now = formatNowTime();
    this.state.broadcastSentAt = now;
    const dayClasses = this.getClassesForDate(key);
    const pending = dayClasses.filter((c) => c.status === 'pending');
    const createdNotifs: UserNotification[] = [];
    pending.forEach((cls) => {
      const notif: UserNotification = {
        id: `NTF-${Date.now()}-${cls.code}`,
        targetUserId: cls.teacherId,
        type: 'attendance',
        title: `Urgent Reminder · ${cls.gradeLabel}`,
        message: `Admin requested immediate roll call submission for ${cls.gradeLabel} (${key}).`,
        createdAt: `${now} · ${key}`,
        read: false,
      };
      createdNotifs.push(notif);
      this.state.notifications.unshift(notif);
    });
    this.addAudit({
      category: 'edit',
      badgeLabel: 'Broadcast Alert',
      secondaryBadge: key,
      title: 'Admin Broadcast Reminder',
      target: `${pending.length} Pending Classes`,
      actor: `Admin (${actorId})`,
      changeSummary: 'Broadcast sent to faculty devices',
      reason: `Real-time reminder alert dispatched for ${key}`,
    });
    this.save();
    return { time: now, notifications: createdNotifs, dateKey: key };
  }

  public notifyGuardian(studentId: string) {
    const w = this.state.watchlist.find((item) => item.id === studentId);
    if (!w) return null;
    w.notified = true;
    this.save();
    return w;
  }

  public markNotificationsRead(userId: string, isAdmin = false) {
    this.state.notifications.forEach((n) => {
      const matchesAdmin = isAdmin && (n.targetUserId === 'admin' || n.targetUserId === 'principal');
      if (
        n.targetUserId.toLowerCase() === userId.toLowerCase() ||
        n.targetUserId === 'ALL' ||
        matchesAdmin
      ) {
        n.read = true;
      }
    });
    this.save();
  }

  public changeOwnPassword(userId: string, newPassword: string) {
    const user = this.state.users.find((u) => u.id.toLowerCase() === userId.toLowerCase());
    if (!user) return false;
    user.passwordHash = hashPassword(newPassword);
    this.save();
    return true;
  }
}
