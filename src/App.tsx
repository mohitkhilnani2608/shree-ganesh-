import React, { Suspense, lazy, useEffect } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, X } from 'lucide-react';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { MobileBottomNav, Navbar } from './components/Navbar';
import { AppProvider, useApp } from './context/AppContext';
import type { AppPage } from './types';

const JobsPage = lazy(() => import('./components/JobsPage').then((m) => ({ default: m.JobsPage })));
const AboutPage = lazy(() =>
  import('./components/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const AuthPage = lazy(() => import('./components/AuthPage').then((m) => ({ default: m.AuthPage })));
const ClientPreviewPage = lazy(() =>
  import('./components/ClientPreviewPage').then((m) => ({ default: m.ClientPreviewPage }))
);
const OwnerLoginPage = lazy(() =>
  import('./components/OwnerLoginPage').then((m) => ({ default: m.OwnerLoginPage }))
);
const OwnerDashboard = lazy(() =>
  import('./components/OwnerDashboard').then((m) => ({ default: m.OwnerDashboard }))
);
const ParticipantPortal = lazy(() =>
  import('./components/ParticipantPortal').then((m) => ({ default: m.ParticipantPortal }))
);
const ResumeUploadModal = lazy(() =>
  import('./components/ResumeUploadModal').then((m) => ({ default: m.ResumeUploadModal }))
);

const PageLoader: React.FC = () => (
  <div className="mx-auto flex min-h-[45vh] max-w-7xl items-center justify-center px-4 py-16">
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
      <span className="text-xs font-semibold text-slate-600">Loading page...</span>
    </div>
  </div>
);

const PAGE_SEO: Record<AppPage, { title: string; description: string }> = {
  home: {
    title: 'R Shree Ganesh Express Job | Placement Services — Ulhasnagar & Ambernath',
    description:
      'Find verified local jobs in Ulhasnagar, Ambernath, Kalyan, Bhiwandi & Badlapur: Managers, Accountants, Tally GST Staff, Supervisors, Telecallers, Receptionists & Helpers.',
  },
  jobs: {
    title: 'Find Live Jobs in Ulhasnagar & Ambernath | R Shree Ganesh Express Job',
    description:
      'Browse active verified vacancies across shops, CA firms, garment markets, and offices with transparent terms and direct interviews.',
  },
  'client-preview': {
    title: 'Post a Job (Hiring Shops & Offices) | R Shree Ganesh Express Job',
    description:
      'Employers & CA firms in Ulhasnagar, Ambernath, and Kalyan can submit staff requirements directly to Sunil Khilnani.',
  },
  about: {
    title: 'About Us & Two Office Branches | R Shree Ganesh Placement Services',
    description:
      '23+ years of placement excellence led by Sunil Khilnani across Ulhasnagar (CHM College Road) and Ambernath East (Palegaon) offices.',
  },
  auth: {
    title: 'Sign In with Google | R Shree Ganesh Express Job',
    description: 'Sign in with Google OAuth to upload your resume, apply for jobs, and track interviews.',
  },
  'participant-portal': {
    title: 'Candidate Form & Applications Tracker | R Shree Ganesh Express Job',
    description:
      'Complete your candidate registration, upload your CV, and track interview slots & application status.',
  },
  'owner-login': {
    title: 'Authorized Gateway | R Shree Ganesh Express Job',
    description: 'Restricted owner portal.',
  },
  'owner-dashboard': {
    title: 'Boss Control Center | R Shree Ganesh Express Job',
    description: 'Private placement desk management.',
  },
};

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-20 max-w-md rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-xl">
          <AlertTriangle className="mx-auto h-10 w-10 text-amber-600" />
          <h1 className="mt-3 text-lg font-bold text-slate-900">Something went wrong</h1>
          <p className="mt-1.5 text-xs text-slate-600">
            We caught an unexpected rendering issue safely so your browser data stays intact.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1D4ED8]"
          >
            <RefreshCw className="h-4 w-4" />
            Reload Website
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const WebsiteAlertBar: React.FC = () => {
  const { websiteAlert, clearWebsiteAlert } = useApp();

  useEffect(() => {
    if (!websiteAlert) return;
    const t = window.setTimeout(() => clearWebsiteAlert(), 9000);
    return () => window.clearTimeout(t);
  }, [websiteAlert, clearWebsiteAlert]);

  if (!websiteAlert) return null;

  const isDanger = websiteAlert.tone === 'danger';
  const isWarning = websiteAlert.tone === 'warning';

  const barStyle = isDanger
    ? 'border-rose-300 bg-rose-50 text-rose-900'
    : isWarning
      ? 'border-amber-300 bg-amber-50 text-amber-900'
      : 'border-emerald-200 bg-[#DCFCE7] text-[#166534]';

  const subtitleStyle = isDanger
    ? 'text-rose-700'
    : isWarning
      ? 'text-amber-800'
      : 'text-emerald-800';

  const dismissStyle = isDanger
    ? 'text-rose-700 hover:bg-rose-200/60'
    : isWarning
      ? 'text-amber-800 hover:bg-amber-200/60'
      : 'text-[#166534] hover:bg-emerald-200/60';

  return (
    <div className={`border-b px-4 py-3 shadow-xs ${barStyle}`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 sm:px-2">
        <div className="flex items-center gap-3">
          {isDanger ? (
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
          ) : isWarning ? (
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
          ) : (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#166534]" />
          )}
          <div>
            <p className="text-sm font-bold">{websiteAlert.title}</p>
            <p className={`text-xs font-medium ${subtitleStyle}`}>{websiteAlert.subtitle}</p>
          </div>
        </div>
        <button
          onClick={clearWebsiteAlert}
          aria-label="Dismiss Alert"
          className={`rounded-lg p-1 ${dismissStyle}`}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

const PageRouter: React.FC = () => {
  const { currentPage, currentUser } = useApp();

  useEffect(() => {
    const meta = PAGE_SEO[currentPage] || PAGE_SEO.home;
    document.title = meta.title;

    const setMetaTag = (selector: string, content: string) => {
      const el = document.querySelector<HTMLMetaElement>(selector);
      if (el) el.content = content;
    };

    setMetaTag('meta[name="description"]', meta.description);
    setMetaTag('meta[property="og:title"]', meta.title);
    setMetaTag('meta[property="og:description"]', meta.description);
    setMetaTag('meta[name="twitter:title"]', meta.title);
    setMetaTag('meta[name="twitter:description"]', meta.description);

    const canonicalUrl =
      currentPage === 'home' ? 'https://rshreeganesh.in/' : `https://rshreeganesh.in/#${currentPage}`;
    setMetaTag('meta[property="og:url"]', canonicalUrl);
    setMetaTag('meta[name="twitter:url"]', canonicalUrl);

    const canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonicalLink) {
      canonicalLink.href = canonicalUrl;
    }
  }, [currentPage]);

  const renderActivePage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage />;
      case 'jobs':
        return <JobsPage />;
      case 'about':
        return <AboutPage />;
      case 'auth':
        return <AuthPage />;
      case 'owner-login':
        return currentUser?.role === 'owner' ? <OwnerDashboard /> : <OwnerLoginPage />;
      case 'participant-portal':
        return <ParticipantPortal />;
      case 'owner-dashboard':
        // Strict guard: Owner Dashboard never renders unless Owner is authenticated
        return currentUser?.role === 'owner' ? <OwnerDashboard /> : <HomePage />;
      case 'client-preview':
        return <ClientPreviewPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div key={currentPage} className="relative">
      {/* Non-blocking iPhone-style liquid water sheen pulse on page switch */}
      <div
        aria-hidden="true"
        className="ios-water-ripple-veil pointer-events-none fixed inset-x-0 top-14 z-30 mx-auto h-52 max-w-4xl rounded-full bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.28),rgba(37,99,235,0.14)_45%,transparent_75%)] blur-2xl"
      />
      <div className="ios-water-page-enter">
        <Suspense fallback={<PageLoader />}>{renderActivePage()}</Suspense>
      </div>
    </div>
  );
};

const LazyResumeModalHost: React.FC = () => {
  const { resumeUploadModalOpen } = useApp();
  if (!resumeUploadModalOpen) return null;
  return (
    <Suspense fallback={null}>
      <ResumeUploadModal />
    </Suspense>
  );
};

export function App() {
  return (
    <AppErrorBoundary>
      <AppProvider>
        <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#F8FAFC] text-[#0F172A]">
          <Navbar />
          <WebsiteAlertBar />
          <main className="flex-1">
            <PageRouter />
          </main>
          <LazyResumeModalHost />
          <Footer />
          <MobileBottomNav />
        </div>
      </AppProvider>
    </AppErrorBoundary>
  );
}

export default App;
