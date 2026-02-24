import React, { useState, useEffect } from 'react';
import { X, ChevronRight, Calendar, FileText, Download } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface CustomAssessmentModalProps {
    patientId: string;
    patientName: string;
    onClose: () => void;
    color: string;
}

export const CustomAssessmentModal: React.FC<CustomAssessmentModalProps> = ({ patientId, patientName, onClose, color }) => {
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
                .from('AvaliacoesPersonalizadas')
                .select('*')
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

    const handleViewDetails = (evaluation: any) => {
        setSelectedEval(evaluation);
        setView('details');
    };

    const renderList = () => (
        <div className="flex flex-col h-full">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center" style={{ borderTop: `4px solid ${color}` }}>
                <h3 className="font-bold text-lg text-gray-800" style={{ color: color }}>Avaliações Personalizadas - {patientName}</h3>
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
                                onClick={() => handleViewDetails(ev)}
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                                        <FileText size={20} />
                                    </div>
                                    <div>
                                        <p className="font-bold text-gray-800">{ev.titulo || 'Sem Título'}</p>
                                        <p className="text-xs text-gray-500 flex items-center gap-1">
                                            <Calendar size={12} />
                                            {new Date(ev.data_avaliacao).toLocaleDateString()}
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
                        {selectedEval?.titulo}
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

            <div className="flex-1 overflow-y-auto p-8 bg-white custom-scrollbar">
                {selectedEval && (
                    <div className="max-w-3xl mx-auto">
                        <div className="mb-6 pb-6 border-b border-gray-100">
                            <span className="inline-block px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-sm font-medium mb-2">
                                Data: {new Date(selectedEval.data_avaliacao).toLocaleDateString()}
                            </span>
                            <h2 className="text-2xl font-bold text-gray-900">{selectedEval.titulo}</h2>
                        </div>
                        <div className="prose prose-purple max-w-none text-gray-700 whitespace-pre-wrap">
                            {selectedEval.conteudo}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden animate-slideUp h-[85vh] flex flex-col">
                {view === 'list' && renderList()}
                {view === 'details' && renderDetails()}
            </div>
        </div>
    );
};
