import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Calendar } from 'lucide-react';

interface GoniometryFormProps {
    onBack: () => void;
    onSave: (data: any) => Promise<void>;
    patientName: string;
    color: string;
}

export const GONIOMETRY_SECTIONS = [
    {
        title: 'Coluna Cervical',
        type: 'spine',
        dbPrefix: 'coluna_cervical',
        fields: [
            { label: 'Flexão', normal: '0° - 65°', dbField: 'flexao' },
            { label: 'Extensão', normal: '0° - 50°', dbField: 'extensao' },
            { label: 'Flexão lateral Direita', normal: '0° - 40°', dbField: 'flexao_lateral_d' },
            { label: 'Flexão lateral Esquerda', normal: '0° - 40°', dbField: 'flexao_lateral_e' },
            { label: 'Rotação Direita', normal: '0° - 55°', dbField: 'rotacao_d' },
            { label: 'Rotação Esquerda', normal: '0° - 55°', dbField: 'rotacao_e' },
        ]
    },
    {
        title: 'Coluna Lombar',
        type: 'spine',
        dbPrefix: 'coluna_lombar',
        fields: [
            { label: 'Flexão', normal: '0° - 95°', dbField: 'flexao' },
            { label: 'Extensão', normal: '0° - 35°', dbField: 'extensao' },
            { label: 'Flexão lateral Direita', normal: '0° - 40°', dbField: 'flexao_lateral_d' },
            { label: 'Flexão lateral Esquerda', normal: '0° - 40°', dbField: 'flexao_lateral_e' },
            { label: 'Rotação Direita', normal: '0° - 35°', dbField: 'rotacao_d' },
            { label: 'Rotação Esquerda', normal: '0° - 35°', dbField: 'rotacao_e' },
        ]
    },
    {
        title: 'Ombro',
        type: 'limbs',
        dbPrefix: 'ombro',
        fields: [
            { label: 'Flexão', normal: '0° - 180°', dbField: 'flexao' },
            { label: 'Extensão', normal: '0° - 45°', dbField: 'extensao' },
            { label: 'Abdução', normal: '0° - 180°', dbField: 'abducao' },
            { label: 'Adução', normal: '0° - 40°', dbField: 'aducao' },
            { label: 'Rotação Interna', normal: '0° - 90°', dbField: 'rotacao_interna' },
            { label: 'Rotação Externa', normal: '0° - 90°', dbField: 'rotacao_externa' },
        ]
    },
    {
        title: 'Cotovelo',
        type: 'limbs',
        dbPrefix: 'cotovelo',
        fields: [
            { label: 'Flexão', normal: '0° - 145°', dbField: 'flexao' },
            { label: 'Extensão', normal: '145° - 0°', dbField: 'extensao' },
        ]
    },
    {
        title: 'Radioulnar',
        type: 'limbs',
        dbPrefix: 'radioulnar',
        fields: [
            { label: 'Pronação', normal: '0° - 90°', dbField: 'pronacao' },
            { label: 'Supinação', normal: '0° - 90°', dbField: 'supinacao' },
        ]
    },
    {
        title: 'Punho',
        type: 'limbs',
        dbPrefix: 'punho',
        fields: [
            { label: 'Flexão', normal: '0° - 90°', dbField: 'flexao' },
            { label: 'Extensão', normal: '0° - 70°', dbField: 'extensao' },
            { label: 'Desv. Ulnar', normal: '0° - 45°', dbField: 'desvio_ulnar' },
            { label: 'Desv. Radial', normal: '0° - 20°', dbField: 'desvio_radial' },
        ]
    },
    {
        title: 'Carpometacárpica do polegar',
        type: 'limbs',
        dbPrefix: 'carpometacarpica_polegar',
        fields: [
            { label: 'Flexão', normal: '0° - 15°', dbField: 'flexao' },
            { label: 'Extensão', normal: '0° - 70°', dbField: 'extensao' },
            { label: 'Abdução', normal: '0° - 70°', dbField: 'abducao' },
        ]
    },
    {
        title: 'Metacarpofalangeana',
        type: 'limbs',
        dbPrefix: 'metacarpofalangeana',
        fields: [
            { label: 'Flexão', normal: '0° - 90°', dbField: 'flexao' },
            { label: 'Extensão', normal: '0° - 30°', dbField: 'extensao' },
            { label: 'Abdução', normal: '0° - 20°', dbField: 'abducao' },
            { label: 'Adução', normal: '0° - 20°', dbField: 'aducao' },
        ]
    },
    {
        title: 'Interfalângicas proximais',
        type: 'limbs',
        dbPrefix: 'interfalangicas_proximais',
        fields: [
            { label: 'Flexão', normal: '0° - 110°', dbField: 'flexao' },
            { label: 'Extensão', normal: '0° - 10°', dbField: 'extensao' }, // Note: Added extensao based on DB schema if present, or verified
        ]
    },
    {
        title: 'Interfalângicas distais',
        type: 'limbs',
        dbPrefix: 'interfalangicas_distais', // This one is tricky, schema has interfalangica_distal and interfalangicas_distais
        // DB Schema has: interfalangica_distal_flexao, interfalangica_distal_flexao_int_polegar, interfalangicas_distais_extensao_int_polegar
        // Need careful mapping here.
        fields: [
            // Mapping based on DB schema created earlier
            { label: 'Flexão', normal: '0° - 90°', dbField: 'flexao', dbPrefixOverride: 'interfalangica_distal' },
            { label: 'Flexão Int. do polegar', normal: '0° - 80°', dbField: 'flexao_int_polegar', dbPrefixOverride: 'interfalangica_distal' },
            { label: 'Extensão Int. do polegar', normal: '0° - 20°', dbField: 'extensao_int_polegar' },
            { label: 'Extensão Int. 2 ao 5 dedo', normal: '0° - 10°', dbField: 'extensao_int_2_5' },
        ]
    },
    {
        title: 'Quadril',
        type: 'limbs',
        dbPrefix: 'quadril',
        fields: [
            { label: 'Flexão', normal: '0° - 125°', dbField: 'flexao' },
            { label: 'Extensão', normal: '0° - 10°', dbField: 'extensao' },
            { label: 'Abdução', normal: '0° - 45°', dbField: 'abducao' }, // Fixed normal range
            { label: 'Adução', normal: '0° - 30°', dbField: 'aducao' },
            { label: 'Rotação Medial', normal: '0° - 45°', dbField: 'rotacao_medial' },
            { label: 'Rotação Lateral', normal: '0° - 45°', dbField: 'rotacao_lateral' },
        ]
    },
    {
        title: 'Joelho',
        type: 'limbs',
        dbPrefix: 'joelho',
        fields: [
            { label: 'Flexão', normal: '0° - 140°', dbField: 'flexao' },
            { label: 'Extensão', normal: '140° - 0°', dbField: 'extensao' },
        ]
    },
    {
        title: 'Tornozelo',
        type: 'limbs',
        dbPrefix: 'tornozelo',
        fields: [
            { label: 'Dorsiflexão', normal: '0° - 20°', dbField: 'dorsiflexao' },
            { label: 'Plantiflexão', normal: '0° - 45°', dbField: 'plantiflexao' },
            { label: 'Eversão', normal: '0° - 20°', dbField: 'eversao' },
            { label: 'Inversão', normal: '0° - 40°', dbField: 'inversao' },
        ]
    },
    {
        title: 'Metatarsofalangianas',
        type: 'limbs',
        dbPrefix: 'metatarsofalangianas',
        fields: [
            { label: 'Flexão do hálux', normal: '0° - 45°', dbField: 'flexao_halux' },
            { label: 'Extensão do hálux', normal: '0° - 90°', dbField: 'extensao_halux' },
            { label: 'Flexão do 2º ao 5º dedo', normal: '0° - 40°', dbField: 'flexao_2_5' },
            { label: 'Extensão do 2º ao 5º dedo', normal: '0° - 45°', dbField: 'extensao_2_5' },
        ]
    },
    {
        title: 'Interfalangianas',
        type: 'limbs',
        dbPrefix: 'interfalangianas',
        fields: [
            { label: 'Flexão (I) do hálux', normal: '0° - 90°', dbField: 'flexao_halux' },
            { label: '(IP) do 2º ao 5º dedo', normal: '0° - 35°', dbField: 'ip_2_5' },
            { label: '(ID) do 2º ao 5º dedo', normal: '0° - 60°', dbField: 'id_2_5' },
        ]
    }
];

