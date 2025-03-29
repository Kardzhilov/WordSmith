import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const RulesPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [iframeUrl, setIframeUrl] = useState(`/docs/index.html${location.hash}`);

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

  return (
    <div style={{ height: 'calc(100vh - 64px)', bottom: 0 }}>
      <iframe
        src={iframeUrl}
        style={{
          width: '100%',
          height: '100%',
          border: 'none',
        }}
        title="WordSmith Rules"
      />
    </div>
  );
};

export default RulesPage;