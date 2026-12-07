import React, { useState } from 'react';
import {
  Award,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  ExternalLink,
  FileCheck2,
  Handshake,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AnimatedCounter } from './AnimatedCounter';
import { ScrollReveal3D, TiltCard3D } from './ScrollReveal3D';

interface BranchInfo {
  id: string;
  badge: string;
  shortName: string;
  name: string;
  address: string;
  landmark: string;
  phone: string;
  whatsapp: string;
  email: string;
  timings: string;
  focus: string;
  mapEmbedUrl: string;
  googleMapsDirectUrl: string;
}

const BRANCHES: BranchInfo[] = [
  {
    id: 'branch-1',
    badge: 'Office 1 • Head Office',
    shortName: 'Ulhasnagar (CHM College Road)',
    name: 'Ulhasnagar — CHM College Road Head Office',
    address:
      'Opp. Ladharam Apartment, Behind Doli Nasta House, Near Santu Building Chowk, CHM College Road, Ulhasnagar, Maharashtra 421003',
    landmark: 'Opp. Ladharam Apartment • Behind Doli Nasta House • Near Santu Building Chowk',
    phone: '+91 93706 22591',
    whatsapp: '+91 93706 22591',
    email: 'sunilkhilnani90@gmail.com',
    timings: 'Monday – Saturday, 10:00 AM – 7:00 PM',
    focus: 'Managers, Accountants (Tally & GST), Receptionists, Telecallers & Jeans Market Staff',
    mapEmbedUrl:
      'https://maps.google.com/maps?q=Doli%20Nasta%20House%20CHM%20College%20Road%20Ulhasnagar%20421003&t=&z=16&ie=UTF8&iwloc=&output=embed',
    googleMapsDirectUrl:
      'https://www.google.com/maps/search/?api=1&query=Doli+Nasta+House+CHM+College+Road+Ulhasnagar+421003',
  },
  {
    id: 'branch-2',
    badge: 'Office 2 • Ambernath Branch',
    shortName: 'Ambernath East (Raj Regalia, Palegaon)',
    name: 'Ambernath East — Raj Regalia Phase 2 Branch',
    address:
      'Shop No. 11, Raj Regalia, Phase 2, Palegaon, Ambernath (East), Maharashtra 421501',
    landmark: 'Shop No. 11, Raj Regalia Phase 2 • Palegaon, Ambernath East (421501)',
    phone: '+91 93706 22591',
    whatsapp: '+91 93706 22591',
    email: 'sunilkhilnani90@gmail.com',
    timings: 'Monday – Saturday, 10:00 AM – 7:00 PM',
    focus: 'Supervisors, Warehouse & Dispatch Staff, Helpers, Showroom & Accounts Executives',
    mapEmbedUrl:
      'https://maps.google.com/maps?q=Raj%20Regalia%20Phase%202%20Palegaon%20Ambernath%20421501&t=&z=16&ie=UTF8&iwloc=&output=embed',
    googleMapsDirectUrl:
      'https://www.google.com/maps/search/?api=1&query=Raj+Regalia+Phase+2+Palegaon+Ambernath+421501',
  },
];

const TIMELINE = [
  {
    year: '2003',
    title: 'Founded in Ulhasnagar Market',
    detail:
      'Sunil Khilnani started R Shree Ganesh Placement Services to help Ulhasnagar garment traders, shops, and commercial firms hire trustworthy staff.',
  },
  {
    year: '2012',
    title: 'Dedicated CA & Tally Accounts Desk',
    detail:
      'Expanded partnerships with Ulhasnagar, Kalyan, Ambernath & Badlapur Chartered Accountants and wholesale merchants for Tally, GST, and billing staff.',
  },
  {
    year: '2019',
    title: 'Opened Office 2 in Palegaon, Ambernath',
    detail:
      'Launched our Raj Regalia Phase 2, Palegaon branch to serve Ambernath, Badlapur, and nearby industrial & retail establishments directly.',
  },
  {
    year: '2026',
    title: '23+ Years & Smart Resume Portal',
    detail:
      'Celebrating 23+ years with 1,000+ clients and 5,000+ placed candidates—now powered by smart resume sorting and direct WhatsApp outreach.',
  },
];

