import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express, { NextFunction, Request, Response } from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import {
  ASSETS,
  AttendanceStatus,
  getTodayDateKey,
  UserProfile,
  UserRole,
} from './src/types/markit';
import { MarkItStore, StoredUserRecord } from './server/store';

interface ActiveSession {
  token: string;
  userId: string;
  role: UserRole;
  dateKey?: string;
  createdAt: number;
}

interface AuthedRequest extends Request {
  session?: ActiveSession;
  userRecord?: StoredUserRecord;
}

interface PushAlertPayload {
  title: string;
  body: string;
  targetRole?: UserRole;
  targetUserIds?: string[];
}

const PORT = Number(process.env.PORT || 3000);
const store = new MarkItStore();
const sessions = new Map<string, ActiveSession>();
const wsClients = new Map<WebSocket, ActiveSession>();

function toUserProfile(u: StoredUserRecord): UserProfile {
  const parts = u.name.split(' ');
  const initials = parts
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase();

  return {
    id: u.id,
    role: u.role,
    name: u.name,
    title:
      u.role === 'admin'
        ? 'Admin & Principal'
        : u.role === 'teacher'
        ? `${u.subject || 'Faculty'} Instructor`
        : `${u.className} · ${u.id}`,
    subtitle:
      u.role === 'admin'
        ? 'Campus Operations & Command'
        : u.role === 'teacher'
        ? `${u.subject || 'Faculty'} · Assigned Roster`
        : u.className,
    className: u.className,
    sectionCode: u.sectionCode,
    avatarUrl:
      u.role === 'admin'
        ? ASSETS.principalAvatar
        : u.role === 'teacher'
        ? ASSETS.teacherAvatar
        : ASSETS.studentAvatar,
    initials: initials || 'MK',
    campusCode: 'MK-01',
    campusName: 'MarkIt Campus Portal',
  };
}

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const session = sessions.get(token);
  if (!session) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  const userRecord = store.getUserById(session.userId);
  if (!userRecord) {
    res.status(401).json({ error: 'Account no longer exists' });
    return;
  }
  req.session = session;
  req.userRecord = userRecord;
  next();
}

function requireRole(...allowed: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.userRecord || !allowed.includes(req.userRecord.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this action' });
      return;
    }
    next();
  };
}

function doesPushMatchUser(pushAlert: PushAlertPayload | undefined, user: StoredUserRecord): boolean {
  if (!pushAlert) return false;
  if (pushAlert.targetRole && pushAlert.targetRole === user.role) return true;
  if (pushAlert.targetUserIds && pushAlert.targetUserIds.length > 0) {
    const lowerId = user.id.toLowerCase();
    return pushAlert.targetUserIds.some((id) => id.toLowerCase() === lowerId);
  }
  return false;
}