export const GoniometryForm: React.FC<GoniometryFormProps> = ({ onBack, onSave, patientName, color }) => {
    // Initialize open sections
    const [openSections, setOpenSections] = useState<string[]>(['Coluna Cervical']);
    const [localData, setLocalData] = useState<any>({
        // Default date to today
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
        // Construct keys for internal state, matching DB columns
        // DB Format: prefix_field_d or prefix_field_e or prefix_field (spine)

        let key = '';
        const prefix = field.dbPrefixOverride || section.dbPrefix;

        if (section.type === 'spine') {
            key = `${prefix}_${field.dbField}`;
        } else {
            // Limbs
            const suffix = side === 'Direito' ? 'd' : 'e';
            key = `${prefix}_${field.dbField}_${suffix}`;
        }

        setLocalData((prev: any) => ({ ...prev, [key]: value }));
    };

    const getValue = (section: any, field: any, side: string) => {
        let key = '';
        const prefix = field.dbPrefixOverride || section.dbPrefix;

        if (section.type === 'spine') {
            key = `${prefix}_${field.dbField}`;
        } else {
            const suffix = side === 'Direito' ? 'd' : 'e';
            key = `${prefix}_${field.dbField}_${suffix}`;
        }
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
        <div className="animate-fadeIn">
            <div className="flex items-center gap-4 mb-6">
                <button
                    onClick={onBack}
                    className="text-gray-500 hover:text-gray-700 font-medium flex items-center gap-2"
                >
                    ← Voltar
                </button>
                <div className="flex-1 text-center">
                    <h3 className="text-xl font-bold text-gray-800">Goniometria</h3>
                </div>
                <div className="w-20"></div> {/* Spacer for centering */}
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

            <div className="space-y-4">
                {GONIOMETRY_SECTIONS.map((section) => (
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
                                    {section.type === 'limbs' && (
                                        <>
                                            <div className="w-24 text-center mr-4">Direito</div>
                                            <div className="w-24 text-center mr-8">Esquerdo</div>
                                        </>
                                    )}
                                    <div className="w-24 text-right">Valores Normais</div>
                                </div>

                                <div className="space-y-3">
                                    {section.fields.map((field) => (
                                        <div key={field.label} className="flex items-center justify-between group hover:bg-gray-50 p-2 rounded-lg transition-colors">
                                            <span className="text-gray-700 font-medium text-sm flex-1">{field.label}</span>

                                            <div className="flex items-center">
                                                {/* INPUTS */}
                                                {section.type === 'spine' ? (
                                                    <div className="flex items-center mr-4">
                                                        <input
                                                            type="text"
                                                            className="w-16 h-10 border border-gray-300 rounded-lg text-center focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-all font-medium"
                                                            style={{
                                                                borderColor: getValue(section, field, 'Unico') ? color : '#e5e7eb'
                                                            }}
                                                            value={getValue(section, field, 'Unico')}
                                                            onChange={(e) => handleInputChange(section, field, 'Unico', e.target.value)}
                                                        />
                                                        <span className="ml-1 text-gray-400">°</span>
                                                    </div>
                                                ) : (
                                                    <>
                                                        {/* Right Side */}
                                                        <div className="flex items-center mr-4">
                                                            <input
                                                                type="text"
                                                                className="w-16 h-10 border border-gray-300 rounded-lg text-center focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-all font-medium"
                                                                style={{
                                                                    borderColor: getValue(section, field, 'Direito') ? color : '#e5e7eb'
                                                                }}
                                                                value={getValue(section, field, 'Direito')}
                                                                onChange={(e) => handleInputChange(section, field, 'Direito', e.target.value)}
                                                            />
                                                            <span className="ml-1 text-gray-400">°</span>
                                                        </div>
                                                        {/* Left Side */}
                                                        <div className="flex items-center mr-8">
                                                            <input
                                                                type="text"
                                                                className="w-16 h-10 border border-gray-300 rounded-lg text-center focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-all font-medium"
                                                                style={{
                                                                    borderColor: getValue(section, field, 'Esquerdo') ? color : '#e5e7eb'
                                                                }}
                                                                value={getValue(section, field, 'Esquerdo')}
                                                                onChange={(e) => handleInputChange(section, field, 'Esquerdo', e.target.value)}
                                                            />
                                                            <span className="ml-1 text-gray-400">°</span>
                                                        </div>
                                                    </>
                                                )}

                                                <div className="w-24 text-right text-gray-500 text-sm font-medium">
                                                    {field.normal}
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

            <div className="pt-6 flex justify-end">
                <button
                    className="text-white px-8 py-3 rounded-lg font-bold hover:brightness-110 transition-all shadow-md active:scale-95"
                    style={{ backgroundColor: color }}
                    onClick={handleSave}
                    disabled={isSaving}
                >
                    {isSaving ? 'Salvando...' : 'Salvar Dados'}
                </button>
            </div>
        </div>
    );
};
