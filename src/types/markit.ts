export type UserRole = 'student' | 'teacher' | 'admin';

export type ThemeMode = 'light' | 'dark';

export type AttendanceStatus = 'P' | 'A' | 'L';

export interface GradeCatalogEntry {
  index: number; // 0..12
  name: string; // 'Nursery', 'Class 1'..'Class 12'
  code: string; // 'NUR', 'C1'..'C12'
  rangeStart: number; // 1, 101, 201...
  rangeEnd: number; // 100, 200, 300...
  nextGrade: string | null;
}

export const GRADE_CATALOG: GradeCatalogEntry[] = [
  { index: 0, name: 'Nursery', code: 'NUR', rangeStart: 1, rangeEnd: 100, nextGrade: 'Class 1' },
  { index: 1, name: 'Class 1', code: 'C1', rangeStart: 101, rangeEnd: 200, nextGrade: 'Class 2' },
  { index: 2, name: 'Class 2', code: 'C2', rangeStart: 201, rangeEnd: 300, nextGrade: 'Class 3' },
  { index: 3, name: 'Class 3', code: 'C3', rangeStart: 301, rangeEnd: 400, nextGrade: 'Class 4' },
  { index: 4, name: 'Class 4', code: 'C4', rangeStart: 401, rangeEnd: 500, nextGrade: 'Class 5' },
  { index: 5, name: 'Class 5', code: 'C5', rangeStart: 501, rangeEnd: 600, nextGrade: 'Class 6' },
  { index: 6, name: 'Class 6', code: 'C6', rangeStart: 601, rangeEnd: 700, nextGrade: 'Class 7' },
  { index: 7, name: 'Class 7', code: 'C7', rangeStart: 701, rangeEnd: 800, nextGrade: 'Class 8' },
  { index: 8, name: 'Class 8', code: 'C8', rangeStart: 801, rangeEnd: 900, nextGrade: 'Class 9' },
  { index: 9, name: 'Class 9', code: 'C9', rangeStart: 901, rangeEnd: 1000, nextGrade: 'Class 10' },
  { index: 10, name: 'Class 10', code: 'C10', rangeStart: 1001, rangeEnd: 1100, nextGrade: 'Class 11' },
  { index: 11, name: 'Class 11', code: 'C11', rangeStart: 1101, rangeEnd: 1200, nextGrade: 'Class 12' },
  { index: 12, name: 'Class 12', code: 'C12', rangeStart: 1201, rangeEnd: 1300, nextGrade: null },
];

export interface UserProfile {
  id: string;
  role: UserRole;
  name: string;
  title: string;
  subtitle: string;
  avatarUrl?: string;
  initials: string;
  className?: string;
  sectionCode?: string;
  campusCode: string;
  campusName: string;
}

export interface ProvisionedUser {
  id: string;
  role: UserRole;
  name: string;
  className: string;
  sectionCode: string;
  subject?: string;
  guardianName?: string;
  guardianContact?: string;
  hasPassword: boolean;
  previousIds?: string[];
  promotedAt?: string;
}

export interface UserNotification {
  id: string;
  targetUserId: string;
  title: string;
  message: string;
  type: 'promotion' | 'attendance' | 'leave' | 'system';
  createdAt: string;
  read: boolean;
}

export interface StudentRosterItem {
  id: string;
  roll: string;
  rollCode: string;
  name: string;
  guardianName: string;
  initials: string;
  avatarUrl?: string;
  status: AttendanceStatus;
  remark?: string;
  leaveReason?: string;
}

export interface ClassSection {
  id: string;
  code: string;
  dateKey?: string;
  gradeGroup: 'g8' | 'g9' | 'g10';
  gradeLabel: string;
  sectionLabel: string;
  subject: string;
  room: string;
  period: string;
  timeRange: string;
  submittedTime?: string;
  submittedAtMs?: number;
  lastSyncedAt?: string;
  teacherId: string;
  teacherName: string;
  teacherCode: string;
  totalStudents: number;
  status: 'marked' | 'pending' | 'upcoming';
  overdueMinutes?: number;
  newlyAssigned?: boolean;
  lateCount: number;
  students: StudentRosterItem[];
}

export interface DailyTrendPoint {
  dateKey: string;
  day: string;
  rate: number;
  markedClasses: number;
  totalClasses: number;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface StudentRecentDay {
  id: string;
  dateKey: string;
  dayNumber: string;
  subject: string;
  dateLabel: string;
  teacher: string;
  period: string;
  status: 'Present' | 'Absent' | 'Late';
  note?: string;
}

export interface StudentSubjectStat {
  subject: string;
  teacher: string;
  attended: number;
  total: number;
  percentage: number;
  room: string;
  schedule: string;
}

export interface StudentLeaveRequest {
  id: string;
  studentId: string;
  studentName: string;
  gradeSection: string;
  type: 'Sick' | 'Family' | 'Other';
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  attachmentName?: string;
  submittedAt: string;
  status: 'Pending' | 'Approved' | 'Acknowledged';
}

export interface TeacherAllocation {
  teacherId: string;
  name: string;
  initials: string;
  subject: string;
  wing: string;
  assignedSectionCodes: string[];
  pendingSlot?: {
    code: string;
    label: string;
    room: string;
  };
}

export type AuditCategory = 'leave' | 'edit' | 'roster' | 'promotion';

export interface AuditLogEvent {
  id: string;
  category: AuditCategory;
  badgeLabel: string;
  secondaryBadge?: string;
  timestamp: string;
  dateLabel: string;
  title: string;
  target: string;
  actor: string;
  changeSummary: string;
  fromValue?: string;
  toValue?: string;
  reason: string;
  acknowledged: boolean;
}

export interface WatchlistStudent {
  id: string;
  name: string;
  gradeSection: string;
  consecutiveDays: number;
  lastPresent: string;
  guardianContact: string;
  notified: boolean;
}

export const LEAVE_ISSUE_REASONS = [
  { label: 'Major Issue', icon: 'report_problem' },
  { label: 'Sick Leave', icon: 'medical_services' },
  { label: 'Urgent Leave', icon: 'schedule' },
  { label: 'Family Emergency', icon: 'family_restroom' },
  { label: 'Medical Appointment', icon: 'stethoscope' },
  { label: 'Bereavement', icon: 'volunteer_activism' },
  { label: 'Official School Duty', icon: 'school' },
  { label: 'Transport / Weather Issue', icon: 'commute' },
  { label: 'Religious Observance', icon: 'mosque' },
  { label: 'Other', icon: 'edit_note' },
] as const;

export const ASSETS = {
  logo: '/src/assets/images/markit_crest_logo_1796020773143.jpg',
  studentAvatar: '/src/assets/images/avatar_student_fatima_1796020772940.jpg',
  teacherAvatar: '/src/assets/images/avatar_teacher_imran_1796020774229.jpg',
  principalAvatar: '/src/assets/images/avatar_principal_tariq_1796020775535.jpg',
};
