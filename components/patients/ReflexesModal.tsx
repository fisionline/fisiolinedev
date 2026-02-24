import React, { useState, useEffect } from 'react';
import { X, ChevronRight, FileText, Calendar, Clock, Download } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface ReflexesModalProps {
    patientId: string;
    patientName: string;
    onClose: () => void;
    color: string;
}

const REFLEXES_LIST = [
    { label: 'Bicipital', dbField: 'bicipital' },
    { label: 'Tricipital', dbField: 'tricipital' },
    { label: 'Estilorradial', dbField: 'estilorradial' },
    { label: 'Cubitopronador', dbField: 'cubitopronador' },
    { label: 'Patelar', dbField: 'patelar' },
    { label: 'Aquileu', dbField: 'aquileu' },
    { label: 'Adutor', dbField: 'adutor' },
];

export const ReflexesModal: React.FC<ReflexesModalProps> = ({ patientId, patientName, onClose, color }) => {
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
                .from('ReflexosTendinosos')
                .select('id, data_avaliacao, created_at')
                .eq('IDPACINETE', patientId)
                .order('data_avaliacao', { ascending: false });

            if (error) throw error;
            setEvaluations(data || []);
        } catch (error) {
            console.error('Error fetching reflexes evaluations:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleViewDetails = async (id: string) => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('ReflexosTendinosos')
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
                <h3 className="font-bold text-lg text-gray-800" style={{ color: color }}>Reflexos Profundos de {patientName}</h3>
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
                        <p>Nenhuma avaliação de Reflexos encontrada.</p>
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
                        {selectedEval ? `Reflexos - ${new Date(selectedEval.data_avaliacao).toLocaleDateString()}` : 'Detalhes'}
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
                {selectedEval && <ReflexesDetailsView data={selectedEval} color={color} />}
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

const ReflexesDetailsView = ({ data, color }: { data: any, color: string }) => {
    return (
        <div className="space-y-6">
            <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm text-left text-gray-500">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                        <tr>
                            <th scope="col" className="px-6 py-3">Reflexo</th>
                            <th scope="col" className="px-6 py-3 text-center">Direito</th>
                            <th scope="col" className="px-6 py-3 text-center">Esquerdo</th>
                        </tr>
                    </thead>
                    <tbody>
                        {REFLEXES_LIST.map((item, index) => (
                            <tr key={item.dbField} className="bg-white border-b hover:bg-gray-50">
                                <td className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap">
                                    {item.label}
                                </td>
                                <td className="px-6 py-4 text-center">
                                    <span className={`px-2 py-1 rounded font-bold text-xs ${data[`${item.dbField}_d`] ? 'bg-gray-100 text-gray-800' : 'text-gray-300'}`}>
                                        {data[`${item.dbField}_d`] || '-'}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-center">
                                    <span className={`px-2 py-1 rounded font-bold text-xs ${data[`${item.dbField}_e`] ? 'bg-gray-100 text-gray-800' : 'text-gray-300'}`}>
                                        {data[`${item.dbField}_e`] || '-'}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-100 text-center text-xs text-gray-500">
                <p>
                    Legenda:
                    <strong className="text-gray-700 ml-1">(N)</strong> Normal
                    <strong className="text-gray-700 ml-1">(D)</strong> Diminuído
                    <strong className="text-gray-700 ml-1">(SR)</strong> Sem reflexo
                    <strong className="text-gray-700 ml-1">(A)</strong> Aumentado
                </p>
            </div>
        </div>
    );
};
