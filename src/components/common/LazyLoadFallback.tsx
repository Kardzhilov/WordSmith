import React from 'react';
import LoadingScreen from './LoadingScreen';

const LazyLoadFallback: React.FC = () => {
  return <LoadingScreen message="Loading..." />;
};

export default LazyLoadFallback; 