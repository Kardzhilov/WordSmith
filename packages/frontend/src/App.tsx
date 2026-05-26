import './App.css';
import { BrowserRouter as Router, Route, Routes, Navigate, useLocation } from 'react-router-dom';
import { Suspense, lazy, useState, useContext, useEffect, useRef } from 'react';
import NavBar from './components/common/NavBar';
import RouteAnnouncer from './components/common/RouteAnnouncer';
import { NativeAuthProvider } from './components/contexts/NativeAuthContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import { ActiveCharacterProvider } from './components/contexts/ActiveCharacter';
import { UserPreferencesProvider } from './components/contexts/UserPreferencesContext';
import { PartyProvider } from './components/contexts/PartyContext';
import { CacheProvider } from './contexts/CacheContext';
import { ConnectivityProvider } from './contexts/ConnectivityContext';
import { Box } from '@mui/material';
import AuthErrorNotification from './components/common/AuthErrorNotification';
import ErrorBoundary from './components/common/ErrorBoundary';
import LazyLoadFallback from './components/common/LazyLoadFallback';
import OfflineBanner, { type SyncStatus } from './components/common/OfflineBanner';
import { ConnectivityContext } from './contexts/ConnectivityContext';
import { getSyncQueueCount } from './services/offlineDatabase';
import logger from './utils/logger';

// Lazy load components
const HomePage = lazy(() => import('./components/HomePage'));
const LoginPage = lazy(() => import('./components/LoginPage'));
const RulesPage = lazy(() => import('./components/RulesPage'));
const CharactersPage = lazy(() => import('./components/CharactersPage'));
const GameMasterPage = lazy(() => import('./components/GameMasterPage'));
const AttributionsPage = lazy(() => import('./components/AttributionsPage'));
const PrivacyPolicy = lazy(() => import('./components/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./components/TermsOfService'));
const TestPage = lazy(() => import('./components/TestPage'));
const NativeLoginPage = lazy(() => import('./components/auth/NativeLoginPage'));
const NativeRegisterPage = lazy(() => import('./components/auth/NativeRegisterPage'));
const NativeAccountPage = lazy(() => import('./components/auth/NativeAccountPage'));
const VerifyEmailPage = lazy(() => import('./components/auth/VerifyEmailPage'));
const ForgotPasswordPage = lazy(() => import('./components/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./components/auth/ResetPasswordPage'));

const navBarHeight = '64px';

/** Redirect to `to` preserving the current search string (e.g. ?token=). */
const SearchParamRedirect = ({ to }: { to: string }) => {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
};

const isDevHost = () => {
  const h = window.location.hostname;
  return h === 'localhost' || h === '127.0.0.1' || h.startsWith('192.168.') || h.startsWith('10.') || h.startsWith('172.');
};

/** Routes with ErrorBoundary that resets on navigation (needs to be inside Router). */
const AppRoutes = () => {
  const { pathname } = useLocation();
  // Use the top-level route segment as the key so sub-path changes
  // (e.g. /rules → /rules/characterCreation) don't remount the tree.
  const routeKey = '/' + (pathname.split('/')[1] || '');
  return (
    <Box component="main" id="main-content" tabIndex={-1} className='frame' sx={{ height: '100%', width: '100vw', marginTop: navBarHeight, overflow: 'hidden', outline: 'none' }}>
      <ErrorBoundary key={routeKey}>
        <Suspense fallback={<LazyLoadFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/account/login" element={<NativeLoginPage />} />
            <Route path="/account/register" element={<NativeRegisterPage />} />
            <Route path="/account/forgot" element={<ForgotPasswordPage />} />
            <Route path="/account/reset" element={<ResetPasswordPage />} />
            <Route path="/account/verify" element={<VerifyEmailPage />} />
            <Route path="/account" element={<NativeAccountPage />} />
            {/* Aliases for old email links — preserve the ?token= query string */}
            <Route path="/verify-email" element={<SearchParamRedirect to="/account/verify" />} />
            <Route path="/reset-password" element={<SearchParamRedirect to="/account/reset" />} />
            <Route path="/rules/*" element={<RulesPage />} />
            <Route path="/characters" element={<ProtectedRoute element={<CharactersPage />} />} />
            <Route path="/characters/party" element={<ProtectedRoute element={<CharactersPage subpage="party" />} />} />
            <Route path="/game-master" element={<ProtectedRoute element={<GameMasterPage />} />} />
            <Route path="/attributions" element={<AttributionsPage />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/tos" element={<TermsOfService />} />
            {isDevHost() && (
              <Route path="/test" element={<TestPage />} />
            )}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </Box>
  );
};

/** Inner component that can access ConnectivityContext (which wraps it). */
const AppContent = () => {
  const { isOnline } = useContext(ConnectivityContext);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [pendingCount, setPendingCount] = useState(0);
  const prevOnlineRef = useRef(isOnline);

  // Update pending count when offline
  useEffect(() => {
    if (!isOnline) {
      getSyncQueueCount().then(setPendingCount).catch(() => {});
    }
  }, [isOnline]);

  // Detect offline → online transition
  useEffect(() => {
    if (isOnline && !prevOnlineRef.current) {
      logger.debug('Back online');
      setSyncStatus('done');
      setPendingCount(0);
      setTimeout(() => setSyncStatus('idle'), 3000);
    }
    prevOnlineRef.current = isOnline;
  }, [isOnline]);

  return (
    <NativeAuthProvider>
      <UserPreferencesProvider>
        <ActiveCharacterProvider>
          <PartyProvider>
            <CacheProvider>
              <Router>
              <a href="#main-content" className="skip-link">Skip to main content</a>
              <RouteAnnouncer />
              <NavBar />
              <OfflineBanner syncStatus={syncStatus} pendingCount={pendingCount} />
              <AppRoutes />  
              <AuthErrorNotification />
            </Router>
            </CacheProvider>
          </PartyProvider>
        </ActiveCharacterProvider>
      </UserPreferencesProvider>
    </NativeAuthProvider>
  );
};

const App = () => (
  <ConnectivityProvider>
    <AppContent />
  </ConnectivityProvider>
);

export default App;