import {
  buildCorsHeaders,
  doesPushMatchUser,
  handleMarkItApi,
  isAllowedOrigin,
  type PushAlertPayload,
  toUserProfile,
} from './server/apiHandler.ts';
import { MarkItStore, type PersistedSession, type StorePersistence } from './server/store.ts';

interface CfWebSocket extends WebSocket {
  accept(): void;
  serializeAttachment(attachment: unknown): void;
  deserializeAttachment(): unknown;
}

declare const WebSocketPair: {
  new (): { 0: WebSocket; 1: CfWebSocket };
};

interface CfSqlStorage {
  exec<T = Record<string, unknown>>(
    query: string,
    ...bindings: unknown[]
  ): { toArray(): T[] };
}

interface CfDurableObjectStorage {
  sql: CfSqlStorage;
  transactionSync<T>(fn: () => T): T;
}

interface CfDurableObjectState {
  storage: CfDurableObjectStorage;
  blockConcurrencyWhile<T>(fn: () => Promise<T>): Promise<T>;
  waitUntil?(promise: Promise<unknown>): void;
  acceptWebSocket(ws: WebSocket): void;
  getWebSockets(): CfWebSocket[];
}

interface CfDurableObjectStub {
  fetch(request: Request): Promise<Response>;
}

interface CfDurableObjectNamespace {
  idFromName(name: string): unknown;
  get(id: unknown): CfDurableObjectStub;
}

interface CfFetcher {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  MARKIT_DO: CfDurableObjectNamespace;
  ASSETS: CfFetcher;
  ADMIN_PASSCODE?: string;
  ALLOWED_ORIGINS?: string;
  APP_URL?: string;
}

interface WsAttachment {
  token: string;
  dateKey?: string;
}

const CHUNK_SIZE = 500_000;

export class MarkItDurableObject {
  private ctx: CfDurableObjectState;
  private env: Env;
  private store!: MarkItStore;

