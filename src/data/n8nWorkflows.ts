import wf1 from '../../n8n-workflows/01-candidate-intake-db-whatsapp.json';
import wf2 from '../../n8n-workflows/02-client-vacancy-gemini-banner.json';
import wf3 from '../../n8n-workflows/03-candidate-vacancy-message-whatsapp-ai.json';
import wf4 from '../../n8n-workflows/04-resume-upload-ai-categorizer.json';
import wf5 from '../../n8n-workflows/05-boss-whatsapp-candidate-outreach.json';

export interface N8nWorkflowBundle {
  id: string;
  fileName: string;
  title: string;
  description: string;
  trigger: string;
  nodesCount: number;
  json: unknown;
}

export const N8N_WORKFLOW_BUNDLES: N8nWorkflowBundle[] = [
  {
    id: 'wf-1',
    fileName: '01-candidate-intake-db-whatsapp.json',
    title: '01 • Candidate Personal Data → Plaintext DB + Gemini Summary + Sunil WhatsApp',
    description:
      'Captures candidate personal form data, inserts directly (unencrypted) into the Candidates DB, summarizes fit via Gemini AI, and alerts Sunil Khilnani on WhatsApp.',
    trigger: 'POST /webhook/rsg-candidate-intake',
    nodesCount: 4,
    json: wf1,
  },
  {
    id: 'wf-2',
    fileName: '02-client-vacancy-gemini-banner.json',
    title: '02 • Client Vacancy Form → Owner Review + Gemini Banner Copy + WhatsApp',
    description:
      'Ingests Client vacancy submissions, logs to Vacancies DB for Owner approval, calls Gemini AI to generate banner headlines & highlights, and sends WhatsApp approval prompt.',
    trigger: 'POST /webhook/rsg-client-vacancy',
    nodesCount: 4,
    json: wf2,
  },
  {
    id: 'wf-3',
    fileName: '03-candidate-vacancy-message-whatsapp-ai.json',
    title: '03 • Candidate Vacancy Inquiry → AI Mediation Briefing + Owner WhatsApp Relay',
    description:
      'Receives candidate messages on live vacancies, prepares an AI fit briefing, and forwards the inquiry straight to Sunil Khilnani’s WhatsApp Business Cloud API.',
    trigger: 'POST /webhook/rsg-candidate-message',
    nodesCount: 3,
    json: wf3,
  },
  {
    id: 'wf-4',
    fileName: '04-resume-upload-ai-categorizer.json',
    title: '04 • Resume Upload → Vacancy DB AI Categorizer & Match Alert',
    description:
      'Triggered when a signed-in candidate uploads a resume. Loads active Vacancies DB requirements, runs Gemini AI categorization & skill matching, saves to DB, and alerts Sunil Khilnani.',
    trigger: 'POST /webhook/rsg-resume-categorize',
    nodesCount: 5,
    json: wf4,
  },
  {
    id: 'wf-5',
    fileName: '05-boss-whatsapp-candidate-outreach.json',
    title: '05 • Boss Sunil Khilnani Direct WhatsApp Sender (+91 93706 22591)',
    description:
      'Sends candidate Placement Terms, Interview Line-Up, and Follow-Up messages directly FROM Sunil Khilnani’s registered WhatsApp Business number (+91 93706 22591) via Meta Cloud API instead of opening the developer/staff browser WhatsApp.',
    trigger: 'POST /webhook/rsg-boss-send-whatsapp',
    nodesCount: 3,
    json: wf5,
  },
];
