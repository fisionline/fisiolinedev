import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface PerimetryFormProps {
    onBack: () => void;
    onSave: (data: any) => Promise<void>;
    patientName: string;
    color: string;
}

export const PERIMETRY_SECTIONS = [
    {
        title: 'Membro Superior',
        type: 'limbs_sup',
        dbPrefix: 'sup',
        fields: [
            { label: 'Prega Axilar', dbField: 'prega_axilar' },
            { label: '15 cm', dbField: 'arm_15' },
            { label: '10 cm', dbField: 'arm_10' },
            { label: '5 cm', dbField: 'arm_5' },
            { label: 'Cotovelo', dbField: 'cotovelo' },
            { label: '5 cm', dbField: 'forearm_5' },
            { label: '10 cm', dbField: 'forearm_10' },
            { label: '15 cm', dbField: 'forearm_15' },
            { label: 'Punho', dbField: 'punho' },
        ]
    },
    {
        title: 'Tronco',
        type: 'trunk',
        dbPrefix: 'tronco',
        fields: [
            { label: 'Nível Axilar', dbField: 'axilar' },
            { label: 'Nível Mamilar (homens) / Nível Apêndice Xifóide (mulheres)', dbField: 'mamilar' },
            { label: 'Nível Umbilical', dbField: 'umbilical' },
        ]
    },
    {
        title: 'Membros Inferiores',
        type: 'limbs_inf',
        dbPrefix: 'inf',
        fields: [
            { label: '30 cm', dbField: 'thigh_30' },
            { label: '25 cm', dbField: 'thigh_25' },
            { label: '20 cm', dbField: 'thigh_20' },
            { label: '15 cm', dbField: 'thigh_15' },
            { label: '10 cm', dbField: 'thigh_10' },
            { label: '5 cm', dbField: 'thigh_5' },
            { label: 'Borda Sup. Patela', dbField: 'patella_sup' },
            { label: 'Borda Inf. Patela', dbField: 'patella_inf' },
            { label: '5 cm', dbField: 'leg_5' },
            { label: '10 cm', dbField: 'leg_10' },
            { label: '15 cm', dbField: 'leg_15' },
            { label: '20 cm', dbField: 'leg_20' },
            { label: '25 cm', dbField: 'leg_25' },
            { label: '30 cm', dbField: 'leg_30' },
        ]
    }
];

export const PerimetryForm: React.FC<PerimetryFormProps> = ({ onBack, onSave, patientName, color }) => {
    const [openSections, setOpenSections] = useState<string[]>(['Membro Superior', 'Tronco', 'Membros Inferiores']);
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

    const handleInputChange = (section: any, field: any, variant: string, value: string) => {
        // Construct keys matching DB columns
        // limbs_sup/inf: prefix_field_d or prefix_field_e
        // trunk: prefix_field_insp, prefix_field_norm, prefix_field_exp

        let key = '';
        const prefix = section.dbPrefix;

        if (section.type === 'trunk') {
            key = `${prefix}_${field.dbField}_${variant}`; // variant = insp, norm, exp
        } else {
            key = `${prefix}_${field.dbField}_${variant}`; // variant = d, e
        }

        setLocalData((prev: any) => ({ ...prev, [key]: value }));
    };

    const getValue = (section: any, field: any, variant: string) => {
        let key = '';
        const prefix = section.dbPrefix;

        if (section.type === 'trunk') {
            key = `${prefix}_${field.dbField}_${variant}`;
        } else {
            key = `${prefix}_${field.dbField}_${variant}`;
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
        <div className="animate-fadeIn pb-10">
            <div className="flex items-center gap-4 mb-6">
                <button
                    onClick={onBack}
                    className="text-gray-500 hover:text-gray-700 font-medium flex items-center gap-2"
                >
                    ← Voltar
                </button>
                <div className="flex-1 text-center">
                    <h3 className="text-xl font-bold text-gray-800">Perimetria</h3>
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
                {PERIMETRY_SECTIONS.map((section) => (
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
                                    {section.type === 'trunk' ? (
                                        <>
                                            <div className="w-24 text-center mr-4">Per Max Insp</div>
                                            <div className="w-24 text-center mr-4">Per Normal</div>
                                            <div className="w-24 text-center">Per Max Exp</div>
                                        </>
                                    ) : (
                                        <>
                                            <div className="w-28 text-center mr-6">Direito</div>
                                            <div className="w-28 text-center">Esquerdo</div>
                                        </>
                                    )}
                                </div>

                                <div className="space-y-3">
                                    {section.fields.map((field) => (
                                        <div key={field.label} className="flex items-center justify-between group hover:bg-gray-50 p-2 rounded-lg transition-colors">
                                            <span className="text-gray-700 font-medium text-sm flex-1">{field.label}</span>

                                            <div className="flex items-center">

                                                {section.type === 'trunk' ? (
                                                    // TRUNK INPUTS (Insp, Norm, Exp)
                                                    <>
                                                        {['insp', 'norm', 'exp'].map((variant) => (
                                                            <div key={variant} className={`flex items-center ${variant !== 'exp' ? 'mr-4' : ''}`}>
                                                                <input
                                                                    type="text"
                                                                    className="w-20 h-10 border border-gray-300 rounded-lg text-center focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-all font-medium"
                                                                    style={{
                                                                        borderColor: getValue(section, field, variant) ? color : '#e5e7eb'
                                                                    }}
                                                                    value={getValue(section, field, variant)}
                                                                    onChange={(e) => handleInputChange(section, field, variant, e.target.value)}
                                                                />
                                                                <span className="ml-1 text-gray-400">cm</span>
                                                            </div>
                                                        ))}
                                                    </>
                                                ) : (
                                                    // LIMBS INPUTS (Right, Left)
                                                    <>
                                                        {['d', 'e'].map((side) => (
                                                            <div key={side} className={`flex items-center ${side === 'd' ? 'mr-6' : ''}`}>
                                                                <input
                                                                    type="text"
                                                                    className="w-24 h-10 border border-gray-300 rounded-lg text-center focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-all font-medium"
                                                                    style={{
                                                                        borderColor: getValue(section, field, side) ? color : '#e5e7eb'
                                                                    }}
                                                                    value={getValue(section, field, side)}
                                                                    onChange={(e) => handleInputChange(section, field, side, e.target.value)}
                                                                />
                                                                <span className="ml-1 text-gray-400">cm</span>
                                                            </div>
                                                        ))}
                                                    </>
                                                )}

                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                ))}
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
        </div >
    );
};
