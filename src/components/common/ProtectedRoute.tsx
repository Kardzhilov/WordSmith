import React, {useContext} from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContextProvider';

interface ProtectedRouteProps {
  element: React.ReactElement;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ element }) => {
  const { isSignedIn } = useContext(AuthContext);

  return isSignedIn ? element : <Navigate to="/login" />;
};

export default ProtectedRoute;