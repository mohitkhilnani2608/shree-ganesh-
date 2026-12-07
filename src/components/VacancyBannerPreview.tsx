import React from 'react';
import { Download, Sparkles } from 'lucide-react';
import type { VacancyBanner } from '../types';
import { BANNER_THEMES, downloadBannerPng } from '../utils/bannerGenerator';

interface VacancyBannerPreviewProps {
  banner: VacancyBanner;
  title: string;
  companyName: string;
  location: string;
  salaryRangeLPA: string;
  compact?: boolean;
  showDownload?: boolean;
}

export const VacancyBannerPreview: React.FC<VacancyBannerPreviewProps> = ({
  banner,
  title,
  companyName,
  location,
  salaryRangeLPA,
  compact = false,
  showDownload = true,
}) => {
  const theme = BANNER_THEMES[banner.theme] || BANNER_THEMES['indigo-gold'];

  return (
    <div
      className={`relative overflow-hidden rounded-2xl ${theme.bgClass} text-white shadow-md ${
        compact ? 'p-4' : 'p-6 sm:p-7'
      }`}
    >
      <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-white/10 blur-2xl" />

      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${theme.badgeBg}`}
        >
          <Sparkles className="h-3 w-3" />
          R Shree Ganesh • Gemini Banner
        </span>

        {showDownload && (
          <button
            type="button"
            onClick={() =>
              downloadBannerPng(banner, { title, companyName, salaryRangeLPA, location })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-white/25"
          >
            <Download className="h-3.5 w-3.5" />
            Download PNG
          </button>
        )}
      </div>

      <h4
        className={`relative mt-3 font-extrabold tracking-tight text-white ${
          compact ? 'text-base leading-snug' : 'text-xl sm:text-2xl leading-tight'
        }`}
      >
        {banner.headline}
      </h4>

      <p
        className="relative mt-1.5 text-xs font-semibold sm:text-sm"
        style={{ color: theme.accentColor }}
      >
        {banner.subheadline}
      </p>

      <div className={`relative mt-3 flex flex-wrap gap-1.5 ${compact ? '' : 'mt-4 gap-2'}`}>
        {banner.highlights.map((hl) => (
          <span
            key={hl}
            className="rounded-lg bg-white/12 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs"
          >
            ✓ {hl}
          </span>
        ))}
      </div>

      <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3 text-[11px] text-slate-200">
        <span className="font-semibold text-white">{banner.ctaText}</span>
        <span className="opacity-85">Owner: Sunil Khilnani</span>
      </div>
    </div>
  );
};
