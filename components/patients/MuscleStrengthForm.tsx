import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface MuscleStrengthFormProps {
    onBack: () => void;
    onSave: (data: any) => Promise<void>;
    patientName: string;
    color: string;
}

const MUSCLE_STRENGTH_GRADES = [
    { value: '0', label: '0' },
    { value: '1', label: '1' },
    { value: '2', label: '2' },
    { value: '3', label: '3' },
    { value: '4', label: '4' },
    { value: '5', label: '5' },
];

export const MUSCLE_STRENGTH_SECTIONS = [
    {
        title: 'Ombro',
        dbPrefix: 'ombro',
        fields: [
            { label: 'Flexão', dbField: 'flexao' },
            { label: 'Extensão', dbField: 'extensao' },
            { label: 'Abdução', dbField: 'abducao' },
            { label: 'Adução', dbField: 'aducao' },
            { label: 'Rotação Interna', dbField: 'rotacao_interna' },
            { label: 'Rotação Externa', dbField: 'rotacao_externa' },
        ]
    },
    {
        title: 'Cotovelo',
        dbPrefix: 'cotovelo',
        fields: [
            { label: 'Flexão', dbField: 'flexao' },
            { label: 'Extensão', dbField: 'extensao' },
            { label: 'Pronação', dbField: 'pronacao' },
            { label: 'Supinação', dbField: 'supinacao' },
        ]
    },
    {
        title: 'Punho',
        dbPrefix: 'punho',
        fields: [
            { label: 'Flexão', dbField: 'flexao' },
            { label: 'Extensão', dbField: 'extensao' },
            { label: 'Desvio Ulnar', dbField: 'desvio_ulnar' },
            { label: 'Desvio Radial', dbField: 'desvio_radial' },
        ]
    },
    {
        title: 'Tronco',
        dbPrefix: 'tronco',
        fields: [
            { label: 'Flexão', dbField: 'flexao' },
            { label: 'Extensão', dbField: 'extensao' },
            { label: 'Rotação', dbField: 'rotacao' },
            { label: 'Flexão Lateral', dbField: 'flexao_lateral' },
        ]
    },
    {
        title: 'Quadril',
        dbPrefix: 'quadril',
        fields: [
            { label: 'Flexão', dbField: 'flexao' },
            { label: 'Extensão', dbField: 'extensao' },
            { label: 'Abdução', dbField: 'abducao' },
            { label: 'Adução', dbField: 'aducao' },
            { label: 'Rotação Interna', dbField: 'rotacao_interna' },
            { label: 'Rotação Externa', dbField: 'rotacao_externa' },
        ]
    },
    {
        title: 'Joelho',
        dbPrefix: 'joelho',
        fields: [
            { label: 'Flexão', dbField: 'flexao' },
            { label: 'Extensão', dbField: 'extensao' },
        ]
    },
    {
        title: 'Tornozelo',
        dbPrefix: 'tornozelo',
        fields: [
            { label: 'Dorsiflexão', dbField: 'dorsiflexao' },
            { label: 'Plantiflexão', dbField: 'plantiflexao' },
        ]
    }
];

