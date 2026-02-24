
import React, { createContext, useContext, useState, ReactNode } from 'react';
import LoadingScreen from './LoadingScreen';

interface LoadingContextType {
    isLoading: boolean;
    showLoading: () => void;
    hideLoading: () => void;
    setLoading: (loading: boolean) => void;
}

const LoadingContext = createContext<LoadingContextType | undefined>(undefined);

export const LoadingProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [isLoading, setIsLoading] = useState(false);

    // Helper to prevent rapid flickering if needed, but simple for now
    const showLoading = () => setIsLoading(true);
    const hideLoading = () => setIsLoading(false);
    const setLoading = (loading: boolean) => setIsLoading(loading);

    return (
        <LoadingContext.Provider value={{ isLoading, showLoading, hideLoading, setLoading }}>
            {children}
            {isLoading && <LoadingScreen />}
        </LoadingContext.Provider>
    );
};

export const useLoading = () => {
    const context = useContext(LoadingContext);
    if (context === undefined) {
        throw new Error('useLoading must be used within a LoadingProvider');
    }
    return context;
};
