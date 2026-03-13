import { useEffect, useState, useContext, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { UserPreferencesContext } from './contexts/UserPreferencesContext';
import { ConnectivityContext } from '../contexts/ConnectivityContext';
import { Alert, AlertTitle, Box } from '@mui/material';
import logger from '../utils/logger';

const RulesPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { preferences } = useContext(UserPreferencesContext);
  const { isOnline } = useContext(ConnectivityContext);
  const [iframeUrl, setIframeUrl] = useState(`/docs/index.html${location.hash}`);
  const [iframeLoadFailed, setIframeLoadFailed] = useState(false);
  const iframeElementRef = useRef<HTMLIFrameElement | null>(null);

  const setIframeRefCallback = useCallback((node: HTMLIFrameElement | null) => {
    if (node) {
      iframeElementRef.current = node;
    } 
  }, []);

  const sendThemeToIframe = useCallback((theme: string) => {
    const iframe = iframeElementRef.current;
    if (iframe && iframe.contentWindow) {
       logger.debug(`[Parent App] Sending theme '${theme}' to iframe.`);
      iframe.contentWindow.postMessage({
        type: 'themeChange',
        theme: theme
      }, '*');
    } else {
       logger.warn('[Parent App] Iframe content window not ready when trying to send theme.');
    }
  }, []);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'urlChange') {
        const newUrl = event.data.url;
        const relativeUrl = newUrl.replace(window.location.origin + '/docs/index.html', '');
        navigate('/rules' + relativeUrl);
      }
    };

    window.addEventListener('message', handleMessage);

    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [navigate]);

  useEffect(() => {
    setIframeUrl(`/docs/index.html${location.hash}`);
  }, [location.hash]);

  useEffect(() => {
    sendThemeToIframe(preferences.theme);
  }, [preferences.theme, sendThemeToIframe]);

  useEffect(() => {
    const iframeElement = iframeElementRef.current;

    const handleLoad = () => {
      logger.debug('[Parent App] Iframe loaded. Sending initial theme.');
      sendThemeToIframe(preferences.theme); 
    };

    if (iframeElement) {
      iframeElement.addEventListener('load', handleLoad);
      logger.debug('[Parent App] Added load event listener to iframe.');

      return () => {
        iframeElement.removeEventListener('load', handleLoad);
        logger.debug('[Parent App] Removed load event listener from iframe.');
      };
    }
  }, [preferences.theme, sendThemeToIframe]);

  return (
    <div style={{ height: 'calc(100vh)', bottom: 0 }}>
      {(!isOnline && iframeLoadFailed) ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 'calc(100vh - 64px)', marginTop: '64px', p: 3 }}>
          <Alert severity="info" sx={{ maxWidth: 480 }}>
            <AlertTitle>Rules Unavailable Offline</AlertTitle>
            Rules content requires an internet connection on first visit. Once you&apos;ve visited the rules while online, they&apos;ll be cached for offline reading.
          </Alert>
        </Box>
      ) : (
        <iframe
          ref={setIframeRefCallback}
          src={iframeUrl}
          style={{
            width: '100%',
            height: 'calc(100vh - 64px)',
            border: 'none',
            marginTop: '64px',
          }}
          title="WordSmith Rules"
          onError={() => setIframeLoadFailed(true)}
        />
      )}
    </div>
  );
};

export default RulesPage;