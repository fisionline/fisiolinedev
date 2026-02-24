import React, { useEffect, useState } from 'react';
import { supabase } from '../../supabaseClient';
import { InvoiceHistory } from './InvoiceHistory';
import { PlanUpgradeModal } from './PlanUpgradeModal';
import { Activity, Database, Users, Briefcase, AlertTriangle, X } from 'lucide-react';

export const MySubscription: React.FC = () => {
    const [planInfo, setPlanInfo] = useState<any>(null);
    const [usage, setUsage] = useState<any>(null);
    const [invoices, setInvoices] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingInvoices, setLoadingInvoices] = useState(true);
    const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [cancelling, setCancelling] = useState(false);

    useEffect(() => {
        fetchSubscriptionData();
        fetchInvoices();
    }, []);

    const fetchSubscriptionData = async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            const res = await fetch(`${import.meta.env.VITE_API_URL}/subscription/my-plan`, {
                headers: { 'Authorization': `Bearer ${session.access_token}` }
            });
            const data = await res.json();

            if (data.status === 'success') {
                setPlanInfo(data.plan);
                setUsage(data.usage);
            }
        } catch (error) {
            console.error('Error fetching subscription:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchInvoices = async () => {
        setLoadingInvoices(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            const res = await fetch(`${import.meta.env.VITE_API_URL}/subscription/invoices`, {
                headers: { 'Authorization': `Bearer ${session.access_token}` }
            });
            const data = await res.json();
            if (data.status === 'success') {
                setInvoices(data.invoices);
            }
        } catch (error) {
            console.error('Error fetching invoices:', error);
        } finally {
            setLoadingInvoices(false);
        }
    };

    const handleCancelSubscription = async () => {
        setCancelling(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            const res = await fetch(`${import.meta.env.VITE_API_URL}/subscription/cancel`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                }
            });
            const data = await res.json();

            if (data.status === 'success') {
                alert(data.message);
                setCancelModalOpen(false);
                fetchSubscriptionData(); // Refresh data
            } else {
                alert('Erro ao cancelar: ' + data.message);
            }
        } catch (error: any) {
            console.error('Error cancelling subscription:', error);
            alert('Erro ao cancelar assinatura.');
        } finally {
            setCancelling(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center p-12">
                <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        )
    }

    return (
        <div className="p-6 md:p-8 max-w-6xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-8">
                <h1 className="text-3xl font-black text-slate-800 tracking-tight">Minha Assinatura</h1>
                <p className="text-slate-500 mt-2 font-medium">Gerencie seu plano, faturas e limites de uso.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* Active Plan Card */}
                <div className="bg-indigo-600 rounded-3xl p-8 text-white relative overflow-hidden shadow-xl shadow-indigo-200">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
                    <div className="absolute bottom-0 left-0 w-48 h-48 bg-indigo-500/30 rounded-full blur-2xl -ml-10 -mb-10 pointer-events-none"></div>

                    <div className="relative z-10 h-full flex flex-col justify-between">
                        <div>
                            <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/40 rounded-lg text-xs font-bold uppercase tracking-wider mb-4 border border-indigo-400/30">
                                <Activity size={12} /> {planInfo?.isMember ? 'Plano da Clínica' : 'Plano Ativo'}
                            </div>
                            <h2 className="text-4xl font-black tracking-tight mb-2">{planInfo?.name}</h2>
                            <p className="text-indigo-100 font-medium">
                                {planInfo?.status === 'ACTIVE'
                                    ? `Renova em ${new Date(planInfo?.renewalDate).toLocaleDateString('pt-BR')}`
                                    : (planInfo?.status === 'cancelled' || planInfo?.status === 'canceled')
                                        ? `Acesso até ${planInfo?.accessEndsAt ? new Date(planInfo.accessEndsAt).toLocaleDateString('pt-BR') : new Date(planInfo?.renewalDate).toLocaleDateString('pt-BR')}`
                                        : 'Status: ' + planInfo?.status}
                            </p>
                        </div>

                        <div className="mt-8 pt-8 border-t border-indigo-500/30 flex flex-col gap-4">
                            <div className="flex items-end justify-between">
                                <div>
                                    <span className="text-3xl font-bold">R$ {planInfo?.price?.toFixed(2)}</span>
                                    <span className="text-indigo-200 text-sm ml-1">
                                        {planInfo?.cycle === 'YEARLY' ? '/ano' : planInfo?.cycle === 'SEMIANNUALLY' ? '/semestre' : '/mês'}
                                    </span>
                                </div>
                                {!planInfo?.isMember && (
                                    <button
                                        onClick={() => setUpgradeModalOpen(true)}
                                        className="bg-white text-indigo-700 px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-indigo-50 hover:scale-105 active:scale-95 transition-all shadow-lg"
                                    >
                                        Fazer Upgrade de Plano
                                    </button>
                                )}
                            </div>
                            {planInfo?.status === 'ACTIVE' && !planInfo?.isMember && (
                                <button
                                    onClick={() => setCancelModalOpen(true)}
                                    className="w-full py-2.5 rounded-xl text-sm font-medium text-indigo-200 hover:text-white hover:bg-indigo-500/30 transition-all border border-indigo-400/30"
                                >
                                    Cancelar Assinatura
                                </button>
                            )}
                            {planInfo?.isMember && (
                                <p className="text-indigo-200 text-sm text-center">
                                    Gerenciado pelo administrador da clínica
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Resource Consumption */}
                <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-200 flex flex-col justify-center">
                    <div className="flex items-center gap-2 text-slate-800 font-bold text-lg mb-6">
                        <Database size={20} className="text-slate-400" />
                        Consumo de Recursos
                    </div>

                    <div className="space-y-6">
                        {/* Storage */}
                        <div>
                            <div className="flex justify-between text-sm mb-2">
                                <span className="text-slate-600 font-medium">Armazenamento</span>
                                <span className="text-slate-400">{usage?.storage.used}GB / {usage?.storage.total}{usage?.storage.unit}</span>
                            </div>
                            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                <div className="h-full bg-[#7B61FF] rounded-full" style={{ width: `${(usage?.storage.used / usage?.storage.total) * 100}%` }}></div>
                            </div>
                        </div>

                        {/* Users */}
                        <div>
                            <div className="flex justify-between text-sm mb-2">
                                <span className="text-slate-600 font-medium">Usuários</span>
                                <span className="text-slate-400">{usage?.users.used} / {usage?.users.total}</span>
                            </div>
                            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(usage?.users.used / usage?.users.total) * 100}%` }}></div>
                            </div>
                        </div>

                        {/* Patients */}
                        <div>
                            <div className="flex justify-between text-sm mb-2">
                                <span className="text-slate-600 font-medium">Pacientes Ativos</span>
                                <span className="text-emerald-500 font-semibold">{usage?.patients.used} <span className="text-slate-300 font-normal">/ {usage?.patients.total}</span></span>
                            </div>
                            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden relative">
                                <div className="absolute inset-0 bg-gradient-to-r from-slate-200 to-slate-100 w-full animate-pulse"></div>
                                {/* Placeholder for infinite */}
                                <div className="h-full bg-slate-300 w-full opacity-0"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <InvoiceHistory invoices={invoices} isLoading={loadingInvoices} />

            {planInfo && (
                <PlanUpgradeModal
                    isOpen={upgradeModalOpen}
                    onClose={() => setUpgradeModalOpen(false)}
                    currentPlanName={planInfo.name}
                    currentPrice={planInfo.price}
                    onPlanChangeSuccess={() => {
                        fetchSubscriptionData();
                        alert('Plano atualizado com sucesso!');
                    }}
                />
            )}

            {/* Cancel Confirmation Modal */}
            {cancelModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 text-center space-y-6">
                        <button
                            onClick={() => setCancelModalOpen(false)}
                            className="absolute top-4 right-4 p-2 hover:bg-slate-100 rounded-full text-slate-400"
                        >
                            <X size={20} />
                        </button>
                        <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
                            <AlertTriangle size={32} />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-slate-900">Cancelar Assinatura?</h3>
                            <p className="text-slate-600 mt-2">
                                Ao cancelar, você ainda terá acesso até <span className="font-bold text-slate-800">{planInfo?.renewalDate ? new Date(planInfo.renewalDate).toLocaleDateString('pt-BR') : 'o fim do período atual'}</span>.
                            </p>
                            <p className="text-slate-500 text-sm mt-4 bg-amber-50 p-4 rounded-xl border border-amber-100">
                                <strong>Atenção:</strong> Após essa data, você e todos os funcionários da clínica perderão acesso ao sistema automaticamente.
                            </p>
                        </div>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setCancelModalOpen(false)}
                                className="flex-1 py-3 text-slate-600 font-semibold hover:bg-slate-50 rounded-xl transition-colors"
                            >
                                Manter Assinatura
                            </button>
                            <button
                                onClick={handleCancelSubscription}
                                disabled={cancelling}
                                className="flex-1 py-3 bg-red-500 text-white font-bold rounded-xl hover:bg-red-600 transition-colors shadow-lg shadow-red-200 flex items-center justify-center gap-2"
                            >
                                {cancelling ? 'Cancelando...' : 'Confirmar Cancelamento'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
