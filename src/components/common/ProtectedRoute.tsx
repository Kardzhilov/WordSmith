import React, {useContext} from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContextProvider';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import LoadingScreen from './LoadingScreen';

interface ProtectedRouteProps {
  element: React.ReactElement;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ element }) => {
  const { isSignedIn } = useContext(AuthContext);
  const { isLoading } = useContext(ActiveCharacterContext);
  const location = useLocation();

  // If not signed in, redirect to login with the current location
  if (!isSignedIn) {
    // Store the intended destination in sessionStorage to survive OAuth redirect
    sessionStorage.setItem('loginRedirectPath', location.pathname);
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  // If signed in but still loading character data, show loading screen
  if (isLoading) {
    return <LoadingScreen message="Loading character data..." />;
  }
  
  // If signed in and character data loaded, show the protected component
  return element;
};

export default ProtectedRoute;