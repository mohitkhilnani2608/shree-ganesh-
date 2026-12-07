import React, { useMemo, useState } from 'react';
import {
  BrainCircuit,
  Briefcase,
  CheckCircle2,
  Database,
  FileText,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  extractReadableTextFromResumeFile,
  type ClassificationPrediction,
} from '../ml/resumeClassifier';
import { extractPhoneFromText, hasDialablePhone } from '../utils/whatsappTemplates';
import { sanitizeText, validateUploadFile } from '../utils/security';

export const ResumeUploadModal: React.FC = () => {
  const {
    currentUser,
    resumeUploadModalOpen,
    setResumeUploadModalOpen,
    classifyResumeText,
    saveCategorizedResumeCandidate,
    showWebsiteAlert,
    resumeModelStats,
    navigate,
  } = useApp();

  const [fileName, setFileName] = useState('');
  const [fileSizeKB, setFileSizeKB] = useState(0);
  const [desiredJobInput, setDesiredJobInput] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [phoneExtractedFromResume, setPhoneExtractedFromResume] = useState(false);
  const [city, setCity] = useState('Ulhasnagar');
  const [experienceYears, setExperienceYears] = useState(2);
  const [extracting, setExtracting] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [savedDone, setSavedDone] = useState(false);

  const combinedInputForModel = `${desiredJobInput.trim()} ${resumeText.trim()}`.trim();

  const prediction: ClassificationPrediction | null = useMemo(() => {
    if (combinedInputForModel.length < 8) return null;
    return classifyResumeText(combinedInputForModel);
  }, [combinedInputForModel, classifyResumeText]);

  if (!resumeUploadModalOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    const check = validateUploadFile(file, /\.(pdf|doc|docx|txt|md)$/i, 5 * 1024 * 1024);
    if (!check.ok) {
      setUploadError(check.error);
      return;
    }

    setExtracting(true);
    setSavedDone(false);
    setFileName(sanitizeText(file.name, 140));
    setFileSizeKB(Math.max(12, Math.round(file.size / 1024)));

    try {
      const extracted = await extractReadableTextFromResumeFile(file);
      if (extracted && extracted.length >= 20) {
        setResumeText(extracted);
        const foundNumber = extractPhoneFromText(extracted);
        if (foundNumber && !hasDialablePhone(phone)) {
          setPhone(foundNumber);
          setPhoneExtractedFromResume(true);
        }
      } else {
        setResumeText(
          `Uploaded Resume File: ${file.name}. Looking for ${
            desiredJobInput || 'local market / accounts role'
          }.`
        );
      }
    } finally {
      setExtracting(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prediction) return;
    saveCategorizedResumeCandidate({
      fileName: fileName || `${(currentUser?.name || 'Candidate').replace(/\s+/g, '_')}_CV.pdf`,
      fileSizeKB: fileSizeKB || 180,
      resumeText,
      desiredJobInput: desiredJobInput || prediction.predictedCategory,
      phone,
      city,
      experienceYears,
      prediction,
    });
    setResumeUploadModalOpen(false);
    setSavedDone(false);
    navigate('home');
    showWebsiteAlert(
      'Resume Uploaded!',
      `Your resume has been saved to our database and categorized under "${prediction.predictedCategory}" for Sunil Khilnani.`
    );
  };

  const handleClose = () => {
    setResumeUploadModalOpen(false);
    setSavedDone(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-2xl">
        {/* HERO BANNER WITH TAGLINE ABOUT RESUME */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#0D9488] px-6 py-7 text-white sm:px-8">
          <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
          <button
            onClick={handleClose}
            aria-label="Close"
            className="absolute right-4 top-4 rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="relative max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#5EEAD4]/40 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#99F6E4]">
              <Sparkles className="h-3.5 w-3.5" />
              R Shree Ganesh Resume Intake • AI Model {resumeModelStats.version}
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Your Resume Opens the Right Door.
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-200 sm:text-sm">
              Insert your resume below and tell us the job you want. Our system stores your CV in
              the <strong>Resume Database</strong>, reads your details automatically, and
              categorizes your profile for Sunil Khilnani’s open positions.
            </p>
          </div>
        </div>

        <div className="p-6 sm:p-7">
          {/* Trained Model Status Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8FAFC] px-4 py-2.5 text-xs text-[#475569] ring-1 ring-[#E2E8F0]">
            <span className="flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5 text-[#2563EB]" />
              Stored in <strong className="text-[#0F172A]">resumes_db</strong> &amp; matched
              against{' '}
              <strong className="text-[#2563EB]">
                {resumeModelStats.liveVacancySignalsCount}
              </strong>{' '}
              database vacancies
            </span>
            <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#166534]">
              Model Accuracy: {resumeModelStats.trainingAccuracyPercent}%
            </span>
          </div>

          {savedDone && prediction ? (
            <div className="mt-6 space-y-4 rounded-2xl border border-emerald-200 bg-[#DCFCE7]/40 p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#166534]" />
              <h3 className="text-lg font-bold text-[#0F172A]">
                Resume Saved to Database &amp; Categorized!
              </h3>
              <p className="text-sm text-[#475569]">
                Your resume is now stored in the <strong>Resume Database</strong> and categorized
                under <strong className="text-[#2563EB]">{prediction.predictedCategory}</strong> (
                {prediction.confidencePercent}% confidence).
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    navigate('participant-portal');
                  }}
                  className="rounded-xl bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Open My Candidate Portal
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-semibold text-[#0F172A]"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="mt-5 space-y-5">
              {/* Step 1: Insert Resume File */}
              <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border-2 border-dashed border-[#2563EB]/40 bg-[#EFF6FF]/40 p-5 sm:flex-row">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] text-white">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">
                      {fileName
                        ? `${fileName} (${fileSizeKB} KB)`
                        : '1. Insert Your Resume (PDF, DOC, DOCX, TXT)'}
                    </p>
                    <p className="text-xs text-[#475569]">
                      Max 5 MB • PDF, DOC, DOCX supported. Details are saved to Resumes Database.
                    </p>
                  </div>
                </div>
                <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#1D4ED8]">
                  <Upload className="h-4 w-4" />
                  {extracting ? 'Reading Resume...' : fileName ? 'Replace File' : 'Insert Resume'}
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.txt,.md"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>

              {uploadError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                  {uploadError}
                </div>
              )}

              {/* Step 2: Job They Want */}
              <div>
                <label className="block text-xs font-bold text-[#0F172A]">
                  2. What Job Do You Want? (Used to categorize your profile) *
                </label>
                <input
                  type="text"
                  required
                  value={desiredJobInput}
                  onChange={(e) => setDesiredJobInput(e.target.value)}
                  placeholder="e.g., Jeans Counter Salesman, Tally & GST Accountant, Chartered Accountant, Godown Keeper..."
                  className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Step 3: Read Resume Details */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-[#0F172A]">
                    3. Extracted Resume Details &amp; Experience *
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setDesiredJobInput('Tally Prime & GST Billing Accountant');
                        setResumeText(
                          '4 years experience in Tally Prime, GSTR-1, GSTR-3B, E-Way Bill generation, TDS deduction, party ledger reconciliation and Excel billing. Contact: +91 98230 45120'
                        );
                        if (!hasDialablePhone(phone)) {
                          setPhone('+91 98230 45120');
                          setPhoneExtractedFromResume(true);
                        }
                      }}
                      className="rounded-lg bg-[#EFF6FF] px-2.5 py-1 text-[10px] font-semibold text-[#2563EB] hover:bg-blue-100"
                    >
                      Try Tally/GST Sample
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDesiredJobInput('Wholesale Jeans Counter Salesman');
                        setResumeText(
                          '5 years wholesale jeans & denim market counter salesman on Laxmi Road. Expert in slim fit, cargo lots, wholesale party dealing, Hindi & Marathi.'
                        );
                      }}
                      className="rounded-lg bg-[#F0FDFA] px-2.5 py-1 text-[10px] font-semibold text-[#0D9488] hover:bg-teal-100"
                    >
                      Try Jeans Market Sample
                    </button>
                  </div>
                </div>
                <textarea
                  rows={3}
                  required
                  value={resumeText}
                  onChange={(e) => {
                    const next = e.target.value;
                    setResumeText(next);
                    const foundNumber = extractPhoneFromText(next);
                    if (foundNumber && !hasDialablePhone(phone)) {
                      setPhone(foundNumber);
                      setPhoneExtractedFromResume(true);
                    }
                  }}
                  placeholder="Resume text will appear here when inserted, or type/paste your skills, phone number and past work..."
                  className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Basic Contact Meta */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <label className="block text-xs font-semibold text-[#0F172A]">Phone / WA</label>
                    {phoneExtractedFromResume && (
                      <span className="text-[10px] font-bold text-[#166534]">
                        Found in CV
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setPhoneExtractedFromResume(false);
                    }}
                    className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A]">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A]">
                    Experience (Years)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    step={0.5}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {/* LIVE AI CATEGORIZATION & VACANCY DB MATCH */}
              {prediction && (
                <div className="rounded-2xl border border-[#2563EB]/25 bg-[#EFF6FF]/60 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BrainCircuit className="h-5 w-5 text-[#2563EB]" />
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                          Auto-Categorized Based on Job Wanted &amp; Resume
                        </p>
                        <h3 className="text-lg font-extrabold text-[#0F172A]">
                          {prediction.predictedCategory}
                        </h3>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#2563EB] px-3 py-1 text-xs font-bold text-white">
                      {prediction.confidencePercent}% Confidence
                    </span>
                  </div>

                  {/* Top 3 Category Probability Bars */}
                  <div className="mt-4 space-y-2">
                    {prediction.categoryScores.slice(0, 3).map((cs) => (
                      <div key={cs.category} className="text-xs">
                        <div className="flex justify-between font-medium text-[#0F172A]">
                          <span>{cs.category}</span>
                          <span className="font-mono-num font-bold text-[#0D9488]">
                            {cs.probability}%
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white">
                          <div
                            className="h-full rounded-full bg-[#2563EB]"
                            style={{ width: `${cs.probability}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {prediction.extractedSkills.length > 0 && (
                    <div className="mt-4">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                        Read Skills
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {prediction.extractedSkills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] ring-1 ring-[#E2E8F0]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-4 border-t border-[#CBD5E1]/70 pt-4">
                    <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0D9488]">
                      <Briefcase className="h-3.5 w-3.5" /> Matching Vacancies in Database
                    </p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {prediction.matchedVacancies.slice(0, 4).map((mv) => (
                        <div
                          key={mv.vacancyId}
                          className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="line-clamp-1 font-bold text-[#0F172A]">
                              {mv.vacancyTitle}
                            </span>
                            <span className="font-mono-num shrink-0 rounded bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#166534]">
                              {mv.matchPercent}% Fit
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#475569]">{mv.companyName}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-xs font-semibold text-[#475569]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!prediction}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0D9488] px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#0F766E] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Store in Resume Database &amp; Categorize
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
