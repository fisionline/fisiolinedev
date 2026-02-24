import React, { useState } from 'react';
import { X, Lock, Save, Loader } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface ChangePasswordModalProps {
    isOpen: boolean;
    onClose: () => void;
    email?: string;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ isOpen, onClose, email }) => {
    if (!isOpen) return null;

    const [currentPassword, setCurrentPassword] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ text: string, type: 'success' | 'error' } | null>(null);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);

        // Validation
        if (!currentPassword) {
            setMessage({ text: 'Por favor, informe sua senha atual.', type: 'error' });
            setLoading(false);
            return;
        }

        if (password.length < 6) {
            setMessage({ text: 'A nova senha deve ter no mínimo 6 dígitos.', type: 'error' });
            setLoading(false);
            return;
        }

        if (password !== confirmPassword) {
            setMessage({ text: 'As novas senhas não coincidem.', type: 'error' });
            setLoading(false);
            return;
        }

        try {
            // 1. Verify Current Password (by attempting login)
            if (email) {
                const { error: loginError } = await supabase.auth.signInWithPassword({
                    email: email,
                    password: currentPassword
                });

                if (loginError) {
                    throw new Error('Senha atual incorreta.');
                }
            }

            // 2. Update to New Password
            const { error } = await supabase.auth.updateUser({ password: password });

            if (error) throw error;

            setMessage({ text: 'Senha alterada com sucesso!', type: 'success' });
            setCurrentPassword('');
            setPassword('');
            setConfirmPassword('');
            setTimeout(() => onClose(), 2000);
        } catch (err: any) {
            setMessage({ text: 'Erro: ' + err.message, type: 'error' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden relative animate-scaleIn">

                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <Lock className="text-[#7B61FF]" size={20} /> Alterar Senha
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSave} className="p-6 space-y-4">
                    {message && (
                        <div className={`p-3 rounded-lg text-sm font-semibold text-center ${message.type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                            {message.text}
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-gray-500 uppercase">Senha Atual</label>
                        <input
                            type="password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            placeholder="Sua senha atual"
                            className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl text-gray-800 font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF] transition-all"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-gray-500 uppercase">Nova Senha</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Mínimo 6 caracteres"
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF] transition-all"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-gray-500 uppercase">Confirmar Nova Senha</label>
                        <input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Repita a nova senha"
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7B61FF] transition-all"
                        />
                    </div>

                    <div className="pt-2">
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-[#7B61FF] hover:bg-[#6A51E6] text-white font-bold py-3 rounded-xl shadow-md shadow-indigo-200 transition-colors disabled:opacity-70 flex items-center justify-center gap-2"
                        >
                            {loading ? <Loader className="animate-spin" size={20} /> : <Save size={20} />} Salvar Nova Senha
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
