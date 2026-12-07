import type { FirebaseApp } from 'firebase/app';

export interface AuthSetupStatus {
  firebaseReady: boolean;
  googleOAuthReady: boolean;
  providerLabel: string;
}

export interface GoogleOAuthResult {
  ok: boolean;
  provider?: 'firebase-google' | 'google-gis';
  email?: string;
  name?: string;
  emailVerified?: boolean;
  reason?: 'not_configured' | 'cancelled' | 'error';
  error?: string;
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (cfg: {
            client_id: string;
            scope: string;
            callback: (res: { access_token?: string; error?: string; error_description?: string }) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => GoogleTokenClient;
        };
      };
    };
  }
}

let cachedFirebaseApp: FirebaseApp | null = null;

function getFirebaseEnvConfig() {
  const apiKey = (import.meta.env.VITE_FIREBASE_API_KEY || '').trim();
  const authDomain = (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '').trim();
  const projectId = (import.meta.env.VITE_FIREBASE_PROJECT_ID || '').trim();
  const appId = (import.meta.env.VITE_FIREBASE_APP_ID || '').trim();
  const storageBucket = (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '').trim();
  const messagingSenderId = (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim();

  if (!apiKey || !authDomain || !projectId || !appId) {
    return null;
  }

  return {
    apiKey,
    authDomain,
    projectId,
    appId,
    ...(storageBucket ? { storageBucket } : {}),
    ...(messagingSenderId ? { messagingSenderId } : {}),
  };
}

async function getOrCreateFirebaseApp(): Promise<FirebaseApp | null> {
  const cfg = getFirebaseEnvConfig();
  if (!cfg) return null;
  if (!cachedFirebaseApp) {
    const { getApps, initializeApp } = await import('firebase/app');
    cachedFirebaseApp = getApps().length > 0 ? getApps()[0] : initializeApp(cfg);
  }
  return cachedFirebaseApp;
}

async function getFirebaseAuthInstance() {
  const app = await getOrCreateFirebaseApp();
  if (!app) return null;
  const { getAuth, GoogleAuthProvider, signInWithPopup } = await import('firebase/auth');
  return { auth: getAuth(app), GoogleAuthProvider, signInWithPopup };
}

function getGoogleClientId(): string {
  return (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
}

export function getAuthSetupStatus(): AuthSetupStatus {
  const firebaseReady = Boolean(getFirebaseEnvConfig());
  const googleClientReady = Boolean(getGoogleClientId());
  const googleOAuthReady = firebaseReady || googleClientReady;

  return {
    firebaseReady,
    googleOAuthReady,
    providerLabel: firebaseReady
      ? 'Google OAuth Active (Firebase)'
      : googleClientReady
        ? 'Google OAuth Active'
        : 'Needs Google OAuth Keys in .env',
  };
}

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.google?.accounts?.oauth2) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google script')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Identity Services'));
    document.head.appendChild(script);
  });
}

function formatGoogleFirebaseError(err: unknown): string {
  const raw = err instanceof Error ? err.message : '';
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Google Sign-In is not enabled in Firebase Console. Open Authentication → Sign-in method → Enable Google.';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return 'This website domain is not authorized. Add it in Firebase Console → Authentication → Settings → Authorized domains.';
  }
  if (raw.includes('popup-blocked')) {
    return 'Browser blocked the Google Sign-In popup. Allow popups for this site and click Continue with Google again.';
  }
  return raw || 'Google OAuth failed. Check your Firebase Google Sign-In configuration.';
}

export async function signInWithRealGoogleOAuth(): Promise<GoogleOAuthResult> {
  const firebaseAuth = await getFirebaseAuthInstance();
  if (firebaseAuth) {
    try {
      const provider = new firebaseAuth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await firebaseAuth.signInWithPopup(firebaseAuth.auth, provider);
      const email = cred.user.email?.trim().toLowerCase() || '';
      const name = cred.user.displayName?.trim() || email.split('@')[0] || 'Google User';
      if (!email) {
        return {
          ok: false,
          reason: 'error',
          error: 'Google account did not return a verified email address.',
        };
      }
      return {
        ok: true,
        provider: 'firebase-google',
        email,
        name,
        emailVerified: cred.user.emailVerified,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      const cancelled =
        msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request');
      return {
        ok: false,
        reason: cancelled ? 'cancelled' : 'error',
        error: cancelled
          ? 'Google Sign-In popup was closed before completing login.'
          : formatGoogleFirebaseError(err),
      };
    }
  }

  const clientId = getGoogleClientId();
  if (clientId) {
    try {
      await loadGoogleIdentityScript();
      const oauth2 = window.google?.accounts?.oauth2;
      if (!oauth2) {
        return {
          ok: false,
          reason: 'error',
          error: 'Google Identity Services failed to initialize in browser.',
        };
      }

      const tokenRes = await new Promise<{ access_token?: string; error?: string }>((resolve) => {
        const client = oauth2.initTokenClient({
          client_id: clientId,
          scope: 'openid email profile',
          callback: (resp) => resolve(resp),
          error_callback: (err) => resolve({ error: err.message || err.type || 'Popup closed' }),
        });
        client.requestAccessToken({ prompt: 'consent' });
      });

      if (!tokenRes.access_token) {
        return {
          ok: false,
          reason: 'cancelled',
          error: tokenRes.error || 'Google authentication was cancelled.',
        };
      }

      const userInfoResp = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenRes.access_token}` },
      });
      if (!userInfoResp.ok) {
        return {
          ok: false,
          reason: 'error',
          error: 'Could not read verified profile from Google OAuth.',
        };
      }
      const profile = (await userInfoResp.json()) as {
        email?: string;
        name?: string;
        email_verified?: boolean;
      };
      if (!profile.email) {
        return {
          ok: false,
          reason: 'error',
          error: 'Google OAuth did not return an email address.',
        };
      }
      return {
        ok: true,
        provider: 'google-gis',
        email: profile.email.toLowerCase(),
        name: profile.name || profile.email.split('@')[0],
        emailVerified: Boolean(profile.email_verified),
      };
    } catch (err) {
      return {
        ok: false,
        reason: 'error',
        error: err instanceof Error ? err.message : 'Google OAuth failed.',
      };
    }
  }

  return {
    ok: false,
    reason: 'not_configured',
    error:
      'Live Google OAuth is not configured yet. Add your Firebase Web keys (VITE_FIREBASE_*) or VITE_GOOGLE_CLIENT_ID in .env.',
  };
}

/**
 * Best-effort cloud sync to Firebase Firestore `candidate_accounts` collection when Firestore is enabled.
 */
export async function syncLoginToFirestore(record: {
  fullName: string;
  email: string;
  phone: string;
  role: string;
  authProvider: string;
  lastLoginAt: string;
}): Promise<void> {
  try {
    const app = await getOrCreateFirebaseApp();
    if (!app) return;
    const { doc, getFirestore, setDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const safeDocId = record.email.toLowerCase().replace(/[^a-z0-9._-]/g, '_');
    await setDoc(
      doc(db, 'candidate_accounts', safeDocId),
      {
        full_name: record.fullName,
        gmail: record.email.toLowerCase(),
        phone: record.phone,
        role: record.role,
        auth_provider: record.authProvider,
        status: 'Active',
        last_login_at: record.lastLoginAt,
      },
      { merge: true }
    );
  } catch {
    // Non-blocking: local database & n8n webhook still retain the login record
  }
}
