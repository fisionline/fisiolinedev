import React, { useState } from 'react';

interface ReflexesFormProps {
    onBack: () => void;
    onSave: (data: any) => Promise<void>;
    patientName: string;
    color: string;
}

const REFLEX_OPTIONS = [
    { value: 'N', label: 'N', tooltip: 'Normal: normorreflexia' },
    { value: 'D', label: 'D', tooltip: 'Diminuído: hiporreflexia' },
    { value: 'SR', label: 'SR', tooltip: 'Sem reflexo: ausente' },
    { value: 'A', label: 'A', tooltip: 'Aumentado: hiperrreflexia' },
];

const REFLEXES_LIST = [
    { label: 'Bicipital', dbField: 'bicipital' },
    { label: 'Tricipital', dbField: 'tricipital' },
    { label: 'Estilorradial', dbField: 'estilorradial' },
    { label: 'Cubitopronador', dbField: 'cubitopronador' },
    { label: 'Patelar', dbField: 'patelar' },
    { label: 'Aquileu', dbField: 'aquileu' },
    { label: 'Adutor', dbField: 'adutor' },
];

export const ReflexesForm: React.FC<ReflexesFormProps> = ({ onBack, onSave, patientName, color }) => {
    const [localData, setLocalData] = useState<any>({
        data_avaliacao: new Date().toISOString().split('T')[0]
    });
    const [isSaving, setIsSaving] = useState(false);

    const handleOptionChange = (dbField: string, side: 'd' | 'e', value: string) => {
        const key = `${dbField}_${side}`;
        setLocalData((prev: any) => ({ ...prev, [key]: value }));
    };

    const getValue = (dbField: string, side: 'd' | 'e') => {
        const key = `${dbField}_${side}`;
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
                    <h3 className="text-xl font-bold text-gray-800">Reflexos Profundos</h3>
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

            <div className="bg-white rounded-lg border border-gray-200 shadow-sm max-w-4xl mx-auto p-6">
                <h4 className="font-bold text-gray-800 mb-6">Reflexos Profundos</h4>

                <div className="grid grid-cols-[1fr,auto,auto] gap-x-12 gap-y-6 items-center">
                    {/* Header */}
                    <div className="flex justify-end col-start-2 text-sm font-bold text-gray-500 mb-2">Direito</div>
                    <div className="flex justify-start col-start-3 text-sm font-bold text-gray-500 mb-2">Esquerdo</div>

                    {REFLEXES_LIST.map((reflex) => (
                        <React.Fragment key={reflex.dbField}>
                            <div className="text-gray-700 font-medium">{reflex.label}</div>

                            {/* Right Side Options */}
                            <div className="flex items-center gap-3">
                                {REFLEX_OPTIONS.map((opt) => (
                                    <label key={`d-${reflex.dbField}-${opt.value}`} className="flex items-center gap-1 cursor-pointer">
                                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${getValue(reflex.dbField, 'd') === opt.value
                                                ? 'border-transparent'
                                                : 'border-gray-300'
                                            }`}
                                            style={{ backgroundColor: getValue(reflex.dbField, 'd') === opt.value ? color : 'transparent' }}
                                        >
                                            {getValue(reflex.dbField, 'd') === opt.value && (
                                                <div className="w-2 h-2 rounded-full bg-white" />
                                            )}
                                        </div>
                                        <input
                                            type="radio"
                                            name={`${reflex.dbField}_d`}
                                            value={opt.value}
                                            checked={getValue(reflex.dbField, 'd') === opt.value}
                                            onChange={() => handleOptionChange(reflex.dbField, 'd', opt.value)}
                                            className="sr-only"
                                        />
                                        <span className="text-sm text-gray-600" title={opt.tooltip}>{opt.label}</span>
                                    </label>
                                ))}
                            </div>

                            {/* Left Side Options */}
                            <div className="flex items-center gap-3">
                                {REFLEX_OPTIONS.map((opt) => (
                                    <label key={`e-${reflex.dbField}-${opt.value}`} className="flex items-center gap-1 cursor-pointer">
                                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${getValue(reflex.dbField, 'e') === opt.value
                                                ? 'border-transparent'
                                                : 'border-gray-300'
                                            }`}
                                            style={{ backgroundColor: getValue(reflex.dbField, 'e') === opt.value ? color : 'transparent' }}
                                        >
                                            {getValue(reflex.dbField, 'e') === opt.value && (
                                                <div className="w-2 h-2 rounded-full bg-white" />
                                            )}
                                        </div>
                                        <input
                                            type="radio"
                                            name={`${reflex.dbField}_e`}
                                            value={opt.value}
                                            checked={getValue(reflex.dbField, 'e') === opt.value}
                                            onChange={() => handleOptionChange(reflex.dbField, 'e', opt.value)}
                                            className="sr-only"
                                        />
                                        <span className="text-sm text-gray-600" title={opt.tooltip}>{opt.label}</span>
                                    </label>
                                ))}
                            </div>
                        </React.Fragment>
                    ))}
                </div>

                {/* Legend */}
                <div className="mt-10 pt-6 border-t border-gray-100 text-center text-sm text-gray-600">
                    <p>
                        Legenda:
                        <strong className="text-gray-800 ml-1">(N)</strong> - Normal: normorreflexia  -
                        <strong className="text-gray-800 ml-1">(D)</strong> - Diminuído: hiporreflexia  -
                        <strong className="text-gray-800 ml-1">(SR)</strong> - Sem reflexo: ausente  -
                        <strong className="text-gray-800 ml-1">(A)</strong> - Aumentado: hiperrreflexia
                    </p>
                </div>
            </div>

            <div className="pt-6 flex justify-between max-w-4xl mx-auto">
                <button
                    onClick={onBack}
                    className="px-8 py-3 rounded-lg font-bold border border-purple-600 text-purple-600 hover:bg-purple-50 transition-colors"
                >
                    Cancelar
                </button>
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
                    ) : 'Adicionar'}
                </button>
            </div>
        </div>
    );
};
