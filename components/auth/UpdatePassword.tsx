import React, { useState } from 'react';
import { Activity, CheckCircle2, Loader2, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface UpdatePasswordProps {
    onBack: () => void;
}

export const UpdatePassword: React.FC<UpdatePasswordProps> = ({ onBack }) => {
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        // Validação: mínimo 6 caracteres
        if (password.length < 6) {
            setError('A senha deve ter no mínimo 6 caracteres.');
            setLoading(false);
            return;
        }

        // Validação: senhas coincidem
        if (password !== confirmPassword) {
            setError('As senhas não coincidem. Por favor, verifique.');
            setLoading(false);
            return;
        }

        try {
            const { error } = await supabase.auth.updateUser({
                password: password
            });

            if (error) throw error;

            // Clear must_change_password flag
            const { data: userData } = await supabase.auth.getUser();
            if (userData.user) {
                await supabase
                    .from('users')
                    .update({ must_change_password: false })
                    .eq('id', userData.user.id);
            }

            setSuccess(true);
            setTimeout(() => onBack(), 3000);
        } catch (err: any) {
            setError(err.message || 'Erro ao atualizar a senha.');
        } finally {
            setLoading(false);
        }
    };

    const isValid = password.length >= 6 && password === confirmPassword;

    return (
        <div className="min-h-screen w-full flex bg-white font-sans animate-fadeIn">
            {/* Left Side - Form */}
            <div className="w-full lg:w-1/2 flex items-center justify-center p-8 lg:p-16 xl:p-24">
                <div className="w-full max-w-md space-y-8">

                    <div className="flex items-center gap-2 mb-10">
                        <div className="bg-[#7B61FF] p-1.5 rounded-lg">
                            <Activity className="text-white" size={24} />
                        </div>
                        <span className="font-bold text-xl tracking-tight text-[#7B61FF]">FISIONLINE</span>
                    </div>

                    {!success ? (
                        <>
                            <div className="space-y-2">
                                <h1 className="text-3xl font-bold text-gray-900">Nova Senha</h1>
                                <p className="text-gray-500">Defina uma nova senha para sua conta. Mínimo de 6 caracteres.</p>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-6 mt-8">
                                {error && (
                                    <div className="bg-red-50 text-red-600 p-4 rounded-xl flex items-center gap-3 text-sm font-medium animate-fadeIn">
                                        <AlertCircle size={20} className="shrink-0" />
                                        {error}
                                    </div>
                                )}

                                {/* Nova Senha */}
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-700 block">Nova senha</label>
                                    <div className="relative">
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="Mínimo 6 caracteres"
                                            className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] placeholder:text-gray-300 transition-all"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        >
                                            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                        </button>
                                    </div>
                                    {password.length > 0 && password.length < 6 && (
                                        <p className="text-xs text-red-500">A senha deve ter pelo menos 6 caracteres.</p>
                                    )}
                                </div>

                                {/* Confirmar Senha */}
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-700 block">Confirmar senha</label>
                                    <div className="relative">
                                        <input
                                            type={showConfirmPassword ? "text" : "password"}
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            placeholder="Repita a senha"
                                            className={`w-full px-4 py-3 bg-white border rounded-xl text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] placeholder:text-gray-300 transition-all ${confirmPassword.length > 0 && password !== confirmPassword
                                                ? 'border-red-400'
                                                : confirmPassword.length > 0 && password === confirmPassword
                                                    ? 'border-emerald-400'
                                                    : 'border-gray-200'
                                                }`}
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        >
                                            {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                        </button>
                                    </div>
                                    {confirmPassword.length > 0 && password !== confirmPassword && (
                                        <p className="text-xs text-red-500">As senhas não coincidem.</p>
                                    )}
                                    {confirmPassword.length > 0 && password === confirmPassword && password.length >= 6 && (
                                        <p className="text-xs text-emerald-600">✓ Senhas coincidem!</p>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading || !isValid}
                                    className="w-full bg-[#7B61FF] hover:bg-[#6A51E6] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl shadow-lg shadow-indigo-200 transition-all flex items-center justify-center gap-2"
                                >
                                    {loading ? <Loader2 className="animate-spin" /> : 'Atualizar Senha'}
                                </button>
                            </form>
                        </>
                    ) : (
                        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-8 text-center animate-fadeIn">
                            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4 text-emerald-600">
                                <CheckCircle2 size={32} />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">Senha Atualizada!</h3>
                            <p className="text-gray-600 mb-6">
                                Sua senha foi redefinida com sucesso. Você será redirecionado para o login em instantes.
                            </p>
                            <button
                                onClick={onBack}
                                className="bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors"
                            >
                                Ir para Login agora
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Right Side - Image */}
            <div className="hidden lg:block w-1/2 relative bg-gray-100">
                <img
                    src="https://images.unsplash.com/photo-1666214280557-f1b5022eb634?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80"
                    alt="Physiotherapy"
                    className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-indigo-900/10 mix-blend-multiply"></div>
            </div>
        </div>
    );
};
