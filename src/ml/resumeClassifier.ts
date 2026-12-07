import { JOB_CATEGORIES, type JobCategory, type Vacancy } from '../types';

export interface LabeledTrainingSample {
  category: JobCategory;
  text: string;
}

export interface VacancyMatchScore {
  vacancyId: string;
  vacancyTitle: string;
  companyName: string;
  category: JobCategory;
  matchPercent: number;
  matchedSkills: string[];
  missingSkills: string[];
}

export interface ClassificationPrediction {
  predictedCategory: JobCategory;
  confidencePercent: number;
  categoryScores: { category: JobCategory; probability: number }[];
  extractedSkills: string[];
  matchedVacancies: VacancyMatchScore[];
  modelVersion: string;
  trainedOnSamples: number;
  vocabularySize: number;
}

export interface TrainedModelStats {
  modelName: string;
  version: string;
  trainingSamplesCount: number;
  liveVacancySignalsCount: number;
  vocabularySize: number;
  trainingAccuracyPercent: number;
  trainedAt: string;
  categories: JobCategory[];
}

const ALL_CATEGORIES: JobCategory[] = [...JOB_CATEGORIES];

function createEmptyCategoryRecord<T>(initializer: () => T): Record<JobCategory, T> {
  return ALL_CATEGORIES.reduce(
    (acc, cat) => {
      acc[cat] = initializer();
      return acc;
    },
    {} as Record<JobCategory, T>
  );
}

// Curated Domain Training Corpus for R Shree Ganesh Placement Services
const BASE_TRAINING_CORPUS: LabeledTrainingSample[] = [
  // Manager
  {
    category: 'Manager',
    text: 'Showroom Manager Store Manager Branch Head Team Lead daily target sales planning shop floor operations staff attendance review party dealing credit recovery',
  },
  {
    category: 'Manager',
    text: 'Operations Manager wholesale jeans showroom handling vendor negotiation monthly revenue target team leadership counter supervision',
  },
  {
    category: 'Manager',
    text: 'Audit Manager Office Manager client relationship management compliance supervision reporting team handling business head',
  },

  // Supervisor
  {
    category: 'Supervisor',
    text: 'Godown Supervisor Dispatch Supervisor floor supervisor packing team control inward outward register checking shift management',
  },
  {
    category: 'Supervisor',
    text: 'Warehouse Supervisor store in-charge lot bale checking transport bilty VRL Navata loading verification stock audit physical verification',
  },
  {
    category: 'Supervisor',
    text: 'Showroom Floor Supervisor counter sales monitoring staff shift roster stock replenishment customer complaint handling',
  },

  // Telecaller
  {
    category: 'Telecaller',
    text: 'Telecaller outbound calling sales follow-up lead conversion customer inquiry calls WhatsApp order booking cold calling Hindi Marathi English',
  },
  {
    category: 'Telecaller',
    text: 'Customer Care Telecaller payment reminder follow-up calls wholesale buyer calling dialer voice support daily call target',
  },
  {
    category: 'Telecaller',
    text: 'Inside Sales Telecaller client calling appointment fixing feedback calls CRM call log updating inquiry follow-up',
  },

  // Helpers
  {
    category: 'Helpers',
    text: 'Godown Helper shop helper delivery boy packing assistant carton lifting loading unloading goods bundle arrangement errand work',
  },
  {
    category: 'Helpers',
    text: 'Showroom Helper counter assistant stock folding garment hanger display store cleaning parcel pickup size arrangement',
  },
  {
    category: 'Helpers',
    text: 'Warehouse Packer Dispatch Helper courier bundle wrapping barcode pasting box taping stock room helper runner',
  },

  // Receptionist
  {
    category: 'Receptionist',
    text: 'Receptionist Front Desk Executive visitor greeting phone call attending appointment scheduling courier register epabx',
  },
  {
    category: 'Receptionist',
    text: 'Office Receptionist Back-Office Admin Coordinator MS Excel Word email replies attendance register guest hospitality front office',
  },
  {
    category: 'Receptionist',
    text: 'Showroom Front Desk Receptionist customer inquiry handling billing slip entry daily visitor register maintenance',
  },

  // Accountant
  {
    category: 'Accountant',
    text: 'Tally Prime Accountant GST billing GSTR-1 GSTR-3B filing E-Way bill generation TDS deduction party ledger reconciliation invoice entry',
  },
  {
    category: 'Accountant',
    text: 'Chartered Accountant CA Inter audit assistant ITR income tax return balance sheet finalization ROC filing statutory audit',
  },
  {
    category: 'Accountant',
    text: 'Accounts Executive Cashier bank passbook reconciliation voucher entry purchase sales register cash tally Tally ERP 9',
  },
];

