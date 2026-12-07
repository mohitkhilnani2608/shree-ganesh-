import React from 'react';
import {
  ArrowRight,
  BadgeIndianRupee,
  Briefcase,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Database,
  ShieldCheck,
} from 'lucide-react';
import { ScrollReveal3D, TiltCard3D } from './ScrollReveal3D';

interface CandidateRoadmapSectionProps {
  variant?: 'full' | 'compact';
  onStartRegister?: () => void;
}

const STEPS = [
  {
    num: '01',
    title: 'Register on Website',
    desc: 'Sign in with Google, fill your Candidate Form with skills & contact details, and upload your CV.',
    icon: ClipboardCheck,
    accent: 'from-[#2563EB] to-[#1D4ED8]',
    badgeBg: 'bg-[#EFF6FF] text-[#1D4ED8]',
  },
  {
    num: '02',
    title: 'Added to Agency Database',
    desc: 'Your profile enters Sunil Khilnani’s verified database and is matched against local shop, showroom & CA firm openings.',
    icon: Database,
    accent: 'from-[#0D9488] to-[#0F766E]',
    badgeBg: 'bg-[#F0FDFA] text-[#0F766E]',
  },
  {
    num: '03',
    title: 'Appointment Fixed',
    desc: 'Our Ulhasnagar or Ambernath desk calls & messages you to schedule a confirmed office briefing or interview slot.',
    icon: CalendarCheck,
    accent: 'from-[#4F46E5] to-[#3730A3]',
    badgeBg: 'bg-[#EEF2FF] text-[#4338CA]',
  },
  {
    num: '04',
    title: 'Interview & Hiring',
    desc: 'Meet the verified shop owner, CA partner, or company directly, clear your interview, and join your new job.',
    icon: Briefcase,
    accent: 'from-[#0284C7] to-[#0369A1]',
    badgeBg: 'bg-[#E0F2FE] text-[#0369A1]',
  },
  {
    num: '05',
    title: '1st Month: 10 Days’ Salary Fee',
    desc: 'Only after successful hiring, the firm takes 10 days’ salary from your 1st month — the rest is 100% yours forever.',
    icon: BadgeIndianRupee,
    accent: 'from-[#16A34A] to-[#15803D]',
    badgeBg: 'bg-[#DCFCE7] text-[#166534]',
  },
];

export const CandidateRoadmapSection: React.FC<CandidateRoadmapSectionProps> = ({
  variant = 'full',
  onStartRegister,
}) => {
  if (variant === 'compact') {
    return (
      <div className="mt-6 overflow-hidden rounded-2xl border border-[#2563EB]/25 bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#0F766E] p-5 text-white shadow-lg sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#5EEAD4]">
              <ShieldCheck className="h-3.5 w-3.5" />
              How Candidate Placement Works
            </span>
            <h3 className="mt-2 text-lg font-extrabold text-white">
              Your Complete 5-Step Route to Getting Hired
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#5EEAD4]/40 bg-[#0D9488]/30 px-3 py-1.5 text-xs font-bold text-[#99F6E4]">
            <BadgeIndianRupee className="h-4 w-4" />
            1st Month: 10 Days’ Salary Fee Only • Rest Is Yours
          </span>
        </div>

        <div className="no-scrollbar -mx-4 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-5">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="flex w-[72vw] max-w-[240px] shrink-0 snap-start flex-col justify-between rounded-xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md transition-all hover:bg-white/15 sm:w-auto sm:max-w-none"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-[#5EEAD4]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="font-mono-num text-xs font-extrabold text-white/60">
                      Step {step.num}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs font-bold text-white">{step.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-200">{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/15 pt-3 text-xs text-slate-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5EEAD4]" />
          <span>
            <strong>Clear Placement Policy:</strong> Register → Database → Appointment → Interview
            &amp; Hiring. Only when you join the job, <strong>10 days of your first month’s salary</strong>{' '}
            goes to R Shree Ganesh Placement Services, and the remaining salary (plus every future
            month) is 100% yours.
          </span>
        </p>
      </div>
    );
  }

  return (
    <section className="relative mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
      <ScrollReveal3D>
        <div className="overflow-hidden rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xl shadow-blue-950/5 backdrop-blur-md sm:p-10">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-6 md:flex-row md:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#166534]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Candidate Placement Guide &amp; Transparent Fee Terms
              </span>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
                How Candidates Get Placed (Step-by-Step Route)
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-[#475569]">
                Simple, honest process for every job seeker — from registration and database entry
                to appointment, employer interview, and hiring.
              </p>
            </div>

            {onStartRegister && (
              <button
                type="button"
                onClick={onStartRegister}
                className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-gradient-to-r from-[#2563EB] to-[#0D9488] px-5 py-3 text-xs font-bold text-white shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg sm:w-auto"
              >
                Start Step 1: Register Now
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* 5 Step Route Cards */}
          <div className="no-scrollbar -mx-6 mt-6 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-6 pb-3 sm:-mx-10 sm:px-10 md:mx-0 md:mt-7 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-5">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <ScrollReveal3D
                  key={step.num}
                  delayMs={idx * 70}
                  className="w-[78vw] max-w-[275px] shrink-0 snap-start md:w-auto md:max-w-none"
                >
                  <TiltCard3D className="h-full">
                    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-all hover:border-[#2563EB]/40 hover:shadow-md sm:p-5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-xs ${step.accent}`}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <span
                            className={`font-mono-num rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${step.badgeBg}`}
                          >
                            Step {step.num}
                          </span>
                        </div>

                        <h3 className="mt-4 text-sm font-bold text-[#0F172A]">{step.title}</h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  </TiltCard3D>
                </ScrollReveal3D>
              );
            })}
          </div>

          {/* Highlighted Salary & Fee Transparency Callout */}
          <div className="mt-7 flex flex-col items-start justify-between gap-4 rounded-2xl border border-emerald-200 bg-gradient-to-r from-[#F0FDF4] via-[#ECFEFF] to-[#EFF6FF] p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#16A34A] text-white shadow-xs">
                <BadgeIndianRupee className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-[#0F172A]">
                  Placement Fee Policy: First Month 10 Days’ Salary Only
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#334155]">
                  Once you clear the interview and are officially hired,{' '}
                  <strong className="text-[#166534]">
                    10 days of your 1st month’s salary goes to the firm
                  </strong>{' '}
                  (R Shree Ganesh Placement Services), and{' '}
                  <strong className="text-[#0F172A]">
                    all remaining salary &amp; every month after is 100% yours
                  </strong>
                  .
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold text-[#166534] shadow-xs ring-1 ring-emerald-200">
              100% Transparent Terms
            </span>
          </div>
        </div>
      </ScrollReveal3D>
    </section>
  );
};
