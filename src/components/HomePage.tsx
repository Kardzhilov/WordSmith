import { useNavigate } from 'react-router-dom';
import { useRef } from 'react';
import NavBar from './common/NavBar';
import styles from './HomePage.module.css';
import { Link } from 'react-router-dom';

const HomePage = () => {
  const navigate = useNavigate();
  const licenseSectionRef = useRef<HTMLDivElement>(null);
  
  const scrollToLicense = () => {
    licenseSectionRef.current?.scrollIntoView({ 
      behavior: 'smooth',
      block: 'start'
    });
  };

  // Function to scroll back to top
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  return (
    <div className={styles.fullPage}>
      <NavBar />
      <div className={styles.pageWrapper}>
        <div className={styles.dots}></div>
        <div className={styles.dots2}></div>
        <div className={styles.dots3}></div>
        <main className={styles.container}>
          <section className={styles.hero}>
            <h1 className={styles.title}>Welcome to WordSmith</h1>
            <p className={styles.subtitle}>
              Create and manage your characters with our intuitive tools. 
              Start your journey by exploring the rules or jump right into character creation.
            </p>
            <div className={styles.actionButtons}>
              <button 
                className={styles.button}
                onClick={() => navigate('/rules')}
              >
                Learn the Rules
              </button>
              <button 
                className={styles.button}
                onClick={() => navigate('/characters')}
              >
                Create Character
              </button>
            </div>
            
            <div className={styles.scrollIndicator} onClick={scrollToLicense}>
              <div className={styles.scrollText}>Scroll for license information</div>
              <div className={styles.scrollArrow}></div>
            </div>
          </section>
        </main>
        
        <section className={styles.licenseSection} ref={licenseSectionRef}>
          <h2 className={styles.licenseTitle}>License</h2>
          <div className={styles.licenseContent}>
            <p>This project is licensed under the Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License (CC BY-NC-SA 4.0).</p>
            
            <h3>You are free to:</h3>
            <ul>
              <li><strong>Share</strong> — copy and redistribute the material in any medium or format</li>
              <li><strong>Adapt</strong> — remix, transform, and build upon the material</li>
            </ul>
            
            <h3>Under the following terms:</h3>
            <ul>
              <li><strong>Attribution</strong> — You must give appropriate credit, provide a link to the license, and indicate if changes were made.</li>
              <li><strong>NonCommercial</strong> — You may not use the material for commercial purposes.</li>
              <li><strong>ShareAlike</strong> — If you remix, transform, or build upon the material, you must distribute your contributions under the same license as the original.</li>
            </ul>
            
            <div className={styles.attributionNote}>
              <p>
                This project uses third-party libraries, icons, and other resources.
                <br />
                <Link 
                  to="/attributions" 
                  className={styles.licenseLink}
                >
                  View third-party attributions
                </Link>
              </p>
            </div>
            
            <p>
              <a 
                href="https://creativecommons.org/licenses/by-nc-sa/4.0/" 
                target="_blank" 
                rel="noopener noreferrer"
                className={styles.licenseLink}
              >
                View complete license
              </a>
            </p>
            
            <div style={{ marginTop: '2rem', display: 'flex', gap: '2rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/privacy" className={styles.licenseLink}>
                Privacy Policy
              </Link>
              <Link to="/tos" className={styles.licenseLink}>
                Terms of Service
              </Link>
            </div>
            
            <div className={styles.scrollIndicator} onClick={scrollToTop}>
              <div className={styles.scrollText}>Back to top</div>
              <div className={`${styles.scrollArrow} ${styles.scrollArrowUp}`}></div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default HomePage;