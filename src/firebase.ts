import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  type Firestore,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
const firestoreDatabaseId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId;
function createPersistentDb(): Firestore {
  const settings = {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
    experimentalAutoDetectLongPolling: true,
  };
  try {
    return firestoreDatabaseId
      ? initializeFirestore(app, settings, firestoreDatabaseId)
      : initializeFirestore(app, settings);
  } catch {
    return firestoreDatabaseId ? getFirestore(app, firestoreDatabaseId) : getFirestore(app);
  }
}
export const db = createPersistentDb();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const GMAIL_SCOPES = ['https://www.googleapis.com/auth/gmail.send'] as const;
export const RECOMMENDED_GMAIL_SENDER = 'hassanshah022005@gmail.com';

export const gmailProvider = new GoogleAuthProvider();
for (const scope of GMAIL_SCOPES) {
  gmailProvider.addScope(scope);
}
gmailProvider.setCustomParameters({
  prompt: 'select_account',
});

// Strict in-memory only OAuth access token storage (never localStorage/sessionStorage)
let isConnectingGmail = false;
let cachedGmailAccessToken: string | null = null;
let cachedGmailEmail: string | null = null;
let gmailAuthSource: 'firebase' | 'gis' | null = null;
let gmailListenerUnsub: (() => void) | null = null;
let onGmailChangedCb: ((state: GmailSenderState, user: User | null) => void) | undefined;

export interface GmailSenderState {
  connected: boolean;
  email: string | null;
  accessToken: string | null;
}

export function getGmailSenderState(): GmailSenderState {
  return {
    connected: Boolean(cachedGmailAccessToken),
    email: cachedGmailEmail,
    accessToken: cachedGmailAccessToken,
  };
}

export function initGmailAuthState(
  onChanged?: (state: GmailSenderState, user: User | null) => void
): () => void {
  onGmailChangedCb = onChanged;
  if (gmailListenerUnsub) return gmailListenerUnsub;
  gmailListenerUnsub = onAuthStateChanged(auth, (user) => {
    if (gmailAuthSource === 'gis' && cachedGmailAccessToken) {
      onGmailChangedCb?.(getGmailSenderState(), user);
      return;
    }
    if (!user) {
      cachedGmailAccessToken = null;
      cachedGmailEmail = null;
      gmailAuthSource = null;
    } else if (!isConnectingGmail && !cachedGmailAccessToken) {
      cachedGmailEmail = null;
    }
    onGmailChangedCb?.(getGmailSenderState(), user);
  });
  return gmailListenerUnsub;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string; hint?: string }) => void;
}

interface GisWindow extends Window {
  google?: {
    accounts?: {
      oauth2?: {
        initTokenClient: (config: {
          client_id: string;
          scope: string;
          hint?: string;
          prompt?: string;
          callback: (resp: {
            access_token?: string;
            error?: string;
            error_description?: string;
          }) => void;
          error_callback?: (err: { type?: string; message?: string }) => void;
        }) => GisTokenClient;
      };
    };
  };
}

async function loadGisScript(): Promise<void> {
  const w = window as GisWindow;
  if (w.google?.accounts?.oauth2) return;
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-gis-client="1"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script')), {
        once: true,
      });
      return;
    }
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.dataset.gisClient = '1';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Could not load Google Sign-In script'));
    document.head.appendChild(s);
  });
}

if (typeof window !== 'undefined') {
  void loadGisScript();
}

async function connectViaGisFallback(): Promise<GmailSenderState> {
  const clientId = (firebaseConfig as { oAuthClientId?: string }).oAuthClientId;
  if (!clientId) {
    throw new Error('Google OAuth Client ID is missing in configuration.');
  }
  await loadGisScript();
  const oauth2 = (window as GisWindow).google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google OAuth2 client unavailable in this browser.');
  }

  const accessToken = await new Promise<string>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: `${GMAIL_SCOPES.join(' ')} https://www.googleapis.com/auth/userinfo.email`,
      prompt: 'select_account',
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error_description || resp.error || 'Google declined Gmail permission.'));
          return;
        }
        resolve(resp.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err.message || err.type || 'Google Sign-In popup failed or was blocked.'));
      },
    });
    client.requestAccessToken({ prompt: 'select_account' });
  });

  let resolvedEmail = RECOMMENDED_GMAIL_SENDER;
  try {
    const uResp = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (uResp.ok) {
      const info = (await uResp.json()) as { email?: string };
      if (info.email) resolvedEmail = info.email;
    }
  } catch {
    // keep recommended sender email
  }

  cachedGmailAccessToken = accessToken;
  cachedGmailEmail = resolvedEmail;
  gmailAuthSource = 'gis';
  onGmailChangedCb?.(getGmailSenderState(), auth.currentUser);
  return getGmailSenderState();
}

export async function connectGmailSender(): Promise<GmailSenderState> {
  isConnectingGmail = true;
  try {
    try {
      const result = await signInWithPopup(auth, gmailProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        cachedGmailAccessToken = credential.accessToken;
        cachedGmailEmail = result.user.email || RECOMMENDED_GMAIL_SENDER;
        gmailAuthSource = 'firebase';
        onGmailChangedCb?.(getGmailSenderState(), result.user);
        return getGmailSenderState();
      }
    } catch (fbErr) {
      const code = (fbErr as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/user-cancelled') {
        throw fbErr;
      }
      // Fallback to direct Google Identity Services token flow using provisioned oAuthClientId
    }
    return await connectViaGisFallback();
  } finally {
    isConnectingGmail = false;
  }
}

export async function disconnectGmailSender(): Promise<GmailSenderState> {
  cachedGmailAccessToken = null;
  cachedGmailEmail = null;
  gmailAuthSource = null;
  try {
    await signOut(auth);
  } catch {
    // ignore signOut error if already signed out
  }
  onGmailChangedCb?.(getGmailSenderState(), null);
  return getGmailSenderState();
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    return false;
  }
}
