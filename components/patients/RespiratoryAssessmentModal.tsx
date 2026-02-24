import React, { useState, useEffect } from 'react';
import { X, ChevronRight, FileText, Calendar, Clock, Download } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface RespiratoryAssessmentModalProps {
    patientId: string;
    patientName: string;
    onClose: () => void;
    color: string;
}

export const RespiratoryAssessmentModal: React.FC<RespiratoryAssessmentModalProps> = ({ patientId, patientName, onClose, color }) => {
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
                .from('AvaliacaoRespiratoria')
                .select('id, data_avaliacao, created_at')
                .eq('IDPACINETE', patientId)
                .order('data_avaliacao', { ascending: false });

            if (error) throw error;
            setEvaluations(data || []);
        } catch (error) {
            console.error('Error fetching respiratory assessments:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleViewDetails = async (id: string) => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('AvaliacaoRespiratoria')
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
                <h3 className="font-bold text-lg text-gray-800" style={{ color: color }}>Avaliação Respiratória de {patientName}</h3>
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
                                    <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-500">
                                        <FileText size={20} />
                                    </div>
                                    <div>
                                        <p className="font-bold text-gray-800 flex items-center gap-2">
                                            <Calendar size={14} className="text-gray-400" />
                                            {new Date(ev.data_avaliacao || ev.created_at).toLocaleDateString()}
                                        </p>
                                        <p className="text-xs text-gray-500 flex items-center gap-1">
                                            <Clock size={12} />
                                            {new Date(ev.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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

    const DetailItem = ({ label, value }: { label: string, value: any }) => (
        <div className="mb-2">
            <span className="text-sm font-semibold text-gray-600 block">{label}</span>
            <span className="text-gray-800">{value || '-'}</span>
        </div>
    );

    const DetailSection = ({ title, children }: { title: string, children: React.ReactNode }) => (
        <div className="mb-6 border-b pb-4 last:border-b-0">
            <h4 className="font-bold text-gray-800 mb-3 bg-gray-50 p-2 rounded">{title}</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {children}
            </div>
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
                        {selectedEval ? `Respiratória - ${new Date(selectedEval.data_avaliacao).toLocaleDateString()}` : 'Detalhes'}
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
                        <DetailSection title="Exame Físico">
                            <DetailItem label="Tipo de Tórax" value={selectedEval.tipo_torax} />
                            <DetailItem label="Padrão Respiratório" value={selectedEval.padrao_respiratorio} />
                            <DetailItem label="Ritmo Respiratório" value={selectedEval.ritmo_respiratorio} />
                            <DetailItem label="Expansibilidade" value={selectedEval.expansibilidade} />
                            <div className="col-span-2"><DetailItem label="Cirtometria" value={selectedEval.cirtometria_expansibilidade} /></div>
                            <div className="col-span-2"><DetailItem label="Tosse" value={selectedEval.tosse} /></div>
                            <DetailItem label="Expectoração Qtd" value={selectedEval.expectoracao_quantidade} />
                            <DetailItem label="Expectoração Visc" value={selectedEval.expectoracao_viscosidade} />
                            <DetailItem label="Expectoração Aspecto" value={selectedEval.expectoracao_aspecto} />
                            <div className="col-span-2"><DetailItem label="Ausculta" value={selectedEval.ausculta_pulmonar} /></div>
                        </DetailSection>

                        <DetailSection title="Testes Específicos">
                            <DetailItem label="Idade" value={selectedEval.idade} />
                            <DetailItem label="Sexo" value={selectedEval.sexo} />
                            <DetailItem label="Peso" value={selectedEval.peso + ' kg'} />
                            <DetailItem label="Altura" value={selectedEval.altura + ' cm'} />
                            <DetailItem label="Pimáx" value={selectedEval.pimax} />
                            <DetailItem label="Pemáx" value={selectedEval.pemax} />
                            <DetailItem label="Resistência Musc." value={selectedEval.resistencia_musc_tempo} />
                            <DetailItem label="Força Predita 1RM" value={selectedEval.aval_1rm_forca_predita} />
                            <div className="col-span-2"><DetailItem label="Endurance" value={selectedEval.endurance_muscular} /></div>
                        </DetailSection>

                        <DetailSection title="Pós-Covid-19">
                            <DetailItem label="Grau Atual" value={selectedEval.pos_covid_grau_atual} />
                            <DetailItem label="Grau Anterior" value={selectedEval.pos_covid_grau_anterior} />
                        </DetailSection>

                        <DetailSection title="PFSDQ & Dispneia">
                            <DetailItem label="Falta de Ar?" value={selectedEval.pfsdq_falta_ar} />
                            <DetailItem label="Vezes/Mês Grave" value={selectedEval.pfsdq_vezes_mes_grave} />
                            <DetailItem label="Sentiu Maioria Dias (0-10)" value={selectedEval.pfsdq_maioria_dias_ano} />
                            <DetailItem label="Sentiu Hoje (0-10)" value={selectedEval.pfsdq_hoje} />
                            <DetailItem label="Escovar Cabelos (Disp)" value={selectedEval.dispneia_escovar_cabelos} />
                            <DetailItem label="Subir Degraus (Disp)" value={selectedEval.dispneia_subir_degraus} />
                        </DetailSection>

                        <DetailSection title="Fadiga (Piper & Geral)">
                            <DetailItem label="Sentiu Cansado?" value={selectedEval.fadiga_sentiu_cansado} />
                            <DetailItem label="Piper: Estresse" value={selectedEval.piper_estresse_causa} />
                            <DetailItem label="Piper: Intensidade" value={selectedEval.piper_intensidade} />
                            <div className="col-span-2"><DetailItem label="Causas" value={selectedEval.piper_causas_contribuem} /></div>
                        </DetailSection>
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
