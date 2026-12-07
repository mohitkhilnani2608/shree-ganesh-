import type { NewClientInput } from '../context/AppContext';
import type { ClassificationPrediction } from '../ml/resumeClassifier';
import { JOB_CATEGORIES, type JobCategory, type Participant, type ParticipantStatus } from '../types';

const VALID_CATEGORIES: JobCategory[] = [...JOB_CATEGORIES];

const VALID_STATUSES: ParticipantStatus[] = [
  'New Survey',
  'Screened',
  'Shortlisted',
  'Interview Scheduled',
  'Placed',
];

function normalizeKey(key: string): string {
  return key
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function buildNormalizedRow(raw: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    const nk = normalizeKey(k);
    if (!nk) continue;
    const str = v === null || v === undefined ? '' : String(v).trim();
    if (str) out[nk] = str;
  }
  return out;
}

function pickField(norm: Record<string, string>, aliases: string[]): string {
  for (const alias of aliases) {
    const key = normalizeKey(alias);
    if (norm[key]) return norm[key];
  }
  // Partial key fallback so headers like "Candidate Mobile No." match cleanly
  for (const alias of aliases) {
    const key = normalizeKey(alias);
    const found = Object.keys(norm).find((k) => k.includes(key));
    if (found && norm[found]) return norm[found];
  }
  return '';
}

function resolveCategory(
  rawCat: string,
  combinedText: string,
  classifyFn: (text: string) => ClassificationPrediction
): { category: JobCategory; prediction: ClassificationPrediction } {
  const cleaned = rawCat.trim().toLowerCase();
  const exact = VALID_CATEGORIES.find((c) => c.toLowerCase() === cleaned);
  const prediction = classifyFn(`${rawCat} ${combinedText}`.trim() || 'office admin sales');
  if (exact) {
    return { category: exact, prediction };
  }
  if (cleaned) {
    if (cleaned.includes('manager') || cleaned.includes('head') || cleaned.includes('lead')) {
      return { category: 'Manager', prediction };
    }
    if (cleaned.includes('supervis') || cleaned.includes('incharge') || cleaned.includes('dispatch')) {
      return { category: 'Supervisor', prediction };
    }
    if (cleaned.includes('tele') || cleaned.includes('call') || cleaned.includes('bpo')) {
      return { category: 'Telecaller', prediction };
    }
    if (cleaned.includes('help') || cleaned.includes('pack') || cleaned.includes('load') || cleaned.includes('delivery') || cleaned.includes('boy')) {
      return { category: 'Helpers', prediction };
    }
    if (cleaned.includes('recep') || cleaned.includes('front') || cleaned.includes('desk') || cleaned.includes('admin')) {
      return { category: 'Receptionist', prediction };
    }
    if (cleaned.includes('acc') || cleaned.includes('tally') || cleaned.includes('gst') || cleaned.includes('ca') || cleaned.includes('audit') || cleaned.includes('bill')) {
      return { category: 'Accountant', prediction };
    }
  }
  return { category: prediction.predictedCategory, prediction };
}

async function readSpreadsheetRows(file: File): Promise<Record<string, unknown>[]> {
  const XLSX = await import('xlsx');
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const allRows: Record<string, unknown>[] = [];
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
    allRows.push(...rows);
  }
  return allRows;
}

function parseNumberSafe(raw: string, fallback: number): number {
  const match = raw.replace(/,/g, '').match(/(\d+(\.\d+)?)/);
  return match ? Number(match[1]) : fallback;
}

function parseSalaryLpaSafe(raw: string): number {
  const num = parseNumberSafe(raw, 2.4);
  // If old sheet wrote monthly salary (e.g. 18000 or 25000), convert to annual LPA cleanly
  if (num >= 5000) {
    return Number(((num * 12) / 100000).toFixed(2));
  }
  return num;
}

