import React, { useState } from 'react';
import { Save, ArrowLeft } from 'lucide-react';

interface DermatofunctionalAssessmentFormProps {
    onBack: () => void;
    onSave: (data: any) => Promise<void>;
    patientName: string;
    color: string;
}

export const DermatofunctionalAssessmentForm: React.FC<DermatofunctionalAssessmentFormProps> = ({ onBack, onSave, patientName, color }) => {
    const [localData, setLocalData] = useState<any>({
        data_avaliacao: new Date().toISOString().split('T')[0]
    });
    const [isSaving, setIsSaving] = useState(false);

    const handleInputChange = (field: string, value: any) => {
        setLocalData((prev: any) => ({ ...prev, [field]: value }));
    };

    const handleToggleChange = (field: string, value: boolean) => {
        setLocalData((prev: any) => ({ ...prev, [field]: value }));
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

    const YesNoSection = ({
        number,
        label,
        field,
        subField,
        subLabel = 'Qual?',
        subPlaceholder = 'Descreva o tratamento'
    }: { number: string, label: string, field: string, subField?: string, subLabel?: string, subPlaceholder?: string }) => (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h4 className="font-bold text-gray-800 mb-4 text-sm">{number}. {label}</h4>

            <div className="space-y-3 mb-4">
                <label className="flex items-center gap-3 cursor-pointer">
                    <div className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors ${localData[field] === true ? 'bg-purple-600' : 'bg-gray-200'}`} style={{ backgroundColor: localData[field] === true ? color : undefined }}>
                        <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${localData[field] === true ? 'translate-x-6' : 'translate-x-0'}`}></div>
                    </div>
                    <input
                        type="radio"
                        name={field}
                        className="hidden"
                        checked={localData[field] === true}
                        onChange={() => handleToggleChange(field, true)}
                    />
                    <span className="text-sm text-gray-700">a) Sim</span>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                    <div className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors ${localData[field] === false ? 'bg-purple-600' : 'bg-gray-200'}`} style={{ backgroundColor: localData[field] === false ? color : undefined }}>
                        <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${localData[field] === false ? 'translate-x-6' : 'translate-x-0'}`}></div>
                    </div>
                    <input
                        type="radio"
                        name={field}
                        className="hidden"
                        checked={localData[field] === false}
                        onChange={() => handleToggleChange(field, false)}
                    />
                    <span className="text-sm text-gray-700">b) Não</span>
                </label>
            </div>

            {localData[field] === true && subField && (
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center mt-4 border-t border-gray-50 pt-4 animate-fadeIn">
                    <span className="font-bold text-sm text-gray-700 w-24 shrink-0">{subLabel}</span>
                    <input
                        type="text"
                        placeholder={subPlaceholder}
                        className="w-full p-3 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-purple-100 transition-all outline-none"
                        value={localData[subField] || ''}
                        onChange={(e) => handleInputChange(subField, e.target.value)}
                    />
                </div>
            )}
        </div>
    );

    const RadioGroupSection = ({ number, label, field, options, subLabel, subField }: any) => (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h4 className="font-bold text-gray-800 mb-4 text-sm">{number}. {label}</h4>
            <div className="space-y-3 mb-4">
                {options.map((opt: any, idx: number) => {
                    const optionLabel = typeof opt === 'string' ? opt : opt.label;
                    const optionValue = typeof opt === 'string' ? opt : opt.value;
                    const letters = ['a', 'b', 'c', 'd', 'e'];
                    return (
                        <label key={idx} className="flex items-center gap-3 cursor-pointer">
                            <div className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors ${localData[field] === optionValue ? 'bg-purple-600' : 'bg-gray-200'}`} style={{ backgroundColor: localData[field] === optionValue ? color : undefined }}>
                                <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${localData[field] === optionValue ? 'translate-x-6' : 'translate-x-0'}`}></div>
                            </div>
                            <input
                                type="radio"
                                name={field}
                                className="hidden"
                                checked={localData[field] === optionValue}
                                onChange={() => handleInputChange(field, optionValue)}
                            />
                            <span className="text-sm text-gray-700">{letters[idx]}) {optionLabel}</span>
                        </label>
                    )
                })}
            </div>

            {subField && (
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center mt-4 border-t border-gray-50 pt-4">
                    <span className="font-bold text-sm text-gray-700 w-32 shrink-0">{subLabel}</span>
                    <input
                        type="text"
                        className="w-full p-3 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-purple-100 transition-all outline-none"
                        value={localData[subField] || ''}
                        onChange={(e) => handleInputChange(subField, e.target.value)}
                    />
                </div>
            )}
        </div>
    );

    return (
        <div className="animate-fadeIn max-w-3xl mx-auto pb-10">
            {/* Header */}
            <div className="flex items-center gap-4 mb-6 sticky top-0 bg-white/80 backdrop-blur-md p-4 rounded-xl shadow-sm z-20 border border-gray-100">
                <button onClick={onBack} className="text-gray-500 hover:text-gray-700 font-medium flex items-center gap-2 p-2 rounded-lg hover:bg-gray-100 transition-colors">
                    <ArrowLeft size={20} />
                    Voltar
                </button>
                <div className="flex-1 text-center">
                    <h3 className="text-xl font-bold text-gray-800">AVALIAÇÃO DERMATOFUNCIONAL</h3>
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

            <div className="space-y-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex justify-center">
                    <div className="w-full max-w-xs">
                        <label className="block text-gray-700 text-sm font-bold mb-2 text-center">Data da Avaliação</label>
                        <input
                            type="date"
                            className="w-full p-2 border border-gray-300 rounded-lg text-gray-700 focus:outline-none focus:ring-2 focus:ring-opacity-50 focus:ring-purple-500 text-center"
                            value={localData.data_avaliacao || ''}
                            onChange={(e) => handleInputChange('data_avaliacao', e.target.value)}
                        />
                    </div>
                </div>

                <YesNoSection number="1" label="Está em tratamento médico?" field="tratamento_medico" subField="qual_tratamento_medico" />
                <YesNoSection number="2" label="Antecedentes oncológicos?" field="antecedentes_oncologicos" subField="qual_antecedentes_oncologicos" />
                <YesNoSection number="3" label="Histórico familiar?" field="historico_familiar" subField="qual_historico_familiar" />
                <YesNoSection number="4" label="Toma medicamentos de uso continuo?" field="medicamentos_continuos" subField="qual_medicamentos_continuos" />
                <YesNoSection number="5" label="Alergias?" field="alergias" subField="qual_alergias" />
                <YesNoSection number="6" label="Método Contraceptivo?" field="metodo_contraceptivo" subField="qual_metodo_contraceptivo" />

                <RadioGroupSection number="7" label="Menstruação" field="menstruacao" options={['Regular', 'Irregular', 'Menopausa']} />

                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h4 className="font-bold text-gray-800 mb-4 text-sm">8. É fumante ?</h4>
                    <div className="space-y-3 mb-4">
                        <label className="flex items-center gap-3 cursor-pointer">
                            <div className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors ${localData.fumante === true ? 'bg-purple-600' : 'bg-gray-200'}`} style={{ backgroundColor: localData.fumante === true ? color : undefined }}>
                                <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${localData.fumante === true ? 'translate-x-6' : 'translate-x-0'}`}></div>
                            </div>
                            <input type="radio" className="hidden" checked={localData.fumante === true} onChange={() => handleToggleChange('fumante', true)} />
                            <span className="text-sm text-gray-700">a) Sim</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer">
                            <div className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors ${localData.fumante === false ? 'bg-purple-600' : 'bg-gray-200'}`} style={{ backgroundColor: localData.fumante === false ? color : undefined }}>
                                <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${localData.fumante === false ? 'translate-x-6' : 'translate-x-0'}`}></div>
                            </div>
                            <input type="radio" className="hidden" checked={localData.fumante === false} onChange={() => handleToggleChange('fumante', false)} />
                            <span className="text-sm text-gray-700">b) Não</span>
                        </label>
                    </div>
                    {localData.fumante && (
                        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center mt-4 border-t border-gray-50 pt-4 animate-fadeIn">
                            <span className="font-bold text-sm text-gray-700 w-48 shrink-0">Quantos cigarros por dia?</span>
                            <div className="flex-1">
                                <input
                                    type="text"
                                    placeholder="Descreva o tratamento"
                                    className="w-full p-3 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-purple-100 transition-all outline-none"
                                    value={localData.cigarros_por_dia || ''}
                                    onChange={(e) => handleInputChange('cigarros_por_dia', e.target.value)}
                                />
                            </div>
                        </div>
                    )}
                </div>

                <RadioGroupSection
                    number="9"
                    label="Funcionamento do intestino:"
                    field="funcionamento_intestino"
                    options={['Boa', 'Regular', 'Péssimo']}
                    subLabel="Quantas horas/noite?"
                    subField="obs_intestino"
                />

                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h4 className="font-bold text-gray-800 mb-4 text-sm">10. Qualidade do sono:</h4>
                    <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                        <span className="font-bold text-sm text-gray-700 w-24 shrink-0">Descreva</span>
                        <input
                            type="text"
                            placeholder="Descreva o tratamento"
                            className="w-full p-3 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-purple-100 transition-all outline-none"
                            value={localData.qualidade_sono || ''}
                            onChange={(e) => handleInputChange('qualidade_sono', e.target.value)}
                        />
                    </div>
                </div>

                <RadioGroupSection
                    number="11"
                    label="Ingestão de água:"
                    field="ingestao_agua"
                    options={['Boa', 'Regular', 'Péssimo']}
                    subLabel="Quantos litros/dia?"
                    subField="litros_dia"
                />

                <YesNoSection number="12" label="Faz alguma dieta ou restrição alimentar?" field="dieta_restricao" subField="qual_tratamento_12" />
                <YesNoSection number="13" label="Já fez tratamentos estéticos?" field="tratamentos_esteticos" subField="qual_tratamento_13" />

                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h4 className="font-bold text-gray-800 mb-4 text-sm">14. Quais produtos usa no rosto?</h4>
                    <div className="flex flex-col sm:flex-row gap-4 items-start">
                        <span className="font-bold text-sm text-gray-700 w-24 shrink-0 pt-2">Descreva</span>
                        <textarea
                            placeholder="Descreva o tratamento"
                            className="w-full p-3 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-purple-100 transition-all outline-none resize-none h-24"
                            value={localData.produtos_uso_rosto || ''}
                            onChange={(e) => handleInputChange('produtos_uso_rosto', e.target.value)}
                        />
                    </div>
                </div>

                <YesNoSection number="15" label="Já fez alguma cirurgia?" field="cirurgia" subField="qual_tratamento_15" />
                <YesNoSection number="16" label="Comorbidades?" field="comorbidades" subField="qual_tratamento_16" />
                <YesNoSection number="17" label="Tem prótese?" field="protese" subField="qual_tratamento_17" />

                <YesNoSection
                    number="18"
                    label="Tem varizes?"
                    field="varizes"
                    subField="qual_tratamento_18"
                    subLabel="Local?"
                    subPlaceholder="Descreva o local"
                />

                <YesNoSection
                    number="19"
                    label="É gestante?"
                    field="gestante"
                    subField="qual_tratamento_19"
                    subLabel="Quanto semanas?"
                    subPlaceholder="Descreva a gestação"
                />

                <YesNoSection
                    number="20"
                    label="Pratica atividades fìsicas?"
                    field="atividade_fisica"
                    subField="qual_tratamento_20"
                    subLabel="Qual?"
                    subPlaceholder="Descreva a atividades fisicas"
                />

                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h4 className="font-bold text-gray-800 mb-4 text-sm">21. Ingere bebida alcoólica?</h4>
                    <div className="space-y-3 mb-4">
                        <label className="flex items-center gap-3 cursor-pointer">
                            <div className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors ${localData.bebida_alcoolica === true ? 'bg-purple-600' : 'bg-gray-200'}`} style={{ backgroundColor: localData.bebida_alcoolica === true ? color : undefined }}>
                                <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${localData.bebida_alcoolica === true ? 'translate-x-6' : 'translate-x-0'}`}></div>
                            </div>
                            <input type="radio" className="hidden" checked={localData.bebida_alcoolica === true} onChange={() => handleToggleChange('bebida_alcoolica', true)} />
                            <span className="text-sm text-gray-700">a) Sim</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer">
                            <div className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors ${localData.bebida_alcoolica === false ? 'bg-purple-600' : 'bg-gray-200'}`} style={{ backgroundColor: localData.bebida_alcoolica === false ? color : undefined }}>
                                <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${localData.bebida_alcoolica === false ? 'translate-x-6' : 'translate-x-0'}`}></div>
                            </div>
                            <input type="radio" className="hidden" checked={localData.bebida_alcoolica === false} onChange={() => handleToggleChange('bebida_alcoolica', false)} />
                            <span className="text-sm text-gray-700">b) Não</span>
                        </label>
                    </div>

                    {localData.bebida_alcoolica && (
                        <div className="mt-4 border-t border-gray-50 pt-4 animate-fadeIn">
                            <span className="font-bold text-sm text-gray-700 block mb-2">Caso Sim?</span>
                            <div className="space-y-2">
                                {['1-2x/dia', '3-4x/semana'].map(opt => (
                                    <label key={opt} className="flex items-center gap-3 cursor-pointer">
                                        <div className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors ${localData.frequencia_alcool === opt ? 'bg-purple-600' : 'bg-gray-200'}`} style={{ backgroundColor: localData.frequencia_alcool === opt ? color : undefined }}>
                                            <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${localData.frequencia_alcool === opt ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                        </div>
                                        <input type="radio" className="hidden" checked={localData.frequencia_alcool === opt} onChange={() => handleInputChange('frequencia_alcool', opt)} />
                                        <span className="text-sm text-gray-700">{opt}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    )}
                </div>


            </div>

            <div className="flex justify-end mt-8">
                <button
                    className="text-white px-8 py-3 rounded-lg font-bold hover:brightness-110 transition-all shadow-md active:scale-95 flex items-center gap-2"
                    style={{ backgroundColor: color }}
                    onClick={handleSave}
                    disabled={isSaving}
                >
                    {isSaving ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> : <Save size={18} />}
                    <span>Salvar alterações</span>
                </button>
            </div>
        </div>
    );
};
