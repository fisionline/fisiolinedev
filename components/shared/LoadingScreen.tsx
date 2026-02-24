
import React from 'react';

const LoadingScreen: React.FC = () => {
    return (
        <div className="fixed inset-0 z-[9999] bg-[#7B61FF]/60 backdrop-blur-sm flex items-center justify-center animate-in fade-in duration-300">
            <div className="flex flex-col items-center gap-4 animate-pulse">
                <img
                    src="/logo.png"
                    alt="Carregando..."
                    className="h-16 w-auto object-contain brightness-0 invert"
                />
                {/* Optional: Add a spinner or text if needed, but logo pulse is cleaner */}
            </div>
        </div>
    );
};

export default LoadingScreen;
