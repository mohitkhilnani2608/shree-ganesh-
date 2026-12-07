import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  Ban,
  BarChart3,
  Bot,
  BrainCircuit,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Flag,
  FolderOpen,
  Lock,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Webhook,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { N8N_WORKFLOW_BUNDLES } from '../data/n8nWorkflows';
import { MONTHLY_TRENDS_DATA, OWNER_ACCOUNT } from '../data/seedData';
import {
  JOB_CATEGORIES,
  type ApplicationStatus,
  type AppointmentStatus,
  type BannerTheme,
  type JobCategory,
  type Participant,
  type ParticipantStatus,
  type ResumeDatabaseEntry,
  type Vacancy,
  type VacancyBanner,
  type VacancyStatus,
} from '../types';
import { VacancyBannerPreview } from './VacancyBannerPreview';
import { ExcelImportModal } from './ExcelImportModal';
import { ModalPortal } from './ModalPortal';
import {
  WhatsAppComposerModal,
  type WhatsAppRecipientTarget,
} from './WhatsAppComposerModal';
import { BANNER_THEMES, generateGeminiStyleBanner } from '../utils/bannerGenerator';
import { exportCandidatesSixSheetWorkbook } from '../utils/excelImport';
import {
  WHATSAPP_TEMPLATES,
  buildWhatsAppUrl,
  extractPhoneFromText,
  generateWhatsAppTemplateMessage,
  hasDialablePhone,
  type WhatsAppTemplateId,
} from '../utils/whatsappTemplates';

const CATEGORIES: JobCategory[] = [...JOB_CATEGORIES];

const PIPELINE_COLORS: Record<ParticipantStatus, string> = {
  'New Survey': '#64748B',
  Screened: '#2563EB',
  Shortlisted: '#0D9488',
  'Interview Scheduled': '#0D9488',
  Placed: '#059669',
};

