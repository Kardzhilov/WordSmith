import './App.css';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import LoginPage from './components/LoginPage';
import HomePage from './components/HomePage';
import RulesPage from './components/RulesPage';
import CharactersPage from './components/CharactersPage';
import AttributionsPage from './components/AttributionsPage';
import NavBar from './components/common/NavBar';
import { AuthContextProvider } from './components/contexts/AuthContextProvider';
import ProtectedRoute from './components/common/ProtectedRoute';
import { ActiveCharacterProvider } from './components/contexts/ActiveCharacter';
import { UserPreferencesProvider } from './components/contexts/UserPreferencesContext';
import { PartyProvider } from './components/contexts/PartyContext';
import { Box } from '@mui/material';
import AuthErrorNotification from './components/common/AuthErrorNotification';
import PrivacyPolicy from './components/PrivacyPolicy';

const navHeight = '64px';

// Define styles to be used in UserPreferencesContext
export const appStyles = {
  frame: {
    height: '100%', 
    width: '100vw', 
    marginTop: navHeight,
    overflow: 'hidden',
  },
  appBar: {
    minHeight: navHeight,
  }
};

const App = () => {
  return (
    <AuthContextProvider>
      <UserPreferencesProvider>
        <ActiveCharacterProvider>
          <PartyProvider>
            <Router>
              <NavBar />
              <Box className='frame' id='frame' sx={appStyles.frame}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/rules/*" element={<RulesPage />} />
                  <Route path="/characters" element={<ProtectedRoute element={<CharactersPage />} />} />
                  <Route path="/characters/party" element={<ProtectedRoute element={<CharactersPage subpage="party" />} />} />
                  <Route path="/attributions" element={<AttributionsPage />} />
                  <Route path="/privacy" element={<PrivacyPolicy />} />
                  {/* Catch-all route to redirect any unrecognized URL to home page */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Box>  
              <AuthErrorNotification />
            </Router>
          </PartyProvider>
        </ActiveCharacterProvider>
      </UserPreferencesProvider>
    </AuthContextProvider>
  );
}

export default App;