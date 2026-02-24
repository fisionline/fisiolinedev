import React, { useState, useEffect } from 'react';
import { X, ChevronRight, FileText, Calendar, Download, Check, AlertCircle } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface PhysiotherapyAssessmentModalProps {
    patientId: string;
    patientName: string;
    onClose: () => void;
    color: string;
}

export const PhysiotherapyAssessmentModal: React.FC<PhysiotherapyAssessmentModalProps> = ({ patientId, patientName, onClose, color }) => {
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
                .from('AvaliacaoFisioterapeutica')
                .select('id, data_avaliacao, created_at, apresenta_dor, intensidade_dor')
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
                .from('AvaliacaoFisioterapeutica')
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
                <h3 className="font-bold text-lg text-gray-800" style={{ color: color }}>Avaliação Fisioterapêutica - {patientName}</h3>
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
                                    <div className={`w-12 h-12 rounded-full flex flex-col items-center justify-center font-bold text-white ${ev.apresenta_dor ? 'bg-red-500' : 'bg-green-500'}`}>
                                        {ev.apresenta_dor ? ev.intensidade_dor : 'OK'}
                                        {ev.apresenta_dor && <span className="text-[10px] opacity-75">Dor</span>}
                                    </div>
                                    <div>
                                        <p className="font-bold text-gray-800 flex items-center gap-2">
                                            <Calendar size={14} className="text-gray-400" />
                                            {new Date(ev.data_avaliacao || ev.created_at).toLocaleDateString()}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            {ev.apresenta_dor ? `Dor nível ${ev.intensidade_dor}` : 'Sem queixa álgica'}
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

    const BooleanTag = ({ label, value, subValue }: { label: string, value: boolean, subValue?: string }) => {
        if (!value) return null;
        return (
            <div className="flex items-start gap-2 mb-2 p-2 bg-red-50 rounded border border-red-100">
                <AlertCircle size={16} className="text-red-500 mt-0.5" />
                <div>
                    <span className="text-sm font-semibold text-gray-700 block">{label}</span>
                    {subValue && <span className="text-xs text-gray-500">{subValue}</span>}
                </div>
            </div>
        );
    };

    const Section = ({ title, children }: { title: string, children: React.ReactNode }) => (
        <div className="mb-6 bg-gray-50 p-4 rounded-lg">
            <h4 className="font-bold text-gray-700 mb-3 border-b border-gray-200 pb-2">{title}</h4>
            {children}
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
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <Section title="Anamnese Geral">
                                <div className="grid grid-cols-1 gap-1">
                                    <BooleanTag label="Epilepsia" value={selectedEval.tem_epilepsia} />
                                    <BooleanTag label="Diabetes" value={selectedEval.tem_diabetes} />
                                    <BooleanTag label="Insulina" value={selectedEval.usa_insulina} />
                                    <BooleanTag label="Problema Cardíaco" value={selectedEval.tem_problema_cardiaco} />
                                    <BooleanTag label="Hipertensão" value={selectedEval.tem_hipertensao} />
                                    <BooleanTag label="Trombose" value={selectedEval.tem_trombose} />
                                    <BooleanTag label="Flebite" value={selectedEval.tem_flebite} />
                                    <BooleanTag label="Asma" value={selectedEval.tem_asma} />
                                    <BooleanTag label="Câncer" value={selectedEval.tem_cancer} />
                                    <BooleanTag label="Inflamação" value={selectedEval.processo_inflamatorio} />
                                    <BooleanTag label="Alergia" value={selectedEval.alergia} />
                                    <BooleanTag label="Cirurgia" value={selectedEval.cirurgia} />
                                    <BooleanTag label="Afirma Hipo" value={selectedEval.afirma_hipo} subValue={selectedEval.afirma_onde} />
                                </div>
                                {(!selectedEval.tem_epilepsia && !selectedEval.tem_diabetes && !selectedEval.tem_problema_cardiaco) && (
                                    <p className="text-sm text-gray-500 italic">Sem comorbidades graves assinaladas.</p>
                                )}
                            </Section>

                            <Section title="Dor e Sintomas">
                                {selectedEval.apresenta_dor ? (
                                    <div className="space-y-3">
                                        <div className="flex justify-between items-center bg-white p-3 rounded border border-red-100">
                                            <span className="text-sm font-medium text-gray-600">Intensidade</span>
                                            <span className="text-xl font-bold text-red-600">{selectedEval.intensidade_dor}/10</span>
                                        </div>
                                        <div>
                                            <span className="text-xs text-gray-500 uppercase">Local</span>
                                            <p className="text-gray-800 font-medium">{selectedEval.local_dor}</p>
                                        </div>
                                        <div>
                                            <span className="text-xs text-gray-500 uppercase">Horário</span>
                                            <div className="flex gap-2 flex-wrap mt-1">
                                                {selectedEval.horario_matutina && <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs">Matutina</span>}
                                                {selectedEval.horario_vespertina && <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded text-xs">Vespertina</span>}
                                                {selectedEval.horario_noturna && <span className="bg-indigo-100 text-indigo-700 px-2 py-1 rounded text-xs">Noturna</span>}
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-green-600 font-medium flex items-center gap-2">
                                        <Check size={18} /> Sem queixa de dor.
                                    </p>
                                )}
                            </Section>

                            <Section title="Histórico e Social">
                                <div className="space-y-2 text-sm text-gray-700">
                                    <p><span className="font-semibold">Atividade Física:</span> {selectedEval.pratica_atividade_fisica ? 'Sim' : 'Não'}</p>
                                    <p><span className="font-semibold">Alimentação:</span> {selectedEval.alimentacao || '-'}</p>
                                    <p><span className="font-semibold">Rel. Familiar:</span> {selectedEval.relacionamento_familiar || '-'}</p>
                                    <p><span className="font-semibold">Rel. Trabalho:</span> {selectedEval.relacionamento_trabalho || '-'}</p>

                                    <div className="mt-4 pt-4 border-t border-gray-200">
                                        <BooleanTag label="Reumatismo" value={selectedEval.tem_reumatismo} />
                                        <BooleanTag label="Fratura Anterior" value={selectedEval.ja_apresentou_fratura} />
                                        <BooleanTag label="Em Uso de Medicação" value={selectedEval.toma_medicacao} />
                                        <BooleanTag label="Encurtamento Muscular" value={selectedEval.grupos_musculares_encurtamento} subValue={selectedEval.qual_encurtamento} />
                                    </div>
                                </div>
                            </Section>
                        </div>

                        <div>
                            <Section title="Fatores de Piora">
                                <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                                    {selectedEval.piora_esforco_fisico && <li>Esforço Físico</li>}
                                    {selectedEval.piora_repouso_prolongado && <li>Repouso Prolongado</li>}
                                    {selectedEval.piora_posicao_em_pe && <li>Posição em Pé</li>}
                                    {selectedEval.piora_posicao_sentada && <li>Posição Sentada</li>}
                                    {selectedEval.piora_deambulacao && <li>Deambulação</li>}
                                    {selectedEval.piora_tensao_emocional && <li>Tensão Emocional</li>}
                                    {selectedEval.piora_outro && <li className="italic text-gray-500">Outro: {selectedEval.piora_outro}</li>}
                                </ul>
                                {(!selectedEval.piora_esforco_fisico && !selectedEval.piora_repouso_prolongado) &&  /* Check simple logic to hide empty lists? simplified for brevity */ null}
                            </Section>

                            <Section title="Fatores de Melhora">
                                <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                                    {selectedEval.melhora_repouso && <li>Repouso</li>}
                                    {selectedEval.melhora_calor_local && <li>Calor Local</li>}
                                    {selectedEval.melhora_fisioterapia && <li>Fisioterapia</li>}
                                    {selectedEval.melhora_medicacao && <li>Medicação</li>}
                                    {selectedEval.melhora_exercicio_alongamento && <li>Exercício/Alongamento</li>}
                                    {selectedEval.melhora_outro && <li className="italic text-gray-500">Outro: {selectedEval.melhora_outro}</li>}
                                </ul>
                            </Section>

                            {selectedEval.procedimento_aplicado && (
                                <Section title="Procedimento Aplicado">
                                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{selectedEval.procedimento_aplicado}</p>
                                </Section>
                            )}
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
