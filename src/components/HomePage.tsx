import { useNavigate } from 'react-router-dom';
import NavBar from './common/NavBar';

const HomePage = () => {
  const navigate = useNavigate();

  return (
    <div>
      <NavBar />
      <h1>Welcome to WordSmith Web</h1>
      <button onClick={() => navigate('/rules')}>Rules</button>
      <button onClick={() => navigate('/characters')}>Characters</button>
    </div>
  );
};

export default HomePage;