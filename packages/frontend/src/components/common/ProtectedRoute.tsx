import React, {useContext} from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContextProvider';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import LoadingScreen from './LoadingScreen';

interface ProtectedRouteProps {
  element: React.ReactElement;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ element }) => {
  const { isSignedIn } = useContext(AuthContext);
  const { user: nativeUser, isReady: nativeReady } = useContext(NativeAuthContext);
  const { isLoading } = useContext(ActiveCharacterContext);
  const location = useLocation();

  const authed = isSignedIn || nativeUser !== null;

  // Native auth bootstraps from a cookie — wait until it's resolved before redirecting
  if (!authed && !nativeReady) {
    return <LoadingScreen message="Loading..." />;
  }

  // If not signed in by any method, redirect to login
  if (!authed) {
    sessionStorage.setItem('loginRedirectPath', location.pathname);
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  // If signed in but still loading character data, show loading screen
  if (isLoading) {
    return <LoadingScreen message="Loading character data..." />;
  }
  
  return element;
};

export default ProtectedRoute;