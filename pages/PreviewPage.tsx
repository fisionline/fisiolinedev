
import React, { useEffect, useState } from 'react';
import { PublicProfile } from '../components/shared/PublicProfile';

export const PreviewPage = () => {
    const [previewData, setPreviewData] = useState<any>(null);

    useEffect(() => {
        // Listen for messages from the parent window (Settings page)
        const handleMessage = (event: MessageEvent) => {
            if (event.data && event.data.type === 'UPDATE_PREVIEW') {
                setPreviewData(event.data.payload);
            }
        };

        window.addEventListener('message', handleMessage);

        // Notify parent that we are ready
        window.parent.postMessage({ type: 'PREVIEW_READY' }, '*');

        return () => window.removeEventListener('message', handleMessage);
    }, []);

    if (!previewData) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-white">
                <div className="animate-pulse flex flex-col items-center">
                    <div className="h-12 w-12 bg-slate-200 rounded-full mb-4"></div>
                    <div className="h-4 w-32 bg-slate-200 rounded"></div>
                </div>
            </div>
        );
    }

    return <PublicProfile previewData={previewData} />;
};
