import React, { useState, useEffect } from 'react';
import { X, Check, Search, Calendar, DollarSign, User } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface AddSubscriptionModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

interface Patient {
    IDP: string;
    Nome: string;
    CPF: string;
}

export const AddSubscriptionModal: React.FC<AddSubscriptionModalProps> = ({ isOpen, onClose, onSuccess }) => {
    // States
    const [step, setStep] = useState(1);
    const [searchTerm, setSearchTerm] = useState('');
    const [patients, setPatients] = useState<Patient[]>([]);
    const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
    const [loading, setLoading] = useState(false);

    // Form States
    const [valor, setValor] = useState('');
    const [diaVencimento, setDiaVencimento] = useState('10');
    const [dataInicio, setDataInicio] = useState(new Date().toISOString().split('T')[0]);
    const [observacoes, setObservacoes] = useState('');

    useEffect(() => {
        if (isOpen) {
            setStep(1);
            setSearchTerm('');
            setSelectedPatient(null);
            setValor('');
            setDiaVencimento('10');
            loadPatients(); // Carregar iniciais ou esperar busca
        }
    }, [isOpen]);

    const loadPatients = async (query = '') => {
        setLoading(true);
        try {
            let req = supabase
                .from('PACIENTES')
                .select('IDP, Nome, CPF')
                .limit(20);

            if (query) {
                req = req.ilike('Nome', `%${query}%`);
            }

            const { data, error } = await req;
            if (error) throw error;
            setPatients(data || []);
        } catch (error) {
            console.error('Erro ao buscar pacientes:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        const term = e.target.value;
        setSearchTerm(term);
        // Debounce simples poderia ser aplicado aqui
        if (term.length > 2) {
            loadPatients(term);
        }
    };

    const handleSelectPatient = (patient: Patient) => {
        setSelectedPatient(patient);
        setStep(2);
    };

    const handleSubmit = async () => {
        if (!selectedPatient || !valor || !diaVencimento) return;

        setLoading(true);
        try {
            const { error } = await supabase
                .from('MENSALIDADES_CONTROLE')
                .insert({
                    paciente_id: selectedPatient.IDP,
                    valor: parseFloat(valor.replace(',', '.')),
                    dia_vencimento: parseInt(diaVencimento),
                    data_inicio: dataInicio,
                    observacoes: observacoes,
                    status: 'ativo'
                });

            if (error) throw error;

            onSuccess();
            onClose();
        } catch (error: any) {
            console.error('Erro ao criar assinatura:', error);
            alert('Erro ao salvar: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-3xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">

                {/* Header */}
                <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                    <h2 className="text-lg font-bold text-slate-800">
                        {step === 1 ? 'Selecionar Paciente' : 'Configurar Assinatura'}
                    </h2>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
                    {step === 1 ? (
                        <div className="space-y-4">
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="Buscar paciente por nome..."
                                    value={searchTerm}
                                    onChange={handleSearch}
                                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#7B61FF]/20 focus:border-[#7B61FF] outline-none transition-all placeholder:text-slate-400"
                                    autoFocus
                                />
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            </div>

                            <div className="space-y-2 mt-2">
                                {loading && <p className="text-center text-slate-400 py-4">Buscando...</p>}
                                {!loading && patients.length === 0 && (
                                    <p className="text-center text-slate-400 py-8">Nenhum paciente encontrado.</p>
                                )}
                                {patients.map(patient => (
                                    <button
                                        key={patient.IDP}
                                        onClick={() => handleSelectPatient(patient)}
                                        className="w-full flex items-center justify-between p-3 hover:bg-indigo-50 rounded-xl border border-transparent hover:border-indigo-100 transition-all group text-left"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold group-hover:bg-indigo-200 transition-colors">
                                                {patient.Nome.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <p className="font-medium text-slate-700 group-hover:text-indigo-900">{patient.Nome}</p>
                                                <p className="text-xs text-slate-400">{patient.CPF || 'Sem CPF'}</p>
                                            </div>
                                        </div>
                                        <div className="opacity-0 group-hover:opacity-100 text-indigo-500">
                                            <Check size={18} />
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {/* Resumo Paciente */}
                            <div className="flex items-center gap-3 p-3 bg-indigo-50 rounded-xl border border-indigo-100 mb-4">
                                <div className="w-10 h-10 bg-indigo-200 rounded-full flex items-center justify-center text-indigo-700 font-bold">
                                    {selectedPatient?.Nome.charAt(0)}
                                </div>
                                <div className="flex-1">
                                    <p className="font-bold text-indigo-900">{selectedPatient?.Nome}</p>
                                    <p className="text-xs text-indigo-600">Paciente selecionado</p>
                                </div>
                                <button onClick={() => setStep(1)} className="text-xs font-bold text-indigo-500 hover:text-indigo-700 hover:underline">
                                    Trocar
                                </button>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Valor Mensal (R$)</label>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            value={valor}
                                            onChange={(e) => setValor(e.target.value)}
                                            placeholder="0,00"
                                            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#7B61FF]/20 focus:border-[#7B61FF] outline-none font-bold text-slate-700"
                                        />
                                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Dia Vencimento</label>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            min="1"
                                            max="31"
                                            value={diaVencimento}
                                            onChange={(e) => setDiaVencimento(e.target.value)}
                                            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#7B61FF]/20 focus:border-[#7B61FF] outline-none font-bold text-slate-700"
                                        />
                                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Data Início</label>
                                <input
                                    type="date"
                                    value={dataInicio}
                                    onChange={(e) => setDataInicio(e.target.value)}
                                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#7B61FF]/20 focus:border-[#7B61FF] outline-none text-slate-700 font-medium"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Observações (Opcional)</label>
                                <textarea
                                    value={observacoes}
                                    onChange={(e) => setObservacoes(e.target.value)}
                                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#7B61FF]/20 focus:border-[#7B61FF] outline-none text-slate-700 min-h-[80px] resize-none"
                                    placeholder="Detalhes sobre o plano..."
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
                    {step === 2 && (
                        <button
                            onClick={() => setStep(1)}
                            className="px-5 py-2.5 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition-colors"
                        >
                            Voltar
                        </button>
                    )}
                    {step === 1 ? (
                        <button
                            onClick={onClose}
                            className="px-5 py-2.5 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition-colors"
                        >
                            Cancelar
                        </button>
                    ) : (
                        <button
                            onClick={handleSubmit}
                            disabled={loading || !valor}
                            className={`px-6 py-2.5 rounded-xl font-bold text-white shadow-lg transition-all flex items-center gap-2 ${loading || !valor
                                    ? 'bg-slate-300 shadow-none cursor-not-allowed'
                                    : 'bg-[#7B61FF] hover:bg-[#6A51E0] shadow-indigo-200 hover:shadow-indigo-300 hover:-translate-y-0.5'
                                }`}
                        >
                            {loading ? 'Salvando...' : 'Confirmar Assinatura'}
                            {!loading && <Check size={18} />}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
