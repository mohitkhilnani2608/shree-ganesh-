import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  ResumeCategoryModel,
  type ClassificationPrediction,
  type TrainedModelStats,
} from '../ml/resumeClassifier';
import {
  buildWhatsAppUrl,
  extractPhoneFromText,
  hasDialablePhone,
} from '../utils/whatsappTemplates';
import {
  checkRateLimit,
  generateIdempotencyKey,
  getWebhookCircuitStatus,
  preventDuplicateSubmit,
  readSessionUser,
  redactSensitiveData,
  resetRateLimit,
  resilientPostWithBackoff,
  sanitizeText,
  sanitizeUrl,
  writeSessionUser,
  type CircuitState,
} from '../utils/security';
import { syncLoginToFirestore } from '../services/authService';
import {
  OWNER_ACCOUNT,
  SEED_APPOINTMENTS,
  SEED_AUTOMATION_CONFIG,
  SEED_AUTOMATION_LOGS,
  SEED_CANDIDATE_ACCOUNTS,
  SEED_CLIENTS,
  SEED_MESSAGES,
  SEED_OWNER_AUTH,
  SEED_PARTICIPANTS,
  SEED_THREADS,
  SEED_VACANCIES,
} from '../data/seedData';
import type {
  AppPage,
  ApplicationStatus,
  Appointment,
  AppointmentStatus,
  AuthUser,
  AutomationConfig,
  AutomationLog,
  CandidateAuthAccount,
  ChatMessage,
  ChatThread,
  ClientAccount,
  DeadLetterEvent,
  JobApplication,
  JobCategory,
  JobReport,
  OwnerAuthAccount,
  Participant,
  ParticipantStatus,
  ResumeDatabaseEntry,
  UserRole,
  Vacancy,
  VacancyBanner,
  VacancyStatus,
} from '../types';

interface AppState {
  currentUser: AuthUser | null;
  currentPage: AppPage;
  ownerAccount: OwnerAuthAccount;
  candidateAccounts: CandidateAuthAccount[];
  clients: ClientAccount[];
  participants: Participant[];
  resumes: ResumeDatabaseEntry[];
  vacancies: Vacancy[];
  jobApplications: JobApplication[];
  jobReports: JobReport[];
  appointments: Appointment[];
  threads: ChatThread[];
  messages: ChatMessage[];
  automationConfig: AutomationConfig;
  automationLogs: AutomationLog[];
  deadLetterQueue: DeadLetterEvent[];
}

interface NewSurveyInput {
  fullName: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  dateOfBirth?: string;
  fullAddress: string;
  city: string;
  education: string;
  experienceYears: number;
  currentRole: string;
  desiredJobRole: string;
  category: Participant['category'];
  skills: string[];
  expectedSalaryLPA: number;
  noticePeriod: Participant['noticePeriod'];
  workModePreference: Participant['workModePreference'];
  careerGoalNote: string;
  resumeFileName: string;
  resumeFileSizeKB: number;
  resumeSummaryText: string;
}

export interface NewClientInput {
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  industry: ClientAccount['industry'];
  city: string;
  notes?: string;
  website?: string;
  description?: string;
  logoText?: string;
}

interface NewVacancyInput {
  title: string;
  companyName: string;
  clientEmail: string;
  category: Vacancy['category'];
  location: string;
  workMode: Vacancy['workMode'];
  employmentType: Vacancy['employmentType'];
  experienceMin: number;
  experienceMax: number;
  salaryRangeLPA: string;
  openingsCount: number;
  skillsRequired: string[];
  description: string;
  postedBy: 'Owner' | 'Client';
  urgency: Vacancy['urgency'];
  ownerNotes?: string;
  banner?: VacancyBanner;
}

interface NewAppointmentInput {
  participantId: string;
  participantName: string;
  participantEmail: string;
  vacancyId?: string;
  vacancyTitle?: string;
  requestedBy: 'Participant' | 'Owner' | 'Client';
  preferredDate: string;
  preferredTime: string;
  mode: Appointment['mode'];
  purpose: string;
}

interface AuthResult {
  ok: boolean;
  error?: string;
}

interface CategorizedResumeSaveInput {
  fileName: string;
  fileSizeKB: number;
  resumeText: string;
  desiredJobInput: string;
  phone?: string;
  city?: string;
  experienceYears?: number;
  prediction: ClassificationPrediction;
}

interface AppContextValue extends AppState {
  websiteAlert: { title: string; subtitle: string; tone?: 'success' | 'danger' | 'warning' } | null;
  showWebsiteAlert: (
    title: string,
    subtitle: string,
    tone?: 'success' | 'danger' | 'warning'
  ) => void;
  clearWebsiteAlert: () => void;
  resumeUploadModalOpen: boolean;
  setResumeUploadModalOpen: (open: boolean) => void;
  pendingUploadAfterAuth: boolean;
  setPendingUploadAfterAuth: (pending: boolean) => void;
  resumeModelStats: TrainedModelStats;
  retrainResumeModel: () => TrainedModelStats;
  classifyResumeText: (text: string) => ClassificationPrediction;
  saveCategorizedResumeCandidate: (input: CategorizedResumeSaveInput) => Participant | null;
  navigate: (page: AppPage) => void;
  loginWithGmail: (
    email: string,
    name: string,
    role: UserRole,
    companyName?: string,
    phone?: string,
    verificationMeta?: {
      authProvider?: AuthUser['authProvider'];
      emailVerified?: boolean;
      phoneVerified?: boolean;
    }
  ) => void;
  registerCandidateAccount: (
    fullName: string,
    email: string,
    phone: string,
    password: string
  ) => AuthResult;
  loginCandidateAccount: (email: string, password: string) => AuthResult;
  resetCandidatePassword: (
    email: string,
    phoneDigits: string,
    newPassword: string
  ) => AuthResult;
  loginOwnerWithCredentials: (
    email: string,
    password: string,
    securityPin: string
  ) => AuthResult;
  loginOwnerWithPin: (securityPin: string) => AuthResult;
  logout: () => void;
  addClient: (input: NewClientInput) => ClientAccount;
  upsertClientProfile: (input: NewClientInput) => ClientAccount;
  updateClientStatus: (clientId: string, status: ClientAccount['status']) => void;
  importClientsBulk: (items: NewClientInput[]) => { added: number; updated: number };
  importCandidatesBulk: (items: Participant[]) => { added: number; updated: number };
  submitParticipantSurvey: (data: NewSurveyInput) => Participant;
  updateParticipantStatus: (participantId: string, status: ParticipantStatus) => void;
  updateParticipantCategory: (participantId: string, category: JobCategory) => void;
  applyToVacancy: (participantId: string, vacancyId: string) => void;
  updateApplicationStatus: (applicationId: string, status: ApplicationStatus) => void;
  addVacancy: (input: NewVacancyInput) => Vacancy;
  updateVacancy: (vacancyId: string, updates: Partial<Vacancy>) => void;
  deleteVacancy: (vacancyId: string) => void;
  updateVacancyStatus: (vacancyId: string, status: VacancyStatus) => void;
  attachVacancyBanner: (vacancyId: string, banner: VacancyBanner) => void;
  reportJob: (vacancyId: string, reason: string, details: string) => void;
  requestAppointment: (input: NewAppointmentInput) => Appointment;
  updateAppointmentStatus: (
    appointmentId: string,
    status: AppointmentStatus,
    ownerNote?: string
  ) => void;
  ensureThreadForPeer: (
    peerRole: 'participant' | 'client',
    peerId: string,
    peerName: string,
    peerEmail: string,
    peerSubtitle: string
  ) => ChatThread;
  sendChatMessage: (threadId: string, text: string, overrideSender?: AuthUser) => void;
  markThreadReadByOwner: (threadId: string) => void;
  updateAutomationConfig: (config: Partial<AutomationConfig>) => void;
  triggerAutomationEvent: (
    workflowName: string,
    triggerEvent: string,
    target: string,
    payload?: Record<string, unknown>
  ) => void;
  sendWhatsAppViaBossGateway: (
    input: BossWhatsAppDispatchInput
  ) => Promise<BossWhatsAppDispatchResult>;
  circuitBreakerStatus: {
    state: CircuitState;
    consecutiveFailures: number;
    cooldownRemainingSec: number;
  };
  retryDeadLetterEvent: (eventId: string) => Promise<{ ok: boolean; error?: string }>;
  dismissDeadLetterEvent: (eventId: string) => void;
  hasRollbackSnapshot: boolean;
  exportDatabaseBackupJson: () => string;
  restoreDatabaseBackupJson: (rawJson: string) => { ok: boolean; error?: string };
  rollbackLastImport: () => { ok: boolean; error?: string };
  resetDemoData: () => void;
}

