import React, { useState } from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  MessageCircle,
  Send,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { JOB_CATEGORIES, type JobCategory, type Vacancy } from '../types';
import { sanitizeText, sanitizeUrl } from '../utils/security';

const CATEGORIES: JobCategory[] = [...JOB_CATEGORIES];

export const ClientPreviewPage: React.FC = () => {
  const {
    vacancies,
    automationConfig,
    addVacancy,
    upsertClientProfile,
    updateVacancyStatus,
    currentUser,
  } = useApp();

  const [companyName, setCompanyName] = useState(currentUser?.companyName || '');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [companyDescription, setCompanyDescription] = useState('');
  const [contactPhone, setContactPhone] = useState('+91 ');
  const [clientEmail, setClientEmail] = useState(
    currentUser?.role !== 'owner' && currentUser?.email ? currentUser.email : ''
  );
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<JobCategory>('Manager');
  const [location, setLocation] = useState('Ulhasnagar (CHM College Road)');
  const [workMode, setWorkMode] = useState<Vacancy['workMode']>('On-site');
  const [employmentType, setEmploymentType] = useState<Vacancy['employmentType']>('Full-Time');
  const [expMin, setExpMin] = useState(1);
  const [expMax, setExpMax] = useState(5);
  const [salaryRangeLPA, setSalaryRangeLPA] = useState('₹18,000 – ₹28,000 / mo');
  const [openingsCount, setOpeningsCount] = useState(2);
  const [urgency, setUrgency] = useState<Vacancy['urgency']>('High');
  const [skillsText, setSkillsText] = useState('Tally Prime, GST Billing, Counter Sales');
  const [description, setDescription] = useState('');
  const [ownerNotes, setOwnerNotes] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const clientSubmittedVacancies = vacancies.filter((v) => {
    if (v.postedBy !== 'Client') return false;
    if (currentUser?.role === 'owner') return true;
    if (!currentUser?.email) return false;
    return v.clientEmail.toLowerCase() === currentUser.email.toLowerCase();
  });
  const whatsappDigits = automationConfig.ownerWhatsApp.replace(/[^0-9]/g, '');

  const handleSubmitOpening = (e: React.FormEvent) => {
    e.preventDefault();
    const safeWebsite = sanitizeUrl(companyWebsite);
    upsertClientProfile({
      companyName: sanitizeText(companyName, 140),
      contactPerson: currentUser?.name || `${sanitizeText(companyName, 100)} HR`,
      email: clientEmail.trim().toLowerCase(),
      phone: sanitizeText(contactPhone, 30),
      whatsappNumber: sanitizeText(contactPhone, 30),
      industry: category,
      city: sanitizeText(location, 100),
      website: safeWebsite,
      description: sanitizeText(companyDescription, 600),
      notes: sanitizeText(ownerNotes, 300),
    });
    addVacancy({
      title,
      companyName,
      clientEmail,
      category,
      location,
      workMode,
      employmentType,
      experienceMin: Number(expMin),
      experienceMax: Number(expMax),
      salaryRangeLPA,
      openingsCount: Number(openingsCount),
      skillsRequired: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      description,
      postedBy: 'Client',
      urgency,
      ownerNotes,
    });

    setSubmittedNotice(
      `Vacancy "${title}" submitted for ${companyName}! Owner Sunil Khilnani will review it and enter it into the Vacancies Database.`
    );
    setTitle('');
    setDescription('');
    setOwnerNotes('');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:pb-6 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDFA] px-3 py-1 text-xs font-semibold text-[#0F766E] ring-1 ring-[#99F6E4]">
            <Building2 className="h-3.5 w-3.5" /> Client Hiring Desk
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Submit a Client Vacancy Form
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Hiring for your organization? Fill out your opening details below.{' '}
            <strong>Sunil Khilnani</strong> (Founder, R Shree Ganesh Placement Services) reviews
            every submission, enters it into the Vacancies Database, and shares shortlisted
            candidates with you.
          </p>
        </div>

        <a
          href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
            'Hello Sunil Khilnani, we have a new hiring requirement to discuss with R Shree Ganesh Placement Services.'
          )}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-800"
        >
          <MessageCircle className="h-4 w-4" />
          WhatsApp Placement Desk
        </a>
      </div>

      {/* Main 2-Column Layout */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmitOpening}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-8 lg:col-span-7"
        >
          <h2 className="text-lg font-bold text-slate-900">Vacancy Requisition Details</h2>
          <p className="mt-1 text-xs text-slate-500">
            All fields marked with * are reviewed directly by the Owner before publishing live.
          </p>

          {submittedNotice && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              {submittedNotice}
            </div>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Company Name *
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g., Mahalaxmi Denim & Jeans Wholesale"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Client Contact Gmail *
              </label>
              <input
                type="email"
                required
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="hr.company@gmail.com"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Job Title / Vacancy Name *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Jeans Counter Salesman / Tally & GST Accountant"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as JobCategory)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Location *</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Work Mode</label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as Vacancy['workMode'])}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm"
              >
                <option value="On-site">On-site</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Job Type</label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value as Vacancy['employmentType'])}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm"
              >
                <option value="Full-Time">Full-Time</option>
                <option value="Part-Time">Part-Time</option>
                <option value="Internship">Internship</option>
                <option value="Contract">Contract</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Employer Mobile / WhatsApp *
              </label>
              <input
                type="text"
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Company Website (Optional)
              </label>
              <input
                type="text"
                value={companyWebsite}
                onChange={(e) => setCompanyWebsite(e.target.value)}
                placeholder="https://yourcompany.com"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                About Company / Shop Profile (Optional)
              </label>
              <input
                type="text"
                value={companyDescription}
                onChange={(e) => setCompanyDescription(e.target.value)}
                placeholder="Wholesale garment showroom, CA practice, retail store..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Salary Budget (LPA) *
              </label>
              <input
                type="text"
                required
                value={salaryRangeLPA}
                onChange={(e) => setSalaryRangeLPA(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Min Exp</label>
                <input
                  type="number"
                  min={0}
                  value={expMin}
                  onChange={(e) => setExpMin(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Max Exp</label>
                <input
                  type="number"
                  min={0}
                  value={expMax}
                  onChange={(e) => setExpMax(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Seats</label>
                <input
                  type="number"
                  min={1}
                  value={openingsCount}
                  onChange={(e) => setOpeningsCount(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Urgency</label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as Vacancy['urgency'])}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm"
              >
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Immediate">Immediate</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Required Skills (comma-separated)
              </label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Role Description &amp; Responsibilities *
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe role responsibilities, shift timing, or specific qualifications..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Note to Sunil Khilnani (Optional)
              </label>
              <input
                type="text"
                value={ownerNotes}
                onChange={(e) => setOwnerNotes(e.target.value)}
                placeholder="e.g., Need 3 shortlisted profiles by Friday"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white shadow-xs hover:bg-[#1D4ED8] sm:w-auto"
          >
            <Send className="h-4 w-4" />
            Submit Vacancy Form to Owner
          </button>
        </form>

        {/* Right: How Client Submissions Work + Status Tracker */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl bg-[#2563EB] p-6 text-white">
            <h3 className="text-base font-bold">How Client Placement Works</h3>
            <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-200">
              <li>1. Submit your vacancy details using this Client Vacancy Form.</li>
              <li>
                2. Owner <strong>Sunil Khilnani</strong> reviews your requirement and enters it into
                the Vacancies Database with a custom AI banner.
              </li>
              <li>
                3. We screen our registered candidates and coordinate confirmed interview slots for
                your team.
              </li>
            </ol>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Your Company Submissions
              </h3>
              <Briefcase className="h-4 w-4 text-[#0D9488]" />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Private tracker — only submissions linked to your signed-in Gmail are shown here.
            </p>

            <div className="mt-4 space-y-3">
              {!currentUser ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] p-4 text-xs text-slate-600">
                  Other employers’ submissions are protected. Sign in with Google to view or
                  manage your own submitted openings.
                </div>
              ) : clientSubmittedVacancies.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] p-4 text-xs text-slate-500">
                  No vacancies submitted yet under <strong>{currentUser.email}</strong>.
                </div>
              ) : (
                clientSubmittedVacancies.slice(0, 5).map((v) => (
                <div
                  key={v.id}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{v.title}</h4>
                      <p className="text-xs font-medium text-[#0D9488]">{v.companyName}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        v.status === 'Open'
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                          : 'bg-[#F0FDFA] text-amber-800 ring-1 ring-[#99F6E4]'
                      }`}
                    >
                      {v.status === 'Open' ? 'Published Live' : v.status}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {v.location} • {v.salaryRangeLPA} • {v.openingsCount} seats
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateVacancyStatus(v.id, v.status === 'Filled' ? 'Open' : 'Filled')
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#2563EB] hover:text-[#2563EB]"
                    >
                      {v.status === 'Filled' ? 'Re-open Job' : 'Mark Filled / Close'}
                    </button>
                  </div>
                </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