const VETTING_STEPS = [
  {
    step: '01',
    title: 'Personal ID & Address Check',
    desc: 'Every candidate submits full residential address, phone, WhatsApp, and Gmail directly in our database.',
    icon: FileCheck2,
  },
  {
    step: '02',
    title: 'Practical Skill Screening',
    desc: 'We verify Tally Prime, GST/TDS filing knowledge, or hands-on jeans/garment counter selling experience.',
    icon: UserCheck,
  },
  {
    step: '03',
    title: 'Owner Briefing (Sunil Khilnani)',
    desc: 'Timings, shop culture, and role expectations are aligned upfront before scheduling any meeting.',
    icon: Handshake,
  },
  {
    step: '04',
    title: 'Confirmed Slot & Follow-Up',
    desc: 'We coordinate exact in-person or phone interviews and follow up after joining for smooth retention.',
    icon: CalendarCheck,
  },
];

const FAQS = [
  {
    q: 'What types of jobs does R Shree Ganesh Placement Services provide?',
    a: 'We organize local shop, garment showroom, CA firm, and office hiring across 6 clear role categories: Manager, Supervisor, Telecaller, Helpers, Receptionist, and Accountant.',
  },
  {
    q: 'Can candidates walk into either office branch directly?',
    a: 'Yes! Both our Ulhasnagar Head Office (CHM College Road, Near Santu Building Chowk) and Palegaon, Ambernath East Branch (Shop No. 11, Raj Regalia Phase 2) are open Monday to Saturday, 10:00 AM – 7:00 PM.',
  },
  {
    q: 'How do shop owners, CA firms, or trading businesses submit a vacancy?',
    a: 'Simply visit the "Post a Job" page, fill out the Client Vacancy Form with your role details, and Sunil Khilnani will review it and send shortlisted candidates within 48 hours.',
  },
  {
    q: 'What documents should candidates bring for an in-person branch visit?',
    a: 'Bring 1 printed copy of your updated resume, Aadhaar/ID proof for verification, and any Tally/CA/academic certificates.',
  },
];

