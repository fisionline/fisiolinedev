import React, { useState, useEffect } from 'react';
import { X, ChevronRight, FileText, Calendar, Clock, Download, Plus } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { PERIMETRY_SECTIONS } from './PerimetryForm';

interface PerimetryModalProps {
    patientId: string;
    patientName: string;
    onClose: () => void;
    color: string;
}

export const PerimetryModal: React.FC<PerimetryModalProps> = ({ patientId, patientName, onClose, color }) => {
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
                .from('Perimetria')
                .select('id, data_avaliacao, created_at')
                .eq('IDPACINETE', patientId)
                .order('data_avaliacao', { ascending: false });

            if (error) throw error;
            setEvaluations(data || []);
        } catch (error) {
            console.error('Error fetching perimetry evaluations:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleViewDetails = async (id: string) => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('Perimetria')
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
                <h3 className="font-bold text-lg text-gray-800" style={{ color: color }}>Perimetria de {patientName}</h3>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                    <X size={24} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-gray-50">
                {/* No 'New Evaluation' button here - it is on the main dashboard as per Goniometry pattern */}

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
                        <p>Nenhuma avaliação de Perimetria encontrada.</p>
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
                        {selectedEval ? `Perimetria - ${new Date(selectedEval.data_avaliacao).toLocaleDateString()}` : 'Detalhes'}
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
                {selectedEval && <PerimetryDetailsView data={selectedEval} color={color} />}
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

const PerimetryDetailsView = ({ data, color }: { data: any, color: string }) => {

    const getVal = (section: any, field: any, variant: string) => {
        let key = '';
        const prefix = section.dbPrefix;

        if (section.type === 'trunk') {
            key = `${prefix}_${field.dbField}_${variant}`;
        } else {
            key = `${prefix}_${field.dbField}_${variant}`;
        }
        return data[key];
    };

    return (
        <div className="space-y-6">
            {PERIMETRY_SECTIONS.map((section: any) => {
                // Check if section has data
                const hasData = section.fields.some((field: any) => {
                    if (section.type === 'trunk') {
                        return !!getVal(section, field, 'insp') || !!getVal(section, field, 'norm') || !!getVal(section, field, 'exp');
                    }
                    return !!getVal(section, field, 'd') || !!getVal(section, field, 'e');
                });

                if (!hasData) return null;

                return (
                    <div key={section.title} className="border-b border-gray-100 pb-4">
                        <h4 className="font-bold text-gray-800 mb-3 text-lg">{section.title}</h4>
                        <div className="flex flex-col gap-2">
                            {/* Header for details view too for clarity */}
                            <div className="flex justify-end text-xs font-bold text-gray-400 uppercase mb-1">
                                {section.type === 'trunk' ? (
                                    <div className="grid grid-cols-3 w-64 text-center">
                                        <span>Insp</span>
                                        <span>Norm</span>
                                        <span>Exp</span>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 w-48 text-center">
                                        <span>Direito</span>
                                        <span>Esquerdo</span>
                                    </div>
                                )}
                            </div>

                            {section.fields.map((field: any) => {
                                if (section.type === 'trunk') {
                                    const vInsp = getVal(section, field, 'insp');
                                    const vNorm = getVal(section, field, 'norm');
                                    const vExp = getVal(section, field, 'exp');

                                    // Only show row if at least one value exists
                                    if (!vInsp && !vNorm && !vExp) return null;

                                    return (
                                        <div key={field.label} className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0">
                                            <span className="text-gray-600 font-medium">{field.label}:</span>
                                            <div className="grid grid-cols-3 w-64 text-center text-gray-900 font-bold">
                                                <span>{vInsp ? `${vInsp} cm` : '-'}</span>
                                                <span>{vNorm ? `${vNorm} cm` : '-'}</span>
                                                <span>{vExp ? `${vExp} cm` : '-'}</span>
                                            </div>
                                        </div>
                                    );
                                } else {
                                    const vD = getVal(section, field, 'd');
                                    const vE = getVal(section, field, 'e');

                                    if (!vD && !vE) return null;

                                    return (
                                        <div key={field.label} className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0">
                                            <span className="text-gray-600 font-medium">{field.label}:</span>
                                            <div className="grid grid-cols-2 w-48 text-center text-gray-900 font-bold">
                                                <span>{vD ? `${vD} cm` : '-'}</span>
                                                <span>{vE ? `${vE} cm` : '-'}</span>
                                            </div>
                                        </div>
                                    );
                                }
                            })}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};
