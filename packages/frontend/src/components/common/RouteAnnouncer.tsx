import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Maps route paths to human-readable page titles.
 * Used for screen reader announcements and document.title updates.
 */
const routeTitles: Record<string, string> = {
  '/': 'Home',
  '/login': 'Login',
  '/rules': 'Rules',
  '/characters': 'Characters',
  '/characters/party': 'Party',
  '/game-master': 'Game Master Tools',
  '/attributions': 'Attributions',
  '/privacy': 'Privacy Policy',
  '/tos': 'Terms of Service',
  '/account': 'Account',
  '/account/login': 'Sign In',
  '/account/register': 'Create Account',
  '/account/forgot': 'Forgot Password',
  '/account/reset': 'Reset Password',
  '/account/verify': 'Verify Email',
  '/verify-email': 'Verify Email',
  '/reset-password': 'Reset Password',
};

/**
 * Announces route changes to screen readers via an assertive live region
 * and updates document.title per WCAG 2.4.2 (Page Titled).
 * Also moves focus to the main content area for keyboard users.
 */
const RouteAnnouncer = () => {
  const location = useLocation();
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    const title = routeTitles[location.pathname] ?? 'Page';
    setAnnouncement(`Navigated to ${title}`);
    document.title = `${title} — WordSmith`;

    // Move focus to main content for keyboard users (WCAG 2.4.3)
    const main = document.getElementById('main-content');
    if (main) {
      main.focus();
    }
  }, [location.pathname]);

  return (
    <div
      aria-live="assertive"
      aria-atomic="true"
      role="status"
      style={{
        position: 'absolute',
        width: '1px',
        height: '1px',
        overflow: 'hidden',
        clip: 'rect(0 0 0 0)',
        whiteSpace: 'nowrap',
      }}
    >
      {announcement}
    </div>
  );
};

export default RouteAnnouncer;
