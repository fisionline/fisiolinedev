import React, { useState, useEffect } from 'react';
import { X, Edit2, Trash2 } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { SuccessModal } from '../shared/SuccessModal';

interface EditTransactionModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    transaction: {
        id: string;
        tipo: 'receita' | 'despesa';
        descricao: string;
        valor: number;
        data: string;
        vencimento: string;
        status: 'pago' | 'pendente';
        categoria?: string;
        centro_custo?: string;
        forma_pagamento?: string;
        observacoes?: string;
    } | null;
}

export const EditTransactionModal: React.FC<EditTransactionModalProps> = ({ isOpen, onClose, onSuccess, transaction }) => {
    const [formData, setFormData] = useState({
        descricao: '',
        valor: '',
        data: '',
        vencimento: '',
        status: 'pendente' as 'pago' | 'pendente',
        categoria: '',
        centro_custo: '',
        forma_pagamento: '',
        observacoes: ''
    });
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');

    useEffect(() => {
        if (transaction) {
            // Convert date format from DD/MM/YYYY to YYYY-MM-DD
            const parseDate = (dateStr: string) => {
                if (dateStr.includes('/')) {
                    const [day, month, year] = dateStr.split('/');
                    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
                }
                return dateStr;
            };

            setFormData({
                descricao: transaction.descricao || '',
                valor: transaction.valor.toString(),
                data: parseDate(transaction.data),
                vencimento: parseDate(transaction.vencimento),
                status: transaction.status,
                categoria: transaction.categoria || '',
                centro_custo: transaction.centro_custo || '',
                forma_pagamento: transaction.forma_pagamento || '',
                observacoes: transaction.observacoes || ''
            });
        }
    }, [transaction]);

    if (!isOpen || !transaction) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.descricao || !formData.valor || !formData.data) {
            alert('Por favor, preencha todos os campos obrigatórios.');
            return;
        }

        setSaving(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) throw new Error('Não autenticado');

            // Use RPC to bypass schema cache issues
            const { error } = await supabase
                .rpc('update_transaction', {
                    p_id: transaction.id,
                    p_user_id: session.user.id,
                    p_descricao: formData.descricao,
                    p_valor: parseFloat(formData.valor),
                    p_data: formData.data,
                    p_vencimento: formData.vencimento || null,
                    p_status: formData.status,
                    p_categoria: formData.categoria || null,
                    p_centro_custo: formData.centro_custo || null,
                    p_forma_pagamento: formData.forma_pagamento || null,
                    p_observacoes: formData.observacoes || null
                });


            if (error) throw error;

            setSuccessMessage('Transação atualizada com sucesso!');
            setShowSuccess(true);
        } catch (error: any) {
            console.error('Error updating transaction:', error);
            alert('Erro ao atualizar transação: ' + (error.message || 'Erro desconhecido'));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!confirm('Tem certeza que deseja excluir esta transação?')) return;

        setDeleting(true);
        try {
            const { error: deleteError } = await supabase
                .from('FINANCEIRO')
                .delete()
                .eq('id', transaction.id);

            if (deleteError) throw deleteError;

            setSuccessMessage('Transação excluída com sucesso!');
            setShowSuccess(true);
        } catch (error: any) {
            console.error('Error deleting transaction:', error);
            alert('Erro ao excluir transação: ' + (error.message || 'Erro desconhecido'));
        } finally {
            setDeleting(false);
        }
    };

    const handleClose = () => {
        setShowSuccess(false);
        onSuccess();
        onClose();
    };

    const isRevenue = transaction.tipo === 'receita';

    if (showSuccess) {
        return (
            <SuccessModal
                isOpen={showSuccess}
                onClose={handleClose}
                title="Sucesso!"
                message={successMessage}
            />
        );
    }

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 pointer-events-auto">
            <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm pointer-events-auto" onClick={onClose} />

            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg animate-fadeIn pointer-events-auto">
                {/* Header */}
                <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl ${isRevenue ? 'bg-emerald-100' : 'bg-red-100'} flex items-center justify-center`}>
                            <Edit2 size={20} className={isRevenue ? 'text-emerald-600' : 'text-red-600'} />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800">
                            Editar {isRevenue ? 'Receita' : 'Despesa'}
                        </h3>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5">
                            Descrição <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={formData.descricao}
                            onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                            className={`w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 ${isRevenue ? 'focus:ring-emerald-500' : 'focus:ring-red-500'}`}
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1.5">
                                Valor (R$) <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={formData.valor}
                                onChange={(e) => setFormData({ ...formData, valor: e.target.value })}
                                className={`w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 ${isRevenue ? 'focus:ring-emerald-500' : 'focus:ring-red-500'}`}
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1.5">
                                Status
                            </label>
                            <select
                                value={formData.status}
                                onChange={(e) => setFormData({ ...formData, status: e.target.value as 'pago' | 'pendente' })}
                                className={`w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 ${isRevenue ? 'focus:ring-emerald-500' : 'focus:ring-red-500'}`}
                            >
                                <option value="pendente">Pendente</option>
                                <option value="pago">Pago</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1.5">
                                Data <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="date"
                                value={formData.data}
                                onChange={(e) => setFormData({ ...formData, data: e.target.value })}
                                className={`w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 ${isRevenue ? 'focus:ring-emerald-500' : 'focus:ring-red-500'}`}
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1.5">
                                Vencimento
                            </label>
                            <input
                                type="date"
                                value={formData.vencimento}
                                onChange={(e) => setFormData({ ...formData, vencimento: e.target.value })}
                                className={`w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 ${isRevenue ? 'focus:ring-emerald-500' : 'focus:ring-red-500'}`}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1.5">
                                Categoria
                            </label>
                            <input
                                type="text"
                                value={formData.categoria}
                                onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
                                className={`w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 ${isRevenue ? 'focus:ring-emerald-500' : 'focus:ring-red-500'}`}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1.5">
                                Forma de Pagamento
                            </label>
                            <input
                                type="text"
                                value={formData.forma_pagamento}
                                onChange={(e) => setFormData({ ...formData, forma_pagamento: e.target.value })}
                                className={`w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 ${isRevenue ? 'focus:ring-emerald-500' : 'focus:ring-red-500'}`}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5">
                            Observações
                        </label>
                        <textarea
                            value={formData.observacoes}
                            onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
                            rows={3}
                            className={`w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 ${isRevenue ? 'focus:ring-emerald-500' : 'focus:ring-red-500'} resize-none`}
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={handleDelete}
                            disabled={deleting || saving}
                            className="px-4 py-2.5 border border-red-200 text-red-600 font-bold rounded-xl hover:bg-red-50 transition-colors disabled:opacity-50 flex items-center gap-2"
                        >
                            <Trash2 size={16} />
                            {deleting ? 'Excluindo...' : 'Excluir'}
                        </button>
                        <div className="flex-1" />
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2.5 border border-gray-200 text-gray-600 font-bold rounded-xl hover:bg-gray-50 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={saving || deleting}
                            className={`px-6 py-2.5 ${isRevenue ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-red-500 hover:bg-red-600'} text-white font-bold rounded-xl shadow-md transition-colors disabled:opacity-50`}
                        >
                            {saving ? 'Salvando...' : 'Salvar'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
