import React, { useState } from 'react';
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Filter,
  Flag,
  MapPin,
  MessageCircle,
  MessageSquare,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { JOB_CATEGORIES, type Appointment, type JobCategory, type Vacancy } from '../types';
import { VacancyBannerPreview } from './VacancyBannerPreview';
import { ModalPortal } from './ModalPortal';

const CATEGORIES: ('All' | JobCategory)[] = ['All', ...JOB_CATEGORIES];

export const JobsPage: React.FC = () => {
  const {
    vacancies,
    clients,
    currentUser,
    participants,
    automationConfig,
    navigate,
    applyToVacancy,
    requestAppointment,
    ensureThreadForPeer,
    sendChatMessage,
    reportJob,
    showWebsiteAlert,
  } = useApp();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | JobCategory>('All');
  const [locationFilter, setLocationFilter] = useState<string>('All');
  const [employmentFilter, setEmploymentFilter] = useState<'All' | Vacancy['employmentType']>('All');
  const [salaryFilter, setSalaryFilter] = useState<'All' | 'entry' | 'mid' | 'senior'>('All');
  const [workMode, setWorkMode] = useState<'All' | Vacancy['workMode']>('All');
  const [selectedVacancy, setSelectedVacancy] = useState<Vacancy | null>(null);
  const [reportTargetVacancy, setReportTargetVacancy] = useState<Vacancy | null>(null);
  const [reportReason, setReportReason] = useState('Suspicious / Fake Job');
  const [reportDetails, setReportDetails] = useState('');

  // Message & Appointment Request State
  const [aptDate, setAptDate] = useState('2026-12-03');
  const [aptTime, setAptTime] = useState('10:30 AM');
  const [aptMode, setAptMode] = useState<Appointment['mode']>('Google Meet');
  const [aptNote, setAptNote] = useState(
    'Hi Sunil Khilnani sir, I want this vacancy for me — please review my profile and arrange an appointment.'
  );
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);

  const openVacancies = vacancies.filter((v) => {
    if (v.status !== 'Open') return false;
    const isEmployerBlocked = clients.some(
      (c) => c.companyName.toLowerCase() === v.companyName.toLowerCase() && c.status === 'Blocked'
    );
    return !isEmployerBlocked;
  });

  const parseMonthlyMin = (salText: string): number => {
    const clean = salText.replace(/,/g, '').toLowerCase();
    const lpaMatch = clean.match(/(\d+(?:\.\d+)?)\s*(?:–|-|to)?.*?lpa/);
    if (lpaMatch) return Math.round((Number(lpaMatch[1]) * 100000) / 12);
    const numMatch = clean.match(/\b(\d{4,5})\b/);
    return numMatch ? Number(numMatch[1]) : 18000;
  };

  const filtered = openVacancies.filter((v) => {
    const matchesCat = category === 'All' || v.category === category;
    const matchesMode = workMode === 'All' || v.workMode === workMode;
    const matchesType = employmentFilter === 'All' || v.employmentType === employmentFilter;
    const matchesLoc =
      locationFilter === 'All' ||
      (locationFilter === 'Remote'
        ? v.workMode === 'Remote'
        : v.location.toLowerCase().includes(locationFilter.toLowerCase()));
    const monthlyEst = parseMonthlyMin(v.salaryRangeLPA);
    const matchesSal =
      salaryFilter === 'All' ||
      (salaryFilter === 'entry' && monthlyEst <= 16000) ||
      (salaryFilter === 'mid' && monthlyEst > 15000 && monthlyEst <= 25000) ||
      (salaryFilter === 'senior' && monthlyEst > 25000);
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      v.title.toLowerCase().includes(q) ||
      v.companyName.toLowerCase().includes(q) ||
      v.location.toLowerCase().includes(q) ||
      v.skillsRequired.some((s) => s.toLowerCase().includes(q));
    return matchesCat && matchesMode && matchesType && matchesLoc && matchesSal && matchesQuery;
  });

  const currentParticipant = currentUser
    ? participants.find((p) => p.email.toLowerCase() === currentUser.email.toLowerCase())
    : undefined;

  const handleRequestVacancyAndMessageOwner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVacancy) return;

    if (!currentUser) {
      navigate('auth');
      return;
    }

    if (currentUser.role !== 'participant') {
      setBookingSuccess(
        'Please sign in with a Candidate (Job Seeker) Gmail account to message Sunil Khilnani for a vacancy.'
      );
      return;
    }

    if (!currentParticipant) {
      navigate('participant-portal');
      return;
    }

    applyToVacancy(currentParticipant.id, selectedVacancy.id);
    requestAppointment({
      participantId: currentParticipant.id,
      participantName: currentParticipant.fullName,
      participantEmail: currentParticipant.email,
      vacancyId: selectedVacancy.id,
      vacancyTitle: selectedVacancy.title,
      requestedBy: 'Participant',
      preferredDate: aptDate,
      preferredTime: aptTime,
      mode: aptMode,
      purpose: aptNote,
    });

    const thread = ensureThreadForPeer(
      'participant',
      currentParticipant.id,
      currentParticipant.fullName,
      currentParticipant.email,
      `Candidate • ${currentParticipant.desiredJobRole}`
    );
    sendChatMessage(
      thread.id,
      `Vacancy Inquiry for Sunil Khilnani: "${selectedVacancy.title}" at ${selectedVacancy.companyName}. Preferred slot: ${aptDate} at ${aptTime} (${aptMode}). Message: ${aptNote}`
    );

    const requestedTitle = selectedVacancy.title;
    const requestedCompany = selectedVacancy.companyName;

    setBookingSuccess(null);
    setSelectedVacancy(null);
    navigate('jobs');
    showWebsiteAlert(
      'Requested to Owner!',
      `Your message and appointment request for "${requestedTitle}" (${requestedCompany}) has been sent to Owner Sunil Khilnani.`
    );
  };

  const whatsappDigits = automationConfig.ownerWhatsApp.replace(/[^0-9]/g, '');

  return (
    <div className="bg-soft-grid relative overflow-hidden bg-gradient-to-br from-[#DBEAFE]/65 via-[#F0FDFA] to-[#E0E7FF]/75">
      <div className="animate-float-slow pointer-events-none fixed -left-24 top-28 h-72 w-72 rounded-full bg-[#3B82F6]/15 blur-3xl" />
      <div className="animate-float-reverse pointer-events-none fixed -right-24 bottom-24 h-80 w-80 rounded-full bg-[#14B8A6]/15 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">
            Verified Vacancies &amp; Gemini Banners
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            Live Job Vacancies
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Browse active vacancies curated by Owner <strong>Sunil Khilnani</strong>. Inspect any
            role’s Gemini banner and message the Owner directly to apply or arrange an appointment.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
          <Briefcase className="h-4 w-4 text-[#2563EB]" />
          {filtered.length} Open {filtered.length === 1 ? 'Mandate' : 'Mandates'} Available
        </div>
      </div>

      {/* Filters */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 sm:mt-6 sm:gap-3 sm:p-4 lg:grid-cols-12">
        <div className="relative col-span-2 lg:col-span-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search job title, skill (Tally, GST, Jeans), or shop..."
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-9 pr-3 text-sm text-slate-800 focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="col-span-1 lg:col-span-2">
          <div className="relative">
            <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as 'All' | JobCategory)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-9 pr-3 text-xs font-medium text-slate-800 focus:border-[#2563EB] focus:bg-white focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Categories' : c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="col-span-1 lg:col-span-2">
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-medium text-slate-800 focus:border-[#2563EB] focus:bg-white focus:outline-none"
          >
            <option value="All">All Cities / Areas</option>
            <option value="Ulhasnagar">Ulhasnagar</option>
            <option value="Ambernath">Ambernath</option>
            <option value="Kalyan">Kalyan</option>
            <option value="Bhiwandi">Bhiwandi</option>
            <option value="Badlapur">Badlapur</option>
            <option value="Remote">Remote</option>
          </select>
        </div>

        <div className="col-span-1 lg:col-span-2">
          <select
            value={employmentFilter}
            onChange={(e) =>
              setEmploymentFilter(e.target.value as 'All' | Vacancy['employmentType'])
            }
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-medium text-slate-800 focus:border-[#2563EB] focus:bg-white focus:outline-none"
          >
            <option value="All">All Job Types</option>
            <option value="Full-Time">Full-Time</option>
            <option value="Part-Time">Part-Time</option>
            <option value="Internship">Internship</option>
            <option value="Contract">Contract</option>
          </select>
        </div>

        <div className="col-span-1 lg:col-span-2">
          <select
            value={salaryFilter}
            onChange={(e) =>
              setSalaryFilter(e.target.value as 'All' | 'entry' | 'mid' | 'senior')
            }
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-medium text-slate-800 focus:border-[#2563EB] focus:bg-white focus:outline-none"
          >
            <option value="All">All Salary Ranges</option>
            <option value="entry">Up to ₹16,000 / mo</option>
            <option value="mid">₹15,000 – ₹25,000 / mo</option>
            <option value="senior">₹25,000+ / ₹3+ LPA</option>
          </select>
        </div>
      </div>

      {/* Vacancy List */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-700">
            No matching vacancies found for your current filters.
          </p>
          <button
            onClick={() => {
              setQuery('');
              setCategory('All');
              setLocationFilter('All');
              setEmploymentFilter('All');
              setSalaryFilter('All');
              setWorkMode('All');
            }}
            className="mt-3 text-sm font-semibold text-[#2563EB] hover:underline"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {filtered.map((vac) => {
            const alreadyApplied = currentParticipant?.appliedVacancyIds.includes(vac.id);
            return (
              <div
                key={vac.id}
                className="flex flex-col justify-between rounded-2xl border border-white/80 border-t-4 border-t-[#2563EB] bg-white/95 p-4 shadow-md backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#2563EB]/50 hover:shadow-xl sm:p-6"
              >
                <div>
                  {/* Gemini Generated Vacancy Banner */}
                  {vac.banner && (
                    <div className="mb-4">
                      <VacancyBannerPreview
                        banner={vac.banner}
                        title={vac.title}
                        companyName={vac.companyName}
                        location={vac.location}
                        salaryRangeLPA={vac.salaryRangeLPA}
                        compact
                        showDownload={false}
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[#EFF6FF] px-2.5 py-1 text-xs font-semibold text-[#2563EB]">
                        {vac.category}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-semibold text-[#166534]">
                        <CheckCircle2 className="h-3 w-3" /> Verified
                      </span>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-[#0D9488]">
                      {vac.salaryRangeLPA}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-[#0F172A]">{vac.title}</h2>
                  <p className="mt-0.5 text-sm font-medium text-[#475569]">
                    {vac.companyName} • {vac.workMode}
                  </p>

                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{vac.description}</p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {vac.skillsRequired.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-slate-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {vac.location}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> {vac.openingsCount} Seats
                    </span>
                    <span>
                      {vac.experienceMin}–{vac.experienceMax} yrs
                    </span>
                  </div>

                  <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
                    <button
                      type="button"
                      title="Report suspicious or inaccurate job"
                      onClick={() => {
                        setReportTargetVacancy(vac);
                        setReportReason('Suspicious / Fake Job');
                        setReportDetails('');
                      }}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 text-[11px] font-semibold text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Report
                    </button>
                    <a
                      href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                        `Hello Sunil Khilnani sir, I am interested in the "${vac.title}" vacancy at ${vac.companyName} (${vac.location}).`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                    <button
                      onClick={() => {
                        setSelectedVacancy(vac);
                        setBookingSuccess(null);
                      }}
                      className={`col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:col-span-1 sm:min-h-[40px] ${
                        alreadyApplied
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                          : 'bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
                      }`}
                    >
                      {alreadyApplied ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" /> Requested • Message Owner
                        </>
                      ) : (
                        <>
                          <MessageSquare className="h-4 w-4" /> Message Owner &amp; Apply
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Message Sunil Khilnani & Appointment Booking Modal */}
      {selectedVacancy && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#0D9488]">
                  <Sparkles className="h-3.5 w-3.5" /> Message Owner Sunil Khilnani
                </span>
                <h3 className="mt-1 text-xl font-bold text-slate-900">
                  {selectedVacancy.title}
                </h3>
                <p className="text-sm font-medium text-slate-600">
                  {selectedVacancy.companyName} • {selectedVacancy.location} •{' '}
                  {selectedVacancy.salaryRangeLPA}
                </p>
              </div>
              <button
                onClick={() => setSelectedVacancy(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!currentUser ? (
              <div className="mt-5 rounded-xl bg-[#F8FAFC] p-5 text-center">
                <p className="text-sm font-semibold text-slate-800">
                  Gmail Verification Required to Message Sunil Khilnani &amp; Apply
                </p>
                <p className="mt-1.5 text-xs text-slate-600">
                  Sign in with your Gmail account, fill in your candidate personal profile once, and
                  message the Owner directly about this vacancy.
                </p>
                <button
                  onClick={() => {
                    setSelectedVacancy(null);
                    navigate('auth');
                  }}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Continue with Gmail Sign-In
                </button>
              </div>
            ) : currentUser.role === 'participant' && !currentParticipant ? (
              <div className="mt-5 rounded-xl bg-[#F0FDFA] p-5 text-center ring-1 ring-[#99F6E4]">
                <p className="text-sm font-semibold text-amber-900">
                  Complete Your Candidate Personal Form First
                </p>
                <p className="mt-1.5 text-xs text-amber-800">
                  Please submit your personal details &amp; resume in your Candidate Portal so
                  Sunil Khilnani can review your database record for this vacancy.
                </p>
                <button
                  onClick={() => {
                    setSelectedVacancy(null);
                    navigate('participant-portal');
                  }}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0D9488] px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Go to Candidate Form
                </button>
              </div>
            ) : (
              <form onSubmit={handleRequestVacancyAndMessageOwner} className="mt-5 space-y-4">
                {bookingSuccess && (
                  <div className="rounded-xl bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
                    {bookingSuccess}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Preferred Date
                    </label>
                    <input
                      type="date"
                      required
                      value={aptDate}
                      onChange={(e) => setAptDate(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Preferred Time Slot
                    </label>
                    <select
                      value={aptTime}
                      onChange={(e) => setAptTime(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    >
                      <option>10:30 AM</option>
                      <option>11:30 AM</option>
                      <option>02:30 PM</option>
                      <option>04:00 PM</option>
                      <option>05:30 PM</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Consultation Mode
                  </label>
                  <select
                    value={aptMode}
                    onChange={(e) => setAptMode(e.target.value as Appointment['mode'])}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="Google Meet">Google Meet (Video Screening)</option>
                    <option value="In-Person (Office)">
                      In-Person (R Shree Ganesh Pune Office)
                    </option>
                    <option value="Phone Consultation">Phone Consultation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Direct Message to Owner Sunil Khilnani
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={aptNote}
                    onChange={(e) => setAptNote(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedVacancy(null)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    <CalendarClock className="h-4 w-4" />
                    Send Message &amp; Book Slot
                  </button>
                </div>
              </form>
            )}
          </div>
          </div>
        </ModalPortal>
      )}
      {/* Report Job Modal */}
      {reportTargetVacancy && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                  <Flag className="h-4 w-4 text-rose-600" />
                  Report Job Listing
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {reportTargetVacancy.title} • {reportTargetVacancy.companyName}
                </p>
              </div>
              <button
                onClick={() => setReportTargetVacancy(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                reportJob(reportTargetVacancy.id, reportReason, reportDetails);
                setReportTargetVacancy(null);
              }}
              className="mt-4 space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700">Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="Suspicious / Fake Job">Suspicious / Fake Job</option>
                  <option value="Asking Upfront Money / Scam">Asking Upfront Money / Scam</option>
                  <option value="Wrong Salary or Location">Wrong Salary or Location</option>
                  <option value="Vacancy Already Filled">Vacancy Already Filled</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Details for Admin Review
                </label>
                <textarea
                  rows={2}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Optional details for Sunil Khilnani..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReportTargetVacancy(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
          </div>
        </ModalPortal>
      )}
      </div>
    </div>
  );
};
