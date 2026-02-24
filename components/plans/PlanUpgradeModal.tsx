import React, { useEffect, useState } from 'react';
import { X, Check, ArrowRight, AlertTriangle } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface Plan {
    id: number;
    planosInterno: string;
    planosDescricao: string; // Correct column name
    planosValor: number;
    planosAtivo: boolean;
    planosCiclo: 'MONTHLY' | 'YEARLY' | 'SEMIANNUALLY';
}

interface PlanUpgradeModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentPlanName: string;
    currentPrice: number;
    onPlanChangeSuccess: () => void;
}

export const PlanUpgradeModal: React.FC<PlanUpgradeModalProps> = ({ isOpen, onClose, currentPlanName, currentPrice, onPlanChangeSuccess }) => {
    const [allPlans, setAllPlans] = useState<Plan[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
    const [processing, setProcessing] = useState(false);
    const [downgradeWarningOpen, setDowngradeWarningOpen] = useState(false);
    const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'YEARLY'>('MONTHLY');

    useEffect(() => {
        if (isOpen) {
            fetchPlans();
            setSelectedPlan(null);
            setDowngradeWarningOpen(false);
        }
    }, [isOpen]);

    const fetchPlans = async () => {
        setLoading(true);
        try {
            const { data } = await supabase
                .from('PLANOS')
                .select('*')
                .eq('planosAtivo', true)
                .in('planosInterno', ['PROFISSIONAL', 'PREMIUM', 'PRIME'])
                .order('planosValor', { ascending: true });

            if (data) {
                setAllPlans(data as any);
            }
        } catch (error) {
            console.error('Error fetching plans:', error);
        } finally {
            setLoading(false);
        }
    };

    // Filter plans based on selected cycle schema
    // Assuming DB has 'MONTHLY' and 'YEARLY' in 'planosCiclo' OR uses 'planosMensal' boolean legacy
    const displayedPlans = allPlans.filter(p => {
        // Normalizing cycle check
        const isMonthly = p.planosCiclo === 'MONTHLY' || (p as any).planosMensal === true;
        const isYearly = p.planosCiclo === 'YEARLY' || (p.planosCiclo === undefined && (p as any).planosMensal === false);

        if (billingCycle === 'MONTHLY') return isMonthly;
        if (billingCycle === 'YEARLY') return isYearly;
        return false;
    });

    const handleSelectPlan = (plan: Plan) => {
        // allow re-selection even if same name, if it's a different ID (e.g. changing cycle of same plan?)
        // But here we filtered by cycle.
        // Prevent selecting EXACT current plan instance if we knew the ID.
        // For now, rely on name check or price check?
        // Actually, logic: if name AND price matches current, maybe invalid?
        // Let's just allow selection.
        if (plan.planosInterno.toLowerCase() === currentPlanName.toLowerCase() && Math.abs(plan.planosValor - currentPrice) < 0.1) return;

        setSelectedPlan(plan);
    };

    const isDowngrade = selectedPlan && selectedPlan.planosValor < currentPrice;

    const handleConfirmChange = async () => {
        if (!selectedPlan) return;

        if (isDowngrade && !downgradeWarningOpen) {
            setDowngradeWarningOpen(true);
            return;
        }

        setProcessing(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            const response = await fetch(`${import.meta.env.VITE_API_URL}/subscription/change-plan`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify({
                    newPlanId: selectedPlan.id, // SEND EXACT ID
                    newPlanName: selectedPlan.planosInterno,
                    newPrice: selectedPlan.planosValor,
                    cycle: billingCycle
                })
            });

            const result = await response.json();

            if (result.status === 'success') {
                onPlanChangeSuccess();
                onClose();
            } else {
                alert('Erro ao alterar plano: ' + result.message);
            }

        } catch (error) {
            console.error('Error changing plan:', error);
            alert('Erro ao processar alteração de plano.');
        } finally {
            setProcessing(false);
        }
    };

    if (!isOpen) return null;

    if (downgradeWarningOpen && selectedPlan) {
        return (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
                <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 text-center space-y-6">
                    <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto">
                        <AlertTriangle size={32} />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-900">Atenção: Downgrade de Plano</h3>
                        <p className="text-slate-600 mt-2">
                            Você escolheu migrar para o plano <span className="font-bold text-slate-800">{selectedPlan.planosInterno}</span> ({billingCycle === 'MONTHLY' ? 'Mensal' : 'Anual'}).
                        </p>
                        <p className="text-slate-500 text-sm mt-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                            Ao confirmar, você perderá acesso imediato aos recursos exclusivos do seu plano atual (se houver).
                            A cobrança será ajustada para <strong>R$ {selectedPlan.planosValor.toFixed(2)}</strong> a partir da próxima fatura/ciclo.
                        </p>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={() => setDowngradeWarningOpen(false)}
                            className="flex-1 py-3 text-slate-600 font-semibold hover:bg-slate-50 rounded-xl transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            onClick={handleConfirmChange}
                            disabled={processing}
                            className="flex-1 py-3 bg-amber-500 text-white font-bold rounded-xl hover:bg-amber-600 transition-colors shadow-lg shadow-amber-200 flex items-center justify-center gap-2"
                        >
                            {processing ? 'Processando...' : 'Confirmar Downgrade'}
                        </button>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl shadow-xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                <div className="p-6 border-b border-slate-100 flex items-center justify-between shrink-0">
                    <h2 className="text-xl font-bold text-slate-800">Alterar Plano</h2>

                    {/* Cycle Toggle */}
                    <div className="flex bg-slate-100 p-1 rounded-lg">
                        <button
                            onClick={() => setBillingCycle('MONTHLY')}
                            className={`px-4 py-1.5 text-sm font-bold rounded-md transition-all ${billingCycle === 'MONTHLY' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            Mensal
                        </button>
                        <button
                            onClick={() => setBillingCycle('YEARLY')}
                            className={`px-4 py-1.5 text-sm font-bold rounded-md transition-all ${billingCycle === 'YEARLY' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            Anual
                        </button>
                    </div>

                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto flex-1 bg-slate-50">
                    {loading ? (
                        <div className="flex justify-center p-8"><div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div></div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {displayedPlans.map((plan: Plan) => {
                                // Formatting name case for display
                                const displayName = plan.planosInterno.charAt(0).toUpperCase() + plan.planosInterno.slice(1).toLowerCase();
                                const isCurrent = plan.planosInterno.toUpperCase() === currentPlanName.toUpperCase() && Math.abs(plan.planosValor - currentPrice) < 0.1;
                                const isSelected = selectedPlan?.id === plan.id;

                                return (
                                    <div
                                        key={plan.id}
                                        onClick={() => !isCurrent && handleSelectPlan(plan)}
                                        className={`
                                            relative p-6 rounded-2xl border-2 transition-all cursor-pointer flex flex-col h-full
                                            ${isCurrent
                                                ? 'border-emerald-200 bg-emerald-50/50 cursor-default ring-1 ring-emerald-100'
                                                : isSelected
                                                    ? 'border-indigo-500 bg-white ring-4 ring-indigo-500/10 shadow-xl scale-[1.02]'
                                                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
                                            }
                                        `}
                                    >
                                        {isCurrent && (
                                            <div className="absolute top-4 right-4 text-emerald-600 bg-emerald-100 px-2 py-1 rounded-md text-xs font-bold">
                                                Atual
                                            </div>
                                        )}
                                        <h3 className="font-bold text-lg text-slate-900">{displayName}</h3>
                                        <div className="mt-2 mb-4">
                                            <span className="text-3xl font-black text-slate-900">R$ {plan.planosValor}</span>
                                            <span className="text-slate-500 text-sm">/{billingCycle === 'MONTHLY' ? 'mês' : 'ano'}</span>
                                        </div>
                                        <div className="text-sm text-slate-600 mb-6 flex-1">
                                            {/* Use planosDescricao here */}
                                            <p className="line-clamp-4">{plan.planosDescricao || "Recursos completos para sua clínica."}</p>
                                        </div>

                                        <button
                                            disabled={isCurrent}
                                            className={`
                                                w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2
                                                ${isCurrent
                                                    ? 'bg-emerald-100 text-emerald-700 opacity-70'
                                                    : isSelected
                                                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                                }
                                            `}
                                        >
                                            {isCurrent ? <><Check size={16} /> Atual</> : isSelected ? 'Selecionado' : 'Selecionar'}
                                        </button>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>

                <div className="p-6 border-t border-slate-100 bg-white flex justify-end gap-3 shrink-0">
                    <button onClick={onClose} className="px-6 py-3 text-slate-600 font-semibold hover:bg-slate-50 rounded-xl transition-colors">
                        Cancelar
                    </button>
                    <button
                        onClick={handleConfirmChange}
                        disabled={!selectedPlan || processing}
                        className={`
                            px-8 py-3 rounded-xl font-bold text-white shadow-lg transition-all flex items-center gap-2
                            ${!selectedPlan || processing
                                ? 'bg-slate-300 cursor-not-allowed shadow-none'
                                : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200 hover:scale-105 active:scale-95'
                            }
                        `}
                    >
                        {processing ? 'Processando...' :
                            (selectedPlan && selectedPlan.planosValor < currentPrice) ? 'Fazer Downgrade' : 'Fazer Upgrade'}
                        {!processing && <ArrowRight size={18} />}
                    </button>
                </div>
            </div>
        </div>
    );
};
