import React from 'react';
import { X, Play } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface WelcomeModalProps {
    isOpen: boolean;
    onClose: () => void;
    userId: string;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({ isOpen, onClose, userId }) => {
    if (!isOpen) return null;

    const handleDontShowAgain = async () => {
        try {
            await supabase
                .from('users')
                .update({ welcome_modal_seen: true })
                .eq('id', userId);
            onClose();
        } catch (error) {
            console.error('Error updating welcome status:', error);
            onClose(); // Close anyway
        }
    };

    return (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden relative animate-scaleIn">

                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 z-10 bg-white/20 hover:bg-white/40 text-white rounded-full p-2 transition-colors backdrop-blur-md"
                >
                    <X size={24} />
                </button>

                <div className="flex flex-col md:flex-row h-[600px] md:h-[500px]">

                    {/* Video Section */}
                    <div className="w-full md:w-2/3 bg-black relative flex items-center justify-center group">
                        <iframe
                            className="w-full h-full"
                            src="https://www.youtube.com/embed/MVfHC53msrA?autoplay=1&rel=0"
                            title="Bem-vindo ao FisioDevelop"
                            frameBorder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                        ></iframe>
                    </div>

                    {/* Content Section */}
                    <div className="w-full md:w-1/3 p-8 flex flex-col justify-between bg-gradient-to-br from-[#7B61FF] to-indigo-800 text-white">
                        <div>
                            <h2 className="text-3xl font-bold mb-4">Bem-vindo(a)! 🎉</h2>
                            <p className="text-indigo-100 leading-relaxed mb-6">
                                Estamos felizes em ter você aqui. Assista a este vídeo rápido para conhecer todas as funcionalidades da sua nova plataforma de gestão.
                            </p>

                            <ul className="space-y-3 mb-8">
                                <li className="flex items-center gap-3 text-sm font-medium">
                                    <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center"><Play size={12} fill="white" /></div>
                                    Agenda Inteligente
                                </li>
                                <li className="flex items-center gap-3 text-sm font-medium">
                                    <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center"><Play size={12} fill="white" /></div>
                                    Prontuários Digitais
                                </li>
                                <li className="flex items-center gap-3 text-sm font-medium">
                                    <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center"><Play size={12} fill="white" /></div>
                                    Gestão Financeira
                                </li>
                            </ul>
                        </div>

                        <div className="space-y-3">
                            <button
                                onClick={onClose}
                                className="w-full bg-white text-indigo-700 py-3 rounded-xl font-bold hover:bg-indigo-50 transition-colors shadow-lg"
                            >
                                Começar Agora
                            </button>

                            <button
                                onClick={handleDontShowAgain}
                                className="w-full text-indigo-200 text-xs hover:text-white transition-colors py-2"
                            >
                                Não mostrar este vídeo novamente
                            </button>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};