export interface BossWhatsAppDispatchInput {
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  toPhone: string;
  messageText: string;
  category?: JobCategory;
  templateId?: string;
  modeOverride?: AutomationConfig['whatsappDispatchMode'];
}

export interface BossWhatsAppDispatchResult {
  ok: boolean;
  mode: AutomationConfig['whatsappDispatchMode'];
  error?: string;
}

const STORAGE_KEY = 'rsg_placement_sunil_v10';
const ROLLBACK_KEY = 'rsg_db_rollback_v1';

const SEED_JOB_APPLICATIONS: JobApplication[] = SEED_PARTICIPANTS.flatMap((p) =>
  p.appliedVacancyIds.map((vid) => ({
    id: `app-${p.id}-${vid}`,
    vacancyId: vid,
    candidateId: p.id,
    candidateName: p.fullName,
    candidateEmail: p.email,
    candidatePhone: p.phone,
    resumeFileName: p.resume.fileName,
    appliedAt: p.surveyCompletedAt,
    status: p.status === 'Placed' ? 'Placed' : 'Applied',
  }))
);

const SEED_RESUMES_DB: ResumeDatabaseEntry[] = SEED_PARTICIPANTS.map((p) => ({
  id: `res-${p.id}`,
  candidateId: p.id,
  candidateName: p.fullName,
  candidateEmail: p.email,
  candidatePhone: p.whatsappNumber || p.phone,
  fileName: p.resume.fileName,
  fileSizeKB: p.resume.fileSizeKB,
  rawText: hasDialablePhone(p.phone)
    ? `${p.resume.summaryText}\nMobile: ${p.phone}`
    : p.resume.summaryText,
  desiredJobInput: p.desiredJobRole,
  predictedCategory: p.category,
  confidencePercent: 94,
  extractedSkills: p.skills,
  matchedVacancyIds: p.appliedVacancyIds,
  uploadedAt: p.resume.uploadedAt,
}));

const isOwnerLoginUrl = () => {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hash === '#owner-login' ||
    window.location.pathname.toLowerCase().endsWith('/owner-login')
  );
};

