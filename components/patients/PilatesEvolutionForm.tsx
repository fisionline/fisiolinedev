import React, { useState } from 'react';
import { X, ChevronDown, ChevronUp } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface PilatesEvolutionFormProps {
    patientId: string;
    onCancel: () => void;
    onSave: () => void;
    color: string;
}

const CATEGORIES = {
    SOLO: ['LIVRE', 'BOLINHA', 'BOLA', 'ROLO', 'THERABAND', 'MAGICCICLE', 'HALTER', 'MINIBAND'],
    REFORMER: ['MMSS', 'MMII', 'ABDOMINAL', 'ALONGAMENTO', 'COSTAS'],
    CADILLAC: ['MMSS', 'MMII', 'ABDOMINAL', 'ALONGAMENTO', 'COSTAS'],
    CHAIR: ['MMSS', 'MMII', 'ABDOMINAL', 'ALONGAMENTO', 'COSTAS'],
    BARREL: ['MMSS', 'MMII', 'ABDOMINAL', 'ALONGAMENTO', 'COSTAS']
};

export const PilatesEvolutionForm: React.FC<PilatesEvolutionFormProps> = ({ patientId, onCancel, onSave, color }) => {
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [objective, setObjective] = useState('');
    const [selections, setSelections] = useState<Record<string, Record<string, boolean>>>({
        SOLO: {}, REFORMER: {}, CADILLAC: {}, CHAIR: {}, BARREL: {}
    });
    const [expanded, setExpanded] = useState<Record<string, boolean>>({
        SOLO: true, REFORMER: true, CADILLAC: true, CHAIR: true, BARREL: true
    });
    const [loading, setLoading] = useState(false);

    const toggleSelection = (category: string, item: string) => {
        setSelections(prev => ({
            ...prev,
            [category]: {
                ...prev[category],
                [item]: !prev[category]?.[item]
            }
        }));
    };

    const toggleExpand = (category: string) => {
        setExpanded(prev => ({ ...prev, [category]: !prev[category] }));
    };

    const handleSave = async () => {
        setLoading(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            const professionalName = user?.user_metadata?.name || user?.email || 'Profissional';

            const payload = {
                "IDPACINETE": patientId,
                data_evolucao: date,
                objetivo: objective,
                solo: selections.SOLO,
                reformer: selections.REFORMER,
                cadillac: selections.CADILLAC,
                chair: selections.CHAIR,
                barrel: selections.BARREL,
                profissional_nome: professionalName
            };

            const { error } = await supabase.from('EvolucoesPilates').insert(payload);
            if (error) throw error;
            onSave();
        } catch (error) {
            console.error(error);
            alert('Erro ao salvar evolução de Pilates.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] animate-slideUp">
                {/* Header */}
                <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-white">
                    <h3 className="font-bold text-lg text-gray-800">Evolução de Pilates</h3>
                    <button onClick={onCancel} className="text-gray-400 hover:text-gray-600">
                        <X size={24} />
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-6 bg-gray-50 custom-scrollbar">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Objetivo</label>
                            <input
                                type="text"
                                placeholder="Descreva o objetivo..."
                                value={objective}
                                onChange={(e) => setObjective(e.target.value)}
                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none bg-white"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Data da Avaliação</label>
                            <input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none bg-white text-center"
                            />
                        </div>
                    </div>

                    <div className="space-y-4">
                        {Object.entries(CATEGORIES).map(([category, items]) => (
                            <div key={category} className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm">
                                <button
                                    onClick={() => toggleExpand(category)}
                                    className="w-full flex items-center justify-between p-4 bg-white hover:bg-gray-50 transition-colors"
                                >
                                    <span className="font-bold text-gray-700">{category}</span>
                                    {expanded[category] ? <ChevronUp size={20} className="text-gray-400" /> : <ChevronDown size={20} className="text-gray-400" />}
                                </button>

                                {expanded[category] && (
                                    <div className="p-4 pt-0 border-t border-gray-100 grid grid-cols-2 sm:grid-cols-3 gap-3">
                                        {items.map(item => (
                                            <label key={item} className="flex items-center gap-2 cursor-pointer mt-3">
                                                <input
                                                    type="checkbox"
                                                    className="rounded border-gray-300 text-purple-600 focus:ring-purple-500 w-4 h-4"
                                                    checked={!!selections[category]?.[item]}
                                                    onChange={() => toggleSelection(category, item)}
                                                />
                                                <span className="text-sm text-gray-600">{item}</span>
                                            </label>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-center sticky bottom-0 z-10">
                    <button
                        onClick={handleSave}
                        disabled={loading}
                        className="px-8 py-2 text-white rounded-lg hover:brightness-110 transition-all font-medium disabled:opacity-50 flex items-center gap-2 shadow-md"
                        style={{ backgroundColor: color }}
                    >
                        {loading ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : 'Adicionar'}
                    </button>
                </div>
            </div>
        </div>
    );
};
