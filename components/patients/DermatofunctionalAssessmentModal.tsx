import React, { useState, useEffect } from 'react';
import { X, ChevronRight, Calendar, Download, CheckCircle2, XCircle } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface DermatofunctionalAssessmentModalProps {
    patientId: string;
    patientName: string;
    onClose: () => void;
    color: string;
}

export const DermatofunctionalAssessmentModal: React.FC<DermatofunctionalAssessmentModalProps> = ({ patientId, patientName, onClose, color }) => {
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
                .from('FichaDermatofuncional')
                .select('id, data_avaliacao, created_at')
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
                .from('FichaDermatofuncional')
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
                <h3 className="font-bold text-lg text-gray-800" style={{ color: color }}>Ficha Avaliação Dermatofuncional - {patientName}</h3>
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
                                    <div className="w-12 h-12 rounded-full bg-pink-100 flex items-center justify-center text-pink-600 font-serif font-bold">
                                        DF
                                    </div>
                                    <div>
                                        <p className="font-bold text-gray-800 flex items-center gap-2">
                                            <Calendar size={14} className="text-gray-400" />
                                            {new Date(ev.data_avaliacao || ev.created_at).toLocaleDateString()}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            Avaliação Dermatofuncional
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

    const DetailItem = ({ label, value, subValue }: { label: string, value: any, subValue?: any }) => {
        if (value === null || value === undefined) return null;

        // Handle Boolean
        if (typeof value === 'boolean') {
            return (
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 break-inside-avoid">
                    <h4 className="text-sm font-semibold text-gray-700 mb-1">{label}</h4>
                    <div className="flex items-center gap-2">
                        {value ? (
                            <span className="flex items-center gap-1 text-green-600 bg-green-50 px-2 py-0.5 rounded text-xs font-medium border border-green-100">
                                <CheckCircle2 size={12} /> Sim
                            </span>
                        ) : (
                            <span className="flex items-center gap-1 text-gray-500 bg-gray-100 px-2 py-0.5 rounded text-xs font-medium border border-gray-200">
                                <XCircle size={12} /> Não
                            </span>
                        )}
                        {value && subValue && (
                            <span className="text-sm text-gray-800 border-l border-gray-300 pl-2 ml-1">{subValue}</span>
                        )}
                    </div>
                </div>
            );
        }

        // Handle Text
        return (
            <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 break-inside-avoid">
                <h4 className="text-sm font-semibold text-gray-700 mb-1">{label}</h4>
                <div className="text-sm text-gray-800">
                    {value}
                    {subValue && <span className="block mt-1 text-gray-600 text-xs italic">Obs: {subValue}</span>}
                </div>
            </div>
        );
    };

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
                    <div className="max-w-4xl mx-auto space-y-6">
                        <div className="flex justify-center mb-6">
                            <span className="bg-gray-100 text-gray-600 px-4 py-1 rounded-full text-sm font-medium">
                                Data da Avaliação: {new Date(selectedEval.data_avaliacao).toLocaleDateString()}
                            </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <DetailItem label="1. Tratamento médico" value={selectedEval.tratamento_medico} subValue={selectedEval.qual_tratamento_medico} />
                            <DetailItem label="2. Antecedentes oncológicos" value={selectedEval.antecedentes_oncologicos} subValue={selectedEval.qual_antecedentes_oncologicos} />
                            <DetailItem label="3. Histórico familiar" value={selectedEval.historico_familiar} subValue={selectedEval.qual_historico_familiar} />
                            <DetailItem label="4. Medicamentos contínuos" value={selectedEval.medicamentos_continuos} subValue={selectedEval.qual_medicamentos_continuos} />
                            <DetailItem label="5. Alergias" value={selectedEval.alergias} subValue={selectedEval.qual_alergias} />
                            <DetailItem label="6. Método contraceptivo" value={selectedEval.metodo_contraceptivo} subValue={selectedEval.qual_metodo_contraceptivo} />
                            <DetailItem label="7. Menstruação" value={selectedEval.menstruacao} />
                            <DetailItem label="8. Fumante" value={selectedEval.fumante} subValue={selectedEval.cigarros_por_dia ? `${selectedEval.cigarros_por_dia} cigarros/dia` : null} />
                            <DetailItem label="9. Intestino" value={selectedEval.funcionamento_intestino} subValue={selectedEval.obs_intestino} />
                            <DetailItem label="10. Sono" value={selectedEval.qualidade_sono} />
                            <DetailItem label="11. Ingestão de água" value={selectedEval.ingestao_agua} subValue={selectedEval.litros_dia ? `${selectedEval.litros_dia} litros/dia` : null} />
                            <DetailItem label="12. Dieta/Restrição" value={selectedEval.dieta_restricao} subValue={selectedEval.qual_tratamento_12} />
                            <DetailItem label="13. Tratamentos estéticos" value={selectedEval.tratamentos_esteticos} subValue={selectedEval.qual_tratamento_13} />
                            <DetailItem label="14. Produtos de uso no rosto" value={selectedEval.produtos_uso_rosto} />
                            {(selectedEval.produtos_uso_trabalho) && <DetailItem label="Produtos uso trabalho" value={selectedEval.produtos_uso_trabalho} />}
                            <DetailItem label="15. Cirurgia" value={selectedEval.cirurgia} subValue={selectedEval.qual_tratamento_15} />
                            <DetailItem label="16. Comorbidades" value={selectedEval.comorbidades} subValue={selectedEval.qual_tratamento_16} />
                            <DetailItem label="17. Prótese" value={selectedEval.protese} subValue={selectedEval.qual_tratamento_17} />
                            <DetailItem label="18. Varizes" value={selectedEval.varizes} subValue={selectedEval.qual_tratamento_18} />
                            <DetailItem label="19. Gestante" value={selectedEval.gestante} subValue={selectedEval.qual_tratamento_19} />
                            <DetailItem label="20. Atividade física" value={selectedEval.atividade_fisica} subValue={selectedEval.qual_tratamento_20} />
                            <DetailItem label="21. Bebida alcoólica" value={selectedEval.bebida_alcoolica} subValue={selectedEval.frequencia_alcool} />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl overflow-hidden animate-slideUp h-[90vh] flex flex-col">
                {view === 'list' && renderList()}
                {view === 'details' && renderDetails()}
            </div>
        </div>
    );
};