export const AboutPage: React.FC = () => {
  const { navigate, triggerAutomationEvent } = useApp();
  const [selectedBranchId, setSelectedBranchId] = useState<string>(BRANCHES[0].id);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Quick Branch Visit / Callback Form
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('+91 ');
  const [visitorType, setVisitorType] = useState<'Candidate' | 'Shop / CA Client'>('Candidate');
  const [visitorBranch, setVisitorBranch] = useState(BRANCHES[0].shortName);
  const [visitorNote, setVisitorNote] = useState('');
  const [inquirySent, setInquirySent] = useState(false);

  const activeBranch = BRANCHES.find((b) => b.id === selectedBranchId) || BRANCHES[0];

  const handleBranchCallback = (e: React.FormEvent) => {
    e.preventDefault();
    triggerAutomationEvent(
      'Branch Visit / Callback Inquiry',
      `${visitorType}: ${visitorName} (${visitorPhone}) for ${visitorBranch}`,
      'Sunil Khilnani WhatsApp Desk',
      { visitorName, visitorPhone, visitorType, visitorBranch, visitorNote }
    );
    setInquirySent(true);
    setVisitorName('');
    setVisitorNote('');
  };

  return (
    <div className="bg-soft-grid perspective-stage relative overflow-x-hidden bg-gradient-to-b from-[#DBEAFE]/70 via-[#ECFEFF]/90 to-[#E0E7FF]/80">
      <div className="animate-float-slow pointer-events-none fixed -left-28 top-32 h-80 w-80 rounded-full bg-[#3B82F6]/15 blur-3xl" />
      <div className="animate-float-reverse pointer-events-none fixed -right-28 bottom-24 h-80 w-80 rounded-full bg-[#14B8A6]/15 blur-3xl" />

      {/* 1. HERO HEADER */}
      <section className="relative overflow-hidden border-b border-white/15 bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#0F766E] text-white">
        <div className="animate-float-slow pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#3B82F6]/30 blur-3xl" />
        <div className="animate-float-reverse pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-[#14B8A6]/25 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
          <ScrollReveal3D>
            <div className="grid items-center gap-7 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#5EEAD4]/40 bg-[#0D9488]/25 px-3 py-1 text-[11px] font-semibold text-[#99F6E4] backdrop-blur-md sm:px-3.5 sm:text-xs">
                  <Sparkles className="h-3.5 w-3.5" />
                  About R Shree Ganesh Placement Services
                </span>
                <h1 className="mt-4 text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
                  Principled Local Staffing Built on{' '}
                  <span className="text-[#5EEAD4]">Personal Trust</span>.
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:mt-4 sm:text-base">
                  Founded and led by <strong className="text-white">Sunil Khilnani</strong>, R
                  Shree Ganesh Placement Services operates across{' '}
                  <strong className="text-[#99F6E4]">Ulhasnagar &amp; Ambernath branches</strong>
                  —connecting jeans &amp; garment markets, CA firms, wholesale traders, and local
                  offices with verified, dependable staff.
                </p>

                <div className="mt-6 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:flex-wrap sm:gap-3">
                  <a
                    href="#branches-maps"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-3 text-xs font-semibold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-[#1D4ED8]"
                  >
                    <MapPin className="h-4 w-4" />
                    View Branches on Google Maps
                  </a>
                  <button
                    onClick={() => navigate('jobs')}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-xs font-semibold text-white backdrop-blur-md transition-all hover:bg-white/20"
                  >
                    Browse Active Vacancies
                  </button>
                </div>
              </div>

              {/* 3D Tilt Quick Metrics Card */}
              <div className="lg:col-span-5">
                <TiltCard3D>
                  <div className="rounded-3xl border border-white/20 bg-white/10 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-7">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2563EB] text-lg font-extrabold text-white">
                        SK
                      </div>
                      <div>
                        <p className="text-base font-bold">Sunil Khilnani</p>
                        <p className="text-xs text-[#5EEAD4]">
                          Founder &amp; Owner • R Shree Ganesh
                        </p>
                      </div>
                    </div>

                    <blockquote className="mt-5 border-l-2 border-[#0D9488] pl-4 text-xs italic leading-relaxed text-slate-200">
                      &ldquo;Every shop owner needs staff they can rely on, and every candidate
                      deserves clear work timings and respect. That personal guarantee is our
                      identity.&rdquo;
                    </blockquote>

                    <div className="mt-6 grid grid-cols-3 gap-2 text-center sm:gap-3">
                      <div className="rounded-xl bg-white/10 p-2.5 sm:p-3">
                        <p className="font-mono-num text-base font-bold text-[#5EEAD4] sm:text-xl">
                          <AnimatedCounter target={23} suffix="+ Yrs" durationMs={1300} />
                        </p>
                        <p className="text-[10px] text-slate-300 sm:text-[11px]">Experience</p>
                      </div>
                      <div className="rounded-xl bg-white/10 p-2.5 sm:p-3">
                        <p className="font-mono-num text-base font-bold text-white sm:text-xl">
                          <AnimatedCounter target={5000} suffix="+" durationMs={1600} />
                        </p>
                        <p className="text-[10px] text-slate-300 sm:text-[11px]">Candidates</p>
                      </div>
                      <div className="rounded-xl bg-white/10 p-2.5 sm:p-3">
                        <p className="font-mono-num text-base font-bold text-[#5EEAD4] sm:text-xl">
                          <AnimatedCounter target={1000} suffix="+" durationMs={1450} />
                        </p>
                        <p className="text-[10px] text-slate-300 sm:text-[11px]">Clients</p>
                      </div>
                    </div>
                  </div>
                </TiltCard3D>
              </div>
            </div>
          </ScrollReveal3D>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {/* 2. CORE PILLARS WITH 3D SCROLL & HOVER TILT */}
        <ScrollReveal3D>
          <div className="grid gap-6 md:grid-cols-3">
            <TiltCard3D className="h-full">
              <div className="h-full rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                  <Handshake className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-[#0F172A]">
                  True Dual-Side Mediation
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                  We align the shop owner or CA partner’s exact staffing requirement with the
                  candidate’s commute, skill level, and expectations before any interview.
                </p>
              </div>
            </TiltCard3D>

            <TiltCard3D className="h-full">
              <div className="h-full rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0D9488]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-[#0F172A]">
                  Verified Local Database
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                  Candidate phone numbers, WhatsApp, residential addresses, education, and resumes
                  are verified and kept directly accessible for rapid placement.
                </p>
              </div>
            </TiltCard3D>

            <TiltCard3D className="h-full">
              <div className="h-full rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#166534]">
                  <Compass className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-[#0F172A]">
                  48-Hour Local Turnaround
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                  With walk-in desks in both Ulhasnagar (CHM College Rd) and Palegaon, Ambernath,
                  urgent counter, billing, and office vacancies get filled fast.
                </p>
              </div>
            </TiltCard3D>
          </div>
        </ScrollReveal3D>

        {/* 3. OUR JOURNEY TIMELINE (2017 - 2026) */}
        <section className="mt-16">
          <ScrollReveal3D>
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                Our Journey
              </p>
              <h2 className="mt-1 text-2xl font-bold text-[#0F172A] sm:text-3xl">
                23 Years of Growing With Ulhasnagar &amp; Ambernath Markets
              </h2>
            </div>
          </ScrollReveal3D>

          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {TIMELINE.map((item, idx) => (
              <ScrollReveal3D key={item.year} delayMs={idx * 90}>
                <TiltCard3D className="h-full">
                  <div className="flex h-full flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
                    <div>
                      <span className="font-mono-num inline-block rounded-lg bg-[#EFF6FF] px-3 py-1 text-xs font-extrabold text-[#2563EB]">
                        {item.year}
                      </span>
                      <h3 className="mt-3 text-base font-bold text-[#0F172A]">{item.title}</h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#475569]">{item.detail}</p>
                    </div>
                    <div className="mt-4 h-1 w-12 rounded-full bg-[#0D9488]" />
                  </div>
                </TiltCard3D>
              </ScrollReveal3D>
            ))}
          </div>
        </section>

        {/* 4. 4-STEP CANDIDATE & CLIENT QUALITY GUARANTEE */}
        <section className="mt-16 rounded-3xl border border-white/15 bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#0F766E] p-7 text-white shadow-xl sm:p-10">
          <ScrollReveal3D>
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#5EEAD4]">
                  How We Maintain Quality
                </p>
                <h2 className="mt-1 text-2xl font-bold text-white">
                  Our 4-Step Verification &amp; Placement Process
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#5EEAD4]/40 bg-[#0D9488]/30 px-3 py-1 text-xs font-semibold text-[#99F6E4]">
                <Award className="h-3.5 w-3.5" /> 94% 6-Month Retention
              </span>
            </div>
          </ScrollReveal3D>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VETTING_STEPS.map((v, idx) => {
              const Icon = v.icon;
              return (
                <ScrollReveal3D key={v.step} delayMs={idx * 80}>
                  <TiltCard3D className="h-full">
                    <div className="h-full rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md transition-all hover:border-white/35 hover:bg-white/15">
                      <div className="flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-sm">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="font-mono-num text-lg font-extrabold text-white/35">
                          {v.step}
                        </span>
                      </div>
                      <h3 className="mt-4 text-sm font-bold text-white">{v.title}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{v.desc}</p>
                    </div>
                  </TiltCard3D>
                </ScrollReveal3D>
              );
            })}
          </div>
        </section>

        {/* 5. TWO BRANCHES & INTERACTIVE GOOGLE MAPS LOCATOR */}
        <section id="branches-maps" className="mt-16">
          <ScrollReveal3D>
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                  Visit Our Offices
                </p>
                <h2 className="mt-1 text-2xl font-bold text-[#0F172A] sm:text-3xl">
                  Ulhasnagar &amp; Ambernath Offices on Google Maps
                </h2>
              </div>
              <p className="text-xs text-[#475569]">
                Select either branch below to view its live Google Map &amp; get directions
              </p>
            </div>
          </ScrollReveal3D>

          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Left: Both Branch Cards */}
            <div className="space-y-4 lg:col-span-5">
              {BRANCHES.map((branch, idx) => {
                const isSelected = activeBranch.id === branch.id;
                const waDigits = branch.whatsapp.replace(/[^0-9]/g, '');
                return (
                  <ScrollReveal3D key={branch.id} delayMs={idx * 100}>
                    <div
                      onClick={() => setSelectedBranchId(branch.id)}
                      className={`cursor-pointer rounded-2xl border p-5 transition-all ${
                        isSelected
                          ? 'border-[#2563EB] bg-[#FFFFFF] shadow-lg ring-2 ring-[#2563EB]/20'
                          : 'border-[#E2E8F0] bg-[#FFFFFF] hover:border-[#2563EB]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-1 text-[11px] font-bold text-[#2563EB]">
                          <Building2 className="h-3.5 w-3.5" />
                          {branch.badge}
                        </span>
                        {isSelected && (
                          <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-bold text-[#166534]">
                            Showing on Map
                          </span>
                        )}
                      </div>

                      <h3 className="mt-3 text-base font-bold text-[#0F172A]">{branch.name}</h3>
                      <p className="mt-1 text-xs font-medium text-[#0D9488]">{branch.focus}</p>

                      <div className="mt-3.5 space-y-2 border-t border-[#E2E8F0] pt-3.5 text-xs text-[#475569]">
                        <p className="flex items-start gap-2">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                          <span>
                            {branch.address}
                            <span className="mt-0.5 block text-[11px] text-slate-400">
                              {branch.landmark}
                            </span>
                          </span>
                        </p>
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <Phone className="h-4 w-4 shrink-0 text-[#2563EB]" />
                          <span className="font-mono-num font-semibold text-[#0F172A]">
                            {branch.phone}
                          </span>
                          <span>(WA: {branch.whatsapp})</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Mail className="h-4 w-4 shrink-0 text-[#0D9488]" />
                          <span>{branch.email}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Clock className="h-4 w-4 shrink-0 text-[#0D9488]" />
                          <span>{branch.timings}</span>
                        </p>
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
                        <a
                          href={`tel:${branch.phone.replace(/\s+/g, '')}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                        >
                          <Phone className="h-3.5 w-3.5" /> Call
                        </a>
                        <a
                          href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                            `Hello Sunil Khilnani, I am contacting ${branch.name} regarding R Shree Ganesh Placement Services.`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-[#DCFCE7] px-3 py-1.5 text-xs font-semibold text-[#166534] hover:bg-emerald-200/70"
                        >
                          <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                        </a>
                        <a
                          href={branch.googleMapsDirectUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2563EB]"
                        >
                          <Navigation className="h-3.5 w-3.5 text-[#2563EB]" /> Map
                        </a>
                      </div>
                    </div>
                  </ScrollReveal3D>
                );
              })}
            </div>

            {/* Right: Live Embedded Google Maps Viewer */}
            <div className="lg:col-span-7">
              <ScrollReveal3D delayMs={150} className="h-full">
                <div className="flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-md">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                        Google Maps Interactive View
                      </p>
                      <h3 className="text-sm font-bold text-[#0F172A]">{activeBranch.name}</h3>
                    </div>
                    <a
                      href={activeBranch.googleMapsDirectUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Open in Google Maps <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  <div className="relative min-h-[260px] flex-1 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-slate-100 sm:min-h-[380px]">
                    <iframe
                      key={activeBranch.id}
                      title={`Google Map - ${activeBranch.name}`}
                      src={activeBranch.mapEmbedUrl}
                      className="h-full min-h-[260px] w-full border-0 sm:min-h-[380px]"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8FAFC] px-4 py-2.5 text-xs text-[#475569]">
                    <span className="font-medium">{activeBranch.address}</span>
                    <span className="font-semibold text-[#0D9488]">
                      Walk-ins Welcome • Mon–Sat
                    </span>
                  </div>
                </div>
              </ScrollReveal3D>
            </div>
          </div>
        </section>

        {/* 6. INTERACTIVE FAQ & QUICK BRANCH VISIT CALLBACK */}
        <section className="mt-16 grid gap-8 lg:grid-cols-12">
          {/* FAQ Accordion */}
          <div className="lg:col-span-7">
            <ScrollReveal3D>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">
                Common Questions
              </p>
              <h2 className="mt-1 text-2xl font-bold text-[#0F172A]">
                Frequently Asked Questions
              </h2>

              <div className="mt-5 space-y-3">
                {FAQS.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div
                      key={faq.q}
                      className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF]"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-[#0F172A] hover:bg-[#F8FAFC]"
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#2563EB] transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5 text-xs leading-relaxed text-[#475569]">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </ScrollReveal3D>
          </div>

          {/* Quick Branch Visit / Callback Form */}
          <div className="lg:col-span-5">
            <ScrollReveal3D delayMs={120}>
              <form
                onSubmit={handleBranchCallback}
                className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm"
              >
                <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                  Direct Desk Inquiry
                </span>
                <h3 className="mt-1 text-lg font-bold text-[#0F172A]">
                  Request a Callback or Branch Visit
                </h3>
                <p className="mt-1 text-xs text-[#475569]">
                  Leave your contact details and our Ulhasnagar or Palegaon (Ambernath) office
                  desk will call you back.
                </p>

                {inquirySent && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#DCFCE7] p-3 text-xs font-semibold text-[#166534]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    Thank you! Your branch inquiry has been logged for Sunil Khilnani’s desk.
                  </div>
                )}

                <div className="mt-4 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A]">Your Name *</label>
                    <input
                      type="text"
                      required
                      value={visitorName}
                      onChange={(e) => setVisitorName(e.target.value)}
                      placeholder="Enter your full name"
                      className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A]">
                        Phone / WA *
                      </label>
                      <input
                        type="text"
                        required
                        value={visitorPhone}
                        onChange={(e) => setVisitorPhone(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A]">I am a</label>
                      <select
                        value={visitorType}
                        onChange={(e) =>
                          setVisitorType(e.target.value as 'Candidate' | 'Shop / CA Client')
                        }
                        className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
                      >
                        <option value="Candidate">Candidate</option>
                        <option value="Shop / CA Client">Shop / CA Client</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A]">
                      Preferred Branch
                    </label>
                    <select
                      value={visitorBranch}
                      onChange={(e) => setVisitorBranch(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
                    >
                      {BRANCHES.map((b) => (
                        <option key={b.id} value={b.shortName}>
                          {b.shortName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A]">Message</label>
                    <textarea
                      rows={2}
                      value={visitorNote}
                      onChange={(e) => setVisitorNote(e.target.value)}
                      placeholder="Role you are seeking or staff you need to hire..."
                      className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  <Send className="h-4 w-4" />
                  Send Branch Inquiry
                </button>
              </form>
            </ScrollReveal3D>
          </div>
        </section>
      </div>
    </div>
  );
};
