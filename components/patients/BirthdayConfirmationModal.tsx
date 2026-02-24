import React from 'react';
import { Gift, Send, X } from 'lucide-react';

interface BirthdayConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    patientName: string;
    loading: boolean;
}

export const BirthdayConfirmationModal: React.FC<BirthdayConfirmationModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    patientName,
    loading
}) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 transform transition-all scale-100 relative overflow-hidden">
                {/* Decoration Background */}
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500" />

                <div className="flex flex-col items-center text-center space-y-4 pt-4">
                    <div className="w-16 h-16 bg-pink-100 rounded-full flex items-center justify-center text-pink-500 mb-2 shadow-sm animate-bounce">
                        <Gift size={32} />
                    </div>

                    <h2 className="text-2xl font-bold text-gray-800">
                        Feliz Aniversário! 🎉
                    </h2>

                    <p className="text-gray-600 leading-relaxed">
                        Hoje é o aniversário de <span className="font-semibold text-gray-800">{patientName}</span>.
                        <br />
                        Deseja enviar uma mensagem de felicitações agora?
                    </p>

                    <div className="flex gap-3 w-full mt-6">
                        <button
                            onClick={onClose}
                            disabled={loading}
                            className="flex-1 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-colors disabled:opacity-50"
                        >
                            Não Enviar
                        </button>

                        <button
                            onClick={onConfirm}
                            disabled={loading}
                            className="flex-1 px-4 py-3 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white rounded-xl font-bold shadow-lg shadow-pink-200 transition-all transform active:scale-95 flex items-center justify-center gap-2 disabled:opacity-70"
                        >
                            {loading ? (
                                'Enviando...'
                            ) : (
                                <>
                                    <Send size={18} />
                                    Enviar Agora
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
