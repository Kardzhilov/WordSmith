import { useState, useCallback, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Box, useMediaQuery, useTheme } from '@mui/material';
import RulesSidebar, { DRAWER_WIDTH } from './rules/RulesSidebar';
import RulesContent from './rules/RulesContent';
import type { RulesManifest } from '../types/RulesManifest';
import rulesManifest from '../data/rulesManifest.json';

const manifest = rulesManifest as RulesManifest;

const RulesPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [sidebarOpen, setSidebarOpen] = useState(!isMobile);
  const [searchHighlight, setSearchHighlight] = useState('');
  const highlightKeyRef = useRef(0);
  const [highlightKey, setHighlightKey] = useState(0);

  // Derive the active page path from the URL
  const activePath = location.pathname
    .replace(/^\/rules\/?/, '')
    .replace(/\/$/, '');

  const handleToggleSidebar = useCallback(() => {
    setSidebarOpen(prev => !prev);
  }, []);

  const handleNavigate = useCallback(
    (path: string, searchQuery?: string) => {
      const route = path === '' ? '/rules' : `/rules/${path}`;
      navigate(route);
      setSearchHighlight(searchQuery ?? '');
      if (searchQuery) {
        highlightKeyRef.current += 1;
        setHighlightKey(highlightKeyRef.current);
      }
      if (isMobile) setSidebarOpen(false);
    },
    [navigate, isMobile],
  );

  // Sync sidebar with screen-size changes via media query subscription
  useEffect(() => {
    const mql = window.matchMedia(theme.breakpoints.down('md').replace('@media ', ''));
    const handler = (e: MediaQueryListEvent) => setSidebarOpen(!e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [theme.breakpoints]);

  return (
    <Box sx={{ display: 'flex', height: 'calc(100vh - 64px)', overflow: 'hidden', mt: '64px' }}>
      <RulesSidebar
        sidebar={manifest.sidebar}
        activePath={activePath}
        open={sidebarOpen}
        onToggle={handleToggleSidebar}
        onNavigate={handleNavigate}
      />
      <Box
        component="section"
        sx={{
          flexGrow: 1,
          overflow: 'auto',
          transition: 'margin-left 225ms cubic-bezier(0, 0, 0.2, 1)',
          ml: isMobile ? 0 : sidebarOpen ? 0 : `-${DRAWER_WIDTH}px`,
          width: '100%',
        }}
      >
        <RulesContent pagePath={activePath} searchHighlight={searchHighlight} highlightKey={highlightKey} />
      </Box>
    </Box>
  );
};

export default RulesPage;