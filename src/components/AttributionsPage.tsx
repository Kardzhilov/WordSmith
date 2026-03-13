import React from 'react';
import { Link } from 'react-router-dom';
import styles from './AttributionsPage.module.css';

const AttributionsPage: React.FC = () => {
  return (
    <div>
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

            <div className={styles.attributionItem}>
              <h3>Emotion</h3>
              <p>CSS-in-JS library designed for high performance style composition (@emotion/react, @emotion/styled).</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/emotion-js/emotion/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">https://github.com/emotion-js/emotion/blob/main/LICENSE</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>Chart.js &amp; react-chartjs-2</h3>
              <p>Simple yet flexible JavaScript charting library and its React wrapper.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/chartjs/Chart.js/blob/master/LICENSE.md" target="_blank" rel="noopener noreferrer">https://github.com/chartjs/Chart.js/blob/master/LICENSE.md</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>date-fns</h3>
              <p>Modern JavaScript date utility library.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/date-fns/date-fns/blob/main/LICENSE.md" target="_blank" rel="noopener noreferrer">https://github.com/date-fns/date-fns/blob/main/LICENSE.md</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>idb</h3>
              <p>A tiny library that mirrors the IndexedDB API but with usability improvements.</p>
              <p><strong>License:</strong> ISC</p>
              <p><a href="https://github.com/jakearchibald/idb/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">https://github.com/jakearchibald/idb/blob/main/LICENSE</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>remark-gfm</h3>
              <p>Remark plugin to support GitHub Flavored Markdown.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/remarkjs/remark-gfm/blob/main/license" target="_blank" rel="noopener noreferrer">https://github.com/remarkjs/remark-gfm/blob/main/license</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>uuid</h3>
              <p>RFC-compliant UUID generation for JavaScript.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/uuidjs/uuid/blob/main/LICENSE.md" target="_blank" rel="noopener noreferrer">https://github.com/uuidjs/uuid/blob/main/LICENSE.md</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>vite-plugin-pwa / Workbox</h3>
              <p>Zero-config PWA plugin for Vite, powered by Google&apos;s Workbox.</p>
              <p><strong>License:</strong> MIT</p>
              <p><a href="https://github.com/vite-pwa/vite-plugin-pwa/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">https://github.com/vite-pwa/vite-plugin-pwa/blob/main/LICENSE</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>Playwright</h3>
              <p>Framework for browser end-to-end testing.</p>
              <p><strong>License:</strong> Apache-2.0</p>
              <p><a href="https://github.com/microsoft/playwright/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">https://github.com/microsoft/playwright/blob/main/LICENSE</a></p>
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

        <section className={styles.section}>
          <h2>Textures &amp; Patterns</h2>
          <div className={styles.attributionList}>
            <div className={styles.attributionItem}>
              <h3>Transparent Textures</h3>
              <p>Seamless tiling textures used for card backgrounds (natural-paper, rocky-wall, etc.).</p>
              <p><strong>Author:</strong> Atle Mo (patterns by Subtle Patterns / Toptal Designers)</p>
              <p><strong>License:</strong> CC BY-SA 3.0</p>
              <p><a href="https://www.transparenttextures.com/" target="_blank" rel="noopener noreferrer">https://www.transparenttextures.com/</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>Hero Patterns</h3>
              <p>SVG background patterns used in navigation components.</p>
              <p><strong>Author:</strong> Steve Schoger</p>
              <p><strong>License:</strong> CC BY 4.0</p>
              <p><a href="https://heropatterns.com/" target="_blank" rel="noopener noreferrer">https://heropatterns.com/</a></p>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <h2>Fonts</h2>
          <div className={styles.attributionList}>
            <div className={styles.attributionItem}>
              <h3>Cinzel</h3>
              <p>Display serif typeface used for headings and rank badges.</p>
              <p><strong>Author:</strong> Natanael Gama</p>
              <p><strong>License:</strong> SIL Open Font License 1.1</p>
              <p><a href="https://fonts.google.com/specimen/Cinzel" target="_blank" rel="noopener noreferrer">https://fonts.google.com/specimen/Cinzel</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>Alegreya</h3>
              <p>Body serif typeface used for general text.</p>
              <p><strong>Author:</strong> Juan Pablo del Peral (Huerta Tipográfica)</p>
              <p><strong>License:</strong> SIL Open Font License 1.1</p>
              <p><a href="https://fonts.google.com/specimen/Alegreya" target="_blank" rel="noopener noreferrer">https://fonts.google.com/specimen/Alegreya</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>Lexend</h3>
              <p>Variable font designed for improved reading proficiency, used as the dyslexia-friendly option.</p>
              <p><strong>Author:</strong> Bonnie Shaver-Troup, Thomas Jockin, et al.</p>
              <p><strong>License:</strong> SIL Open Font License 1.1</p>
              <p><a href="https://fonts.google.com/specimen/Lexend" target="_blank" rel="noopener noreferrer">https://fonts.google.com/specimen/Lexend</a></p>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <h2>Design Inspirations</h2>
          <div className={styles.attributionList}>
            <div className={styles.attributionItem}>
              <h3>Pokémon Cards CSS</h3>
              <p>Advanced CSS holographic and foil card effects. Techniques from this project inspired the Party Card&apos;s holographic tilt, shimmer, and rainbow gradient effects.</p>
              <p><strong>Author:</strong> simey (simeydotme)</p>
              <p><strong>License:</strong> GPL-3.0</p>
              <p><a href="https://github.com/simeydotme/pokemon-cards-css" target="_blank" rel="noopener noreferrer">https://github.com/simeydotme/pokemon-cards-css</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>RNShaderCard</h3>
              <p>React Native holographic shader card effects. Inspired the tilt-tracking and glare approach used in the Party Card.</p>
              <p><strong>Author:</strong> Jerin John K</p>
              <p><strong>License:</strong> GPL-3.0</p>
              <p><a href="https://github.com/jerinjohnk/RNShaderCard" target="_blank" rel="noopener noreferrer">https://github.com/jerinjohnk/RNShaderCard</a></p>
            </div>

            <div className={styles.attributionItem}>
              <h3>Holographic Sticker</h3>
              <p>React component library for holographic sticker effects. Inspired the layered gradient and sparkle approach.</p>
              <p><strong>Author:</strong> Lawted Wu &amp; jh3yy</p>
              <p><a href="https://holographic-sticker.vercel.app/" target="_blank" rel="noopener noreferrer">https://holographic-sticker.vercel.app/</a></p>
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