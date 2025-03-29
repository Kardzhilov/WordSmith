import React, {useContext} from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContextProvider';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import LoadingScreen from './LoadingScreen';

interface ProtectedRouteProps {
  element: React.ReactElement;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ element }) => {
  const { isSignedIn } = useContext(AuthContext);
  const { isLoading } = useContext(ActiveCharacterContext);

  // If not signed in, redirect to login
  if (!isSignedIn) {
    return <Navigate to="/login" />;
  }
  
  // If signed in but still loading character data, show loading screen
  if (isLoading) {
    return <LoadingScreen message="Loading character data..." />;
  }
  
  // If signed in and character data loaded, show the protected component
  return element;
};

export default ProtectedRoute;