  constructor(ctx: CfDurableObjectState, env: Env) {
    this.ctx = ctx;
    this.env = env;

    this.ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(
        'CREATE TABLE IF NOT EXISTS store_chunks (idx INTEGER PRIMARY KEY, chunk TEXT NOT NULL)'
      );
      this.ctx.storage.sql.exec(
        'CREATE TABLE IF NOT EXISTS store_kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)'
      );

      const persistence: StorePersistence = {
        loadRaw: () => {
          const rows = this.ctx.storage.sql
            .exec<{ idx: number; chunk: string }>(
              'SELECT idx, chunk FROM store_chunks ORDER BY idx ASC'
            )
            .toArray();
          if (!rows.length) return null;
          return rows.map((r) => r.chunk).join('');
        },
        saveRaw: (json: string) => {
          this.ctx.storage.transactionSync(() => {
            this.ctx.storage.sql.exec('DELETE FROM store_chunks');
            for (let i = 0, idx = 0; i < json.length; i += CHUNK_SIZE, idx++) {
              this.ctx.storage.sql.exec(
                'INSERT INTO store_chunks (idx, chunk) VALUES (?, ?)',
                idx,
                json.slice(i, i + CHUNK_SIZE)
              );
            }
          });
        },
        loadSessionsRaw: () => {
          const rows = this.ctx.storage.sql
            .exec<{ v: string }>('SELECT v FROM store_kv WHERE k = ?', 'sessions')
            .toArray();
          return rows.length ? rows[0].v : null;
        },
        saveSessionsRaw: (json: string) => {
          this.ctx.storage.sql.exec(
            'INSERT OR REPLACE INTO store_kv (k, v) VALUES (?, ?)',
            'sessions',
            json
          );
        },
      };

      this.store = new MarkItStore({
        persistence,
        adminPasscode: env.ADMIN_PASSCODE || '',
      });
    });
  }

  private broadcastWorkspaceSync = (
    eventSummary?: { kind: string; message: string },
    pushAlert?: PushAlertPayload
  ) => {
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment() as WsAttachment | null;
      if (!att?.token) continue;
      const session = this.store.getSession(att.token);
      if (!session) continue;
      const userRecord = this.store.getUserById(session.userId);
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
            workspace: this.store.getWorkspaceForUser(
              userRecord,
              att.dateKey || session.dateKey,
              undefined,
              { includeYearAnalytics: false }
            ),
          })
        );
      } catch {
        // ignore closed sockets
      }
    }
  };

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('origin');
    const cors = buildCorsHeaders(origin, this.env.ALLOWED_ORIGINS, this.env.APP_URL, url.origin);

    try {
      if (url.pathname === '/ws') {
        if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') {
          return new Response('Expected WebSocket upgrade', { status: 426 });
        }
        if (
          origin &&
          !isAllowedOrigin(origin, this.env.ALLOWED_ORIGINS, this.env.APP_URL, url.origin)
        ) {
          return new Response('Origin not allowed', { status: 403 });
        }
        const token = url.searchParams.get('token') || '';
        const dateKeyParam = url.searchParams.get('dateKey') || undefined;
        const session: PersistedSession | undefined = this.store.getSession(token);
        if (!session) {
          return new Response('Unauthorized', { status: 401 });
        }

        const pair = new WebSocketPair();
        const client = pair[0];
        const server = pair[1];
        const resolvedDate =
          dateKeyParam && /^\d{4}-\d{2}-\d{2}$/.test(dateKeyParam)
            ? dateKeyParam
            : session.dateKey;

        this.ctx.acceptWebSocket(server);
        server.serializeAttachment({ token, dateKey: resolvedDate } satisfies WsAttachment);

        const userRecord = this.store.getUserById(session.userId);
        if (userRecord) {
          server.send(
            JSON.stringify({
              type: 'workspace:sync',
              event: null,
              pushAlert: null,
              user: toUserProfile(userRecord),
              workspace: this.store.getWorkspaceForUser(userRecord, resolvedDate, undefined, {
                includeYearAnalytics: false,
              }),
            })
          );
        }

        return new Response(null, { status: 101, webSocket: client } as ResponseInit & {
          webSocket: WebSocket;
        });
      }

      const apiResponse = await handleMarkItApi(request, {
        store: this.store,
        broadcastWorkspaceSync: this.broadcastWorkspaceSync,
        scheduleBackgroundTask: (promise) => this.ctx.waitUntil?.(promise),
        allowedOriginsEnv: this.env.ALLOWED_ORIGINS,
        appUrlEnv: this.env.APP_URL,
        requestOrigin: url.origin,
        storageMode: 'cloudflare-do-sqlite',
      });

      if (apiResponse) return apiResponse;

      return new Response(JSON.stringify({ error: 'Not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Worker database request failed';
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
        headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
      });
    }
  }

  async webSocketMessage(ws: CfWebSocket, message: string | ArrayBuffer): Promise<void> {
    try {
      const text = typeof message === 'string' ? message : new TextDecoder().decode(message);
      const msg = JSON.parse(text) as { type?: string; dateKey?: string };
      const att = ws.deserializeAttachment() as WsAttachment | null;
      if (!att?.token) return;
      const session = this.store.getSession(att.token);
      if (!session) return;
      if (msg.type === 'set-date' && msg.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(msg.dateKey)) {
        this.store.updateSessionDate(session.token, msg.dateKey);
        ws.serializeAttachment({ token: att.token, dateKey: msg.dateKey } satisfies WsAttachment);
        const u = this.store.getUserById(session.userId);
        if (u) {
          ws.send(
            JSON.stringify({
              type: 'workspace:sync',
              event: null,
              pushAlert: null,
              user: toUserProfile(u),
              workspace: this.store.getWorkspaceForUser(u, msg.dateKey),
            })
          );
        }
      }
    } catch {
      // ignore invalid frames
    }
  }

  async webSocketClose(ws: CfWebSocket): Promise<void> {
    try {
      ws.close();
    } catch {
      // already closed
    }
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/') || url.pathname === '/ws') {
      if (!env.MARKIT_DO) {
        return new Response(
          JSON.stringify({
            error:
              'Database binding MARKIT_DO is missing. Deploy via Workers Builds (npx wrangler deploy) using wrangler.toml.',
          }),
          {
            status: 500,
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
          }
        );
      }
      try {
        const id = env.MARKIT_DO.idFromName('markit-campus-main');
        const stub = env.MARKIT_DO.get(id);
        return await stub.fetch(request);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Cloudflare Worker error';
        return new Response(JSON.stringify({ error: msg }), {
          status: 500,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        });
      }
    }
    return env.ASSETS.fetch(request);
  },
};
