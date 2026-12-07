import type { BannerTheme, Vacancy, VacancyBanner } from '../types';

export const BANNER_THEMES: Record<
  BannerTheme,
  {
    label: string;
    bgClass: string;
    accentColor: string;
    badgeBg: string;
    canvasStart: string;
    canvasEnd: string;
    canvasAccent: string;
  }
> = {
  'indigo-gold': {
    label: 'Royal Indigo & Gold',
    bgClass: 'bg-gradient-to-br from-[#0F2342] via-[#1E3A5F] to-[#132946]',
    accentColor: '#F6AD7B',
    badgeBg: 'bg-amber-400/15 text-[#F6AD7B] border-amber-300/30',
    canvasStart: '#0F2342',
    canvasEnd: '#1E3A5F',
    canvasAccent: '#F6AD7B',
  },
  'saffron-executive': {
    label: 'Saffron Heritage & Slate',
    bgClass: 'bg-gradient-to-br from-[#2B170A] via-[#7C3A14] to-[#C86A2B]',
    accentColor: '#FDE68A',
    badgeBg: 'bg-white/15 text-amber-100 border-amber-200/30',
    canvasStart: '#3D1E0C',
    canvasEnd: '#B25A20',
    canvasAccent: '#FDE68A',
  },
  'emerald-modern': {
    label: 'Emerald Growth',
    bgClass: 'bg-gradient-to-br from-[#052E2B] via-[#0F524C] to-[#0D766E]',
    accentColor: '#99F6E4',
    badgeBg: 'bg-teal-300/15 text-teal-100 border-teal-200/30',
    canvasStart: '#052E2B',
    canvasEnd: '#0D766E',
    canvasAccent: '#99F6E4',
  },
  'obsidian-slate': {
    label: 'Obsidian Executive',
    bgClass: 'bg-gradient-to-br from-[#090D16] via-[#1E293B] to-[#0F172A]',
    accentColor: '#F6AD7B',
    badgeBg: 'bg-white/10 text-amber-200 border-white/20',
    canvasStart: '#090D16',
    canvasEnd: '#1E293B',
    canvasAccent: '#F6AD7B',
  },
};

export function generateGeminiStyleBanner(input: {
  title: string;
  companyName: string;
  location: string;
  salaryRangeLPA: string;
  experienceMin: number;
  experienceMax: number;
  skillsRequired: string[];
  urgency: Vacancy['urgency'];
  theme: BannerTheme;
}): VacancyBanner {
  const prefix =
    input.urgency === 'Immediate'
      ? 'IMMEDIATE HIRING:'
      : input.urgency === 'High'
        ? 'PRIORITY MANDATE:'
        : 'NOW HIRING:';

  const topSkills = input.skillsRequired.slice(0, 2).join(' & ') || 'Tally, GST & Market Sales';

  return {
    headline: `${prefix} ${input.title || 'Open Position'}`,
    subheadline: `${input.companyName || 'Verified Client'} • ${input.location || 'India'} • ${
      input.salaryRangeLPA || 'Competitive CTC'
    }`,
    highlights: [
      `Experience: ${input.experienceMin}–${input.experienceMax} Years`,
      `Key Skills: ${topSkills}`,
      'Direct Mediation by Sunil Khilnani',
    ],
    theme: input.theme,
    ctaText: 'Message Sunil Khilnani to Apply',
    generatedAt: new Date().toISOString().slice(0, 10),
    generatedByAI: true,
  };
}

export function downloadBannerPng(
  banner: VacancyBanner,
  meta: { title: string; companyName: string; salaryRangeLPA: string; location: string }
) {
  const palette = BANNER_THEMES[banner.theme] || BANNER_THEMES['indigo-gold'];
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const grad = ctx.createLinearGradient(0, 0, 1200, 630);
  grad.addColorStop(0, palette.canvasStart);
  grad.addColorStop(1, palette.canvasEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 630);

  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.beginPath();
  ctx.arc(1060, 110, 210, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(140, 560, 160, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(64, 54, 470, 42);
  ctx.fillStyle = palette.canvasAccent;
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('R SHREE GANESH PLACEMENT SERVICES • GEMINI AI BANNER', 82, 81);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 48px sans-serif';
  const words = banner.headline.split(' ');
  let line = '';
  let y = 175;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > 1040) {
      ctx.fillText(line, 64, y);
      line = word;
      y += 58;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, 64, y);

  ctx.fillStyle = palette.canvasAccent;
  ctx.font = '600 26px sans-serif';
  ctx.fillText(banner.subheadline, 64, y + 54);

  let pillY = y + 110;
  banner.highlights.forEach((hl) => {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(64, pillY, 640, 46);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '500 21px sans-serif';
    ctx.fillText(`✓  ${hl}`, 84, pillY + 30);
    pillY += 60;
  });

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(0, 545, 1200, 85);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`${banner.ctaText}  •  Owner: Sunil Khilnani`, 64, 595);
  ctx.fillStyle = palette.canvasAccent;
  ctx.font = '600 20px sans-serif';
  ctx.fillText(`${meta.companyName} | ${meta.location}`, 760, 595);

  const link = document.createElement('a');
  link.download = `${meta.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-banner.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
