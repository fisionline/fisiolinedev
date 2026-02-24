import React, { useState, useEffect } from 'react';
import { X, ChevronRight, FileText, Plus, Calendar, Clock, Download } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { GoniometryForm } from './GoniometryForm';

interface GoniometryModalProps {
    patientId: string;
    patientName: string;
    onClose: () => void;
    color: string;
}

export const GoniometryModal: React.FC<GoniometryModalProps> = ({ patientId, patientName, onClose, color }) => {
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
                .from('Goniometria')
                .select('id, data_avaliacao, created_at')
                .eq('IDPACINETE', patientId)
                .order('data_avaliacao', { ascending: false });

            if (error) throw error;
            setEvaluations(data || []);
        } catch (error) {
            console.error('Error fetching goniometry evaluations:', error);
        } finally {
            setLoading(false);
        }
    };



    const handleViewDetails = async (id: string) => {
        setLoading(true);
        try {
            // Fetch full details
            const { data, error } = await supabase
                .from('Goniometria')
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

    const handleClose = () => {
        if (view !== 'list') {
            setView('list');
        } else {
            onClose();
        }
    };

    // --- RENDERERS ---

    const renderList = () => (
        <div className="flex flex-col h-full">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center" style={{ borderTop: `4px solid ${color}` }}>
                <h3 className="font-bold text-lg text-gray-800" style={{ color: color }}>Goniometria de {patientName}</h3>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                    <X size={24} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-gray-50">
                <div className="flex justify-end mb-4">
                    {/* New Evaluation button removed - handled in main view */}
                </div>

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
                        <p>Nenhuma avaliação de Goniometria encontrada.</p>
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
                        {selectedEval ? `Goniometria - ${new Date(selectedEval.data_avaliacao).toLocaleDateString()}` : 'Detalhes'}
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
                {/* Re-use GoniometryResults logic logic here essentially, but mapping from snake_case db columns to UI */}
                {selectedEval && <GoniometryDetailsView data={selectedEval} color={color} />}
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

// Helper component for Details View (Read-Only)
import { GONIOMETRY_SECTIONS } from './GoniometryForm';

const GoniometryDetailsView = ({ data, color }: { data: any, color: string }) => {

    // Helper to get value from snake_case data
    const getVal = (section: any, field: any, side: string) => {
        let key = '';
        const prefix = field.dbPrefixOverride || section.dbPrefix;
        if (section.type === 'spine') {
            key = `${prefix}_${field.dbField}`;
        } else {
            const suffix = side === 'Direito' ? 'd' : 'e';
            key = `${prefix}_${field.dbField}_${suffix}`;
        }
        return data[key];
    };

    return (
        <div className="space-y-6">
            {GONIOMETRY_SECTIONS.map((section: any) => {
                // Check if section has data
                const hasData = section.fields.some((field: any) => {
                    if (section.type === 'spine') return !!getVal(section, field, 'Unico');
                    return !!getVal(section, field, 'Direito') || !!getVal(section, field, 'Esquerdo');
                });
                if (!hasData) return null;

                return (
                    <div key={section.title} className="border-b border-gray-100 pb-4">
                        <h4 className="font-bold text-gray-800 mb-3 text-lg">{section.title}</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
                            {section.fields.map((field: any) => {
                                const valUnico = getVal(section, field, 'Unico');
                                const valD = getVal(section, field, 'Direito');
                                const valE = getVal(section, field, 'Esquerdo');

                                if (section.type === 'spine') {
                                    return valUnico ? (
                                        <div key={field.label} className="flex justify-between items-center py-1 border-b border-gray-50">
                                            <span className="text-gray-600">{field.label}:</span>
                                            <span className="font-bold text-gray-900">{valUnico}°</span>
                                        </div>
                                    ) : null;
                                } else {
                                    return (
                                        <React.Fragment key={field.label}>
                                            {valD && (
                                                <div className="flex justify-between items-center py-1 border-b border-gray-50">
                                                    <span className="text-gray-600">{field.label} (D):</span>
                                                    <span className="font-bold text-gray-900">{valD}°</span>
                                                </div>
                                            )}
                                            {valE && (
                                                <div className="flex justify-between items-center py-1 border-b border-gray-50">
                                                    <span className="text-gray-600">{field.label} (E):</span>
                                                    <span className="font-bold text-gray-900">{valE}°</span>
                                                </div>
                                            )}
                                        </React.Fragment>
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
