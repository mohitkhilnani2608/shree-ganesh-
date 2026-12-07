import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Database, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getAuthSetupStatus, signInWithRealGoogleOAuth } from '../services/authService';

const GoogleLogo: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

export const AuthPage: React.FC = () => {
  const { loginWithGmail, pendingUploadAfterAuth } = useApp();
  const authStatus = getAuthSetupStatus();

  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setError(null);
    setGoogleBusy(true);
    const res = await signInWithRealGoogleOAuth();
    setGoogleBusy(false);

    if (!res.ok || !res.email) {
      setError(res.error || 'Google Sign-In could not be completed.');
      return;
    }

    loginWithGmail(res.email, res.name || 'Google User', 'participant', undefined, undefined, {
      authProvider: 'google',
      emailVerified: Boolean(res.emailVerified ?? true),
      phoneVerified: false,
    });
  };

  return (
    <div className="bg-soft-grid relative min-h-[calc(100vh-4rem)] overflow-hidden bg-gradient-to-br from-[#DBEAFE]/70 via-[#ECFEFF] to-[#E0E7FF] px-4 py-14 sm:px-6">
      <div className="animate-float-slow pointer-events-none absolute -left-24 top-12 h-80 w-80 rounded-full bg-[#3B82F6]/20 blur-3xl" />
      <div className="animate-float-reverse pointer-events-none absolute -right-24 bottom-12 h-80 w-80 rounded-full bg-[#14B8A6]/20 blur-3xl" />

      <div className="relative mx-auto max-w-lg overflow-hidden rounded-3xl border border-white/90 bg-white/95 p-6 shadow-2xl shadow-blue-950/10 backdrop-blur-md sm:p-9">
        {/* Branding & Live OAuth Status */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white p-1 shadow-xs ring-1 ring-slate-200">
              <img
                src="/logo-mark.png"
                alt="R Shree Ganesh Express Job"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">
                R Shree Ganesh • Express Job
              </p>
              <p className="text-[11px] text-[#475569]">Google OAuth Verified Sign-In</p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold ${
              authStatus.googleOAuthReady
                ? 'bg-[#DCFCE7] text-[#166534]'
                : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {authStatus.providerLabel}
          </span>
        </div>

        <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
          Sign in with Google
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#475569]">
          Sign in securely using your Google account. Your verified name and Gmail are saved
          directly in our database so you can upload your resume, apply for jobs, or submit client
          vacancies anytime.
        </p>

        {pendingUploadAfterAuth && (
          <div className="mt-4 rounded-xl border border-[#99F6E4] bg-[#F0FDFA] px-4 py-3 text-xs font-semibold text-[#0F766E]">
            Sign in with Google below — your Resume Uploader will open automatically right after!
          </div>
        )}

        {!authStatus.googleOAuthReady && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/90 p-3.5 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p className="text-[11px] leading-relaxed">
              Add your Firebase keys (<code>VITE_FIREBASE_*</code>) or{' '}
              <code>VITE_GOOGLE_CLIENT_ID</code> in <code>.env</code> to activate live Google OAuth.
            </p>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
            {error}
          </div>
        )}

        {/* Single Clean Google OAuth Button */}
        <div className="mt-7">
          <button
            type="button"
            disabled={googleBusy}
            onClick={() => void handleGoogleLogin()}
            className="flex w-full items-center justify-center gap-3 rounded-2xl border-2 border-[#2563EB] bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] px-6 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-55"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-xs">
              <GoogleLogo className="h-4 w-4" />
            </span>
            {googleBusy ? 'Opening Google Sign-In...' : 'Continue with Google'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Highlights */}
        <div className="mt-6 grid gap-2.5 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-[#475569]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" />
            <span>Verified directly via Google OAuth 2.0 popup</span>
          </div>
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 shrink-0 text-[#2563EB]" />
            <span>Account &amp; activity saved automatically to the agency database</span>
          </div>
        </div>
      </div>
    </div>
  );
};
