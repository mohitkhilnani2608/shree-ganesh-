import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Building2,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AppPage } from '../types';

export const Navbar: React.FC = () => {
  const {
    currentUser,
    currentPage,
    navigate,
    logout,
    messages,
    vacancies,
    setResumeUploadModalOpen,
    setPendingUploadAfterAuth,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleUploadResumeClick = () => {
    setMobileOpen(false);
    if (currentUser?.role === 'participant') {
      setResumeUploadModalOpen(true);
    } else {
      setPendingUploadAfterAuth(true);
      navigate('auth');
    }
  };

  // Silent shortcut (Ctrl+Shift+O) for private Owner Login gateway
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        navigate(currentUser?.role === 'owner' ? 'owner-dashboard' : 'owner-login');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentUser?.role, navigate]);

  const unreadForOwner = messages.filter((m) => !m.readByOwner).length;
  const pendingClientOpenings = vacancies.filter((v) => v.status === 'Pending Owner Review').length;

  const navItems: { id: AppPage; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'jobs', label: 'Find Jobs' },
    { id: 'client-preview', label: 'Post a Job' },
    { id: 'about', label: 'About Us' },
  ];

  const handleNav = (page: AppPage) => {
    navigate(page);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-2xs backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Official R Shree Ganesh Logo */}
        <button
          onClick={() => handleNav('home')}
          className="group flex shrink-0 items-center gap-2.5 text-left focus:outline-none"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1 shadow-xs ring-1 ring-slate-200/80 transition-transform group-hover:scale-105">
            <img
              src="/logo-mark.png"
              alt="R Shree Ganesh Express Job"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="leading-tight">
            <span className="block whitespace-nowrap text-sm font-extrabold tracking-tight text-[#0F172A] sm:text-base">
              R Shree Ganesh
            </span>
            <span className="block whitespace-nowrap text-[10px] font-bold uppercase tracking-wider text-rose-600">
              Express Job
            </span>
          </div>
        </button>

        {/* Center: Clean Pill Navigation */}
        <nav className="hidden items-center gap-1 rounded-full border border-slate-200/70 bg-slate-100/80 p-1 lg:flex">
          {navItems.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 ${
                  active
                    ? 'scale-[1.03] bg-white text-[#2563EB] shadow-sm ring-1 ring-blue-500/15'
                    : 'text-[#475569] hover:bg-white/60 hover:text-[#0F172A]'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          {currentUser?.role === 'participant' && (
            <button
              onClick={() => handleNav('participant-portal')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 ${
                currentPage === 'participant-portal'
                  ? 'scale-[1.03] bg-[#0D9488] text-white shadow-sm'
                  : 'text-[#0F766E] hover:bg-white/70'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              Candidate Form
            </button>
          )}

          {currentUser?.role === 'owner' && (
            <button
              onClick={() => handleNav('owner-dashboard')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 ${
                currentPage === 'owner-dashboard'
                  ? 'scale-[1.03] bg-[#2563EB] text-white shadow-sm'
                  : 'text-[#2563EB] hover:bg-white/70'
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Dashboard
              {(unreadForOwner > 0 || pendingClientOpenings > 0) && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0D9488] px-1 text-[10px] font-bold text-white">
                  {unreadForOwner + pendingClientOpenings}
                </span>
              )}
            </button>
          )}
        </nav>

        {/* Right: Actions & User Account */}
        <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
          {currentUser?.role !== 'owner' && (
            <>
              <button
                onClick={handleUploadResumeClick}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#0D9488]/35 bg-[#F0FDFA] px-3 py-2 text-xs font-semibold text-[#0F766E] transition-colors hover:border-[#0D9488] hover:bg-[#CCFBF1]"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload Resume
              </button>
              <span className="h-5 w-px bg-slate-200" />
            </>
          )}

          {currentUser ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/90 py-1 pl-1.5 pr-2.5">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-[11px] font-bold text-white">
                  {currentUser.avatarInitials}
                </div>
                <div className="text-left leading-tight">
                  <div className="flex items-center gap-1 text-xs font-semibold text-[#0F172A]">
                    <span className="max-w-[105px] truncate">{currentUser.name}</span>
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0D9488]" />
                  </div>
                  <div className="text-[10px] text-[#64748B]">
                    {currentUser.role === 'owner'
                      ? 'Boss Verified'
                      : currentUser.emailVerified
                        ? 'Google Verified'
                        : 'Verified'}
                  </div>
                </div>
              </div>
              <button
                onClick={logout}
                title="Sign Out"
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold text-[#475569] transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setPendingUploadAfterAuth(false);
                handleNav('auth');
              }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#1D4ED8]"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign In
            </button>
          )}
        </div>

        {/* Mobile / Tablet quick action & menu toggle */}
        <div className="flex items-center gap-1.5 lg:hidden">
          <button
            onClick={() => handleNav('jobs')}
            className="hidden min-h-[40px] items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#0F172A] min-[380px]:inline-flex"
          >
            Jobs
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#475569] hover:bg-[#F8FAFC]"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Dropdown */}
      {mobileOpen && (
        <div className="border-t border-[#E2E8F0] bg-[#FFFFFF] px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                  currentPage === item.id
                    ? 'bg-[#EFF6FF] font-semibold text-[#2563EB]'
                    : 'text-[#475569] hover:bg-[#F8FAFC]'
                }`}
              >
                {item.label}
              </button>
            ))}

            {currentUser?.role === 'owner' && (
              <button
                onClick={() => handleNav('owner-dashboard')}
                className="flex items-center justify-between rounded-lg bg-[#2563EB] px-3 py-2.5 text-left text-sm font-semibold text-white"
              >
                <span className="flex items-center gap-2">
                  <LayoutDashboard className="h-4 w-4" /> Owner Dashboard
                </span>
                {(unreadForOwner > 0 || pendingClientOpenings > 0) && (
                  <span className="rounded-full bg-[#0D9488] px-2 py-0.5 text-xs">
                    {unreadForOwner + pendingClientOpenings}
                  </span>
                )}
              </button>
            )}

            {currentUser?.role === 'participant' && (
              <button
                onClick={() => handleNav('participant-portal')}
                className="flex items-center gap-2 rounded-lg bg-[#0D9488] px-3 py-2.5 text-left text-sm font-semibold text-white"
              >
                <Briefcase className="h-4 w-4" /> My Candidate Portal
              </button>
            )}

            {currentUser?.role === 'client' && (
              <button
                onClick={() => handleNav('client-preview')}
                className="flex items-center gap-2 rounded-lg bg-[#2563EB] px-3 py-2.5 text-left text-sm font-semibold text-white"
              >
                <Building2 className="h-4 w-4" /> Post a Job
              </button>
            )}

            <div className="mt-2 border-t border-[#E2E8F0] pt-3">
              {currentUser ? (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">{currentUser.name}</p>
                    <p className="text-xs text-[#475569]">{currentUser.email}</p>
                  </div>
                  <button
                    onClick={logout}
                    className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-semibold text-rose-600"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <button
                    onClick={handleUploadResumeClick}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#0D9488] bg-[#F0FDFA] px-4 py-2.5 text-sm font-semibold text-[#0D9488]"
                  >
                    <Upload className="h-4 w-4" />
                    Upload Resume
                  </button>
                  <button
                    onClick={() => {
                      setPendingUploadAfterAuth(false);
                      handleNav('auth');
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    <LogIn className="h-4 w-4" />
                    Sign In
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export const MobileBottomNav: React.FC = () => {
  const {
    currentPage,
    currentUser,
    navigate,
    setResumeUploadModalOpen,
    setPendingUploadAfterAuth,
  } = useApp();

  const handleUploadClick = () => {
    if (currentUser?.role === 'participant') {
      setResumeUploadModalOpen(true);
    } else {
      setPendingUploadAfterAuth(true);
      navigate('auth');
    }
  };

  const accountTarget: AppPage =
    currentUser?.role === 'owner'
      ? 'owner-dashboard'
      : currentUser?.role === 'participant'
        ? 'participant-portal'
        : currentUser?.role === 'client'
          ? 'client-preview'
          : 'auth';

  const accountLabel =
    currentUser?.role === 'owner'
      ? 'Boss'
      : currentUser?.role === 'participant'
        ? 'Portal'
        : currentUser
          ? 'Desk'
          : 'Sign In';

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,23,42,0.06)] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-5">
        <button
          type="button"
          onClick={() => navigate('home')}
          className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold ${
            currentPage === 'home' ? 'text-[#2563EB]' : 'text-slate-500'
          }`}
        >
          <Home className="h-4 w-4" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('jobs')}
          className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold ${
            currentPage === 'jobs' ? 'text-[#2563EB]' : 'text-slate-500'
          }`}
        >
          <Briefcase className="h-4 w-4" />
          <span>Jobs</span>
        </button>

        <button
          type="button"
          onClick={handleUploadClick}
          className="flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-bold text-[#0F766E]"
        >
          <Upload className="h-4 w-4" />
          <span>Upload CV</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('client-preview')}
          className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold ${
            currentPage === 'client-preview' ? 'text-[#2563EB]' : 'text-slate-500'
          }`}
        >
          <Building2 className="h-4 w-4" />
          <span>Post Job</span>
        </button>

        <button
          type="button"
          onClick={() => navigate(accountTarget)}
          className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold ${
            currentPage === accountTarget ? 'text-[#2563EB]' : 'text-slate-500'
          }`}
        >
          {currentUser?.role === 'owner' ? (
            <LayoutDashboard className="h-4 w-4" />
          ) : currentUser ? (
            <UserCheck className="h-4 w-4" />
          ) : (
            <LogIn className="h-4 w-4" />
          )}
          <span>{accountLabel}</span>
        </button>
      </div>
    </nav>
  );
};
