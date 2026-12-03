import crypto from 'node:crypto';
import {
  type AttendanceStatus,
  type AuditLogEvent,
  type ClassInchargeAssignment,
  type ClassSection,
  type ClassYearSummary,
  type DailyTrendPoint,
  DEFAULT_ANNUAL_LEAVE_LIMIT,
  DEFAULT_RELATIVE_PASSWORD,
  deriveSchoolPrefix,
  formatSchoolUserId,
  getTodayDateKey,
  GRADE_CATALOG,
  type MonthlyCatalogPoint,
  type PasswordResetRequest,
  type PasswordResetSource,
  type ProvisionedUser,
  type StudentLeaveRequest,
  type StudentRecentDay,
  type StudentRosterItem,
  type StudentSubjectStat,
  type StudentYearSummary,
  type SubjectClass,
  type TeacherAllocation,
  type UserLeaveQuota,
  type UserNotification,
  type UserRole,
  type WatchlistStudent,
  type YearAnalyticsPayload,
} from '../src/types/markit.ts';
import type { VapidKeyPair } from './webPush.ts';

export interface PushSubscriptionRecord {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  userId: string;
  deviceId: string;
  updatedAt: number;
}

export interface StoredUserRecord {
  id: string;
  role: UserRole;
  name: string;
  nickname?: string;
  bio?: string;
  subjectDetails?: string;
  className: string;
  sectionCode: string;
  subject?: string;
  guardianName?: string;
  guardianContact?: string;
  passwordHash: string | null;
  visiblePassword?: string | null;
  isActive?: boolean;
  previousIds?: string[];
  promotedAt?: string;
}

export interface StoredSubjectClass {
  id: string;
  className: string;
  sectionCode: string;
  subjectName: string;
  teacherId: string;
  schedule: string;
  room: string;
}

export interface PersistedSession {
  token: string;
  userId: string;
  role: UserRole;
  schoolId?: string;
  dateKey?: string;
  deviceId?: string;
  createdAt: number;
}

export interface DeviceBinding {
  deviceId: string;
  userId: string;
  updatedAt: number;
}

export interface BulkPasswordOverrides {
  all?: string;
  students?: string;
  teachers?: string;
  byClass?: Record<string, string>;
}

export interface StoreState {
  adminSetupDone: boolean;
  schoolId?: string;
  schoolName?: string;
  schoolCode?: string;
  factoryResetDone?: boolean;
  allowCatalogLazySeed?: boolean;
  users: StoredUserRecord[];
  classes: ClassSection[];
  attendanceByDate: Record<string, ClassSection[]>;
  teacherAllocations: TeacherAllocation[];
  subjectClasses: StoredSubjectClass[];
  leaveRequests: StudentLeaveRequest[];
  auditEvents: AuditLogEvent[];
  watchlist: WatchlistStudent[];
  notifications: UserNotification[];
  passwordResetRequests: PasswordResetRequest[];
  sessions: Record<string, PersistedSession>;
  deviceBindings: Record<string, DeviceBinding>;
  pushSubscriptions?: PushSubscriptionRecord[];
  vapidKeys?: VapidKeyPair;
  annualLeaveLimit: number;
  broadcastSentAt: string | null;
  bulkPasswordOverrides?: BulkPasswordOverrides;
  migratedAcademy123?: boolean;
}

export interface StorePersistence {
  loadRaw(): string | null;
  saveRaw(json: string): void;
  loadSessionsRaw?(): string | null;
  saveSessionsRaw?(json: string): void;
  loadKey?(key: string): string | null;
  saveKey?(key: string, json: string): void;
  deleteKey?(key: string): void;
}

export interface InitialAdminConfig {
  adminId?: string;
  principalName?: string;
  passwordHash?: string | null;
}

export interface MarkItStoreOptions {
  persistence?: StorePersistence;
  adminPasscode?: string;
  seedMode?: 'demo' | 'empty';
  schoolId?: string;
  schoolName?: string;
  schoolCode?: string;
  initialAdmin?: InitialAdminConfig;
}

const PAKISTANI_STUDENT_FIRST = [
  'Ahsan', 'Fatima', 'Hamza', 'Zainab', 'Bilal', 'Ayesha', 'Usman', 'Hira',
  'Saad', 'Maryam', 'Talha', 'Sana', 'Omar', 'Amna', 'Zohaib', 'Mahnoor',
  'Hassan', 'Khadija', 'Fahad', 'Laiba', 'Taimoor', 'Noor', 'Subhan', 'Iqra',
];

const PAKISTANI_STUDENT_LAST = [
  'Raza', 'Zahra', 'Tariq', 'Siddiqui', 'Ahmed', 'Khan', 'Qureshi', 'Malik',
  'Mahmood', 'Javed', 'Farooq', 'Chaudhry', 'Aslam', 'Niazi', 'Abbasi', 'Hashmi',
  'Sheikh', 'Bukhari', 'Dar', 'Mirza',
];

const PAKISTANI_FACULTY_PROFILES: Array<{
  id: string;
  name: string;
  subject: string;
  subjectDetails: string;
  bio: string;
  gradeCode: string;
}> = [
  {
    id: 'teacher014',
    name: 'Sir Imran Farooq',
    subject: 'Mathematics',
    subjectDetails: 'Foundational Numeracy, Arithmetic & Problem Solving',
    bio: 'Senior Mathematics educator focused on clear step-by-step concept building and classroom discipline.',
    gradeCode: 'NUR',
  },
  {
    id: 'teacher001',
    name: 'Ms. Ayesha Siddiqui',
    subject: 'English Language',
    subjectDetails: 'Reading Comprehension, Grammar & Composition',
    bio: 'Passionate English language mentor helping young learners build confident reading and speaking habits.',
    gradeCode: 'C1',
  },
  {
    id: 'teacher002',
    name: 'Sir Bilal Mahmood',
    subject: 'General Science',
    subjectDetails: 'Everyday Science, Experiments & Nature Observation',
    bio: 'Dedicated science instructor encouraging curiosity and practical understanding of everyday phenomena.',
    gradeCode: 'C2',
  },
  {
    id: 'teacher003',
    name: 'Ms. Sana Tariq',
    subject: 'Urdu Literature',
    subjectDetails: 'Urdu Qaida, Reading Fluency & Creative Writing',
    bio: 'Urdu specialist committed to strong handwriting, expression, and appreciation of Urdu prose.',
    gradeCode: 'C3',
  },
  {
    id: 'teacher004',
    name: 'Mr. Hamza Raza',
    subject: 'Social Studies',
    subjectDetails: 'Pakistan Studies, Geography & Civic Sense',
    bio: 'Social studies teacher guiding students to understand history, geography, and responsible citizenship.',
    gradeCode: 'C4',
  },
  {
    id: 'teacher005',
    name: 'Ms. Mahnoor Khalid',
    subject: 'Islamiat & Ethics',
    subjectDetails: 'Nazra, Seerah & Character Education',
    bio: 'Islamiat & character-building mentor nurturing respect, honesty, and daily moral values.',
    gradeCode: 'C5',
  },
  {
    id: 'teacher006',
    name: 'Sir Usman Ghani',
    subject: 'Mathematics',
    subjectDetails: 'Algebra, Geometry & Quantitative Reasoning',
    bio: 'Experienced middle-school maths faculty simplifying algebra and geometry for every learner.',
    gradeCode: 'C6',
  },
  {
    id: 'teacher007',
    name: 'Ustadh Salman Arshad',
    subject: 'Urdu & Islamiat',
    subjectDetails: 'Classical Urdu Grammar, Islamiat & Ethics',
    bio: 'Long-serving faculty mentor specializing in Urdu composition and ethical development.',
    gradeCode: 'C7',
  },
  {
    id: 'teacher008',
    name: 'Ms. Zainab Fatima',
    subject: 'English & Arts',
    subjectDetails: 'Academic English, Essay Writing & Oral Presentation',
    bio: 'Focuses on structured English writing, vocabulary expansion, and confident class presentations.',
    gradeCode: 'C8',
  },
  {
    id: 'teacher009',
    name: 'Mr. Kamran Aslam',
    subject: 'Physics & Chemistry',
    subjectDetails: 'Mechanics, Matter & Laboratory Foundations',
    bio: 'Secondary science instructor bridging theory with clear real-world physics and chemistry examples.',
    gradeCode: 'C9',
  },
  {
    id: 'teacher010',
    name: 'Ms. Sadia Noor',
    subject: 'Biology',
    subjectDetails: 'Cell Biology, Botany & Human Physiology',
    bio: 'Biology specialist guiding Grade 9–10 students toward conceptual mastery and board readiness.',
    gradeCode: 'C10',
  },
  {
    id: 'teacher022',
    name: 'Ms. Hina Qureshi',
    subject: 'Physics & Maths',
    subjectDetails: 'Higher Secondary Physics & Applied Calculus',
    bio: 'Senior STEM mentor preparing higher secondary classes with structured conceptual problem sets.',
    gradeCode: 'C11',
  },
  {
    id: 'teacher031',
    name: 'Mr. Daniyal Tariq',
    subject: 'Computer Science',
    subjectDetails: 'Programming Fundamentals, Logic & Databases',
    bio: 'Computing & technology educator training senior students in structured programming and logic.',
    gradeCode: 'C12',
  },
];

function formalStudentNameForNumber(i: number): string {
  const first = PAKISTANI_STUDENT_FIRST[(i - 1) % PAKISTANI_STUDENT_FIRST.length];
  const last = PAKISTANI_STUDENT_LAST[Math.floor((i - 1) / PAKISTANI_STUDENT_FIRST.length) % PAKISTANI_STUDENT_LAST.length];
  return `${first} ${last}`;
}

