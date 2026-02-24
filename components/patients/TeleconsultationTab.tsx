import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';
import {
    Save, Download, FileText, Clock, Trash2,
    ExternalLink, AlertCircle
} from 'lucide-react';
import { useTheme } from '../shared/ThemeContext';

interface TeleconsultationTabProps {
    patientId: string;
    patientName: string;
}

export const TeleconsultationTab: React.FC<TeleconsultationTabProps> = ({ patientId, patientName }) => {
    const { clinicData } = useTheme();
    // Generate a unique room name based on patient info
    const sanitizedName = patientName.replace(/[^a-zA-Z0-9]/g, '');
    const roomName = `FisioDevelop-${sanitizedName}-${patientId.slice(0, 8)}`;
    const jitsiUrl = `https://meet.jit.si/${roomName}`;

    // State for Sidebar
    const [activeSideTab, setActiveSideTab] = useState<'notes' | 'history'>('notes');
    const [currentNote, setCurrentNote] = useState('');
    const [saving, setSaving] = useState(false);
    const [history, setHistory] = useState<any[]>([]);
    const [loadingHistory, setLoadingHistory] = useState(false);

    useEffect(() => {
        if (activeSideTab === 'history') {
            fetchHistory();
        }
    }, [activeSideTab, patientId]);

    const fetchHistory = async () => {
        setLoadingHistory(true);
        try {
            const { data, error } = await supabase
                .from('EvolucoesClinicas')
                .select('*')
                .eq('IDPACINETE', patientId)
                .ilike('descricao', '%[TELECONSULTA]%')
                .order('data_evolucao', { ascending: false });

            if (error) throw error;
            setHistory(data || []);
        } catch (error) {
            console.error('Error fetching history:', error);
        } finally {
            setLoadingHistory(false);
        }
    };

    const handleSaveNote = async () => {
        if (!currentNote.trim()) {
            alert('Por favor, digite alguma anotação.');
            return;
        }

        setSaving(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            const professionalName = user?.user_metadata?.name || 'Profissional';
            const today = new Date().toISOString().split('T')[0];

            const { error } = await supabase.from('EvolucoesClinicas').insert({
                IDPACINETE: patientId,
                data_evolucao: today,
                descricao: `[TELECONSULTA] ${currentNote}`,
                profissional_nome: professionalName
            });

            if (error) throw error;

            alert('Anotação salva com sucesso!');
            setCurrentNote('');
            // Optional: Switch to history or just clear
            fetchHistory(); // Refresh history cache if we switch
        } catch (error) {
            console.error('Error saving note:', error);
            alert('Erro ao salvar anotação.');
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteNote = async (id: string) => {
        if (!confirm('Tem certeza que deseja excluir esta anotação?')) return;
        try {
            const { error } = await supabase
                .from('EvolucoesClinicas')
                .delete()
                .eq('id', id);

            if (error) throw error;
            fetchHistory();
        } catch (error) {
            console.error('Error deleting:', error);
            alert('Erro ao excluir.');
        }
    };

    const themeColor = clinicData?.CorPrimaria || '#7B61FF';

    return (
        <div className="w-full h-full flex flex-col animate-fadeIn bg-gray-50">
            {/* Header */}
            <div className="bg-white px-6 py-3 border-b border-gray-200 flex justify-between items-center shadow-sm z-10 shrink-0">
                <div>
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                        Sala de Teleconsulta
                    </h3>
                    <p className="text-sm text-gray-500">
                        Paciente: <span className="font-medium text-gray-800">{patientName}</span>
                    </p>
                </div>
                <button
                    onClick={() => window.open(jitsiUrl, '_blank')}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-[#7B61FF] bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors font-medium border border-purple-100"
                >
                    <ExternalLink size={16} />
                    Abrir em nova janela
                </button>
            </div>

            {/* Split Layout */}
            <div className="flex-1 flex overflow-hidden">
                {/* Video Area */}
                <div className="flex-1 bg-black relative flex flex-col items-center justify-center">
                    <iframe
                        src={jitsiUrl}
                        allow="camera; microphone; fullscreen; display-capture; autoplay"
                        className="absolute inset-0 w-full h-full border-none"
                        title={`Teleconsulta - ${patientName}`}
                    />
                </div>

                {/* Sidebar - Anotações */}
                <div className="w-96 bg-white border-l border-gray-200 flex flex-col shadow-xl z-20 transition-all duration-300">
                    <div className="flex border-b border-gray-200">
                        <button
                            onClick={() => setActiveSideTab('notes')}
                            className={`flex-1 py-3 text-sm font-bold transition-colors relative ${activeSideTab === 'notes'
                                    ? 'text-gray-800'
                                    : 'text-gray-400 hover:bg-gray-50'
                                }`}
                        >
                            <span className="relative z-10 flex items-center justify-center gap-2">
                                <FileText size={16} /> Anotações
                            </span>
                            {activeSideTab === 'notes' && (
                                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#7B61FF]" style={{ backgroundColor: themeColor }} />
                            )}
                        </button>
                        <button
                            onClick={() => setActiveSideTab('history')}
                            className={`flex-1 py-3 text-sm font-bold transition-colors relative ${activeSideTab === 'history'
                                    ? 'text-gray-800'
                                    : 'text-gray-400 hover:bg-gray-50'
                                }`}
                        >
                            <span className="relative z-10 flex items-center justify-center gap-2">
                                <Clock size={16} /> Histórico
                            </span>
                            {activeSideTab === 'history' && (
                                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#7B61FF]" style={{ backgroundColor: themeColor }} />
                            )}
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-5 custom-scrollbar bg-gray-50/30">
                        {activeSideTab === 'notes' ? (
                            <div className="h-full flex flex-col">
                                <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 mb-4 flex gap-2">
                                    <AlertCircle className="text-blue-500 shrink-0 mt-0.5" size={16} />
                                    <p className="text-xs text-blue-700 leading-relaxed">
                                        Use este espaço para registrar observações clínicas durante o atendimento. As anotações serão salvas na Evolução do paciente.
                                    </p>
                                </div>

                                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                                    Nota Atual
                                </label>
                                <textarea
                                    className="flex-1 w-full p-4 border border-gray-200 rounded-xl resize-none focus:outline-none focus:border-[#7B61FF] focus:ring-4 focus:ring-[#7B61FF]/10 transition-all text-sm leading-relaxed text-gray-700 shadow-sm mb-4"
                                    placeholder="Descreva o atendimento, condutas e observações..."
                                    value={currentNote}
                                    onChange={(e) => setCurrentNote(e.target.value)}
                                    autoFocus
                                />

                                <div className="space-y-3 pt-2">
                                    <button
                                        onClick={handleSaveNote}
                                        disabled={saving}
                                        className="w-full py-3 text-white rounded-xl font-bold shadow-lg shadow-purple-200 hover:shadow-xl hover:translate-y-[-1px] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                                        style={{ backgroundColor: themeColor }}
                                    >
                                        {saving ? (
                                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        ) : (
                                            <>
                                                <Save size={18} /> Salvar Anotação
                                            </>
                                        )}
                                    </button>

                                    <button
                                        disabled
                                        className="w-full py-3 bg-white text-gray-400 rounded-xl font-bold border-2 border-dashed border-gray-200 flex items-center justify-center gap-2 cursor-not-allowed opacity-60 hover:opacity-80 transition-opacity"
                                        title="Em breve"
                                    >
                                        <Download size={18} /> Baixar PDF
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {loadingHistory ? (
                                    <div className="flex justify-center py-8">
                                        <div className="w-6 h-6 border-2 border-gray-200 border-t-[#7B61FF] rounded-full animate-spin"></div>
                                    </div>
                                ) : history.length === 0 ? (
                                    <div className="text-center py-10 opacity-50">
                                        <FileText size={48} className="mx-auto mb-2 text-gray-300" />
                                        <p className="text-sm text-gray-500">Nenhuma anotação de teleconsulta encontrada.</p>
                                    </div>
                                ) : (
                                    history.map((note) => (
                                        <div key={note.id} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow group relative">
                                            <div className="flex justify-between items-start mb-2">
                                                <span className="text-xs font-bold text-[#7B61FF] bg-purple-50 px-2 py-1 rounded-md">
                                                    {new Date(note.data_evolucao).toLocaleDateString('pt-BR')}
                                                </span>
                                                <button
                                                    onClick={() => handleDeleteNote(note.id)}
                                                    className="text-gray-300 hover:text-red-500 transition-colors p-1"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                            <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                                                {note.descricao.replace('[TELECONSULTA]', '').trim()}
                                            </p>
                                            <div className="mt-3 pt-3 border-t border-gray-50 flex items-center justify-between">
                                                <span className="text-xs text-gray-400 italic">
                                                    {note.profissional_nome || 'Profissional'}
                                                </span>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <style>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background-color: #e2e8f0;
                    border-radius: 20px;
                }
            `}</style>
        </div>
    );
};
