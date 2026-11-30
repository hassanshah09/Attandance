import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  AuditLogEvent,
  ClassSection,
  ProvisionedUser,
  StudentLeaveRequest,
  TeacherAllocation,
  UserNotification,
} from '../types/markit';

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const DATE_KEY_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

function sanitizeId(raw: string, fallback = 'item'): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  return cleaned && ID_PATTERN.test(cleaned) ? cleaned : fallback;
}

function clampStr(raw: string | undefined | null, maxLen: number, fallback = ''): string {
  const val = (raw ?? fallback).trim();
  if (!val) return fallback.slice(0, maxLen);
  return val.slice(0, maxLen);
}

export function isFirebaseAdminActive(): boolean {
  return Boolean(auth.currentUser && auth.currentUser.emailVerified);
}

export async function ensureAdminMemberDoc() {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const path = `admins/${user.uid}`;
  try {
    const ref = doc(db, 'admins', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email: clampStr(user.email, 160, 'admin@markit.local'),
        name: clampStr(user.displayName, 120, 'Campus Admin & Principal'),
        role: 'admin',
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncClassAttendanceToFirestore(dateKey: string, cls: ClassSection) {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !DATE_KEY_PATTERN.test(dateKey)) return;

  const safeClassId = sanitizeId(cls.id, 'cls');
  const dayPath = `attendance_days/${dateKey}`;
  const recordPath = `attendance_days/${dateKey}/records/${safeClassId}`;

  try {
    const presentCount = cls.students.filter((s) => s.status === 'P').length;
    const absentCount = cls.students.filter((s) => s.status === 'A').length;
    const leaveCount = cls.students.filter((s) => s.status === 'L').length;

    await setDoc(
      doc(db, 'attendance_days', dateKey),
      {
        dateKey,
        submittedCount: cls.status === 'marked' ? 1 : 0,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    const payload: Record<string, unknown> = {
      dateKey,
      classId: safeClassId,
      code: sanitizeId(cls.code, 'CLS').slice(0, 16),
      gradeLabel: clampStr(cls.gradeLabel, 64, 'Class'),
      teacherId: sanitizeId(cls.teacherId, 'teacher'),
      teacherName: clampStr(cls.teacherName, 120, 'Faculty'),
      status: cls.status,
      presentCount,
      absentCount,
      leaveCount,
      totalCount: cls.students.length,
      updatedAt: serverTimestamp(),
    };
    if (cls.submittedTime) payload.submittedTime = clampStr(cls.submittedTime, 40);
    if (cls.lastSyncedAt) payload.lastSyncedAt = clampStr(cls.lastSyncedAt, 40);

    await setDoc(doc(db, 'attendance_days', dateKey, 'records', safeClassId), payload);

    const batch = writeBatch(db);
    cls.students.slice(0, 100).forEach((stu) => {
      const safeSid = sanitizeId(stu.id, 'stu');
      const sDoc: Record<string, unknown> = {
        studentId: safeSid,
        name: clampStr(stu.name, 120, 'Student'),
        status: stu.status,
        updatedAt: serverTimestamp(),
      };
      if (stu.remark) sDoc.remark = clampStr(stu.remark, 240);
      if (stu.leaveReason) sDoc.leaveReason = clampStr(stu.leaveReason, 120);
      batch.set(
        doc(db, 'attendance_days', dateKey, 'records', safeClassId, 'students', safeSid),
        sDoc
      );
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${dayPath} -> ${recordPath}`);
  }
}

export async function syncNotificationToFirestore(notif: UserNotification) {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const safeId = sanitizeId(notif.id, `NTF_${Date.now()}`);
  const path = `notifications/${safeId}`;
  try {
    await setDoc(doc(db, 'notifications', safeId), {
      id: safeId,
      targetUserId: sanitizeId(notif.targetUserId, 'ALL'),
      title: clampStr(notif.title, 120, 'Alert'),
      message: clampStr(notif.message, 400, 'Notification'),
      type: notif.type,
      read: Boolean(notif.read),
      createdAt: clampStr(notif.createdAt, 64, 'Now'),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function markFirestoreNotificationRead(notifId: string) {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const safeId = sanitizeId(notifId);
  const path = `notifications/${safeId}`;
  try {
    await updateDoc(doc(db, 'notifications', safeId), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // non-fatal if notification was server-only
  }
}

export async function syncDirectoryUserToFirestore(u: ProvisionedUser) {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || u.role === 'admin') return;
  const safeId = sanitizeId(u.id);
  const path = `directory/${safeId}`;
  try {
    const publicPayload: Record<string, unknown> = {
      id: safeId,
      role: u.role,
      name: clampStr(u.name, 120, safeId),
      className: clampStr(u.className, 64, 'Nursery'),
      sectionCode: clampStr(u.sectionCode, 32, 'NUR-A'),
      hasPassword: Boolean(u.hasPassword),
      ownerUid: user.uid,
      updatedAt: serverTimestamp(),
    };
    if (u.subject) publicPayload.subject = clampStr(u.subject, 80);

    await setDoc(doc(db, 'directory', safeId), publicPayload);

    if (u.guardianName || u.guardianContact) {
      const privatePayload: Record<string, unknown> = {
        ownerUid: user.uid,
        updatedAt: serverTimestamp(),
      };
      if (u.guardianName) privatePayload.guardianName = clampStr(u.guardianName, 120);
      if (u.guardianContact) privatePayload.guardianContact = clampStr(u.guardianContact, 40);
      await setDoc(doc(db, 'directory', safeId, 'private', 'contact'), privatePayload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncAuditLogToFirestore(evt: AuditLogEvent) {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const safeId = sanitizeId(evt.id);
  const path = `audit_logs/${safeId}`;
  try {
    await setDoc(doc(db, 'audit_logs', safeId), {
      id: safeId,
      category: evt.category,
      badgeLabel: clampStr(evt.badgeLabel, 64, 'Log'),
      title: clampStr(evt.title, 120, 'Update'),
      target: clampStr(evt.target, 160, 'Campus'),
      actor: clampStr(evt.actor, 160, 'User'),
      changeSummary: clampStr(evt.changeSummary, 200, 'Synced'),
      reason: clampStr(evt.reason, 300, 'Live update'),
      acknowledged: Boolean(evt.acknowledged),
      timestamp: clampStr(evt.timestamp, 40, 'Now'),
      dateLabel: clampStr(evt.dateLabel, 64, 'Today'),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncLeaveRequestToFirestore(lr: StudentLeaveRequest) {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const safeId = sanitizeId(lr.id);
  const path = `leave_requests/${safeId}`;
  try {
    await setDoc(doc(db, 'leave_requests', safeId), {
      id: safeId,
      studentId: sanitizeId(lr.studentId),
      studentName: clampStr(lr.studentName, 120, 'Student'),
      gradeSection: clampStr(lr.gradeSection, 80, 'Class'),
      type: lr.type,
      fromDate: clampStr(lr.fromDate, 32, 'Today'),
      toDate: clampStr(lr.toDate, 32, 'Today'),
      days: Math.max(1, Math.min(365, Number(lr.days) || 1)),
      reason: clampStr(lr.reason, 500, 'Leave request'),
      status: lr.status,
      ownerUid: user.uid,
      submittedAt: clampStr(lr.submittedAt, 64, 'Today'),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncTeacherAllocationToFirestore(alloc: TeacherAllocation) {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const safeId = sanitizeId(alloc.teacherId);
  const path = `teacher_allocations/${safeId}`;
  try {
    await setDoc(doc(db, 'teacher_allocations', safeId), {
      teacherId: safeId,
      name: clampStr(alloc.name, 120, safeId),
      initials: clampStr(alloc.initials, 8, 'TR'),
      subject: clampStr(alloc.subject, 80, 'General'),
      wing: clampStr(alloc.wing, 80, 'Campus'),
      assignedSectionCodes: alloc.assignedSectionCodes.slice(0, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncInitialClassesToFirestore(classes: ClassSection[], dateKey: string) {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const path = 'classes';
  try {
    const batch = writeBatch(db);
    classes.forEach((cls) => {
      const safeId = sanitizeId(cls.id);
      batch.set(doc(db, 'classes', safeId), {
        id: safeId,
        code: sanitizeId(cls.code).slice(0, 16),
        gradeLabel: clampStr(cls.gradeLabel, 64, 'Class'),
        sectionLabel: clampStr(cls.sectionLabel, 120, cls.gradeLabel),
        subject: clampStr(cls.subject, 80, 'Core'),
        room: clampStr(cls.room, 40, 'Room 101'),
        period: clampStr(cls.period, 40, 'Period 1'),
        timeRange: clampStr(cls.timeRange, 40, '08:00 - 08:45'),
        teacherId: sanitizeId(cls.teacherId, 'teacher014'),
        teacherName: clampStr(cls.teacherName, 120, 'Faculty'),
        totalStudents: Number(cls.totalStudents) || 0,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();

    for (const cls of classes) {
      await syncClassAttendanceToFirestore(dateKey, cls);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeFirestoreDailyAttendance(
  dateKey: string,
  onDayChange: (records: Array<{ classId: string; status: string; presentCount: number; absentCount: number; leaveCount: number }>) => void
): () => void {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !DATE_KEY_PATTERN.test(dateKey)) {
    return () => {};
  }
  const path = `attendance_days/${dateKey}/records`;
  return onSnapshot(
    collection(db, 'attendance_days', dateKey, 'records'),
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        return {
          classId: String(data.classId || d.id),
          status: String(data.status || 'pending'),
          presentCount: Number(data.presentCount || 0),
          absentCount: Number(data.absentCount || 0),
          leaveCount: Number(data.leaveCount || 0),
        };
      });
      onDayChange(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}
