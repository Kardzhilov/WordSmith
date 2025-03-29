import './App.css';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import LoginPage from './components/LoginPage';
import HomePage from './components/HomePage';
import RulesPage from './components/RulesPage';
import CharactersPage from './components/CharactersPage';
import NavBar from './components/common/NavBar';
import { AuthContextProvider } from './components/contexts/AuthContextProvider';
import ProtectedRoute from './components/common/ProtectedRoute';
import { ActiveCharacterProvider } from './components/contexts/ActiveCharacter';
import { UserPreferencesProvider } from './components/contexts/UserPreferencesContext';
import { Box, CssBaseline, ThemeProvider, createTheme } from '@mui/material';

const myMainColor = '#4a148c';
const navHeight = '64px';

const theme = createTheme({
  palette: {
    primary: {
      main: '#42a5f5',
    },
    secondary: {
      main: '#ffffff',
    },
  },
  components: {
    MuiIconButton: {
      styleOverrides: {
        root: {
          color: 'black',
          borderColor: 'black',
          '&:hover': {
            backgroundColor: 'grey',
            borderColor: 'black',
          },
          '&.Mui-selected': {
            backgroundColor: 'gray',
            color: 'white',
            borderColor: 'white',
            '&:hover': {
              backgroundColor: 'darkgray',
            },
          },
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          minHeight: navHeight,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          overflow: 'auto !important',
        },
      },
    },
    MuiCssBaseline: {
      styleOverrides: {
        '.frame': {
          height: '100%', 
          width: '100vw', 
          marginTop: navHeight,
          overflow: 'hidden',
        },
      },
    },
  },
});

const App = () => {
  return (
    <AuthContextProvider>
      <UserPreferencesProvider>
        <ActiveCharacterProvider>
          <ThemeProvider theme={theme}>
            <CssBaseline />
              <Router>
                <NavBar />
                <Box className='frame' id='frame'>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/rules/*" element={<RulesPage />} />
                  <Route path="/characters" element={<ProtectedRoute element={<CharactersPage />} />} />
                </Routes>
                </Box>  
              </Router>
          </ThemeProvider>
        </ActiveCharacterProvider>
      </UserPreferencesProvider>
    </AuthContextProvider>
  );
}

export default App;