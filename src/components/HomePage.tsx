import { useNavigate } from 'react-router-dom';
import NavBar from './common/NavBar';
import styles from './HomePage.module.css';

const HomePage = () => {
  const navigate = useNavigate();

  return (
    <div>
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
          </section>
        </main>
      </div>
    </div>
  );
};

export default HomePage;