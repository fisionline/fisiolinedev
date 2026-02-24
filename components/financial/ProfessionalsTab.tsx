
import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';
import { User, DollarSign, Percent, Save, RefreshCw, Calendar, CheckCircle, TrendingUp, Filter } from 'lucide-react';

export const ProfessionalsTab: React.FC = () => {
    const [professionals, setProfessionals] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState<string | null>(null);
    const [month, setMonth] = useState(new Date().getMonth() + 1);
    const [year, setYear] = useState(new Date().getFullYear());
    const [stats, setStats] = useState({ totalRevenue: 0, totalCommission: 0 });

    const loadData = async () => {
        setLoading(true);
        try {
            // Updated Date Range Logic
            const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
            const endDate = new Date(year, month, 0).toISOString().split('T')[0]; // Last day of month

            const { data, error } = await supabase.rpc('get_professional_commissions', {
                p_start_date: startDate,
                p_end_date: endDate
            });

            if (error) throw error;

            console.log("Commissions Data:", data);
            setProfessionals(data || []);

            // Calculate totals
            const totalRev = (data || []).reduce((acc: number, curr: any) => acc + (parseFloat(curr.total_receita) || 0), 0);
            const totalCom = (data || []).reduce((acc: number, curr: any) => acc + (parseFloat(curr.total_comissao) || 0), 0);
            setStats({ totalRevenue: totalRev, totalCommission: totalCom });

        } catch (error) {
            console.error('Error loading professionals commissions:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [month, year]);

    const handleUpdateCommission = async (profId: string, percent: number) => {
        setSaving(profId);
        try {
            const { error } = await supabase
                .from('PROFISSIONAIS_CONFIG')
                .upsert({
                    profissional_id: profId,
                    comissao_percentual: percent,
                    updated_at: new Date()
                }, { onConflict: 'profissional_id' });

            if (error) throw error;

            // Reload to update calculations
            await loadData();
        } catch (error: any) {
            console.error('Error updating commission:', error);
            alert('Erro ao atualizar comissão: ' + error.message);
        } finally {
            setSaving(null);
        }
    };

    return (
        <div className="space-y-6 animate-fadeIn">
            {/* Header Controls */}
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-xl">
                        <Calendar size={18} className="text-slate-400" />
                        <select
                            value={month}
                            onChange={(e) => setMonth(parseInt(e.target.value))}
                            className="bg-transparent border-none text-sm font-bold text-slate-700 focus:outline-none"
                        >
                            {Array.from({ length: 12 }, (_, i) => (
                                <option key={i + 1} value={i + 1}>
                                    {new Date(0, i).toLocaleString('pt-BR', { month: 'long' })}
                                </option>
                            ))}
                        </select>
                        <select
                            value={year}
                            onChange={(e) => setYear(parseInt(e.target.value))}
                            className="bg-transparent border-none text-sm font-bold text-slate-700 focus:outline-none"
                        >
                            {[2024, 2025, 2026].map(y => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                        </select>
                    </div>
                    <button
                        onClick={loadData}
                        className="p-2 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-[#7B61FF] transition-colors"
                        title="Atualizar dados"
                    >
                        <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                    </button>
                </div>

                <div className="flex gap-6 text-sm">
                    <div>
                        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Faturamento Total</p>
                        <p className="text-lg font-bold text-slate-800">
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(stats.totalRevenue)}
                        </p>
                    </div>
                    <div>
                        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Comissões a Pagar</p>
                        <p className="text-lg font-bold text-[#7B61FF]">
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(stats.totalCommission)}
                        </p>
                    </div>
                </div>
            </div>

            {/* List */}
            <div className="grid grid-cols-1 gap-4">
                {professionals.map((prof) => (
                    <div key={prof.profissional_id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-all flex flex-col md:flex-row items-center gap-6 justify-between">

                        {/* Professional Info */}
                        <div className="flex items-center gap-4 min-w-[200px]">
                            <div className="w-12 h-12 bg-indigo-50 rounded-full flex items-center justify-center text-[#7B61FF] font-bold text-lg">
                                {prof.profissional_nome?.charAt(0) || <User size={20} />}
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-800">{prof.profissional_nome}</h3>
                                <p className="text-xs text-slate-400 font-medium">Fisioterapeuta</p>
                            </div>
                        </div>

                        {/* Revenue */}
                        <div className="flex flex-col items-center min-w-[150px]">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Receita Gerada</span>
                            <span className="text-xl font-bold text-slate-700">
                                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(prof.total_receita)}
                            </span>
                        </div>

                        {/* Commission Control */}
                        <div className="flex flex-col items-center gap-2">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Comissão (%)</span>
                            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 w-32 focus-within:ring-2 focus-within:ring-[#7B61FF]">
                                <input
                                    type="number"
                                    defaultValue={prof.comissao_percentual || 0}
                                    onBlur={(e) => handleUpdateCommission(prof.profissional_id, parseFloat(e.target.value))}
                                    className="bg-transparent border-none w-full text-center font-bold text-slate-800 focus:outline-none"
                                    step="0.5"
                                    min="0"
                                    max="100"
                                />
                                <Percent size={14} className="text-slate-400 ml-1" />
                            </div>
                            {saving === prof.profissional_id && <span className="text-[10px] text-indigo-500 animate-pulse">Salvando...</span>}
                        </div>

                        {/* Calculated Commission */}
                        <div className="flex flex-col items-center min-w-[150px]">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Valor a Receber</span>
                            <div className="flex items-center gap-2">
                                <span className={`text-xl font-bold ${prof.total_comissao > 0 ? 'text-emerald-500' : 'text-slate-300'}`}>
                                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(prof.total_comissao)}
                                </span>
                            </div>
                        </div>

                        {/* Actions */}
                        <div>
                            <button className="p-3 rounded-xl bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors" title="Detalhes (Em breve)">
                                <Filter size={18} />
                            </button>
                        </div>

                    </div>
                ))}

                {professionals.length === 0 && !loading && (
                    <div className="text-center py-20 text-slate-400">
                        <User size={48} className="mx-auto mb-4 opacity-20" />
                        <p>Nenhum profissional encontrado com atendimentos neste período.</p>
                    </div>
                )}
            </div>
        </div>
    );
};
