import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileSpreadsheet,
  MapPin,
  MessageCircle,
  Package,
  Quote,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PLACEMENT_REVIEWS } from '../data/reviews';
import { JOB_CATEGORIES, type JobCategory } from '../types';
import { AnimatedCounter } from './AnimatedCounter';
import { CandidateRoadmapSection } from './CandidateRoadmapSection';
import { ScrollReveal3D, TiltCard3D } from './ScrollReveal3D';

const CATEGORIES: JobCategory[] = [...JOB_CATEGORIES];

const CATEGORY_ICONS: Record<JobCategory, React.FC<{ className?: string }>> = {
  Manager: Briefcase,
  Supervisor: Package,
  Telecaller: Store,
  Helpers: ShoppingBag,
  Receptionist: FileSpreadsheet,
  Accountant: Calculator,
};

export const HomePage: React.FC = () => {
  const { navigate, vacancies, currentUser, automationConfig } = useApp();

  // Interactive Category Filter
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // 5-Second Auto-Rotating Full-Image Banner Carousel
  const [activeSlide, setActiveSlide] = useState(0);

  // Featured Opportunities Auto-Scroller
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [isFeaturedPaused, setIsFeaturedPaused] = useState(false);
  const featuredTrackRef = useRef<HTMLDivElement | null>(null);

  // Interactive Review Filter
  const [reviewFilter, setReviewFilter] = useState<'All' | 'Client' | 'Candidate'>('All');

  const openVacancies = vacancies.filter((v) => v.status === 'Open');
  const totalOpenSeats = openVacancies.reduce((s, v) => s + v.openingsCount, 0);

  const heroSlides = [
    {
      id: 'slide-1',
      shortLabel: 'Jeans & Garment Market',
      image: '/banners/hero-jeans-showroom.jpg',
      badge: 'R Shree Ganesh Placement Services • 23+ Years Experience',
      title: 'Staffing for Wholesale & Retail Jeans Market',
      subtitle:
        'Connecting Ulhasnagar, Ambernath, Kalyan & Badlapur shops and showrooms with trusted, experienced market staff.',
      jobsOffered: [
        'Jeans Counter Salesmen',
        'Showroom Managers',
        'Wholesale Party Dealers',
        'Lot & Stock Helpers',
        'Floor Coordinators',
      ],
      filterCategory: 'Manager' as JobCategory,
    },
    {
      id: 'slide-2',
      shortLabel: 'Accountants & GST Staff',
      image: '/banners/hero-ca-accounts.jpg',
      badge: 'CA Firms, Traders & Commercial Offices',
      title: 'Chartered Accountants, Tally Prime & GST Specialists',
      subtitle:
        'Verified accounting and taxation professionals ready for CA practices, wholesale firms, and local businesses.',
      jobsOffered: [
        'Chartered Accountants (CA)',
        'Tally Prime Accountants',
        'GST & TDS Executives',
        'Audit Assistants',
        'Billing & Invoice Clerks',
      ],
      filterCategory: 'Accountant' as JobCategory,
    },
    {
      id: 'slide-3',
      shortLabel: 'Supervisors, Telecallers & Helpers',
      image: '/banners/hero-mediation-desk.jpg',
      badge: 'Ulhasnagar & Ambernath Offices • Direct Owner Mediation',
      title: 'Supervisors, Receptionists, Telecallers & Helpers',
      subtitle:
        'Complete local manpower support coordinated personally by Sunil Khilnani for shops, offices, and godowns.',
      jobsOffered: [
        'Receptionists & Front Desk',
        'Telecallers & Order Follow-Up',
        'Godown & Dispatch Supervisors',
        'Packing & Delivery Helpers',
        'Showroom Managers',
      ],
      filterCategory: 'Supervisor' as JobCategory,
    },
  ];

  // Auto-rotate hero banner every 5 seconds continuously
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [activeSlide, heroSlides.length]);

  const currentSlide = heroSlides[activeSlide];

  const featuredVacancies = openVacancies
    .filter((v) => selectedCategory === 'All' || v.category === selectedCategory)
    .slice(0, 9);

  // Auto-move Featured Opportunities scroller every 3 seconds
  useEffect(() => {
    if (isFeaturedPaused || featuredVacancies.length <= 1) return;
    const timer = window.setInterval(() => {
      setFeaturedIndex((prev) => {
        const next = (prev + 1) % featuredVacancies.length;
        const container = featuredTrackRef.current;
        if (container) {
          const cardWidth = container.firstElementChild
            ? (container.firstElementChild as HTMLElement).offsetWidth + 20
            : 360;
          container.scrollTo({
            left: next === 0 ? 0 : next * cardWidth,
            behavior: 'smooth',
          });
        }
        return next;
      });
    }, 3000);
    return () => window.clearInterval(timer);
  }, [isFeaturedPaused, featuredVacancies.length]);

  const scrollFeaturedTo = (nextIdx: number) => {
    if (featuredVacancies.length === 0) return;
    const bounded = (nextIdx + featuredVacancies.length) % featuredVacancies.length;
    setFeaturedIndex(bounded);
    const container = featuredTrackRef.current;
    if (container) {
      const cardWidth = container.firstElementChild
        ? (container.firstElementChild as HTMLElement).offsetWidth + 20
        : 360;
      container.scrollTo({
        left: bounded === 0 ? 0 : bounded * cardWidth,
        behavior: 'smooth',
      });
    }
  };

  const whatsappDigits = automationConfig.ownerWhatsApp.replace(/[^0-9]/g, '');

  return (
    <div className="bg-[#F8FAFC]">
      {/* COMPLETE 5-SECOND ROTATING HERO BANNER */}
      <section className="relative w-full overflow-hidden bg-[#0F172A]">
        {/* Mobile Top 16:9 Photo Showcase (uncropped, crisp photography above copy) */}
        <div className="relative aspect-[16/9] max-h-56 w-full overflow-hidden sm:hidden">
          {heroSlides.map((slide, idx) => (
            <img
              key={`mob-${slide.id}-${activeSlide === idx ? 'active' : 'idle'}`}
              src={slide.image}
              alt={slide.shortLabel}
              loading={idx === 0 ? 'eager' : 'lazy'}
              decoding="async"
              fetchPriority={idx === activeSlide ? 'high' : 'low'}
              className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ${
                activeSlide === idx ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-[#0F172A]/20 to-black/25" />
          <div className="absolute left-3.5 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#0F172A]/75 px-3 py-1 text-[11px] font-bold text-[#99F6E4] backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[#5EEAD4]" />
            {currentSlide.shortLabel} • {activeSlide + 1}/{heroSlides.length}
          </div>
        </div>

        {/* Desktop Full-Bleed Background Layer */}
        <div className="relative w-full sm:min-h-[500px]">
          <div className="hidden sm:block">
            {heroSlides.map((slide, idx) => (
              <img
                key={`${slide.id}-${activeSlide === idx ? 'active' : 'idle'}`}
                src={slide.image}
                alt={slide.shortLabel}
                loading={idx === 0 ? 'eager' : 'lazy'}
                decoding="async"
                fetchPriority={idx === activeSlide ? 'high' : 'low'}
                className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
                  activeSlide === idx
                    ? 'animate-ken-burns opacity-100'
                    : 'pointer-events-none opacity-0'
                }`}
              />
            ))}

            {/* Desktop Directional Scrim (keeps right side visual vibrant) */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0F172A]/95 via-[#0F172A]/72 to-[#0F172A]/20" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 via-transparent to-[#0F172A]/20" />
          </div>

          {/* Desktop Left/Right Side Arrows */}
          <button
            type="button"
            aria-label="Previous Slide"
            onClick={() =>
              setActiveSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
            }
            className="hidden sm:flex sm:absolute sm:left-6 sm:top-1/2 sm:z-20 sm:h-11 sm:w-11 sm:-translate-y-1/2 sm:items-center sm:justify-center sm:rounded-full sm:border sm:border-white/25 sm:bg-[#0F172A]/65 sm:text-white sm:backdrop-blur-md sm:transition-colors sm:hover:bg-[#2563EB]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Next Slide"
            onClick={() => setActiveSlide((prev) => (prev + 1) % heroSlides.length)}
            className="hidden sm:flex sm:absolute sm:right-6 sm:top-1/2 sm:z-20 sm:h-11 sm:w-11 sm:-translate-y-1/2 sm:items-center sm:justify-center sm:rounded-full sm:border sm:border-white/25 sm:bg-[#0F172A]/65 sm:text-white sm:backdrop-blur-md sm:transition-colors sm:hover:bg-[#2563EB]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Foreground Hero Content + Integrated Carousel Controls */}
          <div className="relative z-10 mx-auto flex max-w-7xl flex-col justify-between px-4 pb-6 pt-2 sm:min-h-[500px] sm:px-20 sm:py-12">
            <div key={currentSlide.id} className="animate-slide-up max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#5EEAD4]/40 bg-[#0D9488]/25 px-3 py-1 text-[11px] font-semibold text-[#99F6E4] backdrop-blur-md sm:px-3.5 sm:text-xs">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  {currentSlide.badge}
                </span>
              </div>

              <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-white sm:mt-5 sm:text-5xl sm:leading-[1.12]">
                {currentSlide.title}
              </h1>

              <p className="mt-2.5 max-w-xl text-xs leading-relaxed text-slate-200 sm:mt-3.5 sm:text-base">
                {currentSlide.subtitle}
              </p>

              {/* Jobs We Provide Chips (No Salary / Pay Mentioned) */}
              <div className="mt-4 sm:mt-6">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#5EEAD4] sm:text-[11px]">
                  Jobs We Provide In This Division:
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5 sm:mt-2.5 sm:gap-2">
                  {currentSlide.jobsOffered.map((jobName) => (
                    <span
                      key={jobName}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-xs"
                    >
                      <CheckCircle2 className="h-3 w-3 shrink-0 text-[#5EEAD4] sm:h-3.5 sm:w-3.5" />
                      {jobName}
                    </span>
                  ))}
                </div>
              </div>

              {/* Clean Role Entry Actions */}
              <div className="mt-5 flex flex-col items-stretch gap-2.5 sm:mt-7 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                <button
                  onClick={() =>
                    navigate(
                      currentUser?.role === 'participant' ? 'participant-portal' : 'auth'
                    )
                  }
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-3 text-xs font-semibold text-white shadow-md transition-colors hover:bg-[#1D4ED8] sm:text-sm"
                >
                  <ClipboardList className="h-4 w-4 shrink-0" />
                  Register for Job (Candidates)
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
                <button
                  onClick={() => navigate('client-preview')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20 sm:text-sm"
                >
                  <Building2 className="h-4 w-4 shrink-0 text-[#5EEAD4]" />
                  Hire Staff (Client Form)
                </button>
              </div>
            </div>

            {/* Complete Carousel Bottom Bar: Slide Switchers + Prev/Next Controls */}
            <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/15 pt-4">
              <div className="flex flex-wrap items-center gap-2">
                {heroSlides.map((slide, idx) => {
                  const isActive = idx === activeSlide;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      aria-label={`Go to slide ${idx + 1}: ${slide.shortLabel}`}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                        isActive
                          ? 'bg-white text-[#0F172A] shadow-xs'
                          : 'bg-white/10 text-slate-300 hover:bg-white/20'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isActive ? 'bg-[#2563EB]' : 'bg-slate-400'
                        }`}
                      />
                      <span className="hidden min-[400px]:inline">{slide.shortLabel.split('&')[0].trim()}</span>
                      <span className="min-[400px]:hidden">{idx + 1}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 sm:hidden">
                <button
                  type="button"
                  aria-label="Previous Slide"
                  onClick={() =>
                    setActiveSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white active:bg-[#2563EB]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next Slide"
                  onClick={() => setActiveSlide((prev) => (prev + 1) % heroSlides.length)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white active:bg-[#2563EB]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Live 5-second Auto-Rotate Progress Strip */}
          <div className="h-1 w-full bg-white/10">
            <div
              key={activeSlide}
              className="animate-progress-5s h-full w-full bg-gradient-to-r from-[#2563EB] via-[#38BDF8] to-[#5EEAD4]"
            />
          </div>
        </div>
      </section>

      {/* ACHIEVEMENTS & EXPERIENCE BAND */}
      <section className="relative overflow-hidden border-b border-white/10 bg-gradient-to-b from-[#0F172A] via-[#131C36] to-[#0F172A] py-8 text-white sm:py-12">
        <div className="animate-float-slow pointer-events-none absolute -left-24 top-0 h-64 w-64 rounded-full bg-[#2563EB]/20 blur-3xl" />
        <div className="animate-float-reverse pointer-events-none absolute -right-24 bottom-0 h-64 w-64 rounded-full bg-[#0D9488]/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-2.5 md:flex-row md:items-end md:gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#5EEAD4] sm:text-xs">
                Achievements &amp; Proven Track Record
              </p>
              <h2 className="mt-1 text-xl font-bold sm:text-3xl">
                23+ Years of Trusted Placement Excellence
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-slate-300">
              Led by Founder <strong>Sunil Khilnani</strong>, R Shree Ganesh Placement Services
              has built enduring partnerships across local jeans &amp; garment markets, CA firms,
              trading shops, and offices.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:mt-8 sm:grid-cols-3 sm:gap-5">
            <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 sm:block sm:p-6">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 sm:h-auto sm:w-auto sm:justify-start sm:bg-transparent">
                <Award className="h-6 w-6 text-[#5EEAD4]" />
              </div>
              <div>
                <p className="font-mono-num text-2xl font-extrabold text-white sm:mt-3 sm:text-3xl">
                  <AnimatedCounter target={23} suffix="+ Years" durationMs={1300} />
                </p>
                <p className="mt-0.5 text-xs font-semibold text-slate-200 sm:mt-1">
                  Proven Placement Experience
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Trusted mediation since 2003 across Maharashtra &amp; Pan-India
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 sm:block sm:p-6">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 sm:h-auto sm:w-auto sm:justify-start sm:bg-transparent">
                <UserCheck className="h-6 w-6 text-[#60A5FA]" />
              </div>
              <div>
                <p className="font-mono-num text-2xl font-extrabold text-white sm:mt-3 sm:text-3xl">
                  <AnimatedCounter target={5000} suffix="+" durationMs={1600} />
                </p>
                <p className="mt-0.5 text-xs font-semibold text-slate-200 sm:mt-1">
                  Successful Candidates Placed
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Counter staff, Tally accountants, CA assistants &amp; managers
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 sm:block sm:p-6">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 sm:h-auto sm:w-auto sm:justify-start sm:bg-transparent">
                <Building2 className="h-6 w-6 text-[#5EEAD4]" />
              </div>
              <div>
                <p className="font-mono-num text-2xl font-extrabold text-white sm:mt-3 sm:text-3xl">
                  <AnimatedCounter target={1000} suffix="+" durationMs={1450} />
                </p>
                <p className="mt-0.5 text-xs font-semibold text-slate-200 sm:mt-1">
                  Verified Hiring Clients
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Active mandates with {totalOpenSeats} live openings today
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ANIMATED FROSTED COLOR CANVAS: SECTORS & 3-SECOND MOVING JOB SCROLLER */}
      <div className="bg-soft-grid relative overflow-hidden bg-gradient-to-br from-[#DBEAFE]/75 via-[#ECFEFF] to-[#E0E7FF]">
        <div className="animate-float-slow pointer-events-none absolute -left-24 top-16 h-80 w-80 rounded-full bg-[#3B82F6]/20 blur-3xl" />
        <div className="animate-float-reverse pointer-events-none absolute -right-20 top-72 h-96 w-96 rounded-full bg-[#14B8A6]/20 blur-3xl" />

        {/* INTERACTIVE INDUSTRY SECTORS EXPLORER */}
        <section className="relative mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
          <ScrollReveal3D>
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Interactive Sector Explorer
                </span>
                <h2 className="mt-2 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
                  Explore Hiring Demand by Industry
                </h2>
              </div>
              <p className="text-xs font-medium text-[#334155]">
                Click any sector to filter the 3-second moving opportunities below
              </p>
            </div>
          </ScrollReveal3D>

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-6 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-6">
            {CATEGORIES.map((cat, idx) => {
              const Icon = CATEGORY_ICONS[cat];
              const seats = openVacancies
                .filter((v) => v.category === cat)
                .reduce((sum, v) => sum + v.openingsCount, 0);
              const active = selectedCategory === cat;
              return (
                <ScrollReveal3D key={cat} delayMs={idx * 60}>
                  <TiltCard3D>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory(active ? 'All' : cat);
                        setFeaturedIndex(0);
                        const el = document.getElementById('featured-opportunities');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className={`group flex w-full flex-col items-start rounded-2xl border p-3.5 text-left backdrop-blur-md transition-all sm:p-4 ${
                        active
                          ? 'border-[#2563EB] bg-gradient-to-br from-[#2563EB] to-[#1E40AF] text-white shadow-lg shadow-blue-500/25'
                          : 'border-white/80 bg-white/85 shadow-sm hover:-translate-y-0.5 hover:border-[#2563EB]/50 hover:bg-white hover:shadow-md'
                      }`}
                    >
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] text-[#2563EB]'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <p
                        className={`mt-3 text-xs font-bold ${
                          active ? 'text-white' : 'text-[#0F172A]'
                        }`}
                      >
                        {cat}
                      </p>
                      <p
                        className={`font-mono-num mt-1 text-[11px] font-semibold ${
                          active ? 'text-[#99F6E4]' : 'text-[#0D9488]'
                        }`}
                      >
                        {seats} Open Seats
                      </p>
                    </button>
                  </TiltCard3D>
                </ScrollReveal3D>
              );
            })}
          </div>
        </section>

        {/* 3-SECOND MOVING FEATURED OPPORTUNITIES SCROLLER */}
        <section id="featured-opportunities" className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <ScrollReveal3D>
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                  Curated Openings
                </p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
                  Featured Opportunities
                </h2>
                <p className="mt-1.5 text-sm text-[#334155]">
                  Verified mandates open for immediate applications and direct Owner appointments.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous Featured Job"
                  onClick={() => scrollFeaturedTo(featuredIndex - 1)}
                  className="rounded-xl border border-white/80 bg-white/90 p-2 text-[#0F172A] shadow-xs hover:bg-[#2563EB] hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next Featured Job"
                  onClick={() => scrollFeaturedTo(featuredIndex + 1)}
                  className="rounded-xl border border-white/80 bg-white/90 p-2 text-[#0F172A] shadow-xs hover:bg-[#2563EB] hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  onClick={() => navigate('jobs')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#2563EB]"
                >
                  View All ({openVacancies.length})
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </ScrollReveal3D>

          {/* Category Pills */}
          <div className="no-scrollbar -mx-4 mt-5 flex flex-nowrap gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mt-6 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            {['All', ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setSelectedCategory(cat);
                  setFeaturedIndex(0);
                }}
                className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-all ${
                  selectedCategory === cat
                    ? 'bg-gradient-to-r from-[#2563EB] to-[#0D9488] text-[#FFFFFF] shadow-sm'
                    : 'border border-white/80 bg-white/85 text-[#334155] hover:border-[#2563EB]/50 hover:bg-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* 3-Second Auto-Scrolling Horizontal Job Track */}
          {featuredVacancies.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-[#CBD5E1] bg-white/80 p-10 text-center backdrop-blur-sm">
              <p className="text-sm font-semibold text-[#0F172A]">
                No openings match your current filter.
              </p>
              <button
                onClick={() => setSelectedCategory('All')}
                className="mt-2 text-xs font-semibold text-[#2563EB] hover:underline"
              >
                Show all categories
              </button>
            </div>
          ) : (
            <>
              <div
                ref={featuredTrackRef}
                onMouseEnter={() => setIsFeaturedPaused(true)}
                onMouseLeave={() => setIsFeaturedPaused(false)}
                className="no-scrollbar -mx-4 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 scroll-smooth sm:mx-0 sm:mt-8 sm:gap-5 sm:px-0"
              >
                {featuredVacancies.map((vac, idx) => {
                  const isHighlighted = idx === featuredIndex % featuredVacancies.length;
                  return (
                    <div
                      key={vac.id}
                      className={`flex w-[82vw] max-w-[330px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-t-4 bg-white/95 p-5 backdrop-blur-md transition-all duration-500 sm:w-[365px] sm:max-w-none sm:p-6 ${
                        isHighlighted
                          ? 'border-[#2563EB]/60 border-t-[#0D9488] shadow-xl shadow-blue-500/15 -translate-y-1'
                          : 'border-white/90 border-t-[#2563EB] shadow-md hover:-translate-y-1 hover:shadow-lg'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md bg-gradient-to-r from-[#EFF6FF] to-[#DBEAFE] px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8]">
                            {vac.category}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-semibold text-[#166534]">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#16A34A]" />
                            Verified
                          </span>
                        </div>

                        <h3 className="mt-3.5 text-lg font-bold text-[#0F172A]">{vac.title}</h3>
                        <p className="mt-1 text-sm font-medium text-[#475569]">{vac.companyName}</p>

                        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#475569]">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-[#2563EB]" /> {vac.location}
                          </span>
                          <span>•</span>
                          <span>
                            {vac.experienceMin}–{vac.experienceMax} yrs
                          </span>
                          <span>•</span>
                          <span>{vac.workMode}</span>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {vac.skillsRequired.slice(0, 3).map((skill) => (
                            <span
                              key={skill}
                              className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#475569]"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-6 flex items-center justify-between border-t border-[#E2E8F0] pt-4">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                            Package
                          </p>
                          <p className="font-mono-num text-sm font-bold text-[#0D9488]">
                            {vac.salaryRangeLPA}
                          </p>
                        </div>

                        <button
                          onClick={() => navigate('jobs')}
                          className="rounded-xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] px-4 py-2 text-xs font-semibold text-[#FFFFFF] shadow-xs transition-all hover:shadow-md"
                        >
                          Apply Now
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Scroller Indicator Dots */}
              <div className="mt-3 flex items-center justify-center gap-2">
                {featuredVacancies.map((vac, idx) => (
                  <button
                    key={vac.id}
                    type="button"
                    aria-label={`Jump to featured job ${idx + 1}`}
                    onClick={() => scrollFeaturedTo(idx)}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      idx === featuredIndex % featuredVacancies.length
                        ? 'w-7 bg-[#2563EB]'
                        : 'w-2 bg-[#94A3B8]/50 hover:bg-[#2563EB]/50'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </section>

        {/* CANDIDATE 5-STEP PLACEMENT ROUTE & FEE TERMS (VISIBLE TO ALL) */}
        <CandidateRoadmapSection
          variant="full"
          onStartRegister={() =>
            navigate(currentUser?.role === 'participant' ? 'participant-portal' : 'auth')
          }
        />
      </div>

      {/* TRANSPARENT BLOCKS REVIEWS SECTION */}
      <section className="relative overflow-hidden border-t border-[#E2E8F0] bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#0F766E] py-10 text-white sm:py-16">
        {/* Decorative ambient glow orbs behind transparent glass blocks */}
        <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#2563EB]/30 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-[#0D9488]/30 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#5EEAD4] backdrop-blur-sm">
                <Quote className="h-3.5 w-3.5" /> Client &amp; Candidate Reviews
              </span>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                What Local Businesses &amp; Candidates Say
              </h2>
              <p className="mt-1.5 text-sm text-slate-300">
                Verified feedback from wholesale shops, CA firms, and placed candidates (ready for
                new real reviews anytime).
              </p>
            </div>

            {/* Review Filter Pills */}
            <div className="flex w-full items-center justify-between gap-1.5 rounded-xl border border-white/15 bg-white/10 p-1 backdrop-blur-md sm:w-auto sm:justify-start sm:gap-2">
              {(['All', 'Client', 'Candidate'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setReviewFilter(tab)}
                  className={`flex-1 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:flex-none sm:py-1.5 ${
                    reviewFilter === tab
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {tab === 'All' ? 'All Reviews' : `${tab}s`}
                </button>
              ))}
            </div>
          </div>

          {/* Transparent Glassmorphic Review Blocks (Horizontal swipe on mobile, grid on desktop) */}
          <div className="no-scrollbar -mx-4 mt-6 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-3 md:mx-0 md:mt-8 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-4">
            {PLACEMENT_REVIEWS.filter(
              (r) => reviewFilter === 'All' || r.reviewerType === reviewFilter
            ).map((rev) => (
              <div
                key={rev.id}
                className="flex w-[82vw] max-w-[320px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md transition-all hover:border-white/35 hover:bg-white/15 md:w-auto md:max-w-none"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5 text-amber-300">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-3.5 w-3.5 fill-amber-300" />
                      ))}
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        rev.reviewerType === 'Client'
                          ? 'bg-[#0D9488]/30 text-[#99F6E4] ring-1 ring-[#5EEAD4]/40'
                          : 'bg-[#2563EB]/40 text-blue-100 ring-1 ring-blue-300/40'
                      }`}
                    >
                      {rev.reviewerType}
                    </span>
                  </div>

                  <p className="mt-4 text-xs leading-relaxed text-slate-100">
                    &ldquo;{rev.reviewText}&rdquo;
                  </p>
                </div>

                <div className="mt-5 border-t border-white/15 pt-3.5">
                  <p className="text-sm font-bold text-white">{rev.reviewerName}</p>
                  <p className="mt-0.5 text-[11px] text-slate-300">{rev.roleOrBusiness}</p>
                  <p className="mt-1 text-[10px] font-medium text-[#5EEAD4]">
                    Verified Review • {rev.dateLabel}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Quick Bottom CTA Strip */}
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md sm:flex-row sm:items-center">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                  <ClipboardList className="h-4 w-4 shrink-0 text-[#5EEAD4]" />
                  Looking for a Job in Accounts, CA or Jeans Market?
                </h3>
                <p className="mt-1 text-xs text-slate-300">
                  Register once and message Sunil Khilnani directly.
                </p>
              </div>
              <button
                onClick={() => navigate('auth')}
                className="min-h-[42px] w-full shrink-0 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#0F172A] hover:bg-slate-100 sm:w-auto"
              >
                Candidate Login
              </button>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md sm:flex-row sm:items-center">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                  <Building2 className="h-4 w-4 shrink-0 text-[#5EEAD4]" />
                  Need Counter Staff, Tally Clerk or CA Staff?
                </h3>
                <p className="mt-1 text-xs text-slate-300">
                  Submit a Client Vacancy Form or ping our WhatsApp desk.
                </p>
              </div>
              <div className="flex w-full shrink-0 gap-2 sm:w-auto">
                <button
                  onClick={() => navigate('client-preview')}
                  className="min-h-[42px] flex-1 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F766E] sm:flex-none"
                >
                  Post a Job
                </button>
                <a
                  href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                    'Hello Sunil Khilnani, I would like to discuss placement services at R Shree Ganesh.'
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WA
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
