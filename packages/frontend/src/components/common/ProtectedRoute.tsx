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

  if (!nativeUser && !nativeReady) {
    return <LoadingScreen message="Loading..." />;
  }

  if (!nativeUser) {
    sessionStorage.setItem('loginRedirectPath', location.pathname);
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  if (isLoading) {
    return <LoadingScreen message="Loading character data..." />;
  }
  
  return element;
};

export default ProtectedRoute;