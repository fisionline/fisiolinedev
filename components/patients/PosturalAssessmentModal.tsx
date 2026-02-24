import React, { useState, useEffect } from 'react';
import { X, ChevronRight, FileText, Calendar, Clock, Download } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface PosturalAssessmentModalProps {
    patientId: string;
    patientName: string;
    onClose: () => void;
    color: string;
}

const POSTURAL_MAP = [
    // Vista Anterior
    { title: 'VA - Cabeça', dbField: 'va_cabeca' },
    { title: 'VA - Ombro Direito', dbField: 'va_ombro_d' },
    { title: 'VA - Ombro Esquerdo', dbField: 'va_ombro_e' },
    { title: 'VA - Clavícula Direita', dbField: 'va_clavicula_d' },
    { title: 'VA - Clavícula Esquerda', dbField: 'va_clavicula_e' },
    { title: 'VA - Tórax', dbField: 'va_torax' },
    { title: 'VA - Braço Direito', dbField: 'va_braco_d' },
    { title: 'VA - Braço Esquerdo', dbField: 'va_braco_e' },
    { title: 'VA - Triângulo de Tales', dbField: 'va_triangulo_tales' },
    { title: 'VA - Pelve', dbField: 'va_pelve' },
    { title: 'VA - EIAS', dbField: 'va_eias' },
    { title: 'VA - Massa Quadríceps', dbField: 'va_massa_quadriceps' },
    { title: 'VA - Patela Direita', dbField: 'va_patela_d' },
    { title: 'VA - Patela Esquerda', dbField: 'va_patela_e' },
    { title: 'VA - Joelho Direito', dbField: 'va_joelho_d' },
    { title: 'VA - Joelho Esquerdo', dbField: 'va_joelho_e' },
    { title: 'VA - Hálux Direito', dbField: 'va_halux_d' },
    { title: 'VA - Hálux Esquerdo', dbField: 'va_halux_e' },
    { title: 'VA - Pé Direito', dbField: 'va_pe_d' },
    { title: 'VA - Pé Esquerdo', dbField: 'va_pe_e' },

    // Vista Lateral
    { title: 'VL - Cabeça', dbField: 'vl_cabeca' },
    { title: 'VL - Cervical', dbField: 'vl_cervical' },
    { title: 'VL - Ombro Direito', dbField: 'vl_ombro_d' },
    { title: 'VL - Ombro Esquerdo', dbField: 'vl_ombro_e' },
    { title: 'VL - Tórax', dbField: 'vl_torax' },

    // Vista Posterior
    { title: 'VP - Lombar', dbField: 'vp_lombar' },
    { title: 'VP - Pelve', dbField: 'vp_pelve' },
    { title: 'VP - Joelho Direito', dbField: 'vp_joelho_d' },
    { title: 'VP - Joelho Esquerdo', dbField: 'vp_joelho_e' },
    { title: 'VP - Escápula Direita', dbField: 'vp_escapula_d' },
    { title: 'VP - Escápula Esquerda', dbField: 'vp_escapula_e' },
    { title: 'VP - Processo Espinhoso Direito', dbField: 'vp_processo_espinhoso_d' },
    { title: 'VP - Processo Espinhoso Esquerdo', dbField: 'vp_processo_espinhoso_e' },
    { title: 'VP - EIPS', dbField: 'vp_eips' },
    { title: 'VP - Prega Glútea Direita', dbField: 'vp_prega_glutea_d' },
    { title: 'VP - Prega Glútea Esquerda', dbField: 'vp_prega_glutea_e' },
    { title: 'VP - Massa Tríceps Direito', dbField: 'vp_massa_triceps_d' },
    { title: 'VP - Massa Tríceps Esquerdo', dbField: 'vp_massa_triceps_e' },
    { title: 'VP - Tendão Calcâneo Direito', dbField: 'vp_tendao_calcaneo_d' },
    { title: 'VP - Tendão Calcâneo Esquerdo', dbField: 'vp_tendao_calcaneo_e' },

    { title: 'Observações', dbField: 'observacoes' },
];

export const PosturalAssessmentModal: React.FC<PosturalAssessmentModalProps> = ({ patientId, patientName, onClose, color }) => {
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
                .from('AvaliacaoPostural')
                .select('id, data_avaliacao, created_at')
                .eq('IDPACINETE', patientId)
                .order('data_avaliacao', { ascending: false });

            if (error) throw error;
            setEvaluations(data || []);
        } catch (error) {
            console.error('Error fetching postural assessments:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleViewDetails = async (id: string) => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('AvaliacaoPostural')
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
                <h3 className="font-bold text-lg text-gray-800" style={{ color: color }}>Avaliação Postural de {patientName}</h3>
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

    const renderDetails = () => (
        <div className="flex flex-col h-full animate-fadeIn">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center" style={{ borderTop: `4px solid ${color}` }}>
                <div className="flex items-center gap-2">
                    <button onClick={() => setView('list')} className="text-gray-400 hover:text-gray-600 mr-2">
                        ← Voltar
                    </button>
                    <h3 className="font-bold text-lg text-gray-800" style={{ color: color }}>
                        {selectedEval ? `Avaliação Postural - ${new Date(selectedEval.data_avaliacao).toLocaleDateString()}` : 'Detalhes'}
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
                {selectedEval && <PosturalAssessmentDetailsView data={selectedEval} color={color} />}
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

const PosturalAssessmentDetailsView = ({ data, color }: { data: any, color: string }) => {
    return (
        <div className="space-y-6">
            <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm text-left text-gray-500">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                        <tr>
                            <th scope="col" className="px-6 py-3">Item Avaliado</th>
                            <th scope="col" className="px-6 py-3 text-center">Resultado</th>
                        </tr>
                    </thead>
                    <tbody>
                        {POSTURAL_MAP.map((item, index) => (
                            <tr key={item.dbField} className="bg-white border-b hover:bg-gray-50">
                                <td className="px-6 py-4 font-medium text-gray-900">
                                    {item.title}
                                </td>
                                <td className="px-6 py-4 text-center">
                                    {data[item.dbField] ? (
                                        <span className={`px-3 py-1 rounded-full font-bold text-xs bg-gray-100 text-gray-600`}>
                                            {data[item.dbField]}
                                        </span>
                                    ) : (
                                        <span className="text-gray-300">-</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
