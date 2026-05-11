import React, { createContext, useContext, useRef, ReactNode } from 'react';

// Generic cache entry interface
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  isStale: boolean;
}

// Cache context interface
interface CacheContextType {
  getCache: <T>(key: string) => CacheEntry<T> | null;
  setCache: <T>(key: string, data: T, maxAge?: number) => void;
  invalidateCache: (key: string) => void;
  clearCache: () => void;
  markAsStale: (key: string) => void;
  updateFromBackground: <T>(key: string, data: T) => void;
}

const CacheContext = createContext<CacheContextType | undefined>(undefined);

// eslint-disable-next-line react-refresh/only-export-components
export const useCache = () => {
  const context = useContext(CacheContext);
  if (!context) {
    throw new Error('useCache must be used within a CacheProvider');
  }
  return context;
};

interface CacheProviderProps {
  children: ReactNode;
  defaultMaxAge?: number; // Default cache duration in milliseconds
}

export const CacheProvider: React.FC<CacheProviderProps> = ({ 
  children, 
  defaultMaxAge = 5 * 60 * 1000 // 5 minutes default
}) => {
  const cacheRef = useRef<Map<string, CacheEntry<unknown>>>(new Map());

  const getCache = <T,>(key: string): CacheEntry<T> | null => {
    const entry = cacheRef.current.get(key);
    if (!entry) return null;

    // Return the cached entry regardless of age - let the consumer decide
    return entry as CacheEntry<T>;
  };

  const setCache = <T,>(key: string, data: T, maxAge = defaultMaxAge) => {
    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      isStale: false
    };
    
    cacheRef.current.set(key, entry);

    // Set up automatic stale marking
    setTimeout(() => {
      markAsStale(key);
    }, maxAge);
  };

  const invalidateCache = (key: string) => {
    cacheRef.current.delete(key);
  };

  const clearCache = () => {
    cacheRef.current.clear();
  };

  const markAsStale = (key: string) => {
    const entry = cacheRef.current.get(key);
    if (entry) {
      entry.isStale = true;
    }
  };

  const updateFromBackground = <T,>(key: string, data: T) => {
    const entry = cacheRef.current.get(key);
    if (entry) {
      entry.data = data;
      entry.timestamp = Date.now();
      entry.isStale = false;
    } else {
      // If no existing entry, create a new one
      setCache(key, data);
    }
  };

  const contextValue: CacheContextType = {
    getCache,
    setCache,
    invalidateCache,
    clearCache,
    markAsStale,
    updateFromBackground
  };

  return (
    <CacheContext.Provider value={contextValue}>
      {children}
    </CacheContext.Provider>
  );
};

export default CacheContext;
