// ─── Logger MUST be first import to activate console filters early ──
import { logger } from './services/loggerService';

import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Breadcrumbs from './components/Breadcrumbs';
import Login from './components/Login';
import { AuthProvider } from './context/AuthContext';
import { CandidateProvider } from './context/CandidateContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import RoleRoute from './components/RoleRoute';

import ErrorBoundary from './components/ErrorBoundary';
import { OfflineSyncService } from './services/offlineSyncService';
import { BackupService } from './services/backupService';
import * as Sentry from '@sentry/react';

// Initialize Sentry explicitly for production error tracking
if (import.meta.env.PROD) {
  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN || '',
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({
        maskAllText: false,
        blockAllMedia: false,
      }),
    ],
    // Tracing
    tracesSampleRate: 1.0, // Capture 100% of the transactions
    // Session Replay
    replaysSessionSampleRate: 0.1, // This sets the sample rate at 10%.
    replaysOnErrorSampleRate: 1.0, // If you're not already sampling the entire session, change the sample rate to 100% when sampling sessions where errors occur.
  });
}

// Lazy load route components for code splitting
const Dashboard = React.lazy(() => import('./components/Dashboard'));
const CandidateList = React.lazy(() => import('./components/CandidateList'));
const CandidateDetail = React.lazy(() => import('./components/CandidateDetail'));
const JobBoard = React.lazy(() => import('./components/JobBoard'));
const TeamChat = React.lazy(() => import('./components/chat/ModernTeamChat'));
const PipelineBoard = React.lazy(() => import('./components/PipelineBoard'));
const IntelligenceEngine = React.lazy(() => import('./components/IntelligenceEngine'));
const Settings = React.lazy(() => import('./components/Settings'));
const PartnerManager = React.lazy(() => import('./components/PartnerManager'));
const FinanceLedger = React.lazy(() => import('./components/FinanceLedger'));
const AuditLogPage = React.lazy(() => import('./components/AuditLogPage'));
const DigitalApplicationForm = React.lazy(() => import('./components/DigitalApplicationForm'));
const QuickAddForm = React.lazy(() => import('./components/QuickAddForm'));
// DevTools removed
const ComponentShowcase = React.lazy(() => import('./components/ComponentShowcase'));

// Initialize React Query Client with global defaults for enterprise scale
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes cache
      refetchOnWindowFocus: true,
      retry: 2, // retry a couple of times on failure for smooth experience
    }
  }
});

// Loading fallback component
const PageLoader = () => {
  React.useEffect(() => {
    logger.debug('PageLoader mounted');
  }, []);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
        <p className="mt-2 text-sm text-slate-600">Loading...</p>
      </div>
    </div>
  );
};

import MobileNav from './components/MobileNav';
import GlobalSearch from './components/GlobalSearch';

const App: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);

  React.useEffect(() => {
    // Initialize services safely — failures here must NOT crash the UI
    try {
      OfflineSyncService.init();
    } catch (e) {
      logger.warn('OfflineSyncService init failed (non-fatal)', e);
    }

    let backupInterval: ReturnType<typeof setInterval> | undefined;
    try {
      BackupService.checkAndRunAutoBackup();
      backupInterval = setInterval(() => {
        BackupService.checkAndRunAutoBackup();
      }, 15 * 60 * 1000);
    } catch (e) {
      logger.warn('BackupService init failed (non-fatal)', e);
    }

    return () => { if (backupInterval) clearInterval(backupInterval); };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <AuthProvider>
          <CandidateProvider>
            <ToastProvider>
              <BrowserRouter>
                <GlobalSearch />
                <Routes>
                  <Route path="/login" element={<Login />} />
                  <Route
                    path="/*"
                    element={
                      <ProtectedRoute>
                        <div className="flex min-h-dvh bg-slate-50 relative overflow-hidden">
                          {/* Overlay for mobile sidebar */}
                          {isSidebarOpen && (
                            <div
                              className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden"
                              onClick={() => setIsSidebarOpen(false)}
                            />
                          )}

                          <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

                          <div className="flex-1 flex flex-col min-w-0 w-full transition-all duration-300 lg:ml-[var(--sidebar-width)]">
                            <Header onMenuClick={() => setIsSidebarOpen(!isSidebarOpen)} />
                            <Breadcrumbs />
                            <main className="flex-1 overflow-y-auto overflow-x-hidden touch-pan-y">
                              <div className="pb-[calc(var(--bottom-nav-height)+1rem)] lg:pb-0 min-h-full">
                                <Suspense fallback={<PageLoader />}>
                                  <Routes>
                                    <Route path="/" element={<Dashboard />} />
                                    <Route path="/analytics" element={<IntelligenceEngine />} />
                                    <Route path="/pipeline" element={<PipelineBoard />} />
                                    <Route path="/candidates" element={<CandidateList />} />
                                    <Route path="/candidates/:id" element={<CandidateDetail />} />
                                    <Route path="/candidates/quick-add" element={<QuickAddForm />} />
                                    <Route path="/applications/new" element={<DigitalApplicationForm />} />
                                    <Route path="/jobs" element={
                                      <RoleRoute allowedRoles={['Admin']}>
                                        <JobBoard />
                                      </RoleRoute>
                                    } />
                                    <Route path="/partners/:id?" element={
                                      <RoleRoute allowedRoles={['Admin', 'HR']}>
                                        <PartnerManager />
                                      </RoleRoute>
                                    } />
                                    <Route path="/finance" element={
                                      <RoleRoute allowedRoles={['Admin', 'Finance', 'HR']}>
                                        <FinanceLedger />
                                      </RoleRoute>
                                    } />
                                    <Route path="/team-chat" element={<TeamChat />} />
                                    <Route path="/audit" element={
                                      <RoleRoute allowedRoles={['Admin']}>
                                        <AuditLogPage />
                                      </RoleRoute>
                                    } />
                                    <Route path="/settings" element={
                                      <RoleRoute allowedRoles={['Admin']}>
                                        <Settings />
                                      </RoleRoute>
                                    } />
                                    <Route path="/showcase" element={<ComponentShowcase />} />
                                    <Route path="*" element={<Navigate to="/" replace />} />
                                  </Routes>
                                </Suspense>
                              </div>
                            </main>
                            <MobileNav />
                          </div>
                        </div>
                      </ProtectedRoute>
                    }
                  />
                </Routes>
              </BrowserRouter>
            </ToastProvider>
          </CandidateProvider>
        </AuthProvider>
      </ErrorBoundary>
    </QueryClientProvider>
  );
};

export default App;