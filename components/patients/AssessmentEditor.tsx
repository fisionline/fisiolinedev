import React, { useRef, useState, useEffect } from 'react';
import {
    Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight,
    List, ListOrdered, Type, Save, ArrowLeft, MoreVertical
} from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { useTheme } from '../shared/ThemeContext';

interface AssessmentEditorProps {
    templateId?: string;
    initialTitle?: string;
    initialColor?: string;
    initialContent?: string;
    onBack: () => void;
    onSaveSuccess: () => void;
    onSave?: (data: { title: string, content: string, date: string, color: string }) => Promise<void>;
}

export const AssessmentEditor: React.FC<AssessmentEditorProps> = ({
    templateId,
    initialTitle = '',
    initialColor = '#560bad',
    initialContent = '',
    onBack,
    onSaveSuccess,
    onSave
}) => {
    const { clinicData } = useTheme();
    const [title, setTitle] = useState(initialTitle);
    const [date, setDate] = useState(new Date().toISOString().slice(0, 10)); // YYYY-MM-DD
    const [saving, setSaving] = useState(false);
    const editorRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (editorRef.current && initialContent) {
            editorRef.current.innerHTML = initialContent;
        }
    }, [initialContent]);

    const execCommand = (command: string, value: string | undefined = undefined) => {
        document.execCommand(command, false, value);
    };

    const handleSave = async () => {
        if (!title.trim() || !editorRef.current) return;

        setSaving(true);
        try {
            const htmlContent = editorRef.current.innerHTML;

            // If custom save handler is provided, use it
            if (onSave) {
                await onSave({
                    title,
                    content: htmlContent,
                    date,
                    color: initialColor
                });
                onSaveSuccess();
                return;
            }

            // Default behavior (Templates)
            const { data: { user } } = await supabase.auth.getUser();

            if (!user) throw new Error('User not authenticated');

            if (templateId) {
                // Update
                const { error } = await supabase
                    .from('ModelosAvaliacao')
                    .update({
                        titulo: title,
                        conteudo: htmlContent,
                        cor: initialColor
                    })
                    .eq('id', templateId);

                if (error) throw error;
            } else {
                // Insert New
                const { error } = await supabase
                    .from('ModelosAvaliacao')
                    .insert({
                        titulo: title,
                        cor: initialColor,
                        conteudo: htmlContent,
                        user_id: user.id
                    });

                if (error) throw error;
            }

            onSaveSuccess();
        } catch (error) {
            console.error('Error saving assessment:', error);
            alert('Erro ao salvar avaliação.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="flex flex-col h-full bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden animate-fadeIn">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="p-2 hover:bg-gray-200 rounded-lg text-gray-500 transition-colors">
                        <ArrowLeft size={20} />
                    </button>
                    <h2 className="text-xl font-bold text-gray-800">Avaliação Personalizada</h2>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={onBack}
                        className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="px-6 py-2 text-white font-bold rounded-lg shadow-md transition-all flex items-center gap-2 hover:brightness-110"
                        style={{ backgroundColor: clinicData?.CorPrimaria || '#560bad' }}
                    >
                        {saving ? 'Salvando...' : 'Salvar'}
                    </button>
                </div>
            </div>

            {/* Inputs */}
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 bg-white">
                <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">Título da Avaliação</label>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#560bad] focus:outline-none"
                    />
                </div>
                <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">Data da Avaliação</label>
                    <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#560bad] focus:outline-none"
                    />
                </div>
            </div>

            {/* Editor Toolbar */}
            <div className="px-6 pb-2">
                <label className="text-sm font-bold text-gray-700 block mb-2">Descreva sua avaliação</label>
                <div className="flex items-center gap-1 p-2 bg-gray-50 border border-gray-200 rounded-t-lg border-b-0 overflow-x-auto">
                    <ToolbarButton icon={<Bold size={18} />} onClick={() => execCommand('bold')} />
                    <ToolbarButton icon={<Italic size={18} />} onClick={() => execCommand('italic')} />
                    <ToolbarButton icon={<Underline size={18} />} onClick={() => execCommand('underline')} />
                    <div className="w-px h-6 bg-gray-300 mx-2" />
                    <ToolbarButton icon={<AlignLeft size={18} />} onClick={() => execCommand('justifyLeft')} />
                    <ToolbarButton icon={<AlignCenter size={18} />} onClick={() => execCommand('justifyCenter')} />
                    <ToolbarButton icon={<AlignRight size={18} />} onClick={() => execCommand('justifyRight')} />
                    <div className="w-px h-6 bg-gray-300 mx-2" />
                    <ToolbarButton icon={<List size={18} />} onClick={() => execCommand('insertUnorderedList')} />
                    <ToolbarButton icon={<ListOrdered size={18} />} onClick={() => execCommand('insertOrderedList')} />
                </div>
            </div>

            {/* Editor Content */}
            <div className="flex-1 px-6 pb-6 overflow-hidden flex flex-col">
                <div
                    ref={editorRef}
                    contentEditable
                    className="w-full h-full p-4 border border-gray-200 rounded-b-lg focus:outline-none focus:ring-2 focus:ring-[#560bad] focus:border-transparent overflow-y-auto prose max-w-none"
                    style={{ minHeight: '300px' }}
                />
            </div>
        </div>
    );
};

const ToolbarButton = ({ icon, onClick }: { icon: React.ReactNode, onClick: () => void }) => (
    <button
        onMouseDown={(e) => e.preventDefault()}
        onClick={onClick}
        className="p-2 text-gray-600 hover:bg-gray-200 rounded-md transition-colors"
        type="button"
    >
        {icon}
    </button>
);
