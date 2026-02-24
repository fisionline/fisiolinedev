import React, { useState } from 'react';

interface PainInventoryFormProps {
    onBack: () => void;
    onSave: (data: any) => Promise<void>;
    patientName: string;
    color: string;
}

const scale0to10 = Array.from({ length: 11 }, (_, i) => i);

export const PainInventoryForm: React.FC<PainInventoryFormProps> = ({ onBack, onSave, patientName, color }) => {
    const [localData, setLocalData] = useState<any>({
        data_avaliacao: new Date().toISOString().split('T')[0],
        dor_diferente_hoje: 'Não'
    });
    const [isSaving, setIsSaving] = useState(false);

    const handleInputChange = (field: string, value: any) => {
        setLocalData((prev: any) => ({ ...prev, [field]: value }));
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await onSave(localData);
        } catch (error) {
            console.error(error);
            alert('Erro ao salvar inventário de dor.');
        } finally {
            setIsSaving(false);
        }
    };

    const ScaleInput = ({ label, field, minLabel = "Sem Dor", maxLabel = "Pior Dor Possível", description }: { label: string, field: string, minLabel?: string, maxLabel?: string, description?: string }) => (
        <div className="mb-6 bg-white p-4 rounded-lg shadow-sm border border-gray-100">
            <label className="block text-sm font-semibold text-gray-800 mb-2">{label}</label>
            {description && <p className="text-xs text-gray-500 mb-3 italic">{description}</p>}

            <div className="flex flex-wrap gap-1 justify-center md:justify-start">
                {scale0to10.map((val) => (
                    <button
                        key={val}
                        onClick={() => handleInputChange(field, val)}
                        className={`w-10 h-10 rounded-lg text-sm font-bold transition-all shadow-sm ${localData[field] === val
                            ? 'text-white'
                            : 'bg-gray-50 text-gray-600 hover:bg-gray-200'
                            }`}
                        style={{
                            backgroundColor: localData[field] === val
                                ? (val <= 3 ? '#22c55e' : val <= 7 ? '#eab308' : '#ef4444') // Green, Yellow, Red logic
                                : undefined
                        }}
                    >
                        {val}
                    </button>
                ))}
            </div>
            <div className="flex justify-between text-xs text-gray-500 mt-2 px-1">
                <span>{minLabel}</span>
                <span>{maxLabel}</span>
            </div>
        </div>
    );

    return (
        <div className="animate-fadeIn max-w-4xl mx-auto pb-10">
            {/* Header */}
            <div className="flex items-center gap-4 mb-6">
                <button onClick={onBack} className="text-gray-500 hover:text-gray-700 font-medium flex items-center gap-2">
                    ← Voltar
                </button>
                <div className="flex-1 text-center">
                    <h3 className="text-xl font-bold text-gray-800">Inventário Breve de Dor</h3>
                </div>
                <div className="w-20"></div>
            </div>

            {/* Date */}
            <div className="flex justify-center mb-8">
                <div className="flex flex-col items-center">
                    <label className="text-gray-600 text-sm font-medium mb-1">Data da Avaliação</label>
                    <input
                        type="date"
                        className="pl-3 pr-3 py-2 border border-gray-300 rounded-lg text-gray-700 focus:outline-none focus:ring-2 focus:ring-opacity-50"
                        value={localData.data_avaliacao || ''}
                        onChange={(e) => handleInputChange('data_avaliacao', e.target.value)}
                    />
                </div>
            </div>

            {/* Section 1: Initial Question & Body Map */}
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-6">
                <div className="mb-6">
                    <p className="text-gray-700 font-medium mb-2">
                        Durante a vida, a maioria das pessoas apresenta dor de vez em quando (dor de cabeça, dor de dente, etc.).
                        Você teve hoje, dor diferente dessas?
                    </p>
                    <div className="flex gap-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="radio"
                                name="dor_diferente_hoje"
                                value="Sim"
                                checked={localData.dor_diferente_hoje === 'Sim'}
                                onChange={() => handleInputChange('dor_diferente_hoje', 'Sim')}
                                className="text-purple-600"
                            />
                            Sim
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="radio"
                                name="dor_diferente_hoje"
                                value="Não"
                                checked={localData.dor_diferente_hoje === 'Não'}
                                onChange={() => handleInputChange('dor_diferente_hoje', 'Não')}
                                className="text-purple-600"
                            />
                            Não
                        </label>
                    </div>
                </div>

                <div className="mb-6">
                    <p className="text-gray-700 font-medium mb-4">
                        Indique no diagrama as áreas onde você sente dor e onde a dor é mais intensa.
                    </p>

                    <div className="flex justify-center mb-6">
                        <img
                            src="https://083c1c1a8c55f266138253f05031e294.cdn.bubble.io/cdn-cgi/image/w=768,h=853,f=auto,dpr=0.5,fit=contain/f1634896196451x104265080096210830/Mapa-da-dor.png"
                            alt="Mapa da Dor"
                            className="max-w-[400px] w-full h-auto rounded-lg border border-gray-100"
                        />
                    </div>

                    <label className="block text-sm font-medium text-gray-700 mb-2">Descrição das áreas (digite os números correspondentes ou descreva):</label>
                    <textarea
                        className="w-full border border-gray-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-purple-200"
                        rows={3}
                        placeholder="Ex: 5, 18, 32..."
                        onChange={(e) => handleInputChange('areas_dor', e.target.value)}
                    ></textarea>
                </div>
            </div>

            {/* Section 2: Pain Intensity */}
            <div className="mb-8">
                <h4 className="font-bold text-gray-700 mb-4 px-2 border-l-4 border-purple-500">Intensidade da Dor</h4>

                <ScaleInput
                    label="Dor mais fraca nas últimas 24 horas"
                    field="dor_mais_fraca"
                />
                <ScaleInput
                    label="Média da dor"
                    field="media_dor"
                />
                <ScaleInput
                    label="Dor agora (neste momento)"
                    field="dor_agora"
                />
            </div>

            {/* Section 3: Treatments */}
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-8">
                <h4 className="font-bold text-gray-700 mb-4">Tratamentos e Alívio</h4>

                <div className="mb-6">
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Quais tratamentos ou medicações você está recebendo para dor?</label>
                    <textarea
                        className="w-full border border-gray-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-purple-200"
                        rows={3}
                        onChange={(e) => handleInputChange('tratamentos_medicacoes', e.target.value)}
                    ></textarea>
                </div>

                <ScaleInput
                    label="Nas últimas 24 horas, qual o alívio proporcionado pelos tratamentos?"
                    field="melhora_tratamentos"
                    minLabel="0% (Nenhum alívio)"
                    maxLabel="100% (Alívio completo)"
                    description="Selecione o número que melhor descreve a porcentagem de alívio (0 = 0%, 10 = 100%)."
                />
            </div>

            {/* Section 4: Interference */}
            <div className="mb-8">
                <h4 className="font-bold text-gray-700 mb-4 px-2 border-l-4 border-purple-500">Interferência na Vida Diária</h4>
                <p className="text-gray-500 mb-4 text-sm px-2">Selecione o número que melhor descreve como a dor interferiu nestes aspectos nas últimas 24 horas (0 = Não interferiu, 10 = Interferiu completamente).</p>

                <ScaleInput label="Atividade geral" field="interferencia_atividade_geral" minLabel="Não interferiu" maxLabel="Interferiu compl." />
                <ScaleInput label="Humor" field="interferencia_humor" minLabel="Não interferiu" maxLabel="Interferiu compl." />
                <ScaleInput label="Habilidade de caminhar" field="interferencia_caminhar" minLabel="Não interferiu" maxLabel="Interferiu compl." />
                <ScaleInput label="Trabalho normal" field="interferencia_trabalho" minLabel="Não interferiu" maxLabel="Interferiu compl." />
                <ScaleInput label="Relacionamento com outras pessoas" field="interferencia_relacionamentos" minLabel="Não interferiu" maxLabel="Interferiu compl." />
                <ScaleInput label="Sono" field="interferencia_sono" minLabel="Não interferiu" maxLabel="Interferiu compl." />
                <ScaleInput label="Habilidade de apreciar a vida" field="interferencia_apreciar_vida" minLabel="Não interferiu" maxLabel="Interferiu compl." />
            </div>

            {/* Actions */}
            <div className="pt-4 flex justify-between">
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
                    ) : 'Adicionar Avaliação'}
                </button>
            </div>
        </div>
    );
};