export async function parseClientsExcelFile(
  file: File,
  classifyFn: (text: string) => ClassificationPrediction
): Promise<NewClientInput[]> {
  const rawRows = await readSpreadsheetRows(file);
  const parsed: NewClientInput[] = [];

  rawRows.forEach((raw, idx) => {
    const row = buildNormalizedRow(raw);
    const companyName = pickField(row, [
      'companyname',
      'company',
      'shopname',
      'shop',
      'firmname',
      'firm',
      'clientname',
      'client',
      'businessname',
      'storename',
    ]);
    const contactPerson = pickField(row, [
      'contactperson',
      'ownername',
      'owner',
      'person',
      'hrname',
      'manager',
      'name',
    ]);
    const phone = pickField(row, ['phone', 'mobile', 'mobileno', 'contactno', 'tel', 'number']);
    const whatsapp = pickField(row, ['whatsapp', 'whatsappno', 'wa']) || phone;
    const email = pickField(row, ['email', 'gmail', 'mail']);
    const city = pickField(row, ['city', 'area', 'location', 'address', 'market']) || 'Pune';
    const rawIndustry = pickField(row, ['industry', 'category', 'markettype', 'division', 'sector']);
    const notes = pickField(row, ['notes', 'remarks', 'requirement', 'details', 'lookingfor']);

    if (!companyName && !contactPerson && !phone) return;

    const { category } = resolveCategory(
      rawIndustry,
      `${companyName} ${notes} ${city}`,
      classifyFn
    );

    parsed.push({
      companyName: companyName || `${contactPerson || `Client Shop ${idx + 1}`}`,
      contactPerson: contactPerson || 'Shop Owner / HR',
      email: email || `client.${Date.now()}.${idx}@rsg.local`,
      phone: phone || 'Not Provided',
      whatsappNumber: whatsapp || phone || 'Not Provided',
      industry: category,
      city,
      notes: notes || `Imported from "${file.name}"`,
    });
  });

  return parsed;
}

export async function parseCandidatesExcelFile(
  file: File,
  classifyFn: (text: string) => ClassificationPrediction
): Promise<Participant[]> {
  const rawRows = await readSpreadsheetRows(file);
  const today = new Date().toISOString().slice(0, 10);
  const parsed: Participant[] = [];

  rawRows.forEach((raw, idx) => {
    const row = buildNormalizedRow(raw);
    const fullName = pickField(row, ['fullname', 'candidatename', 'name', 'person', 'candidate']);
    const phone = pickField(row, ['phone', 'mobile', 'mobileno', 'contactno', 'tel', 'number']);
    const whatsapp = pickField(row, ['whatsapp', 'whatsappno', 'wa']) || phone;
    const email = pickField(row, ['email', 'gmail', 'mail']);
    const fullAddress =
      pickField(row, ['fulladdress', 'address', 'area', 'location', 'residence']) ||
      'Pune Local Area';
    const city = pickField(row, ['city', 'town']) || 'Pune';
    const dob = pickField(row, ['dob', 'dateofbirth', 'birthdate']);
    const education =
      pickField(row, ['education', 'qualification', 'degree', 'study']) || 'Graduate / 12th Pass';
    const desiredJobRole =
      pickField(row, [
        'desiredrole',
        'desiredjobrole',
        'jobwanted',
        'role',
        'post',
        'position',
        'designation',
        'job',
      ]) || 'Counter Sales / Office Staff';
    const currentRole =
      pickField(row, ['currentrole', 'previousrole', 'lastjob']) || desiredJobRole;
    const rawCat = pickField(row, ['category', 'department', 'division', 'sector', 'jobtype']);
    const rawSkills = pickField(row, ['skills', 'skill', 'keyskills', 'expertise']);
    const expRaw = pickField(row, ['experience', 'expyrs', 'exp', 'years']);
    const salRaw = pickField(row, ['expectedsalary', 'salary', 'ctc', 'pay', 'package']);
    const rawStatus = pickField(row, ['status', 'stage', 'state']);
    const note =
      pickField(row, ['note', 'notes', 'remarks', 'summary', 'biodata', 'resume']) ||
      `Imported from Excel sheet "${file.name}".`;

    if (!fullName && !phone && !email) return;

    const combinedText = `${desiredJobRole} ${currentRole} ${rawSkills} ${education} ${note}`;
    const { category, prediction } = resolveCategory(rawCat, combinedText, classifyFn);

    const matchedStatus =
      VALID_STATUSES.find((s) => s.toLowerCase() === rawStatus.toLowerCase()) || 'New Survey';

    const skills = rawSkills
      ? rawSkills
          .split(/[,;/|]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : prediction.extractedSkills.slice(0, 5);

    parsed.push({
      id: `part-xls-${Date.now()}-${idx}`,
      fullName: fullName || `Candidate ${idx + 1}`,
      email: email || `candidate.${Date.now()}.${idx}@rsg.local`,
      phone: phone || 'Not Provided',
      whatsappNumber: whatsapp || phone || 'Not Provided',
      dateOfBirth: dob || undefined,
      fullAddress,
      city,
      education,
      experienceYears: parseNumberSafe(expRaw, 2),
      currentRole,
      desiredJobRole,
      category,
      skills: skills.length > 0 ? skills : [desiredJobRole],
      expectedSalaryLPA: parseSalaryLpaSafe(salRaw),
      noticePeriod: 'Immediate',
      workModePreference: 'On-site',
      status: matchedStatus,
      surveyCompletedAt: today,
      careerGoalNote: note,
      resume: {
        fileName: `${file.name} (Row ${idx + 2})`,
        fileSizeKB: Math.max(12, Math.round(file.size / 1024)),
        uploadedAt: today,
        summaryText: note,
      },
      appliedVacancyIds: [],
      aiCategorization: {
        predictedCategory: category,
        confidencePercent: prediction.confidencePercent,
        matchedVacancyIds: prediction.matchedVacancies.map((m) => m.vacancyId),
        modelVersion: prediction.modelVersion,
        categorizedAt: today,
      },
    });
  });

  return parsed;
}

export async function downloadSampleExcelTemplate(kind: 'clients' | 'candidates'): Promise<void> {
  const XLSX = await import('xlsx');
  const rows =
    kind === 'clients'
      ? [
          {
            'Shop / Company Name': 'Shree Laxmi Denim House',
            'Contact Person': 'Rameshwani Ji',
            Phone: '+91 98230 11223',
            WhatsApp: '+91 98230 11223',
            Gmail: 'laxmidenim@gmail.com',
            Category: 'Manager',
            City: 'Pune (Laxmi Road)',
            Notes: 'Needs 1 Showroom Manager & 2 Counter Helpers',
          },
        ]
      : [
          {
            'Full Name': 'Rahul Deshmukh',
            Phone: '+91 98901 44556',
            WhatsApp: '+91 98901 44556',
            Gmail: 'rahul.deshmukh@gmail.com',
            Address: 'Kasba Peth, Near Phadke Haud',
            City: 'Pune',
            Education: 'B.Com',
            'Job Wanted': 'Tally Prime Accountant',
            Category: 'Accountant',
            Experience: '3',
            'Expected Salary (Monthly or LPA)': '22000',
            Skills: 'Tally Prime, GST Billing, Excel',
            Notes: '3 yrs local wholesale shop billing experience',
          },
        ];

  const sheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    sheet,
    kind === 'clients' ? 'Clients' : 'Candidates'
  );
  XLSX.writeFile(workbook, `RSG_Sample_${kind === 'clients' ? 'Clients' : 'Candidates'}.xlsx`);
}

