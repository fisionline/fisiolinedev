import React, { useState } from 'react';
import { X, TrendingDown } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { SuccessModal } from '../shared/SuccessModal';

interface AddExpenseModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({ isOpen, onClose, onSuccess }) => {
    const [formData, setFormData] = useState({
        descricao: '',
        valor: '',
        data: new Date().toISOString().split('T')[0],
        vencimento: new Date().toISOString().split('T')[0],
        categoria: '',
        forma_pagamento: '',
        observacoes: ''
    });
    const [saving, setSaving] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);

    if (!isOpen) return null;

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

            // Get user data for IdClinica
            const { data: userData } = await supabase.from('users').select('owner_id').eq('id', session.user.id).single();
            const idClinica = userData?.owner_id || session.user.id;

            // Use RPC to bypass schema cache issues
            const { data: insertedData, error: insertError } = await supabase
                .rpc('add_transaction', {
                    p_user_id: session.user.id,
                    p_tipo: 'despesa',
                    p_descricao: formData.descricao,
                    p_valor: parseFloat(formData.valor),
                    p_data: formData.data,
                    p_vencimento: formData.vencimento || null,
                    p_status: 'pendente',
                    p_categoria: formData.categoria || null,
                    p_centro_custo: null,
                    p_forma_pagamento: formData.forma_pagamento || null,
                    p_observacoes: formData.observacoes || null,
                    p_id_clinica: idClinica
                });

            if (insertError) {
                console.error('Supabase Insert Error:', insertError);
                throw new Error(insertError.message);
            }


            setShowSuccess(true);
            setFormData({
                descricao: '',
                valor: '',
                data: new Date().toISOString().split('T')[0],
                vencimento: new Date().toISOString().split('T')[0],
                categoria: '',
                forma_pagamento: '',
                observacoes: ''
            });
        } catch (error: any) {
            console.error('Error creating expense:', error);
            alert('Erro ao adicionar despesa: ' + (error.message || 'Erro desconhecido'));
        } finally {
            setSaving(false);
        }
    };

    const handleClose = () => {
        setShowSuccess(false);
        onSuccess();
        onClose();
    };

    return (
        <>
            <SuccessModal
                isOpen={showSuccess}
                onClose={handleClose}
                title="Despesa Adicionada!"
                message="A despesa foi registrada com sucesso no sistema."
            />

            {(isOpen && !showSuccess) && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 pointer-events-auto">
                    <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm pointer-events-auto" onClick={onClose} />

                    <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg animate-fadeIn pointer-events-auto">
                        {/* Header */}
                        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center">
                                    <TrendingDown size={20} className="text-red-600" />
                                </div>
                                <h3 className="text-xl font-bold text-gray-800">Adicionar Despesa</h3>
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
                                    placeholder="Ex: Aluguel da clínica"
                                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500"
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
                                        placeholder="0,00"
                                        className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">
                                        Data <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="date"
                                        value={formData.data}
                                        onChange={(e) => setFormData({ ...formData, data: e.target.value })}
                                        className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">
                                        Vencimento
                                    </label>
                                    <input
                                        type="date"
                                        value={formData.vencimento}
                                        onChange={(e) => setFormData({ ...formData, vencimento: e.target.value })}
                                        className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">
                                        Categoria
                                    </label>
                                    <select
                                        value={formData.categoria}
                                        onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
                                        className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                                    >
                                        <option value="">Selecione</option>
                                        <option value="Aluguel">Aluguel</option>
                                        <option value="Salários">Salários</option>
                                        <option value="Materiais">Materiais</option>
                                        <option value="Equipamentos">Equipamentos</option>
                                        <option value="Contas">Contas (Água, Luz, Internet)</option>
                                        <option value="Manutenção">Manutenção</option>
                                        <option value="Outros">Outros</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1.5">
                                    Forma de Pagamento
                                </label>
                                <select
                                    value={formData.forma_pagamento}
                                    onChange={(e) => setFormData({ ...formData, forma_pagamento: e.target.value })}
                                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                                >
                                    <option value="">Selecione</option>
                                    <option value="Dinheiro">Dinheiro</option>
                                    <option value="Cartão de Crédito">Cartão de Crédito</option>
                                    <option value="Cartão de Débito">Cartão de Débito</option>
                                    <option value="PIX">PIX</option>
                                    <option value="Transferência">Transferência</option>
                                    <option value="Boleto">Boleto</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1.5">
                                    Observações
                                </label>
                                <textarea
                                    value={formData.observacoes}
                                    onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
                                    placeholder="Informações adicionais..."
                                    rows={3}
                                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
                                />
                            </div>

                            {/* Actions */}
                            <div className="flex gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-600 font-bold rounded-xl hover:bg-gray-50 transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex-1 px-6 py-2.5 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl shadow-md transition-colors disabled:opacity-50"
                                >
                                    {saving ? 'Salvando...' : 'Adicionar Despesa'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
};