export const MuscleStrengthForm: React.FC<MuscleStrengthFormProps> = ({ onBack, onSave, patientName, color }) => {
    const [openSections, setOpenSections] = useState<string[]>(['Ombro']);
    const [localData, setLocalData] = useState<any>({
        data_avaliacao: new Date().toISOString().split('T')[0]
    });
    const [isSaving, setIsSaving] = useState(false);

    const toggleSection = (title: string) => {
        setOpenSections(prev =>
            prev.includes(title)
                ? prev.filter(t => t !== title)
                : [...prev, title]
        );
    };

    const handleInputChange = (section: any, field: any, side: string, value: string) => {
        // Construct keys for DB columns
        // Format: prefix_field_d or prefix_field_e
        // Side 'd' for Direito, 'e' for Esquerdo

        const suffix = side === 'Direito' ? 'd' : 'e';
        const key = `${section.dbPrefix}_${field.dbField}_${suffix}`;

        setLocalData((prev: any) => ({ ...prev, [key]: value }));
    };

    const getValue = (section: any, field: any, side: string) => {
        const suffix = side === 'Direito' ? 'd' : 'e';
        const key = `${section.dbPrefix}_${field.dbField}_${suffix}`;
        return localData[key] || '';
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await onSave(localData);
        } catch (error) {
            console.error(error);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="animate-fadeIn pb-10">
            <div className="flex items-center gap-4 mb-6">
                <button
                    onClick={onBack}
                    className="text-gray-500 hover:text-gray-700 font-medium flex items-center gap-2"
                >
                    ← Voltar
                </button>
                <div className="flex-1 text-center">
                    <h3 className="text-xl font-bold text-gray-800">Teste de Força Muscular</h3>
                </div>
                <div className="w-20"></div>
            </div>

            <div className="flex justify-center mb-8">
                <div className="flex flex-col items-center">
                    <label className="text-gray-600 text-sm font-medium mb-1">Data da Avaliação</label>
                    <div className="relative">
                        <input
                            type="date"
                            className="pl-3 pr-3 py-2 border border-gray-300 rounded-lg text-gray-700 focus:outline-none focus:ring-2 focus:ring-opacity-50"
                            style={{ focusRingColor: color }}
                            value={localData.data_avaliacao || ''}
                            onChange={(e) => setLocalData({ ...localData, data_avaliacao: e.target.value })}
                        />
                    </div>
                </div>
            </div>

            <div className="space-y-4 max-w-4xl mx-auto">
                {MUSCLE_STRENGTH_SECTIONS.map((section) => (
                    <div key={section.title} className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
                        <button
                            onClick={() => toggleSection(section.title)}
                            className="w-full px-6 py-4 flex items-center justify-between bg-white hover:bg-gray-50 transition-colors"
                        >
                            <h4 className="font-bold text-gray-800">{section.title}</h4>
                            {openSections.includes(section.title) ? (
                                <ChevronUp size={20} className="text-gray-400" />
                            ) : (
                                <ChevronDown size={20} className="text-gray-400" />
                            )}
                        </button>

                        {openSections.includes(section.title) && (
                            <div className="px-6 pb-6 pt-2 border-t border-gray-100">
                                {/* Header Row */}
                                <div className="flex items-center justify-end mb-2 text-xs font-bold text-gray-500 uppercase tracking-wider">
                                    <div className="w-24 text-center mr-4">Direito</div>
                                    <div className="w-24 text-center">Esquerdo</div>
                                </div>

                                <div className="space-y-3">
                                    {section.fields.map((field) => (
                                        <div key={field.label} className="flex items-center justify-between group hover:bg-gray-50 p-2 rounded-lg transition-colors">
                                            <span className="text-gray-700 font-medium text-sm flex-1">{field.label}</span>

                                            <div className="flex items-center">
                                                {/* Right Side */}
                                                <div className="flex items-center mr-4">
                                                    <select
                                                        className="w-24 h-10 border border-gray-300 rounded-lg text-center focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-all font-medium bg-white"
                                                        style={{
                                                            borderColor: getValue(section, field, 'Direito') ? color : '#e5e7eb'
                                                        }}
                                                        value={getValue(section, field, 'Direito')}
                                                        onChange={(e) => handleInputChange(section, field, 'Direito', e.target.value)}
                                                    >
                                                        <option value="">Direito</option>
                                                        {MUSCLE_STRENGTH_GRADES.map(grade => (
                                                            <option key={grade.value} value={grade.value}>{grade.label}</option>
                                                        ))}
                                                    </select>
                                                </div>

                                                {/* Left Side */}
                                                <div className="flex items-center">
                                                    <select
                                                        className="w-24 h-10 border border-gray-300 rounded-lg text-center focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-all font-medium bg-white"
                                                        style={{
                                                            borderColor: getValue(section, field, 'Esquerdo') ? color : '#e5e7eb'
                                                        }}
                                                        value={getValue(section, field, 'Esquerdo')}
                                                        onChange={(e) => handleInputChange(section, field, 'Esquerdo', e.target.value)}
                                                    >
                                                        <option value="">Esquerdo</option>
                                                        {MUSCLE_STRENGTH_GRADES.map(grade => (
                                                            <option key={grade.value} value={grade.value}>{grade.label}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {/* Legend */}
            <div className="max-w-4xl mx-auto mt-8 bg-gray-50 p-6 rounded-lg border border-gray-100 text-sm text-gray-600">
                <h4 className="font-bold text-gray-800 mb-2">Legenda</h4>
                <div className="space-y-1">
                    <p><strong className="text-gray-900">Grau 0:</strong> Ausência de contração.</p>
                    <p><strong className="text-gray-900">Grau 1:</strong> Há uma leve contração porém incapaz de produzir movimento.</p>
                    <p><strong className="text-gray-900">Grau 2:</strong> Há movimento somente na ausência da gravidade.</p>
                    <p><strong className="text-gray-900">Grau 3:</strong> Consegue realizar movimento vencendo a gravidade.</p>
                    <p><strong className="text-gray-900">Grau 4:</strong> Consegue realizar movimento vencendo a gravidade e também uma resistência externa.</p>
                    <p><strong className="text-gray-900">Grau 5:</strong> Consegue realizar movimento superando uma resistência maior que o músculo bom.</p>
                </div>
            </div>

            <div className="pt-6 flex justify-end max-w-4xl mx-auto">
                <button
                    className="text-white px-8 py-3 rounded-lg font-bold hover:brightness-110 transition-all shadow-md active:scale-95 flex items-center gap-2"
                    style={{ backgroundColor: color }}
                    onClick={handleSave}
                    disabled={isSaving}
                >
                    {isSaving ? (
                        <>
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                            Salvando...
                        </>
                    ) : 'Salvar Dados'}
                </button>
            </div>
        </div>
    );
};