function mapParticipantToSheetRow(p: Participant, idx: number) {
  return {
    'Sr No': idx + 1,
    'Full Name': p.fullName,
    Phone: p.phone,
    WhatsApp: p.whatsappNumber,
    Email: p.email,
    City: p.city,
    Address: p.fullAddress,
    Education: p.education,
    'Category Folder': p.category,
    'Job Wanted': p.desiredJobRole,
    'Experience (Yrs)': p.experienceYears,
    'Expected Salary (LPA)': p.expectedSalaryLPA,
    Joining: p.noticePeriod,
    Stage: p.status,
    Skills: p.skills.join(', '),
    Resume: p.resume.fileName,
  };
}

/**
 * Exports a single .xlsx Excel workbook with an "All Candidates" overview tab
 * plus 6 dedicated tabs — one for each JobCategory folder.
 */
export async function exportCandidatesSixSheetWorkbook(participants: Participant[]): Promise<void> {
  const XLSX = await import('xlsx');
  const workbook = XLSX.utils.book_new();
  const allRows = participants.map((p, idx) => mapParticipantToSheetRow(p, idx));
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(allRows), 'All Candidates');

  JOB_CATEGORIES.forEach((cat) => {
    const catRows = participants
      .filter((p) => p.category === cat)
      .map((p, idx) => mapParticipantToSheetRow(p, idx));
    const sheetData =
      catRows.length > 0
        ? catRows
        : [{ Info: `No candidates currently in the ${cat} folder.` }];
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(sheetData), cat);
  });

  const dateStamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `RSG_Database_6_Categories_${dateStamp}.xlsx`);
}
