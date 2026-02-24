
import React, { useState } from 'react';
import { Mail, ArrowLeft, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

interface ResetPasswordPageProps {
  onBackToLogin?: () => void;
  onBack?: () => void;
}

const ResetPasswordPage: React.FC<ResetPasswordPageProps> = ({ onBackToLogin, onBack }) => {
  const handleBack = onBackToLogin || onBack;
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      console.log('Enviando solicitação de reset para o servidor:', email);

      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const data = await response.json();

      if (data.status === 'success') {
        setIsSuccess(true);
      } else {
        console.error('Erro retornado pelo servidor:', data);
        throw new Error(data.message || 'Erro ao processar solicitação.');
      }

    } catch (err: any) {
      console.error('Erro reset frontend:', err);
      setError(err.message || 'Erro de conexão com o servidor. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center font-['Inter'] overflow-hidden">
      {/* Background Image with Purple Overlay */}
      <div className="absolute inset-0 z-0">
        <img
          src="https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&q=80&w=2000"
          className="w-full h-full object-cover"
          alt="Office Background"
        />
        <div className="absolute inset-0 bg-[#2E1065]/90 mix-blend-multiply" />
      </div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-lg px-4 flex flex-col items-center">
        {/* Logo SAO */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-white">
            <span className="text-2xl font-bold tracking-tight">FISIONLINE</span>
          </div>
        </div>

        {/* Card */}
        <div className="bg-white w-full rounded-2xl shadow-2xl p-8 md:p-12 animate-in fade-in zoom-in-95 duration-500">
          {!isSuccess ? (
            <>
              <div className="space-y-4 mb-8">
                <h1 className="text-3xl font-bold text-slate-900">Recuperar Senha</h1>
                <p className="text-slate-500 text-sm leading-relaxed">
                  Digite seu e-mail abaixo e enviaremos um link seguro para você redefinir sua senha.
                </p>
                <div className="h-px bg-slate-100 w-full" />
              </div>

              <form className="space-y-6" onSubmit={handleSubmit}>
                {error && (
                  <div className="bg-red-50 text-red-600 p-3 rounded-lg flex items-center gap-2 text-sm">
                    <AlertCircle size={16} />
                    {error}
                  </div>
                )}

                {/* Email */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">E-mail</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seu@email.com"
                      className="w-full h-12 pl-12 pr-4 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 outline-none focus:border-[#7B61FF] focus:ring-4 focus:ring-[#7B61FF]/10 transition-all"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-12 bg-[#7B61FF] hover:bg-[#6A51E6] disabled:opacity-70 text-white rounded-lg font-bold shadow-lg shadow-indigo-200 transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  {isLoading ? <Loader2 className="animate-spin" /> : 'Enviar Link de Recuperação'}
                </button>
              </form>

              <button
                onClick={handleBack}
                className="mt-6 w-full flex items-center justify-center gap-2 text-sm font-bold text-slate-400 hover:text-slate-600 transition-colors"
              >
                <ArrowLeft size={16} /> Voltar para o login
              </button>
            </>
          ) : (
            <div className="text-center py-8 space-y-6 animate-in fade-in slide-in-from-bottom-4">
              <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 size={40} />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-slate-900">Link Enviado!</h2>
                <p className="text-slate-500 text-sm max-w-xs mx-auto">
                  Verifique sua caixa de entrada (e spam) no e-mail <strong>{email}</strong>. Clique no link recebido para criar uma nova senha.
                </p>
              </div>
              <button
                onClick={handleBack}
                className="mt-4 bg-slate-100 hover:bg-slate-200 text-slate-700 px-6 py-2.5 rounded-xl font-bold text-sm transition-colors"
              >
                Voltar para Login
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
