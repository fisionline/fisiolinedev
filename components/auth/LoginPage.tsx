
import React, { useState } from 'react';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';

interface LoginPageProps {
  onLogin: () => void;
  onForgotPassword: () => void;
  onShowPrivacy: () => void;
  onShowTerms: () => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin, onForgotPassword, onShowPrivacy, onShowTerms }) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="flex min-h-screen bg-white font-['Inter']">
      {/* Lado Esquerdo - Formulário */}
      <div className="w-full lg:w-1/2 p-8 md:p-16 lg:p-24 flex flex-col justify-between">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <img
            src="/logo.png"
            alt="Fisionline Logo"
            className="h-10 w-auto"
          />
        </div>

        {/* Form Container */}
        <div className="max-w-md w-full mx-auto space-y-8 animate-in fade-in zoom-in-95 duration-300">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-slate-900">Fazer login</h1>
            <p className="text-slate-500 text-sm">
              Seja bem vindo a SAO a plataforma criada para sua ONG.
            </p>
          </div>

          <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); onLogin(); }}>
            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700">Email</label>
              <input
                type="email"
                placeholder="Digite seu email"
                className="w-full h-11 px-4 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
              />
            </div>

            {/* Senha */}
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700">Senha</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Digite sua senha"
                  className="w-full h-11 px-4 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {/* Remember & Forgot */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer group">
                <div className="relative">
                  <input type="checkbox" className="peer sr-only" />
                  <div className="w-5 h-5 border-2 border-slate-200 rounded peer-checked:bg-blue-600 peer-checked:border-blue-600 transition-all"></div>
                  <svg className="absolute left-1 top-1 w-3 h-3 text-white opacity-0 peer-checked:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span className="text-sm font-medium text-slate-600 group-hover:text-slate-900 transition-colors">Lembrar senha</span>
              </label>
              <button
                type="button"
                onClick={onForgotPassword}
                className="text-sm font-bold text-blue-600 hover:underline bg-transparent border-none"
              >
                Esqueceu senha
              </button>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="w-full h-11 bg-[#4338CA] hover:bg-blue-800 text-white rounded-lg font-semibold shadow-sm transition-all active:scale-[0.98]"
            >
              Acessar conta
            </button>
          </form>

          {/* Privacy Note */}
          <div className="pt-4 flex items-center justify-center gap-2 text-[11px] text-slate-400">
            <ShieldCheck size={14} className="text-blue-500" />
            <p>Seus dados estão protegidos pela LGPD e criptografia de ponta.</p>
          </div>
        </div>

        {/* Footer com Políticas */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-t border-slate-100 pt-8">
          <div className="text-slate-400 text-xs font-medium">
            © Plataforma SAO 2026
          </div>
          <div className="flex items-center gap-6">
            <button
              onClick={onShowPrivacy}
              className="text-xs font-bold text-slate-400 hover:text-blue-600 transition-colors"
            >
              Políticas de Privacidade
            </button>
            <button
              onClick={onShowTerms}
              className="text-xs font-bold text-slate-400 hover:text-blue-600 transition-colors"
            >
              Termos de Uso
            </button>
          </div>
        </div>
      </div>

      {/* Lado Direito - Grade Decorativa */}
      <div className="hidden lg:flex lg:w-1/2 bg-white items-center justify-center overflow-hidden p-12">
        <div className="hidden lg:block lg:w-1/2 relative bg-slate-50 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-[#4338CA]/10 to-purple-500/10 z-10"></div>
          <img
            src="https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&q=80&w=2070"
            className="absolute inset-0 w-full h-full object-cover"
            alt="Office"
          />
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
