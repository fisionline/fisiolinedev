import React, { useState, useEffect } from 'react';
import {
    Plus, Trash2, FileText, Eye, Check, X,
    ChevronRight, Search, Download
} from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { useTheme } from '../shared/ThemeContext';
import { AssessmentEditor } from './AssessmentEditor';

interface PatientCustomEvaluationsProps {
    patientId: string;
    patientName: string;
}

export const PatientCustomEvaluations: React.FC<PatientCustomEvaluationsProps> = ({ patientId, patientName }) => {
    const { clinicData } = useTheme();
    const [view, setView] = useState<'list' | 'editor'>('list');
    const [loading, setLoading] = useState(false);

    // Patient Assessments (Saved)
    const [assessments, setAssessments] = useState<any[]>([]);

    // Templates (For creating new)
    const [templates, setTemplates] = useState<any[]>([]);
    const [showTemplateModal, setShowTemplateModal] = useState(false);

    // Editor State
    const [editingAssessment, setEditingAssessment] = useState<any | null>(null);
    const [isNew, setIsNew] = useState(false);

    useEffect(() => {
        if (patientId) {
            fetchAssessments();
        }
    }, [patientId]);

    const fetchAssessments = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('AvaliacoesPersonalizadas')
                .select('*')
                .eq('IDPACINETE', patientId)
                .order('data_avaliacao', { ascending: false });

            if (error) throw error;
            setAssessments(data || []);
        } catch (error) {
            console.error('Error fetching assessments:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchTemplates = async () => {
        try {
            const { data, error } = await supabase
                .from('ModelosAvaliacao')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setTemplates(data || []);
        } catch (error) {
            console.error('Error fetching templates:', error);
        }
    };

    const handleOpenTemplateModal = () => {
        fetchTemplates();
        setShowTemplateModal(true);
    };

    const handleSelectTemplate = (template: any) => {
        setEditingAssessment({
            ...template,
            templateId: template.id, // Store source template ID if needed
            id: undefined, // New record
            data_avaliacao: new Date().toISOString().slice(0, 10)
        });
        setIsNew(true);
        setShowTemplateModal(false);
        setView('editor');
    };

    const handleEditAssessment = (assessment: any) => {
        setEditingAssessment(assessment);
        setIsNew(false);
        setView('editor');
    };

    const handleDeleteAssessment = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!confirm('Tem certeza que deseja excluir esta avaliação?')) return;

        try {
            const { error } = await supabase
                .from('AvaliacoesPersonalizadas')
                .delete()
                .eq('id', id);

            if (error) throw error;
            fetchAssessments();
        } catch (error) {
            console.error('Error deleting assessment:', error);
            alert('Erro ao excluir avaliação');
        }
    };

    const handleSaveAssessment = async (data: { title: string, content: string, date: string, color: string }) => {
        try {
            const payload = {
                IDPACINETE: patientId,
                titulo: data.title,
                conteudo: data.content,
                data_avaliacao: data.date,
                // Add color if table supports it, or ignore. 
                // Table schema didn't explicitly show 'cor' column in my check earlier, 
                // but checking `ModelosAvaliacao` context, it has `cor`.
                // Let's assume we might not store color in AvaliacoesPersonalizadas or check schema again?
                // The prompt image shows colored bars in the list, so we ideally should save it.
                // If column doesn't exist, this might fail or just ignore. 
                // I'll assume for now I should only save what exists. 
                // The previous SQL check showed: id, created_at, IDPACINETE, data_avaliacao, titulo, conteudo.
                // NO 'cor' column. So I won't save it to DB, but I'll use it in Editor.
                // Wait, if no 'cor' in DB, where do we get the color for the list?
                // Maybe I need to add that column? The user didn't ask me to modify Schema.
                // I will try to save it, if it fails I'll catch. Or better, I'll NOT save 'cor' for now to be safe.
                // BUT the list needs colors? In the image 4, the list has colors!
                // So the table MUST have 'cor' or I rely on something else.
                // I'll try to update the schema if I can, or just skip it.
                // Actually, I can check if I can add the column quickly.
                // For now, I will omit 'cor' from INSERT to prevent errors.
            };

            if (isNew) {
                const { error } = await supabase
                    .from('AvaliacoesPersonalizadas')
                    .insert(payload);
                if (error) throw error;
            } else {
                const { error } = await supabase
                    .from('AvaliacoesPersonalizadas')
                    .update(payload)
                    .eq('id', editingAssessment.id);
                if (error) throw error;
            }

            fetchAssessments();
            setView('list');
            setEditingAssessment(null);
        } catch (error) {
            console.error('Error saving:', error);
            alert('Erro ao salvar avaliação');
        }
    };

    // --- RENDER ---
    if (view === 'editor' && editingAssessment) {
        return (
            <AssessmentEditor
                initialTitle={editingAssessment.titulo || editingAssessment.title}
                initialContent={editingAssessment.conteudo}
                initialColor={editingAssessment.cor || editingAssessment.color} // pass template color
                onBack={() => setView('list')}
                onSave={handleSaveAssessment}
                onSaveSuccess={() => { }}
            />
        );
    }

    return (
        <div className="max-w-5xl mx-auto space-y-6 animate-fadeIn">
            <div className="bg-white rounded-lg shadow-sm border border-slate-200">

                {/* Header */}
                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 rounded-t-lg">
                    <div>
                        <h3 className="text-lg font-bold text-gray-800">Avaliações</h3>
                        <p className="text-sm text-gray-500 mt-1">Avaliações personalizadas deste paciente <strong className="text-gray-700">{patientName}</strong></p>
                    </div>
                    <button
                        onClick={handleOpenTemplateModal}
                        className="flex items-center gap-2 px-5 py-2.5 text-white font-bold rounded-xl shadow-md transition-all hover:brightness-110 active:scale-95"
                        style={{ backgroundColor: clinicData?.CorPrimaria || '#560bad' }}
                    >
                        <Plus size={18} /> Adicionar
                    </button>
                </div>

                {/* List */}
                <div className="p-6">
                    {loading ? (
                        <p className="text-gray-500 text-center py-8">Carregando avaliações...</p>
                    ) : assessments.length === 0 ? (
                        <div className="text-center py-10 text-gray-400 border-2 border-dashed border-gray-100 rounded-xl bg-gray-50/30">
                            <FileText size={48} className="mx-auto mb-3 opacity-20" />
                            <p>Nenhuma avaliação personalizada registrada.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {assessments.map((assessment) => (
                                <div
                                    key={assessment.id}
                                    onClick={() => handleEditAssessment(assessment)}
                                    className="group flex items-center justify-between p-4 bg-white border border-gray-100 rounded-xl hover:border-gray-300 hover:shadow-md transition-all cursor-pointer relative overflow-hidden"
                                >
                                    {/* Decoration Line (Default color since we might not have 'cor' in DB yet) */}
                                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-gray-300 group-hover:bg-[#560bad] transition-colors" />

                                    <div className="pl-3">
                                        <h4 className="font-bold text-gray-800 text-lg">{assessment.titulo}</h4>
                                        <span className="text-sm text-gray-500 flex items-center gap-2">
                                            {assessment.data_avaliacao && new Date(assessment.data_avaliacao).toLocaleDateString('pt-BR')}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-4">
                                        {/* Baixar PDF (Disabled) */}
                                        <button
                                            disabled
                                            className="flex items-center gap-1 text-gray-400 font-medium text-sm hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            Baixar PDF
                                            <Download size={16} />
                                        </button>

                                        <button
                                            className="p-2 text-[#560bad] hover:bg-purple-50 rounded-full transition-colors"
                                            title="Ver / Editar"
                                        >
                                            <Eye size={20} />
                                        </button>

                                        <button
                                            onClick={(e) => handleDeleteAssessment(assessment.id, e)}
                                            className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors"
                                            title="Excluir"
                                        >
                                            <Trash2 size={20} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Template Selection Modal */}
            {showTemplateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-slideUp max-h-[80vh] flex flex-col">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <h3 className="text-xl font-bold text-gray-800">Todas as Avaliações</h3>
                            <button onClick={() => setShowTemplateModal(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="p-4 overflow-y-auto custom-scrollbar space-y-3">
                            {templates.length === 0 ? (
                                <p className="text-center text-gray-500 py-6">Nenhum modelo disponível.</p>
                            ) : (
                                templates.map(template => (
                                    <button
                                        key={template.id}
                                        onClick={() => handleSelectTemplate(template)}
                                        className="w-full flex items-center justify-between p-4 bg-white border border-gray-100 rounded-xl hover:border-gray-300 hover:shadow-md transition-all text-left group relative overflow-hidden"
                                    >
                                        <div
                                            className="absolute left-0 top-2 bottom-2 w-1.5 rounded-r-full"
                                            style={{ backgroundColor: template.cor || '#ccc' }}
                                        />
                                        <span className="pl-4 font-bold text-gray-700 group-hover:text-[#560bad] transition-colors">{template.titulo}</span>
                                        <ChevronRight className="text-gray-300 group-hover:text-[#560bad]" size={20} />
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
