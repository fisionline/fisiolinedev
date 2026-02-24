
import React, { useState, useEffect } from 'react';
import { IndividualFinancialTab } from './IndividualFinancialTab';
import { DollarSign, TrendingUp, TrendingDown, Calendar, Plus, Check, Edit2, Download, Filter, LayoutDashboard, LayoutList } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { AddRevenueModal } from './AddRevenueModal';
import { AddExpenseModal } from './AddExpenseModal';
import { EditTransactionModal } from './EditTransactionModal';
import { FinancialCharts } from './FinancialCharts';
import { MonthlySubscriptions } from './MonthlySubscriptions';
import { PackagesFinancialTab } from './PackagesFinancialTab';
import { ProfessionalsTab } from './ProfessionalsTab';

interface Transaction {
    id: string;
    data: string;
    tipo: 'receita' | 'despesa';
    descricao: string;
    vencimento: string;
    valor: number;
    status: 'pago' | 'pendente';
    nomePaciente?: string;
    ProcemimentoNome?: string;
    originalDate?: string;
}

type FinancialTab = 'fluxo' | 'mensalidade' | 'pacotes' | 'individual' | 'profissionais' | 'comissoes';

export const Financial: React.FC = () => {
    const [activeTab, setActiveTab] = useState<FinancialTab>('fluxo');
    const [viewMode, setViewMode] = useState<'charts' | 'list'>('list');
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).toLocaleDateString('en-CA');
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).toLocaleDateString('en-CA');

    const [dateFrom, setDateFrom] = useState(firstDay);
    const [dateTo, setDateTo] = useState(lastDay);
    const [error, setError] = useState<string | null>(null);

    // Modals
    const [showRevenueModal, setShowRevenueModal] = useState(false);
    const [showExpenseModal, setShowExpenseModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);

    // Financial Summary
    const [faturamentoPrevisto, setFaturamentoPrevisto] = useState(0);
    const [receita, setReceita] = useState(0);
    const [despesas, setDespesas] = useState(0);
    const [comissao, setComissao] = useState(0);
    const [saldoPeriodo, setSaldoPeriodo] = useState(0);

    useEffect(() => {
        loadTransactions();
    }, [dateFrom, dateTo]);

    const loadTransactions = async () => {
        setLoading(true);
        setError(null);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                console.error('No session found');
                setLoading(false);
                return;
            }

            // Use RPC to bypass schema cache issues for reading
            const { data, error } = await supabase
                .rpc('get_transactions', {
                    p_user_id: session.user.id,
                    p_start_date: dateFrom,
                    p_end_date: dateTo
                });

            if (error) throw error;

            if (data) {
                const formattedTransactions = data.map((t: any) => ({
                    id: t.id,
                    data: new Date(t.data).toLocaleDateString('pt-BR'),
                    originalDate: t.data,
                    tipo: t.tipo,
                    descricao: t.descricao,
                    vencimento: t.vencimento ? new Date(t.vencimento).toLocaleDateString('pt-BR') : new Date(t.data).toLocaleDateString('pt-BR'),
                    valor: parseFloat(t.valor),
                    status: t.status,
                    categoria: t.categoria,
                    forma_pagamento: t.forma_pagamento,
                    observacoes: t.observacoes
                }));
                setTransactions(formattedTransactions);
                calculateSummary(data);
            } else {
                setTransactions([]);
                calculateSummary([]);
            }
        } catch (error: any) {
            console.error('Error loading transactions:', error);
            setError(error.message || 'Erro ao carregar transações');
            setTransactions([]);
        } finally {
            setLoading(false);
        }
    };

    const calculateSummary = (data: any[]) => {
        const receitas = data.filter(t => t.tipo === 'receita');
        const despesasData = data.filter(t => t.tipo === 'despesa');

        const totalReceitas = receitas.reduce((sum, t) => sum + parseFloat(t.valor), 0);
        const receitasPagas = receitas.filter(t => t.status === 'pago').reduce((sum, t) => sum + parseFloat(t.valor), 0);
        const totalDespesas = despesasData.filter(t => t.status === 'pago').reduce((sum, t) => sum + parseFloat(t.valor), 0);

        setFaturamentoPrevisto(totalReceitas);
        setReceita(receitasPagas);
        setDespesas(totalDespesas);
        setComissao(0);
        setSaldoPeriodo(receitasPagas - totalDespesas);
    };

    const handleAddReceita = () => setShowRevenueModal(true);
    const handleAddDespesa = () => setShowExpenseModal(true);

    const handleEditTransaction = (id: string) => {
        const transaction = transactions.find(t => t.id === id);
        if (transaction) {
            setSelectedTransaction(transaction);
            setShowEditModal(true);
        }
    };

    const handleToggleStatus = async (id: string) => {
        try {
            const transaction = transactions.find(t => t.id === id);
            if (!transaction) return;

            const newStatus = transaction.status === 'pago' ? 'pendente' : 'pago';

            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            const { error } = await supabase
                .rpc('update_transaction', {
                    p_id: transaction.id,
                    p_user_id: session.user.id,
                    p_descricao: transaction.descricao,
                    p_valor: transaction.valor,
                    p_data: transaction.data.split('/').reverse().join('-'),
                    p_status: newStatus
                });

            if (error) throw error;

            loadTransactions();
        } catch (error) {
            console.error('Error toggling status:', error);
            alert('Erro ao atualizar status');
        }
    };

    const handleExport = () => {
        console.log('Export transactions');
    };

    const handleModalSuccess = () => {
        loadTransactions();
    };

    return (
        <div className="flex flex-col h-full animate-fadeIn">
            {/* Modals */}
            <AddRevenueModal
                isOpen={showRevenueModal}
                onClose={() => setShowRevenueModal(false)}
                onSuccess={handleModalSuccess}
            />
            <AddExpenseModal
                isOpen={showExpenseModal}
                onClose={() => setShowExpenseModal(false)}
                onSuccess={handleModalSuccess}
            />
            <EditTransactionModal
                isOpen={showEditModal}
                onClose={() => {
                    setShowEditModal(false);
                    setSelectedTransaction(null);
                }}
                onSuccess={handleModalSuccess}
                transaction={selectedTransaction}
            />

            {/* Tabs Navigation */}
            <div className="flex items-center gap-6 mb-8 border-b border-slate-200 overflow-x-auto no-scrollbar">
                {['fluxo', 'mensalidade', 'pacotes', 'individual', 'profissionais', 'comissoes'].map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab as FinancialTab)}
                        className={`pb-3 px-1 font-medium text-sm transition-all whitespace-nowrap border-b-2 ${activeTab === tab
                            ? 'border-[#7B61FF] text-[#7B61FF]'
                            : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                            }`}
                    >
                        {tab === 'fluxo' ? 'Fluxo de caixa' :
                            tab === 'mensalidade' ? 'Financeiro mensalidade' :
                                tab === 'pacotes' ? 'Financeiro Pacotes' :
                                    tab === 'individual' ? 'Financeiro Individual' :
                                        tab === 'profissionais' ? 'Profissionais' : 'Comissões'}
                    </button>
                ))}
            </div>

            {/* Content */}
            {activeTab === 'fluxo' && (
                <div className="space-y-6">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold text-slate-900">Fluxo de caixa</h2>
                        <div className="flex gap-3">
                            {/* View Toggle */}
                            <div className="flex bg-slate-100 p-1 rounded-lg mr-2">
                                <button
                                    onClick={() => setViewMode('charts')}
                                    className={`p-2 rounded-md transition-all ${viewMode === 'charts' ? 'bg-white shadow text-[#7B61FF]' : 'text-slate-400 hover:text-slate-600'}`}
                                    title="Visualizar Gráficos"
                                >
                                    <LayoutDashboard size={20} />
                                </button>
                                <button
                                    onClick={() => setViewMode('list')}
                                    className={`p-2 rounded-md transition-all ${viewMode === 'list' ? 'bg-white shadow text-[#7B61FF]' : 'text-slate-400 hover:text-slate-600'}`}
                                    title="Visualizar Lista"
                                >
                                    <LayoutList size={20} />
                                </button>
                            </div>

                            <button onClick={handleAddReceita} className="flex items-center gap-2 px-5 py-2.5 bg-emerald-500 text-white rounded-lg font-bold text-sm hover:bg-emerald-600 transition-all shadow-sm">
                                <Plus size={16} />RECEITA
                            </button>
                            <button onClick={handleAddDespesa} className="flex items-center gap-2 px-5 py-2.5 bg-red-500 text-white rounded-lg font-bold text-sm hover:bg-red-600 transition-all shadow-sm">
                                <Plus size={16} />DESPESA
                            </button>
                        </div>
                    </div>

                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                        {[
                            { label: 'Faturamento previsto', value: faturamentoPrevisto, color: 'text-slate-900' },
                            { label: 'Receita', value: receita, color: 'text-blue-600' },
                            { label: 'Despesas', value: despesas, color: 'text-red-600' },
                            { label: 'Comissão', value: comissao, color: 'text-slate-900' },
                            { label: 'Saldo do período', value: saldoPeriodo, color: 'text-emerald-600' },
                        ].map((card, idx) => (
                            <div key={idx} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">{card.label}</p>
                                <p className={`text-2xl font-bold ${card.color}`}>R$ {card.value.toFixed(2).replace('.', ',')}</p>
                            </div>
                        ))}
                    </div>

                    {viewMode === 'charts' ? (
                        <FinancialCharts transactions={transactions} />
                    ) : (
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fadeIn">
                            {/* Transactions Table Header */}
                            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
                                <h3 className="text-lg font-bold text-slate-900">Movimentação Financeira</h3>
                                <div className="flex items-center gap-4">
                                    <div className="flex items-center gap-2 text-sm text-slate-600">
                                        <span className="font-semibold">De</span>
                                        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-100 outline-none" />
                                        <span className="font-semibold">Até</span>
                                        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-100 outline-none" />
                                    </div>
                                    <button onClick={handleExport} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg" title="Exportar">
                                        <Download size={20} />
                                    </button>
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-slate-50 border-b border-slate-200">
                                        <tr>
                                            {['Status', 'Data', 'Tipo', 'Descrição', 'Vencimento', 'Valor', 'Ações'].map((h, i) => (
                                                <th key={i} className={`px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider ${h === 'Valor' ? 'text-right' : h === 'Ações' ? 'text-center' : 'text-left'}`}>
                                                    {h.toUpperCase()}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-slate-100">
                                        {loading ? (
                                            <tr>
                                                <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                                                    <div className="flex flex-col items-center gap-3">
                                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                                                        <p>Carregando movimentações...</p>
                                                    </div>
                                                </td>
                                            </tr>
                                        ) : error ? (
                                            <tr>
                                                <td colSpan={7} className="px-6 py-12 text-center text-red-500 bg-red-50/50">
                                                    <div className="flex flex-col items-center gap-2">
                                                        <p className="font-bold">Erro ao carregar dados</p>
                                                        <p className="text-sm text-red-400">{error}</p>
                                                        <button onClick={loadTransactions} className="mt-2 px-4 py-2 bg-white border border-red-200 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors">
                                                            Tentar novamente
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ) : transactions.length === 0 ? (
                                            <tr>
                                                <td colSpan={7} className="px-6 py-16 text-center text-slate-400">
                                                    <div className="flex flex-col items-center gap-3">
                                                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-2">
                                                            <DollarSign size={24} className="text-slate-300" />
                                                        </div>
                                                        <p className="text-lg font-medium text-slate-600">Nenhuma movimentação encontrada</p>
                                                        <p className="text-sm max-w-md mx-auto">
                                                            Não há registros para o período selecionado. Tente mudar as datas ou adicione uma nova receita/despesa.
                                                        </p>
                                                    </div>
                                                </td>
                                            </tr>
                                        ) : (
                                            transactions.map((transaction) => (
                                                <tr key={transaction.id} className="hover:bg-slate-50 transition-colors">
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-2">
                                                            <div className={`w-2 h-2 rounded-full ${transaction.status === 'pago' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                                                            <span className={`text-xs font-medium rounded-full px-2 py-0.5 ${transaction.status === 'pago' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                                                                }`}>
                                                                {transaction.status === 'pago' ? 'PAGO' : 'PENDENTE'}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 text-sm text-slate-600 font-medium">{transaction.data}</td>
                                                    <td className="px-6 py-4 text-sm text-slate-600 font-medium capitalize">{transaction.tipo}</td>
                                                    <td className="px-6 py-4 text-sm text-slate-900 font-medium uppercase">{transaction.descricao}</td>
                                                    <td className="px-6 py-4 text-sm text-slate-600 font-medium">{transaction.vencimento}</td>
                                                    <td className="px-6 py-4 text-sm text-right font-bold text-teal-600">
                                                        R$ {transaction.valor.toFixed(2).replace('.', ',')}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center justify-center gap-2">
                                                            <button onClick={() => handleToggleStatus(transaction.id)} className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg" title={transaction.status === 'pago' ? 'Marcar como pendente' : 'Marcar como pago'}>
                                                                <Check size={18} />
                                                            </button>
                                                            <button onClick={() => handleEditTransaction(transaction.id)} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg" title="Editar">
                                                                <Edit2 size={18} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'individual' && <IndividualFinancialTab />}
            {activeTab === 'mensalidade' && <MonthlySubscriptions />}
            {activeTab === 'pacotes' && <PackagesFinancialTab />}
            {activeTab === 'profissionais' && <ProfessionalsTab />}

            {activeTab !== 'fluxo' && activeTab !== 'mensalidade' && activeTab !== 'pacotes' && activeTab !== 'profissionais' && activeTab !== 'individual' && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center">
                    <h3 className="text-2xl font-bold text-slate-800 mb-4">
                        Comissões
                    </h3>
                    <p className="text-slate-600">Este módulo está em desenvolvimento.</p>
                </div>
            )}
        </div>
    );
};
