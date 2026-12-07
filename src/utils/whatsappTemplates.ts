import type { Vacancy } from '../types';

export type WhatsAppTemplateId =
  | 'terms'
  | 'interview'
  | 'resume_received'
  | 'timing_salary'
  | 'follow_up';

export interface WhatsAppTemplateMeta {
  id: WhatsAppTemplateId;
  shortLabel: string;
  description: string;
}

export const WHATSAPP_TEMPLATES: WhatsAppTemplateMeta[] = [
  {
    id: 'terms',
    shortLabel: 'Placement Terms',
    description: 'Send 1st-month 10 days salary placement terms & confirmation',
  },
  {
    id: 'interview',
    shortLabel: 'Interview Line-Up',
    description: 'Share shop/client name, location & interview time',
  },
  {
    id: 'resume_received',
    shortLabel: 'Resume Received',
    description: 'Confirm CV saved in folder & ask call timing',
  },
  {
    id: 'timing_salary',
    shortLabel: 'Salary & Timings',
    description: 'Confirm expected pay, area & joining date',
  },
  {
    id: 'follow_up',
    shortLabel: 'Follow-Up',
    description: 'Polite callback reminder for active openings',
  },
];

/**
 * Extracts a dialable Indian (10-digit) or UAE (+971) mobile number directly from resume/CV text.
 */
export function extractPhoneFromText(text: string): string | null {
  if (!text) return null;

  // Match international +971 numbers first
  const uaeMatch = text.match(/(?:\+?971[\s.-]?)(\d[\d\s.-]{7,10}\d)/);
  if (uaeMatch) {
    const clean = uaeMatch[1].replace(/\D/g, '');
    if (clean.length >= 8 && clean.length <= 10) {
      return `+971 ${clean}`;
    }
  }

  // Match Indian 10-digit mobile numbers even with spaces/hyphens/dots/+91 prefix
  const inRegex = /(?:\+?91[\s.-]?)?0?([6-9](?:[\s.-]?\d){9})\b/g;
  for (const m of text.matchAll(inRegex)) {
    const clean10 = m[1].replace(/\D/g, '');
    if (clean10.length === 10) {
      return `+91 ${clean10.slice(0, 5)} ${clean10.slice(5)}`;
    }
  }

  return null;
}

export function hasDialablePhone(raw?: string): boolean {
  if (!raw) return false;
  return raw.replace(/\D/g, '').length >= 8;
}

export function formatWhatsAppDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildWhatsAppUrl(phone: string, message?: string): string {
  const digits = formatWhatsAppDigits(phone);
  if (!digits) return 'https://wa.me/';
  if (!message || !message.trim()) {
    return `https://wa.me/${digits}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message.trim())}`;
}

export function generateWhatsAppTemplateMessage(
  templateId: WhatsAppTemplateId,
  params: {
    candidateName: string;
    jobRole?: string;
    category?: string;
    vacancy?: Vacancy;
    interviewDate?: string;
    interviewTime?: string;
  }
): string {
  const firstName = params.candidateName.trim() || 'Candidate';
  const roleLabel = params.jobRole || params.category || 'our active local openings';
  const catLabel = params.category || 'General';

  switch (templateId) {
    case 'terms':
      return (
        `Namaste ${firstName} ji,\n` +
        `Message from *R Shree Ganesh Placement Services (Sunil Khilnani)*.\n\n` +
        `We have active shop/office openings matching your *${roleLabel}* (${catLabel}) profile.\n` +
        `To schedule your appointment & interview, please reply *"AGREED"* to confirm our *Placement Terms (First Month 10 Days' Salary fee after hiring — rest 100% yours)*.\n\n` +
        `Thank you,\nSunil Khilnani • +91 93706 22591`
      );

    case 'interview': {
      const vac = params.vacancy;
      const shopLine = vac ? `${vac.companyName} (${vac.location})` : 'our partner client office';
      const roleTitle = vac ? vac.title : roleLabel;
      const salaryLine = vac ? `\nSalary Range: ${vac.salaryRangeLPA}` : '';
      const slotLine =
        params.interviewDate || params.interviewTime
          ? `\nInterview Timing: ${params.interviewDate || 'Tomorrow'} at ${params.interviewTime || '11:30 AM'}`
          : '\nTiming: Reply with your preferred time today/tomorrow.';
      return (
        `Namaste ${firstName} ji,\n` +
        `*Interview Line-Up — R Shree Ganesh Placement Services*\n\n` +
        `Post: *${roleTitle}*\n` +
        `Client / Shop: *${shopLine}*` +
        `${salaryLine}${slotLine}\n\n` +
        `Please reply *"CONFIRMED"* to lock your interview slot with Sunil Khilnani.`
      );
    }

    case 'resume_received':
      return (
        `Namaste ${firstName} ji,\n` +
        `We have received your resume at *R Shree Ganesh Placement Services* and sorted it under our *${catLabel}* folder (*${roleLabel}*).\n\n` +
        `Sunil Khilnani's team is reviewing matching shops & CA firms for you. Please reply when you are free for a quick call.`
      );

    case 'timing_salary':
      return (
        `Namaste ${firstName} ji,\n` +
        `Regarding your application for *${roleLabel}* at *R Shree Ganesh Placement Services*:\n` +
        `Before lining up your interview, please reply with:\n` +
        `1. Expected monthly salary\n` +
        `2. Preferred area & work timings\n` +
        `3. Earliest joining date`
      );

    case 'follow_up':
    default:
      return (
        `Namaste ${firstName} ji,\n` +
        `Sunil Khilnani's office (*R Shree Ganesh Placement Services*) tried reaching you regarding active *${catLabel}* job openings.\n\n` +
        `Please call back or reply *"INTERESTED"* here so we can share shop details.`
      );
  }
}
