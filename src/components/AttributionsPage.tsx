import React from 'react';
import { Link } from 'react-router-dom';
import NavBar from './common/NavBar';
import styles from './AttributionsPage.module.css';

const AttributionsPage: React.FC = () => {
  return (
    <div>
      <NavBar />
      <div className={styles.container}>
        <h1 className={styles.title}>Third-Party Attributions</h1>
        <p className={styles.intro}>
          This page lists all third-party software, libraries, resources, and assets used in the WordSmith project.
          We're grateful to all the developers and creators who have made their work available for use.
        </p>

        <section className={styles.section}>
          <h2>Libraries &amp; Frameworks</h2>
          <div className={styles.attributionList}>
            <div className={styles.attributionItem}>
              <h3>React</h3>
              <p>JavaScript library for building user interfaces.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/facebook/react/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">https://github.com/facebook/react/blob/main/LICENSE</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>React Router</h3>
              <p>Declarative routing for React applications.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/remix-run/react-router/blob/main/LICENSE.md" target="_blank" rel="noopener noreferrer">https://github.com/remix-run/react-router/blob/main/LICENSE.md</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>Material-UI</h3>
              <p>React components for faster and easier web development.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/mui/material-ui/blob/master/LICENSE" target="_blank" rel="noopener noreferrer">https://github.com/mui/material-ui/blob/master/LICENSE</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>MUI X Charts (@mui/x-charts)</h3>
              <p>Advanced data visualization components, including Radar charts.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/mui/mui-x/blob/master/LICENSE" target="_blank" rel="noopener noreferrer">https://github.com/mui/mui-x/blob/master/LICENSE</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>React Markdown</h3>
              <p>Markdown component for React.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/remarkjs/react-markdown/blob/main/license" target="_blank" rel="noopener noreferrer">https://github.com/remarkjs/react-markdown/blob/main/license</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>React Icons</h3>
              <p>SVG React icons of popular icon packs.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/react-icons/react-icons/blob/master/LICENSE" target="_blank" rel="noopener noreferrer">https://github.com/react-icons/react-icons/blob/master/LICENSE</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>Vite</h3>
              <p>Next generation frontend tooling.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/vitejs/vite/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">https://github.com/vitejs/vite/blob/main/LICENSE</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>Google Auth Library</h3>
              <p>Google's officially supported node.js client library for using OAuth 2.0.</p>
              <p><strong>License:</strong> Apache-2.0</p>
              <p><a href="https://github.com/googleapis/google-auth-library-nodejs/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">https://github.com/googleapis/google-auth-library-nodejs/blob/main/LICENSE</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>Docsify</h3>
              <p>A magical documentation site generator.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/docsifyjs/docsify/blob/master/LICENSE" target="_blank" rel="noopener noreferrer">https://github.com/docsifyjs/docsify/blob/master/LICENSE</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>Docsify Themeable</h3>
              <p>Themeable styling for Docsify.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/jhildenbiddle/docsify-themeable/blob/master/LICENSE" target="_blank" rel="noopener noreferrer">https://github.com/jhildenbiddle/docsify-themeable/blob/master/LICENSE</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>Docsify Mustache</h3>
              <p>Docsify plugin that allows rendering templates with data using Mustache.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/docsify-mustache/docsify-mustache.github.io" target="_blank" rel="noopener noreferrer">https://github.com/docsify-mustache/docsify-mustache.github.io</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>Docsify Tabs</h3>
              <p>A docsify.js plugin for displaying tabbed content from markdown.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/jhildenbiddle/docsify-tabs/blob/master/LICENSE" target="_blank" rel="noopener noreferrer">https://github.com/jhildenbiddle/docsify-tabs/blob/master/LICENSE</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>Docsify Footnote</h3>
              <p>A plugin for docsify that creates footnotes.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/sy-records/docsify-footnote/blob/master/LICENSE" target="_blank" rel="noopener noreferrer">https://github.com/sy-records/docsify-footnote/blob/master/LICENSE</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>Docsify Flexible Alerts</h3>
              <p>Docsify plugin to convert blockquotes into beautiful alerts.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/fzankl/docsify-plugin-flexible-alerts/blob/master/LICENSE" target="_blank" rel="noopener noreferrer">https://github.com/fzankl/docsify-plugin-flexible-alerts/blob/master/LICENSE</a></p>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <h2>Icons &amp; Assets</h2>
          <div className={styles.attributionList}>
            <div className={styles.attributionItem}>
              <h3>Font Awesome Icons</h3>
              <p>SVG icons used in the application.</p>
              <p><strong>Icons:</strong> heart.svg, person-running.svg, tree.svg</p>
              <p><strong>License:</strong> CC BY 4.0</p>
              <p><a href="https://github.com/FortAwesome/Font-Awesome/blob/6.x/LICENSE.txt" target="_blank" rel="noopener noreferrer">https://github.com/FortAwesome/Font-Awesome/blob/6.x/LICENSE.txt</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>Bootstrap Icons</h3>
              <p>SVG icons from the Bootstrap Icons library.</p>
              <p><strong>Icons:</strong> lightning-fill.svg</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/twbs/icons/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">https://github.com/twbs/icons/blob/main/LICENSE</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>Game Icons Inverted</h3>
              <p>SVG icons for game development.</p>
              <p><strong>Icons:</strong> checked-shield.svg, healing.svg, back-pain.svg</p>
              <p><strong>License:</strong> CC BY 3.0</p>
              <p><a href="https://github.com/delacannon/game-icons-inverted" target="_blank" rel="noopener noreferrer">https://github.com/delacannon/game-icons-inverted</a></p>
              <p>Original icons by Lorc, Delapouite, et al. available on <a href="https://game-icons.net" target="_blank" rel="noopener noreferrer">https://game-icons.net</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>Tabler Icons</h3>
              <p>A set of over 5500 free MIT-licensed high-quality SVG icons for you to use in your projects.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/tabler/tabler-icons" target="_blank" rel="noopener noreferrer">https://github.com/tabler/tabler-icons</a></p>
            </div>
          </div>
        </section>

        <div className={styles.backLink}>
          <Link to="/">Return to Home</Link>
        </div>
      </div>
    </div>
  );
};

export default AttributionsPage; 