function initialsOf(name: string): string {
  const clean = name.replace(/^(Sir|Ms\.|Mr\.|Ustadh)\s+/i, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  const out = parts
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase();
  return out || 'MK';
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatShortDateLabel(dateKey: string): string {
  const mIdx = Math.max(0, Math.min(11, parseInt(dateKey.slice(5, 7), 10) - 1));
  const dayNum = parseInt(dateKey.slice(8, 10), 10) || 1;
  return `${SHORT_MONTHS[mIdx]} ${dayNum}`;
}

function formatShortWeekday(dateKey: string): string {
  const y = parseInt(dateKey.slice(0, 4), 10) || 2026;
  const m = parseInt(dateKey.slice(5, 7), 10) || 1;
  const d = parseInt(dateKey.slice(8, 10), 10) || 1;
  return SHORT_WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

export function formatNowTime(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.pbkdf2Sync(password, salt, 2000, 32, 'sha256').toString('hex');
  return `v3:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash || !password) return false;
  if (storedHash.startsWith('v3:') || storedHash.startsWith('v2:')) {
    const parts = storedHash.split(':');
    if (parts.length !== 3) return false;
    const [version, salt, originalHex] = parts;
    const iterations = version === 'v3' ? 2000 : 10000;
    const derived = crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha256');
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  }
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
  return DEFAULT_RELATIVE_PASSWORD;
}

let cachedDefaultPrehash: string | null = null;
function getDefaultPrehash(): string {
  if (!cachedDefaultPrehash) {
    cachedDefaultPrehash = hashPassword(DEFAULT_RELATIVE_PASSWORD);
  }
  return cachedDefaultPrehash;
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
      name: 'Tariq Mahmood',
      nickname: 'Principal',
      bio: 'Campus Administrator & Principal overseeing daily attendance, class incharges, and academic operations.',
      className: 'Administration',
      sectionCode: 'ALL',
      passwordHash: null,
      visiblePassword: null,
      isActive: true,
    },
  ];

  for (const fac of PAKISTANI_FACULTY_PROFILES) {
    users.push({
      id: fac.id,
      role: 'teacher',
      name: fac.name,
      className: 'Faculty',
      sectionCode: fac.gradeCode,
      subject: fac.subject,
      subjectDetails: fac.subjectDetails,
      bio: fac.bio,
      passwordHash: getDefaultPrehash(),
      visiblePassword: DEFAULT_RELATIVE_PASSWORD,
      isActive: true,
    });
  }

  for (const entry of GRADE_CATALOG) {
    // Seed 15 students per grade (12 initial active + 3 reserve); remaining Std0001..Std1300 materialize lazily on login/lookup
    for (let offset = 1; offset <= 15; offset++) {
      const i = entry.rangeStart + offset - 1;
      const id = `Std${String(i).padStart(4, '0')}`;
      const isInitialActive = offset <= 12;
      const fullName = formalStudentNameForNumber(i);
      users.push({
        id,
        role: 'student',
        name: fullName,
        className: entry.name,
        sectionCode: `${entry.code}-A`,
        guardianName: `${PAKISTANI_STUDENT_LAST[(i + 3) % PAKISTANI_STUDENT_LAST.length]} Family`,
        guardianContact: `+92 300 ${String(5500000 + i)}`,
        passwordHash: getDefaultPrehash(),
        visiblePassword: DEFAULT_RELATIVE_PASSWORD,
        isActive: isInitialActive,
      });
    }
  }

  return users;
}

function buildRosterForGrade(gradeName: string, users: StoredUserRecord[]): StudentRosterItem[] {
  const activeStudents = users.filter(
    (u) => u.role === 'student' && u.className === gradeName && u.isActive !== false
  );
  const pool =
    activeStudents.length > 0
      ? activeStudents
      : users.filter((u) => u.role === 'student' && u.className === gradeName).slice(0, 12);

  return pool.map((stu, idx) => ({
    id: stu.id,
    roll: String(idx + 1).padStart(2, '0'),
    rollCode: stu.id,
    name: stu.name,
    nickname: stu.nickname,
    guardianName: stu.guardianName || 'Parent / Guardian',
    initials: initialsOf(stu.nickname || stu.name),
    status: 'P' as AttendanceStatus,
  }));
}

function makeInitialClasses(users: StoredUserRecord[]): ClassSection[] {
  return GRADE_CATALOG.map((g, idx) => {
    const fac =
      PAKISTANI_FACULTY_PROFILES.find((f) => f.gradeCode === g.code) ||
      PAKISTANI_FACULTY_PROFILES[idx % PAKISTANI_FACULTY_PROFILES.length];
    const students = buildRosterForGrade(g.name, users);
    const totalActive = students.length;

    return {
      id: `cls-${g.code.toLowerCase()}`,
      code: g.code,
      gradeGroup: idx >= 10 ? 'g10' : idx >= 9 ? 'g9' : 'g8',
      gradeLabel: g.name,
      sectionLabel: `${g.name} · Daily Class Attendance`,
      subject: 'Daily Attendance',
      room: `Room ${101 + idx}`,
      period: 'Morning Roll Call',
      timeRange: '08:00 – 08:30',
      teacherId: fac.id,
      teacherName: fac.name,
      teacherCode: `FAC-${fac.id.replace(/\D/g, '')}`,
      totalStudents: totalActive,
      status: 'pending',
      lateCount: 0,
      students,
    };
  });
}

function makeInitialAllocations(): TeacherAllocation[] {
  return PAKISTANI_FACULTY_PROFILES.map((fac) => ({
    teacherId: fac.id,
    name: fac.name,
    initials: initialsOf(fac.name),
    subject: fac.subject,
    wing: 'Class Incharge',
    assignedSectionCodes: [fac.gradeCode],
  }));
}

function makeInitialSubjectClasses(): StoredSubjectClass[] {
  const subjects: StoredSubjectClass[] = [];
  const gradeSubjects: Array<{ className: string; code: string; items: Array<[string, string, string]> }> = [
    {
      className: 'Nursery',
      code: 'NUR',
      items: [
        ['English Phonics', 'teacher001', '08:30 – 09:15'],
        ['Early Numeracy', 'teacher014', '09:15 – 10:00'],
        ['Urdu Qaida', 'teacher003', '10:30 – 11:15'],
        ['Nazra & Manners', 'teacher005', '11:15 – 12:00'],
      ],
    },
    {
      className: 'Class 1',
      code: 'C1',
      items: [
        ['English Reading & Writing', 'teacher001', '08:30 – 09:15'],
        ['Mathematics', 'teacher014', '09:15 – 10:00'],
        ['Urdu', 'teacher003', '10:30 – 11:15'],
        ['General Knowledge', 'teacher002', '11:15 – 12:00'],
      ],
    },
    {
      className: 'Class 2',
      code: 'C2',
      items: [
        ['General Science', 'teacher002', '08:30 – 09:15'],
        ['English Grammar', 'teacher001', '09:15 – 10:00'],
        ['Mathematics', 'teacher014', '10:30 – 11:15'],
      ],
    },
  ];

  for (const g of GRADE_CATALOG) {
    const preset = gradeSubjects.find((x) => x.className === g.name);
    if (preset) {
      preset.items.forEach(([subName, tid, sched], idx) => {
        subjects.push({
          id: `SUBJ-${g.code}-${idx + 1}`,
          className: g.name,
          sectionCode: g.code,
          subjectName: subName,
          teacherId: tid,
          schedule: sched,
          room: `Room ${101 + g.index}`,
        });
      });
    } else {
      const incharge =
        PAKISTANI_FACULTY_PROFILES.find((f) => f.gradeCode === g.code) || PAKISTANI_FACULTY_PROFILES[0];
      subjects.push(
        {
          id: `SUBJ-${g.code}-1`,
          className: g.name,
          sectionCode: g.code,
          subjectName: incharge.subject,
          teacherId: incharge.id,
          schedule: '08:30 – 09:15',
          room: `Room ${101 + g.index}`,
        },
        {
          id: `SUBJ-${g.code}-2`,
          className: g.name,
          sectionCode: g.code,
          subjectName: 'English Language',
          teacherId: g.index >= 7 ? 'teacher008' : 'teacher001',
          schedule: '09:15 – 10:00',
          room: `Room ${101 + g.index}`,
        },
        {
          id: `SUBJ-${g.code}-3`,
          className: g.name,
          sectionCode: g.code,
          subjectName: 'Urdu & Islamiat',
          teacherId: g.index >= 6 ? 'teacher007' : 'teacher005',
          schedule: '10:30 – 11:15',
          room: `Room ${101 + g.index}`,
        }
      );
    }
  }
  return subjects;
}

function enumerateDateRange(fromDate: string, toDate: string, maxDays = 31): string[] {
  const from = new Date(`${fromDate}T12:00:00`);
  const to = new Date(`${toDate}T12:00:00`);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return [fromDate];
  const start = from <= to ? from : to;
  const end = from <= to ? to : from;
  const out: string[] = [];
  const cursor = new Date(start.getTime());
  while (cursor <= end && out.length < maxDays) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, '0');
    const d = String(cursor.getDate()).padStart(2, '0');
    out.push(`${y}-${m}-${d}`);
    cursor.setDate(cursor.getDate() + 1);
  }
  return out.length > 0 ? out : [fromDate];
}

function cloneClassesForDate(baseClasses: ClassSection[], dateKey: string): ClassSection[] {
  return baseClasses.map((cls) => ({
    ...cls,
    dateKey,
    status: 'pending',
    submittedTime: undefined,
    submittedAtMs: undefined,
    lastSyncedAt: undefined,
    lateCount: 0,
    students: cls.students.map((s) => ({
      ...s,
      status: 'P',
      remark: undefined,
      leaveReason: undefined,
    })),
  }));
}

function buildSeededHistoricalAttendance(baseClasses: ClassSection[], todayKey: string): Record<string, ClassSection[]> {
  const map: Record<string, ClassSection[]> = {};
  const todayDt = new Date(`${todayKey}T12:00:00`);
  const year = todayDt.getFullYear();
  const currentMonthIdx = todayDt.getMonth(); // 0..11

  // Seed up to 3 representative past school days in current year so yearly graphs work immediately while keeping Cloudflare cold-start <5ms
  const sampleDates: string[] = [];
  const candidateMonths =
    currentMonthIdx >= 2
      ? [0, Math.floor(currentMonthIdx / 2), currentMonthIdx]
      : [currentMonthIdx];
  for (const m of candidateMonths) {
    const dt = new Date(year, m, 15, 12, 0, 0);
    if (dt.getDay() === 0) dt.setDate(16);
    if (dt < todayDt) {
      const yStr = dt.getFullYear();
      const mStr = String(dt.getMonth() + 1).padStart(2, '0');
      const dStr = String(dt.getDate()).padStart(2, '0');
      const k = `${yStr}-${mStr}-${dStr}`;
      if (!sampleDates.includes(k)) sampleDates.push(k);
    }
  }
  for (let offset = 1; offset <= 4 && sampleDates.length < 3; offset++) {
    const dt = new Date(todayDt.getTime());
    dt.setDate(dt.getDate() - offset);
    if (dt.getDay() === 0) continue;
    const dKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    if (!sampleDates.includes(dKey)) sampleDates.push(dKey);
  }

  sampleDates.forEach((dKey, dayIdx) => {
    const dayClasses = cloneClassesForDate(baseClasses, dKey).map((cls, clsIdx) => ({
      ...cls,
      status: 'marked' as const,
      submittedTime: '08:25 AM',
      submittedAtMs: Date.now() - (dayIdx + 1) * 86_400_000,
      lastSyncedAt: '08:25 AM',
      students: cls.students.map((stu, stuIdx) => {
        const hash = (dayIdx * 7 + clsIdx * 3 + stuIdx * 11) % 20;
        const status: AttendanceStatus = hash === 0 ? 'A' : hash === 1 ? 'L' : 'P';
        return {
          ...stu,
          status,
          leaveReason: status === 'L' ? 'Sick Leave' : undefined,
        };
      }),
    }));
    map[dKey] = dayClasses;
  });

  // Today stays pending until the Class Incharge submits it live
  map[todayKey] = cloneClassesForDate(baseClasses, todayKey);
  return map;
}

function createEmptyClasses(): ClassSection[] {
  return GRADE_CATALOG.map((g, idx) => ({
    id: `cls-${g.code.toLowerCase()}`,
    code: g.code,
    gradeGroup: idx >= 10 ? 'g10' : idx >= 9 ? 'g9' : 'g8',
    gradeLabel: g.name,
    sectionLabel: `${g.name} · Daily Class Attendance`,
    subject: 'Daily Attendance',
    room: `Room ${101 + idx}`,
    period: 'Morning Roll Call',
    timeRange: '08:00 – 08:30',
    teacherId: '',
    teacherName: 'Unassigned',
    teacherCode: 'UNASSIGNED',
    totalStudents: 0,
    status: 'pending',
    lateCount: 0,
    students: [],
  }));
}

function makeAdminRecord(initialAdmin?: InitialAdminConfig): StoredUserRecord {
  const adminId = initialAdmin?.adminId?.trim() || 'admin';
  const principalName = initialAdmin?.principalName?.trim() || 'Tariq Mahmood';
  const unifiedAliases = adminId.toLowerCase() === 'admin' ? ['principal'] : [];
  return {
    id: adminId,
    role: 'admin',
    name: principalName,
    nickname: 'Principal',
    bio: 'Campus Administrator & Principal overseeing daily attendance, class incharges, and academic operations.',
    className: 'Administration',
    sectionCode: 'ALL',
    passwordHash: initialAdmin?.passwordHash ?? null,
    visiblePassword: null,
    isActive: true,
    previousIds: unifiedAliases,
  };
}

function createEmptyStore(
  initialAdmin?: InitialAdminConfig,
  schoolId?: string,
  schoolName?: string,
  schoolCode?: string
): StoreState {
  const baseClasses = createEmptyClasses();
  const todayKey = getTodayDateKey();
  return {
    adminSetupDone: Boolean(initialAdmin?.passwordHash),
    schoolId,
    schoolName,
    schoolCode,
    factoryResetDone: true,
    allowCatalogLazySeed: false,
    users: [makeAdminRecord(initialAdmin)],
    classes: baseClasses,
    attendanceByDate: { [todayKey]: cloneClassesForDate(baseClasses, todayKey) },
    teacherAllocations: [],
    subjectClasses: [],
    leaveRequests: [],
    auditEvents: [],
    watchlist: [],
    notifications: [],
    passwordResetRequests: [],
    sessions: {},
    deviceBindings: {},
    pushSubscriptions: [],
    annualLeaveLimit: DEFAULT_ANNUAL_LEAVE_LIMIT,
    broadcastSentAt: null,
    migratedAcademy123: true,
  };
}

function createDefaultStore(
  initialAdmin?: InitialAdminConfig,
  schoolId?: string,
  schoolName?: string,
  schoolCode?: string
): StoreState {
  const users = makeInitialUsers();
  if (initialAdmin) {
    users[0] = makeAdminRecord(initialAdmin);
  }
  let baseClasses = makeInitialClasses(users);
  let allocations = makeInitialAllocations();
  let subjectClasses = makeInitialSubjectClasses();

  // For custom/additional multi-tenant schools, apply School Acronym IDs (e.g. APSSTD001, APSTCH001)
  if (schoolId && schoolId !== 'school-main' && (schoolName || schoolCode)) {
    const prefix = deriveSchoolPrefix(schoolName, schoolCode);
    const teacherIdMap = new Map<string, string>();
    let tchSeq = 1;
    let stdSeq = 1;
    for (const u of users) {
      if (u.role === 'teacher') {
        const nextId = formatSchoolUserId(prefix, 'teacher', tchSeq++);
        teacherIdMap.set(u.id, nextId);
        u.id = nextId;
      } else if (u.role === 'student') {
        u.id = formatSchoolUserId(prefix, 'student', stdSeq++);
      }
    }
    baseClasses = makeInitialClasses(users).map((cls) => ({
      ...cls,
      teacherId: teacherIdMap.get(cls.teacherId) || cls.teacherId,
    }));
    allocations = allocations.map((a) => ({
      ...a,
      teacherId: teacherIdMap.get(a.teacherId) || a.teacherId,
    }));
    subjectClasses = subjectClasses.map((s) => ({
      ...s,
      teacherId: teacherIdMap.get(s.teacherId) || s.teacherId,
    }));
  }

  const todayKey = getTodayDateKey();
  return {
    adminSetupDone: Boolean(initialAdmin?.passwordHash),
    schoolId,
    schoolName,
    schoolCode,
    factoryResetDone: false,
    allowCatalogLazySeed: true,
    users,
    classes: baseClasses,
    attendanceByDate: buildSeededHistoricalAttendance(baseClasses, todayKey),
    teacherAllocations: allocations,
    subjectClasses,
    leaveRequests: [],
    auditEvents: [],
    watchlist: [],
    notifications: [],
    passwordResetRequests: [],
    sessions: {},
    deviceBindings: {},
    pushSubscriptions: [],
    annualLeaveLimit: DEFAULT_ANNUAL_LEAVE_LIMIT,
    broadcastSentAt: null,
    migratedAcademy123: true,
  };
}

export class MarkItStore {
  private state: StoreState;
  private persistence?: StorePersistence;
  private adminPasscode: string;

  constructor(options: MarkItStoreOptions = {}) {
    this.persistence = options.persistence;
    const envPass =
      options.adminPasscode !== undefined
        ? options.adminPasscode
        : typeof process !== 'undefined'
        ? process.env?.ADMIN_PASSCODE || ''
        : '';
    this.adminPasscode = envPass.trim();

    const raw = this.persistence ? this.persistence.loadRaw() : null;
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<StoreState>;
        const todayKey = getTodayDateKey();
        const isResetOrFresh =
          Boolean(parsed.factoryResetDone) || parsed.allowCatalogLazySeed === false;

        const loadedUsers =
          Array.isArray(parsed.users) && parsed.users.length > 0
            ? parsed.users
            : isResetOrFresh
            ? [makeAdminRecord(options.initialAdmin)]
            : makeInitialUsers();
        let upgraded = false;

        if (!isResetOrFresh) {
          // Ensure all 13 faculty profiles exist and upgrade generic names to formal Pakistani names
          for (const fac of PAKISTANI_FACULTY_PROFILES) {
            const existingFac = loadedUsers.find((u) => u.id.toLowerCase() === fac.id.toLowerCase());
            if (!existingFac) {
              loadedUsers.push({
                id: fac.id,
                role: 'teacher',
                name: fac.name,
                className: 'Faculty',
                sectionCode: fac.gradeCode,
                subject: fac.subject,
                subjectDetails: fac.subjectDetails,
                bio: fac.bio,
                passwordHash: getDefaultPrehash(),
                visiblePassword: DEFAULT_RELATIVE_PASSWORD,
                isActive: true,
              });
              upgraded = true;
            } else {
              if (/^Faculty Member \d+$/i.test(existingFac.name)) {
                existingFac.name = fac.name;
                upgraded = true;
              }
              if (!existingFac.bio) {
                existingFac.bio = fac.bio;
                upgraded = true;
              }
              if (!existingFac.subjectDetails) {
                existingFac.subjectDetails = fac.subjectDetails;
                upgraded = true;
              }
              if (existingFac.isActive === undefined) {
                existingFac.isActive = true;
                upgraded = true;
              }
            }
          }
        }

        const needsPwdSync = !parsed.migratedAcademy123;
        if (needsPwdSync) upgraded = true;
        loadedUsers.forEach((u) => {
          if (u.role !== 'admin' && !u.passwordHash) {
            u.passwordHash = getDefaultPrehash();
            u.visiblePassword = DEFAULT_RELATIVE_PASSWORD;
            upgraded = true;
          } else if (u.role !== 'admin' && !u.visiblePassword) {
            u.visiblePassword = DEFAULT_RELATIVE_PASSWORD;
            u.passwordHash = getDefaultPrehash();
            upgraded = true;
          } else if (
            needsPwdSync &&
            u.role !== 'admin' &&
            u.visiblePassword === DEFAULT_RELATIVE_PASSWORD
          ) {
            u.passwordHash = getDefaultPrehash();
          }
          if (u.role === 'student') {
            const match = /^Std(\d+)$/i.exec(u.id);
            if (match && /^Student \d+$/i.test(u.name)) {
              u.name = formalStudentNameForNumber(parseInt(match[1], 10));
              upgraded = true;
            }
            if (u.isActive === undefined && match) {
              const num = parseInt(match[1], 10);
              const ge = getGradeEntryForStudentNumber(num);
              const off = ((num - ge.rangeStart) % 100) + 1;
              u.isActive = off <= 12;
              upgraded = true;
            }
          }
        });

        const baseClasses =
          Array.isArray(parsed.classes) && parsed.classes.length > 0
            ? parsed.classes
            : isResetOrFresh
            ? createEmptyClasses()
            : makeInitialClasses(loadedUsers);
        const rawAttendanceByDate =
          parsed.attendanceByDate && typeof parsed.attendanceByDate === 'object'
            ? parsed.attendanceByDate
            : { [todayKey]: cloneClassesForDate(baseClasses, todayKey) };

        // If store only has 1 day (today), backfill earlier months of current year ONLY for demo campuses
        const attendanceByDate =
          !isResetOrFresh && Object.keys(rawAttendanceByDate).length <= 1
            ? {
                ...buildSeededHistoricalAttendance(baseClasses, todayKey),
                ...rawAttendanceByDate,
              }
            : rawAttendanceByDate;

        const subjectClasses = isResetOrFresh
          ? Array.isArray(parsed.subjectClasses)
            ? parsed.subjectClasses
            : []
          : Array.isArray(parsed.subjectClasses) && parsed.subjectClasses.length > 0
          ? parsed.subjectClasses
          : makeInitialSubjectClasses();

        this.state = {
          adminSetupDone: Boolean(parsed.adminSetupDone),
          schoolId: parsed.schoolId || options.schoolId,
          schoolName: options.schoolName || parsed.schoolName,
          schoolCode: options.schoolCode || parsed.schoolCode,
          factoryResetDone: Boolean(parsed.factoryResetDone),
          allowCatalogLazySeed:
            parsed.allowCatalogLazySeed !== undefined
              ? Boolean(parsed.allowCatalogLazySeed)
              : !parsed.factoryResetDone,
          users: loadedUsers,
          classes: baseClasses,
          attendanceByDate,
          teacherAllocations: isResetOrFresh
            ? Array.isArray(parsed.teacherAllocations)
              ? parsed.teacherAllocations
              : []
            : Array.isArray(parsed.teacherAllocations) && parsed.teacherAllocations.length > 0
            ? parsed.teacherAllocations
            : makeInitialAllocations(),
          subjectClasses,
          leaveRequests: Array.isArray(parsed.leaveRequests) ? parsed.leaveRequests : [],
          auditEvents: Array.isArray(parsed.auditEvents) ? parsed.auditEvents : [],
          watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : [],
          notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
          passwordResetRequests: Array.isArray(parsed.passwordResetRequests)
            ? parsed.passwordResetRequests
            : [],
          sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
          deviceBindings:
            parsed.deviceBindings && typeof parsed.deviceBindings === 'object'
              ? parsed.deviceBindings
              : {},
          pushSubscriptions: Array.isArray(parsed.pushSubscriptions) ? parsed.pushSubscriptions : [],
          vapidKeys: parsed.vapidKeys,
          annualLeaveLimit:
            typeof parsed.annualLeaveLimit === 'number' && parsed.annualLeaveLimit >= 1
              ? parsed.annualLeaveLimit
              : DEFAULT_ANNUAL_LEAVE_LIMIT,
          broadcastSentAt: parsed.broadcastSentAt ?? null,
          bulkPasswordOverrides:
            parsed.bulkPasswordOverrides && typeof parsed.bulkPasswordOverrides === 'object'
              ? parsed.bulkPasswordOverrides
              : undefined,
          migratedAcademy123: true,
        };

        if (!isResetOrFresh && (!this.state.schoolId || this.state.schoolId === 'school-main')) {
          // Ensure all 13 teachers appear in teacherAllocations
          for (const fac of PAKISTANI_FACULTY_PROFILES) {
            if (!this.state.teacherAllocations.some((t) => t.teacherId.toLowerCase() === fac.id.toLowerCase())) {
              this.state.teacherAllocations.push({
                teacherId: fac.id,
                name: fac.name,
                initials: initialsOf(fac.name),
                subject: fac.subject,
                wing: 'Class Incharge',
                assignedSectionCodes: [],
              });
              upgraded = true;
            }
          }
        }

        if (upgraded) {
          GRADE_CATALOG.forEach((g) => this.syncClassRosterForGrade(g.name));
          this.save();
        }
      } catch {
        this.state =
          options.seedMode === 'empty'
            ? createEmptyStore(options.initialAdmin, options.schoolId, options.schoolName, options.schoolCode)
            : createDefaultStore(options.initialAdmin, options.schoolId, options.schoolName, options.schoolCode);
        this.save();
      }
    } else {
      this.state =
        options.seedMode === 'empty'
          ? createEmptyStore(options.initialAdmin, options.schoolId, options.schoolName, options.schoolCode)
          : createDefaultStore(options.initialAdmin, options.schoolId, options.schoolName, options.schoolCode);
      this.save();
    }

    if (this.persistence?.loadSessionsRaw) {
      try {
        const sRaw = this.persistence.loadSessionsRaw();
        if (sRaw) {
          const parsedSess = JSON.parse(sRaw) as {
            sessions?: Record<string, PersistedSession>;
            deviceBindings?: Record<string, DeviceBinding>;
          };
          if (parsedSess.sessions && typeof parsedSess.sessions === 'object') {
            this.state.sessions = parsedSess.sessions;
          }
          if (parsedSess.deviceBindings && typeof parsedSess.deviceBindings === 'object') {
            this.state.deviceBindings = parsedSess.deviceBindings;
          }
        }
      } catch {
        // ignore invalid session cache
      }
    }
  }

  private saveSessionsOnly() {
    if (this.persistence?.saveSessionsRaw) {
      this.persistence.saveSessionsRaw(
        JSON.stringify({
          sessions: this.state.sessions,
          deviceBindings: this.state.deviceBindings,
        })
      );
      return;
    }
    this.save();
  }

  private save() {
    if (this.persistence?.saveSessionsRaw) {
      const mainCopy: StoreState = {
        ...this.state,
        sessions: {},
        deviceBindings: {},
      };
      this.persistence.saveRaw(JSON.stringify(mainCopy));
      this.saveSessionsOnly();
      return;
    }
    this.persistence?.saveRaw(JSON.stringify(this.state));
  }

  public isAdminSetupRequired(): boolean {
    if (this.adminPasscode.length > 0) return false;
    const adminUser = this.state.users.find((u) => u.role === 'admin');
    return !this.state.adminSetupDone || !adminUser?.passwordHash;
  }

  public setupInitialAdmin(
    password: string,
    adminId = 'admin',
    name = 'Tariq Mahmood',
    options?: { deferSave?: boolean }
  ): StoredUserRecord {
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
        name: name.trim() || 'Tariq Mahmood',
        nickname: 'Principal',
        bio: 'Campus Administrator & Principal',
        className: 'Administration',
        sectionCode: 'ALL',
        passwordHash: hashed,
        visiblePassword: null,
        isActive: true,
        previousIds: unifiedAliases,
      };
      this.state.users.unshift(admin);
    } else {
      admin.id = trimmedId;
      admin.name = name.trim() || admin.name;
      admin.passwordHash = hashed;
      admin.visiblePassword = null;
      admin.isActive = true;
      admin.previousIds = unifiedAliases;
    }
    this.state.adminSetupDone = true;
    if (this.persistence?.saveSessionsRaw || !options?.deferSave) {
      this.save();
    }
    return admin;
  }

  private ensureCatalogStudentIfMissing(idInput: string): { user: StoredUserRecord; created: boolean } | undefined {
    if (this.state.factoryResetDone || this.state.allowCatalogLazySeed === false) {
      return undefined;
    }
    const isCustomSchool = Boolean(this.state.schoolId && this.state.schoolId !== 'school-main');
    const prefix = deriveSchoolPrefix(this.state.schoolName, this.state.schoolCode);
    const trimmed = idInput.trim();
    let num = 0;
    let canonicalId = '';
    if (isCustomSchool) {
      const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const customMatch = new RegExp(`^${escapedPrefix}std(\\d{1,4})$`, 'i').exec(trimmed);
      if (!customMatch) return undefined;
      num = parseInt(customMatch[1], 10);
      if (num < 1 || num > 1300) return undefined;
      canonicalId = formatSchoolUserId(prefix, 'student', num);
    } else {
      const match = /^std(\d{1,4})$/i.exec(trimmed);
      if (!match) return undefined;
      num = parseInt(match[1], 10);
      if (num < 1 || num > 1300) return undefined;
      canonicalId = `Std${String(num).padStart(4, '0')}`;
    }
    const existing = this.state.users.find((u) => u.id.toLowerCase() === canonicalId.toLowerCase());
    if (existing) return { user: existing, created: false };
    const entry = getGradeEntryForStudentNumber(num);
    const overrides = this.state.bulkPasswordOverrides;
    const effectivePwd =
      overrides?.byClass?.[entry.name] ||
      overrides?.students ||
      overrides?.all ||
      DEFAULT_RELATIVE_PASSWORD;
    const created: StoredUserRecord = {
      id: canonicalId,
      role: 'student',
      name: formalStudentNameForNumber(num),
      className: entry.name,
      sectionCode: `${entry.code}-A`,
      guardianName: `${PAKISTANI_STUDENT_LAST[(num + 3) % PAKISTANI_STUDENT_LAST.length]} Family`,
      guardianContact: `+92 300 ${String(5500000 + num)}`,
      passwordHash: effectivePwd === DEFAULT_RELATIVE_PASSWORD ? getDefaultPrehash() : hashPassword(effectivePwd),
      visiblePassword: effectivePwd,
      isActive: false,
    };
    this.state.users.push(created);
    return { user: created, created: true };
  }

  public authenticateUser(
    idInput: string,
    passwordInput: string,
    options?: { deferSave?: boolean }
  ): StoredUserRecord | null {
    const normalized = idInput.trim();
    if (!normalized || !passwordInput) return null;

    const lower = normalized.toLowerCase();
    const allowUnifiedAdminAlias =
      !this.state.schoolId || this.state.schoolId === 'school-main';
    const isUnifiedAdminAlias =
      allowUnifiedAdminAlias && (lower === 'admin' || lower === 'principal');

    const envAdminPass = this.adminPasscode;
    if (envAdminPass.length > 0 && isUnifiedAdminAlias) {
      if (safeEqualStrings(passwordInput, envAdminPass)) {
        const admin = this.state.users.find((u) => u.role === 'admin');
        if (admin) return admin;
      }
      return null;
    }

    let user =
      this.state.users.find(
        (u) =>
          u.id.toLowerCase() === lower ||
          (u.previousIds && u.previousIds.some((p) => p.toLowerCase() === lower))
      ) || (isUnifiedAdminAlias ? this.state.users.find((u) => u.role === 'admin') : undefined);

    let lazyCreated = false;
    if (!user) {
      const lazy = this.ensureCatalogStudentIfMissing(normalized);
      if (lazy) {
        user = lazy.user;
        lazyCreated = lazy.created;
      }
    }

    if (!user) return null;
    if (!verifyPassword(passwordInput, user.passwordHash)) return null;

    let changed = lazyCreated;
    if (user.passwordHash && !user.passwordHash.startsWith('v3:')) {
      user.passwordHash = hashPassword(passwordInput);
      changed = true;
    }

    // Activate account upon login and sync roster if student
    if (!user.isActive) {
      user.isActive = true;
      if (user.role === 'student') {
        this.syncClassRosterForGrade(user.className);
      }
      changed = true;
    }
    if (changed && (this.persistence?.saveSessionsRaw || !options?.deferSave)) {
      this.save();
    }
    return user;
  }

  public exportStateSnapshot(): StoreState {
    return JSON.parse(JSON.stringify(this.state)) as StoreState;
  }

  public importStateSnapshot(
    rawInput: unknown
  ): { ok: true; usersCount: number } | { error: string } {
    if (!rawInput || typeof rawInput !== 'object') {
      return { error: 'Invalid database backup file.' };
    }
    const parsed = rawInput as Partial<StoreState>;
    if (!Array.isArray(parsed.users) || parsed.users.length === 0) {
      return { error: 'Backup file does not contain users data.' };
    }
    if (!Array.isArray(parsed.classes) || parsed.classes.length === 0) {
      return { error: 'Backup file does not contain classes data.' };
    }
    const todayKey = getTodayDateKey();
    this.state = {
      adminSetupDone: Boolean(parsed.adminSetupDone),
      users: parsed.users.map((u) =>
        u.role === 'admin' ? { ...u, visiblePassword: null } : u
      ),
      classes: parsed.classes,
      attendanceByDate:
        parsed.attendanceByDate && typeof parsed.attendanceByDate === 'object'
          ? parsed.attendanceByDate
          : { [todayKey]: cloneClassesForDate(parsed.classes, todayKey) },
      teacherAllocations: Array.isArray(parsed.teacherAllocations)
        ? parsed.teacherAllocations
        : makeInitialAllocations(),
      subjectClasses: Array.isArray(parsed.subjectClasses)
        ? parsed.subjectClasses
        : makeInitialSubjectClasses(),
      leaveRequests: Array.isArray(parsed.leaveRequests) ? parsed.leaveRequests : [],
      auditEvents: Array.isArray(parsed.auditEvents) ? parsed.auditEvents : [],
      watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      passwordResetRequests: Array.isArray(parsed.passwordResetRequests)
        ? parsed.passwordResetRequests
        : [],
      sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
      deviceBindings:
        parsed.deviceBindings && typeof parsed.deviceBindings === 'object'
          ? parsed.deviceBindings
          : {},
      pushSubscriptions: Array.isArray(parsed.pushSubscriptions) ? parsed.pushSubscriptions : [],
      vapidKeys: parsed.vapidKeys,
      annualLeaveLimit:
        typeof parsed.annualLeaveLimit === 'number' && parsed.annualLeaveLimit >= 1
          ? parsed.annualLeaveLimit
          : DEFAULT_ANNUAL_LEAVE_LIMIT,
      broadcastSentAt: parsed.broadcastSentAt ?? null,
      migratedAcademy123: true,
    };
    this.save();
    return { ok: true, usersCount: this.state.users.length };
  }

  public getUserById(userId: string): StoredUserRecord | undefined {
    const lower = userId.trim().toLowerCase();
    const allowUnifiedAdminAlias =
      !this.state.schoolId || this.state.schoolId === 'school-main';
    return (
      this.state.users.find(
        (u) =>
          u.id.toLowerCase() === lower ||
          (u.previousIds && u.previousIds.some((p) => p.toLowerCase() === lower))
      ) ||
      (allowUnifiedAdminAlias && (lower === 'admin' || lower === 'principal')
        ? this.state.users.find((u) => u.role === 'admin')
        : undefined)
    );
  }

  public toPublicUser(u: StoredUserRecord, includePassword = false): ProvisionedUser {
    return {
      id: u.id,
      role: u.role,
      name: u.name,
      nickname: u.nickname,
      bio: u.bio,
      subjectDetails: u.subjectDetails,
      className: u.className,
      sectionCode: u.sectionCode,
      subject: u.subject,
      guardianName: u.guardianName,
      guardianContact: u.guardianContact,
      hasPassword: Boolean(u.passwordHash),
      isActive: u.isActive !== false,
      assignedPassword: includePassword
        ? u.visiblePassword || (u.passwordHash ? 'Custom (set by user)' : DEFAULT_RELATIVE_PASSWORD)
        : undefined,
      previousIds: u.previousIds,
      promotedAt: u.promotedAt,
    };
  }

  public saveSession(session: PersistedSession) {
    const keys = Object.keys(this.state.sessions);
    if (keys.length > 200) {
      const sorted = keys
        .map((k) => [k, this.state.sessions[k].createdAt] as const)
        .sort((a, b) => a[1] - b[1]);
      for (let i = 0; i < sorted.length - 150; i++) {
        delete this.state.sessions[sorted[i][0]];
      }
    }
    this.state.sessions[session.token] = session;
    if (session.deviceId) {
      const cleanDevice = session.deviceId.trim().slice(0, 128);
      if (cleanDevice) {
        this.state.deviceBindings[cleanDevice] = {
          deviceId: cleanDevice,
          userId: session.userId,
          updatedAt: Date.now(),
        };
      }
    }
    this.saveSessionsOnly();
  }

  public getSession(token: string): PersistedSession | undefined {
    return this.state.sessions[token];
  }

  public updateSessionDate(token: string, dateKey: string) {
    const existing = this.state.sessions[token];
    if (existing && existing.dateKey !== dateKey) {
      existing.dateKey = dateKey;
      this.saveSessionsOnly();
    }
  }

  public deleteSession(token: string) {
    if (this.state.sessions[token]) {
      delete this.state.sessions[token];
      this.saveSessionsOnly();
    }
  }

  public redirectSessionUserIds(redirectMap: Map<string, string>) {
    let changed = false;
    Object.values(this.state.sessions).forEach((sess) => {
      const nextId = redirectMap.get(sess.userId.toLowerCase());
      if (nextId) {
        sess.userId = nextId;
        changed = true;
      }
    });
    Object.values(this.state.deviceBindings).forEach((binding) => {
      const nextId = redirectMap.get(binding.userId.toLowerCase());
      if (nextId) {
        binding.userId = nextId;
        changed = true;
      }
    });
    (this.state.pushSubscriptions || []).forEach((sub) => {
      const nextId = redirectMap.get(sub.userId.toLowerCase());
      if (nextId) {
        sub.userId = nextId;
        changed = true;
      }
    });
    if (changed) this.save();
  }

  public registerDeviceUser(deviceId: string, userId: string) {
    const cleanDevice = deviceId.trim().slice(0, 128);
    if (!cleanDevice || !userId) return;
    const existing = this.state.deviceBindings[cleanDevice];
    if (existing && existing.userId.toLowerCase() === userId.toLowerCase()) {
      return;
    }
    this.state.deviceBindings[cleanDevice] = {
      deviceId: cleanDevice,
      userId,
      updatedAt: Date.now(),
    };
    this.saveSessionsOnly();
  }

  public clearDeviceBinding(deviceId: string) {
    const cleanDevice = deviceId.trim().slice(0, 128);
    if (!cleanDevice) return;
    if (this.state.deviceBindings[cleanDevice]) {
      delete this.state.deviceBindings[cleanDevice];
      this.saveSessionsOnly();
    }
  }

  public getDeviceNotifications(deviceId: string, userId: string): {
    authorized: boolean;
    activeUserId: string | null;
    notifications: UserNotification[];
  } {
    const cleanDevice = deviceId.trim().slice(0, 128);
    const binding = this.state.deviceBindings[cleanDevice];
    if (!binding) {
      return { authorized: false, activeUserId: null, notifications: [] };
    }
    const user = this.getUserById(binding.userId);
    const reqLower = userId.trim().toLowerCase();
    const boundLower = binding.userId.toLowerCase();
    const adminAliasOk =
      user?.role === 'admin' && (reqLower === 'admin' || reqLower === 'principal' || reqLower === boundLower);
    if (boundLower !== reqLower && !adminAliasOk) {
      return { authorized: false, activeUserId: binding.userId, notifications: [] };
    }
    const unread = this.state.notifications.filter((n) => {
      if (n.read) return false;
      if (n.targetUserId === 'ALL') return true;
      if (user?.role === 'admin' && (n.targetUserId === 'admin' || n.targetUserId === 'principal')) {
        return true;
      }
      return n.targetUserId.toLowerCase() === binding.userId.toLowerCase();
    });
    return {
      authorized: true,
      activeUserId: binding.userId,
      notifications: unread.slice(0, 20),
    };
  }

  public getVapidKeys(): VapidKeyPair | undefined {
    return this.state.vapidKeys;
  }

  public setVapidKeys(keys: VapidKeyPair) {
    this.state.vapidKeys = keys;
    this.save();
  }

  public savePushSubscription(input: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
    userId: string;
    deviceId: string;
  }): PushSubscriptionRecord {
    const cleanEndpoint = input.endpoint.trim();
    const cleanDevice = input.deviceId.trim().slice(0, 128);
    const list = this.state.pushSubscriptions || [];
    // Ensure a browser/device only holds one active subscription owned by the latest logged-in user
    const filtered = list.filter(
      (s) => s.endpoint !== cleanEndpoint && (!cleanDevice || s.deviceId !== cleanDevice)
    );
    const record: PushSubscriptionRecord = {
      endpoint: cleanEndpoint,
      keys: { p256dh: input.keys.p256dh, auth: input.keys.auth },
      userId: input.userId,
      deviceId: cleanDevice,
      updatedAt: Date.now(),
    };
    this.state.pushSubscriptions = [...filtered, record];
    this.save();
    return record;
  }

  public removePushSubscription(params: { endpoint?: string; deviceId?: string }) {
    const list = this.state.pushSubscriptions || [];
    if (!list.length) return;
    const cleanEndpoint = params.endpoint?.trim();
    const cleanDevice = params.deviceId?.trim();
    const next = list.filter((s) => {
      if (cleanEndpoint && s.endpoint === cleanEndpoint) return false;
      if (cleanDevice && s.deviceId === cleanDevice) return false;
      return true;
    });
    if (next.length !== list.length) {
      this.state.pushSubscriptions = next;
      this.save();
    }
  }

  public removeExpiredPushEndpoints(endpoints: string[]) {
    if (!endpoints.length) return;
    const goneSet = new Set(endpoints);
    const list = this.state.pushSubscriptions || [];
    const next = list.filter((s) => !goneSet.has(s.endpoint));
    if (next.length !== list.length) {
      this.state.pushSubscriptions = next;
      this.save();
    }
  }

  public getMatchingPushSubscriptions(target?: {
    targetRole?: UserRole;
    targetUserIds?: string[];
  }): PushSubscriptionRecord[] {
    const list = this.state.pushSubscriptions || [];
    if (!list.length) return [];
    if (!target) return list;
    const targetIdsLower = new Set((target.targetUserIds || []).map((id) => id.toLowerCase()));
    return list.filter((sub) => {
      const user = this.getUserById(sub.userId);
      if (!user) return false;
      if (target.targetRole && user.role === target.targetRole) return true;
      if (targetIdsLower.has(user.id.toLowerCase())) return true;
      return false;
    });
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
      let markedClasses = 0;
      let totalStu = 0;
      let presentStu = 0;
      for (const c of dayClasses) {
        if (c.status === 'marked') {
          markedClasses++;
          totalStu += c.students.length;
          for (const s of c.students) {
            if (s.status === 'P') presentStu++;
          }
        }
      }
      return {
        dateKey: dKey,
        day: formatShortWeekday(dKey),
        rate: totalStu > 0 ? Number(((presentStu / totalStu) * 100).toFixed(1)) : 0,
        markedClasses,
        totalClasses: dayClasses.length,
      };
    });
  }

  private buildUserIndexMaps() {
    const byIdLower = new Map<string, StoredUserRecord>();
    const activeCountByGrade = new Map<string, number>();
    for (const u of this.state.users) {
      byIdLower.set(u.id.toLowerCase(), u);
      if (u.role === 'student' && u.isActive !== false) {
        activeCountByGrade.set(u.className, (activeCountByGrade.get(u.className) || 0) + 1);
      }
    }
    return { byIdLower, activeCountByGrade };
  }

  private computeEnrichedSubjectClasses(
    filterFn?: (sc: StoredSubjectClass) => boolean,
    indexMaps?: { byIdLower: Map<string, StoredUserRecord>; activeCountByGrade: Map<string, number> }
  ): SubjectClass[] {
    const { byIdLower, activeCountByGrade } = indexMaps || this.buildUserIndexMaps();

    return this.state.subjectClasses
      .filter((sc) => (filterFn ? filterFn(sc) : true))
      .map((sc) => {
        const teacher = byIdLower.get(sc.teacherId.toLowerCase());
        const teacherName = teacher?.name || sc.teacherId;
        return {
          id: sc.id,
          className: sc.className,
          sectionCode: sc.sectionCode,
          subjectName: sc.subjectName,
          teacherId: teacher?.id || sc.teacherId,
          teacherName,
          teacherInitials: initialsOf(teacherName),
          teacherBio:
            teacher?.bio || 'Dedicated subject teacher guiding students in daily classwork and understanding.',
          teacherSubjectDetails: teacher?.subjectDetails || teacher?.subject || sc.subjectName,
          schedule: sc.schedule,
          room: sc.room,
          enrolledCount: activeCountByGrade.get(sc.className) ?? 0,
        };
      });
  }

  private computeClassIncharges(
    indexMaps?: { byIdLower: Map<string, StoredUserRecord>; activeCountByGrade: Map<string, number> }
  ): ClassInchargeAssignment[] {
    const { byIdLower, activeCountByGrade } = indexMaps || this.buildUserIndexMaps();
    return GRADE_CATALOG.map((g) => {
      const cls = this.state.classes.find((c) => c.code === g.code || c.gradeLabel === g.name);
      const teacher = cls && cls.teacherId ? byIdLower.get(cls.teacherId.toLowerCase()) : undefined;
      const teacherId = teacher?.id || cls?.teacherId || '';
      const teacherName = teacher?.name || (teacherId ? cls?.teacherName : '') || 'Unassigned';
      return {
        gradeCode: g.code,
        gradeName: g.name,
        teacherId,
        teacherName,
        teacherInitials: teacherId ? initialsOf(teacherName) : '--',
        totalStudents: activeCountByGrade.get(g.name) ?? 0,
      };
    });
  }

  private isDateApprovedLeaveForStudent(studentId: string, dKey: string): StudentLeaveRequest | undefined {
    const lowerId = studentId.toLowerCase();
    return this.state.leaveRequests.find(
      (lr) =>
        lr.studentId.toLowerCase() === lowerId &&
        lr.status === 'Approved' &&
        dKey >= lr.fromDate &&
        dKey <= lr.toDate
    );
  }

  public getStudentLeaveQuota(studentId: string, yearInput?: number): UserLeaveQuota {
    const year = yearInput || new Date().getFullYear();
    const limit = this.state.annualLeaveLimit || DEFAULT_ANNUAL_LEAVE_LIMIT;
    const lowerId = studentId.toLowerCase();
    const yearStr = String(year);

    const relevant = this.state.leaveRequests.filter(
      (lr) =>
        lr.studentId.toLowerCase() === lowerId &&
        (lr.fromDate.startsWith(yearStr) || lr.toDate.startsWith(yearStr))
    );

    const approvedCount = relevant.filter((l) => l.status === 'Approved' || l.status === 'Acknowledged').length;
    const pendingCount = relevant.filter((l) => l.status === 'Pending').length;
    const rejectedCount = relevant.filter((l) => l.status === 'Rejected').length;
    const usedDays = relevant
      .filter((l) => l.status !== 'Rejected')
      .reduce((acc, l) => acc + (Number(l.days) || 1), 0);

    return {
      year,
      limit,
      usedDays,
      remainingDays: Math.max(0, limit - usedDays),
      approvedCount,
      pendingCount,
      rejectedCount,
    };
  }

  public setAnnualLeaveLimit(limit: number, actorId: string) {
    const safeLimit = Math.max(1, Math.min(60, Math.round(limit)));
    this.state.annualLeaveLimit = safeLimit;
    this.addAudit({
      category: 'leave',
      badgeLabel: 'Leave Limit Updated',
      title: `Yearly Leave Limit set to ${safeLimit} days`,
      target: 'All Students',
      actor: `Admin (${actorId})`,
      changeSummary: `Maximum ${safeLimit} leave days allowed per student per year`,
      reason: 'Annual leave policy updated by Admin',
    });
    this.save();
    return safeLimit;
  }

  private computeStudentYearStats(user: StoredUserRecord, year: number): StudentYearSummary {
    const yearPrefix = `${year}-`;
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthBuckets = monthNames.map((label, idx) => ({
      monthKey: `${year}-${String(idx + 1).padStart(2, '0')}`,
      label,
      present: 0,
      absent: 0,
      leave: 0,
    }));

    const dates = Object.keys(this.state.attendanceByDate)
      .filter((d) => d.startsWith(yearPrefix))
      .sort((a, b) => b.localeCompare(a));

    let presentDays = 0;
    let absentDays = 0;
    let leaveDays = 0;
    const recentDays: StudentRecentDay[] = [];

    for (const dKey of dates) {
      const dayClasses = this.state.attendanceByDate[dKey] || [];
      const cls =
        dayClasses.find((c) => c.students.some((s) => s.id.toLowerCase() === user.id.toLowerCase())) ||
        dayClasses.find((c) => c.gradeLabel === user.className);
      if (!cls) continue;

      const stu = cls.students.find((s) => s.id.toLowerCase() === user.id.toLowerCase());
      const approvedLeave = this.isDateApprovedLeaveForStudent(user.id, dKey);
      const isAutoPresentFromLeave =
        Boolean(approvedLeave) || stu?.remark === 'Present (Leave Approved)';

      if (cls.status !== 'marked' && !isAutoPresentFromLeave) continue;

      const effectiveStatus: AttendanceStatus = isAutoPresentFromLeave
        ? 'P'
        : stu?.status ?? 'P';

      if (effectiveStatus === 'P') presentDays++;
      else if (effectiveStatus === 'A') absentDays++;
      else leaveDays++;

      const mIdx = Math.max(0, Math.min(11, parseInt(dKey.slice(5, 7), 10) - 1));
      if (effectiveStatus === 'P') monthBuckets[mIdx].present++;
      else if (effectiveStatus === 'A') monthBuckets[mIdx].absent++;
      else monthBuckets[mIdx].leave++;

      const dateLabel = formatShortDateLabel(dKey);
      recentDays.push({
        id: `${dKey}-${cls.id}`,
        dateKey: dKey,
        dayNumber: dKey.slice(8, 10),
        subject: 'Daily Attendance',
        dateLabel,
        teacher: `${cls.teacherName} (Class Teacher)`,
        period: cls.period,
        status:
          effectiveStatus === 'P'
            ? 'Present'
            : effectiveStatus === 'A'
            ? 'Absent'
            : 'Leave',
        note: isAutoPresentFromLeave
          ? 'Present (Approved Leave)'
          : stu?.leaveReason || stu?.remark,
      });
    }

    const totalMarkedDays = presentDays + absentDays + leaveDays;
    const attendanceRate =
      totalMarkedDays > 0 ? Number(((presentDays / totalMarkedDays) * 100).toFixed(1)) : 100;

    const quota = this.getStudentLeaveQuota(user.id, year);
    const classObj = this.state.classes.find((c) => c.gradeLabel === user.className);

    const monthlyCatalog: MonthlyCatalogPoint[] = monthBuckets.map((b) => {
      const tot = b.present + b.absent + b.leave;
      return {
        ...b,
        rate: tot > 0 ? Number(((b.present / tot) * 100).toFixed(1)) : 0,
      };
    });

    return {
      studentId: user.id,
      studentName: user.name,
      nickname: user.nickname,
      className: user.className,
      classInchargeName: classObj?.teacherName || 'Class Teacher',
      presentDays,
      absentDays,
      leaveDays,
      totalMarkedDays,
      attendanceRate,
      leaveRequestsSent: quota.approvedCount + quota.pendingCount + quota.rejectedCount,
      leaveApproved: quota.approvedCount,
      leaveRejected: quota.rejectedCount,
      leavePending: quota.pendingCount,
      leaveDaysUsed: quota.usedDays,
      annualLeaveLimit: quota.limit,
      remainingLeaves: quota.remainingDays,
      monthlyCatalog,
      recentDays: recentDays.slice(0, 20),
    };
  }

  public getYearAnalytics(yearInput?: number): YearAnalyticsPayload {
    const currentYear = new Date().getFullYear();
    const yearsSet = new Set<number>([currentYear]);
    for (const dKey of Object.keys(this.state.attendanceByDate)) {
      const y = parseInt(dKey.slice(0, 4), 10);
      if (!Number.isNaN(y)) yearsSet.add(y);
    }
    const availableYears = Array.from(yearsSet).sort((a, b) => b - a);
    const year = yearInput && yearsSet.has(yearInput) ? yearInput : currentYear;
    const yearPrefix = `${year}-`;
    const yearStr = String(year);
    const annualLeaveLimit = this.state.annualLeaveLimit || DEFAULT_ANNUAL_LEAVE_LIMIT;

    const classByGrade = new Map<string, ClassSection>();
    for (const cls of this.state.classes) {
      classByGrade.set(cls.gradeLabel, cls);
    }

    const leavesByStudent = new Map<string, StudentLeaveRequest[]>();
    const approvedLeavesByStudent = new Map<string, StudentLeaveRequest[]>();
    for (const lr of this.state.leaveRequests) {
      const sid = lr.studentId.toLowerCase();
      if (lr.fromDate.startsWith(yearStr) || lr.toDate.startsWith(yearStr)) {
        const list = leavesByStudent.get(sid);
        if (list) list.push(lr);
        else leavesByStudent.set(sid, [lr]);
      }
      if (lr.status === 'Approved') {
        const appList = approvedLeavesByStudent.get(sid);
        if (appList) appList.push(lr);
        else approvedLeavesByStudent.set(sid, [lr]);
      }
    }

    const activeStudents = this.state.users.filter(
      (u) => u.role === 'student' && u.isActive !== false
    );

    const accByIdLower = new Map<
      string,
      {
        user: StoredUserRecord;
        presentDays: number;
        absentDays: number;
        leaveDays: number;
        monthPresent: number[];
        monthAbsent: number[];
        monthLeave: number[];
        recentDays: StudentRecentDay[];
      }
    >();

    for (const stu of activeStudents) {
      accByIdLower.set(stu.id.toLowerCase(), {
        user: stu,
        presentDays: 0,
        absentDays: 0,
        leaveDays: 0,
        monthPresent: new Array(12).fill(0),
        monthAbsent: new Array(12).fill(0),
        monthLeave: new Array(12).fill(0),
        recentDays: [],
      });
    }

    const dates = Object.keys(this.state.attendanceByDate)
      .filter((d) => d.startsWith(yearPrefix))
      .sort((a, b) => b.localeCompare(a));

    for (const dKey of dates) {
      const mIdx = Math.max(0, Math.min(11, parseInt(dKey.slice(5, 7), 10) - 1));
      const dateLabel = formatShortDateLabel(dKey);
      const dayNumber = dKey.slice(8, 10);
      const dayClasses = this.state.attendanceByDate[dKey] || [];
      for (const cls of dayClasses) {
        for (const stu of cls.students) {
          const acc = accByIdLower.get(stu.id.toLowerCase());
          if (!acc) continue;
          const approvedList = approvedLeavesByStudent.get(stu.id.toLowerCase());
          const hasApprovedLeave = Boolean(
            approvedList?.some((lr) => dKey >= lr.fromDate && dKey <= lr.toDate)
          );
          const isAutoPresentFromLeave =
            hasApprovedLeave || stu.remark === 'Present (Leave Approved)';

          if (cls.status !== 'marked' && !isAutoPresentFromLeave) continue;

          const effectiveStatus: AttendanceStatus = isAutoPresentFromLeave ? 'P' : stu.status;
          if (effectiveStatus === 'P') {
            acc.presentDays++;
            acc.monthPresent[mIdx]++;
          } else if (effectiveStatus === 'A') {
            acc.absentDays++;
            acc.monthAbsent[mIdx]++;
          } else {
            acc.leaveDays++;
            acc.monthLeave[mIdx]++;
          }

          if (acc.recentDays.length < 20) {
            acc.recentDays.push({
              id: `${dKey}-${cls.id}`,
              dateKey: dKey,
              dayNumber,
              subject: 'Daily Attendance',
              dateLabel,
              teacher: `${cls.teacherName} (Class Teacher)`,
              period: cls.period,
              status:
                effectiveStatus === 'P'
                  ? 'Present'
                  : effectiveStatus === 'A'
                  ? 'Absent'
                  : 'Leave',
              note: isAutoPresentFromLeave
                ? 'Present (Approved Leave)'
                : stu.leaveReason || stu.remark,
            });
          }
        }
      }
    }

    const studentSummaries: StudentYearSummary[] = activeStudents.map((user) => {
      const sid = user.id.toLowerCase();
      const acc = accByIdLower.get(sid)!;
      const totalMarkedDays = acc.presentDays + acc.absentDays + acc.leaveDays;
      const attendanceRate =
        totalMarkedDays > 0 ? Number(((acc.presentDays / totalMarkedDays) * 100).toFixed(1)) : 100;

      const relevantLeaves = leavesByStudent.get(sid) || [];
      let approvedCount = 0;
      let pendingCount = 0;
      let rejectedCount = 0;
      let usedDays = 0;
      for (const l of relevantLeaves) {
        if (l.status === 'Approved' || l.status === 'Acknowledged') approvedCount++;
        else if (l.status === 'Pending') pendingCount++;
        else if (l.status === 'Rejected') rejectedCount++;
        if (l.status !== 'Rejected') usedDays += Number(l.days) || 1;
      }

      const monthlyCatalog: MonthlyCatalogPoint[] = SHORT_MONTHS.map((label, idx) => {
        const present = acc.monthPresent[idx];
        const absent = acc.monthAbsent[idx];
        const leave = acc.monthLeave[idx];
        const tot = present + absent + leave;
        return {
          monthKey: `${year}-${String(idx + 1).padStart(2, '0')}`,
          label,
          present,
          absent,
          leave,
          rate: tot > 0 ? Number(((present / tot) * 100).toFixed(1)) : 0,
        };
      });

      return {
        studentId: user.id,
        studentName: user.name,
        nickname: user.nickname,
        className: user.className,
        classInchargeName: classByGrade.get(user.className)?.teacherName || 'Class Teacher',
        presentDays: acc.presentDays,
        absentDays: acc.absentDays,
        leaveDays: acc.leaveDays,
        totalMarkedDays,
        attendanceRate,
        leaveRequestsSent: approvedCount + pendingCount + rejectedCount,
        leaveApproved: approvedCount,
        leaveRejected: rejectedCount,
        leavePending: pendingCount,
        leaveDaysUsed: usedDays,
        annualLeaveLimit,
        remainingLeaves: Math.max(0, annualLeaveLimit - usedDays),
        monthlyCatalog,
        recentDays: acc.recentDays,
      };
    });

    const overallMonthly: MonthlyCatalogPoint[] = SHORT_MONTHS.map((label, idx) => {
      let present = 0;
      let absent = 0;
      let leave = 0;
      for (const s of studentSummaries) {
        present += s.monthlyCatalog[idx].present;
        absent += s.monthlyCatalog[idx].absent;
        leave += s.monthlyCatalog[idx].leave;
      }
      const tot = present + absent + leave;
      return {
        monthKey: `${year}-${String(idx + 1).padStart(2, '0')}`,
        label,
        present,
        absent,
        leave,
        rate: tot > 0 ? Number(((present / tot) * 100).toFixed(1)) : 0,
      };
    });

    const summariesByClass = new Map<string, StudentYearSummary[]>();
    for (const s of studentSummaries) {
      const arr = summariesByClass.get(s.className);
      if (arr) arr.push(s);
      else summariesByClass.set(s.className, [s]);
    }

    const byClass: ClassYearSummary[] = GRADE_CATALOG.map((g) => {
      const clsStudents = summariesByClass.get(g.name) || [];
      const clsObj = classByGrade.get(g.name);
      let presentMarks = 0;
      let absentMarks = 0;
      let leaveMarks = 0;
      for (const s of clsStudents) {
        presentMarks += s.presentDays;
        absentMarks += s.absentDays;
        leaveMarks += s.leaveDays;
      }
      const totalMarks = presentMarks + absentMarks + leaveMarks;
      return {
        gradeCode: g.code,
        gradeName: g.name,
        classInchargeName: clsObj?.teacherName || 'Unassigned',
        totalStudents: clsStudents.length,
        presentMarks,
        absentMarks,
        leaveMarks,
        totalMarks,
        attendanceRate: totalMarks > 0 ? Number(((presentMarks / totalMarks) * 100).toFixed(1)) : 100,
      };
    });

    let overallPresent = 0;
    let overallAbsent = 0;
    let overallLeave = 0;
    for (const c of byClass) {
      overallPresent += c.presentMarks;
      overallAbsent += c.absentMarks;
      overallLeave += c.leaveMarks;
    }
    const overallTotal = overallPresent + overallAbsent + overallLeave;

    return {
      year,
      availableYears,
      annualLeaveLimit,
      overallPresent,
      overallAbsent,
      overallLeave,
      overallRate: overallTotal > 0 ? Number(((overallPresent / overallTotal) * 100).toFixed(1)) : 100,
      monthlyCatalog: overallMonthly,
      byClass,
      students: studentSummaries,
    };
  }

  private computeStudentHistory(user: StoredUserRecord): {
    studentRecentDays: StudentRecentDay[];
    studentSubjects: StudentSubjectStat[];
    studentYearSummary: StudentYearSummary;
    studentLeaveQuota: UserLeaveQuota;
  } {
    const year = new Date().getFullYear();
    const summary = this.computeStudentYearStats(user, year);
    const quota = this.getStudentLeaveQuota(user.id, year);

    const cls = this.state.classes.find((c) => c.gradeLabel === user.className);
    const studentSubjects: StudentSubjectStat[] = cls
      ? [
          {
            subject: `${cls.gradeLabel} Daily Attendance`,
            teacher: cls.teacherName,
            attended: summary.presentDays,
            total: summary.totalMarkedDays,
            percentage: summary.attendanceRate,
            room: cls.room,
            schedule: cls.timeRange,
          },
        ]
      : [];

    return {
      studentRecentDays: summary.recentDays,
      studentSubjects,
      studentYearSummary: summary,
      studentLeaveQuota: quota,
    };
  }

  public getWorkspaceForUser(
    user: StoredUserRecord,
    dateKeyInput?: string,
    yearInput?: number,
    options?: { includeYearAnalytics?: boolean }
  ) {
    const selectedDate = this.sanitizeDateKey(dateKeyInput);
    const dayClasses = this.getClassesForDate(selectedDate);
    const availableDates = this.getAvailableDates();
    const dailyTrend = this.getDailyTrend();
    const enrichedLeaves = this.state.leaveRequests.map((lr) => {
      const q = this.getStudentLeaveQuota(lr.studentId, yearInput);
      return {
        ...lr,
        annualUsedAfter: q.usedDays,
        annualLimit: q.limit,
      };
    });

    const baseNotifications = this.state.notifications.filter((n) => {
      if (n.targetUserId === 'ALL') return true;
      if (user.role === 'admin' && (n.targetUserId === 'admin' || n.targetUserId === 'principal')) {
        return true;
      }
      return n.targetUserId.toLowerCase() === user.id.toLowerCase();
    });

    const indexMaps = this.buildUserIndexMaps();

    if (user.role === 'admin') {
      return {
        selectedDate,
        availableDates,
        dailyTrend,
        annualLeaveLimit: this.state.annualLeaveLimit || DEFAULT_ANNUAL_LEAVE_LIMIT,
        yearAnalytics: options?.includeYearAnalytics === false ? null : this.getYearAnalytics(yearInput),
        classes: dayClasses,
        classIncharges: this.computeClassIncharges(indexMaps),
        subjectClasses: this.computeEnrichedSubjectClasses(undefined, indexMaps),
        teacherAllocations: this.state.teacherAllocations,
        leaveRequests: enrichedLeaves,
        passwordResetRequests: this.state.passwordResetRequests,
        auditEvents: this.state.auditEvents,
        watchlist: this.state.watchlist,
        broadcastSentAt: this.state.broadcastSentAt,
        notifications: baseNotifications,
        directory: this.state.users
          .filter((u) => u.role !== 'admin')
          .map((u) => this.toPublicUser(u, true)),
      };
    }

    if (user.role === 'teacher') {
      // Day-wise attendance classes ONLY for grades where this teacher is Class Incharge
      const visibleClasses = dayClasses.filter(
        (c) => c.teacherId.toLowerCase() === user.id.toLowerCase()
      );
      const myGrades = new Set(visibleClasses.map((c) => c.gradeLabel));
      const teacherLeaves = enrichedLeaves.filter(
        (l) => myGrades.size === 0 || myGrades.has(l.gradeSection)
      );
      const mySubjectClasses = this.computeEnrichedSubjectClasses(
        (sc) => sc.teacherId.toLowerCase() === user.id.toLowerCase(),
        indexMaps
      );
      const alloc = this.state.teacherAllocations.find(
        (t) => t.teacherId.toLowerCase() === user.id.toLowerCase()
      );
      return {
        selectedDate,
        availableDates,
        dailyTrend: [],
        annualLeaveLimit: this.state.annualLeaveLimit || DEFAULT_ANNUAL_LEAVE_LIMIT,
        classes: visibleClasses,
        classIncharges: this.computeClassIncharges(indexMaps),
        subjectClasses: mySubjectClasses,
        teacherAllocations: alloc ? [alloc] : [],
        leaveRequests: teacherLeaves,
        passwordResetRequests: [],
        auditEvents: this.state.auditEvents.slice(0, 15),
        watchlist: [],
        broadcastSentAt: this.state.broadcastSentAt,
        notifications: baseNotifications,
        directory: this.state.users
          .filter((u) => u.role === 'student' && u.isActive !== false)
          .map((u) => this.toPublicUser(u, false)),
      };
    }

    // Student role: own per-day attendance + graphs + annual leave quota + class subjects
    const myLeaveRequests = enrichedLeaves.filter(
      (l) => l.studentId.toLowerCase() === user.id.toLowerCase()
    );
    const myClasses = dayClasses.filter((c) => c.gradeLabel === user.className);
    const mySubjectClasses = this.computeEnrichedSubjectClasses(
      (sc) => sc.className === user.className
    );
    const { studentRecentDays, studentSubjects, studentYearSummary, studentLeaveQuota } =
      this.computeStudentHistory(user);
    return {
      selectedDate,
      availableDates,
      dailyTrend: [],
      annualLeaveLimit: this.state.annualLeaveLimit || DEFAULT_ANNUAL_LEAVE_LIMIT,
      studentRecentDays,
      studentSubjects,
      studentYearSummary,
      studentLeaveQuota,
      classes: myClasses,
      classIncharges: [],
      subjectClasses: mySubjectClasses,
      teacherAllocations: [],
      leaveRequests: myLeaveRequests,
      passwordResetRequests: [],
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
      id: `AUD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      timestamp: time,
      dateLabel: `${time} · Today`,
      acknowledged: false,
    };
    this.state.auditEvents = [record, ...this.state.auditEvents].slice(0, 200);
    return record;
  }

  public assignClassIncharge(gradeCode: string, teacherId: string, actorId: string) {
    const grade = GRADE_CATALOG.find(
      (g) => g.code.toLowerCase() === gradeCode.trim().toLowerCase() || g.name.toLowerCase() === gradeCode.trim().toLowerCase()
    );
    const teacher = this.state.users.find(
      (u) => u.role === 'teacher' && u.id.toLowerCase() === teacherId.trim().toLowerCase()
    );
    if (!grade || !teacher) return null;

    const applyIncharge = (list: ClassSection[]) => {
      list.forEach((cls) => {
        if (cls.code === grade.code || cls.gradeLabel === grade.name) {
          cls.teacherId = teacher.id;
          cls.teacherName = teacher.name;
          cls.teacherCode = `FAC-${teacher.id.replace(/\D/g, '') || '01'}`;
          cls.newlyAssigned = true;
        }
      });
    };
    applyIncharge(this.state.classes);
    Object.values(this.state.attendanceByDate).forEach(applyIncharge);

    // Sync teacherAllocations with actual incharge classes
    this.state.teacherAllocations.forEach((alloc) => {
      alloc.assignedSectionCodes = this.state.classes
        .filter((c) => c.teacherId.toLowerCase() === alloc.teacherId.toLowerCase())
        .map((c) => c.code);
    });

    this.addAudit({
      category: 'roster',
      badgeLabel: 'Incharge Assigned',
      title: `${grade.name} Incharge → ${teacher.name}`,
      target: `${grade.name} (${grade.code})`,
      actor: `Admin (${actorId})`,
      changeSummary: `Daily attendance incharge set to ${teacher.name} (${teacher.id})`,
      reason: 'Class Incharge assignment updated by Admin',
    });

    const notif: UserNotification = {
      id: `NTF-${Date.now()}-INC`,
      targetUserId: teacher.id,
      type: 'system',
      title: `Class Incharge Assigned · ${grade.name}`,
      message: `Admin assigned you as the Class Incharge for ${grade.name} daily attendance.`,
      createdAt: `${formatNowTime()} · Today`,
      read: false,
    };
    this.state.notifications = [notif, ...this.state.notifications].slice(0, 500);
    this.save();
    return { grade, teacher };
  }

  public createOrUpdateSubjectClass(params: {
    id?: string;
    className: string;
    subjectName: string;
    teacherId: string;
    schedule?: string;
    room?: string;
    actorId: string;
  }) {
    const grade = GRADE_CATALOG.find((g) => g.name === params.className || g.code === params.className);
    const teacher = this.state.users.find(
      (u) => u.role === 'teacher' && u.id.toLowerCase() === params.teacherId.trim().toLowerCase()
    );
    if (!grade || !teacher || !params.subjectName.trim()) return null;

    const cleanSub = params.subjectName.trim();
    const cleanSched = params.schedule?.trim() || '09:00 – 09:45';
    const cleanRoom = params.room?.trim() || `Room ${101 + grade.index}`;

    let item = params.id
      ? this.state.subjectClasses.find((s) => s.id === params.id)
      : this.state.subjectClasses.find(
          (s) => s.className === grade.name && s.subjectName.toLowerCase() === cleanSub.toLowerCase()
        );

    if (item) {
      item.teacherId = teacher.id;
      item.subjectName = cleanSub;
      item.schedule = cleanSched;
      item.room = cleanRoom;
    } else {
      item = {
        id: `SUBJ-${grade.code}-${Date.now().toString(36).slice(-4).toUpperCase()}`,
        className: grade.name,
        sectionCode: grade.code,
        subjectName: cleanSub,
        teacherId: teacher.id,
        schedule: cleanSched,
        room: cleanRoom,
      };
      this.state.subjectClasses.unshift(item);
    }

    const activeEnrolled = this.state.users.filter(
      (u) => u.role === 'student' && u.className === grade.name && u.isActive !== false
    ).length;

    this.addAudit({
      category: 'roster',
      badgeLabel: 'Subject Class',
      title: `${grade.name} · ${cleanSub}`,
      target: `${teacher.name} (${activeEnrolled} students enrolled)`,
      actor: `Admin (${params.actorId})`,
      changeSummary: `${cleanSub} assigned to ${teacher.name} (no attendance link)`,
      reason: 'Custom subject class managed by Admin',
    });

    this.state.notifications.unshift({
      id: `NTF-${Date.now()}-SUB`,
      targetUserId: teacher.id,
      type: 'system',
      title: `Subject Assigned · ${cleanSub}`,
      message: `Admin assigned you to teach ${cleanSub} for ${grade.name} (${activeEnrolled} students enrolled).`,
      createdAt: `${formatNowTime()} · Today`,
      read: false,
    });
    this.save();
    return { item, enrolledCount: activeEnrolled, teacherName: teacher.name };
  }

  public deleteSubjectClass(subjectId: string, actorId: string) {
    const idx = this.state.subjectClasses.findIndex((s) => s.id === subjectId);
    if (idx === -1) return false;
    const removed = this.state.subjectClasses[idx];
    this.state.subjectClasses.splice(idx, 1);
    this.addAudit({
      category: 'roster',
      badgeLabel: 'Subject Removed',
      title: `Removed ${removed.subjectName}`,
      target: `${removed.className}`,
      actor: `Admin (${actorId})`,
      changeSummary: `Removed ${removed.subjectName} from ${removed.className}`,
      reason: 'Subject schedule updated by Admin',
    });
    this.save();
    return true;
  }

  public generateNextSchoolUserId(role: 'student' | 'teacher'): string {
    const prefix = deriveSchoolPrefix(this.state.schoolName, this.state.schoolCode);
    const tag = role === 'teacher' ? 'TCH' : 'STD';
    const re = new RegExp(`^(?:${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})?(?:${tag}|teacher)(\\d+)$`, 'i');
    let maxSeq = 0;
    const usedIds = new Set(this.state.users.map((u) => u.id.toLowerCase()));
    for (const u of this.state.users) {
      if (u.role !== role) continue;
      const m = re.exec(u.id.trim());
      if (m) {
        const n = parseInt(m[1], 10);
        if (!Number.isNaN(n) && n > maxSeq) maxSeq = n;
      }
    }
    let nextSeq = maxSeq + 1;
    let candidate = formatSchoolUserId(prefix, role, nextSeq);
    while (usedIds.has(candidate.toLowerCase())) {
      nextSeq++;
      candidate = formatSchoolUserId(prefix, role, nextSeq);
    }
    return candidate;
  }

  public provisionOrUpdateUser(params: {
    id?: string;
    role: 'student' | 'teacher';
    name: string;
    className: string;
    password?: string;
    subject?: string;
    guardianName?: string;
    guardianContact?: string;
    actorId: string;
  }): { user: ProvisionedUser; issuedPassword?: string } {
    const rawId = (params.id || '').trim();
    const trimmedId = rawId.length > 0 ? rawId : this.generateNextSchoolUserId(params.role);
    const existing = this.state.users.find((u) => u.id.toLowerCase() === trimmedId.toLowerCase());
    const gradeEntry = GRADE_CATALOG.find((g) => g.name === params.className);
    const sectionCode =
      params.role === 'teacher'
        ? gradeEntry?.code || 'GEN'
        : `${gradeEntry?.code || 'NUR'}-A`;

    const issuedPassword =
      params.password && params.password.trim().length > 0
        ? params.password.trim()
        : existing?.visiblePassword || DEFAULT_RELATIVE_PASSWORD;

    if (existing) {
      existing.name = params.name.trim() || existing.name;
      existing.role = params.role;
      existing.className = params.role === 'teacher' ? 'Faculty' : params.className;
      existing.sectionCode = sectionCode;
      existing.isActive = true; // Issuing ID immediately activates account for Admin & Teachers!
      if (params.subject !== undefined) existing.subject = params.subject.trim();
      if (params.guardianName !== undefined) existing.guardianName = params.guardianName.trim();
      if (params.guardianContact !== undefined) existing.guardianContact = params.guardianContact.trim();
      if (issuedPassword) {
        existing.passwordHash = hashPassword(issuedPassword);
        existing.visiblePassword = issuedPassword;
      }
      this.syncClassRosterForGrade(existing.className);
      this.syncTeacherAllocationEntry(existing);
      this.addAudit({
        category: 'roster',
        badgeLabel: 'Active User Issued',
        title: `Active Login Issued (${existing.id})`,
        target: `${existing.name} (${existing.id})`,
        actor: `Admin (${params.actorId})`,
        changeSummary: `${existing.role} · ${existing.className} · Active`,
        reason: 'Issued & activated by Admin',
      });
      this.save();
      return { user: this.toPublicUser(existing, true), issuedPassword };
    }

    const finalPassword = issuedPassword || DEFAULT_RELATIVE_PASSWORD;
    const created: StoredUserRecord = {
      id: trimmedId,
      role: params.role,
      name: params.name.trim(),
      className: params.role === 'teacher' ? 'Faculty' : params.className,
      sectionCode,
      subject: params.subject?.trim(),
      subjectDetails: params.role === 'teacher' ? `${params.subject?.trim() || 'General'} Instructor` : undefined,
      bio: params.role === 'teacher' ? 'Faculty member at MarkIt Campus.' : undefined,
      guardianName: params.guardianName?.trim() || 'Parent / Guardian',
      guardianContact: params.guardianContact?.trim() || '',
      passwordHash: hashPassword(finalPassword),
      visiblePassword: finalPassword,
      isActive: true,
      previousIds: [],
    };
    this.state.users.push(created);
    this.syncClassRosterForGrade(created.className);
    this.syncTeacherAllocationEntry(created);
    this.addAudit({
      category: 'roster',
      badgeLabel: 'New Active User',
      title: `Active ${created.role} Created`,
      target: `${created.name} (${created.id})`,
      actor: `Admin (${params.actorId})`,
      changeSummary: `Assigned to ${created.className} · Active`,
      reason: 'Created & activated by Admin',
    });
    this.save();
    return { user: this.toPublicUser(created, true), issuedPassword: finalPassword };
  }

  public resetUserPassword(userId: string, customPassword: string | undefined, actorId: string) {
    const user = this.state.users.find((u) => u.id.toLowerCase() === userId.toLowerCase());
    if (!user || user.role === 'admin') return null;
    const issuedPassword =
      customPassword && customPassword.trim().length >= 4
        ? customPassword.trim()
        : DEFAULT_RELATIVE_PASSWORD;
    user.passwordHash = hashPassword(issuedPassword);
    user.visiblePassword = issuedPassword;
    user.isActive = true;
    this.syncClassRosterForGrade(user.className);
    this.addAudit({
      category: 'roster',
      badgeLabel: 'Password Reset',
      title: `Password Updated (${user.id})`,
      target: `${user.name} (${user.id})`,
      actor: `Admin (${actorId})`,
      changeSummary: `Password changed by Admin`,
      reason: 'Admin updated user password',
    });
    this.save();
    return { user: this.toPublicUser(user, true), issuedPassword };
  }

  public bulkUpdatePasswords(params: {
    scope: 'all' | 'students' | 'teachers' | 'class';
    className?: string;
    password?: string;
    actorId: string;
  }): { updatedCount: number; issuedPassword: string; targetLabel: string } {
    const issuedPassword =
      params.password && params.password.trim().length >= 4
        ? params.password.trim()
        : DEFAULT_RELATIVE_PASSWORD;
    const hashed =
      issuedPassword === DEFAULT_RELATIVE_PASSWORD ? getDefaultPrehash() : hashPassword(issuedPassword);

    const cleanClass = (params.className || '').trim();
    const targets = this.state.users.filter((u) => {
      if (u.role === 'admin') return false;
      if (params.scope === 'all') return u.role === 'student' || u.role === 'teacher';
      if (params.scope === 'students') return u.role === 'student';
      if (params.scope === 'teachers') return u.role === 'teacher';
      if (params.scope === 'class') {
        if (cleanClass.toLowerCase() === 'teachers' || cleanClass.toLowerCase() === 'faculty') {
          return u.role === 'teacher';
        }
        return u.role === 'student' && u.className.toLowerCase() === cleanClass.toLowerCase();
      }
      return false;
    });

    for (const u of targets) {
      u.passwordHash = hashed;
      u.visiblePassword = issuedPassword;
    }

    if (!this.state.bulkPasswordOverrides) {
      this.state.bulkPasswordOverrides = {};
    }
    if (params.scope === 'all') {
      this.state.bulkPasswordOverrides = { all: issuedPassword };
    } else if (params.scope === 'students') {
      this.state.bulkPasswordOverrides.students = issuedPassword;
      this.state.bulkPasswordOverrides.byClass = {};
    } else if (params.scope === 'teachers') {
      this.state.bulkPasswordOverrides.teachers = issuedPassword;
    } else if (params.scope === 'class' && cleanClass) {
      if (cleanClass.toLowerCase() === 'teachers' || cleanClass.toLowerCase() === 'faculty') {
        this.state.bulkPasswordOverrides.teachers = issuedPassword;
      } else {
        if (!this.state.bulkPasswordOverrides.byClass) {
          this.state.bulkPasswordOverrides.byClass = {};
        }
        this.state.bulkPasswordOverrides.byClass[cleanClass] = issuedPassword;
      }
    }

    const targetLabel =
      params.scope === 'all'
        ? 'Whole School (All Students & Teachers)'
        : params.scope === 'students'
        ? 'All Students'
        : params.scope === 'teachers'
        ? 'All Teachers'
        : cleanClass || 'Selected Class';

    this.addAudit({
      category: 'roster',
      badgeLabel: 'Bulk Password Update',
      title: `Bulk Password Changed (${targets.length} accounts)`,
      target: targetLabel,
      actor: `Admin (${params.actorId})`,
      changeSummary: `${targets.length} passwords updated across ${targetLabel}`,
      reason: 'Bulk password update by Admin',
    });
    this.save();
    return {
      updatedCount: targets.length,
      issuedPassword,
      targetLabel,
    };
  }

  public bulkActivateClassPasswords(className: string, actorId: string, reissueAll = false) {
    const targets = this.state.users.filter(
      (u) => u.role === 'student' && u.className === className && (reissueAll || !u.passwordHash)
    );
    const issued: Array<{ id: string; name: string; className: string; password: string }> = [];
    targets.forEach((stu) => {
      const pwd =
        !reissueAll && stu.visiblePassword
          ? stu.visiblePassword
          : stu.visiblePassword && reissueAll
          ? stu.visiblePassword
          : DEFAULT_RELATIVE_PASSWORD;
      if (!stu.passwordHash || !stu.visiblePassword) {
        stu.passwordHash = hashPassword(pwd);
        stu.visiblePassword = pwd;
      }
      issued.push({ id: stu.id, name: stu.name, className: stu.className, password: pwd });
    });
    if (issued.length > 0) {
      this.addAudit({
        category: 'roster',
        badgeLabel: 'Excel Sheet Ready',
        title: `Downloaded ${issued.length} Student Logins`,
        target: `${className} Students`,
        actor: `Admin (${actorId})`,
        changeSummary: `${issued.length} accounts exported for Excel sharing`,
        reason: `Class logins downloaded for ${className}`,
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
      this.state.teacherAllocations.push({
        teacherId: user.id,
        name: user.name,
        initials: initialsOf(user.name),
        subject: user.subject || 'General Studies',
        wing: 'Class Incharge',
        assignedSectionCodes: [],
      });
    }
  }

  private syncClassRosterForGrade(gradeName: string) {
    const applyToClassList = (list: ClassSection[]) => {
      const cls = list.find((c) => c.gradeLabel === gradeName);
      if (!cls) return;
      const allActive = this.state.users.filter(
        (u) => u.role === 'student' && u.className === gradeName && u.isActive !== false
      );
      const rosterPool =
        allActive.length > 0
          ? allActive
          : this.state.users.filter((u) => u.role === 'student' && u.className === gradeName).slice(0, 12);

      cls.totalStudents = rosterPool.length;
      const existingById = new Map(cls.students.map((s) => [s.id, s]));

      cls.students = rosterPool.map((stu, idx) => {
        const prev = existingById.get(stu.id);
        return {
          id: stu.id,
          roll: String(idx + 1).padStart(2, '0'),
          rollCode: stu.id,
          name: stu.name,
          nickname: stu.nickname,
          guardianName: stu.guardianName || 'Parent / Guardian',
          initials: initialsOf(stu.nickname || stu.name),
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
          u.isActive !== false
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
        id: `NTF-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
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
      reason: 'Class promotion executed with automatic ID updates',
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
        badgeLabel: 'Daily Attendance',
        secondaryBadge: key,
        title: 'Daily Attendance Updated',
        target: `${stu.name} (${stu.id} · ${cls.gradeLabel})`,
        actor: `${params.actorName} (${params.actorId})`,
        changeSummary: `${prevStatus} → ${params.status}`,
        fromValue: prevStatus,
        toValue: params.status,
        reason: `[${key}] ${params.remark || 'Daily roll call update'}`,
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
      badgeLabel: wasMarked ? 'Attendance Updated' : 'Attendance Done',
      secondaryBadge: key,
      title: wasMarked ? 'Daily Attendance Updated' : 'Daily Attendance Saved',
      target: `${cls.gradeLabel}`,
      actor: `${params.actorName} (${params.actorId})`,
      changeSummary: `${presentCount}/${cls.students.length} Present · ${absentOrLeave} Absent/Leave`,
      reason: `Saved for ${key} by Class Incharge`,
    });

    const adminNotif: UserNotification = {
      id: `NTF-${Date.now()}-${cls.code}`,
      targetUserId: 'admin',
      type: 'attendance',
      title: `Attendance Done · ${cls.gradeLabel}`,
      message: `${cls.gradeLabel} (${key}) marked by ${params.actorName}: ${presentCount}/${cls.students.length} Present, ${absentOrLeave} Absent/Leave.`,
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
      badgeLabel: 'Incharge Updated',
      title: `Class Incharges Updated for ${alloc.name}`,
      target: sectionCodes.join(', ') || 'None',
      actor: `Admin (${actorId})`,
      changeSummary: `${prevCodes.length} → ${sectionCodes.length} classes`,
      fromValue: prevCodes.join(', ') || 'None',
      toValue: sectionCodes.join(', ') || 'None',
      reason: 'Incharge classes updated by Admin',
    });

    const teacherNotif: UserNotification = {
      id: `NTF-${Date.now()}-RST`,
      targetUserId: alloc.teacherId,
      type: 'system',
      title: 'Class Incharge Updated',
      message: `Admin assigned you as Class Incharge for: ${sectionCodes.join(', ') || 'None'}.`,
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
      days?: number;
      reason: string;
      attachmentName?: string;
    }
  ): { leaveRequest: StudentLeaveRequest; quota: UserLeaveQuota; inchargeTeacherId?: string } | { error: string } {
    const datesCovered = enumerateDateRange(req.fromDate, req.toDate);
    const computedDays = Math.max(1, datesCovered.length);
    const year = parseInt(req.fromDate.slice(0, 4), 10) || new Date().getFullYear();
    const quota = this.getStudentLeaveQuota(student.id, year);

    if (quota.usedDays + computedDays > quota.limit) {
      return {
        error: `Yearly leave limit reached! You have used ${quota.usedDays} of ${quota.limit} leaves in ${year} (${quota.remainingDays} remaining).`,
      };
    }

    const item: StudentLeaveRequest = {
      id: `LR-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      studentId: student.id,
      studentName: student.name,
      gradeSection: student.className,
      type: req.type,
      fromDate: req.fromDate,
      toDate: req.toDate,
      days: computedDays,
      reason: req.reason,
      attachmentName: req.attachmentName,
      submittedAt: `Today, ${formatNowTime()}`,
      status: 'Pending',
      annualUsedAfter: quota.usedDays + computedDays,
      annualLimit: quota.limit,
    };
    this.state.leaveRequests = [item, ...this.state.leaveRequests];

    const cls = this.state.classes.find((c) => c.gradeLabel === student.className);
    const inchargeTeacherId = cls?.teacherId;

    this.addAudit({
      category: 'leave',
      badgeLabel: 'Leave Requested',
      secondaryBadge: `${computedDays}d`,
      title: 'Student Leave Request',
      target: `${student.name} (${student.id} · ${student.className})`,
      actor: `${student.name} (Student)`,
      changeSummary: `${req.type} Leave (${computedDays}d · ${quota.usedDays + computedDays}/${quota.limit} used this year)`,
      reason: req.reason,
    });

    const adminNotif: UserNotification = {
      id: `NTF-${Date.now()}-LR`,
      targetUserId: 'admin',
      type: 'leave',
      title: `Leave Request · ${student.name}`,
      message: `${student.name} (${student.id} · ${student.className}) applied for ${req.type} leave (${req.fromDate}, ${computedDays}d).`,
      createdAt: `${formatNowTime()} · Today`,
      read: false,
    };
    this.state.notifications.unshift(adminNotif);

    if (inchargeTeacherId) {
      this.state.notifications.unshift({
        id: `NTF-${Date.now()}-LRT`,
        targetUserId: inchargeTeacherId,
        type: 'leave',
        title: `Leave Request · ${student.name} (${student.className})`,
        message: `${student.name} applied for ${req.type} leave (${req.fromDate}). Accept or Reject in Leave Requests.`,
        createdAt: `${formatNowTime()} · Today`,
        read: false,
      });
    }

    this.state.notifications = this.state.notifications.slice(0, 500);
    this.save();
    return {
      leaveRequest: item,
      quota: this.getStudentLeaveQuota(student.id, year),
      inchargeTeacherId,
    };
  }

  public updateLeaveStatus(
    leaveId: string,
    status: StudentLeaveRequest['status'],
    actorId: string,
    actorName = actorId,
    rejectReason?: string
  ) {
    const lr = this.state.leaveRequests.find((l) => l.id === leaveId);
    if (!lr) return null;
    lr.status = status;
    lr.reviewedBy = `${actorName} (${actorId})`;
    lr.reviewedAt = `${formatNowTime()} · Today`;

    let autoMarkedCount = 0;
    if (status === 'Approved') {
      const coveredDates = enumerateDateRange(lr.fromDate, lr.toDate, 31);
      for (const dKey of coveredDates) {
        const dayClasses = this.getClassesForDate(dKey);
        const cls =
          dayClasses.find((c) => c.students.some((s) => s.id.toLowerCase() === lr.studentId.toLowerCase())) ||
          dayClasses.find((c) => c.gradeLabel === lr.gradeSection);
        if (!cls) continue;
        const stu = cls.students.find((s) => s.id.toLowerCase() === lr.studentId.toLowerCase());
        if (stu) {
          // If teacher hasn't marked attendance yet or student wasn't Present, auto-mark Present!
          if (cls.status !== 'marked' || stu.status !== 'P') {
            stu.status = 'P';
            stu.remark = 'Present (Leave Approved)';
            stu.leaveReason = lr.reason;
            autoMarkedCount++;
          }
        }
      }
      if (autoMarkedCount > 0) {
        lr.autoMarkedPresent = true;
      }
    }

    const rejectionNote = rejectReason?.trim() || 'Annual leave limit or policy restriction';

    this.addAudit({
      category: 'leave',
      badgeLabel: status === 'Approved' ? 'Leave Accepted' : status === 'Rejected' ? 'Leave Rejected' : `Leave ${status}`,
      title: `Leave ${status} · ${lr.studentName}`,
      target: `${lr.studentName} (${lr.studentId} · ${lr.gradeSection})`,
      actor: `${actorName} (${actorId})`,
      changeSummary:
        status === 'Approved'
          ? `Accepted · Attendance auto-marked Present for ${lr.fromDate}${lr.toDate !== lr.fromDate ? ` → ${lr.toDate}` : ''}`
          : status === 'Rejected'
          ? `Declined · Reason: ${rejectionNote}`
          : `Status → ${status}`,
      toValue: status,
      reason: status === 'Rejected' ? rejectionNote : lr.reason,
    });

    this.state.notifications.unshift({
      id: `NTF-${Date.now()}-LRS`,
      targetUserId: lr.studentId,
      type: 'leave',
      title: status === 'Approved' ? 'Leave Accepted (Marked Present)' : status === 'Rejected' ? 'Leave Declined' : `Leave ${status}`,
      message:
        status === 'Approved'
          ? `Your ${lr.type} leave (${lr.fromDate}) was Accepted. Attendance automatically marked Present.`
          : status === 'Rejected'
          ? `Your ${lr.type} leave (${lr.fromDate}) was Declined. Reason: ${rejectionNote}`
          : `Your ${lr.type} leave (${lr.fromDate}) was marked ${status}.`,
      createdAt: `${formatNowTime()} · Today`,
      read: false,
    });
    this.state.notifications = this.state.notifications.slice(0, 500);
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
      title: 'Attendance Reminder',
      target: `${cls.gradeLabel} (${cls.teacherName})`,
      actor: `Admin (${actorId})`,
      changeSummary: 'Reminder dispatched to Class Incharge',
      reason: `Daily attendance pending for ${cls.gradeLabel} (${key})`,
    });
    const teacherNotif: UserNotification = {
      id: `NTF-${Date.now()}-${cls.code}`,
      targetUserId: cls.teacherId,
      type: 'attendance',
      title: `Attendance Reminder · ${cls.gradeLabel}`,
      message: `Admin Reminder: Please mark and save daily attendance for ${cls.gradeLabel} (${key}).`,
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
        title: `Attendance Reminder · ${cls.gradeLabel}`,
        message: `Admin requested daily attendance submission for ${cls.gradeLabel} (${key}).`,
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
      changeSummary: 'Reminder sent to pending Class Incharges',
      reason: `Reminder alert sent for ${key}`,
    });
    this.save();
    return { time: now, notifications: createdNotifs, dateKey: key };
  }

  public notifyGuardian(studentId: string) {
    const w = this.state.watchlist.find((item) => item.id === studentId);
    if (!w) return null;
    w.notified = true;
    const notif: UserNotification = {
      id: `NTF-${Date.now()}-ABS`,
      targetUserId: studentId,
      type: 'attendance',
      title: 'Absence Notice · Guardian Notified',
      message: `Attendance Notice: You were marked Absent in class today (${getTodayDateKey()}). Parent / Guardian has been notified.`,
      createdAt: `${formatNowTime()} · Today`,
      read: false,
    };
    this.state.notifications.unshift(notif);
    this.state.notifications = this.state.notifications.slice(0, 500);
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

  public markSingleNotificationRead(userId: string, isAdmin: boolean, notifId: string) {
    const target = this.state.notifications.find((n) => {
      if (n.id !== notifId) return false;
      const matchesAdmin = isAdmin && (n.targetUserId === 'admin' || n.targetUserId === 'principal');
      return (
        n.targetUserId.toLowerCase() === userId.toLowerCase() ||
        n.targetUserId === 'ALL' ||
        matchesAdmin
      );
    });
    if (!target) return null;
    target.read = true;
    this.save();
    return target;
  }

  public changeOwnPassword(userId: string, newPassword: string) {
    const res = this.changeOwnProfile(userId, { newPassword });
    return Boolean(res);
  }

  public changeOwnProfile(
    userId: string,
    updates: {
      name?: string;
      nickname?: string;
      bio?: string;
      subjectDetails?: string;
      newPassword?: string;
    }
  ): StoredUserRecord | null {
    const user = this.state.users.find((u) => u.id.toLowerCase() === userId.toLowerCase());
    if (!user) return null;

    const changes: string[] = [];
    const cleanName = updates.name?.trim();
    if (cleanName && cleanName.length >= 2 && cleanName !== user.name) {
      user.name = cleanName;
      changes.push('Name updated');
      if (user.role === 'student') {
        this.syncClassRosterForGrade(user.className);
      } else if (user.role === 'teacher') {
        const alloc = this.state.teacherAllocations.find(
          (t) => t.teacherId.toLowerCase() === user.id.toLowerCase()
        );
        if (alloc) {
          alloc.name = cleanName;
          alloc.initials = initialsOf(cleanName);
        }
        const updateTeacherInList = (list: ClassSection[]) => {
          list.forEach((cls) => {
            if (cls.teacherId.toLowerCase() === user.id.toLowerCase()) {
              cls.teacherName = cleanName;
            }
          });
        };
        updateTeacherInList(this.state.classes);
        Object.values(this.state.attendanceByDate).forEach(updateTeacherInList);
      }
    }

    if (updates.nickname !== undefined) {
      const cleanNick = updates.nickname.trim();
      user.nickname = cleanNick || undefined;
      changes.push('Nickname updated');
      if (user.role === 'student') {
        this.syncClassRosterForGrade(user.className);
      }
    }

    if (updates.bio !== undefined) {
      user.bio = updates.bio.trim() || undefined;
      changes.push('Bio updated');
    }

    if (updates.subjectDetails !== undefined) {
      user.subjectDetails = updates.subjectDetails.trim() || undefined;
      if (user.role === 'teacher' && user.subjectDetails) {
        const alloc = this.state.teacherAllocations.find(
          (t) => t.teacherId.toLowerCase() === user.id.toLowerCase()
        );
        if (alloc) alloc.subject = user.subjectDetails;
      }
      changes.push('Subject details updated');
    }

    const cleanPwd = updates.newPassword?.trim();
    if (cleanPwd && cleanPwd.length >= 6) {
      user.passwordHash = hashPassword(cleanPwd);
      user.visiblePassword = user.role === 'admin' ? null : cleanPwd;
      changes.push('Password updated (old password disabled)');
    }

    if (changes.length > 0) {
      this.addAudit({
        category: 'roster',
        badgeLabel: 'Profile Updated',
        title: `Profile Updated (${user.id})`,
        target: `${user.name} (${user.id})`,
        actor: `${user.name} (${user.id})`,
        changeSummary: changes.join(' · '),
        reason: 'Updated by user inside Profile',
      });
      this.save();
    }
    return user;
  }

  public submitForgotPasswordRequest(
    userIdInput: string,
    source: PasswordResetSource,
    reason?: string
  ): { request: PasswordResetRequest } | { error: string } {
    const user = this.getUserById(userIdInput);
    if (!user) {
      return { error: `No account found with ID "${userIdInput.trim()}". Please check your User ID.` };
    }
    const sourceLabel = source === 'login_side' ? 'From Login Screen' : 'From Inside App (Profile)';
    const existingPending = this.state.passwordResetRequests.find(
      (r) => r.userId.toLowerCase() === user.id.toLowerCase() && r.status === 'Pending'
    );
    const nowTime = formatNowTime();
    if (existingPending) {
      existingPending.source = source;
      existingPending.reason = reason?.trim() || existingPending.reason;
      existingPending.requestedAt = `${nowTime} · Today`;
      this.save();
      return { request: existingPending };
    }

    const reqItem: PasswordResetRequest = {
      id: `PWR-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      className: user.className,
      source,
      reason: reason?.trim() || 'Forgot current password',
      status: 'Pending',
      requestedAt: `${nowTime} · Today`,
    };
    this.state.passwordResetRequests = [reqItem, ...this.state.passwordResetRequests].slice(0, 150);

    this.addAudit({
      category: 'roster',
      badgeLabel: source === 'login_side' ? 'Reset (Login Screen)' : 'Reset (Inside App)',
      secondaryBadge: sourceLabel,
      title: `Password Reset Request · ${user.id}`,
      target: `${user.name} (${user.id} · ${user.className})`,
      actor: `${user.name} (${sourceLabel})`,
      changeSummary: `Requested ${sourceLabel}`,
      reason: reqItem.reason || 'Forgot password',
    });

    const adminNotif: UserNotification = {
      id: `NTF-${Date.now()}-PWR`,
      targetUserId: 'admin',
      type: 'password_reset',
      title: `Password Reset Request · ${user.id}`,
      message: `${user.name} (${user.id}) forgot password (${sourceLabel}). Tap to approve reset.`,
      createdAt: `${nowTime} · Today`,
      read: false,
    };
    this.state.notifications = [adminNotif, ...this.state.notifications].slice(0, 500);
    this.save();
    return { request: reqItem };
  }

  public getLatestResetRequestForUser(userIdInput: string): PasswordResetRequest | null {
    const user = this.getUserById(userIdInput);
    const lookupId = (user?.id || userIdInput).trim().toLowerCase();
    return (
      this.state.passwordResetRequests.find((r) => r.userId.toLowerCase() === lookupId) || null
    );
  }

  public resolveForgotPasswordRequest(
    requestId: string,
    action: 'approve' | 'reject',
    actorId: string,
    customPassword?: string
  ): { request: PasswordResetRequest; issuedPassword?: string } | null {
    const reqItem = this.state.passwordResetRequests.find((r) => r.id === requestId);
    if (!reqItem) return null;

    const nowTime = formatNowTime();
    reqItem.resolvedAt = `${nowTime} · Today`;
    reqItem.resolvedBy = actorId;

    if (action === 'reject') {
      reqItem.status = 'Rejected';
      this.addAudit({
        category: 'roster',
        badgeLabel: 'Reset Rejected',
        title: `Password Reset Rejected (${reqItem.userId})`,
        target: `${reqItem.userName} (${reqItem.userId})`,
        actor: `Admin (${actorId})`,
        changeSummary: `Request ${reqItem.source === 'login_side' ? 'From Login Screen' : 'From Inside App'} rejected`,
        reason: 'Rejected by Admin',
      });
      this.state.notifications.unshift({
        id: `NTF-${Date.now()}-PWRR`,
        targetUserId: reqItem.userId,
        type: 'password_reset',
        title: 'Password Reset Declined',
        message: 'Your password reset request was declined. Contact Admin & Principal.',
        createdAt: `${nowTime} · Today`,
        read: false,
      });
      this.save();
      return { request: reqItem };
    }

    const user = this.getUserById(reqItem.userId);
    const newPassword =
      customPassword && customPassword.trim().length >= 4
        ? customPassword.trim()
        : DEFAULT_RELATIVE_PASSWORD;

    if (user) {
      user.passwordHash = hashPassword(newPassword);
      user.visiblePassword = user.role === 'admin' ? null : newPassword;
      user.isActive = true;
    }

    reqItem.status = 'Approved';
    reqItem.issuedPassword = newPassword;

    const sourceLabel =
      reqItem.source === 'login_side' ? 'From Login Screen' : 'From Inside App (Profile)';
    this.addAudit({
      category: 'roster',
      badgeLabel: 'Reset Approved',
      secondaryBadge: sourceLabel,
      title: `Password Reset Approved (${reqItem.userId})`,
      target: `${reqItem.userName} (${reqItem.userId})`,
      actor: `Admin (${actorId})`,
      changeSummary: `Request ${sourceLabel} approved · New password set`,
      reason: 'Approved by Admin',
    });

    this.state.notifications.unshift({
      id: `NTF-${Date.now()}-PWRA`,
      targetUserId: reqItem.userId,
      type: 'password_reset',
      title: 'Password Reset Approved',
      message: `Admin approved your password reset (${sourceLabel}). Use your new password to sign in.`,
      createdAt: `${nowTime} · Today`,
      read: false,
    });
    this.state.notifications = this.state.notifications.slice(0, 500);
    this.save();
    return { request: reqItem, issuedPassword: newPassword };
  }

  public getStats(): {
    teacherCount: number;
    studentCount: number;
    activeSessions: number;
    factoryResetDone: boolean;
  } {
    let teacherCount = 0;
    let studentCount = 0;
    for (const u of this.state.users) {
      if (u.role === 'teacher') teacherCount++;
      else if (u.role === 'student') studentCount++;
    }
    return {
      teacherCount,
      studentCount,
      activeSessions: Object.keys(this.state.sessions).length,
      factoryResetDone: Boolean(this.state.factoryResetDone),
    };
  }

  public getAdminUser(): StoredUserRecord | undefined {
    return this.state.users.find((u) => u.role === 'admin');
  }

  public updateAdminCredentials(params: {
    adminId?: string;
    principalName?: string;
    password?: string;
  }): StoredUserRecord | null {
    const admin = this.state.users.find((u) => u.role === 'admin');
    if (!admin) return null;
    const prevId = admin.id;
    if (params.adminId && params.adminId.trim()) {
      const nextId = params.adminId.trim();
      admin.id = nextId;
      admin.previousIds = nextId.toLowerCase() === 'admin' ? ['principal'] : [];
      if (prevId.toLowerCase() !== nextId.toLowerCase()) {
        for (const sess of Object.values(this.state.sessions)) {
          if (sess.userId.toLowerCase() === prevId.toLowerCase()) {
            sess.userId = nextId;
          }
        }
      }
    }
    if (params.principalName && params.principalName.trim()) {
      admin.name = params.principalName.trim();
    }
    if (params.password && params.password.trim().length >= 4) {
      admin.passwordHash = hashPassword(params.password.trim());
      admin.visiblePassword = null;
      this.state.adminSetupDone = true;
    }
    this.save();
    return admin;
  }

  public factoryReset(actorId: string): {
    clearedTeachers: number;
    clearedStudents: number;
    clearedAttendanceDays: number;
  } {
    let clearedTeachers = 0;
    let clearedStudents = 0;
    for (const u of this.state.users) {
      if (u.role === 'teacher') clearedTeachers++;
      else if (u.role === 'student') clearedStudents++;
    }
    const clearedAttendanceDays = Object.keys(this.state.attendanceByDate).length;

    const admins = this.state.users.filter((u) => u.role === 'admin');
    const adminUser = admins[0] || makeAdminRecord();
    const adminIdsLower = new Set(
      [adminUser.id, ...(adminUser.previousIds || []), 'admin', 'principal'].map((s) =>
        s.toLowerCase()
      )
    );

    const emptyClasses = createEmptyClasses();
    const todayKey = getTodayDateKey();

    this.state.users = [adminUser];
    this.state.classes = emptyClasses;
    this.state.attendanceByDate = { [todayKey]: cloneClassesForDate(emptyClasses, todayKey) };
    this.state.teacherAllocations = [];
    this.state.subjectClasses = [];
    this.state.leaveRequests = [];
    this.state.auditEvents = [];
    this.state.watchlist = [];
    this.state.notifications = [];
    this.state.passwordResetRequests = [];
    this.state.broadcastSentAt = null;
    this.state.bulkPasswordOverrides = undefined;
    this.state.factoryResetDone = true;
    this.state.allowCatalogLazySeed = false;

    const nextSessions: Record<string, PersistedSession> = {};
    for (const [tok, sess] of Object.entries(this.state.sessions)) {
      if (adminIdsLower.has(sess.userId.toLowerCase())) {
        nextSessions[tok] = sess;
      }
    }
    this.state.sessions = nextSessions;

    const nextBindings: Record<string, DeviceBinding> = {};
    for (const [devId, binding] of Object.entries(this.state.deviceBindings)) {
      if (adminIdsLower.has(binding.userId.toLowerCase())) {
        nextBindings[devId] = binding;
      }
    }
    this.state.deviceBindings = nextBindings;

    this.state.pushSubscriptions = (this.state.pushSubscriptions || []).filter((sub) =>
      adminIdsLower.has(sub.userId.toLowerCase())
    );

    void actorId;
    this.save();
    return {
      clearedTeachers,
      clearedStudents,
      clearedAttendanceDays,
    };
  }
}
