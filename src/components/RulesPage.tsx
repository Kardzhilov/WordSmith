import { useEffect, useState, useContext } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { UserPreferencesContext } from './contexts/UserPreferencesContext';

const RulesPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { preferences } = useContext(UserPreferencesContext);
  const [iframeUrl, setIframeUrl] = useState(`/docs/index.html${location.hash}`);
  const [iframeRef, setIframeRef] = useState<HTMLIFrameElement | null>(null);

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

  // Pass the current theme to the iframe
  useEffect(() => {
    if (iframeRef && iframeRef.contentWindow) {
      iframeRef.contentWindow.postMessage({
        type: 'themeChange',
        theme: preferences.theme
      }, '*');
    }
  }, [preferences.theme, iframeRef]);

  return (
    <div style={{ height: 'calc(100vh)', bottom: 0 }}>
      <iframe
        ref={setIframeRef}
        src={iframeUrl}
        style={{
          width: '100%',
          height: 'calc(100vh - 64px)',
          border: 'none',
          marginTop: '64px',
        }}
        title="WordSmith Rules"
      />
    </div>
  );
};

export default RulesPage;