const getInitialState = (): AppState => {
  const wantsOwnerLogin = isOwnerLoginUrl();
  const sessionUser = readSessionUser<AuthUser>();

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (
        parsed &&
        Array.isArray(parsed.participants) &&
        Array.isArray(parsed.vacancies) &&
        Array.isArray(parsed.clients) &&
        Array.isArray(parsed.candidateAccounts) &&
        Array.isArray(parsed.resumes)
      ) {
        const activeUser = sessionUser || parsed.currentUser || null;
        let resolvedPage = parsed.currentPage;
        if (wantsOwnerLogin) {
          resolvedPage = activeUser?.role === 'owner' ? 'owner-dashboard' : 'owner-login';
        } else if (resolvedPage === 'owner-dashboard' && activeUser?.role !== 'owner') {
          resolvedPage = 'home';
        }
        return {
          ...parsed,
          currentUser: activeUser,
          ownerAccount: SEED_OWNER_AUTH,
          automationConfig: {
            ...SEED_AUTOMATION_CONFIG,
            ...(parsed.automationConfig || {}),
            ownerWhatsApp:
              parsed.automationConfig?.ownerWhatsApp || SEED_AUTOMATION_CONFIG.ownerWhatsApp,
            whatsappDispatchMode:
              parsed.automationConfig?.whatsappDispatchMode ||
              SEED_AUTOMATION_CONFIG.whatsappDispatchMode,
          },
          jobApplications: Array.isArray(parsed.jobApplications)
            ? parsed.jobApplications
            : SEED_JOB_APPLICATIONS,
          jobReports: Array.isArray(parsed.jobReports) ? parsed.jobReports : [],
          deadLetterQueue: Array.isArray(parsed.deadLetterQueue) ? parsed.deadLetterQueue : [],
          currentPage: resolvedPage,
        };
      }
    }
  } catch {
    // ignore storage corruption
  }

  return {
    currentUser: sessionUser,
    currentPage: wantsOwnerLogin
      ? sessionUser?.role === 'owner'
        ? 'owner-dashboard'
        : 'owner-login'
      : 'home',
    ownerAccount: SEED_OWNER_AUTH,
    candidateAccounts: SEED_CANDIDATE_ACCOUNTS,
    clients: SEED_CLIENTS,
    participants: SEED_PARTICIPANTS,
    resumes: SEED_RESUMES_DB,
    vacancies: SEED_VACANCIES,
    jobApplications: SEED_JOB_APPLICATIONS,
    jobReports: [],
    appointments: SEED_APPOINTMENTS,
    threads: SEED_THREADS,
    messages: SEED_MESSAGES,
    automationConfig: SEED_AUTOMATION_CONFIG,
    automationLogs: SEED_AUTOMATION_LOGS,
    deadLetterQueue: [],
  };
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(getInitialState);
  const [resumeUploadModalOpen, setResumeUploadModalOpen] = useState(false);
  const [pendingUploadAfterAuth, setPendingUploadAfterAuth] = useState(false);
  const [websiteAlert, setWebsiteAlert] = useState<{
    title: string;
    subtitle: string;
    tone?: 'success' | 'danger' | 'warning';
  } | null>(null);
  const [hasRollbackSnapshot, setHasRollbackSnapshot] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(localStorage.getItem(ROLLBACK_KEY));
  });
  const [, setLastRetrainedAt] = useState<string>('');

  const trainedModel = useMemo(
    () => new ResumeCategoryModel(state.vacancies),
    [state.vacancies]
  );
  const resumeModelStats = useMemo(() => trainedModel.getStats(), [trainedModel]);

  const showWebsiteAlert = (
    title: string,
    subtitle: string,
    tone: 'success' | 'danger' | 'warning' = 'success'
  ) => {
    setWebsiteAlert({ title, subtitle, tone });
  };

  const clearWebsiteAlert = () => {
    setWebsiteAlert(null);
  };

  const retrainResumeModel = (): TrainedModelStats => {
    trainedModel.train(state.vacancies);
    setLastRetrainedAt(new Date().toISOString());
    return trainedModel.getStats();
  };

  const classifyResumeText = (text: string): ClassificationPrediction => {
    return trainedModel.predictAndMatch(text, state.vacancies);
  };

  useEffect(() => {
    try {
      // Keep active auth session in sessionStorage only
      writeSessionUser(state.currentUser);
      // Do NOT persist full agency DB into browser localStorage for public/preview visitors
      if (state.currentUser?.role === 'owner') {
        const { currentUser: _omitUser, ownerAccount: _omitOwner, ...persistedDb } = state;
        void _omitUser;
        void _omitOwner;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(persistedDb));
      }
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // Listen for direct navigation to #owner-login
  useEffect(() => {
    const onHashChange = () => {
      if (isOwnerLoginUrl()) {
        setState((prev) => ({
          ...prev,
          currentPage: prev.currentUser?.role === 'owner' ? 'owner-dashboard' : 'owner-login',
        }));
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (page: AppPage) => {
    // Guard owner-dashboard strictly behind owner session
    if (page === 'owner-dashboard' && state.currentUser?.role !== 'owner') {
      setState((prev) => ({ ...prev, currentPage: 'home' }));
      return;
    }
    setState((prev) => ({ ...prev, currentPage: page }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const makeInitials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
  };

  const loginWithGmail = (
    email: string,
    name: string,
    role: UserRole,
    companyName?: string,
    phone?: string,
    verificationMeta?: {
      authProvider?: AuthUser['authProvider'];
      emailVerified?: boolean;
      phoneVerified?: boolean;
    }
  ) => {
    if (role === 'owner') {
      return; // Owner must authenticate exclusively via loginOwnerWithCredentials
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    const now = new Date().toISOString();
    let userId = `${role}-${Date.now()}`;

    if (role === 'participant') {
      const existing = state.participants.find((p) => p.email.toLowerCase() === cleanEmail);
      if (existing) userId = existing.id;
    } else if (role === 'client') {
      const existingClient = state.clients.find((c) => c.email.toLowerCase() === cleanEmail);
      userId = existingClient ? existingClient.id : `client-${Date.now()}`;
    }

    const resolvedProvider = verificationMeta?.authProvider || 'google';
    const user: AuthUser = {
      id: userId,
      name: cleanName,
      email: cleanEmail,
      phone: phone?.trim() || undefined,
      role,
      companyName: companyName?.trim() || undefined,
      avatarInitials: makeInitials(cleanName),
      authProvider: resolvedProvider,
      emailVerified: verificationMeta?.emailVerified ?? true,
      phoneVerified: verificationMeta?.phoneVerified ?? false,
      verifiedAt: now,
    };

    setState((prev) => {
      const existingAcc = prev.candidateAccounts.some(
        (c) => c.email.toLowerCase() === cleanEmail
      );
      const safeProvider: CandidateAuthAccount['authProvider'] =
        resolvedProvider === 'owner' ? 'google' : resolvedProvider;
      const nextAccounts = existingAcc
        ? prev.candidateAccounts.map((c) =>
            c.email.toLowerCase() === cleanEmail
              ? {
                  ...c,
                  phone: phone?.trim() || c.phone,
                  authProvider: safeProvider,
                  emailVerified: verificationMeta?.emailVerified ?? c.emailVerified,
                  phoneVerified: verificationMeta?.phoneVerified ?? c.phoneVerified,
                  lastLoginAt: now,
                }
              : c
          )
        : [
            {
              id: `cand-acc-${Date.now().toString().slice(-4)}`,
              fullName: cleanName,
              email: cleanEmail,
              phone: phone?.trim() || 'Google OAuth',
              password: 'OAuthVerified',
              authProvider: safeProvider,
              emailVerified: verificationMeta?.emailVerified ?? true,
              phoneVerified: verificationMeta?.phoneVerified ?? false,
              createdAt: now.slice(0, 10),
              lastLoginAt: now,
              status: 'Active' as const,
            },
            ...prev.candidateAccounts,
          ];

      return {
        ...prev,
        candidateAccounts: nextAccounts,
        currentUser: user,
        // Let the visitor explore the website freely first instead of forcing any form!
        currentPage: 'home',
      };
    });

    void syncLoginToFirestore({
      fullName: cleanName,
      email: cleanEmail,
      phone: phone?.trim() || 'Google OAuth',
      role,
      authProvider: resolvedProvider,
      lastLoginAt: now,
    });

    triggerAutomationEvent(
      'Google OAuth Sign-In → Database',
      `Saved ${cleanName} (${cleanEmail})`,
      'Candidate Auth Database',
      { fullName: cleanName, email: cleanEmail, role, authProvider: resolvedProvider, verifiedAt: now }
    );

    if (pendingUploadAfterAuth) {
      setResumeUploadModalOpen(true);
      setPendingUploadAfterAuth(false);
    } else {
      showWebsiteAlert(
        `Welcome, ${cleanName}!`,
        `Signed in (${cleanEmail}). Browse the website freely — open "Candidate Form", "Upload Resume", or "Post a Job (Client)" whenever you are ready.`
      );
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const registerCandidateAccount = (
    fullName: string,
    email: string,
    phone: string,
    password: string
  ): AuthResult => {
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(cleanEmail)) {
      return { ok: false, error: 'Please register with a valid @gmail.com address.' };
    }
    if (password.trim().length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }

    const exists = state.candidateAccounts.some((c) => c.email.toLowerCase() === cleanEmail);
    if (exists) {
      return {
        ok: false,
        error: 'An account with this Gmail already exists in the Candidate Database. Please sign in.',
      };
    }

    const now = new Date().toISOString();
    const newAccount: CandidateAuthAccount = {
      id: `cand-acc-${Date.now().toString().slice(-4)}`,
      fullName: fullName.trim(),
      email: cleanEmail,
      phone: phone.trim(),
      password: password.trim(),
      createdAt: now.slice(0, 10),
      lastLoginAt: now,
      status: 'Active',
    };

    const existingParticipant = state.participants.find(
      (p) => p.email.toLowerCase() === cleanEmail
    );

    const authUser: AuthUser = {
      id: existingParticipant?.id || newAccount.id,
      name: newAccount.fullName,
      email: newAccount.email,
      role: 'participant',
      avatarInitials: makeInitials(newAccount.fullName),
      verifiedAt: now,
    };

    setState((prev) => ({
      ...prev,
      candidateAccounts: [newAccount, ...prev.candidateAccounts],
      currentUser: authUser,
      currentPage: 'home',
    }));
    if (pendingUploadAfterAuth) {
      setResumeUploadModalOpen(true);
      setPendingUploadAfterAuth(false);
    } else {
      showWebsiteAlert(
        `Welcome, ${newAccount.fullName}!`,
        `Signed in (${newAccount.email}). Explore jobs freely — open "Candidate Form", "Upload Resume", or "Post a Job (Client)" whenever ready.`
      );
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return { ok: true };
  };

  const loginCandidateAccount = (email: string, password: string): AuthResult => {
    const cleanEmail = email.trim().toLowerCase();
    const account = state.candidateAccounts.find((c) => c.email.toLowerCase() === cleanEmail);

    if (!account) {
      return {
        ok: false,
        error: 'No Candidate account found for this Gmail. Please create a Candidate account first.',
      };
    }
    if (account.status !== 'Active') {
      return { ok: false, error: 'This candidate account is suspended. Contact placement desk.' };
    }
    if (account.password !== password.trim()) {
      return { ok: false, error: 'Incorrect password for this Candidate Gmail account.' };
    }

    const now = new Date().toISOString();
    const existingParticipant = state.participants.find(
      (p) => p.email.toLowerCase() === cleanEmail
    );

    const authUser: AuthUser = {
      id: existingParticipant?.id || account.id,
      name: existingParticipant?.fullName || account.fullName,
      email: account.email,
      role: 'participant',
      avatarInitials: makeInitials(account.fullName),
      verifiedAt: now,
    };

    setState((prev) => ({
      ...prev,
      candidateAccounts: prev.candidateAccounts.map((c) =>
        c.id === account.id ? { ...c, lastLoginAt: now } : c
      ),
      currentUser: authUser,
      currentPage: 'home',
    }));
    if (pendingUploadAfterAuth) {
      setResumeUploadModalOpen(true);
      setPendingUploadAfterAuth(false);
    } else {
      showWebsiteAlert(
        `Welcome back, ${authUser.name}!`,
        `Signed in (${authUser.email}). Browse jobs freely or open Candidate Form / Post a Job anytime.`
      );
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return { ok: true };
  };

  const resetCandidatePassword = (
    email: string,
    phoneDigits: string,
    newPassword: string
  ): AuthResult => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhoneLast4 = phoneDigits.replace(/\D/g, '').slice(-4);
    const cleanNewPass = newPassword.trim();

    if (cleanNewPass.length < 6) {
      return { ok: false, error: 'New password must be at least 6 characters.' };
    }

    const account = state.candidateAccounts.find((c) => c.email.toLowerCase() === cleanEmail);
    if (!account) {
      return { ok: false, error: 'No registered account found for that email.' };
    }

    const savedDigits = account.phone.replace(/\D/g, '');
    if (savedDigits.length >= 4 && cleanPhoneLast4 !== savedDigits.slice(-4)) {
      return {
        ok: false,
        error: 'Phone verification failed. Enter the last 4 digits of your registered mobile.',
      };
    }

    setState((prev) => ({
      ...prev,
      candidateAccounts: prev.candidateAccounts.map((c) =>
        c.id === account.id ? { ...c, password: cleanNewPass } : c
      ),
    }));
    showWebsiteAlert(
      'Password Reset Complete!',
      `Your password for ${cleanEmail} has been updated. You can now sign in.`
    );
    return { ok: true };
  };

  const loginOwnerWithCredentials = (
    email: string,
    password: string,
    securityPin: string
  ): AuthResult => {
    const rate = checkRateLimit('owner_login', 5, 60_000);
    if (!rate.allowed) {
      return {
        ok: false,
        error: `Too many failed attempts. Try again in ${rate.retryAfterSec}s.`,
      };
    }

    const cleanEmail = email.trim().toLowerCase();
    if (
      cleanEmail !== state.ownerAccount.email.toLowerCase() ||
      password.trim() !== state.ownerAccount.password ||
      securityPin.trim() !== state.ownerAccount.securityPin
    ) {
      return { ok: false, error: 'Invalid Owner credentials. Access denied.' };
    }

    resetRateLimit('owner_login');
    const now = new Date().toISOString();
    const authUser: AuthUser = {
      ...OWNER_ACCOUNT,
      verifiedAt: now,
    };

    setState((prev) => ({
      ...prev,
      ownerAccount: { ...prev.ownerAccount, lastLoginAt: now },
      currentUser: authUser,
      currentPage: 'owner-dashboard',
    }));
    if (typeof window !== 'undefined' && window.location.hash === '#owner-login') {
      window.history.replaceState(null, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return { ok: true };
  };

  const loginOwnerWithPin = (securityPin: string): AuthResult => {
    const rate = checkRateLimit('owner_login', 5, 60_000);
    if (!rate.allowed) {
      return {
        ok: false,
        error: `Too many failed attempts. Try again in ${rate.retryAfterSec}s.`,
      };
    }

    const cleanPin = securityPin.trim();
    const matchesPin = cleanPin === state.ownerAccount.securityPin;
    const matchesStrongPass = cleanPin === state.ownerAccount.password;
    if (!matchesPin && !matchesStrongPass) {
      return { ok: false, error: 'Invalid Owner credentials. Access denied.' };
    }

    resetRateLimit('owner_login');
    const now = new Date().toISOString();
    const authUser: AuthUser = {
      ...OWNER_ACCOUNT,
      verifiedAt: now,
    };

    setState((prev) => ({
      ...prev,
      ownerAccount: { ...prev.ownerAccount, lastLoginAt: now },
      currentUser: authUser,
      currentPage: 'owner-dashboard',
    }));
    if (typeof window !== 'undefined' && window.location.hash === '#owner-login') {
      window.history.replaceState(null, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return { ok: true };
  };

  const logout = () => {
    writeSessionUser(null);
    if (typeof window !== 'undefined') {
      if (window.location.hash === '#owner-login') {
        window.history.replaceState(null, '', '/');
      } else if (window.location.pathname.toLowerCase().endsWith('/owner-login')) {
        window.history.replaceState(null, '', '/');
      }
    }
    setState((prev) => ({
      ...prev,
      currentUser: null,
      currentPage: 'home',
    }));
  };

  const triggerAutomationEvent = (
    workflowName: string,
    triggerEvent: string,
    target: string,
    payload?: Record<string, unknown>
  ) => {
    const isCustomWebhook =
      state.automationConfig.n8nWebhookBaseUrl &&
      !state.automationConfig.n8nWebhookBaseUrl.includes('n8n.rshreeganesh.in');

    const logId = `alog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const logItem: AutomationLog = {
      id: logId,
      workflowName,
      triggerEvent,
      target,
      status: isCustomWebhook ? 'Dispatched' : 'Simulated (Ready for n8n)',
      timestamp: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      automationLogs: [logItem, ...prev.automationLogs].slice(0, 25),
    }));

    if (isCustomWebhook && payload) {
      const endpointUrl = `${state.automationConfig.n8nWebhookBaseUrl.replace(/\/$/, '')}/rsg-event`;
      const safePayload = redactSensitiveData(payload) as Record<string, unknown>;
      const idempotencyKey = generateIdempotencyKey('evt');

      void resilientPostWithBackoff({
        url: endpointUrl,
        body: { workflowName, triggerEvent, target, payload: safePayload },
        idempotencyKey,
        timeoutMs: 8000,
        maxRetries: 2,
      }).then((res) => {
        if (!res.ok) {
          const dlqEntry: DeadLetterEvent = {
            id: `dlq-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            workflowName,
            endpointUrl,
            idempotencyKey,
            payload: { workflowName, triggerEvent, target, payload: safePayload },
            errorReason: res.error,
            attempts: res.attempts,
            failedAt: new Date().toISOString(),
          };
          setState((prev) => ({
            ...prev,
            deadLetterQueue: [dlqEntry, ...prev.deadLetterQueue].slice(0, 30),
            automationLogs: prev.automationLogs.map((l) =>
              l.id === logId ? { ...l, status: 'Queued in DLQ' } : l
            ),
          }));
        }
      });
    }
  };

  const addClient = (input: NewClientInput): ClientAccount => {
    const newClient: ClientAccount = {
      id: `cli-${Date.now().toString().slice(-4)}`,
      companyName: input.companyName.trim(),
      contactPerson: input.contactPerson.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      whatsappNumber: input.whatsappNumber.trim() || input.phone.trim(),
      industry: input.industry,
      city: input.city.trim(),
      status: 'Active',
      addedAt: new Date().toISOString().slice(0, 10),
      notes: input.notes ? sanitizeText(input.notes, 400) : undefined,
      website: input.website ? sanitizeUrl(input.website) : undefined,
      description: input.description ? sanitizeText(input.description, 800) : undefined,
      logoText:
        input.logoText?.trim() ||
        input.companyName
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || '')
          .join(''),
    };

    setState((prev) => ({
      ...prev,
      clients: [newClient, ...prev.clients],
    }));
    return newClient;
  };

  const upsertClientProfile = (input: NewClientInput): ClientAccount => {
    const cleanEmail = input.email.trim().toLowerCase();
    const isOwner = state.currentUser?.role === 'owner';
    const callerEmail = state.currentUser?.email.toLowerCase() || '';
    const existing = state.clients.find(
      (c) =>
        (cleanEmail && c.email.toLowerCase() === cleanEmail) ||
        c.companyName.trim().toLowerCase() === input.companyName.trim().toLowerCase()
    );
    if (!existing) {
      return addClient(input);
    }
    // BOLA guard: non-owner visitors cannot overwrite another employer's existing profile
    if (!isOwner && (!callerEmail || existing.email.toLowerCase() !== callerEmail)) {
      return existing;
    }
    const updated: ClientAccount = {
      ...existing,
      ...input,
      email: cleanEmail || existing.email,
      website: (input.website ? sanitizeUrl(input.website) : undefined) || existing.website,
      description:
        (input.description ? sanitizeText(input.description, 800) : undefined) ||
        existing.description,
      logoText: input.logoText?.trim() || existing.logoText,
    };
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => (c.id === existing.id ? updated : c)),
    }));
    return updated;
  };

  const updateClientStatus = (clientId: string, status: ClientAccount['status']) => {
    if (state.currentUser?.role !== 'owner') return;
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => (c.id === clientId ? { ...c, status } : c)),
    }));
  };

  const importClientsBulk = (items: NewClientInput[]): { added: number; updated: number } => {
    if (state.currentUser?.role !== 'owner') return { added: 0, updated: 0 };
    const today = new Date().toISOString().slice(0, 10);
    let added = 0;
    let updated = 0;

    setState((prev) => {
      try {
        localStorage.setItem(
          ROLLBACK_KEY,
          JSON.stringify({
            savedAt: new Date().toISOString(),
            clients: prev.clients,
            participants: prev.participants,
            resumes: prev.resumes,
          })
        );
        setHasRollbackSnapshot(true);
      } catch {
        // ignore quota errors
      }
      const nextClients = [...prev.clients];
      items.forEach((item, idx) => {
        const cleanEmail = item.email.trim().toLowerCase();
        const cleanCompany = item.companyName.trim().toLowerCase();
        const cleanPhone = item.phone.replace(/\D/g, '').slice(-10);

        const matchIdx = nextClients.findIndex(
          (c) =>
            (cleanEmail && c.email.toLowerCase() === cleanEmail) ||
            (c.companyName.trim().toLowerCase() === cleanCompany &&
              cleanPhone.length >= 8 &&
              c.phone.replace(/\D/g, '').endsWith(cleanPhone))
        );

        const record: ClientAccount = {
          id: matchIdx >= 0 ? nextClients[matchIdx].id : `cli-xls-${Date.now()}-${idx}`,
          companyName: item.companyName.trim(),
          contactPerson: item.contactPerson.trim() || 'Shop Owner / Manager',
          email: cleanEmail || `client.${Date.now()}.${idx}@rsg.local`,
          phone: item.phone.trim() || 'Not Provided',
          whatsappNumber: item.whatsappNumber.trim() || item.phone.trim() || 'Not Provided',
          industry: item.industry,
          city: item.city.trim() || 'Pune',
          status: 'Active',
          addedAt: matchIdx >= 0 ? nextClients[matchIdx].addedAt : today,
          notes: item.notes?.trim() || 'Imported from Excel sheet',
        };

        if (matchIdx >= 0) {
          nextClients[matchIdx] = record;
          updated += 1;
        } else {
          nextClients.unshift(record);
          added += 1;
        }
      });

      return { ...prev, clients: nextClients };
    });

    return { added, updated };
  };

  const importCandidatesBulk = (items: Participant[]): { added: number; updated: number } => {
    if (state.currentUser?.role !== 'owner') return { added: 0, updated: 0 };
    let added = 0;
    let updated = 0;

    setState((prev) => {
      try {
        localStorage.setItem(
          ROLLBACK_KEY,
          JSON.stringify({
            savedAt: new Date().toISOString(),
            clients: prev.clients,
            participants: prev.participants,
            resumes: prev.resumes,
          })
        );
        setHasRollbackSnapshot(true);
      } catch {
        // ignore quota errors
      }
      const nextParticipants = [...prev.participants];
      items.forEach((item) => {
        const cleanEmail = item.email.trim().toLowerCase();
        const cleanPhone = item.phone.replace(/\D/g, '').slice(-10);

        const matchIdx = nextParticipants.findIndex(
          (p) =>
            (cleanEmail && !cleanEmail.endsWith('@rsg.local') && p.email.toLowerCase() === cleanEmail) ||
            (cleanPhone.length >= 8 && p.phone.replace(/\D/g, '').endsWith(cleanPhone))
        );

        if (matchIdx >= 0) {
          nextParticipants[matchIdx] = {
            ...nextParticipants[matchIdx],
            ...item,
            id: nextParticipants[matchIdx].id,
          };
          updated += 1;
        } else {
          nextParticipants.unshift(item);
          added += 1;
        }
      });

      return { ...prev, participants: nextParticipants };
    });

    return { added, updated };
  };

  const submitParticipantSurvey = (data: NewSurveyInput): Participant => {
    const existingIndex = state.participants.findIndex(
      (p) => p.email.toLowerCase() === data.email.trim().toLowerCase()
    );
    const today = new Date().toISOString().slice(0, 10);

    const participantRecord: Participant = {
      id:
        existingIndex >= 0
          ? state.participants[existingIndex].id
          : state.currentUser?.id || `part-${Date.now()}`,
      fullName: data.fullName.trim(),
      email: data.email.trim().toLowerCase(),
      phone: data.phone.trim(),
      whatsappNumber: data.whatsappNumber.trim() || data.phone.trim(),
      dateOfBirth: data.dateOfBirth?.trim(),
      fullAddress: data.fullAddress.trim(),
      city: data.city.trim(),
      education: data.education.trim(),
      experienceYears: Number(data.experienceYears),
      currentRole: data.currentRole.trim(),
      desiredJobRole: data.desiredJobRole.trim(),
      category: data.category,
      skills: data.skills,
      expectedSalaryLPA: Number(data.expectedSalaryLPA),
      noticePeriod: data.noticePeriod,
      workModePreference: data.workModePreference,
      status: existingIndex >= 0 ? state.participants[existingIndex].status : 'New Survey',
      surveyCompletedAt: today,
      careerGoalNote: data.careerGoalNote.trim(),
      resume: {
        fileName: data.resumeFileName,
        fileSizeKB: data.resumeFileSizeKB,
        uploadedAt: today,
        summaryText: data.resumeSummaryText.trim(),
      },
      appliedVacancyIds:
        existingIndex >= 0 ? state.participants[existingIndex].appliedVacancyIds : [],
    };

    setState((prev) => {
      const nextParticipants = [...prev.participants];
      if (existingIndex >= 0) {
        nextParticipants[existingIndex] = participantRecord;
      } else {
        nextParticipants.unshift(participantRecord);
      }

      const nextUser =
        prev.currentUser && prev.currentUser.email.toLowerCase() === participantRecord.email
          ? { ...prev.currentUser, id: participantRecord.id, name: participantRecord.fullName }
          : prev.currentUser;

      return {
        ...prev,
        currentUser: nextUser,
        participants: nextParticipants,
      };
    });

    if (state.automationConfig.autoNotifyWhatsAppOnCandidate) {
      triggerAutomationEvent(
        '01 • Candidate Intake → DB + Owner WhatsApp',
        `New Candidate Data Stored (${participantRecord.fullName})`,
        `Sunil Khilnani WhatsApp (${state.automationConfig.ownerWhatsApp})`,
        { participant: participantRecord }
      );
    }

    return participantRecord;
  };

  const updateParticipantStatus = (participantId: string, status: ParticipantStatus) => {
    if (state.currentUser?.role !== 'owner') return;
    setState((prev) => ({
      ...prev,
      participants: prev.participants.map((p) =>
        p.id === participantId ? { ...p, status } : p
      ),
    }));
  };

  const updateParticipantCategory = (participantId: string, category: JobCategory) => {
    if (state.currentUser?.role !== 'owner') return;
    setState((prev) => ({
      ...prev,
      participants: prev.participants.map((p) =>
        p.id === participantId ? { ...p, category } : p
      ),
    }));
  };

  const applyToVacancy = (participantId: string, vacancyId: string) => {
    if (!state.currentUser) return;
    if (!preventDuplicateSubmit(`apply_${participantId}_${vacancyId}`, 1500)) {
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => {
      const vacancy = prev.vacancies.find((v) => v.id === vacancyId);
      if (!vacancy || vacancy.status !== 'Open' || vacancy.openingsCount < 1) {
        return prev;
      }
      const candidate = prev.participants.find((p) => p.id === participantId);
      if (
        prev.currentUser?.role !== 'owner' &&
        (!candidate || candidate.email.toLowerCase() !== prev.currentUser?.email.toLowerCase())
      ) {
        return prev;
      }
      const alreadyLogged = prev.jobApplications.some(
        (app) => app.candidateId === participantId && app.vacancyId === vacancyId
      );
      const nextApplications =
        !alreadyLogged && candidate
          ? [
              {
                id: `app-${Date.now().toString().slice(-5)}`,
                vacancyId,
                candidateId: candidate.id,
                candidateName: candidate.fullName,
                candidateEmail: candidate.email,
                candidatePhone: candidate.whatsappNumber || candidate.phone,
                resumeFileName: candidate.resume.fileName,
                appliedAt: today,
                status: 'Applied' as ApplicationStatus,
              },
              ...prev.jobApplications,
            ]
          : prev.jobApplications;

      return {
        ...prev,
        participants: prev.participants.map((p) =>
          p.id === participantId && !p.appliedVacancyIds.includes(vacancyId)
            ? { ...p, appliedVacancyIds: [...p.appliedVacancyIds, vacancyId] }
            : p
        ),
        jobApplications: nextApplications,
      };
    });
  };

  const updateApplicationStatus = (applicationId: string, status: ApplicationStatus) => {
    if (state.currentUser?.role !== 'owner') return;
    setState((prev) => ({
      ...prev,
      jobApplications: prev.jobApplications.map((a) =>
        a.id === applicationId ? { ...a, status } : a
      ),
    }));
  };

  const addVacancy = (input: NewVacancyInput): Vacancy => {
    const safeOpenings = Math.max(1, Number(input.openingsCount) || 1);
    const newVacancy: Vacancy = {
      id: `vac-${Date.now().toString().slice(-4)}`,
      ...input,
      title: sanitizeText(input.title, 140),
      companyName: sanitizeText(input.companyName, 140),
      description: sanitizeText(input.description, 1500),
      openingsCount: safeOpenings,
      status: input.postedBy === 'Client' ? 'Pending Owner Review' : 'Open',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setState((prev) => {
      const nextVacancies = [newVacancy, ...prev.vacancies];

      if (input.postedBy === 'Client') {
        const threadId = `thread-client-${input.clientEmail.toLowerCase()}`;
        const existingThread = prev.threads.find(
          (t) => t.peerEmail.toLowerCase() === input.clientEmail.toLowerCase()
        );
        const resolvedThreadId = existingThread ? existingThread.id : threadId;
        const now = new Date().toISOString();

        const nextThreads = existingThread
          ? prev.threads.map((t) =>
              t.id === existingThread.id ? { ...t, lastUpdated: now } : t
            )
          : [
              {
                id: resolvedThreadId,
                peerRole: 'client' as const,
                peerId: `client-${Date.now()}`,
                peerName: input.companyName,
                peerEmail: input.clientEmail.toLowerCase(),
                peerSubtitle: `Client Employer • ${input.companyName}`,
                lastUpdated: now,
              },
              ...prev.threads,
            ];

        const notifyMsg: ChatMessage = {
          id: `msg-${Date.now()}`,
          threadId: resolvedThreadId,
          senderRole: 'client',
          senderName: input.companyName,
          senderEmail: input.clientEmail.toLowerCase(),
          text: `New Vacancy Form Submitted for Sunil Khilnani Review: "${input.title}" (${input.openingsCount} openings, ${input.salaryRangeLPA}, ${input.location}). Urgency: ${input.urgency}.`,
          timestamp: now,
          readByOwner: false,
          readByPeer: true,
        };

        return {
          ...prev,
          vacancies: nextVacancies,
          threads: nextThreads,
          messages: [...prev.messages, notifyMsg],
        };
      }

      return { ...prev, vacancies: nextVacancies };
    });

    if (input.postedBy === 'Client' && state.automationConfig.autoNotifyWhatsAppOnClientVacancy) {
      triggerAutomationEvent(
        '02 • Client Vacancy → Gemini Banner + DB Queue',
        `Client Vacancy Form Submitted (${input.title})`,
        `Sunil Khilnani WhatsApp (${state.automationConfig.ownerWhatsApp})`,
        { vacancy: newVacancy }
      );
    }

    return newVacancy;
  };

  const updateVacancyStatus = (vacancyId: string, status: VacancyStatus) => {
    setState((prev) => {
      const isOwner = prev.currentUser?.role === 'owner';
      const callerEmail = prev.currentUser?.email.toLowerCase() || '';
      const target = prev.vacancies.find((v) => v.id === vacancyId);
      if (!target) return prev;
      if (!isOwner && (!callerEmail || target.clientEmail.toLowerCase() !== callerEmail)) {
        return prev;
      }
      return {
        ...prev,
        vacancies: prev.vacancies.map((v) => (v.id === vacancyId ? { ...v, status } : v)),
      };
    });
  };

  const updateVacancy = (vacancyId: string, updates: Partial<Vacancy>) => {
    if (state.currentUser?.role !== 'owner') return;
    setState((prev) => ({
      ...prev,
      vacancies: prev.vacancies.map((v) => (v.id === vacancyId ? { ...v, ...updates } : v)),
    }));
  };

  const deleteVacancy = (vacancyId: string) => {
    if (state.currentUser?.role !== 'owner') return;
    setState((prev) => ({
      ...prev,
      vacancies: prev.vacancies.filter((v) => v.id !== vacancyId),
      jobReports: prev.jobReports.filter((r) => r.vacancyId !== vacancyId),
    }));
  };

  const reportJob = (vacancyId: string, reason: string, details: string) => {
    const vac = state.vacancies.find((v) => v.id === vacancyId);
    if (!vac) return;
    const report: JobReport = {
      id: `rep-${Date.now().toString().slice(-5)}`,
      vacancyId: vac.id,
      vacancyTitle: vac.title,
      companyName: vac.companyName,
      reportedByEmail: state.currentUser?.email || 'anonymous-visitor',
      reason: reason.trim() || 'Suspicious / Inaccurate Details',
      details: details.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({
      ...prev,
      jobReports: [report, ...prev.jobReports],
    }));
    showWebsiteAlert(
      'Job Reported',
      `Thank you — "${vac.title}" has been flagged for Boss moderation review.`,
      'danger'
    );
  };

  const attachVacancyBanner = (vacancyId: string, banner: VacancyBanner) => {
    if (state.currentUser?.role !== 'owner') return;
    setState((prev) => ({
      ...prev,
      vacancies: prev.vacancies.map((v) => (v.id === vacancyId ? { ...v, banner } : v)),
    }));
  };

  const requestAppointment = (input: NewAppointmentInput): Appointment => {
    const apt: Appointment = {
      id: `apt-${Date.now().toString().slice(-4)}`,
      ...input,
      status: input.requestedBy === 'Owner' ? 'Confirmed' : 'Requested',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setState((prev) => ({
      ...prev,
      appointments: [apt, ...prev.appointments],
    }));

    return apt;
  };

  const updateAppointmentStatus = (
    appointmentId: string,
    status: AppointmentStatus,
    ownerNote?: string
  ) => {
    if (state.currentUser?.role !== 'owner') return;
    setState((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) =>
        a.id === appointmentId
          ? { ...a, status, ownerNote: ownerNote !== undefined ? ownerNote : a.ownerNote }
          : a
      ),
    }));
  };

  const ensureThreadForPeer = (
    peerRole: 'participant' | 'client',
    peerId: string,
    peerName: string,
    peerEmail: string,
    peerSubtitle: string
  ): ChatThread => {
    const existing = state.threads.find(
      (t) => t.peerEmail.toLowerCase() === peerEmail.toLowerCase() && t.peerRole === peerRole
    );
    if (existing) return existing;

    const newThread: ChatThread = {
      id: `thread-${peerRole}-${Date.now()}`,
      peerRole,
      peerId,
      peerName,
      peerEmail: peerEmail.toLowerCase(),
      peerSubtitle,
      lastUpdated: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      threads: [newThread, ...prev.threads],
    }));

    return newThread;
  };

  const sendChatMessage = (threadId: string, text: string, overrideSender?: AuthUser) => {
    const sender = overrideSender || state.currentUser;
    if (!sender || !text.trim()) return;
    const now = new Date().toISOString();

    const msg: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      threadId,
      senderRole: sender.role,
      senderName: sender.name,
      senderEmail: sender.email,
      text: text.trim(),
      timestamp: now,
      readByOwner: sender.role === 'owner',
      readByPeer: sender.role !== 'owner',
    };

    setState((prev) => ({
      ...prev,
      messages: [...prev.messages, msg],
      threads: prev.threads.map((t) => (t.id === threadId ? { ...t, lastUpdated: now } : t)),
    }));

    if (sender.role === 'participant') {
      triggerAutomationEvent(
        '03 • Candidate Vacancy Message → WhatsApp AI Agent',
        `Candidate Message from ${sender.name}`,
        `Sunil Khilnani WhatsApp (${state.automationConfig.ownerWhatsApp})`,
        { message: text.trim(), sender }
      );
    }
  };

  const markThreadReadByOwner = (threadId: string) => {
    if (state.currentUser?.role !== 'owner') return;
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        m.threadId === threadId ? { ...m, readByOwner: true } : m
      ),
    }));
  };

  const updateAutomationConfig = (config: Partial<AutomationConfig>) => {
    if (state.currentUser?.role !== 'owner') return;
    setState((prev) => ({
      ...prev,
      automationConfig: { ...prev.automationConfig, ...config },
    }));
  };

  const sendWhatsAppViaBossGateway = async (
    input: BossWhatsAppDispatchInput
  ): Promise<BossWhatsAppDispatchResult> => {
    if (state.currentUser?.role !== 'owner') {
      return {
        ok: false,
        mode: input.modeOverride || 'device_whatsapp_web',
        error: 'Unauthorized: Owner access required.',
      };
    }
    const bossPhone = state.automationConfig.ownerWhatsApp || '+91 93706 22591';
    const activeMode =
      input.modeOverride || state.automationConfig.whatsappDispatchMode || 'n8n_boss_api';

    if (activeMode === 'device_whatsapp_web') {
      const url = buildWhatsAppUrl(input.toPhone, input.messageText);
      window.open(url, '_blank', 'noopener,noreferrer');

      const thread = ensureThreadForPeer(
        'participant',
        input.candidateId,
        input.candidateName,
        input.candidateEmail,
        `Candidate • ${input.category || 'Applicant'} (${input.toPhone})`
      );
      sendChatMessage(
        thread.id,
        `[Boss Device WhatsApp (${bossPhone}) → ${input.toPhone}]\n${input.messageText}`,
        OWNER_ACCOUNT
      );
      triggerAutomationEvent(
        '05 • Boss Device WhatsApp Web',
        `Opened wa.me (${input.templateId || 'custom'}) for ${input.candidateName}`,
        `${bossPhone} → ${input.toPhone}`
      );
      return { ok: true, mode: 'device_whatsapp_web' };
    }

    const baseUrl = (state.automationConfig.n8nWebhookBaseUrl || '').trim();
    const isLiveWebhook = Boolean(baseUrl && !baseUrl.includes('n8n.rshreeganesh.in'));
    if (!isLiveWebhook) {
      return {
        ok: false,
        mode: 'n8n_boss_api',
        error:
          `Blocked opening browser wa.me so your developer WhatsApp is NOT used. To send directly from Boss Sunil Khilnani (${bossPhone}), enter your live n8n Webhook Base URL (with Workflow 05 imported) in WhatsApp & Auto-Sort — OR log into ${bossPhone} on WhatsApp Web and switch mode.`,
      };
    }

    const endpoint = `${baseUrl.replace(/\/$/, '')}/rsg-boss-send-whatsapp`;
    const idempotencyKey = generateIdempotencyKey('wa');
    const safeBody = {
      fromOwnerName: 'Sunil Khilnani',
      fromOwnerPhone: bossPhone,
      toPhone: input.toPhone,
      candidateName: sanitizeText(input.candidateName, 120),
      category: input.category,
      templateId: input.templateId || 'custom',
      messageText: sanitizeText(input.messageText, 1200),
    };

    const result = await resilientPostWithBackoff({
      url: endpoint,
      body: safeBody,
      idempotencyKey,
      timeoutMs: 8000,
      maxRetries: 2,
    });

    if (!result.ok) {
      const dlqEntry: DeadLetterEvent = {
        id: `dlq-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        workflowName: '05 • Boss Sunil Khilnani WhatsApp Sender',
        endpointUrl: endpoint,
        idempotencyKey,
        payload: safeBody,
        errorReason: result.error,
        attempts: result.attempts,
        failedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        deadLetterQueue: [dlqEntry, ...prev.deadLetterQueue].slice(0, 30),
      }));
      return {
        ok: false,
        mode: 'n8n_boss_api',
        error: `Could not deliver after ${result.attempts} attempt(s) (${result.error}). Saved safely in Dead Letter Queue (DLQ) for 1-click retry.`,
      };
    }

    const thread = ensureThreadForPeer(
      'participant',
      input.candidateId,
      input.candidateName,
      input.candidateEmail,
      `Candidate • ${input.category || 'Applicant'} (${input.toPhone})`
    );
    sendChatMessage(
      thread.id,
      `[Sent from Boss WhatsApp ${bossPhone} → ${input.toPhone}]\n${input.messageText}`,
      OWNER_ACCOUNT
    );

    const logItem: AutomationLog = {
      id: `alog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      workflowName: '05 • Boss Sunil Khilnani WhatsApp Sender',
      triggerEvent: `Dispatched from ${bossPhone} to ${input.candidateName}`,
      target: input.toPhone,
      status: 'Dispatched',
      timestamp: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      automationLogs: [logItem, ...prev.automationLogs].slice(0, 25),
    }));

    return { ok: true, mode: 'n8n_boss_api' };
  };

  const retryDeadLetterEvent = async (
    eventId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (state.currentUser?.role !== 'owner') {
      return { ok: false, error: 'Unauthorized: Owner access required.' };
    }
    const item = state.deadLetterQueue.find((d) => d.id === eventId);
    if (!item) return { ok: false, error: 'Event not found in Dead Letter Queue.' };

    const res = await resilientPostWithBackoff({
      url: item.endpointUrl,
      body: item.payload,
      idempotencyKey: item.idempotencyKey,
      timeoutMs: 8000,
      maxRetries: 1,
    });

    if (!res.ok) {
      setState((prev) => ({
        ...prev,
        deadLetterQueue: prev.deadLetterQueue.map((d) =>
          d.id === eventId
            ? { ...d, attempts: d.attempts + res.attempts, errorReason: res.error }
            : d
        ),
      }));
      return { ok: false, error: res.error };
    }

    setState((prev) => ({
      ...prev,
      deadLetterQueue: prev.deadLetterQueue.filter((d) => d.id !== eventId),
      automationLogs: [
        {
          id: `alog-retry-${Date.now()}`,
          workflowName: `${item.workflowName} (DLQ Retry)`,
          triggerEvent: `Re-delivered idempotency key ${item.idempotencyKey.slice(-6)}`,
          target: item.endpointUrl,
          status: 'Dispatched' as const,
          timestamp: new Date().toISOString(),
        },
        ...prev.automationLogs,
      ].slice(0, 25),
    }));
    return { ok: true };
  };

  const dismissDeadLetterEvent = (eventId: string) => {
    if (state.currentUser?.role !== 'owner') return;
    setState((prev) => ({
      ...prev,
      deadLetterQueue: prev.deadLetterQueue.filter((d) => d.id !== eventId),
    }));
  };

  const saveCategorizedResumeCandidate = (
    input: CategorizedResumeSaveInput
  ): Participant | null => {
    const user = state.currentUser;
    if (!user || user.role !== 'participant') return null;

    const today = new Date().toISOString().slice(0, 10);
    const cleanEmail = user.email.trim().toLowerCase();
    const existingIndex = state.participants.findIndex(
      (p) => p.email.toLowerCase() === cleanEmail
    );
    const existing = existingIndex >= 0 ? state.participants[existingIndex] : undefined;
    const matchedIds = input.prediction.matchedVacancies
      .filter((m) => m.matchPercent >= 40)
      .slice(0, 3)
      .map((m) => m.vacancyId);

    const extractedResumePhone = extractPhoneFromText(input.resumeText);
    const resolvedPhone = hasDialablePhone(input.phone)
      ? input.phone!.trim()
      : extractedResumePhone || (hasDialablePhone(existing?.phone) ? existing!.phone : '+91 ');

    const record: Participant = {
      id: existing?.id || user.id || `part-${Date.now()}`,
      fullName: existing?.fullName || user.name,
      email: cleanEmail,
      phone: resolvedPhone,
      whatsappNumber: resolvedPhone,
      dateOfBirth: existing?.dateOfBirth,
      fullAddress: existing?.fullAddress || 'Ulhasnagar / Local (Uploaded via Resume Portal)',
      city: input.city?.trim() || existing?.city || 'Ulhasnagar',
      education: existing?.education || 'Submitted via Resume Upload',
      experienceYears: input.experienceYears ?? existing?.experienceYears ?? 2,
      currentRole: existing?.currentRole || input.prediction.predictedCategory,
      desiredJobRole:
        input.desiredJobInput.trim() ||
        input.prediction.matchedVacancies[0]?.vacancyTitle ||
        existing?.desiredJobRole ||
        input.prediction.predictedCategory,
      category: input.prediction.predictedCategory,
      skills:
        input.prediction.extractedSkills.length > 0
          ? input.prediction.extractedSkills
          : existing?.skills || ['General'],
      expectedSalaryLPA: existing?.expectedSalaryLPA ?? 2.8,
      noticePeriod: existing?.noticePeriod || '15 Days',
      workModePreference: existing?.workModePreference || 'On-site',
      status: existing?.status || 'New Survey',
      surveyCompletedAt: today,
      careerGoalNote:
        existing?.careerGoalNote ||
        `AI-categorized under ${input.prediction.predictedCategory} (${input.prediction.confidencePercent}% confidence).`,
      resume: {
        fileName: input.fileName,
        fileSizeKB: input.fileSizeKB,
        uploadedAt: today,
        summaryText: input.resumeText.slice(0, 500),
      },
      appliedVacancyIds: existing?.appliedVacancyIds || [],
      aiCategorization: {
        predictedCategory: input.prediction.predictedCategory,
        confidencePercent: input.prediction.confidencePercent,
        matchedVacancyIds: matchedIds,
        modelVersion: input.prediction.modelVersion,
        categorizedAt: new Date().toISOString(),
      },
    };

    const resumeDbEntry: ResumeDatabaseEntry = {
      id: `res-${record.id}`,
      candidateId: record.id,
      candidateName: record.fullName,
      candidateEmail: record.email,
      candidatePhone: resolvedPhone,
      fileName: input.fileName,
      fileSizeKB: input.fileSizeKB,
      rawText: input.resumeText,
      desiredJobInput: input.desiredJobInput.trim() || record.desiredJobRole,
      predictedCategory: input.prediction.predictedCategory,
      confidencePercent: input.prediction.confidencePercent,
      extractedSkills: input.prediction.extractedSkills,
      matchedVacancyIds: matchedIds,
      uploadedAt: today,
    };

    setState((prev) => {
      const nextParticipants = [...prev.participants];
      if (existingIndex >= 0) {
        nextParticipants[existingIndex] = record;
      } else {
        nextParticipants.unshift(record);
      }
      const resIdx = prev.resumes.findIndex(
        (r) => r.candidateEmail.toLowerCase() === cleanEmail
      );
      const nextResumes = [...prev.resumes];
      if (resIdx >= 0) {
        nextResumes[resIdx] = resumeDbEntry;
      } else {
        nextResumes.unshift(resumeDbEntry);
      }
      return {
        ...prev,
        participants: nextParticipants,
        resumes: nextResumes,
      };
    });

    triggerAutomationEvent(
      '04 • Resume Upload → Vacancy DB AI Categorizer & Match Alert',
      `Resume "${input.fileName}" categorized as ${input.prediction.predictedCategory} (${input.prediction.confidencePercent}%)`,
      `Candidates DB + Sunil Khilnani WhatsApp (${state.automationConfig.ownerWhatsApp})`,
      {
        fullName: record.fullName,
        email: record.email,
        phone: resolvedPhone,
        predictedCategory: input.prediction.predictedCategory,
        extractedSkills: input.prediction.extractedSkills,
        topVacancyTitle: input.prediction.matchedVacancies[0]?.vacancyTitle,
        fileName: input.fileName,
        resumeText: input.resumeText.slice(0, 1200),
      }
    );

    return record;
  };

  const exportDatabaseBackupJson = (): string => {
    if (state.currentUser?.role !== 'owner') {
      return JSON.stringify({ error: 'Unauthorized: Owner access required.' }, null, 2);
    }
    const backup = {
      exportedAt: new Date().toISOString(),
      schemaVersion: '001_security_backup_rollback',
      agency: 'R Shree Ganesh Placement Services (Sunil Khilnani)',
      clients: state.clients,
      participants: state.participants,
      resumes: state.resumes,
      vacancies: state.vacancies,
      jobApplications: state.jobApplications,
      appointments: state.appointments,
      candidateAccounts: state.candidateAccounts.map((acc) => ({
        ...acc,
        password: '[REDACTED]',
      })),
    };
    return JSON.stringify(backup, null, 2);
  };

  const restoreDatabaseBackupJson = (rawJson: string): { ok: boolean; error?: string } => {
    if (state.currentUser?.role !== 'owner') {
      return { ok: false, error: 'Unauthorized: Owner access required.' };
    }
    try {
      const parsed = JSON.parse(rawJson) as {
        clients?: ClientAccount[];
        participants?: Participant[];
        resumes?: ResumeDatabaseEntry[];
        vacancies?: Vacancy[];
        jobApplications?: JobApplication[];
        appointments?: Appointment[];
      };
      if (
        !parsed ||
        !Array.isArray(parsed.clients) ||
        !Array.isArray(parsed.participants) ||
        !Array.isArray(parsed.vacancies)
      ) {
        return { ok: false, error: 'Invalid backup JSON file structure.' };
      }
      setState((prev) => {
        try {
          localStorage.setItem(
            ROLLBACK_KEY,
            JSON.stringify({
              savedAt: new Date().toISOString(),
              clients: prev.clients,
              participants: prev.participants,
              resumes: prev.resumes,
            })
          );
          setHasRollbackSnapshot(true);
        } catch {
          // ignore
        }
        return {
          ...prev,
          clients: parsed.clients || prev.clients,
          participants: parsed.participants || prev.participants,
          resumes: Array.isArray(parsed.resumes) ? parsed.resumes : prev.resumes,
          vacancies: parsed.vacancies || prev.vacancies,
          jobApplications: Array.isArray(parsed.jobApplications)
            ? parsed.jobApplications
            : prev.jobApplications,
          appointments: Array.isArray(parsed.appointments)
            ? parsed.appointments
            : prev.appointments,
        };
      });
      showWebsiteAlert(
        'Database Backup Restored!',
        `Restored ${parsed.participants.length} candidates, ${parsed.clients.length} clients, and ${parsed.vacancies.length} vacancies.`
      );
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON backup file.' };
    }
  };

  const rollbackLastImport = (): { ok: boolean; error?: string } => {
    if (state.currentUser?.role !== 'owner') {
      return { ok: false, error: 'Unauthorized: Owner access required.' };
    }
    try {
      const raw = localStorage.getItem(ROLLBACK_KEY);
      if (!raw) {
        return { ok: false, error: 'No pre-import rollback snapshot found.' };
      }
      const snap = JSON.parse(raw) as {
        savedAt: string;
        clients?: ClientAccount[];
        participants?: Participant[];
        resumes?: ResumeDatabaseEntry[];
      };
      setState((prev) => ({
        ...prev,
        clients: Array.isArray(snap.clients) ? snap.clients : prev.clients,
        participants: Array.isArray(snap.participants) ? snap.participants : prev.participants,
        resumes: Array.isArray(snap.resumes) ? snap.resumes : prev.resumes,
      }));
      showWebsiteAlert(
        'Database Rolled Back!',
        `Restored records to snapshot taken before last bulk import (${snap.savedAt.slice(0, 19).replace('T', ' ')}).`
      );
      return { ok: true };
    } catch {
      return { ok: false, error: 'Failed to read rollback snapshot.' };
    }
  };

  const resetDemoData = () => {
    if (state.currentUser?.role !== 'owner') return;
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(ROLLBACK_KEY);
    writeSessionUser(null);
    setHasRollbackSnapshot(false);
    setState({
      currentUser: null,
      currentPage: 'home',
      ownerAccount: SEED_OWNER_AUTH,
      candidateAccounts: SEED_CANDIDATE_ACCOUNTS,
      clients: SEED_CLIENTS,
      participants: SEED_PARTICIPANTS,
      resumes: SEED_RESUMES_DB,
      vacancies: SEED_VACANCIES,
      jobApplications: SEED_JOB_APPLICATIONS,
      jobReports: [],
      appointments: SEED_APPOINTMENTS,
      threads: SEED_THREADS,
      messages: SEED_MESSAGES,
      automationConfig: SEED_AUTOMATION_CONFIG,
      automationLogs: SEED_AUTOMATION_LOGS,
      deadLetterQueue: [],
    });
  };

  // Role-based data scoping: non-owners (preview visitors, candidates, clients) never receive
  // other users' private database tables, owner credentials, or internal logs/queues.
  const scopedContextState = useMemo<AppState>(() => {
    if (state.currentUser?.role === 'owner') {
      return state;
    }

    const viewerEmail = state.currentUser?.email.trim().toLowerCase() || '';
    const blockedClientNames = new Set(
      state.clients
        .filter((c) => c.status === 'Blocked')
        .map((c) => c.companyName.toLowerCase())
    );
    const blockedClientEmails = new Set(
      state.clients
        .filter((c) => c.status === 'Blocked')
        .map((c) => c.email.toLowerCase())
    );

    const scopedThreads = viewerEmail
      ? state.threads.filter((t) => t.peerEmail.toLowerCase() === viewerEmail)
      : [];
    const scopedThreadIds = new Set(scopedThreads.map((t) => t.id));

    return {
      ...state,
      ownerAccount: {
        ...state.ownerAccount,
        email: '',
        password: '',
        securityPin: '',
      },
      candidateAccounts: [],
      clients: viewerEmail
        ? state.clients.filter((c) => c.email.toLowerCase() === viewerEmail)
        : [],
      participants: viewerEmail
        ? state.participants.filter((p) => p.email.toLowerCase() === viewerEmail)
        : [],
      resumes: viewerEmail
        ? state.resumes.filter((r) => r.candidateEmail.toLowerCase() === viewerEmail)
        : [],
      vacancies: state.vacancies
        .filter((v) => {
          const isOwnSubmission = Boolean(
            viewerEmail && v.clientEmail.toLowerCase() === viewerEmail
          );
          if (isOwnSubmission) return true;
          if (v.status !== 'Open') return false;
          if (
            blockedClientNames.has(v.companyName.toLowerCase()) ||
            blockedClientEmails.has(v.clientEmail.toLowerCase())
          ) {
            return false;
          }
          return true;
        })
        .map((v) => {
          const isOwnSubmission = Boolean(
            viewerEmail && v.clientEmail.toLowerCase() === viewerEmail
          );
          return isOwnSubmission
            ? { ...v, ownerNotes: undefined }
            : { ...v, clientEmail: '', ownerNotes: undefined };
        }),
      jobApplications: viewerEmail
        ? state.jobApplications.filter((a) => a.candidateEmail.toLowerCase() === viewerEmail)
        : [],
      jobReports: [],
      appointments: viewerEmail
        ? state.appointments.filter((a) => a.participantEmail.toLowerCase() === viewerEmail)
        : [],
      threads: scopedThreads,
      messages: viewerEmail
        ? state.messages.filter((m) => scopedThreadIds.has(m.threadId))
        : [],
      automationConfig: {
        ...state.automationConfig,
        n8nWebhookBaseUrl: '',
      },
      automationLogs: [],
      deadLetterQueue: [],
    };
  }, [state]);

  return (
    <AppContext.Provider
      value={{
        ...scopedContextState,
        websiteAlert,
        showWebsiteAlert,
        clearWebsiteAlert,
        resumeUploadModalOpen,
        setResumeUploadModalOpen,
        pendingUploadAfterAuth,
        setPendingUploadAfterAuth,
        resumeModelStats,
        retrainResumeModel,
        classifyResumeText,
        saveCategorizedResumeCandidate,
        navigate,
        loginWithGmail,
        registerCandidateAccount,
        loginCandidateAccount,
        resetCandidatePassword,
        loginOwnerWithCredentials,
        loginOwnerWithPin,
        logout,
        addClient,
        upsertClientProfile,
        updateClientStatus,
        importClientsBulk,
        importCandidatesBulk,
        submitParticipantSurvey,
        updateParticipantStatus,
        updateParticipantCategory,
        applyToVacancy,
        updateApplicationStatus,
        addVacancy,
        updateVacancy,
        deleteVacancy,
        updateVacancyStatus,
        attachVacancyBanner,
        reportJob,
        requestAppointment,
        updateAppointmentStatus,
        ensureThreadForPeer,
        sendChatMessage,
        markThreadReadByOwner,
        updateAutomationConfig,
        triggerAutomationEvent,
        sendWhatsAppViaBossGateway,
        circuitBreakerStatus: getWebhookCircuitStatus(),
        retryDeadLetterEvent,
        dismissDeadLetterEvent,
        hasRollbackSnapshot,
        exportDatabaseBackupJson,
        restoreDatabaseBackupJson,
        rollbackLastImport,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = (): AppContextValue => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};
