import React, { useState, useEffect } from 'react';
import { X, ChevronRight, FileText, Calendar, Clock, Download, TrendingUp } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface BergScaleModalProps {
    patientId: string;
    patientName: string;
    onClose: () => void;
    color: string;
}

export const BergScaleModal: React.FC<BergScaleModalProps> = ({ patientId, patientName, onClose, color }) => {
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
                .from('EscalaBerg')
                .select('id, data_avaliacao, created_at, score_total')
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
                .from('EscalaBerg')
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

    const getInterpretation = (score: number) => {
        if (score <= 20) return { text: 'Prejuízo do equilíbrio', color: 'text-red-600', bg: 'bg-red-50' };
        if (score <= 40) return { text: 'Equilíbrio aceitável', color: 'text-yellow-600', bg: 'bg-yellow-50' };
        return { text: 'Bom equilíbrio', color: 'text-green-600', bg: 'bg-green-50' };
    };

    const renderList = () => (
        <div className="flex flex-col h-full">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center" style={{ borderTop: `4px solid ${color}` }}>
                <h3 className="font-bold text-lg text-gray-800" style={{ color: color }}>Escala de Berg - {patientName}</h3>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                    <X size={24} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-gray-50">
                {loading ? (
                    <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div></div>
                ) : evaluations.length > 0 ? (
                    <div className="space-y-3">
                        {evaluations.map((ev) => {
                            const interpretation = getInterpretation(ev.score_total);
                            return (
                                <div
                                    key={ev.id}
                                    className="bg-white rounded-lg p-4 shadow-sm border border-gray-100 flex items-center justify-between hover:shadow-md transition-shadow cursor-pointer group"
                                    onClick={() => handleViewDetails(ev.id)}
                                >
                                    <div className="flex items-center gap-4">
                                        <div
                                            className={`w-12 h-12 rounded-full flex flex-col items-center justify-center font-bold text-sm ${interpretation.bg} ${interpretation.color}`}
                                        >
                                            <span className="text-lg leading-none">{ev.score_total}</span>
                                            <span className="text-[10px] opacity-75">/56</span>
                                        </div>
                                        <div>
                                            <p className="font-bold text-gray-800 flex items-center gap-2">
                                                <Calendar size={14} className="text-gray-400" />
                                                {new Date(ev.data_avaliacao || ev.created_at).toLocaleDateString()}
                                            </p>
                                            <p className={`text-xs font-semibold ${interpretation.color}`}>
                                                {interpretation.text}
                                            </p>
                                        </div>
                                    </div>
                                    <ChevronRight size={20} className="text-gray-300 group-hover:text-gray-600 transition-colors" />
                                </div>
                            )
                        })}
                    </div>
                ) : (
                    <div className="text-center py-10 text-gray-400 border-2 border-dashed border-gray-200 rounded-xl">
                        <p>Nenhuma avaliação encontrada.</p>
                    </div>
                )}
            </div>
        </div>
    );

    const DetailItem = ({ label, value }: { label: string, value: number }) => (
        <div className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0">
            <span className="text-sm text-gray-600">{label}</span>
            <span className="font-bold text-gray-900 bg-gray-100 px-2 py-1 rounded text-sm">{value}</span>
        </div>
    );

    const renderDetails = () => (
        <div className="flex flex-col h-full animate-fadeIn">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center" style={{ borderTop: `4px solid ${color}` }}>
                <div className="flex items-center gap-2">
                    <button onClick={() => setView('list')} className="text-gray-400 hover:text-gray-600 mr-2">
                        ← Voltar
                    </button>
                    <h3 className="font-bold text-lg text-gray-800" style={{ color: color }}>
                        {selectedEval ? `Berg - ${new Date(selectedEval.data_avaliacao).toLocaleDateString()}` : 'Detalhes'}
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
                        <div className={`p-4 rounded-lg mb-6 flex justify-between items-center ${getInterpretation(selectedEval.score_total).bg}`}>
                            <div>
                                <p className="text-sm text-gray-600 uppercase tracking-wide">Score Total</p>
                                <p className={`text-2xl font-bold ${getInterpretation(selectedEval.score_total).color}`}>
                                    {selectedEval.score_total} / 56
                                </p>
                            </div>
                            <div className="text-right">
                                <p className={`font-bold text-lg ${getInterpretation(selectedEval.score_total).color}`}>
                                    {getInterpretation(selectedEval.score_total).text}
                                </p>
                            </div>
                        </div>

                        <div className="bg-white rounded-lg border border-gray-100 p-4 shadow-sm">
                            <h4 className="font-bold text-gray-700 mb-4 border-b pb-2">Detalhamento dos Itens (0-4)</h4>

                            <DetailItem label="1. Sentado para pé" value={selectedEval.sentado_para_pe} />
                            <DetailItem label="2. Pé sem apoio" value={selectedEval.pe_sem_apoio} />
                            <DetailItem label="3. Sentado sem apoio" value={selectedEval.sentado_sem_apoio} />
                            <DetailItem label="4. Pé para sentado" value={selectedEval.pe_para_sentado} />
                            <DetailItem label="5. Transferências" value={selectedEval.transferencias} />
                            <DetailItem label="6. Pé olhos fechados" value={selectedEval.pe_olhos_fechados} />
                            <DetailItem label="7. Pé pés juntos" value={selectedEval.pe_pes_juntos} />
                            <DetailItem label="8. Alcance anterior" value={selectedEval.alcance_anterior} />
                            <DetailItem label="9. Pegar objeto" value={selectedEval.pegar_objeto} />
                            <DetailItem label="10. Virar e olhar trás" value={selectedEval.virar_olhar_tras} />
                            <DetailItem label="11. Girar 360" value={selectedEval.girar_360} />
                            <DetailItem label="12. Pés alternados" value={selectedEval.pes_alternados_degrau} />
                            <DetailItem label="13. Pé à frente" value={selectedEval.pe_um_pe_frente} />
                            <DetailItem label="14. Pé uma perna" value={selectedEval.pe_uma_perna} />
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
