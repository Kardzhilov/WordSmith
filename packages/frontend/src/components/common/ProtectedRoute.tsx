import React, {useContext} from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import LoadingScreen from './LoadingScreen';

interface ProtectedRouteProps {
  element: React.ReactElement;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ element }) => {
  const { user: nativeUser, isReady: nativeReady } = useContext(NativeAuthContext);
  const { isLoading } = useContext(ActiveCharacterContext);
  const location = useLocation();

  // Wait until auth is resolved before redirecting
  if (!nativeUser && !nativeReady) {
    return <LoadingScreen message="Loading..." />;
  }

  // If not signed in, redirect to login
  if (!nativeUser) {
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