import React, { useState } from 'react';
import { Save, ArrowLeft, Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight, List, Link as LinkIcon, Image as ImageIcon, Type } from 'lucide-react';

interface CustomAssessmentFormProps {
    onBack: () => void;
    onSave: (data: any) => Promise<void>;
    patientName: string;
    color: string;
}

export const CustomAssessmentForm: React.FC<CustomAssessmentFormProps> = ({ onBack, onSave, patientName, color }) => {
    const [localData, setLocalData] = useState<any>({
        data_avaliacao: new Date().toISOString().split('T')[0],
        titulo: '',
        conteudo: ''
    });
    const [isSaving, setIsSaving] = useState(false);

    const handleInputChange = (field: string, value: any) => {
        setLocalData((prev: any) => ({ ...prev, [field]: value }));
    };

    const handleSave = async () => {
        if (!localData.titulo) {
            alert('Por favor, insira um título para a avaliação.');
            return;
        }
        setIsSaving(true);
        try {
            await onSave(localData);
        } catch (error) {
            console.error(error);
            alert('Erro ao salvar avaliação.');
        } finally {
            setIsSaving(false);
        }
    };

    const ToolbarButton = ({ icon: Icon }: { icon: any }) => (
        <button className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors" type="button">
            <Icon size={16} />
        </button>
    );

    return (
        <div className="animate-fadeIn max-w-4xl mx-auto pb-10">
            {/* Header */}
            <div className="flex items-center gap-4 mb-6 sticky top-0 bg-white/80 backdrop-blur-md p-4 rounded-xl shadow-sm z-20 border border-gray-100">
                <button onClick={onBack} className="text-gray-500 hover:text-gray-700 font-medium flex items-center gap-2 p-2 rounded-lg hover:bg-gray-100 transition-colors">
                    <ArrowLeft size={20} />
                    Voltar
                </button>
                <div className="flex-1 text-center">
                    <h3 className="text-xl font-bold text-gray-800">Avaliação Personalizada</h3>
                    <p className="text-xs text-gray-500">{patientName}</p>
                </div>
                <button
                    className="text-white px-6 py-2 rounded-lg font-bold hover:brightness-110 transition-all shadow-md active:scale-95 flex items-center gap-2"
                    style={{ backgroundColor: color }}
                    onClick={handleSave}
                    disabled={isSaving}
                >
                    {isSaving ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> : <Save size={18} />}
                    <span className="hidden md:inline">Salvar</span>
                </button>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-gray-700 text-sm font-bold mb-2">Título da Avaliação</label>
                        <input
                            type="text"
                            placeholder="Ex: Avaliação de Rotina"
                            className="w-full p-3 border border-gray-300 rounded-lg text-gray-700 focus:outline-none focus:ring-2 focus:ring-opacity-50 focus:ring-purple-500"
                            value={localData.titulo}
                            onChange={(e) => handleInputChange('titulo', e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-gray-700 text-sm font-bold mb-2">Data da Avaliação</label>
                        <input
                            type="date"
                            className="w-full p-3 border border-gray-300 rounded-lg text-gray-700 focus:outline-none focus:ring-2 focus:ring-opacity-50 focus:ring-purple-500"
                            value={localData.data_avaliacao}
                            onChange={(e) => handleInputChange('data_avaliacao', e.target.value)}
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-gray-700 text-sm font-bold mb-2">Descreva sua avaliação</label>
                    <div className="border border-gray-300 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-purple-500 focus-within:ring-opacity-50 transition-shadow">
                        {/* Fake Toolbar for Visuals */}
                        <div className="bg-gray-50 border-b border-gray-200 p-2 flex flex-wrap gap-1">
                            <div className="flex items-center gap-1 border-r border-gray-300 pr-2 mr-1">
                                <span className="text-xs text-gray-500 font-medium px-2">Sans Serif</span>
                                <span className="text-xs text-gray-500 font-medium px-2">Normal</span>
                            </div>
                            <ToolbarButton icon={Bold} />
                            <ToolbarButton icon={Italic} />
                            <ToolbarButton icon={Underline} />
                            <div className="w-px h-5 bg-gray-300 mx-1 self-center"></div>
                            <ToolbarButton icon={AlignLeft} />
                            <ToolbarButton icon={AlignCenter} />
                            <ToolbarButton icon={AlignRight} />
                            <div className="w-px h-5 bg-gray-300 mx-1 self-center"></div>
                            <ToolbarButton icon={List} />
                            <ToolbarButton icon={LinkIcon} />
                            <ToolbarButton icon={ImageIcon} />
                        </div>
                        <textarea
                            className="w-full p-4 min-h-[400px] text-gray-700 focus:outline-none resize-none"
                            placeholder="Digite o conteúdo da avaliação..."
                            value={localData.conteudo}
                            onChange={(e) => handleInputChange('conteudo', e.target.value)}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};