// Known skills dictionary for clean skill extraction
const KNOWN_SKILLS = [
  'Showroom Management',
  'Team Leadership',
  'Wholesale Party Dealing',
  'Sales Target Planning',
  'Floor Supervision',
  'Godown Supervision',
  'Dispatch Planning',
  'Lot & Bale Checking',
  'Transport Bilty',
  'Stock Audit',
  'Outbound Calling',
  'Customer Follow-Up',
  'Payment Reminder Calls',
  'WhatsApp Order Booking',
  'Hindi & Marathi',
  'Parcel Packing',
  'Loading & Unloading',
  'Garment Folding & Display',
  'Local Delivery Support',
  'Front Desk Handling',
  'Visitor Management',
  'Phone Etiquette',
  'Appointment Scheduling',
  'MS Excel',
  'Tally Prime',
  'Tally ERP 9',
  'GST Filing',
  'GSTR-1 & 3B',
  'E-Way Bill',
  'TDS',
  'Income Tax Return',
  'Balance Sheet Finalization',
  'Statutory Audit',
  'Bank Reconciliation',
  'Party Ledger Reconciliation',
  'POS Cash Tally',
];

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'that',
  'this',
  'from',
  'have',
  'has',
  'are',
  'was',
  'were',
  'will',
  'your',
  'our',
  'job',
  'role',
  'work',
  'years',
  'year',
  'experience',
  'resume',
  'curriculum',
  'vitae',
  'name',
  'email',
  'phone',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+&/\s-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

export class ResumeCategoryModel {
  private categoryDocCounts: Record<JobCategory, number>;
  private categoryTokenCounts: Record<JobCategory, Record<string, number>>;
  private categoryTotalTokens: Record<JobCategory, number>;
  private vocabulary: Set<string>;
  private totalDocs: number;
  private liveVacancySignalsCount: number;
  private trainedAt: string;
  private trainingAccuracyPercent: number;

  constructor(vacancies: Vacancy[] = []) {
    this.categoryDocCounts = createEmptyCategoryRecord(() => 0);
    this.categoryTokenCounts = createEmptyCategoryRecord(() => ({}));
    this.categoryTotalTokens = createEmptyCategoryRecord(() => 0);
    this.vocabulary = new Set<string>();
    this.totalDocs = 0;
    this.liveVacancySignalsCount = 0;
    this.trainedAt = new Date().toISOString();
    this.trainingAccuracyPercent = 100;

    this.train(vacancies);
  }

  public train(vacancies: Vacancy[]) {
    const samples: LabeledTrainingSample[] = [...BASE_TRAINING_CORPUS];

    // Augment training data dynamically with EVERY vacancy requirement in the database
    let vacancySignals = 0;
    vacancies.forEach((v) => {
      const vacancyText = `${v.title} ${v.skillsRequired.join(' ')} ${v.description} ${v.location}`;
      samples.push({ category: v.category, text: vacancyText });
      // Give extra weight to open vacancy requirements
      if (v.status === 'Open') {
        samples.push({ category: v.category, text: `${v.title} ${v.skillsRequired.join(' ')}` });
      }
      vacancySignals += 1;
    });

    this.liveVacancySignalsCount = vacancySignals;
    this.totalDocs = samples.length;

    samples.forEach((sample) => {
      this.categoryDocCounts[sample.category] += 1;
      const tokens = tokenize(sample.text);
      tokens.forEach((tok) => {
        this.vocabulary.add(tok);
        this.categoryTokenCounts[sample.category][tok] =
          (this.categoryTokenCounts[sample.category][tok] || 0) + 1;
        this.categoryTotalTokens[sample.category] += 1;
      });
    });

    // Compute self-evaluation accuracy on training corpus
    let correct = 0;
    BASE_TRAINING_CORPUS.forEach((sample) => {
      const { predictedCategory } = this.scoreTextOnly(sample.text);
      if (predictedCategory === sample.category) correct += 1;
    });
    this.trainingAccuracyPercent = Math.round((correct / BASE_TRAINING_CORPUS.length) * 100);
    this.trainedAt = new Date().toISOString();
  }

  private scoreTextOnly(text: string): {
    predictedCategory: JobCategory;
    categoryScores: { category: JobCategory; probability: number }[];
  } {
    const tokens = tokenize(text);
    const vocabSize = Math.max(1, this.vocabulary.size);

    const logScores: Record<JobCategory, number> = createEmptyCategoryRecord(() => 0);

    ALL_CATEGORIES.forEach((cat) => {
      const prior = Math.log((this.categoryDocCounts[cat] + 1) / (this.totalDocs + ALL_CATEGORIES.length));
      let logLikelihood = prior;
      const denom = this.categoryTotalTokens[cat] + vocabSize;

      tokens.forEach((tok) => {
        const count = this.categoryTokenCounts[cat][tok] || 0;
        logLikelihood += Math.log((count + 1) / denom);
      });
      logScores[cat] = logLikelihood;
    });

    // Softmax normalization
    const maxLog = Math.max(...Object.values(logScores));
    const expScores: Record<JobCategory, number> = {} as Record<JobCategory, number>;
    let sumExp = 0;

    ALL_CATEGORIES.forEach((cat) => {
      const val = Math.exp(logScores[cat] - maxLog);
      expScores[cat] = val;
      sumExp += val;
    });

    const categoryScores = ALL_CATEGORIES.map((cat) => ({
      category: cat,
      probability: Math.round((expScores[cat] / sumExp) * 100),
    })).sort((a, b) => b.probability - a.probability);

    return {
      predictedCategory: categoryScores[0].category,
      categoryScores,
    };
  }

