import React, { useState } from 'react';
import { Save, ArrowLeft, Info } from 'lucide-react';

interface PhysiotherapyAssessmentFormProps {
    onBack: () => void;
    onSave: (data: any) => Promise<void>;
    patientName: string;
    color: string;
}

export const PhysiotherapyAssessmentForm: React.FC<PhysiotherapyAssessmentFormProps> = ({ onBack, onSave, patientName, color }) => {
    const [localData, setLocalData] = useState<any>({
        data_avaliacao: new Date().toISOString().split('T')[0],
        intensidade_dor: 0
    });
    const [isSaving, setIsSaving] = useState(false);

    const handleInputChange = (field: string, value: any) => {
        setLocalData((prev: any) => ({ ...prev, [field]: value }));
    };

    const handleToggleChange = (field: string) => {
        setLocalData((prev: any) => ({ ...prev, [field]: !prev[field] }));
    };

    const handleSave = async () => {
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

    const ToggleField = ({ label, field, subField, subPlaceholder }: { label: string, field: string, subField?: string, subPlaceholder?: string }) => (
        <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
                <span className="text-gray-700 font-medium text-sm mr-2">{label}</span>
                <button
                    onClick={() => handleToggleChange(field)}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 hover:opacity-90 ${localData[field] ? 'bg-purple-600' : 'bg-gray-200'}`}
                    style={{ backgroundColor: localData[field] ? color : undefined }}
                >
                    <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${localData[field] ? 'translate-x-6' : 'translate-x-1'}`}
                    />
                </button>
            </div>
            {localData[field] && subField && (
                <input
                    type="text"
                    placeholder={subPlaceholder}
                    className="w-full mt-1 p-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
                    value={localData[subField] || ''}
                    onChange={(e) => handleInputChange(subField, e.target.value)}
                />
            )}
        </div>
    );

    const CheckboxField = ({ label, field }: { label: string, field: string }) => (
        <label className="flex items-center gap-2 mb-2 cursor-pointer group">
            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${localData[field] ? 'bg-purple-600 border-purple-600' : 'bg-white border-gray-300 group-hover:border-purple-400'}`} style={{ backgroundColor: localData[field] ? color : undefined, borderColor: localData[field] ? color : undefined }}>
                {localData[field] && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
            </div>
            <span className="text-gray-700 text-sm">{label}</span>
            <input
                type="checkbox"
                className="hidden"
                checked={localData[field] || false}
                onChange={() => handleToggleChange(field)}
            />
        </label>
    );

    return (
        <div className="animate-fadeIn max-w-5xl mx-auto pb-10">
            {/* Header */}
            <div className="flex items-center gap-4 mb-6 sticky top-0 bg-white/80 backdrop-blur-md p-4 rounded-xl shadow-sm z-20 border border-gray-100">
                <button onClick={onBack} className="text-gray-500 hover:text-gray-700 font-medium flex items-center gap-2 p-2 rounded-lg hover:bg-gray-100 transition-colors">
                    <ArrowLeft size={20} />
                    Voltar
                </button>
                <div className="flex-1 text-center">
                    <h3 className="text-xl font-bold text-gray-800">Avaliação Fisioterapêutica (Dr. Plínio Magalhães)</h3>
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 px-2">
                {/* Column 1: Anamnese Checks */}
                <div className="space-y-6">
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <h4 className="font-bold text-gray-800 mb-4 border-b pb-2 flex items-center gap-2">
                            <Info size={16} className="text-purple-500" />
                            Anamnese
                        </h4>

                        <div className="mb-4">
                            <label className="block text-gray-700 text-sm font-bold mb-2">Data da Avaliação</label>
                            <input
                                type="date"
                                className="w-full p-2 border border-gray-300 rounded-lg text-gray-700 focus:outline-none focus:ring-2 focus:ring-opacity-50 focus:ring-purple-500"
                                value={localData.data_avaliacao || ''}
                                onChange={(e) => handleInputChange('data_avaliacao', e.target.value)}
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                            <ToggleField label="Tem Epilepsia?" field="tem_epilepsia" />
                            <ToggleField label="Está Grávida?" field="esta_gravida" />

                            <ToggleField label="Problema Cardíaco?" field="tem_problema_cardiaco" />
                            <ToggleField label="Período Menstrual?" field="periodo_menstrual" />

                            <ToggleField label="Hipertensão/Hipotensão?" field="tem_hipertensao" />
                            <ToggleField label="Nódulo ou Cisto?" field="nodulo_cisto" />

                            <ToggleField label="Prob. Urogenitais?" field="problemas_urogenitais" />
                            <ToggleField label="Asma Brônquica?" field="tem_asma" />

                            <ToggleField label="Tem Diabetes?" field="tem_diabetes" />
                            <ToggleField label="Teve/Tem Câncer?" field="tem_cancer" />

                            <ToggleField label="Usa Insulina?" field="usa_insulina" />
                            <ToggleField label="Processo Inflamatório?" field="processo_inflamatorio" />

                            <ToggleField label="Tem Trombose?" field="tem_trombose" />
                            <ToggleField label="Alteração Cutânea?" field="alteracao_cutanea" />

                            <ToggleField label="Tem Flebite?" field="tem_flebite" />
                            <ToggleField label="Algum tipo de alergia?" field="alergia" />

                            <ToggleField label="Hipertireoidismo?" field="tem_hipertireoidismo" />
                            <ToggleField label="Cirurgia?" field="cirurgia" />

                            <div className="col-span-1 sm:col-span-2">
                                <ToggleField label="Afirma Hipo?" field="afirma_hipo" subField="afirma_onde" subPlaceholder="Onde?" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <h4 className="font-bold text-gray-800 mb-4 border-b pb-2">Dor e Sintomas</h4>

                        <ToggleField label="Apresenta dor?" field="apresenta_dor" />

                        {localData.apresenta_dor && (
                            <div className="bg-gray-50 p-4 rounded-lg border border-gray-100 animate-slideUp">
                                <div className="mb-4">
                                    <label className="block text-gray-700 text-sm font-medium mb-1">Local da Dor</label>
                                    <input
                                        type="text"
                                        placeholder="Descreva onde dói..."
                                        className="w-full p-2 border border-gray-300 rounded text-sm"
                                        value={localData.local_dor || ''}
                                        onChange={(e) => handleInputChange('local_dor', e.target.value)}
                                    />
                                </div>
                                <div className="mb-4">
                                    <label className="block text-gray-700 text-sm font-medium mb-1">
                                        Intensidade (0-10): <span className="font-bold text-purple-600">{localData.intensidade_dor}</span>
                                    </label>
                                    <input
                                        type="range"
                                        min="0"
                                        max="10"
                                        className="w-full accent-purple-600"
                                        value={localData.intensidade_dor || 0}
                                        onChange={(e) => handleInputChange('intensidade_dor', parseInt(e.target.value))}
                                    />
                                </div>

                                <div className="mb-4">
                                    <label className="block text-gray-700 text-sm font-medium mb-2">Horário</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <CheckboxField label="Matutina" field="horario_matutina" />
                                        <CheckboxField label="Vespertina" field="horario_vespertina" />
                                        <CheckboxField label="Noturna" field="horario_noturna" />
                                        <CheckboxField label="Sem horário fixo" field="horario_sem_fixo" />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-gray-700 text-sm font-medium mb-2">Estágio</label>
                                    <div className="grid grid-cols-1 gap-1">
                                        <CheckboxField label="Aguda (1-4 semanas)" field="estagio_aguda" />
                                        <CheckboxField label="Subaguda (5-12 semanas)" field="estagio_subaguda" />
                                        <CheckboxField label="Crônica (> 12 semanas)" field="estagio_cronica" />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Column 2: Factors & History */}
                <div className="space-y-6">
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <h4 className="font-bold text-gray-800 mb-4 border-b pb-2">Fatores Agravantes e Atenuantes</h4>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div>
                                <h5 className="font-semibold text-red-500 text-sm mb-3">Fatores de Piora</h5>
                                <div className="space-y-1">
                                    <CheckboxField label="Esforço físico" field="piora_esforco_fisico" />
                                    <CheckboxField label="Repouso prolongado" field="piora_repouso_prolongado" />
                                    <CheckboxField label="Posição em pé" field="piora_posicao_em_pe" />
                                    <CheckboxField label="Posição sentada" field="piora_posicao_sentada" />
                                    <CheckboxField label="Deambulação" field="piora_deambulacao" />
                                    <CheckboxField label="Tensão Emocional" field="piora_tensao_emocional" />
                                    <CheckboxField label="Esporte" field="piora_esporte" />
                                    <CheckboxField label="Movimento" field="piora_movimento" />
                                    <textarea
                                        placeholder="Outro (especifique)..."
                                        className="w-full mt-2 p-2 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-red-200 h-20 resize-none header-input"
                                        value={localData.piora_outro || ''}
                                        onChange={(e) => handleInputChange('piora_outro', e.target.value)}
                                    />
                                </div>
                            </div>

                            <div>
                                <h5 className="font-semibold text-green-600 text-sm mb-3">Fatores que Aliviam</h5>
                                <div className="space-y-1">
                                    <CheckboxField label="Repouso" field="melhora_repouso" />
                                    <CheckboxField label="Calor local" field="melhora_calor_local" />
                                    <CheckboxField label="Fisioterapia" field="melhora_fisioterapia" />
                                    <CheckboxField label="Medicação" field="melhora_medicacao" />
                                    <CheckboxField label="Movimento" field="melhora_movimento" />
                                    <CheckboxField label="Exercício/alongamento" field="melhora_exercicio_alongamento" />
                                    <textarea
                                        placeholder="Outro (especifique)..."
                                        className="w-full mt-2 p-2 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-green-200 h-20 resize-none header-input"
                                        value={localData.melhora_outro || ''}
                                        onChange={(e) => handleInputChange('melhora_outro', e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <h4 className="font-bold text-gray-800 mb-4 border-b pb-2">Histórico e Hábitos</h4>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
                            <div className="col-span-1 md:col-span-2 mb-4">
                                <ToggleField label="Pratica Atividade Física?" field="pratica_atividade_fisica" />
                                <div className="mt-2">
                                    <label className="block text-gray-700 text-sm font-medium mb-1">Como é sua alimentação?</label>
                                    <textarea
                                        className="w-full p-2 border border-gray-300 rounded-lg text-sm"
                                        rows={2}
                                        value={localData.alimentacao || ''}
                                        onChange={(e) => handleInputChange('alimentacao', e.target.value)}
                                    />
                                </div>
                            </div>

                            <ToggleField label="Tem Reumatismo?" field="tem_reumatismo" />
                            <ToggleField label="Já teve fratura?" field="ja_apresentou_fratura" />
                            <ToggleField label="Toma medicação?" field="toma_medicacao" />
                            <ToggleField label="Luxação/Entorse?" field="luxacao_entorse" />
                            <ToggleField label="Disfunção Orgânica?" field="disfuncao_organica" />
                            <ToggleField label="Prob. Osteo-articular?" field="problema_oste_articular" />
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <h4 className="font-bold text-gray-800 mb-4 border-b pb-2">Social e Físico</h4>

                        <div className="mb-4">
                            <label className="block text-gray-700 text-sm font-medium mb-2">Relacionamento Familiar</label>
                            <div className="flex gap-4">
                                {['Bom', 'Regular', 'Difícil'].map(opt => (
                                    <label key={`fam-${opt}`} className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="relacionamento_familiar"
                                            checked={localData.relacionamento_familiar === opt}
                                            onChange={() => handleInputChange('relacionamento_familiar', opt)}
                                            className="text-purple-600 focus:ring-purple-500"
                                        />
                                        <span className="text-sm text-gray-600">{opt}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="mb-4">
                            <label className="block text-gray-700 text-sm font-medium mb-2">Relacionamento no Trabalho</label>
                            <div className="flex gap-4">
                                {['Bom', 'Regular', 'Difícil'].map(opt => (
                                    <label key={`trab-${opt}`} className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="relacionamento_trabalho"
                                            checked={localData.relacionamento_trabalho === opt}
                                            onChange={() => handleInputChange('relacionamento_trabalho', opt)}
                                            className="text-purple-600 focus:ring-purple-500"
                                        />
                                        <span className="text-sm text-gray-600">{opt}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="mt-6 border-t pt-4">
                            <ToggleField
                                label="Grupos Musculares (Encurtamento)?"
                                field="grupos_musculares_encurtamento"
                                subField="qual_encurtamento"
                                subPlaceholder="Qual(ais)?"
                            />
                        </div>

                        <div className="mt-6 border-t pt-4">
                            <label className="block text-gray-700 text-sm font-medium mb-2">Qual o procedimento aplicado?</label>
                            <textarea
                                className="w-full p-2 border border-gray-300 rounded-lg text-sm h-24"
                                placeholder="Descreva o procedimento..."
                                value={localData.procedimento_aplicado || ''}
                                onChange={(e) => handleInputChange('procedimento_aplicado', e.target.value)}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
