import React, { useState, useEffect } from 'react';
import { Check, Loader2, ArrowLeft, ShieldCheck, Zap, Calendar, Clipboard, Video, LogOut } from 'lucide-react';
import { Plan } from '../shared/LandingPage';
import { CheckoutWizard } from '../financial/CheckoutWizard';
import { supabase } from '../../supabaseClient';

interface RenewalPlanSelectorProps {
    user: any; // User object containing id and asaas_customer_id
    onBack: () => void;
    onSuccess: () => void;
}

export const RenewalPlanSelector: React.FC<RenewalPlanSelectorProps> = ({ user, onBack, onSuccess }) => {
    const [plans, setPlans] = useState<Plan[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'annually'>('monthly');

    const handleLogout = async () => {
        try {
            await supabase.auth.signOut();
            window.location.reload(); // Force reload to clear state and go to landing
        } catch (error) {
            console.error('Error logging out:', error);
        }
    };

    useEffect(() => {
        const fetchPlans = async () => {
            try {
                const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/plans`);
                const data = await res.json();
                if (Array.isArray(data)) {
                    // Start of robust mapping logic (Ported from LandingPage)
                    const types = Array.from(new Set(data.map((p: any) => p.planosInterno)));

                    const formatName = (name: string) => {
                        if (!name) return '';
                        return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
                    };

                    const mappedPlans = types.map((type: any) => {
                        // Fallback logic for legacy/boolean schema (planosMensal vs planosCiclo)
                        const monthly = data.find((p: any) => p.planosInterno === type && (p.planosCiclo === 'MONTHLY' || p.planosMensal === true));
                        const yearly = data.find((p: any) => p.planosInterno === type && (p.planosCiclo === 'YEARLY' || p.planosMensal === false));

                        const baseData = monthly || yearly;
                        if (!baseData) return null;

                        // Definição de Estilos (Ícone e Cor) baseada no nome do plano
                        let style = { color: 'bg-slate-100 text-slate-600', icon: <ShieldCheck size={24} /> };
                        const typeUpper = type.toUpperCase();
                        if (typeUpper === 'PROFISSIONAL') {
                            style = { color: 'bg-slate-100 text-slate-600', icon: <ShieldCheck size={24} /> };
                        } else if (typeUpper === 'PREMIUM') {
                            style = { color: 'bg-[#7B61FF] text-white', icon: <Zap size={24} /> };
                        }

                        const features = baseData.planosBeneficios
                            ? baseData.planosBeneficios.split(',').map((s: string) => s.trim())
                            : [];

                        return {
                            id: type.toLowerCase(),
                            name: formatName(type),
                            description: baseData.planosDescricao || '',
                            monthlyPrice: monthly?.planosValor || 0,
                            annualPrice: yearly?.planosValor || 0, // Total annual price, NOT divided
                            monthlyVariant: monthly, // Keep full DB object for checkout
                            yearlyVariant: yearly, // Keep full DB object for checkout
                            features,
                            color: style.color,
                            icon: style.icon,
                            recommended: baseData.recomendado === true
                        };
                    }).filter(p => p !== null) as Plan[];

                    setPlans(mappedPlans.sort((a, b) => (a.monthlyPrice || 0) - (b.monthlyPrice || 0)));
                }
            } catch (error) {
                console.error('Error fetching plans:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchPlans();
    }, []);

    const handleSelectPlan = (plan: any) => {
        // Get the correct variant based on billing cycle
        const dbPlan = billingCycle === 'annually'
            ? (plan.yearlyVariant || plan.monthlyVariant)
            : (plan.monthlyVariant || plan.yearlyVariant);

        if (!dbPlan) {
            console.error('No plan variant found');
            return;
        }

        // Create checkout plan object with correct data
        const checkoutPlan = {
            id: dbPlan.id, // Real DB ID
            name: plan.name,
            description: plan.description,
            price: dbPlan.planosValor,
            cycle: dbPlan.planosCiclo,
            features: plan.features || [],
            color: plan.color,
            icon: plan.icon
        };

        setSelectedPlan(checkoutPlan);
    };

    if (selectedPlan) {
        return (
            <CheckoutWizard
                plan={selectedPlan}
                billingCycle={billingCycle}
                onClose={() => setSelectedPlan(null)}
                onSuccess={onSuccess}
                existingUserId={user?.id}
                existingAsaasCustomerId={user?.asaas_customer_id}
                initialStep={3}
            />
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 font-sans animate-fadeIn">
            <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-6 sticky top-0 z-50">
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors">
                        <ArrowLeft size={20} />
                    </button>
                    <h1 className="text-lg font-bold text-slate-800">Renovar Assinatura</h1>
                </div>
                <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-sm font-semibold transition-colors"
                >
                    <LogOut size={16} />
                    Sair da conta
                </button>
            </header>

            <main className="max-w-6xl mx-auto px-6 py-12">
                <div className="text-center mb-12">
                    <h2 className="text-3xl font-black text-slate-900 mb-4">Escolha seu novo plano</h2>
                    <p className="text-slate-600 max-w-2xl mx-auto">Sua assinatura expirou ou precisa ser renovada. Selecione um dos planos abaixo para continuar acessando a plataforma.</p>
                </div>

                {/* Billing Cycle Toggle */}
                <div className="flex justify-center mb-12">
                    <div className="bg-slate-200 p-1.5 rounded-2xl flex items-center relative gap-1">
                        <button
                            onClick={() => setBillingCycle('monthly')}
                            className={`px-6 py-3 rounded-xl text-sm font-bold transition-all relative z-10 ${billingCycle === 'monthly' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
                        >
                            Mensal
                        </button>
                        <button
                            onClick={() => setBillingCycle('annually')}
                            className={`px-6 py-3 rounded-xl text-sm font-bold transition-all relative z-10 ${billingCycle === 'annually' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
                        >
                            Anual
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center py-20">
                        <Loader2 className="animate-spin text-slate-400" size={40} />
                    </div>
                ) : (
                    <div className="grid md:grid-cols-3 gap-8 items-start">
                        {plans.map((plan) => (
                            <div key={plan.id} className={`bg-white rounded-3xl p-8 border-2 transition-all hover:-translate-y-2 relative ${plan.recommended ? 'border-[#7B61FF] shadow-xl shadow-indigo-100 scale-105 z-10' : 'border-slate-100 shadow-lg hover:shadow-xl'}`}>
                                {plan.recommended && (
                                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#7B61FF] text-white px-4 py-1.5 rounded-full text-xs font-bold tracking-wider uppercase shadow-lg">
                                        Mais Popular
                                    </div>
                                )}
                                <div className="mb-6">
                                    <h3 className="text-xl font-bold text-slate-900">{plan.name}</h3>
                                    <p className="text-sm text-slate-500 mt-2">{plan.description}</p>
                                </div>
                                <div className="flex items-baseline gap-1 mb-8">
                                    <span className="text-sm font-bold text-slate-400">R$</span>
                                    <span className="text-4xl font-black text-slate-900">
                                        {(billingCycle === 'monthly' ? plan.monthlyPrice : plan.annualPrice).toFixed(2).replace('.', ',')}
                                    </span>
                                    <span className="text-sm font-bold text-slate-400">{billingCycle === 'monthly' ? '/mês' : '/ano'}</span>
                                </div>

                                <button
                                    onClick={() => handleSelectPlan(plan)}
                                    className={`w-full py-4 rounded-xl font-bold text-base transition-all ${plan.recommended ? 'bg-[#7B61FF] text-white hover:bg-[#6A51E6] shadow-lg shadow-indigo-200' : 'bg-slate-100 text-slate-900 hover:bg-slate-200'}`}
                                >
                                    Escolher {plan.name}
                                </button>

                                <div className="mt-8 space-y-4">
                                    {plan.features.map((feature, i) => (
                                        <div key={i} className="flex items-start gap-3 text-sm text-slate-600">
                                            <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                                                <Check size={12} strokeWidth={3} />
                                            </div>
                                            {feature}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
};