  public extractSkills(text: string, vacancies: Vacancy[]): string[] {
    const lower = text.toLowerCase();
    const candidatePool = new Set<string>(KNOWN_SKILLS);
    vacancies.forEach((v) => v.skillsRequired.forEach((s) => candidatePool.add(s)));

    const found: string[] = [];
    candidatePool.forEach((skill) => {
      const skillLower = skill.toLowerCase();
      const parts = skillLower.split(/[\s&/,-]+/).filter((p) => p.length >= 3);
      const exactMatch = lower.includes(skillLower);
      const partialMatch = parts.length > 0 && parts.every((p) => lower.includes(p));
      if (exactMatch || partialMatch) {
        found.push(skill);
      }
    });

    if (found.length === 0) {
      if (lower.includes('tally')) found.push('Tally Prime');
      if (lower.includes('gst')) found.push('GST Filing');
      if (lower.includes('jeans') || lower.includes('denim')) found.push('Jeans & Denim Grading');
      if (lower.includes('excel')) found.push('MS Excel');
      if (lower.includes('sales')) found.push('Counter Sales');
      if (lower.includes('godown') || lower.includes('dispatch')) found.push('Stock Register');
      if (lower.includes('audit') || lower.includes('ca')) found.push('Statutory Audit');
    }

    return Array.from(new Set(found)).slice(0, 8);
  }

  public predictAndMatch(text: string, vacancies: Vacancy[]): ClassificationPrediction {
    const { predictedCategory, categoryScores } = this.scoreTextOnly(text);
    const extractedSkills = this.extractSkills(text, vacancies);
    const resumeTokens = new Set(tokenize(text));

    const openVacancies = vacancies.filter((v) => v.status === 'Open');
    const matchedVacancies: VacancyMatchScore[] = openVacancies
      .map((vac) => {
        const matchedSkills = vac.skillsRequired.filter((s) => {
          const sLower = s.toLowerCase();
          if (text.toLowerCase().includes(sLower)) return true;
          return sLower
            .split(/[\s&/,-]+/)
            .filter((p) => p.length >= 3)
            .some((p) => resumeTokens.has(p));
        });
        const missingSkills = vac.skillsRequired.filter((s) => !matchedSkills.includes(s));

        const skillRatio =
          vac.skillsRequired.length > 0 ? matchedSkills.length / vac.skillsRequired.length : 0;
        const categoryBonus = vac.category === predictedCategory ? 0.38 : 0.08;
        const rawScore = Math.min(98, Math.round((skillRatio * 0.62 + categoryBonus) * 100));

        return {
          vacancyId: vac.id,
          vacancyTitle: vac.title,
          companyName: vac.companyName,
          category: vac.category,
          matchPercent: Math.max(18, rawScore),
          matchedSkills,
          missingSkills,
        };
      })
      .sort((a, b) => b.matchPercent - a.matchPercent);

    return {
      predictedCategory,
      confidencePercent: categoryScores[0]?.probability || 80,
      categoryScores,
      extractedSkills,
      matchedVacancies,
      modelVersion: 'RSG-NB-v2.6',
      trainedOnSamples: this.totalDocs,
      vocabularySize: this.vocabulary.size,
    };
  }

  public getStats(): TrainedModelStats {
    return {
      modelName: 'RSG Multinomial Naive Bayes + Vacancy Matcher',
      version: 'RSG-NB-v2.6',
      trainingSamplesCount: this.totalDocs,
      liveVacancySignalsCount: this.liveVacancySignalsCount,
      vocabularySize: this.vocabulary.size,
      trainingAccuracyPercent: this.trainingAccuracyPercent,
      trainedAt: this.trainedAt,
      categories: ALL_CATEGORIES,
    };
  }
}

export async function extractReadableTextFromResumeFile(file: File): Promise<string> {
  const nameLower = file.name.toLowerCase();
  if (nameLower.endsWith('.txt') || nameLower.endsWith('.csv') || nameLower.endsWith('.md')) {
    return (await file.text()).trim();
  }

  // Best-effort readable ASCII/UTF-8 extraction for PDF / DOC / DOCX binary buffers
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const raw = new TextDecoder('latin1').decode(bytes);

  // Pull human-readable text fragments (skipping binary/PDF control headers)
  const matches = raw.match(/[A-Za-z0-9@.,+&/\-\s]{6,}/g) || [];
  const filtered = matches
    .map((m) => m.replace(/\s+/g, ' ').trim())
    .filter(
      (chunk) =>
        chunk.length >= 8 &&
        !/^(obj|endobj|stream|endstream|xref|trailer|startxref|FlateDecode|FontDescriptor)/i.test(
          chunk
        ) &&
        /[a-zA-Z]{3,}/.test(chunk)
    );

  const combined = filtered.slice(0, 120).join(' ').slice(0, 2400).trim();
  return combined;
}
