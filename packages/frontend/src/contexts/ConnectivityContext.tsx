import { createContext, useState, useEffect, useCallback, type ReactNode } from 'react';

interface ConnectivityState {
    isOnline: boolean;
}

// eslint-disable-next-line react-refresh/only-export-components
export const ConnectivityContext = createContext<ConnectivityState>({
    isOnline: true,
});

interface ConnectivityProviderProps {
    children: ReactNode;
}

export const ConnectivityProvider: React.FC<ConnectivityProviderProps> = ({ children }) => {
    const [isOnline, setIsOnline] = useState(navigator.onLine);

    const handleOnline = useCallback(() => setIsOnline(true), []);
    const handleOffline = useCallback(() => setIsOnline(false), []);

    useEffect(() => {
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, [handleOnline, handleOffline]);

    return (
        <ConnectivityContext.Provider value={{ isOnline }}>
            {children}
        </ConnectivityContext.Provider>
    );
};
