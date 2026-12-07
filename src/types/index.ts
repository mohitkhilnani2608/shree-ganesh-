export type UserRole = 'owner' | 'participant' | 'client';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  avatarInitials: string;
  companyName?: string;
  authProvider?: 'google' | 'password' | 'owner';
  emailVerified?: boolean;
  phoneVerified?: boolean;
  verifiedAt: string;
}

export interface CandidateAuthAccount {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  password: string; // Stored directly in Candidate Auth Database
  authProvider?: 'google' | 'password';
  emailVerified?: boolean;
  phoneVerified?: boolean;
  createdAt: string;
  lastLoginAt: string;
  status: 'Active' | 'Suspended';
}

export interface OwnerAuthAccount {
  id: string;
  fullName: string;
  email: string;
  password: string;
  securityPin: string;
  lastLoginAt: string;
}

export type ParticipantStatus =
  | 'New Survey'
  | 'Screened'
  | 'Shortlisted'
  | 'Interview Scheduled'
  | 'Placed';

export interface ResumeInfo {
  fileName: string;
  fileSizeKB: number;
  uploadedAt: string;
  summaryText: string;
}

export interface ResumeDatabaseEntry {
  id: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  candidatePhone?: string;
  fileName: string;
  fileSizeKB: number;
  rawText: string;
  desiredJobInput: string;
  predictedCategory: JobCategory;
  confidencePercent: number;
  extractedSkills: string[];
  matchedVacancyIds: string[];
  uploadedAt: string;
}

// Stored directly (unencrypted, human-readable) in the Candidates Database for Owner review
export interface Participant {
  id: string;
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
  category: JobCategory;
  skills: string[];
  expectedSalaryLPA: number;
  noticePeriod: 'Immediate' | '15 Days' | '30 Days' | '60 Days';
  workModePreference: 'On-site' | 'Hybrid' | 'Remote';
  status: ParticipantStatus;
  surveyCompletedAt: string;
  careerGoalNote: string;
  resume: ResumeInfo;
  appliedVacancyIds: string[];
  aiCategorization?: {
    predictedCategory: JobCategory;
    confidencePercent: number;
    matchedVacancyIds: string[];
    modelVersion: string;
    categorizedAt: string;
  };
}

export interface ClientAccount {
  id: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  industry: JobCategory;
  city: string;
  status: 'Active' | 'Onboarding' | 'Blocked';
  addedAt: string;
  notes?: string;
  website?: string;
  description?: string;
  logoText?: string;
}

export const JOB_CATEGORIES = [
  'Manager',
  'Supervisor',
  'Telecaller',
  'Helpers',
  'Receptionist',
  'Accountant',
] as const;

export type JobCategory = (typeof JOB_CATEGORIES)[number];

export type VacancyStatus = 'Open' | 'Pending Owner Review' | 'Filled' | 'Paused';

export type BannerTheme = 'indigo-gold' | 'saffron-executive' | 'emerald-modern' | 'obsidian-slate';

export interface VacancyBanner {
  headline: string;
  subheadline: string;
  highlights: string[];
  theme: BannerTheme;
  ctaText: string;
  generatedAt: string;
  generatedByAI: boolean;
}

export interface Vacancy {
  id: string;
  title: string;
  companyName: string;
  clientEmail: string;
  category: JobCategory;
  location: string;
  workMode: 'On-site' | 'Hybrid' | 'Remote';
  employmentType: 'Full-Time' | 'Part-Time' | 'Internship' | 'Contract' | 'Internship-to-Hire';
  experienceMin: number;
  experienceMax: number;
  salaryRangeLPA: string;
  openingsCount: number;
  skillsRequired: string[];
  description: string;
  postedBy: 'Owner' | 'Client';
  status: VacancyStatus;
  urgency: 'Normal' | 'High' | 'Immediate';
  createdAt: string;
  ownerNotes?: string;
  banner?: VacancyBanner;
}

export type ApplicationStatus =
  | 'Applied'
  | 'Shortlisted'
  | 'Interview Scheduled'
  | 'Placed'
  | 'Rejected';

export interface JobApplication {
  id: string;
  vacancyId: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  candidatePhone: string;
  resumeFileName: string;
  appliedAt: string;
  status: ApplicationStatus;
}

export interface JobReport {
  id: string;
  vacancyId: string;
  vacancyTitle: string;
  companyName: string;
  reportedByEmail: string;
  reason: string;
  details: string;
  createdAt: string;
}

export type AppointmentStatus = 'Requested' | 'Confirmed' | 'Completed' | 'Rescheduled';

export interface Appointment {
  id: string;
  participantId: string;
  participantName: string;
  participantEmail: string;
  vacancyId?: string;
  vacancyTitle?: string;
  requestedBy: 'Participant' | 'Owner' | 'Client';
  preferredDate: string;
  preferredTime: string;
  mode: 'Google Meet' | 'In-Person (Office)' | 'Phone Consultation';
  purpose: string;
  status: AppointmentStatus;
  ownerNote?: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  senderRole: UserRole;
  senderName: string;
  senderEmail: string;
  text: string;
  timestamp: string;
  readByOwner: boolean;
  readByPeer: boolean;
}

export interface ChatThread {
  id: string;
  peerRole: 'participant' | 'client';
  peerId: string;
  peerName: string;
  peerEmail: string;
  peerSubtitle: string;
  lastUpdated: string;
}

export type WhatsAppDispatchMode = 'n8n_boss_api' | 'device_whatsapp_web';

export interface AutomationConfig {
  ownerWhatsApp: string;
  n8nWebhookBaseUrl: string;
  whatsappDispatchMode: WhatsAppDispatchMode;
  autoNotifyWhatsAppOnCandidate: boolean;
  autoNotifyWhatsAppOnClientVacancy: boolean;
  autoGenerateGeminiBanner: boolean;
}

export interface AutomationLog {
  id: string;
  workflowName: string;
  triggerEvent: string;
  target: string;
  status: 'Dispatched' | 'Simulated (Ready for n8n)' | 'Queued in DLQ';
  timestamp: string;
}

export interface DeadLetterEvent {
  id: string;
  workflowName: string;
  endpointUrl: string;
  idempotencyKey: string;
  payload: Record<string, unknown>;
  errorReason: string;
  attempts: number;
  failedAt: string;
}

export type AppPage =
  | 'home'
  | 'jobs'
  | 'about'
  | 'auth'
  | 'owner-login'
  | 'participant-portal'
  | 'owner-dashboard'
  | 'client-preview';