function broadcastWorkspaceSync(
  eventSummary?: { kind: string; message: string },
  pushAlert?: PushAlertPayload
) {
  for (const [ws, session] of wsClients.entries()) {
    if (ws.readyState !== WebSocket.OPEN) continue;
    const userRecord = store.getUserById(session.userId);
    if (!userRecord) continue;
    const matchedPush = doesPushMatchUser(pushAlert, userRecord)
      ? { title: pushAlert!.title, body: pushAlert!.body }
      : null;
    try {
      ws.send(
        JSON.stringify({
          type: 'workspace:sync',
          event: eventSummary || null,
          pushAlert: matchedPush,
          user: toUserProfile(userRecord),
          workspace: store.getWorkspaceForUser(userRecord, session.dateKey),
        })
      );
    } catch {
      // ignore closed socket errors
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, time: new Date().toISOString() });
  });

  app.get('/api/auth/status', (_req, res) => {
    res.json({
      adminSetupRequired: store.isAdminSetupRequired(),
    });
  });

  // One-time First-Run Admin Setup
  app.post('/api/auth/setup-admin', (req, res) => {
    if (!store.isAdminSetupRequired()) {
      res.status(403).json({ error: 'Admin account is already configured.' });
      return;
    }
    const { adminId, name, password } = req.body as {
      adminId?: string;
      name?: string;
      password?: string;
    };
    if (!password || typeof password !== 'string' || password.trim().length < 6) {
      res.status(400).json({ error: 'Admin password must be at least 6 characters.' });
      return;
    }
    const admin = store.setupInitialAdmin(password.trim(), adminId || 'admin', name);
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, {
      token,
      userId: admin.id,
      role: admin.role,
      dateKey: getTodayDateKey(),
      createdAt: Date.now(),
    });
    res.json({
      token,
      user: toUserProfile(admin),
      workspace: store.getWorkspaceForUser(admin),
    });
  });

  // Unified Login Endpoint (Student, Faculty, and Admin/Principal)
  app.post('/api/auth/login', (req, res) => {
    const { userId, password, dateKey } = req.body as {
      userId?: string;
      password?: string;
      dateKey?: string;
    };
    if (!userId || !password || typeof userId !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'User ID and password are required.' });
      return;
    }
    const user = store.authenticateUser(userId, password);
    if (!user) {
      res.status(401).json({
        error: 'Invalid User ID or password. Please verify credentials issued by Admin.',
      });
      return;
    }
    const token = crypto.randomBytes(32).toString('hex');
    const resolvedDate =
      dateKey && /^\d{4}-\d{2}-\d{2}$/.test(dateKey) ? dateKey : getTodayDateKey();
    sessions.set(token, {
      token,
      userId: user.id,
      role: user.role,
      dateKey: resolvedDate,
      createdAt: Date.now(),
    });
    res.json({
      token,
      user: toUserProfile(user),
      workspace: store.getWorkspaceForUser(user, resolvedDate),
    });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
    if (req.session) {
      sessions.delete(req.session.token);
    }
    res.json({ ok: true });
  });

  app.get('/api/workspace', requireAuth, (req: AuthedRequest, res) => {
    const user = req.userRecord!;
    const qDate = typeof req.query.dateKey === 'string' ? req.query.dateKey : undefined;
    const resolvedDate =
      qDate && /^\d{4}-\d{2}-\d{2}$/.test(qDate)
        ? qDate
        : req.session?.dateKey || getTodayDateKey();
    if (req.session) {
      req.session.dateKey = resolvedDate;
    }
    res.json({
      user: toUserProfile(user),
      workspace: store.getWorkspaceForUser(user, resolvedDate),
    });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    const { newPassword } = req.body as { newPassword?: string };
    if (!newPassword || typeof newPassword !== 'string' || newPassword.trim().length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    store.changeOwnPassword(req.userRecord!.id, newPassword.trim());
    res.json({ ok: true });
  });

  // Admin Routes (Unified Admin + Principal)
  app.post(
    '/api/admin/users',
    requireAuth,
    requireRole('admin'),
    (req: AuthedRequest, res) => {
      const { id, role, name, className, password, subject, guardianName, guardianContact } =
        req.body as {
          id?: string;
          role?: 'student' | 'teacher';
          name?: string;
          className?: string;
          password?: string;
          subject?: string;
          guardianName?: string;
          guardianContact?: string;
        };

      if (!id || !role || !name || (role !== 'student' && role !== 'teacher')) {
        res.status(400).json({ error: 'Valid ID, role (student/teacher), and name are required.' });
        return;
      }
      if (password && password.trim().length > 0 && password.trim().length < 4) {
        res.status(400).json({ error: 'Password must be at least 4 characters.' });
        return;
      }

      const result = store.provisionOrUpdateUser({
        id,
        role,
        name,
        className: className || 'Nursery',
        password,
        subject,
        guardianName,
        guardianContact,
        actorId: req.userRecord!.id,
      });

      broadcastWorkspaceSync({
        kind: 'directory:updated',
        message: `Credential provisioned for ${result.user.id}`,
      });
      res.json(result);
    }
  );

  app.post(
    '/api/admin/users/:id/reset-password',
    requireAuth,
    requireRole('admin'),
    (req: AuthedRequest, res) => {
      const targetId = String(req.params.id || '');
      const { password } = req.body as { password?: string };
      const result = store.resetUserPassword(targetId, password, req.userRecord!.id);
      if (!result) {
        res.status(404).json({ error: 'User ID not found.' });
        return;
      }
      broadcastWorkspaceSync({
        kind: 'directory:updated',
        message: `Password issued for ${result.user.id}`,
      });
      res.json(result);
    }
  );

  app.post(
    '/api/admin/bulk-activate',
    requireAuth,
    requireRole('admin'),
    (req: AuthedRequest, res) => {
      const { className, reissueAll } = req.body as { className?: string; reissueAll?: boolean };
      if (!className) {
        res.status(400).json({ error: 'className is required.' });
        return;
      }
      const issued = store.bulkActivateClassPasswords(
        className,
        req.userRecord!.id,
        Boolean(reissueAll)
      );
      broadcastWorkspaceSync({
        kind: 'directory:updated',
        message: `${issued.length} credentials issued in ${className}`,
      });
      res.json({ issued });
    }
  );

  app.post(
    '/api/admin/promote-class',
    requireAuth,
    requireRole('admin'),
    (req: AuthedRequest, res) => {
      const { fromClassName } = req.body as { fromClassName?: string };
      if (!fromClassName) {
        res.status(400).json({ error: 'Source class name is required.' });
        return;
      }
      const result = store.promoteClass(fromClassName, req.userRecord!.id);
      if ('error' in result) {
        res.status(400).json({ error: result.error });
        return;
      }

      if (result.idRedirects) {
        const redirectMap = new Map(
          result.idRedirects.map((r) => [r.oldId.toLowerCase(), r.newId])
        );
        for (const sess of sessions.values()) {
          const nextId = redirectMap.get(sess.userId.toLowerCase());
          if (nextId) sess.userId = nextId;
        }
        for (const sess of wsClients.values()) {
          const nextId = redirectMap.get(sess.userId.toLowerCase());
          if (nextId) sess.userId = nextId;
        }
      }

      const promotedIds = (result.idRedirects || []).map((r) => r.newId);
      broadcastWorkspaceSync(
        {
          kind: 'class:promoted',
          message: `${result.fromClassName} promoted to ${result.toClassName} (${result.promotedCount} students updated)`,
        },
        {
          title: `Promoted to ${result.toClassName}`,
          body: `Class ${result.fromClassName} promoted to ${result.toClassName}. Check your updated Student ID.`,
          targetUserIds: promotedIds,
        }
      );
      res.json(result);
    }
  );

  app.post(
    '/api/admin/roster',
    requireAuth,
    requireRole('admin'),
    (req: AuthedRequest, res) => {
      const { teacherId, sectionCodes } = req.body as {
        teacherId?: string;
        sectionCodes?: string[];
      };
      if (!teacherId || !Array.isArray(sectionCodes)) {
        res.status(400).json({ error: 'teacherId and sectionCodes array required.' });
        return;
      }
      const updated = store.publishTeacherRoster(teacherId, sectionCodes, req.userRecord!.id);
      if (!updated) {
        res.status(404).json({ error: 'Teacher allocation record not found.' });
        return;
      }
      broadcastWorkspaceSync(
        {
          kind: 'roster:updated',
          message: `Roster updated for ${updated.name}`,
        },
        {
          title: 'Class Roster Updated',
          body: `Admin updated your assigned classes: ${sectionCodes.join(', ') || 'None'}`,
          targetUserIds: [updated.teacherId],
        }
      );
      res.json({ allocation: updated });
    }
  );

  app.patch(
    '/api/admin/leaves/:id',
    requireAuth,
    requireRole('admin'),
    (req: AuthedRequest, res) => {
      const leaveId = String(req.params.id || '');
      const { status } = req.body as { status?: 'Pending' | 'Approved' | 'Acknowledged' };
      if (!status || !['Pending', 'Approved', 'Acknowledged'].includes(status)) {
        res.status(400).json({ error: 'Invalid status' });
        return;
      }
      const updated = store.updateLeaveStatus(leaveId, status, req.userRecord!.id);
      if (!updated) {
        res.status(404).json({ error: 'Leave request not found' });
        return;
      }
      broadcastWorkspaceSync(
        {
          kind: 'leave:updated',
          message: `${updated.studentName} leave marked ${status}`,
        },
        {
          title: `Leave Request ${status}`,
          body: `Your ${updated.type} leave (${updated.fromDate}) was marked ${status}.`,
          targetUserIds: [updated.studentId],
        }
      );
      res.json({ leaveRequest: updated });
    }
  );

  app.post(
    '/api/admin/audit/:id/acknowledge',
    requireAuth,
    requireRole('admin'),
    (req: AuthedRequest, res) => {
      const evt = store.acknowledgeAudit(String(req.params.id || ''));
      if (!evt) {
        res.status(404).json({ error: 'Audit event not found' });
        return;
      }
      broadcastWorkspaceSync();
      res.json({ auditEvent: evt });
    }
  );

  // Admin -> Teacher Reminder Push Notification (Real-Time!)
  app.post(
    '/api/admin/nudge/:classId',
    requireAuth,
    requireRole('admin'),
    (req: AuthedRequest, res) => {
      const { dateKey } = (req.body || {}) as { dateKey?: string };
      const result = store.nudgeTeacher(
        String(req.params.classId || ''),
        req.userRecord!.id,
        dateKey
      );
      if (!result) {
        res.status(404).json({ error: 'Class not found' });
        return;
      }
      broadcastWorkspaceSync(
        {
          kind: 'reminder:sent',
          message: `Reminder alert pushed to ${result.cls.teacherName} (${result.cls.gradeLabel})`,
        },
        {
          title: result.notification.title,
          body: result.notification.message,
          targetUserIds: [result.cls.teacherId],
        }
      );
      res.json({ ok: true, notification: result.notification });
    }
  );

  // Admin Broadcast Reminder to Pending Class Teachers (Real-Time!)
  app.post(
    '/api/admin/broadcast',
    requireAuth,
    requireRole('admin'),
    (req: AuthedRequest, res) => {
      const { dateKey } = (req.body || {}) as { dateKey?: string };
      const result = store.broadcastReminder(req.userRecord!.id, dateKey);
      const targetTeachers = Array.from(
        new Set(result.notifications.map((n) => n.targetUserId))
      );
      broadcastWorkspaceSync(
        {
          kind: 'broadcast:sent',
          message: `Admin reminder pushed to ${targetTeachers.length} pending teacher(s) at ${result.time}`,
        },
        targetTeachers.length > 0
          ? {
              title: 'Urgent Attendance Reminder',
              body: `Admin requested immediate roll call submission for pending classes (${result.dateKey}).`,
              targetUserIds: targetTeachers,
            }
          : undefined
      );
      res.json({ broadcastSentAt: result.time, notifiedCount: result.notifications.length });
    }
  );

  app.post(
    '/api/admin/watchlist/:studentId/notify',
    requireAuth,
    requireRole('admin'),
    (req: AuthedRequest, res) => {
      const w = store.notifyGuardian(String(req.params.studentId || ''));
      if (!w) {
        res.status(404).json({ error: 'Watchlist student not found' });
        return;
      }
      broadcastWorkspaceSync();
      res.json({ watchlistStudent: w });
    }
  );

  // Teacher & Admin Per-Day Live Attendance Sync Routes
  app.post(
    '/api/teacher/attendance/live',
    requireAuth,
    requireRole('teacher', 'admin'),
    (req: AuthedRequest, res) => {
      const { classId, studentId, status, remark, leaveReason, dateKey } = req.body as {
        classId?: string;
        studentId?: string;
        status?: AttendanceStatus;
        remark?: string;
        leaveReason?: string;
        dateKey?: string;
      };
      if (!classId || !studentId || !status || !['P', 'A', 'L'].includes(status)) {
        res.status(400).json({ error: 'classId, studentId, and valid P/A/L status are required.' });
        return;
      }
      const result = store.updateLiveAttendance({
        classId,
        studentId,
        status,
        remark,
        leaveReason,
        dateKey,
        actorId: req.userRecord!.id,
        actorName: req.userRecord!.name,
      });
      if (!result) {
        res.status(404).json({ error: 'Class or student not found.' });
        return;
      }
      broadcastWorkspaceSync({
        kind: 'attendance:live',
        message: `${result.cls.gradeLabel} (${result.dateKey}): ${req.userRecord!.name} updated attendance`,
      });
      res.json({ classSection: result.cls, dateKey: result.dateKey });
    }
  );

  app.post(
    '/api/teacher/attendance/batch',
    requireAuth,
    requireRole('teacher', 'admin'),
    (req: AuthedRequest, res) => {
      const { classId, status, dateKey } = req.body as {
        classId?: string;
        status?: AttendanceStatus;
        dateKey?: string;
      };
      if (!classId || !status || !['P', 'A', 'L'].includes(status)) {
        res.status(400).json({ error: 'classId and valid P/A/L status are required.' });
        return;
      }
      const result = store.batchMarkAttendance({
        classId,
        status,
        dateKey,
        actorId: req.userRecord!.id,
        actorName: req.userRecord!.name,
      });
      if (!result) {
        res.status(404).json({ error: 'Class not found.' });
        return;
      }
      broadcastWorkspaceSync({
        kind: 'attendance:batch',
        message: `${result.cls.gradeLabel} (${result.dateKey}) batch marked ${status}`,
      });
      res.json({ classSection: result.cls, dateKey: result.dateKey });
    }
  );

  // Teacher Submits Attendance -> Instant Admin Alert + Push Notification!
  app.post(
    '/api/teacher/attendance/submit',
    requireAuth,
    requireRole('teacher', 'admin'),
    (req: AuthedRequest, res) => {
      const { classId, dateKey } = req.body as { classId?: string; dateKey?: string };
      if (!classId) {
        res.status(400).json({ error: 'classId is required.' });
        return;
      }
      const result = store.submitClassAttendance({
        classId,
        dateKey,
        actorId: req.userRecord!.id,
        actorName: req.userRecord!.name,
      });
      if (!result) {
        res.status(404).json({ error: 'Class not found.' });
        return;
      }
      broadcastWorkspaceSync(
        {
          kind: 'attendance:submitted',
          message: `${result.cls.gradeLabel} (${result.dateKey}) attendance submitted & synced live`,
        },
        {
          title: result.adminNotification.title,
          body: result.adminNotification.message,
          targetRole: 'admin',
        }
      );
      res.json({
        classSection: result.cls,
        dateKey: result.dateKey,
        notification: result.adminNotification,
      });
    }
  );

  // Student Leave Route -> Notifies Admin
  app.post(
    '/api/student/leaves',
    requireAuth,
    requireRole('student', 'admin'),
    (req: AuthedRequest, res) => {
      const { type, fromDate, toDate, days, reason, attachmentName } = req.body as {
        type?: 'Sick' | 'Family' | 'Other';
        fromDate?: string;
        toDate?: string;
        days?: number;
        reason?: string;
        attachmentName?: string;
      };
      if (!type || !fromDate || !toDate || !days || !reason) {
        res.status(400).json({ error: 'All leave fields are required.' });
        return;
      }
      const lr = store.submitStudentLeave(req.userRecord!, {
        type,
        fromDate,
        toDate,
        days,
        reason,
        attachmentName,
      });
      broadcastWorkspaceSync(
        {
          kind: 'leave:submitted',
          message: `New leave request from ${req.userRecord!.name} (${req.userRecord!.id})`,
        },
        {
          title: `Leave Request · ${req.userRecord!.name}`,
          body: `${req.userRecord!.name} (${req.userRecord!.id}) applied for ${type} leave (${days}d).`,
          targetRole: 'admin',
        }
      );
      res.json({ leaveRequest: lr });
    }
  );

  app.post('/api/notifications/read', requireAuth, (req: AuthedRequest, res) => {
    store.markNotificationsRead(req.userRecord!.id, req.userRecord!.role === 'admin');
    broadcastWorkspaceSync();
    res.json({ ok: true });
  });

  app.get('/api/android-files', (_req, res) => {
    const rootDir = path.resolve(process.cwd(), 'mobile-android-kotlin');
    if (!fs.existsSync(rootDir)) {
      res.json({ files: [] });
      return;
    }
    const files: Array<{ path: string; size: number }> = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else {
          files.push({
            path: path.relative(rootDir, full).replace(/\\/g, '/'),
            size: fs.statSync(full).size,
          });
        }
      }
    };
    walk(rootDir);
    files.sort((a, b) => a.path.localeCompare(b.path));
    res.json({ files });
  });

  app.get('/api/android-project.zip', async (_req, res) => {
    const rootDir = path.resolve(process.cwd(), 'mobile-android-kotlin');
    if (!fs.existsSync(rootDir)) {
      res.status(404).json({ error: 'Kotlin project directory not found.' });
      return;
    }
    const { execFile } = await import('child_process');
    const outZip = '/tmp/markit-android-kotlin.zip';
    const pyScript = `
import os, zipfile
root = ${JSON.stringify(rootDir)}
out = ${JSON.stringify(outZip)}
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as zf:
    for folder, _, filenames in os.walk(root):
        for fn in filenames:
            fp = os.path.join(folder, fn)
            arc = os.path.join('MarkItCampus-Kotlin', os.path.relpath(fp, root))
            zf.write(fp, arc)
`;
    execFile('python3', ['-c', pyScript], (err) => {
      if (err || !fs.existsSync(outZip)) {
        res.status(500).json({ error: 'Could not bundle Kotlin Android project zip.' });
        return;
      }
      res.download(outZip, 'MarkItCampus-Kotlin.zip');
    });
  });

  // Frontend Hosting
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/ws')) {
        next();
        return;
      }
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const reqUrl = new URL(req.url || '/ws', `http://${req.headers.host || 'localhost'}`);
    const token = reqUrl.searchParams.get('token') || '';
    const dateKeyParam = reqUrl.searchParams.get('dateKey') || undefined;
    const session = sessions.get(token);
    if (!session) {
      ws.close(4001, 'Unauthorized');
      return;
    }
    if (dateKeyParam && /^\d{4}-\d{2}-\d{2}$/.test(dateKeyParam)) {
      session.dateKey = dateKeyParam;
    }
    wsClients.set(ws, session);

    const userRecord = store.getUserById(session.userId);
    if (userRecord) {
      ws.send(
        JSON.stringify({
          type: 'workspace:sync',
          event: null,
          pushAlert: null,
          user: toUserProfile(userRecord),
          workspace: store.getWorkspaceForUser(userRecord, session.dateKey),
        })
      );
    }

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as { type?: string; dateKey?: string };
        if (
          msg.type === 'set-date' &&
          msg.dateKey &&
          /^\d{4}-\d{2}-\d{2}$/.test(msg.dateKey)
        ) {
          session.dateKey = msg.dateKey;
          const u = store.getUserById(session.userId);
          if (u && ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({
                type: 'workspace:sync',
                event: null,
                pushAlert: null,
                user: toUserProfile(u),
                workspace: store.getWorkspaceForUser(u, session.dateKey),
              })
            );
          }
        }
      } catch {
        // ignore invalid client frames
      }
    });

    ws.on('close', () => {
      wsClients.delete(ws);
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`MarkIt full-stack server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MarkIt server:', err);
  process.exit(1);
});
