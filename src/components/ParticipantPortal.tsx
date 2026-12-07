import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Database,
  FileText,
  Mail,
  MapPin,
  MessageSquare,
  Send,
  ShieldCheck,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CandidateRoadmapSection } from './CandidateRoadmapSection';
import { JOB_CATEGORIES, type Appointment, type JobCategory, type Participant } from '../types';

const CATEGORIES: JobCategory[] = [...JOB_CATEGORIES];

export const ParticipantPortal: React.FC = () => {
  const {
    currentUser,
    participants,
    vacancies,
    jobApplications,
    appointments,
    threads,
    messages,
    navigate,
    submitParticipantSurvey,
    applyToVacancy,
    requestAppointment,
    ensureThreadForPeer,
    sendChatMessage,
  } = useApp();

  const existingProfile = useMemo(
    () =>
      currentUser
        ? participants.find((p) => p.email.toLowerCase() === currentUser.email.toLowerCase())
        : undefined,
    [currentUser, participants]
  );

  // Clean 4-tab structure: Personal Form | Matching Vacancies | My Applications | Messages & Appointments
  const [activeTab, setActiveTab] = useState<'form' | 'vacancies' | 'applications' | 'inbox'>(
    existingProfile ? 'vacancies' : 'form'
  );

  const myApplications = useMemo(() => {
    if (!currentUser) return [];
    return jobApplications.filter(
      (app) =>
        app.candidateEmail.toLowerCase() === currentUser.email.toLowerCase() ||
        (existingProfile && app.candidateId === existingProfile.id)
    );
  }, [jobApplications, currentUser, existingProfile]);

  // Personal Data Form State
  const [fullName, setFullName] = useState(existingProfile?.fullName || currentUser?.name || '');
  const [phone, setPhone] = useState(existingProfile?.phone || '+91 ');
  const [whatsappNumber, setWhatsappNumber] = useState(
    existingProfile?.whatsappNumber || '+91 '
  );
  const [dateOfBirth, setDateOfBirth] = useState(existingProfile?.dateOfBirth || '');
  const [fullAddress, setFullAddress] = useState(existingProfile?.fullAddress || '');
  const [city, setCity] = useState(existingProfile?.city || '');
  const [education, setEducation] = useState(existingProfile?.education || '');
  const [experienceYears, setExperienceYears] = useState(
    existingProfile?.experienceYears ?? 2
  );
  const [currentRole, setCurrentRole] = useState(existingProfile?.currentRole || '');
  const [desiredJobRole, setDesiredJobRole] = useState(existingProfile?.desiredJobRole || '');
  const [category, setCategory] = useState<JobCategory>(
    existingProfile?.category || 'Accountant'
  );
  const [skillsText, setSkillsText] = useState(
    existingProfile?.skills.join(', ') || 'Tally Prime, GST Billing, Counter Sales'
  );
  const [expectedSalaryLPA, setExpectedSalaryLPA] = useState(
    existingProfile?.expectedSalaryLPA ?? 2.8
  );
  const [noticePeriod, setNoticePeriod] = useState<Participant['noticePeriod']>(
    existingProfile?.noticePeriod || '15 Days'
  );
  const [workModePreference, setWorkModePreference] = useState<
    Participant['workModePreference']
  >(existingProfile?.workModePreference || 'On-site');
  const [careerGoalNote, setCareerGoalNote] = useState(
    existingProfile?.careerGoalNote || ''
  );
  const [resumeFileName, setResumeFileName] = useState(
    existingProfile?.resume.fileName || ''
  );
  const [resumeFileSizeKB, setResumeFileSizeKB] = useState(
    existingProfile?.resume.fileSizeKB || 240
  );
  const [resumeSummaryText, setResumeSummaryText] = useState(
    existingProfile?.resume.summaryText || ''
  );
  const [formSavedMsg, setFormSavedMsg] = useState<string | null>(null);

  // Appointment + Chat State
  const [aptDate, setAptDate] = useState('2026-12-03');
  const [aptTime, setAptTime] = useState('11:30 AM');
  const [aptMode, setAptMode] = useState<Appointment['mode']>('Google Meet');
  const [aptPurpose, setAptPurpose] = useState(
    'Hi Sunil Khilnani sir, I would like to arrange an interview consultation.'
  );
  const [chatInput, setChatInput] = useState('');
  const [aptFeedback, setAptFeedback] = useState<string | null>(null);

  if (!currentUser || currentUser.role !== 'participant') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <UserCheck className="mx-auto h-10 w-10 text-[#2563EB]" />
          <h1 className="mt-3 text-2xl font-bold text-slate-900">Candidate Portal</h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in with your Candidate Gmail account to submit your personal data form, view
            matching vacancies, and message Sunil Khilnani.
          </p>
          <button
            onClick={() => navigate('auth')}
            className="mt-6 rounded-xl bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
          >
            Candidate Sign In
          </button>
        </div>
      </div>
    );
  }

  const handleResumeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setResumeFileName(file.name);
    setResumeFileSizeKB(Math.max(12, Math.round(file.size / 1024)));
    if (!resumeSummaryText.trim()) {
      setResumeSummaryText(
        `Uploaded resume (${file.name}). Experienced professional seeking ${
          desiredJobRole || 'growth roles'
        } in ${category}.`
      );
    }
  };

  const handleSurveySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedSkills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const saved = submitParticipantSurvey({
      fullName,
      email: currentUser.email,
      phone,
      whatsappNumber: whatsappNumber || phone,
      dateOfBirth,
      fullAddress,
      city,
      education,
      experienceYears,
      currentRole,
      desiredJobRole,
      category,
      skills: parsedSkills.length ? parsedSkills : ['General'],
      expectedSalaryLPA,
      noticePeriod,
      workModePreference,
      careerGoalNote,
      resumeFileName: resumeFileName || `${fullName.replace(/\s+/g, '_')}_Resume.pdf`,
      resumeFileSizeKB,
      resumeSummaryText:
        resumeSummaryText ||
        `${experienceYears} years experience in ${currentRole}; seeking ${desiredJobRole}.`,
    });

    ensureThreadForPeer(
      'participant',
      saved.id,
      saved.fullName,
      saved.email,
      `Candidate • ${saved.desiredJobRole}`
    );

    setFormSavedMsg(
      'Saved directly to the Candidates Database! Owner Sunil Khilnani can now review your profile.'
    );
    setActiveTab('vacancies');
  };

  const myAppointments = existingProfile
    ? appointments.filter(
        (a) => a.participantEmail.toLowerCase() === existingProfile.email.toLowerCase()
      )
    : [];

  const openVacancies = vacancies.filter((v) => v.status === 'Open');
  const recommendedVacancies = existingProfile
    ? openVacancies.filter((v) => v.category === existingProfile.category)
    : openVacancies;

  const myThread = threads.find(
    (t) =>
      t.peerRole === 'participant' &&
      t.peerEmail.toLowerCase() === currentUser.email.toLowerCase()
  );
  const myMessages = myThread ? messages.filter((m) => m.threadId === myThread.id) : [];

  const handleQuickMessageForVacancy = (vacId: string, vacTitle: string, companyName: string) => {
    if (!existingProfile) {
      setActiveTab('form');
      return;
    }
    applyToVacancy(existingProfile.id, vacId);
    requestAppointment({
      participantId: existingProfile.id,
      participantName: existingProfile.fullName,
      participantEmail: existingProfile.email,
      vacancyId: vacId,
      vacancyTitle: `${vacTitle} (${companyName})`,
      requestedBy: 'Participant',
      preferredDate: aptDate,
      preferredTime: aptTime,
      mode: aptMode,
      purpose: `Hi Sunil Khilnani sir, I want the "${vacTitle}" vacancy for me.`,
    });
    const thread = ensureThreadForPeer(
      'participant',
      existingProfile.id,
      existingProfile.fullName,
      existingProfile.email,
      `Candidate • ${existingProfile.desiredJobRole}`
    );
    sendChatMessage(
      thread.id,
      `Hi Sunil sir, I want the "${vacTitle}" vacancy at ${companyName}. Please arrange my appointment!`
    );
    setAptFeedback(`Messaged Sunil Khilnani for "${vacTitle}" and requested an appointment!`);
    setActiveTab('inbox');
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const thread =
      myThread ||
      ensureThreadForPeer(
        'participant',
        existingProfile?.id || currentUser.id,
        existingProfile?.fullName || currentUser.name,
        currentUser.email,
        `Candidate • ${existingProfile?.desiredJobRole || 'Job Seeker'}`
      );
    sendChatMessage(thread.id, chatInput);
    setChatInput('');
  };

  const handleBookSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!existingProfile) return;
    requestAppointment({
      participantId: existingProfile.id,
      participantName: existingProfile.fullName,
      participantEmail: existingProfile.email,
      requestedBy: 'Participant',
      preferredDate: aptDate,
      preferredTime: aptTime,
      mode: aptMode,
      purpose: aptPurpose,
    });
    setAptFeedback('Appointment request submitted to Sunil Khilnani!');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 md:flex-row md:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" /> Candidate Portal
            </span>
            <span className="font-mono-num break-all text-xs text-slate-500 sm:break-normal">
              {currentUser.email}
            </span>
          </div>
          <h1 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
            {existingProfile?.fullName || currentUser.name}
          </h1>
          <p className="text-xs text-slate-600 sm:text-sm">
            {existingProfile
              ? `Target: ${existingProfile.desiredJobRole} • Status: ${existingProfile.status}`
              : 'Step 1: Fill in your personal data & resume to register in the database.'}
          </p>
        </div>

        <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {[
            {
              id: 'form' as const,
              label: existingProfile ? 'Personal Data & CV' : '1. Fill Personal Form',
              icon: ClipboardList,
              disabled: false,
            },
            {
              id: 'vacancies' as const,
              label: '2. Matching Vacancies',
              icon: Briefcase,
              disabled: !existingProfile,
            },
            {
              id: 'applications' as const,
              label: `My Applications (${myApplications.length})`,
              icon: CheckCircle2,
              disabled: false,
            },
            {
              id: 'inbox' as const,
              label: `Messages & Slots (${myAppointments.length})`,
              icon: MessageSquare,
              disabled: false,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                disabled={tab.disabled}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-45 sm:px-4 ${
                  activeTab === tab.id
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {formSavedMsg && (
        <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {formSavedMsg}
          </span>
          <button onClick={() => setFormSavedMsg(null)} className="font-bold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: PERSONAL DATA FORM */}
      {activeTab === 'form' && (
        <>
          <CandidateRoadmapSection variant="compact" />
          <form
            onSubmit={handleSurveySubmit}
            className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-8"
          >
          <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Candidate Personal Data &amp; Resume Form
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Stored directly in readable database format for Owner Sunil Khilnani.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-700">
              <Database className="h-3.5 w-3.5 text-[#2563EB]" /> Direct DB Storage
            </span>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Gmail (Verified)</label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600" />
                <input
                  type="email"
                  disabled
                  value={currentUser.email}
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 py-2.5 pl-9 pr-3 text-sm text-slate-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Phone Number *</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                WhatsApp Number *
              </label>
              <input
                type="text"
                required
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Date of Birth</label>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">City *</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700">
                Full Residential Address *
              </label>
              <input
                type="text"
                required
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder="Flat/House No, Street, Landmark, City, PIN"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Highest Education *
              </label>
              <input
                type="text"
                required
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Experience (Years) *
              </label>
              <input
                type="number"
                min={0}
                max={40}
                step={0.5}
                required
                value={experienceYears}
                onChange={(e) => setExperienceYears(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Current Role *</label>
              <input
                type="text"
                required
                value={currentRole}
                onChange={(e) => setCurrentRole(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Desired Job Role *
              </label>
              <input
                type="text"
                required
                value={desiredJobRole}
                onChange={(e) => setDesiredJobRole(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as JobCategory)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Expected CTC (LPA ₹) *
              </label>
              <input
                type="number"
                min={1}
                max={120}
                step={0.5}
                required
                value={expectedSalaryLPA}
                onChange={(e) => setExpectedSalaryLPA(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Notice Period</label>
              <select
                value={noticePeriod}
                onChange={(e) =>
                  setNoticePeriod(e.target.value as Participant['noticePeriod'])
                }
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              >
                <option value="Immediate">Immediate</option>
                <option value="15 Days">15 Days</option>
                <option value="30 Days">30 Days</option>
                <option value="60 Days">60 Days</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Work Mode</label>
              <select
                value={workModePreference}
                onChange={(e) =>
                  setWorkModePreference(e.target.value as Participant['workModePreference'])
                }
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              >
                <option value="On-site">On-site</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Skills (comma-separated) *
              </label>
              <input
                type="text"
                required
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="mt-5">
            <label className="block text-xs font-semibold text-slate-700">
              Career Goal Note to Sunil Khilnani
            </label>
            <input
              type="text"
              value={careerGoalNote}
              onChange={(e) => setCareerGoalNote(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2563EB]/10 text-[#2563EB]">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Resume Upload (PDF / DOC)</h3>
                  <p className="text-xs text-slate-500">
                    {resumeFileName
                      ? `Selected: ${resumeFileName} (${resumeFileSizeKB} KB)`
                      : 'Attach your resume file.'}
                  </p>
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#2563EB] ring-1 ring-slate-300 hover:bg-slate-50">
                <Upload className="h-4 w-4" />
                {resumeFileName ? 'Replace Resume' : 'Upload Resume'}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={handleResumeUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700">
                Resume Summary / Highlights *
              </label>
              <textarea
                rows={3}
                required
                value={resumeSummaryText}
                onChange={(e) => setResumeSummaryText(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <CheckCircle2 className="h-4 w-4" />
              Save to Candidates Database
            </button>
          </div>
          </form>
        </>
      )}

      {/* TAB 2: MATCHING VACANCIES */}
      {activeTab === 'vacancies' && existingProfile && (
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Recommended Vacancies ({existingProfile.category})
              </h2>
              <p className="text-xs text-slate-500">
                Click &ldquo;Message Sunil Khilnani&rdquo; on any vacancy to apply and request an
                appointment.
              </p>
            </div>
            <button
              onClick={() => navigate('jobs')}
              className="text-xs font-bold text-[#2563EB] hover:underline"
            >
              View All Vacancies &amp; Banners →
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {recommendedVacancies.map((vac) => {
              const applied = existingProfile.appliedVacancyIds.includes(vac.id);
              return (
                <div
                  key={vac.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-[#2563EB]/10 px-2 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                        {vac.workMode}
                      </span>
                      <span className="font-mono-num text-xs font-semibold text-emerald-700">
                        {vac.salaryRangeLPA}
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-bold text-slate-900">{vac.title}</h3>
                    <p className="text-xs font-semibold text-[#0D9488]">{vac.companyName}</p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5" /> {vac.location} • {vac.experienceMin}–
                      {vac.experienceMax} yrs
                    </p>
                  </div>

                  <button
                    onClick={() =>
                      handleQuickMessageForVacancy(vac.id, vac.title, vac.companyName)
                    }
                    className={`mt-4 w-full rounded-xl py-2.5 text-xs font-semibold transition-colors ${
                      applied
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                        : 'bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
                    }`}
                  >
                    {applied
                      ? 'Requested • View in Messages & Slots'
                      : 'Message Sunil Khilnani for This Vacancy'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2.5: MY APPLICATIONS TRACKER */}
      {activeTab === 'applications' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                My Job Applications ({myApplications.length})
              </h2>
              <p className="text-xs text-slate-500">
                Track live application status for every vacancy you applied to (`Applied`,
                `Shortlisted`, `Interview Scheduled`, `Placed`, or `Rejected`).
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('jobs')}
              className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white hover:bg-[#1D4ED8]"
            >
              Browse More Jobs
            </button>
          </div>

          {myApplications.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-sm font-semibold text-slate-700">
                You have not applied to any jobs yet.
              </p>
              <button
                type="button"
                onClick={() => navigate('jobs')}
                className="mt-3 text-xs font-bold text-[#2563EB] hover:underline"
              >
                Explore Live Vacancies →
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {myApplications.map((app) => {
                const vac = vacancies.find((v) => v.id === app.vacancyId);
                const badgeStyle =
                  app.status === 'Placed' || app.status === 'Shortlisted'
                    ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                    : app.status === 'Rejected'
                      ? 'bg-rose-50 text-rose-700 ring-rose-200'
                      : 'bg-[#EFF6FF] text-[#2563EB] ring-blue-200';
                return (
                  <div
                    key={app.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          {vac?.title || 'Job Application'}
                        </h3>
                        <p className="text-xs font-semibold text-[#0D9488]">
                          {vac?.companyName || 'R Shree Ganesh Partner'} •{' '}
                          {vac?.location || 'Local'}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ring-1 ${badgeStyle}`}
                      >
                        {app.status}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <span>Applied: {app.appliedAt}</span>
                      <span className="truncate font-medium text-slate-700">
                        CV: {app.resumeFileName}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: UNIFIED MESSAGES & APPOINTMENTS */}
      {activeTab === 'inbox' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Direct Chat with Owner */}
          <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-7">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">
                Direct Chat with Sunil Khilnani (Owner)
              </h2>
              <p className="text-xs text-slate-500">
                Ask about any vacancy, interview preparation, or appointment timing.
              </p>
            </div>

            <div className="h-80 space-y-3 overflow-y-auto bg-[#F8FAFC] p-5">
              {myMessages.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-slate-500">
                  Start a conversation with Sunil Khilnani below.
                </div>
              ) : (
                myMessages.map((msg) => {
                  const isMine = msg.senderRole === 'participant';
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-md rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                          isMine
                            ? 'bg-[#2563EB] text-white'
                            : 'border border-slate-200 bg-white text-slate-800'
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-4 text-[10px] opacity-75">
                          <span className="font-semibold">{msg.senderName}</span>
                          <span>
                            {new Date(msg.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p>{msg.text}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleSendChat}
              className="flex items-center gap-2.5 border-t border-slate-200 p-4"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Write a message to Sunil Khilnani..."
                className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-sm focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <Send className="h-4 w-4" />
                Send
              </button>
            </form>
          </div>

          {/* Appointments Column */}
          <div className="space-y-4 lg:col-span-5">
            {existingProfile && (
              <form
                onSubmit={handleBookSlot}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <CalendarClock className="h-4 w-4 text-[#0D9488]" />
                  Request Appointment Slot
                </h3>
                {aptFeedback && (
                  <div className="mt-3 rounded-lg bg-emerald-50 p-2.5 text-xs font-medium text-emerald-800">
                    {aptFeedback}
                  </div>
                )}
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <input
                    type="date"
                    required
                    value={aptDate}
                    onChange={(e) => setAptDate(e.target.value)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                  <select
                    value={aptTime}
                    onChange={(e) => setAptTime(e.target.value)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  >
                    <option>10:30 AM</option>
                    <option>11:30 AM</option>
                    <option>02:30 PM</option>
                    <option>04:30 PM</option>
                  </select>
                </div>
                <select
                  value={aptMode}
                  onChange={(e) => setAptMode(e.target.value as Appointment['mode'])}
                  className="mt-2.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="Google Meet">Google Meet</option>
                  <option value="In-Person (Office)">In-Person (Office)</option>
                  <option value="Phone Consultation">Phone Consultation</option>
                </select>
                <input
                  type="text"
                  required
                  value={aptPurpose}
                  onChange={(e) => setAptPurpose(e.target.value)}
                  className="mt-2.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="mt-3 w-full rounded-xl bg-[#2563EB] py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Book Slot
                </button>
              </form>
            )}

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                Your Scheduled Slots ({myAppointments.length})
              </h3>
              {myAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 text-xs shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#2563EB]">
                      {apt.vacancyTitle || 'Career Consultation'}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        apt.status === 'Confirmed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-[#F0FDFA] text-amber-800'
                      }`}
                    >
                      {apt.status}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600">
                    {apt.preferredDate} • {apt.preferredTime} • {apt.mode}
                  </p>
                  {apt.ownerNote && (
                    <p className="mt-2 rounded-lg bg-[#F8FAFC] p-2 text-[11px] text-slate-700">
                      <strong>Sunil Khilnani:</strong> {apt.ownerNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
