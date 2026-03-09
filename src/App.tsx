import './App.css';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import NavBar from './components/common/NavBar';
import RouteAnnouncer from './components/common/RouteAnnouncer';
import { AuthContextProvider } from './components/contexts/AuthContextProvider';
import ProtectedRoute from './components/common/ProtectedRoute';
import { ActiveCharacterProvider } from './components/contexts/ActiveCharacter';
import { UserPreferencesProvider } from './components/contexts/UserPreferencesContext';
import { PartyProvider } from './components/contexts/PartyContext';
import { CacheProvider } from './contexts/CacheContext';
import { Box } from '@mui/material';
import AuthErrorNotification from './components/common/AuthErrorNotification';
import ErrorBoundary from './components/common/ErrorBoundary';
import LazyLoadFallback from './components/common/LazyLoadFallback';
import PrefetchManager from './components/common/PrefetchManager';

// Lazy load components
const HomePage = lazy(() => import('./components/HomePage'));
const LoginPage = lazy(() => import('./components/LoginPage'));
const OAuth2Callback = lazy(() => import('./components/OAuth2Callback').then(module => ({ default: module.OAuth2Callback })));
const RulesPage = lazy(() => import('./components/RulesPage'));
const CharactersPage = lazy(() => import('./components/CharactersPage'));
const GameMasterPage = lazy(() => import('./components/GameMasterPage'));
const AttributionsPage = lazy(() => import('./components/AttributionsPage'));
const PrivacyPolicy = lazy(() => import('./components/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./components/TermsOfService'));
const TestPage = lazy(() => import('./components/TestPage'));

const navBarHeight = '64px';

const App = () => {
  return (
    <AuthContextProvider>
      <UserPreferencesProvider>
        <ActiveCharacterProvider>
          <PartyProvider>
            <CacheProvider>
              <PrefetchManager />
              <Router>
              <a href="#main-content" className="skip-link">Skip to main content</a>
              <RouteAnnouncer />
              <NavBar />
              <Box component="main" id="main-content" tabIndex={-1} className='frame' sx={{ height: '100%', width: '100vw', marginTop: navBarHeight, overflow: 'hidden', outline: 'none' }}>
                <ErrorBoundary>
                  <Suspense fallback={<LazyLoadFallback />}>
                    <Routes>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/oauth2callback" element={<OAuth2Callback />} />
                      <Route path="/rules/*" element={<RulesPage />} />
                      <Route path="/characters" element={<ProtectedRoute element={<CharactersPage />} />} />
                      <Route path="/characters/party" element={<ProtectedRoute element={<CharactersPage subpage="party" />} />} />
                      <Route path="/game-master" element={<ProtectedRoute element={<GameMasterPage />} />} />
                      <Route path="/attributions" element={<AttributionsPage />} />
                      <Route path="/privacy" element={<PrivacyPolicy />} />
                      <Route path="/tos" element={<TermsOfService />} />
                      {window.location.hostname === 'localhost' && (
                        <Route path="/test" element={<TestPage />} />
                      )}
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </Suspense>
                </ErrorBoundary>
              </Box>  
              <AuthErrorNotification />
            </Router>
            </CacheProvider>
          </PartyProvider>
        </ActiveCharacterProvider>
      </UserPreferencesProvider>
    </AuthContextProvider>
  );
}

export default App;