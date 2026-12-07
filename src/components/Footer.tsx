import React, { useState } from 'react';
import {
  FileCheck2,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const CURRENT_YEAR = new Date().getFullYear();

type LegalDocKey = 'terms' | 'privacy' | 'candidate-policy' | 'employer-terms';

const LEGAL_DOCS: Record<
  LegalDocKey,
  { title: string; updated: string; sections: { heading: string; body: string }[] }
> = {
  terms: {
    title: 'Terms & Conditions of Service',
    updated: 'Effective November 2026',
    sections: [
      {
        heading: '1. Scope of Mediation',
        body: 'R Shree Ganesh Placement Services operates as an independent recruitment and career mediation consultancy connecting verified hiring organizations (Clients) with registered job seekers (Candidates).',
      },
      {
        heading: '2. Accuracy of Submitted Information',
        body: 'Candidates and Clients confirm that all personal details, resumes, educational credentials, and job requisition terms submitted on this portal are truthful and up to date.',
      },
      {
        heading: '3. Interview Scheduling & Offers',
        body: 'Final hiring decisions, employment contracts, and compensation terms remain strictly between the hiring Client and the selected Candidate. R Shree Ganesh facilitates screening, shortlisting, and appointment coordination.',
      },
    ],
  },
  privacy: {
    title: 'Privacy & Data Usage Policy',
    updated: 'Effective November 2026',
    sections: [
      {
        heading: '1. Candidate Profile Storage',
        body: 'Candidate personal contact details (name, Gmail, phone, WhatsApp, residential address, education, skills, and resume summary) are stored in our agency database strictly for evaluating job suitability and arranging employer interviews.',
      },
      {
        heading: '2. Controlled Sharing',
        body: 'Candidate profiles are shared only with verified Client organizations for relevant active mandates coordinated by Owner Sunil Khilnani. We never sell personal data to third-party marketing brokers.',
      },
      {
        heading: '3. Data Updates & Removal',
        body: 'Candidates may update their profile anytime via the Candidate Portal or request removal by emailing sunilkhilnani90@gmail.com.',
      },
    ],
  },
  'candidate-policy': {
    title: 'Candidate Code of Conduct',
    updated: 'Effective November 2026',
    sections: [
      {
        heading: '1. Confirmed Appointments',
        body: 'Once an interview or Owner screening appointment is confirmed, candidates are expected to join punctually or inform the placement desk at least 4 hours in advance.',
      },
      {
        heading: '2. Candidate Placement Route & Fee Policy',
        body: 'Candidates follow a transparent 5-step process: (1) Register & submit details, (2) Enter agency database, (3) Receive confirmed appointment, (4) Attend employer interview & get hired, and (5) Upon successful hiring, 10 days of the first month’s salary goes to R Shree Ganesh Placement Services while the remaining salary and all future months remain 100% yours.',
      },
    ],
  },
  'employer-terms': {
    title: 'Client Hiring & Replacement Guarantee',
    updated: 'Effective November 2026',
    sections: [
      {
        heading: '1. Verified Requisitions',
        body: 'Clients submitting the Client Vacancy Form agree to provide accurate compensation bands, job locations, and timely interview feedback within 5 business days of shortlist delivery.',
      },
      {
        heading: '2. Placement Support',
        body: 'Every successful placement mediated by R Shree Ganesh Placement Services includes structured onboarding follow-ups and standard replacement coverage as agreed in the client engagement letter.',
      },
    ],
  },
};

export const Footer: React.FC = () => {
  const { navigate } = useApp();
  const [openLegalDoc, setOpenLegalDoc] = useState<LegalDocKey | null>(null);

  return (
    <>
      <footer className="border-t border-[#E2E8F0] bg-[#0F172A] text-slate-300">
        <div className="mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6 sm:pb-24 sm:pt-14 lg:px-8 lg:py-14">
          <div className="grid gap-8 md:grid-cols-12 md:gap-10">
            {/* Brand & Credentials */}
            <div className="md:col-span-4">
              <div className="inline-flex items-center rounded-2xl bg-white px-4 py-2.5 shadow-md">
                <img
                  src="/logo-full.png"
                  alt="R Shree Ganesh Express Job"
                  className="h-14 w-auto object-contain"
                />
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-400">
                Connecting 1,000+ verified clients and 5,000+ candidates with 23+ years of
                principled recruitment mediation led by Founder <strong>Sunil Khilnani</strong>.
              </p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1.5 text-xs text-[#5EEAD4] ring-1 ring-white/10">
                <ShieldCheck className="h-4 w-4" />
                Verified Employers • Direct Placement Desk
              </div>
            </div>

            {/* Access to Website Pages & Legal Side-by-Side on Mobile */}
            <div className="grid grid-cols-2 gap-6 md:col-span-5 md:gap-8">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Website Pages
                </h4>
                <ul className="mt-4 space-y-2.5 text-sm">
                  <li>
                    <button
                      onClick={() => navigate('home')}
                      className="transition-colors hover:text-white"
                    >
                      Home
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => navigate('jobs')}
                      className="transition-colors hover:text-white"
                    >
                      Find Jobs
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => navigate('client-preview')}
                      className="transition-colors hover:text-white"
                    >
                      Post a Job
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => navigate('about')}
                      className="transition-colors hover:text-white"
                    >
                      About Us
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => navigate('auth')}
                      className="transition-colors hover:text-white"
                    >
                      Sign In
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Legal &amp; Terms
                </h4>
                <ul className="mt-4 space-y-2.5 text-sm">
                  <li>
                    <button
                      onClick={() => setOpenLegalDoc('terms')}
                      className="inline-flex items-center gap-1.5 text-left transition-colors hover:text-white"
                    >
                      <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-[#5EEAD4]" />
                      Terms &amp; Conditions
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => setOpenLegalDoc('privacy')}
                      className="text-left transition-colors hover:text-white"
                    >
                      Privacy &amp; Data Policy
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => setOpenLegalDoc('candidate-policy')}
                      className="text-left transition-colors hover:text-white"
                    >
                      Candidate Policy
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => setOpenLegalDoc('employer-terms')}
                      className="text-left transition-colors hover:text-white"
                    >
                      Client Guarantee
                    </button>
                  </li>
                </ul>
              </div>
            </div>

            {/* Contact & Two Branches */}
            <div className="md:col-span-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Our Two Branches
              </h4>
              <ul className="mt-4 space-y-3 text-xs text-slate-400">
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                  <span>
                    <strong className="text-slate-200">Office 1 (Ulhasnagar):</strong> Opp.
                    Ladharam Apt, Behind Doli Nasta House, Near Santu Building Chowk, CHM College
                    Rd, Ulhasnagar 421003
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                  <span>
                    <strong className="text-slate-200">Office 2 (Ambernath):</strong> Shop No. 11,
                    Raj Regalia, Phase 2, Palegaon, Ambernath East 421501
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-[#0D9488]" />
                  <a href="mailto:sunilkhilnani90@gmail.com" className="hover:text-white">
                    sunilkhilnani90@gmail.com
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-[#0D9488]" />
                  <a href="tel:+919370622591" className="hover:text-white">
                    +91 93706 22591 (Call &amp; WhatsApp)
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Rights & Bottom Bar */}
          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
            <div className="text-center sm:text-left">
              <p className="font-medium text-slate-300">
                © {CURRENT_YEAR} R Shree Ganesh Placement Services. All Rights Reserved.
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Unauthorized reproduction or scraping of candidate or client records is strictly
                prohibited under applicable IT &amp; employment regulations.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                onClick={() => navigate('owner-login')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-400 transition-colors hover:border-white/25 hover:text-white"
              >
                <Lock className="h-3.5 w-3.5" />
                Owner Login
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Terms & Legal Document Modal */}
      {openLegalDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                  R Shree Ganesh Placement Services • Legal
                </p>
                <h3 className="mt-1 text-xl font-bold text-[#0F172A]">
                  {LEGAL_DOCS[openLegalDoc].title}
                </h3>
                <p className="text-xs text-[#475569]">{LEGAL_DOCS[openLegalDoc].updated}</p>
              </div>
              <button
                onClick={() => setOpenLegalDoc(null)}
                className="rounded-lg p-1.5 text-[#475569] hover:bg-[#F8FAFC]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {LEGAL_DOCS[openLegalDoc].sections.map((sec) => (
                <div key={sec.heading} className="rounded-xl bg-[#F8FAFC] p-4">
                  <h4 className="text-sm font-bold text-[#0F172A]">{sec.heading}</h4>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569]">{sec.body}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setOpenLegalDoc(null)}
                className="rounded-xl bg-[#2563EB] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                I Understand &amp; Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
