import React, { useState, useEffect } from 'react';
import { X, ChevronRight, FileText, Calendar, Clock, Download, BarChart2 } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface PainInventoryModalProps {
    patientId: string;
    patientName: string;
    onClose: () => void;
    color: string;
}

export const PainInventoryModal: React.FC<PainInventoryModalProps> = ({ patientId, patientName, onClose, color }) => {
    const [view, setView] = useState<'list' | 'details'>('list');
    const [evaluations, setEvaluations] = useState<any[]>([]);
    const [selectedEval, setSelectedEval] = useState<any>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (view === 'list') {
            fetchEvaluations();
        }
    }, [view]);

    const fetchEvaluations = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('InventarioDor')
                .select('id, data_avaliacao, created_at, media_dor')
                .eq('IDPACINETE', patientId)
                .order('data_avaliacao', { ascending: false });

            if (error) throw error;
            setEvaluations(data || []);
        } catch (error) {
            console.error('Error fetching assessments:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleViewDetails = async (id: string) => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('InventarioDor')
                .select('*')
                .eq('id', id)
                .single();

            if (error) throw error;
            setSelectedEval(data);
            setView('details');
        } catch (error) {
            console.error('Error fetching details:', error);
        } finally {
            setLoading(false);
        }
    };

    const renderList = () => (
        <div className="flex flex-col h-full">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center" style={{ borderTop: `4px solid ${color}` }}>
                <h3 className="font-bold text-lg text-gray-800" style={{ color: color }}>Inventário de Dor de {patientName}</h3>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                    <X size={24} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-gray-50">
                {loading ? (
                    <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div></div>
                ) : evaluations.length > 0 ? (
                    <div className="space-y-3">
                        {evaluations.map((ev) => (
                            <div
                                key={ev.id}
                                className="bg-white rounded-lg p-4 shadow-sm border border-gray-100 flex items-center justify-between hover:shadow-md transition-shadow cursor-pointer group"
                                onClick={() => handleViewDetails(ev.id)}
                            >
                                <div className="flex items-center gap-4">
                                    <div
                                        className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                                        style={{ backgroundColor: ev.media_dor <= 3 ? '#22c55e' : ev.media_dor <= 7 ? '#eab308' : '#ef4444' }}
                                    >
                                        {ev.media_dor}
                                    </div>
                                    <div>
                                        <p className="font-bold text-gray-800 flex items-center gap-2">
                                            <Calendar size={14} className="text-gray-400" />
                                            {new Date(ev.data_avaliacao || ev.created_at).toLocaleDateString()}
                                        </p>
                                        <p className="text-xs text-gray-500 flex items-center gap-1">
                                            <BarChart2 size={12} />
                                            Média de Dor
                                        </p>
                                    </div>
                                </div>
                                <ChevronRight size={20} className="text-gray-300 group-hover:text-gray-600 transition-colors" />
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-10 text-gray-400 border-2 border-dashed border-gray-200 rounded-xl">
                        <p>Nenhuma avaliação encontrada.</p>
                    </div>
                )}
            </div>
        </div>
    );

    const DetailItem = ({ label, value }: { label: string, value: string | number }) => (
        <div className="mb-3">
            <span className="text-xs text-gray-500 block uppercase tracking-wide">{label}</span>
            <span className="text-gray-800 font-medium">{value ?? '-'}</span>
        </div>
    );

    const PainBadge = ({ value }: { value: number }) => (
        <span
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-white font-bold text-sm"
            style={{ backgroundColor: value <= 3 ? '#22c55e' : value <= 7 ? '#eab308' : '#ef4444' }}
        >
            {value}
        </span>
    );

    const renderDetails = () => (
        <div className="flex flex-col h-full animate-fadeIn">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center" style={{ borderTop: `4px solid ${color}` }}>
                <div className="flex items-center gap-2">
                    <button onClick={() => setView('list')} className="text-gray-400 hover:text-gray-600 mr-2">
                        ← Voltar
                    </button>
                    <h3 className="font-bold text-lg text-gray-800" style={{ color: color }}>
                        {selectedEval ? `Avaliação - ${new Date(selectedEval.data_avaliacao).toLocaleDateString()}` : 'Detalhes'}
                    </h3>
                </div>
                <div className="flex gap-2">
                    <button className="text-sm font-medium text-gray-500 hover:text-gray-700 flex items-center gap-1 px-3 py-1 bg-gray-100 rounded-lg">
                        <Download size={16} /> PDF
                    </button>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                        <X size={24} />
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-white custom-scrollbar">
                {selectedEval && (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                            <div className="bg-gray-50 p-4 rounded-lg">
                                <h4 className="font-bold text-gray-700 mb-4 border-b pb-2">Geral</h4>
                                <DetailItem label="Dor Diferente Hoje?" value={selectedEval.dor_diferente_hoje} />
                                <div className="mt-4">
                                    <span className="text-xs text-gray-500 block uppercase tracking-wide mb-1">Áreas de Dor</span>
                                    <p className="bg-white p-3 rounded border text-gray-800 leading-relaxed text-sm">
                                        {selectedEval.areas_dor}
                                    </p>
                                </div>
                            </div>

                            <div className="bg-gray-50 p-4 rounded-lg">
                                <h4 className="font-bold text-gray-700 mb-4 border-b pb-2">Intensidade (0-10)</h4>
                                <div className="space-y-4">
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-600">Mais Fraca (24h)</span>
                                        <PainBadge value={selectedEval.dor_mais_fraca} />
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-600">Média</span>
                                        <PainBadge value={selectedEval.media_dor} />
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-600">Agora</span>
                                        <PainBadge value={selectedEval.dor_agora} />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="mb-8">
                            <h4 className="font-bold text-gray-700 mb-3 ml-1">Tratamentos</h4>
                            <div className="bg-white border rounded-lg p-4">
                                <DetailItem label="Medicações / Tratamentos" value={selectedEval.tratamentos_medicacoes} />
                                <div className="mt-4 pt-4 border-t flex items-center justify-between">
                                    <span className="text-sm font-medium text-gray-600">Alívio Percebido</span>
                                    <span className="font-bold text-lg text-purple-600">{selectedEval.melhora_tratamentos ? `${selectedEval.melhora_tratamentos}0%` : '0%'}</span>
                                </div>
                            </div>
                        </div>

                        <div>
                            <h4 className="font-bold text-gray-700 mb-4 ml-1">Interferência na Vida (0-10)</h4>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="bg-gray-50 p-3 rounded text-center">
                                    <span className="block text-xs text-gray-500 mb-2 h-8">Atividade Geral</span>
                                    <span className="font-bold text-xl">{selectedEval.interferencia_atividade_geral}</span>
                                </div>
                                <div className="bg-gray-50 p-3 rounded text-center">
                                    <span className="block text-xs text-gray-500 mb-2 h-8">Humor</span>
                                    <span className="font-bold text-xl">{selectedEval.interferencia_humor}</span>
                                </div>
                                <div className="bg-gray-50 p-3 rounded text-center">
                                    <span className="block text-xs text-gray-500 mb-2 h-8">Caminhar</span>
                                    <span className="font-bold text-xl">{selectedEval.interferencia_caminhar}</span>
                                </div>
                                <div className="bg-gray-50 p-3 rounded text-center">
                                    <span className="block text-xs text-gray-500 mb-2 h-8">Trabalho</span>
                                    <span className="font-bold text-xl">{selectedEval.interferencia_trabalho}</span>
                                </div>
                                <div className="bg-gray-50 p-3 rounded text-center">
                                    <span className="block text-xs text-gray-500 mb-2 h-8">Relacionamentos</span>
                                    <span className="font-bold text-xl">{selectedEval.interferencia_relacionamentos}</span>
                                </div>
                                <div className="bg-gray-50 p-3 rounded text-center">
                                    <span className="block text-xs text-gray-500 mb-2 h-8">Sono</span>
                                    <span className="font-bold text-xl">{selectedEval.interferencia_sono}</span>
                                </div>
                                <div className="bg-gray-50 p-3 rounded text-center">
                                    <span className="block text-xs text-gray-500 mb-2 h-8">Apreciar Vida</span>
                                    <span className="font-bold text-xl">{selectedEval.interferencia_apreciar_vida}</span>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden animate-slideUp h-[90vh] flex flex-col">
                {view === 'list' && renderList()}
                {view === 'details' && renderDetails()}
            </div>
        </div>
    );
};
