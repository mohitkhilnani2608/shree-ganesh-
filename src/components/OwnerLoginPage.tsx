import React, { useState } from 'react';
import { ArrowLeft, KeyRound, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const OwnerLoginPage: React.FC = () => {
  const { loginOwnerWithPin, navigate } = useApp();

  const [securityPin, setSecurityPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = loginOwnerWithPin(securityPin);
    if (!res.ok) {
      setError(res.error || 'Access denied.');
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-7 shadow-xl">
        <div className="flex items-center gap-3 border-b border-[#E2E8F0] pb-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white p-1 shadow-xs ring-1 ring-slate-200">
            <img
              src="/logo-mark.png"
              alt="R Shree Ganesh Express Job"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#0F172A]">Boss Private Gateway</h1>
            <p className="text-xs text-[#475569]">
              R Shree Ganesh • Express Job • Authorized Owner Only
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#475569] ring-1 ring-[#E2E8F0]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
          <span>
            Restricted access. Enter your Owner PIN or Master Passkey to unlock the Boss Control
            Center and Private Database.
          </span>
        </div>

        {error && (
          <div className="mt-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} autoComplete="off" className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#0F172A]">
              Owner Access Code / Passkey
            </label>
            <div className="relative mt-1.5">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                autoFocus
                autoComplete="new-password"
                value={securityPin}
                onChange={(e) => setSecurityPin(e.target.value)}
                placeholder="Enter access code"
                className="font-mono-num w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-3 pl-9 pr-3 text-base tracking-widest focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#0F172A] py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1E293B]"
          >
            Unlock Boss Control Center
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            if (window.location.hash === '#owner-login') {
              window.history.replaceState(null, '', '/');
            }
            navigate('home');
          }}
          className="mt-5 inline-flex w-full items-center justify-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Return to Public Website
        </button>
      </div>
    </div>
  );
};
