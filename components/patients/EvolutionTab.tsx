import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2, Calendar, FileText, Activity } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { StandardEvolutionForm } from './StandardEvolutionForm';
import { PilatesEvolutionForm } from './PilatesEvolutionForm';

interface EvolutionTabProps {
    patientId: string;
    patientName: string;
    color: string;
}

export const EvolutionTab: React.FC<EvolutionTabProps> = ({ patientId, patientName, color }) => {
    const [view, setView] = useState<'list' | 'create_standard' | 'create_pilates'>('list');
    const [evolutions, setEvolutions] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (view === 'list') {
            fetchEvolutions();
        }
    }, [view, patientId]);

    const fetchEvolutions = async () => {
        setLoading(true);
        try {
            // Fetch Standard Evolutions
            const { data: standardData, error: standardError } = await supabase
                .from('EvolucoesClinicas')
                .select('*')
                .eq('IDPACINETE', patientId);

            if (standardError) throw standardError;

            // Fetch Pilates Evolutions
            const { data: pilatesData, error: pilatesError } = await supabase
                .from('EvolucoesPilates')
                .select('*')
                .eq('IDPACINETE', patientId);

            if (pilatesError) throw pilatesError;

            // Merge and sort
            const standard = (standardData || []).map(item => ({ ...item, type: 'standard' }));
            const pilates = (pilatesData || []).map(item => ({ ...item, type: 'pilates' }));

            const allEvolutions = [...standard, ...pilates].sort((a, b) => {
                return new Date(b.data_evolucao).getTime() - new Date(a.data_evolucao).getTime() ||
                    new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
            });

            setEvolutions(allEvolutions);
        } catch (error) {
            console.error('Error fetching evolutions:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string, type: 'standard' | 'pilates') => {
        if (!confirm('Tem certeza que deseja excluir esta evolução?')) return;

        const table = type === 'standard' ? 'EvolucoesClinicas' : 'EvolucoesPilates';
        try {
            const { error } = await supabase.from(table).delete().eq('id', id);
            if (error) throw error;
            fetchEvolutions();
        } catch (error) {
            console.error('Error deleting:', error);
            alert('Erro ao excluir.');
        }
    };

    const formatPilatesSummary = (ev: any) => {
        const sections = ['SOLO', 'REFORMER', 'CADILLAC', 'CHAIR', 'BARREL'];
        return sections.map(sec => {
            const items = ev[sec.toLowerCase()] ? Object.keys(ev[sec.toLowerCase()]).filter(k => ev[sec.toLowerCase()][k]) : [];
            if (items.length === 0) return null;
            return (
                <div key={sec} className="mb-1">
                    <span className="font-bold text-gray-700">{sec}:</span> <span className="text-gray-600">{items.join(', ')}</span>
                </div>
            );
        }).filter(Boolean);
    };

    if (view === 'create_standard') {
        return (
            <StandardEvolutionForm
                patientId={patientId}
                color={color}
                onCancel={() => setView('list')}
                onSave={() => setView('list')}
            />
        );
    }

    if (view === 'create_pilates') {
        return (
            <PilatesEvolutionForm
                patientId={patientId}
                color={color}
                onCancel={() => setView('list')}
                onSave={() => setView('list')}
            />
        );
    }

    return (
        <div className="max-w-4xl mx-auto animate-fadeIn space-y-6">
            <div className="flex items-center justify-between p-4 bg-white rounded-xl shadow-sm border border-gray-100">
                <h3 className="text-xl font-bold text-gray-800">Evoluções</h3>
                <div className="flex items-center gap-3">
                    <button className="text-gray-500 hover:text-gray-700 underline font-medium text-sm mr-2">
                        Gerar PDF
                    </button>
                    <button
                        onClick={() => setView('create_pilates')}
                        className="px-6 py-2 rounded-lg font-bold text-white shadow-md hover:brightness-110 transition-all"
                        style={{ backgroundColor: color }}
                    >
                        Pilates
                    </button>
                    <button
                        onClick={() => setView('create_standard')}
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-md hover:brightness-110 transition-all font-bold text-xl"
                        style={{ backgroundColor: color }}
                    >
                        <Plus size={24} />
                    </button>
                </div>
            </div>

            <div className="space-y-4">
                {loading ? (
                    <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div></div>
                ) : evolutions.length > 0 ? (
                    evolutions.map((ev) => (
                        <div key={ev.id} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm relative group hover:shadow-md transition-all">
                            <div className="mb-4">
                                {ev.type === 'pilates' ? (
                                    <h4 className="text-lg font-bold text-gray-800 mb-2">Evolução de Pilates</h4>
                                ) : (
                                    <p className="text-gray-800 whitespace-pre-wrap">{ev.descricao}</p>
                                )}

                                {ev.type === 'pilates' && (
                                    <div className="mt-2 text-sm">
                                        {ev.objetivo && <p className="mb-2 italic text-gray-600">Objetivo: {ev.objetivo}</p>}
                                        {formatPilatesSummary(ev)}
                                    </div>
                                )}

                                {ev.foto_url && (
                                    <div className="mt-4">
                                        <img src={ev.foto_url} alt="Evidência" className="h-32 rounded-lg object-cover border border-gray-200" />
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-between items-end border-t border-gray-50 pt-4 mt-4">
                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    {/* Edit functionality to be implemented if needed, for now just delete */}
                                    {/* <button className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-blue-500"><Edit2 size={18} /></button> */}
                                    <button
                                        onClick={() => handleDelete(ev.id, ev.type)}
                                        className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-red-500"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                                <div className="text-right text-sm text-gray-400 italic">
                                    <p>{ev.profissional_nome || 'Profissional'} - {new Date(ev.data_evolucao).toLocaleDateString()}</p>
                                    {ev.profissional_crefito && <p>{ev.profissional_crefito}</p>}
                                </div>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="text-center py-16 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                        <p className="text-lg font-medium text-gray-600">Cadastre a primeira evolução deste paciente</p>
                    </div>
                )}
            </div>
        </div>
    );
};