export const OwnerDashboard: React.FC = () => {
  const {
    currentUser,
    candidateAccounts,
    clients,
    participants,
    resumes,
    vacancies,
    jobApplications,
    jobReports,
    appointments,
    threads,
    messages,
    automationConfig,
    automationLogs,
    deadLetterQueue,
    circuitBreakerStatus,
    retryDeadLetterEvent,
    dismissDeadLetterEvent,
    resumeModelStats,
    retrainResumeModel,
    classifyResumeText,
    navigate,
    addClient,
    updateClientStatus,
    updateParticipantStatus,
    updateParticipantCategory,
    updateApplicationStatus,
    addVacancy,
    updateVacancy,
    deleteVacancy,
    updateVacancyStatus,
    attachVacancyBanner,
    requestAppointment,
    updateAppointmentStatus,
    ensureThreadForPeer,
    sendChatMessage,
    markThreadReadByOwner,
    updateAutomationConfig,
    triggerAutomationEvent,
    sendWhatsAppViaBossGateway,
    hasRollbackSnapshot,
    exportDatabaseBackupJson,
    restoreDatabaseBackupJson,
    rollbackLastImport,
    showWebsiteAlert,
  } = useApp();

  const [activeTab, setActiveTab] = useState<
    'analytics' | 'clients' | 'participants' | 'vacancies' | 'appointments' | 'chat' | 'automation'
  >('analytics');

  // Boss Database Filter & Sub-view State
  const [dbSubTab, setDbSubTab] = useState<'candidates' | 'resumes' | 'logins'>('candidates');
  const [partQuery, setPartQuery] = useState('');
  const [partCatFilter, setPartCatFilter] = useState<'All' | JobCategory>('All');
  const [partStatusFilter, setPartStatusFilter] = useState<'All' | ParticipantStatus>('All');
  const [dbPage, setDbPage] = useState(1);
  const [showAllDbRows, setShowAllDbRows] = useState(false);
  const [inspectedParticipant, setInspectedParticipant] = useState<Participant | null>(null);
  const [inspectedResume, setInspectedResume] = useState<ResumeDatabaseEntry | null>(null);
  const [excelImportTarget, setExcelImportTarget] = useState<'clients' | 'candidates' | null>(
    null
  );
  const [whatsAppTarget, setWhatsAppTarget] = useState<WhatsAppRecipientTarget | null>(null);
  const [activeQuickTemplate, setActiveQuickTemplate] = useState<WhatsAppTemplateId>('terms');
  const [applicantsModalVacancy, setApplicantsModalVacancy] = useState<Vacancy | null>(null);
  const [editingVacancy, setEditingVacancy] = useState<Vacancy | null>(null);

  // Add New Client State
  const [showClientForm, setShowClientForm] = useState(false);
  const [cCompany, setCCompany] = useState('');
  const [cPerson, setCPerson] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cPhone, setCPhone] = useState('+91 ');
  const [cWhatsapp, setCWhatsapp] = useState('+91 ');
  const [cIndustry, setCIndustry] = useState<JobCategory>('Manager');
  const [cCity, setCCity] = useState('');
  const [cNotes, setCNotes] = useState('');

  // New Vacancy + Gemini Banner State
  const [showVacancyForm, setShowVacancyForm] = useState(true);
  const [vTitle, setVTitle] = useState('');
  const [vCompany, setVCompany] = useState('');
  const [vClientEmail, setVClientEmail] = useState('');
  const [vCategory, setVCategory] = useState<JobCategory>('Manager');
  const [vLocation, setVLocation] = useState('Ulhasnagar');
  const [vWorkMode, setVWorkMode] = useState<Vacancy['workMode']>('On-site');
  const [vExpMin, setVExpMin] = useState(1);
  const [vExpMax, setVExpMax] = useState(5);
  const [vSalary, setVSalary] = useState('₹18,000 – ₹28,000 / mo');
  const [vOpenings, setVOpenings] = useState(2);
  const [vSkills, setVSkills] = useState('Tally Prime, GST Billing, Counter Sales');
  const [vUrgency, setVUrgency] = useState<Vacancy['urgency']>('High');
  const [vDesc, setVDesc] = useState('');
  const [vBannerTheme, setVBannerTheme] = useState<BannerTheme>('indigo-gold');
  const [generatedBanner, setGeneratedBanner] = useState<VacancyBanner | null>(null);
  const [vacancySuccessNotice, setVacancySuccessNotice] = useState<string | null>(null);

  // Chat State
  const [selectedThreadId, setSelectedThreadId] = useState<string>(threads[0]?.id || '');
  const [chatReply, setChatReply] = useState('');

  // Quick Appointment Modal
  const [aptModalParticipant, setAptModalParticipant] = useState<Participant | null>(null);
  const [aptDate, setAptDate] = useState('2026-12-03');
  const [aptTime, setAptTime] = useState('11:00 AM');
  const [aptMode, setAptMode] = useState<'Google Meet' | 'In-Person (Office)' | 'Phone Consultation'>('Google Meet');
  const [aptVacId, setAptVacId] = useState('');
  const [aptPurpose, setAptPurpose] = useState('Owner screening & client alignment session.');

  // Automation Feedback
  const [copiedWorkflowId, setCopiedWorkflowId] = useState<string | null>(null);
  const [modelRetrainedNotice, setModelRetrainedNotice] = useState(false);
  const [sandboxResumeText, setSandboxResumeText] = useState(
    '3 years experience in Tally Prime, GST GSTR-1 & 3B, E-Way bill, TDS and party ledger reconciliation.'
  );
  const sandboxPrediction = useMemo(
    () => (sandboxResumeText.trim().length >= 8 ? classifyResumeText(sandboxResumeText) : null),
    [sandboxResumeText, classifyResumeText]
  );

  const analytics = useMemo(() => {
    const openVacs = vacancies.filter((v) => v.status === 'Open');
    const pendingClientVacs = vacancies.filter((v) => v.status === 'Pending Owner Review');
    const placedCount = participants.filter((p) => p.status === 'Placed').length;
    const activeAptCount = appointments.filter(
      (a) => a.status === 'Requested' || a.status === 'Confirmed'
    ).length;

    const categorySupplyDemand = CATEGORIES.map((cat) => ({
      name: cat.split(' ')[0],
      fullName: cat,
      Participants: participants.filter((p) => p.category === cat).length,
      OpenVacancies: openVacs
        .filter((v) => v.category === cat)
        .reduce((acc, v) => acc + v.openingsCount, 0),
    }));

    const pipelineStatuses: ParticipantStatus[] = [
      'New Survey',
      'Screened',
      'Shortlisted',
      'Interview Scheduled',
      'Placed',
    ];
    const pipelineData = pipelineStatuses.map((status) => ({
      name: status,
      value: participants.filter((p) => p.status === status).length,
      color: PIPELINE_COLORS[status],
    }));

    const avgExpectedSalary =
      participants.length > 0
        ? (
            participants.reduce((s, p) => s + p.expectedSalaryLPA, 0) / participants.length
          ).toFixed(1)
        : '0';

    const immediateJoiners = participants.filter(
      (p) => p.noticePeriod === 'Immediate' || p.noticePeriod === '15 Days'
    ).length;

    return {
      openVacsCount: openVacs.length,
      totalOpenings: openVacs.reduce((s, v) => s + v.openingsCount, 0),
      pendingClientVacs,
      placedCount,
      placementRate:
        participants.length > 0
          ? Math.round((placedCount / participants.length) * 100)
          : 0,
      activeAptCount,
      categorySupplyDemand,
      pipelineData,
      avgExpectedSalary,
      immediateJoiners,
    };
  }, [participants, vacancies, appointments]);

  const filteredParticipants = useMemo(() => {
    const q = partQuery.trim().toLowerCase();
    return participants.filter((p) => {
      const matchesCat = partCatFilter === 'All' || p.category === partCatFilter;
      const matchesStatus = partStatusFilter === 'All' || p.status === partStatusFilter;
      if (!matchesCat || !matchesStatus) return false;
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.desiredJobRole.toLowerCase().includes(q) ||
        p.fullAddress.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [participants, partCatFilter, partStatusFilter, partQuery]);

  const filteredResumes = useMemo(() => {
    const q = partQuery.trim().toLowerCase();
    return resumes.filter((r) => {
      const matchesCat = partCatFilter === 'All' || r.predictedCategory === partCatFilter;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        r.candidateName.toLowerCase().includes(q) ||
        r.candidateEmail.toLowerCase().includes(q) ||
        r.desiredJobInput.toLowerCase().includes(q) ||
        r.predictedCategory.toLowerCase().includes(q) ||
        r.rawText.toLowerCase().includes(q) ||
        r.fileName.toLowerCase().includes(q)
      );
    });
  }, [resumes, partCatFilter, partQuery]);

  const filteredAccounts = useMemo(() => {
    const q = partQuery.trim().toLowerCase();
    if (!q) return candidateAccounts;
    return candidateAccounts.filter(
      (acc) =>
        acc.fullName.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        acc.phone.toLowerCase().includes(q)
    );
  }, [candidateAccounts, partQuery]);

  const DB_PAGE_SIZE = 20;
  const activeListCount =
    dbSubTab === 'candidates'
      ? filteredParticipants.length
      : dbSubTab === 'resumes'
        ? filteredResumes.length
        : filteredAccounts.length;
  const totalDbPages = Math.max(1, Math.ceil(activeListCount / DB_PAGE_SIZE));
  const safeDbPage = Math.min(dbPage, totalDbPages);
  const pageStartIdx = showAllDbRows ? 0 : (safeDbPage - 1) * DB_PAGE_SIZE;

  const pagedParticipants = useMemo(
    () =>
      showAllDbRows
        ? filteredParticipants
        : filteredParticipants.slice(pageStartIdx, pageStartIdx + DB_PAGE_SIZE),
    [filteredParticipants, pageStartIdx, showAllDbRows]
  );

  const pagedResumes = useMemo(
    () =>
      showAllDbRows
        ? filteredResumes
        : filteredResumes.slice(pageStartIdx, pageStartIdx + DB_PAGE_SIZE),
    [filteredResumes, pageStartIdx, showAllDbRows]
  );

  const pagedAccounts = useMemo(
    () =>
      showAllDbRows
        ? filteredAccounts
        : filteredAccounts.slice(pageStartIdx, pageStartIdx + DB_PAGE_SIZE),
    [filteredAccounts, pageStartIdx, showAllDbRows]
  );

  if (!currentUser || currentUser.role !== 'owner') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <Lock className="mx-auto h-10 w-10 text-[#2563EB]" />
          <h1 className="mt-3 text-2xl font-bold text-slate-900">
            Owner Control Center — Sunil Khilnani
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            This dashboard is secured for R Shree Ganesh Placement Services Owner{' '}
            <strong>Sunil Khilnani</strong> (<span className="font-mono-num">{OWNER_ACCOUNT.email}</span>).
            Sign in via Gmail authentication to manage Clients, the unencrypted Candidates Database,
            Gemini Vacancy Banners, and n8n/WhatsApp Automation.
          </p>
          <button
            onClick={() => navigate('auth')}
            className="mt-6 rounded-xl bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
          >
            Go to Owner Gmail Login
          </button>
        </div>
      </div>
    );
  }

  const toPhoneHref = (raw: string) => `tel:${raw.replace(/[^+\d]/g, '')}`;
  const toWhatsAppHref = (raw: string) => buildWhatsAppUrl(raw);

  const dispatchDirectWhatsApp = (opts: {
    id: string;
    name: string;
    email: string;
    phone: string;
    phoneSource: 'profile' | 'resume' | 'missing';
    roleOrJobWanted?: string;
    category?: JobCategory;
    templateId?: WhatsAppTemplateId;
    forceModal?: boolean;
  }) => {
    const tplId = opts.templateId || activeQuickTemplate;
    if (opts.forceModal || !hasDialablePhone(opts.phone)) {
      setWhatsAppTarget({
        id: opts.id,
        name: opts.name,
        email: opts.email,
        phone: opts.phone,
        phoneSource: opts.phoneSource,
        roleOrJobWanted: opts.roleOrJobWanted,
        category: opts.category,
        initialTemplate: tplId,
      });
      return;
    }

    const matchedVac =
      vacancies.find((v) => v.status === 'Open' && v.category === opts.category) ||
      vacancies.find((v) => v.status === 'Open') ||
      vacancies[0];
    const messageText = generateWhatsAppTemplateMessage(tplId, {
      candidateName: opts.name,
      jobRole: opts.roleOrJobWanted,
      category: opts.category,
      vacancy: matchedVac,
      interviewDate: 'Tomorrow',
      interviewTime: '11:30 AM',
    });

    const tplLabel =
      WHATSAPP_TEMPLATES.find((t) => t.id === tplId)?.shortLabel || 'Quick Message';

    void sendWhatsAppViaBossGateway({
      candidateId: opts.id,
      candidateName: opts.name,
      candidateEmail: opts.email,
      toPhone: opts.phone,
      messageText,
      category: opts.category,
      templateId: tplId,
    }).then((result) => {
      if (!result.ok) {
        // Open composer so developer's local WhatsApp is NEVER triggered silently
        setWhatsAppTarget({
          id: opts.id,
          name: opts.name,
          email: opts.email,
          phone: opts.phone,
          phoneSource: opts.phoneSource,
          roleOrJobWanted: opts.roleOrJobWanted,
          category: opts.category,
          initialTemplate: tplId,
        });
        showWebsiteAlert(
          `Connect Boss WhatsApp (${automationConfig.ownerWhatsApp})`,
          result.error ||
            'Configure your live n8n Webhook URL (Workflow 05) in WhatsApp & Auto-Sort to send from 9370622591.'
        );
        return;
      }

      showWebsiteAlert(
        result.mode === 'n8n_boss_api'
          ? `Sent from Boss WhatsApp (${automationConfig.ownerWhatsApp}) → ${opts.name}`
          : `Opened Boss Device WhatsApp for ${opts.name} (${opts.phone})!`,
        result.mode === 'n8n_boss_api'
          ? `"${tplLabel}" sent directly via Boss n8n Cloud API and logged in Messages.`
          : `"${tplLabel}" message is typed on Boss Device WhatsApp — click Send.`
      );
    });
  };

  const openWhatsAppForParticipant = (p: Participant, forceModal = false) => {
    const profilePhone = hasDialablePhone(p.whatsappNumber)
      ? p.whatsappNumber
      : hasDialablePhone(p.phone)
        ? p.phone
        : '';
    const resumeExtracted = !profilePhone ? extractPhoneFromText(p.resume.summaryText) || '' : '';
    dispatchDirectWhatsApp({
      id: p.id,
      name: p.fullName,
      email: p.email,
      phone: profilePhone || resumeExtracted,
      phoneSource: profilePhone ? 'profile' : resumeExtracted ? 'resume' : 'missing',
      roleOrJobWanted: p.desiredJobRole,
      category: p.category,
      forceModal,
    });
  };

  const openWhatsAppForResume = (res: ResumeDatabaseEntry, forceModal = false) => {
    const linked = participants.find(
      (p) =>
        p.id === res.candidateId ||
        p.email.toLowerCase() === res.candidateEmail.toLowerCase() ||
        p.fullName.trim().toLowerCase() === res.candidateName.trim().toLowerCase()
    );
    const extracted = extractPhoneFromText(res.rawText) || '';
    const linkedPhone =
      linked && hasDialablePhone(linked.whatsappNumber)
        ? linked.whatsappNumber
        : linked && hasDialablePhone(linked.phone)
          ? linked.phone
          : '';
    const bestPhone =
      extracted || (hasDialablePhone(res.candidatePhone) ? res.candidatePhone! : '') || linkedPhone;

    dispatchDirectWhatsApp({
      id: res.candidateId,
      name: res.candidateName,
      email: res.candidateEmail,
      phone: bestPhone,
      phoneSource: extracted ? 'resume' : bestPhone ? 'profile' : 'missing',
      roleOrJobWanted: res.desiredJobInput,
      category: res.predictedCategory,
      forceModal,
    });
  };

  const downloadCsv = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const unreadCount = messages.filter((m) => !m.readByOwner).length;

  const handleExportCSV = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    if (dbSubTab === 'resumes') {
      downloadCsv(
        `sunil_khilnani_uploaded_resumes_${dateStamp}.csv`,
        ['Sr No', 'Candidate Name', 'Email', 'Resume File', 'Job Wanted', 'Category', 'Match %', 'Uploaded Date', 'Extracted Bio-Data'],
        filteredResumes.map((r, i) => [
          i + 1,
          `"${r.candidateName.replace(/"/g, '""')}"`,
          r.candidateEmail,
          `"${r.fileName.replace(/"/g, '""')}"`,
          `"${r.desiredJobInput.replace(/"/g, '""')}"`,
          `"${r.predictedCategory}"`,
          r.confidencePercent,
          r.uploadedAt,
          `"${r.rawText.replace(/"/g, '""')}"`,
        ])
      );
      return;
    }

    if (dbSubTab === 'logins') {
      downloadCsv(
        `sunil_khilnani_registered_logins_${dateStamp}.csv`,
        ['Sr No', 'Full Name', 'Email / Gmail', 'Phone', 'Registered On', 'Status'],
        filteredAccounts.map((acc, i) => [
          i + 1,
          `"${acc.fullName.replace(/"/g, '""')}"`,
          acc.email,
          `"${acc.phone}"`,
          acc.createdAt,
          acc.status,
        ])
      );
      return;
    }

    const headers = [
      'Sr No',
      'Full Name',
      'Gmail',
      'Phone',
      'WhatsApp',
      'DOB',
      'Full Address',
      'City',
      'Education',
      'Category',
      'Desired Role',
      'Experience (Yrs)',
      'Expected Salary (LPA)',
      'Notice Period',
      'Status',
      'Resume File',
    ];
    const rows = filteredParticipants.map((p, idx) => [
      idx + 1,
      `"${p.fullName}"`,
      p.email,
      `"${p.phone}"`,
      `"${p.whatsappNumber}"`,
      `"${p.dateOfBirth || ''}"`,
      `"${p.fullAddress}"`,
      `"${p.city}"`,
      `"${p.education}"`,
      `"${p.category}"`,
      `"${p.desiredJobRole}"`,
      p.experienceYears,
      p.expectedSalaryLPA,
      p.noticePeriod,
      p.status,
      `"${p.resume.fileName}"`,
    ]);
    downloadCsv(`sunil_khilnani_candidates_list_${dateStamp}.csv`, headers, rows);
  };

  const handleAddClient = (e: React.FormEvent) => {
    e.preventDefault();
    addClient({
      companyName: cCompany,
      contactPerson: cPerson,
      email: cEmail,
      phone: cPhone,
      whatsappNumber: cWhatsapp,
      industry: cIndustry,
      city: cCity,
      notes: cNotes,
    });
    setShowClientForm(false);
    setCCompany('');
    setCPerson('');
    setCEmail('');
    setCCity('');
    setCNotes('');
  };

  const handleGenerateGeminiBanner = () => {
    const skillsArr = vSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const banner = generateGeminiStyleBanner({
      title: vTitle || 'Senior Specialist',
      companyName: vCompany || 'Partner Client',
      location: vLocation || 'Pune / Hybrid',
      salaryRangeLPA: vSalary,
      experienceMin: Number(vExpMin),
      experienceMax: Number(vExpMax),
      skillsRequired: skillsArr,
      urgency: vUrgency,
      theme: vBannerTheme,
    });
    setGeneratedBanner(banner);
  };

  const handleCreateVacancyWithBanner = (e: React.FormEvent) => {
    e.preventDefault();
    const skillsArr = vSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const banner =
      generatedBanner ||
      generateGeminiStyleBanner({
        title: vTitle,
        companyName: vCompany,
        location: vLocation,
        salaryRangeLPA: vSalary,
        experienceMin: Number(vExpMin),
        experienceMax: Number(vExpMax),
        skillsRequired: skillsArr,
        urgency: vUrgency,
        theme: vBannerTheme,
      });

    addVacancy({
      title: vTitle,
      companyName: vCompany,
      clientEmail: vClientEmail || 'client@gmail.com',
      category: vCategory,
      location: vLocation,
      workMode: vWorkMode,
      employmentType: 'Full-Time',
      experienceMin: Number(vExpMin),
      experienceMax: Number(vExpMax),
      salaryRangeLPA: vSalary,
      openingsCount: Number(vOpenings),
      skillsRequired: skillsArr,
      description: vDesc,
      postedBy: 'Owner',
      urgency: vUrgency,
      banner,
    });

    setVacancySuccessNotice(
      `Published "${vTitle}" with Gemini AI Banner! Candidates can now view the banner and message Sunil Khilnani directly.`
    );
    setVTitle('');
    setVCompany('');
    setVDesc('');
    setGeneratedBanner(null);
  };

  const handleApproveAndGenerateBanner = (v: Vacancy) => {
    updateVacancyStatus(v.id, 'Open');
    if (!v.banner) {
      const autoBanner = generateGeminiStyleBanner({
        title: v.title,
        companyName: v.companyName,
        location: v.location,
        salaryRangeLPA: v.salaryRangeLPA,
        experienceMin: v.experienceMin,
        experienceMax: v.experienceMax,
        skillsRequired: v.skillsRequired,
        urgency: v.urgency,
        theme: 'indigo-gold',
      });
      attachVacancyBanner(v.id, autoBanner);
    }
  };

  const handleOpenChatWithParticipant = (p: Participant) => {
    const thread = ensureThreadForPeer(
      'participant',
      p.id,
      p.fullName,
      p.email,
      `Candidate • ${p.desiredJobRole}`
    );
    setSelectedThreadId(thread.id);
    markThreadReadByOwner(thread.id);
    setActiveTab('chat');
  };

  const handleOwnerScheduleAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aptModalParticipant) return;
    const vac = vacancies.find((v) => v.id === aptVacId);
    requestAppointment({
      participantId: aptModalParticipant.id,
      participantName: aptModalParticipant.fullName,
      participantEmail: aptModalParticipant.email,
      vacancyId: vac?.id,
      vacancyTitle: vac ? `${vac.title} (${vac.companyName})` : 'Owner Screening Consultation',
      requestedBy: 'Owner',
      preferredDate: aptDate,
      preferredTime: aptTime,
      mode: aptMode,
      purpose: aptPurpose,
    });
    updateParticipantStatus(aptModalParticipant.id, 'Interview Scheduled');
    setAptModalParticipant(null);
    setActiveTab('appointments');
  };

  const handleDownloadWorkflowJson = (fileName: string, jsonObj: unknown) => {
    const blob = new Blob([JSON.stringify(jsonObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyWorkflowJson = (id: string, jsonObj: unknown) => {
    navigator.clipboard.writeText(JSON.stringify(jsonObj, null, 2));
    setCopiedWorkflowId(id);
    setTimeout(() => setCopiedWorkflowId(null), 2000);
  };

  const activeThread = threads.find((t) => t.id === selectedThreadId) || threads[0];
  const activeThreadMessages = activeThread
    ? messages.filter((m) => m.threadId === activeThread.id)
    : [];
  const activePeerParticipant = activeThread
    ? participants.find(
        (p) =>
          p.id === activeThread.peerId ||
          p.email.toLowerCase() === activeThread.peerEmail.toLowerCase()
      )
    : undefined;
  const activePeerClient = activeThread
    ? clients.find(
        (c) =>
          c.id === activeThread.peerId ||
          c.email.toLowerCase() === activeThread.peerEmail.toLowerCase()
      )
    : undefined;
  const activeThreadPhone =
    activePeerParticipant?.whatsappNumber ||
    activePeerParticipant?.phone ||
    activePeerClient?.whatsappNumber ||
    activePeerClient?.phone ||
    '';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Boss Top Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-[#0F172A] p-6 text-white shadow-sm lg:flex-row lg:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#99F6E4]">
            R Shree Ganesh Placement Services • Boss Private Access Only
          </span>
          <h1 className="mt-2 text-2xl font-bold">Sunil Khilnani — Boss Control Center</h1>
          <p className="mt-1 text-xs text-slate-300">
            Easy Office Desk: View Full Candidate &amp; Resume Database • Manage Shop Clients •
            Post Job Vacancies • Fix Interviews &amp; Appointments
          </p>
        </div>

        <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {[
            { id: 'analytics' as const, label: 'Daily Summary', icon: BarChart3 },
            { id: 'participants' as const, label: `Full Database (${participants.length})`, icon: Database },
            { id: 'clients' as const, label: `Shops & Clients (${clients.length})`, icon: Building2 },
            {
              id: 'vacancies' as const,
              label: `Jobs & Banner (${vacancies.length})`,
              icon: Sparkles,
              badge: analytics.pendingClientVacs.length,
            },
            {
              id: 'appointments' as const,
              label: `Visits & Calls (${appointments.length})`,
              icon: CalendarClock,
            },
            {
              id: 'chat' as const,
              label: 'Messages',
              icon: MessageSquare,
              badge: unreadCount,
            },
            { id: 'automation' as const, label: 'WhatsApp & Auto-Sort', icon: Bot },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                  activeTab === tab.id
                    ? 'bg-white text-[#2563EB] shadow-sm'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
                {tab.badge && tab.badge > 0 ? (
                  <span className="ml-1 rounded-full bg-[#0D9488] px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: TRENDS & DATA ANALYSIS */}
      {activeTab === 'analytics' && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Candidates Database</span>
                <Users className="h-4 w-4 text-[#2563EB]" />
              </div>
              <p className="font-mono-num mt-2 text-3xl font-bold text-slate-900">
                {participants.length}
              </p>
              <p className="mt-1 text-xs text-emerald-700">
                Unencrypted Direct Records • {analytics.immediateJoiners} fast joiners
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Partner Clients</span>
                <Building2 className="h-4 w-4 text-[#0D9488]" />
              </div>
              <p className="font-mono-num mt-2 text-3xl font-bold text-slate-900">
                {clients.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {analytics.openVacsCount} Open Vacancies ({analytics.totalOpenings} seats)
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Active Appointments</span>
                <CalendarClock className="h-4 w-4 text-teal-700" />
              </div>
              <p className="font-mono-num mt-2 text-3xl font-bold text-slate-900">
                {analytics.activeAptCount}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {appointments.filter((a) => a.status === 'Requested').length} awaiting Sunil
                confirmation
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Placed Candidates</span>
                <Award className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="font-mono-num mt-2 text-3xl font-bold text-slate-900">
                {analytics.placedCount}{' '}
                <span className="text-base font-medium text-emerald-600">
                  ({analytics.placementRate}%)
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-500">Avg Expected: ₹{analytics.avgExpectedSalary} LPA</p>
            </div>
          </div>

          {analytics.pendingClientVacs.length > 0 && (
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#99F6E4] bg-[#F0FDFA] p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-bold text-amber-900">
                  {analytics.pendingClientVacs.length} Client Vacancy Form(s) Ready for Sunil
                  Khilnani to Enter into Vacancies DB
                </p>
                <p className="text-xs text-amber-800">
                  Approve to enter them into the live Vacancies Database and auto-generate a Gemini
                  Banner for candidates.
                </p>
              </div>
              <button
                onClick={() => setActiveTab('vacancies')}
                className="shrink-0 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E]"
              >
                Review &amp; Publish Client Vacancies
              </button>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
              <h2 className="text-base font-bold text-slate-900">
                6-Month Recruitment &amp; Placement Trends
              </h2>
              <p className="mb-4 text-xs text-slate-500">
                Candidate DB intake vs. Client Vacancies vs. Placements
              </p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={MONTHLY_TRENDS_DATA}>
                    <defs>
                      <linearGradient id="colorPart" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorPlace" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0D9488" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="participants"
                      name="Candidates"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#colorPart)"
                    />
                    <Area
                      type="monotone"
                      dataKey="vacancies"
                      name="Client Vacancies"
                      stroke="#0D9488"
                      strokeWidth={2}
                      fillOpacity={0}
                    />
                    <Area
                      type="monotone"
                      dataKey="placements"
                      name="Placements"
                      stroke="#0D9488"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#colorPlace)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
              <h2 className="text-base font-bold text-slate-900">
                Candidate Pipeline Breakdown
              </h2>
              <p className="text-xs text-slate-500">
                Live stages across {participants.length} stored candidates
              </p>
              <div className="mt-3 h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.pipelineData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {analytics.pipelineData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {analytics.pipelineData.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between rounded-lg bg-[#F8FAFC] px-2.5 py-1.5 text-xs"
                  >
                    <span className="flex items-center gap-1.5 text-slate-700">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.name}
                    </span>
                    <span className="font-mono-num font-bold text-slate-900">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-12">
              <h2 className="text-base font-bold text-slate-900">
                Supply vs. Demand by Industry Sector
              </h2>
              <p className="mb-4 text-xs text-slate-500">
                Candidates available in DB vs. Open Vacancy Seats
              </p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.categorySupplyDemand}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="fullName" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar
                      dataKey="Participants"
                      name="Candidates in DB"
                      fill="#2563EB"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="OpenVacancies"
                      name="Open Vacancy Seats"
                      fill="#0D9488"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CLIENTS MANAGEMENT (OWNER ADDS & MANAGES CLIENTS) */}
      {activeTab === 'clients' && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Clients Directory (Employer Partners)
              </h2>
              <p className="text-xs text-slate-500">
                Sunil Khilnani can register new Clients directly. Clients submit Vacancy Forms that
                enter your Vacancies Database upon approval.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setExcelImportTarget('clients')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#0F766E]"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Import Excel Sheet
              </button>
              <button
                onClick={() => setShowClientForm(!showClientForm)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <Plus className="h-4 w-4" />
                Add New Client
              </button>
            </div>
          </div>

          {showClientForm && (
            <form
              onSubmit={handleAddClient}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <h3 className="text-base font-bold text-slate-900">Register New Client Partner</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={cCompany}
                    onChange={(e) => setCCompany(e.target.value)}
                    placeholder="e.g., Horizon Logistics Pvt Ltd"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Contact Person (HR / Hiring Lead) *
                  </label>
                  <input
                    type="text"
                    required
                    value={cPerson}
                    onChange={(e) => setCPerson(e.target.value)}
                    placeholder="e.g., Kavita Nair"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Client Gmail *
                  </label>
                  <input
                    type="email"
                    required
                    value={cEmail}
                    onChange={(e) => setCEmail(e.target.value)}
                    placeholder="client.hr@gmail.com"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Phone *</label>
                  <input
                    type="text"
                    required
                    value={cPhone}
                    onChange={(e) => setCPhone(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    WhatsApp Number
                  </label>
                  <input
                    type="text"
                    value={cWhatsapp}
                    onChange={(e) => setCWhatsapp(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Industry</label>
                  <select
                    value={cIndustry}
                    onChange={(e) => setCIndustry(e.target.value as JobCategory)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">City *</label>
                  <input
                    type="text"
                    required
                    value={cCity}
                    onChange={(e) => setCCity(e.target.value)}
                    placeholder="Pune / Mumbai / Bengaluru"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">Owner Notes</label>
                  <input
                    type="text"
                    value={cNotes}
                    onChange={(e) => setCNotes(e.target.value)}
                    placeholder="Agreement terms, preferred hiring roles..."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowClientForm(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#2563EB] px-5 py-2 text-xs font-semibold text-white"
                >
                  Save Client to Directory
                </button>
              </div>
            </form>
          )}

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {clients.map((cli) => {
              const cliVacs = vacancies.filter(
                (v) =>
                  v.companyName.toLowerCase() === cli.companyName.toLowerCase() ||
                  v.clientEmail.toLowerCase() === cli.email.toLowerCase()
              );
              return (
                <div
                  key={cli.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded bg-[#2563EB]/10 px-2 py-0.5 text-[10px] font-bold text-[#2563EB]">
                        {cli.industry}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          cli.status === 'Blocked'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {cli.status}
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-base font-bold text-slate-900">
                      {cli.companyName}
                    </h3>
                    <p className="text-xs font-semibold text-[#0D9488]">
                      Contact: {cli.contactPerson}
                    </p>
                    {cli.website && (
                      <p className="mt-0.5 text-[11px] font-medium text-[#2563EB]">
                        Website: {cli.website}
                      </p>
                    )}
                    {cli.description && (
                      <p className="mt-1 text-[11px] text-slate-500">{cli.description}</p>
                    )}
                    <div className="mt-2.5 space-y-1 text-xs text-slate-600">
                      {!cli.email.endsWith('@rsg.local') && (
                        <p className="font-mono-num">{cli.email}</p>
                      )}
                      <p className="flex items-center gap-1.5 font-medium text-slate-800">
                        <Phone className="h-3.5 w-3.5 text-slate-400" /> {cli.phone} • {cli.city}
                      </p>
                      {hasDialablePhone(cli.phone) && (
                        <div className="flex gap-1.5 pt-1">
                          <a
                            href={toPhoneHref(cli.phone)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-bold text-[#2563EB] hover:bg-blue-100"
                          >
                            <Phone className="h-3 w-3" />
                            Call Client
                          </a>
                          <a
                            href={toWhatsAppHref(cli.whatsappNumber || cli.phone)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#DCFCE7] px-2.5 py-1 text-[11px] font-bold text-[#166534] hover:bg-emerald-200/70"
                          >
                            WhatsApp
                          </a>
                        </div>
                      )}
                    </div>
                    {cli.notes && (
                      <p className="mt-2.5 rounded-lg bg-[#F8FAFC] p-2.5 text-[11px] text-slate-600">
                        {cli.notes}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                    <span className="font-semibold text-slate-700">
                      {cliVacs.length} Vacancy Mandates
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateClientStatus(
                            cli.id,
                            cli.status === 'Blocked' ? 'Active' : 'Blocked'
                          )
                        }
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ${
                          cli.status === 'Blocked'
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                        }`}
                      >
                        <Ban className="h-3 w-3" />
                        {cli.status === 'Blocked' ? 'Approve Client' : 'Block'}
                      </button>
                      <button
                        onClick={() => {
                          const thread = ensureThreadForPeer(
                            'client',
                            cli.id,
                            `${cli.contactPerson} (${cli.companyName})`,
                            cli.email,
                            `Client Employer • ${cli.companyName}`
                          );
                          setSelectedThreadId(thread.id);
                          setActiveTab('chat');
                        }}
                        className="font-bold text-[#2563EB] hover:underline"
                      >
                        Message Client →
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: BOSS-FRIENDLY FULL DATABASE (PRIVATE TO OWNER LOGIN) */}
      {activeTab === 'participants' && (
        <div className="mt-6 space-y-5">
          {/* Plain-English Boss Database Header */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Private Office Database (Boss Login Only)
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-700">
                  Only visible to <strong>Sunil Khilnani</strong>. Tap <strong>Call</strong> or{' '}
                  <strong>WhatsApp</strong> directly on any candidate, read their uploaded resume
                  in one click, or download an Excel sheet anytime.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setExcelImportTarget('candidates')}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#1D4ED8]"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Import Excel Sheet
              </button>
              <button
                type="button"
                onClick={() => exportCandidatesSixSheetWorkbook(participants)}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#0D9488] px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#0F766E]"
              >
                <Download className="h-4 w-4" />
                Download 6-Tab Excel (.xlsx)
              </button>
              <button
                onClick={handleExportCSV}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-800"
              >
                <Download className="h-4 w-4" />
                Current Folder CSV (
                {dbSubTab === 'candidates'
                  ? filteredParticipants.length
                  : dbSubTab === 'resumes'
                    ? filteredResumes.length
                    : filteredAccounts.length}
                )
              </button>
            </div>
          </div>

          {/* 6 Clickable Category Folders (1 Master Database -> 6 Role Folders) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                <FolderOpen className="h-4 w-4 text-[#2563EB]" />
                6 Role Folders (Click any folder to open only those staff)
              </p>
              {partCatFilter !== 'All' && (
                <button
                  type="button"
                  onClick={() => setPartCatFilter('All')}
                  className="text-xs font-bold text-[#2563EB] hover:underline"
                >
                  Show All Folders
                </button>
              )}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
              <button
                type="button"
                onClick={() => setPartCatFilter('All')}
                className={`rounded-xl border p-3 text-left transition-all ${
                  partCatFilter === 'All'
                    ? 'border-[#0F172A] bg-[#0F172A] text-white shadow-sm'
                    : 'border-slate-200 bg-[#F8FAFC] text-slate-800 hover:border-slate-300'
                }`}
              >
                <p className="text-[11px] font-semibold opacity-80">All Staff</p>
                <p className="font-mono-num mt-0.5 text-lg font-extrabold">
                  {dbSubTab === 'resumes' ? resumes.length : participants.length}
                </p>
              </button>
              {CATEGORIES.map((cat) => {
                const count =
                  dbSubTab === 'resumes'
                    ? resumes.filter((r) => r.predictedCategory === cat).length
                    : participants.filter((p) => p.category === cat).length;
                const isActive = partCatFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPartCatFilter(cat)}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      isActive
                        ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-sm'
                        : 'border-slate-200 bg-[#F8FAFC] text-slate-800 hover:border-[#2563EB]/40 hover:bg-[#EFF6FF]/60'
                    }`}
                  >
                    <p className="truncate text-[11px] font-bold">{cat}</p>
                    <p
                      className={`font-mono-num mt-0.5 text-lg font-extrabold ${
                        isActive ? 'text-white' : 'text-[#2563EB]'
                      }`}
                    >
                      {count}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Simple Summary Cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => setDbSubTab('candidates')}
              className={`rounded-2xl border p-4 text-left transition-all ${
                dbSubTab === 'candidates'
                  ? 'border-[#2563EB] bg-[#EFF6FF] shadow-xs'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <p className="text-xs font-semibold text-slate-500">Total Job Seekers</p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-slate-900">
                {participants.length}
              </p>
              <p className="mt-1 text-[11px] font-medium text-[#2563EB]">
                Click to view full candidate list
              </p>
            </button>

            <button
              type="button"
              onClick={() => setDbSubTab('resumes')}
              className={`rounded-2xl border p-4 text-left transition-all ${
                dbSubTab === 'resumes'
                  ? 'border-[#0D9488] bg-[#F0FDFA] shadow-xs'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <p className="text-xs font-semibold text-slate-500">Uploaded Resumes</p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-[#0D9488]">
                {resumes.length}
              </p>
              <p className="mt-1 text-[11px] font-medium text-[#0D9488]">
                Sorted automatically by job type
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setDbSubTab('candidates');
                setPartStatusFilter(
                  partStatusFilter === 'Shortlisted' ? 'All' : 'Shortlisted'
                );
              }}
              className="rounded-2xl border border-slate-200 bg-white p-4 text-left transition-all hover:border-slate-300"
            >
              <p className="text-xs font-semibold text-slate-500">Ready / Shortlisted</p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-emerald-700">
                {
                  participants.filter(
                    (p) =>
                      p.status === 'Shortlisted' ||
                      p.status === 'Interview Scheduled' ||
                      p.status === 'Placed'
                  ).length
                }
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Candidates ready for shop &amp; CA interviews
              </p>
            </button>

            <button
              type="button"
              onClick={() => setDbSubTab('logins')}
              className={`rounded-2xl border p-4 text-left transition-all ${
                dbSubTab === 'logins'
                  ? 'border-[#2563EB] bg-[#EFF6FF] shadow-xs'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <p className="text-xs font-semibold text-slate-500">Website Sign-Ins</p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-slate-900">
                {candidateAccounts.length}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Registered candidate login details
              </p>
            </button>
          </div>

          {/* 1-Click Direct WhatsApp Auto-Message Picker */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-[#F0FDF4] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[#166534]">
                1-Click WhatsApp Auto-Message:
              </span>
              {WHATSAPP_TEMPLATES.map((tpl) => {
                const active = activeQuickTemplate === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setActiveQuickTemplate(tpl.id)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-all ${
                      active
                        ? 'border-[#166534] bg-[#16A34A] text-white shadow-xs'
                        : 'border-emerald-200 bg-white text-[#166534] hover:border-emerald-400'
                    }`}
                  >
                    {tpl.shortLabel}
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] font-medium text-emerald-800">
              Sender Locked:{' '}
              <strong>{automationConfig.ownerWhatsApp}</strong> (
              {automationConfig.whatsappDispatchMode === 'n8n_boss_api'
                ? 'n8n Cloud API'
                : 'Boss Device wa.me'}
              )
            </span>
          </div>

          {/* Database Safety: Backup, Restore & 1-Click Pre-Import Rollback */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <Database className="h-4 w-4 text-[#2563EB]" />
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Database Backup &amp; Safe Rollback Controls
                </p>
                <p className="text-[11px] text-slate-500">
                  Export full JSON snapshot before bulk edits or rollback your last Excel import in
                  1 click.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const json = exportDatabaseBackupJson();
                  const blob = new Blob([json], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `rsg_database_backup_${new Date().toISOString().slice(0, 10)}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                  showWebsiteAlert(
                    'Database JSON Backup Downloaded!',
                    'Keep this file safely in case you need to restore or migrate records.'
                  );
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#2563EB] hover:text-[#2563EB]"
              >
                <Download className="h-3.5 w-3.5" />
                Download Backup
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#0D9488] hover:text-[#0D9488]">
                <Upload className="h-3.5 w-3.5" />
                Restore Backup
                <input
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      const res = restoreDatabaseBackupJson(String(reader.result || ''));
                      if (!res.ok) {
                        showWebsiteAlert('Backup Restore Failed', res.error || 'Invalid file.');
                      }
                    };
                    reader.readAsText(f);
                    e.target.value = '';
                  }}
                />
              </label>
              {hasRollbackSnapshot && (
                <button
                  type="button"
                  onClick={() => {
                    const res = rollbackLastImport();
                    if (!res.ok) {
                      showWebsiteAlert('Rollback Unavailable', res.error || 'No snapshot found.');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Rollback Last Import
                </button>
              )}
            </div>
          </div>

          {/* Easy Sub-Tab Switcher + Search Bar */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex flex-wrap gap-2">
                {[
                  {
                    id: 'candidates' as const,
                    label: `1. All Candidates (${filteredParticipants.length})`,
                  },
                  {
                    id: 'resumes' as const,
                    label: `2. Uploaded Resumes (${filteredResumes.length})`,
                  },
                  {
                    id: 'logins' as const,
                    label: `3. Registered Logins (${filteredAccounts.length})`,
                  },
                ].map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      setDbSubTab(sub.id);
                      setDbPage(1);
                    }}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                      dbSubTab === sub.id
                        ? 'bg-[#0F172A] text-white shadow-xs'
                        : 'bg-[#F8FAFC] text-slate-700 hover:bg-slate-200/70'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              {(partQuery || partCatFilter !== 'All' || partStatusFilter !== 'All') && (
                <button
                  type="button"
                  onClick={() => {
                    setPartQuery('');
                    setPartCatFilter('All');
                    setPartStatusFilter('All');
                  }}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Clear All Filters
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={partQuery}
                  onChange={(e) => {
                    setPartQuery(e.target.value);
                    setDbPage(1);
                  }}
                  placeholder="Type name, phone number, area/city, or job wanted (e.g. Tally, Jeans, Sales)..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-9 pr-3 text-sm focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>

              {dbSubTab !== 'logins' && (
                <select
                  value={partCatFilter}
                  onChange={(e) => {
                    setPartCatFilter(e.target.value as 'All' | JobCategory);
                    setDbPage(1);
                  }}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm font-medium text-slate-800"
                >
                  <option value="All">All Job Types</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}

              {dbSubTab === 'candidates' && (
                <select
                  value={partStatusFilter}
                  onChange={(e) => {
                    setPartStatusFilter(e.target.value as 'All' | ParticipantStatus);
                    setDbPage(1);
                  }}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm font-medium text-slate-800"
                >
                  <option value="All">All Stages</option>
                  <option value="New Survey">New Inquiry</option>
                  <option value="Screened">Checked</option>
                  <option value="Shortlisted">Shortlisted</option>
                  <option value="Interview Scheduled">Interview Fixed</option>
                  <option value="Placed">Job Placed</option>
                </select>
              )}
            </div>
          </div>

          {/* VIEW 1: ALL CANDIDATES — FAST PAGINATED MOBILE CARDS + DESKTOP TABLE */}
          {dbSubTab === 'candidates' && (
            <div className="space-y-3">
              {/* Mobile & Tablet Clean Bio-Data Cards (Zero Lag, No Horizontal Scroll Needed) */}
              <div className="space-y-3 lg:hidden">
                {pagedParticipants.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                    No candidate matches your search. Click &ldquo;Clear All Filters&rdquo; above.
                  </div>
                ) : (
                  pagedParticipants.map((p, index) => (
                    <div
                      key={`mob-${p.id}`}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                              #{pageStartIdx + index + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => setInspectedParticipant(p)}
                              className="text-left text-base font-bold text-[#0F172A] hover:text-[#2563EB]"
                            >
                              {p.fullName}
                            </button>
                          </div>
                          <p className="mt-0.5 text-xs font-bold text-[#2563EB]">
                            {p.desiredJobRole} • {p.category}
                          </p>
                          <p className="font-mono-num mt-0.5 text-xs text-slate-600">{p.phone}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setInspectedParticipant(p)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#2563EB] px-3 py-2 text-xs font-bold text-white shadow-xs active:scale-95"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Bio-Data
                        </button>
                      </div>

                      <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-xl bg-[#F8FAFC] p-2.5 text-[11px] text-slate-700">
                        <div>
                          <span className="font-semibold text-slate-500">Area: </span>
                          {p.city}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-500">Exp: </span>
                          {p.experienceYears} yrs • ₹{p.expectedSalaryLPA}L
                        </div>
                        <div className="col-span-2 truncate">
                          <span className="font-semibold text-slate-500">Edu / Address: </span>
                          {p.education} — {p.fullAddress}
                        </div>
                        <div className="col-span-2 line-clamp-2 text-slate-600">
                          <span className="font-semibold text-slate-500">CV Summary: </span>
                          {p.resume.summaryText}
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {hasDialablePhone(p.phone) && (
                            <>
                              <a
                                href={toPhoneHref(p.phone)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] px-2.5 py-1.5 text-[11px] font-bold text-[#2563EB]"
                              >
                                <Phone className="h-3 w-3" /> Call
                              </a>
                              <button
                                type="button"
                                onClick={() => openWhatsAppForParticipant(p)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#16A34A] px-2.5 py-1.5 text-[11px] font-bold text-white"
                              >
                                WhatsApp
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setAptModalParticipant(p)}
                            className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1.5 text-[11px] font-bold text-teal-700"
                          >
                            <CalendarClock className="h-3 w-3" /> Slot
                          </button>
                        </div>

                        <select
                          aria-label="Update candidate status"
                          value={p.status}
                          onChange={(e) =>
                            updateParticipantStatus(p.id, e.target.value as ParticipantStatus)
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800"
                        >
                          <option value="New Survey">New Inquiry</option>
                          <option value="Screened">Checked</option>
                          <option value="Shortlisted">Shortlisted</option>
                          <option value="Interview Scheduled">Interview Fixed</option>
                          <option value="Placed">Job Placed</option>
                        </select>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Desktop Table View (Paginated for Instant Performance) */}
              <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs lg:block">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-bold uppercase tracking-wider text-slate-600">
                      <tr>
                        <th className="px-4 py-3.5">Sr.</th>
                        <th className="px-4 py-3.5">Name, Bio-Data &amp; Phone</th>
                        <th className="px-4 py-3.5">Area &amp; Education</th>
                        <th className="px-4 py-3.5">Job Wanted</th>
                        <th className="px-4 py-3.5">Work Exp &amp; Pay</th>
                        <th className="px-4 py-3.5">Stage</th>
                        <th className="px-4 py-3.5 text-right">Quick Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pagedParticipants.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="px-4 py-10 text-center text-sm text-slate-500"
                          >
                            No candidate matches your search. Click &ldquo;Clear All Filters&rdquo;
                            above to see everyone.
                          </td>
                        </tr>
                      ) : (
                        pagedParticipants.map((p, index) => (
                          <tr key={p.id} className="hover:bg-slate-50/70">
                            <td className="font-mono-num px-4 py-3.5 text-xs font-bold text-slate-400">
                              {pageStartIdx + index + 1}
                            </td>
                            <td className="px-4 py-3.5">
                              <button
                                type="button"
                                onClick={() => setInspectedParticipant(p)}
                                className="text-left font-bold text-slate-900 hover:text-[#2563EB] hover:underline"
                              >
                                {p.fullName}
                              </button>
                              <div className="font-mono-num text-xs text-slate-600">{p.phone}</div>
                              {!p.email.endsWith('@rsg.local') && (
                                <div className="text-[11px] text-slate-500">{p.email}</div>
                              )}
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setInspectedParticipant(p)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-2 py-1 text-[11px] font-bold text-white hover:bg-[#2563EB]"
                                >
                                  <Eye className="h-3 w-3" />
                                  Bio-Data
                                </button>
                                {hasDialablePhone(p.phone) && (
                                  <>
                                    <a
                                      href={toPhoneHref(p.phone)}
                                      className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] px-2 py-1 text-[11px] font-bold text-[#2563EB] hover:bg-blue-100"
                                    >
                                      <Phone className="h-3 w-3" />
                                      Call
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => openWhatsAppForParticipant(p)}
                                      title="Open WhatsApp directly with pre-filled message"
                                      className="inline-flex items-center gap-1 rounded-lg bg-[#16A34A] px-2 py-1 text-[11px] font-bold text-white hover:bg-[#15803D]"
                                    >
                                      WhatsApp
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openWhatsAppForParticipant(p, true)}
                                      title="Edit or pick custom WhatsApp message"
                                      className="inline-flex items-center gap-1 rounded-lg bg-[#DCFCE7] px-2 py-1 text-[10px] font-bold text-[#166534] hover:bg-emerald-200/70"
                                    >
                                      Edit Msg
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          <td className="px-4 py-3.5 text-xs">
                            <div className="font-bold text-slate-900">{p.city}</div>
                            <div className="mt-0.5 max-w-[210px] text-slate-600">
                              {p.fullAddress}
                            </div>
                            <div className="mt-1 text-[11px] font-medium text-slate-500">
                              {p.education}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-bold text-[#2563EB]">{p.desiredJobRole}</div>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                              <select
                                aria-label="Change category folder"
                                value={p.category}
                                onChange={(e) =>
                                  updateParticipantCategory(p.id, e.target.value as JobCategory)
                                }
                                className="rounded-md border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-bold text-slate-700"
                              >
                                {CATEGORIES.map((c) => (
                                  <option key={c} value={c}>
                                    Folder: {c}
                                  </option>
                                ))}
                              </select>
                              {p.aiCategorization && (
                                <span className="rounded bg-[#DCFCE7] px-1.5 py-0.5 text-[10px] font-bold text-[#166534]">
                                  Auto-Matched {p.aiCategorization.confidencePercent}%
                                </span>
                              )}
                            </div>
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {p.skills.slice(0, 3).map((s) => (
                                <span
                                  key={s}
                                  className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
                                >
                                  {s}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <div className="font-bold text-slate-900">
                              {p.experienceYears} Years
                            </div>
                            <div className="font-mono-num font-semibold text-emerald-700">
                              Expected: ₹{p.expectedSalaryLPA} LPA
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Joining: {p.noticePeriod}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <select
                              value={p.status}
                              onChange={(e) =>
                                updateParticipantStatus(
                                  p.id,
                                  e.target.value as ParticipantStatus
                                )
                              }
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800"
                            >
                              <option value="New Survey">New Inquiry</option>
                              <option value="Screened">Checked</option>
                              <option value="Shortlisted">Shortlisted</option>
                              <option value="Interview Scheduled">Interview Fixed</option>
                              <option value="Placed">Job Placed</option>
                            </select>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex flex-col items-end gap-1.5 sm:flex-row sm:items-center">
                              <button
                                onClick={() => setInspectedParticipant(p)}
                                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-200"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Bio-Data
                              </button>
                              <button
                                onClick={() => setAptModalParticipant(p)}
                                title="Fix Interview / Office Visit"
                                className="rounded-lg bg-teal-50 p-2 text-teal-700 hover:bg-teal-100"
                              >
                                <CalendarClock className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleOpenChatWithParticipant(p)}
                                title="Send Website Message"
                                className="rounded-lg bg-[#2563EB]/10 p-2 text-[#2563EB] hover:bg-[#2563EB]/20"
                              >
                                <MessageSquare className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 2: UPLOADED RESUMES FOLDER (FAST PAGINATION + MOBILE CARDS) */}
          {dbSubTab === 'resumes' && (
            <div className="space-y-3">
              {/* Mobile Resume Cards */}
              <div className="space-y-3 lg:hidden">
                {pagedResumes.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                    No uploaded resumes match your search.
                  </div>
                ) : (
                  pagedResumes.map((res, idx) => (
                    <div
                      key={`mob-res-${res.id}`}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                              #{pageStartIdx + idx + 1}
                            </span>
                            <p className="truncate text-sm font-bold text-slate-900">
                              {res.candidateName}
                            </p>
                          </div>
                          <p className="mt-0.5 text-xs font-semibold text-[#2563EB]">
                            {res.desiredJobInput}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500">
                            {res.fileName} • {res.fileSizeKB} KB
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-[10px] font-bold text-[#166534]">
                          {res.predictedCategory}
                        </span>
                      </div>

                      <p className="mt-2.5 line-clamp-3 rounded-xl bg-[#F8FAFC] p-2.5 text-xs leading-relaxed text-slate-700">
                        {res.rawText}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openWhatsAppForResume(res)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#16A34A] px-2.5 py-1.5 text-xs font-bold text-white"
                          >
                            WhatsApp
                          </button>
                          <button
                            type="button"
                            onClick={() => openWhatsAppForResume(res, true)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#DCFCE7] px-2.5 py-1.5 text-[11px] font-bold text-[#166534]"
                          >
                            Edit
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setInspectedResume(res)}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#2563EB] px-3 py-1.5 text-xs font-bold text-white"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Read Full Bio-Data
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Desktop Resume Table */}
              <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs lg:block">
                <div className="flex items-center justify-between border-b border-slate-200 bg-[#F8FAFC] px-5 py-3.5">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Uploaded Candidate Resumes ({filteredResumes.length})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Every resume uploaded on the website is saved here and grouped by job type
                      automatically.
                    </p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase tracking-wider text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Sr.</th>
                      <th className="px-4 py-3">Candidate Name</th>
                      <th className="px-4 py-3">File Name &amp; Date</th>
                      <th className="px-4 py-3">Job Wanted</th>
                      <th className="px-4 py-3">Matched Group</th>
                      <th className="px-4 py-3">Summary</th>
                      <th className="px-4 py-3 text-right">Read</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagedResumes.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                          No uploaded resumes match your search.
                        </td>
                      </tr>
                    ) : (
                      pagedResumes.map((res, idx) => (
                        <tr key={res.id} className="hover:bg-slate-50/70">
                          <td className="font-mono-num px-4 py-3 font-bold text-slate-400">
                            {pageStartIdx + idx + 1}
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-sm font-bold text-slate-900">
                              {res.candidateName}
                            </div>
                            <div className="font-mono-num text-[11px] text-slate-500">
                              {res.candidateEmail}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-bold text-[#2563EB]">{res.fileName}</div>
                            <div className="text-[11px] text-slate-500">
                              {res.fileSizeKB} KB • {res.uploadedAt}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-800">
                            {res.desiredJobInput}
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded-full bg-[#DCFCE7] px-2.5 py-1 text-[11px] font-bold text-[#166534]">
                              {res.predictedCategory} ({res.confidencePercent}%)
                            </span>
                          </td>
                          <td className="max-w-xs px-4 py-3 text-slate-600">
                            <p className="line-clamp-2">{res.rawText}</p>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openWhatsAppForResume(res)}
                                title="Extract number from CV & open WhatsApp ready to send"
                                className="inline-flex items-center gap-1 rounded-lg bg-[#16A34A] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#15803D]"
                              >
                                WhatsApp
                              </button>
                              <button
                                type="button"
                                onClick={() => openWhatsAppForResume(res, true)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#DCFCE7] px-2 py-1.5 text-[11px] font-bold text-[#166534] hover:bg-emerald-200/70"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setInspectedResume(res)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] px-3 py-1.5 text-xs font-bold text-[#2563EB] hover:bg-blue-100"
                              >
                                <FileText className="h-3.5 w-3.5" />
                                Read Full
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 3: REGISTERED CANDIDATE LOGINS */}
          {dbSubTab === 'logins' && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-200 bg-[#F8FAFC] px-5 py-3.5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Registered Website Sign-Ins ({filteredAccounts.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Candidates who created a sign-in on the website so they can upload resumes or
                    check interview updates.
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase tracking-wider text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Sr.</th>
                      <th className="px-4 py-3">Full Name</th>
                      <th className="px-4 py-3">Email / Gmail</th>
                      <th className="px-4 py-3">Phone &amp; WhatsApp</th>
                      <th className="px-4 py-3">Sign-In Password</th>
                      <th className="px-4 py-3">Joined Date</th>
                      <th className="px-4 py-3">Account State</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagedAccounts.map((acc, idx) => (
                      <tr key={acc.id} className="hover:bg-slate-50/70">
                        <td className="font-mono-num px-4 py-3 font-bold text-slate-400">
                          {pageStartIdx + idx + 1}
                        </td>
                        <td className="px-4 py-3 text-sm font-bold text-slate-900">
                          {acc.fullName}
                        </td>
                        <td className="font-mono-num px-4 py-3 text-slate-700">{acc.email}</td>
                        <td className="px-4 py-3">
                          <div className="font-mono-num font-semibold text-slate-800">
                            {acc.phone}
                          </div>
                          <div className="mt-1 flex gap-1.5">
                            <a
                              href={toPhoneHref(acc.phone)}
                              className="rounded bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-bold text-[#2563EB]"
                            >
                              Call
                            </a>
                            <a
                              href={toWhatsAppHref(acc.phone)}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#166534]"
                            >
                              WhatsApp
                            </a>
                          </div>
                        </td>
                        <td className="font-mono-num px-4 py-3 text-amber-800">{acc.password}</td>
                        <td className="px-4 py-3 text-slate-500">{acc.createdAt}</td>
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                            {acc.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Fast Pagination Controls for Full Database */}
          {activeListCount > DB_PAGE_SIZE && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
              <p className="text-xs font-medium text-slate-600">
                Showing{' '}
                <strong className="text-slate-900">
                  {pageStartIdx + 1}–{showAllDbRows ? activeListCount : Math.min(pageStartIdx + DB_PAGE_SIZE, activeListCount)}
                </strong>{' '}
                of <strong className="text-slate-900">{activeListCount}</strong> records
              </p>

              <div className="flex flex-wrap items-center gap-2">
                {!showAllDbRows && (
                  <>
                    <button
                      type="button"
                      disabled={safeDbPage <= 1}
                      onClick={() => setDbPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Prev
                    </button>
                    <span className="font-mono-num px-2 text-xs font-bold text-slate-700">
                      Page {safeDbPage} / {totalDbPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeDbPage >= totalDbPages}
                      onClick={() => setDbPage((p) => Math.min(totalDbPages, p + 1))}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowAllDbRows((v) => !v);
                    setDbPage(1);
                  }}
                  className="rounded-xl border border-[#2563EB]/30 bg-[#EFF6FF] px-3 py-1.5 text-xs font-bold text-[#2563EB] hover:bg-blue-100"
                >
                  {showAllDbRows ? 'Fast 20 / Page' : `Load All (${activeListCount})`}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: VACANCIES DATABASE & GEMINI AI BANNER GENERATOR */}
      {activeTab === 'vacancies' && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Vacancies Database &amp; Gemini AI Banner Studio
              </h2>
              <p className="text-xs text-slate-500">
                Enter vacancy details to automatically generate a Gemini-style promotional banner
                and publish directly to the Candidates Vacancies Page.
              </p>
            </div>
            <button
              onClick={() => setShowVacancyForm(!showVacancyForm)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Sparkles className="h-4 w-4 text-[#5EEAD4]" />
              {showVacancyForm ? 'Hide Banner Studio' : 'Create Vacancy + Gemini Banner'}
            </button>
          </div>

          {vacancySuccessNotice && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {vacancySuccessNotice}
              </span>
              <button
                onClick={() => setVacancySuccessNotice(null)}
                className="font-bold hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Reported Jobs Safety Moderation Queue */}
          {jobReports.length > 0 && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-700">
                <Flag className="h-4 w-4" />
                Reported Job Alerts ({jobReports.length}) — Admin Moderation
              </div>
              <div className="mt-3 grid gap-2.5 md:grid-cols-2">
                {jobReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-white px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-900">
                        {rep.vacancyTitle} ({rep.companyName})
                      </p>
                      <p className="text-rose-700">
                        Reason: {rep.reason}
                        {rep.details ? ` — ${rep.details}` : ''}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Reported by {rep.reportedByEmail} • {rep.createdAt}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteVacancy(rep.vacancyId)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Spam
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {showVacancyForm && (
            <div className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:grid-cols-12">
              <form onSubmit={handleCreateVacancyWithBanner} className="space-y-4 lg:col-span-7">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Sparkles className="h-4 w-4 text-[#0D9488]" />
                  <h3 className="text-base font-bold text-slate-900">
                    1. Enter Vacancy Posting Details
                  </h3>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Job Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={vTitle}
                      onChange={(e) => setVTitle(e.target.value)}
                      placeholder="e.g., Jeans Counter Salesman / Tally Accountant"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Client Company *
                    </label>
                    <input
                      type="text"
                      required
                      value={vCompany}
                      onChange={(e) => setVCompany(e.target.value)}
                      placeholder="e.g., Mahalaxmi Denim & Jeans Wholesale"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Client Gmail
                    </label>
                    <input
                      type="email"
                      value={vClientEmail}
                      onChange={(e) => setVClientEmail(e.target.value)}
                      placeholder="client.hr@gmail.com"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Category</label>
                    <select
                      value={vCategory}
                      onChange={(e) => setVCategory(e.target.value as JobCategory)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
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
                      value={vLocation}
                      onChange={(e) => setVLocation(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Salary Range (LPA) *
                    </label>
                    <input
                      type="text"
                      required
                      value={vSalary}
                      onChange={(e) => setVSalary(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Min Exp</label>
                      <input
                        type="number"
                        min={0}
                        value={vExpMin}
                        onChange={(e) => setVExpMin(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Max Exp</label>
                      <input
                        type="number"
                        min={0}
                        value={vExpMax}
                        onChange={(e) => setVExpMax(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Seats</label>
                      <input
                        type="number"
                        min={1}
                        value={vOpenings}
                        onChange={(e) => setVOpenings(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Mode</label>
                      <select
                        value={vWorkMode}
                        onChange={(e) => setVWorkMode(e.target.value as Vacancy['workMode'])}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-sm"
                      >
                        <option value="On-site">On-site</option>
                        <option value="Hybrid">Hybrid</option>
                        <option value="Remote">Remote</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Urgency</label>
                      <select
                        value={vUrgency}
                        onChange={(e) => setVUrgency(e.target.value as Vacancy['urgency'])}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-sm"
                      >
                        <option value="Normal">Normal</option>
                        <option value="High">High</option>
                        <option value="Immediate">Immediate</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Required Skills (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={vSkills}
                      onChange={(e) => setVSkills(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Gemini Banner Theme
                    </label>
                    <select
                      value={vBannerTheme}
                      onChange={(e) => setVBannerTheme(e.target.value as BannerTheme)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                    >
                      {Object.entries(BANNER_THEMES).map(([key, val]) => (
                        <option key={key} value={key}>
                          {val.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Role Description *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={vDesc}
                    onChange={(e) => setVDesc(e.target.value)}
                    placeholder="Enter role overview and key requirements..."
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleGenerateGeminiBanner}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D9488] bg-[#F0FDFA] px-4 py-2.5 text-xs font-semibold text-[#0F766E] hover:bg-amber-100"
                  >
                    <Sparkles className="h-4 w-4 text-[#0D9488]" />
                    Generate Gemini Banner Preview
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Publish Vacancy &amp; Banner to Candidates
                  </button>
                </div>
              </form>

              {/* Right: Live Gemini Banner Preview */}
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 lg:col-span-5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    2. Live Gemini-Style Banner Preview
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Download as 1200×630 PNG for WhatsApp/LinkedIn or publish straight to the
                    Candidates Vacancies Page.
                  </p>

                  <div className="mt-4">
                    <VacancyBannerPreview
                      banner={
                        generatedBanner ||
                        generateGeminiStyleBanner({
                          title: vTitle || 'Jeans Counter Sales & Showroom Executive',
                          companyName: vCompany || 'Mahalaxmi Denim & Jeans Wholesale',
                          location: vLocation || 'Ulhasnagar',
                          salaryRangeLPA: vSalary || '₹18,000 – ₹28,000 / mo',
                          experienceMin: Number(vExpMin),
                          experienceMax: Number(vExpMax),
                          skillsRequired: vSkills.split(',').map((s) => s.trim()),
                          urgency: vUrgency,
                          theme: vBannerTheme,
                        })
                      }
                      title={vTitle || 'Jeans Counter Sales & Showroom Executive'}
                      companyName={vCompany || 'Mahalaxmi Denim & Jeans Wholesale'}
                      location={vLocation || 'Ulhasnagar'}
                      salaryRangeLPA={vSalary || '₹18,000 – ₹28,000 / mo'}
                    />
                  </div>
                </div>

                <p className="mt-4 text-[11px] text-slate-500">
                  Tip: When you click &ldquo;Publish Vacancy &amp; Banner to Candidates&rdquo;, this
                  visual banner attaches to the vacancy card so job seekers can inspect it and
                  message Sunil Khilnani immediately.
                </p>
              </div>
            </div>
          )}

          {/* Existing Vacancies List */}
          <div className="grid gap-4 md:grid-cols-2">
            {vacancies.map((v) => {
              const jobApps = jobApplications.filter((a) => a.vacancyId === v.id);
              return (
                <div
                  key={v.id}
                  className={`rounded-2xl border p-5 ${
                    v.status === 'Pending Owner Review'
                      ? 'border-amber-300 bg-[#F0FDFA]/50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[#2563EB]/10 px-2 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                          {v.category}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500">
                          From {v.postedBy} • {v.employmentType}
                        </span>
                        {v.banner && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-[#0F766E]">
                            <Sparkles className="h-3 w-3" /> Banner Ready
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-base font-bold text-slate-900">{v.title}</h3>
                      <p className="text-xs font-semibold text-[#0D9488]">
                        {v.companyName} • {v.location}
                      </p>
                    </div>

                    <select
                      value={v.status}
                      onChange={(e) =>
                        updateVacancyStatus(v.id, e.target.value as VacancyStatus)
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                    >
                      <option value="Open">Open</option>
                      <option value="Pending Owner Review">Pending Review</option>
                      <option value="Paused">Paused</option>
                      <option value="Filled">Closed / Filled</option>
                    </select>
                  </div>

                  {v.banner && (
                    <div className="mt-3">
                      <VacancyBannerPreview
                        banner={v.banner}
                        title={v.title}
                        companyName={v.companyName}
                        location={v.location}
                        salaryRangeLPA={v.salaryRangeLPA}
                        compact
                      />
                    </div>
                  )}

                  <p className="mt-3 text-xs leading-relaxed text-slate-600">{v.description}</p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                    <span className="font-mono-num font-semibold text-emerald-700">
                      {v.salaryRangeLPA} • {v.openingsCount} seats
                    </span>
                    <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
                      <button
                        type="button"
                        onClick={() => setApplicantsModalVacancy(v)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] px-2.5 py-1.5 text-[11px] font-bold text-[#2563EB] hover:bg-blue-100"
                      >
                        <Users className="h-3.5 w-3.5" />
                        Applicants ({jobApps.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingVacancy(v)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteVacancy(v.id)}
                        title="Delete Job Posting"
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      {!v.banner && (
                        <button
                          onClick={() =>
                            attachVacancyBanner(
                              v.id,
                              generateGeminiStyleBanner({
                                title: v.title,
                                companyName: v.companyName,
                                location: v.location,
                                salaryRangeLPA: v.salaryRangeLPA,
                                experienceMin: v.experienceMin,
                                experienceMax: v.experienceMax,
                                skillsRequired: v.skillsRequired,
                                urgency: v.urgency,
                                theme: 'indigo-gold',
                              })
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-[#F0FDFA] px-2.5 py-1.5 text-[11px] font-semibold text-[#0F766E]"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Banner
                        </button>
                      )}
                      {v.status === 'Pending Owner Review' && (
                        <button
                          onClick={() => handleApproveAndGenerateBanner(v)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-800"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve &amp; Publish
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: APPOINTMENTS DESK */}
      {activeTab === 'appointments' && (
        <div className="mt-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            Appointments &amp; Interview Coordination (Sunil Khilnani)
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {appointments.map((apt) => (
              <div
                key={apt.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Requested by {apt.requestedBy}
                    </span>
                    <h3 className="mt-0.5 text-base font-bold text-slate-900">
                      {apt.participantName}
                    </h3>
                    <p className="font-mono-num text-xs text-slate-500">
                      {apt.participantEmail}
                    </p>
                  </div>

                  <select
                    value={apt.status}
                    onChange={(e) =>
                      updateAppointmentStatus(apt.id, e.target.value as AppointmentStatus)
                    }
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                      apt.status === 'Confirmed'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : apt.status === 'Requested'
                          ? 'border-[#99F6E4] bg-[#F0FDFA] text-amber-800'
                          : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    <option value="Requested">Requested</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Rescheduled">Rescheduled</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                {apt.vacancyTitle && (
                  <p className="mt-2.5 text-xs font-semibold text-[#0D9488]">
                    Target Vacancy: {apt.vacancyTitle}
                  </p>
                )}
                <p className="mt-1.5 text-xs text-slate-600">{apt.purpose}</p>

                <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
                  <span>
                    Slot: <strong className="text-slate-800">{apt.preferredDate}</strong> at{' '}
                    <strong className="text-slate-800">{apt.preferredTime}</strong>
                  </span>
                  <span>
                    Mode: <strong className="text-slate-800">{apt.mode}</strong>
                  </span>
                </div>

                {apt.status === 'Requested' && (
                  <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                    <button
                      onClick={() =>
                        updateAppointmentStatus(
                          apt.id,
                          'Confirmed',
                          'Confirmed by Sunil Khilnani. Please join on time.'
                        )
                      }
                      className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      Confirm Slot
                    </button>
                    <button
                      onClick={() =>
                        updateAppointmentStatus(
                          apt.id,
                          'Rescheduled',
                          'Sunil Khilnani will share an alternate slot in chat.'
                        )
                      }
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Mark Reschedule
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: DIRECT CHAT INBOX */}
      {activeTab === 'chat' && (
        <div className="mt-6 grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:grid-cols-12">
          <div className="border-b border-slate-200 bg-[#F8FAFC] md:col-span-4 md:border-b-0 md:border-r">
            <div className="border-b border-slate-200 px-4 py-3.5">
              <h2 className="text-sm font-bold text-slate-900">
                Candidates &amp; Clients Inbox
              </h2>
            </div>
            <div className="max-h-[460px] divide-y divide-slate-100 overflow-y-auto">
              {threads.map((t) => {
                const threadUnread = messages.filter(
                  (m) => m.threadId === t.id && !m.readByOwner
                ).length;
                const active = activeThread?.id === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setSelectedThreadId(t.id);
                      markThreadReadByOwner(t.id);
                    }}
                    className={`w-full px-4 py-3.5 text-left transition-colors ${
                      active ? 'bg-white ring-inset ring-2 ring-[#2563EB]/20' : 'hover:bg-white/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-bold text-slate-900">
                        {t.peerName}
                      </span>
                      {threadUnread > 0 && (
                        <span className="rounded-full bg-[#0D9488] px-2 py-0.5 text-[10px] font-bold text-white">
                          {threadUnread}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] font-medium text-slate-500">
                      {t.peerSubtitle}
                    </p>
                    <span
                      className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                        t.peerRole === 'client'
                          ? 'bg-[#F0FDFA] text-[#0F766E]'
                          : 'bg-teal-50 text-teal-800'
                      }`}
                    >
                      {t.peerRole}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col md:col-span-8">
            {activeThread ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{activeThread.peerName}</h3>
                    <p className="font-mono-num text-xs text-slate-500">
                      {hasDialablePhone(activeThreadPhone) ? `${activeThreadPhone} • ` : ''}
                      {!activeThread.peerEmail.endsWith('@rsg.local')
                        ? `${activeThread.peerEmail} • `
                        : ''}
                      {activeThread.peerSubtitle}
                    </p>
                  </div>
                  {activePeerParticipant && (
                    <button
                      type="button"
                      onClick={() => openWhatsAppForParticipant(activePeerParticipant)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#DCFCE7] px-3 py-1.5 text-xs font-bold text-[#166534] hover:bg-emerald-200/70"
                    >
                      Open WhatsApp Templates
                    </button>
                  )}
                </div>

                <div className="h-72 space-y-3 overflow-y-auto bg-[#F8FAFC] p-5">
                  {activeThreadMessages.map((m) => {
                    const isOwner = m.senderRole === 'owner';
                    return (
                      <div
                        key={m.id}
                        className={`flex ${isOwner ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-md whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                            isOwner
                              ? 'bg-[#2563EB] text-white'
                              : 'border border-slate-200 bg-white text-slate-800'
                          }`}
                        >
                          <div className="mb-1 flex items-center justify-between gap-3 text-[10px] opacity-75">
                            <span className="font-semibold">{m.senderName}</span>
                            <span>
                              {new Date(m.timestamp).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p>{m.text}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Quick Message Options Bar (Terms, Interview Line-Up, Follow-Up, etc.) */}
                <div className="border-t border-slate-200 bg-slate-50/70 px-4 py-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Quick Message Options (Click to fill message):
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {WHATSAPP_TEMPLATES.map((tpl) => {
                      const matchedVac =
                        vacancies.find(
                          (v) => v.status === 'Open' && v.category === activePeerParticipant?.category
                        ) || vacancies[0];
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() =>
                            setChatReply(
                              generateWhatsAppTemplateMessage(tpl.id, {
                                candidateName: activeThread.peerName,
                                jobRole: activePeerParticipant?.desiredJobRole,
                                category: activePeerParticipant?.category,
                                vacancy: matchedVac,
                              })
                            )
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-[#2563EB] hover:text-[#2563EB]"
                        >
                          {tpl.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!chatReply.trim()) return;
                    sendChatMessage(activeThread.id, chatReply);
                    setChatReply('');
                  }}
                  className="flex flex-col gap-2.5 border-t border-slate-200 p-4 sm:flex-row sm:items-end"
                >
                  <textarea
                    rows={2}
                    value={chatReply}
                    onChange={(e) => setChatReply(e.target.value)}
                    placeholder={`Type message or pick a quick option above for ${activeThread.peerName}...`}
                    className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2 text-sm focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  />
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1D4ED8]"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Save to Inbox
                    </button>
                    {hasDialablePhone(activeThreadPhone) && (
                      <button
                        type="button"
                        onClick={() => {
                          const text =
                            chatReply.trim() ||
                            generateWhatsAppTemplateMessage('terms', {
                              candidateName: activeThread.peerName,
                              jobRole: activePeerParticipant?.desiredJobRole,
                              category: activePeerParticipant?.category,
                            });
                          window.open(
                            buildWhatsAppUrl(activeThreadPhone, text),
                            '_blank',
                            'noopener,noreferrer'
                          );
                          sendChatMessage(
                            activeThread.id,
                            `[WhatsApp Sent to ${activeThreadPhone}]\n${text}`,
                            OWNER_ACCOUNT
                          );
                          setChatReply('');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#15803D]"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Send on WhatsApp
                      </button>
                    )}
                  </div>
                </form>
              </>
            ) : (
              <div className="flex h-96 items-center justify-center text-sm text-slate-500">
                Select a conversation thread on the left.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 7: AI, n8n & WHATSAPP AUTOMATION HUB */}
      {activeTab === 'automation' && (
        <div className="mt-6 space-y-6">
          {/* Trained AI Resume Categorizer Model Panel */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-4 md:flex-row md:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2563EB] text-white">
                  <BrainCircuit className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">
                    {resumeModelStats.modelName} ({resumeModelStats.version})
                  </h2>
                  <p className="text-xs text-[#475569]">
                    Trained on domain resumes + every live vacancy requirement in your Vacancies
                    Database. Automatically categorizes uploaded candidate resumes.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  retrainResumeModel();
                  setModelRetrainedNotice(true);
                  setTimeout(() => setModelRetrainedNotice(false), 3000);
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {modelRetrainedNotice ? 'Model Retrained!' : 'Retrain Model on Latest DB'}
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-[#F8FAFC] p-3.5 ring-1 ring-[#E2E8F0]">
                <p className="text-[11px] font-medium text-[#475569]">Training Accuracy</p>
                <p className="font-mono-num mt-1 text-xl font-bold text-[#166534]">
                  {resumeModelStats.trainingAccuracyPercent}%
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] p-3.5 ring-1 ring-[#E2E8F0]">
                <p className="text-[11px] font-medium text-[#475569]">Training Samples</p>
                <p className="font-mono-num mt-1 text-xl font-bold text-[#0F172A]">
                  {resumeModelStats.trainingSamplesCount}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] p-3.5 ring-1 ring-[#E2E8F0]">
                <p className="text-[11px] font-medium text-[#475569]">Live Vacancy Signals</p>
                <p className="font-mono-num mt-1 text-xl font-bold text-[#2563EB]">
                  {resumeModelStats.liveVacancySignalsCount}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] p-3.5 ring-1 ring-[#E2E8F0]">
                <p className="text-[11px] font-medium text-[#475569]">Vocabulary Tokens</p>
                <p className="font-mono-num mt-1 text-xl font-bold text-[#0D9488]">
                  {resumeModelStats.vocabularySize}
                </p>
              </div>
            </div>

            {/* Live Model Sandbox */}
            <div className="mt-5 grid gap-4 rounded-xl bg-[#F8FAFC] p-4 ring-1 ring-[#E2E8F0] lg:grid-cols-12">
              <div className="lg:col-span-6">
                <label className="block text-xs font-bold text-[#0F172A]">
                  Test Trained Model (Paste Any Resume Text)
                </label>
                <textarea
                  rows={3}
                  value={sandboxResumeText}
                  onChange={(e) => setSandboxResumeText(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs text-[#0F172A]"
                />
              </div>
              <div className="lg:col-span-6">
                {sandboxPrediction ? (
                  <div className="rounded-xl bg-white p-3.5 ring-1 ring-[#E2E8F0]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#2563EB]">
                        Predicted: {sandboxPrediction.predictedCategory}
                      </span>
                      <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#166534]">
                        {sandboxPrediction.confidencePercent}% Confidence
                      </span>
                    </div>
                    <p className="mt-2 text-[11px] font-semibold text-[#475569]">
                      Extracted Skills:{' '}
                      <span className="text-[#0F172A]">
                        {sandboxPrediction.extractedSkills.join(', ') || 'None detected'}
                      </span>
                    </p>
                    <p className="mt-1 text-[11px] font-semibold text-[#0D9488]">
                      Top DB Vacancy Match:{' '}
                      {sandboxPrediction.matchedVacancies[0]
                        ? `${sandboxPrediction.matchedVacancies[0].vacancyTitle} (${sandboxPrediction.matchedVacancies[0].matchPercent}% fit)`
                        : 'No open vacancies'}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-[#475569]">
                    Enter at least 8 characters to run live classification.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* WhatsApp & Webhook Settings */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
              <div className="flex items-center gap-2">
                <Webhook className="h-5 w-5 text-[#0D9488]" />
                <h2 className="text-base font-bold text-slate-900">
                  Sunil Khilnani WhatsApp &amp; n8n Bridge
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Connect your n8n instance and WhatsApp Business Cloud API so candidate forms, client
                vacancies, and messages automate hands-free.
              </p>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Owner WhatsApp Number (Sunil Khilnani)
                  </label>
                  <input
                    type="text"
                    value={automationConfig.ownerWhatsApp}
                    onChange={(e) =>
                      updateAutomationConfig({ ownerWhatsApp: e.target.value })
                    }
                    className="font-mono-num mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Boss Sender Dispatch Mode (Stops Using Developer WhatsApp)
                  </label>
                  <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateAutomationConfig({ whatsappDispatchMode: 'n8n_boss_api' })
                      }
                      className={`rounded-xl border px-3 py-2 text-left text-xs transition-all ${
                        (automationConfig.whatsappDispatchMode || 'n8n_boss_api') === 'n8n_boss_api'
                          ? 'border-[#166534] bg-[#DCFCE7] text-[#166534] font-bold'
                          : 'border-slate-200 bg-[#F8FAFC] text-slate-700'
                      }`}
                    >
                      Boss API via n8n (Recommended)
                      <span className="mt-0.5 block text-[10px] font-normal text-slate-600">
                        Always sends from {automationConfig.ownerWhatsApp} via Workflow 05
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateAutomationConfig({ whatsappDispatchMode: 'device_whatsapp_web' })
                      }
                      className={`rounded-xl border px-3 py-2 text-left text-xs transition-all ${
                        automationConfig.whatsappDispatchMode === 'device_whatsapp_web'
                          ? 'border-slate-900 bg-slate-900 text-white font-bold'
                          : 'border-slate-200 bg-[#F8FAFC] text-slate-700'
                      }`}
                    >
                      Boss Device WhatsApp Web (wa.me)
                      <span
                        className={`mt-0.5 block text-[10px] font-normal ${
                          automationConfig.whatsappDispatchMode === 'device_whatsapp_web'
                            ? 'text-slate-300'
                            : 'text-slate-600'
                        }`}
                      >
                        Use only on Sunil’s PC/phone signed into 9370622591
                      </span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    n8n Production Webhook Base URL
                  </label>
                  <input
                    type="url"
                    value={automationConfig.n8nWebhookBaseUrl}
                    onChange={(e) =>
                      updateAutomationConfig({ n8nWebhookBaseUrl: e.target.value })
                    }
                    className="font-mono-num mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
                  />
                </div>

                <div className="space-y-2.5 pt-1 text-xs">
                  <label className="flex items-center justify-between rounded-xl bg-[#F8FAFC] px-3.5 py-2.5">
                    <span className="font-medium text-slate-800">
                      WhatsApp Alert on New Candidate DB Entry
                    </span>
                    <input
                      type="checkbox"
                      checked={automationConfig.autoNotifyWhatsAppOnCandidate}
                      onChange={(e) =>
                        updateAutomationConfig({
                          autoNotifyWhatsAppOnCandidate: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#2563EB]"
                    />
                  </label>

                  <label className="flex items-center justify-between rounded-xl bg-[#F8FAFC] px-3.5 py-2.5">
                    <span className="font-medium text-slate-800">
                      WhatsApp Alert on Client Vacancy Form
                    </span>
                    <input
                      type="checkbox"
                      checked={automationConfig.autoNotifyWhatsAppOnClientVacancy}
                      onChange={(e) =>
                        updateAutomationConfig({
                          autoNotifyWhatsAppOnClientVacancy: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#2563EB]"
                    />
                  </label>

                  <label className="flex items-center justify-between rounded-xl bg-[#F8FAFC] px-3.5 py-2.5">
                    <span className="font-medium text-slate-800">
                      Auto-Generate Gemini Banner on Publish
                    </span>
                    <input
                      type="checkbox"
                      checked={automationConfig.autoGenerateGeminiBanner}
                      onChange={(e) =>
                        updateAutomationConfig({ autoGenerateGeminiBanner: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#2563EB]"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      triggerAutomationEvent(
                        '01 • Candidate Intake → DB + Owner WhatsApp',
                        'Manual Test Webhook Fired by Sunil Khilnani',
                        `WhatsApp (${automationConfig.ownerWhatsApp})`,
                        { test: true, owner: 'Sunil Khilnani' }
                      )
                    }
                    className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    Test n8n Webhook
                  </button>
                  <a
                    href={`https://wa.me/${automationConfig.ownerWhatsApp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                      'Hello Sunil Khilnani, R Shree Ganesh Automation Bridge test!'
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    Open Owner WhatsApp
                  </a>
                </div>
              </div>
            </div>

            {/* 3 Importable n8n Workflows */}
            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-slate-900">
                  Importable n8n AI &amp; WhatsApp Workflows (Ready for Deployment)
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Download or copy any workflow JSON below and import directly into your n8n
                  workspace (`Workflows → Import from File`). Saved in{' '}
                  <span className="font-mono-num">n8n-workflows/</span>.
                </p>

                <div className="mt-4 space-y-3">
                  {N8N_WORKFLOW_BUNDLES.map((wf) => (
                    <div
                      key={wf.id}
                      className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">{wf.title}</h3>
                          <p className="font-mono-num mt-0.5 text-[11px] text-[#0D9488]">
                            {wf.trigger} • {wf.nodesCount} Nodes
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyWorkflowJson(wf.id, wf.json)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            {copiedWorkflowId === wf.id ? 'Copied!' : 'Copy JSON'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadWorkflowJson(wf.fileName, wf.json)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1D4ED8]"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Download .json
                          </button>
                        </div>
                      </div>
                      <p className="mt-2 text-xs text-slate-600">{wf.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Automation Dispatch Log + Circuit Breaker & Dead Letter Queue */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    Live Automation &amp; WhatsApp Trigger Log
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      circuitBreakerStatus.state === 'CLOSED'
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                        : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                    }`}
                  >
                    Circuit Breaker: {circuitBreakerStatus.state}
                  </span>
                </div>
                <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
                  {automationLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-col justify-between gap-1 rounded-xl bg-[#F8FAFC] px-3.5 py-2.5 text-xs sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-bold text-slate-800">{log.workflowName}</p>
                        <p className="text-slate-600">
                          {log.triggerEvent} → {log.target}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ring-1 ${
                          log.status === 'Queued in DLQ'
                            ? 'bg-amber-50 text-amber-800 ring-amber-200'
                            : 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                        }`}
                      >
                        {log.status}
                      </span>
                    </div>
                  ))}
                </div>

                {deadLetterQueue.length > 0 && (
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <p className="text-xs font-bold text-amber-900">
                      Dead Letter Queue ({deadLetterQueue.length} failed webhook event
                      {deadLetterQueue.length === 1 ? '' : 's'})
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Events that failed after exponential backoff retries are preserved with their
                      idempotency key so you can safely retry without duplicate sends.
                    </p>
                    <div className="mt-2.5 space-y-2">
                      {deadLetterQueue.map((dlq) => (
                        <div
                          key={dlq.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900">{dlq.workflowName}</p>
                            <p className="truncate text-[11px] text-amber-800">
                              Error: {dlq.errorReason} • Attempts: {dlq.attempts} • Key:{' '}
                              <span className="font-mono-num">{dlq.idempotencyKey}</span>
                            </p>
                          </div>
                          <div className="flex shrink-0 gap-1.5">
                            <button
                              type="button"
                              onClick={() => void retryDeadLetterEvent(dlq.id)}
                              className="rounded-lg bg-[#2563EB] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#1D4ED8]"
                            >
                              Retry
                            </button>
                            <button
                              type="button"
                              onClick={() => dismissDeadLetterEvent(dlq.id)}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                            >
                              Dismiss
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Candidate Bio-Data & Resume Modal (Boss View) */}
      {inspectedParticipant && (
        <ModalPortal>
          <div
            onClick={() => setInspectedParticipant(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 backdrop-blur-xs sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:p-6"
            >
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-4">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  Candidate Bio-Data &amp; Resume
                </span>
                <h3 className="mt-1.5 text-lg font-bold text-slate-900 sm:text-xl">
                  {inspectedParticipant.fullName}
                </h3>
                <p className="font-mono-num mt-0.5 break-all text-xs text-slate-500 sm:break-normal">
                  Phone: {inspectedParticipant.phone} • WhatsApp:{' '}
                  {inspectedParticipant.whatsappNumber} • {inspectedParticipant.email}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <a
                    href={toPhoneHref(inspectedParticipant.phone)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#EFF6FF] px-3 py-1.5 text-xs font-bold text-[#2563EB] hover:bg-blue-100"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Call Now
                  </a>
                  <button
                    type="button"
                    onClick={() => openWhatsAppForParticipant(inspectedParticipant)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#DCFCE7] px-3 py-1.5 text-xs font-bold text-[#166534] hover:bg-emerald-200/70"
                  >
                    WhatsApp Candidate
                  </button>
                </div>
              </div>
              <button
                onClick={() => setInspectedParticipant(null)}
                className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid gap-3 text-xs sm:mt-5 sm:grid-cols-2 sm:gap-4">
              <div className="rounded-xl bg-[#F8FAFC] p-3.5">
                <p className="font-semibold text-slate-500">City &amp; Full Home Address</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {inspectedParticipant.city} — {inspectedParticipant.fullAddress}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] p-3.5">
                <p className="font-semibold text-slate-500">Job Wanted &amp; Work Mode</p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {inspectedParticipant.desiredJobRole}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-[#2563EB]">
                  {inspectedParticipant.category} • {inspectedParticipant.workModePreference}
                  {inspectedParticipant.currentRole ? ` • Current: ${inspectedParticipant.currentRole}` : ''}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] p-3.5">
                <p className="font-semibold text-slate-500">Education &amp; Date of Birth</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {inspectedParticipant.education}
                </p>
                {inspectedParticipant.dateOfBirth && (
                  <p className="mt-0.5 text-xs text-slate-500">
                    DOB: {inspectedParticipant.dateOfBirth}
                  </p>
                )}
              </div>
              <div className="rounded-xl bg-[#F8FAFC] p-3.5">
                <p className="font-semibold text-slate-500">Experience &amp; Expected Salary</p>
                <p className="mt-1 text-sm font-semibold text-emerald-700">
                  {inspectedParticipant.experienceYears} yrs • ₹
                  {inspectedParticipant.expectedSalaryLPA} LPA ({inspectedParticipant.noticePeriod})
                </p>
              </div>
            </div>

            {inspectedParticipant.skills.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-semibold text-slate-700">Key Skills</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {inspectedParticipant.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-700">Note from Candidate</p>
              <p className="mt-1 rounded-xl border border-slate-200 p-3 text-xs leading-relaxed text-slate-700">
                {inspectedParticipant.careerGoalNote || 'No additional notes provided.'}
              </p>
            </div>

            <div className="mt-4 rounded-xl border border-[#2563EB]/20 bg-[#2563EB]/5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-xs font-bold text-[#2563EB]">
                  <FileText className="h-4 w-4 shrink-0" />
                  {inspectedParticipant.resume.fileName} (
                  {inspectedParticipant.resume.fileSizeKB} KB)
                </span>
                <span className="text-[11px] text-slate-500">
                  Uploaded {inspectedParticipant.resume.uploadedAt}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-700">
                {inspectedParticipant.resume.summaryText}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
              <button
                onClick={() => {
                  const p = inspectedParticipant;
                  setInspectedParticipant(null);
                  setAptModalParticipant(p);
                }}
                className="min-h-[42px] rounded-xl bg-teal-700 px-3 py-2 text-xs font-semibold text-white sm:px-4"
              >
                Fix Interview
              </button>
              <button
                onClick={() => {
                  const p = inspectedParticipant;
                  setInspectedParticipant(null);
                  handleOpenChatWithParticipant(p);
                }}
                className="min-h-[42px] rounded-xl bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white sm:px-4"
              >
                Message
              </button>
            </div>
          </div>
          </div>
        </ModalPortal>
      )}

      {/* Uploaded Resume Full Reader Modal */}
      {inspectedResume && (
        <ModalPortal>
          <div
            onClick={() => setInspectedResume(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            >
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#166534]">
                  {inspectedResume.predictedCategory} ({inspectedResume.confidencePercent}% match)
                </span>
                <h3 className="mt-1.5 text-lg font-bold text-slate-900">
                  {inspectedResume.candidateName}
                </h3>
                <p className="text-xs text-slate-500">
                  {inspectedResume.candidateEmail} • File: {inspectedResume.fileName} (
                  {inspectedResume.uploadedAt})
                </p>
              </div>
              <button
                onClick={() => setInspectedResume(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-xl bg-[#F8FAFC] p-3.5 text-xs">
              <p className="font-semibold text-slate-500">Job Wanted by Candidate</p>
              <p className="mt-1 text-sm font-bold text-[#2563EB]">
                {inspectedResume.desiredJobInput}
              </p>
            </div>

            <div className="mt-4">
              <p className="text-xs font-bold text-slate-700">Full Resume Details</p>
              <div className="mt-1.5 max-h-72 overflow-y-auto whitespace-pre-line rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-800">
                {inspectedResume.rawText}
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setInspectedResume(null)}
                className="rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white"
              >
                Close Resume
              </button>
            </div>
          </div>
          </div>
        </ModalPortal>
      )}

      {/* Owner Schedule Appointment Modal */}
      {aptModalParticipant && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Schedule Appointment — {aptModalParticipant.fullName}
              </h3>
              <button
                onClick={() => setAptModalParticipant(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleOwnerScheduleAppointment} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Link to Vacancy (Optional)
                </label>
                <select
                  value={aptVacId}
                  onChange={(e) => setAptVacId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="">General Owner Screening</option>
                  {vacancies
                    .filter((v) => v.status === 'Open')
                    .map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.title} ({v.companyName})
                      </option>
                    ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Date</label>
                  <input
                    type="date"
                    required
                    value={aptDate}
                    onChange={(e) => setAptDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Time</label>
                  <input
                    type="text"
                    required
                    value={aptTime}
                    onChange={(e) => setAptTime(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Mode</label>
                <select
                  value={aptMode}
                  onChange={(e) =>
                    setAptMode(
                      e.target.value as 'Google Meet' | 'In-Person (Office)' | 'Phone Consultation'
                    )
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="Google Meet">Google Meet</option>
                  <option value="In-Person (Office)">In-Person (Office)</option>
                  <option value="Phone Consultation">Phone Consultation</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Notes</label>
                <textarea
                  rows={2}
                  value={aptPurpose}
                  onChange={(e) => setAptPurpose(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAptModalParticipant(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
                >
                  Confirm Appointment
                </button>
              </div>
            </form>
          </div>
          </div>
        </ModalPortal>
      )}

      {excelImportTarget && (
        <ExcelImportModal
          initialTarget={excelImportTarget}
          onClose={() => setExcelImportTarget(null)}
        />
      )}

      {whatsAppTarget && (
        <WhatsAppComposerModal target={whatsAppTarget} onClose={() => setWhatsAppTarget(null)} />
      )}

      {/* Applicants per Job Modal */}
      {applicantsModalVacancy && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Applicants for {applicantsModalVacancy.title}
                </h3>
                <p className="text-xs text-slate-500">
                  {applicantsModalVacancy.companyName} • {applicantsModalVacancy.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApplicantsModalVacancy(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {(() => {
              const apps = jobApplications.filter(
                (a) => a.vacancyId === applicantsModalVacancy.id
              );
              if (apps.length === 0) {
                return (
                  <p className="py-10 text-center text-sm text-slate-500">
                    No candidates have applied to this job yet.
                  </p>
                );
              }
              return (
                <div className="mt-4 divide-y divide-slate-100">
                  {apps.map((app) => {
                    const matchedCand = participants.find((p) => p.id === app.candidateId);
                    return (
                      <div
                        key={app.id}
                        className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-900">{app.candidateName}</p>
                          <p className="font-mono-num text-xs text-slate-600">
                            {app.candidatePhone} • Applied: {app.appliedAt}
                          </p>
                          <p className="text-[11px] font-medium text-[#2563EB]">
                            CV: {app.resumeFileName}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {matchedCand && (
                            <button
                              type="button"
                              onClick={() => {
                                setApplicantsModalVacancy(null);
                                setInspectedParticipant(matchedCand);
                              }}
                              className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-200"
                            >
                              Open Bio-Data
                            </button>
                          )}
                          <select
                            value={app.status}
                            onChange={(e) =>
                              updateApplicationStatus(
                                app.id,
                                e.target.value as ApplicationStatus
                              )
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800"
                          >
                            <option value="Applied">Applied</option>
                            <option value="Shortlisted">Shortlisted</option>
                            <option value="Interview Scheduled">Interview Scheduled</option>
                            <option value="Placed">Placed</option>
                            <option value="Rejected">Rejected</option>
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
          </div>
        </ModalPortal>
      )}

      {/* Edit Vacancy Modal */}
      {editingVacancy && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Edit Job Posting</h3>
              <button
                type="button"
                onClick={() => setEditingVacancy(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateVacancy(editingVacancy.id, editingVacancy);
                setEditingVacancy(null);
                showWebsiteAlert('Job Updated!', `"${editingVacancy.title}" changes saved.`);
              }}
              className="mt-4 space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700">Job Title *</label>
                <input
                  type="text"
                  required
                  value={editingVacancy.title}
                  onChange={(e) =>
                    setEditingVacancy({ ...editingVacancy, title: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700">Location</label>
                  <input
                    type="text"
                    value={editingVacancy.location}
                    onChange={(e) =>
                      setEditingVacancy({ ...editingVacancy, location: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700">Salary / CTC</label>
                  <input
                    type="text"
                    value={editingVacancy.salaryRangeLPA}
                    onChange={(e) =>
                      setEditingVacancy({ ...editingVacancy, salaryRangeLPA: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700">Job Type</label>
                  <select
                    value={editingVacancy.employmentType}
                    onChange={(e) =>
                      setEditingVacancy({
                        ...editingVacancy,
                        employmentType: e.target.value as Vacancy['employmentType'],
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="Full-Time">Full-Time</option>
                    <option value="Part-Time">Part-Time</option>
                    <option value="Internship">Internship</option>
                    <option value="Contract">Contract</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700">Open Seats</label>
                  <input
                    type="number"
                    min={1}
                    value={editingVacancy.openingsCount}
                    onChange={(e) =>
                      setEditingVacancy({
                        ...editingVacancy,
                        openingsCount: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700">Description</label>
                <textarea
                  rows={3}
                  value={editingVacancy.description}
                  onChange={(e) =>
                    setEditingVacancy({ ...editingVacancy, description: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingVacancy(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#2563EB] px-4 py-2 font-bold text-white hover:bg-[#1D4ED8]"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
};
