import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface RespiratoryAssessmentFormProps {
    onBack: () => void;
    onSave: (data: any) => Promise<void>;
    patientName: string;
    color: string;
}

const scale0to10 = Array.from({ length: 11 }, (_, i) => i);
const scale1to10 = Array.from({ length: 10 }, (_, i) => i + 1);

export const RespiratoryAssessmentForm: React.FC<RespiratoryAssessmentFormProps> = ({ onBack, onSave, patientName, color }) => {
    const [localData, setLocalData] = useState<any>({
        data_avaliacao: new Date().toISOString().split('T')[0]
    });
    const [isSaving, setIsSaving] = useState(false);
    const [openSection, setOpenSection] = useState<string | null>('exame_fisico');

    const handleInputChange = (field: string, value: any) => {
        setLocalData((prev: any) => ({ ...prev, [field]: value }));
    };

    const toggleSection = (section: string) => {
        setOpenSection(openSection === section ? null : section);
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await onSave(localData);
        } catch (error) {
            console.error(error);
            alert('Erro ao salvar avaliação respiratória.');
        } finally {
            setIsSaving(false);
        }
    };

    const SectionHeader = ({ id, title }: { id: string, title: string }) => (
        <button
            onClick={() => toggleSection(id)}
            className="w-full flex justify-between items-center bg-gray-50 p-4 rounded-lg mb-2 hover:bg-gray-100 transition-colors border border-gray-200"
        >
            <h4 className="font-bold text-gray-800">{title}</h4>
            {openSection === id ? <ChevronUp size={20} className="text-gray-500" /> : <ChevronDown size={20} className="text-gray-500" />}
        </button>
    );

    const RadioGroup = ({ label, field, options, layout = 'vertical' }: { label?: string, field: string, options: string[], layout?: 'vertical' | 'horizontal' }) => (
        <div className="mb-4">
            {label && <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>}
            <div className={`space-y-2 ${layout === 'horizontal' ? 'flex gap-4 space-y-0 flex-wrap' : ''}`}>
                {options.map((option) => (
                    <label key={option} className="flex items-center gap-2 cursor-pointer">
                        <input
                            type="radio"
                            name={field}
                            value={option}
                            checked={localData[field] === option}
                            onChange={() => handleInputChange(field, option)}
                            className="text-purple-600 focus:ring-purple-500"
                        />
                        <span className="text-gray-700 text-sm">{option}</span>
                    </label>
                ))}
            </div>
        </div>
    );

    const NumericScale = ({ label, field, min = 0, max = 10, descriptions }: { label: string, field: string, min?: number, max?: number, descriptions?: { [key: number]: string } }) => (
        <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
            <div className="flex flex-wrap gap-1">
                {Array.from({ length: max - min + 1 }, (_, i) => i + min).map((val) => (
                    <button
                        key={val}
                        onClick={() => handleInputChange(field, val)}
                        className={`w-10 h-10 rounded border text-sm font-bold transition-all ${localData[field] === val
                            ? 'bg-purple-600 text-white border-purple-600'
                            : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                            }`}
                        style={{ backgroundColor: localData[field] === val ? color : undefined, borderColor: localData[field] === val ? color : undefined }}
                    >
                        {val}
                    </button>
                ))}
            </div>
            {descriptions && (
                <div className="flex justify-between text-xs text-gray-500 mt-1 px-1">
                    <span>{descriptions[min]}</span>
                    <span>{descriptions[max]}</span>
                </div>
            )}
        </div>
    );

    const ActivitiesScale = ({ title, prefix }: { title: string, prefix: string }) => {
        const activities = [
            { label: 'Escovar os cabelos', suffix: '_escovar_cabelos' },
            { label: 'Levantar os braços acima da cabeça', suffix: '_levantar_bracos' },
            { label: 'Tomar banho', suffix: '_tomar_banho' },
            { label: 'Lavar os cabelos', suffix: '_lavar_cabelos' },
            { label: 'Vestir camisa', suffix: '_vestir_camisa' },
            { label: 'Preparar lanche', suffix: '_preparar_lanche' },
            { label: 'Andar em plano inclinado', suffix: '_andar_plano' },
            { label: 'Subir 3 degraus', suffix: '_subir_degraus' },
            { label: 'Andar 3 metros', suffix: '_andar_3m' },
            { label: 'Andar em terrenos acidentados', suffix: '_andar_terrenos' },
        ];

        return (
            <div className="mb-6">
                <h5 className="font-bold text-gray-700 mb-4">{title}</h5>
                <div className="space-y-4">
                    {activities.map((act) => (
                        <div key={act.suffix} className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center border-b border-gray-100 pb-2">
                            <span className="text-sm text-gray-600">{act.label}</span>
                            <div className="flex gap-1 overflow-x-auto pb-1">
                                {scale0to10.map((val) => (
                                    <button
                                        key={val}
                                        onClick={() => handleInputChange(prefix + act.suffix, val)}
                                        className={`min-w-[30px] h-[30px] rounded border text-xs font-medium transition-colors ${localData[prefix + act.suffix] === val
                                            ? 'text-white'
                                            : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'
                                            }`}
                                        style={{ backgroundColor: localData[prefix + act.suffix] === val ? color : undefined }}
                                    >
                                        {val}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    return (
        <div className="animate-fadeIn max-w-4xl mx-auto pb-10">
            <div className="flex items-center gap-4 mb-6">
                <button onClick={onBack} className="text-gray-500 hover:text-gray-700 font-medium flex items-center gap-2">
                    ← Voltar
                </button>
                <div className="flex-1 text-center">
                    <h3 className="text-xl font-bold text-gray-800">Avaliação Respiratória</h3>
                </div>
                <div className="w-20"></div>
            </div>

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

            {/* Exame Físico */}
            <SectionHeader id="exame_fisico" title="Exame Físico Torácico" />
            {openSection === 'exame_fisico' && (
                <div className="bg-white p-6 rounded-b-lg border-x border-b border-gray-200 shadow-sm mb-4 animate-slideDown">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Tórax</label>
                            <input type="text" className="w-full border rounded p-2" onChange={(e) => handleInputChange('tipo_torax', e.target.value)} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Padrão Respiratório</label>
                            <input type="text" className="w-full border rounded p-2" onChange={(e) => handleInputChange('padrao_respiratorio', e.target.value)} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Ritmo Respiratório</label>
                            <input type="text" className="w-full border rounded p-2" onChange={(e) => handleInputChange('ritmo_respiratorio', e.target.value)} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Expansibilidade</label>
                            <input type="text" className="w-full border rounded p-2" onChange={(e) => handleInputChange('expansibilidade', e.target.value)} />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Cirtometria</label>
                            <input type="text" className="w-full border rounded p-2" onChange={(e) => handleInputChange('cirtometria_expansibilidade', e.target.value)} />
                        </div>
                    </div>

                    <div className="mt-6 border-t pt-4">
                        <RadioGroup label="Tosse" field="tosse" options={['Eficaz', 'Ineficaz', 'Produtiva', 'Não Produtiva']} />
                    </div>

                    <div className="mt-4">
                        <h5 className="font-semibold text-gray-700 mb-2">Expectoração</h5>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="text-xs text-gray-500">Quantidade</label>
                                <input type="text" className="w-full border rounded p-2" onChange={(e) => handleInputChange('expectoracao_quantidade', e.target.value)} />
                            </div>
                            <div>
                                <label className="text-xs text-gray-500">Viscosidade</label>
                                <input type="text" className="w-full border rounded p-2" onChange={(e) => handleInputChange('expectoracao_viscosidade', e.target.value)} />
                            </div>
                            <div>
                                <label className="text-xs text-gray-500">Aspecto</label>
                                <RadioGroup field="expectoracao_aspecto" options={['Purulenta', 'Mucopurulenta', 'Serosa']} layout="horizontal" />
                            </div>
                        </div>
                    </div>

                    <div className="mt-6">
                        <h5 className="font-semibold text-gray-700 mb-2">Ausculta Pulmonar</h5>
                        <textarea className="w-full border rounded p-2" rows={3} onChange={(e) => handleInputChange('ausculta_pulmonar', e.target.value)}></textarea>
                    </div>
                </div>
            )}

            {/* Testes Específicos */}
            <SectionHeader id="testes_especificos" title="Testes Específicos e Medidas" />
            {openSection === 'testes_especificos' && (
                <div className="bg-white p-6 rounded-b-lg border-x border-b border-gray-200 shadow-sm mb-4 animate-slideDown">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                        <div>
                            <label className="text-sm text-gray-600 block mb-1">Idade</label>
                            <input type="number" className="w-full border rounded p-2" onChange={(e) => handleInputChange('idade', e.target.value)} />
                        </div>
                        <div>
                            <label className="text-sm text-gray-600 block mb-1">Sexo</label>
                            <select className="w-full border rounded p-2" onChange={(e) => handleInputChange('sexo', e.target.value)}>
                                <option value="">Selecione</option>
                                <option value="Masculino">Masculino</option>
                                <option value="Feminino">Feminino</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-sm text-gray-600 block mb-1">Peso (kg)</label>
                            <input type="number" className="w-full border rounded p-2" onChange={(e) => handleInputChange('peso', e.target.value)} />
                        </div>
                        <div>
                            <label className="text-sm text-gray-600 block mb-1">Altura (cm)</label>
                            <input type="number" className="w-full border rounded p-2" onChange={(e) => handleInputChange('altura', e.target.value)} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                        <div>
                            <label className="text-sm font-bold text-gray-700 block mb-1">Pimáx</label>
                            <input type="number" className="w-full border rounded p-2" onChange={(e) => handleInputChange('pimax', e.target.value)} />
                        </div>
                        <div>
                            <label className="text-sm font-bold text-gray-700 block mb-1">Pemáx</label>
                            <input type="number" className="w-full border rounded p-2" onChange={(e) => handleInputChange('pemax', e.target.value)} />
                        </div>
                    </div>

                    <div className="mb-6">
                        <label className="text-sm font-bold text-gray-700 block mb-1">Resistência Musc. Resp. (Tempo limite)</label>
                        <input type="text" className="w-full border rounded p-2" onChange={(e) => handleInputChange('resistencia_musc_tempo', e.target.value)} />
                    </div>

                    <h5 className="font-bold text-gray-700 mb-2">Dinamometria (Preensão Palmar)</h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        <div>
                            <label className="text-sm text-gray-600 block mb-1">Braço Dominante</label>
                            <input type="number" className="w-full border rounded p-2" onChange={(e) => handleInputChange('dinamometria_braco_dominante', e.target.value)} />
                        </div>
                        <div>
                            <label className="text-sm text-gray-600 block mb-1">Braço Não Dominante</label>
                            <input type="number" className="w-full border rounded p-2" onChange={(e) => handleInputChange('dinamometria_braco_nao_dominante', e.target.value)} />
                        </div>
                    </div>

                    <div className="mb-6">
                        <label className="text-sm font-bold text-gray-700 block mb-1">Avaliação 1RM - Força Predita</label>
                        <input type="number" className="w-full border rounded p-2" onChange={(e) => handleInputChange('aval_1rm_forca_predita', e.target.value)} />
                    </div>

                    <div>
                        <label className="text-sm font-bold text-gray-700 block mb-1">Endurance Muscular</label>
                        <textarea className="w-full border rounded p-2" rows={3} onChange={(e) => handleInputChange('endurance_muscular', e.target.value)}></textarea>
                    </div>
                </div>
            )}

            {/* Pós-Covid */}
            <SectionHeader id="pos_covid" title="Estado Funcional Pós-Covid-19" />
            {openSection === 'pos_covid' && (
                <div className="bg-white p-6 rounded-b-lg border-x border-b border-gray-200 shadow-sm mb-4 animate-slideDown">
                    <p className="text-sm text-gray-500 mb-4 italic">Utilize o fluxograma abaixo para definir o grau.</p>
                    <div className="flex justify-center mb-6">
                        <img
                            src="https://083c1c1a8c55f266138253f05031e294.cdn.bubble.io/cdn-cgi/image/w=1024,h=1024,f=auto,dpr=0.5,fit=contain/f1634323811367x975411822470992000/ESCALA%20COVID%20%281%29.png"
                            alt="Escala de Estado Funcional Pós-COVID-19"
                            className="max-w-full h-auto rounded-lg shadow-sm border border-gray-100"
                        />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Grau Atual</label>
                            <select className="w-full border rounded p-2" onChange={(e) => handleInputChange('pos_covid_grau_atual', e.target.value)}>
                                <option value="">Selecione</option>
                                <option value="0">Grau 0</option>
                                <option value="1">Grau 1</option>
                                <option value="2">Grau 2</option>
                                <option value="3">Grau 3</option>
                                <option value="4">Grau 4</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Grau Anterior (Opcional)</label>
                            <select className="w-full border rounded p-2" onChange={(e) => handleInputChange('pos_covid_grau_anterior', e.target.value)}>
                                <option value="">Selecione</option>
                                <option value="0">Grau 0</option>
                                <option value="1">Grau 1</option>
                                <option value="2">Grau 2</option>
                                <option value="3">Grau 3</option>
                                <option value="4">Grau 4</option>
                            </select>
                        </div>
                    </div>
                </div>
            )}

            {/* PFSDQ */}
            <SectionHeader id="pfsdq" title="PFSDQ - Falta de Ar e Atividades" />
            {openSection === 'pfsdq' && (
                <div className="bg-white p-6 rounded-b-lg border-x border-b border-gray-200 shadow-sm mb-4 animate-slideDown">
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Você já sentiu falta de ar?</label>
                        <select className="w-full border rounded p-2" onChange={(e) => handleInputChange('pfsdq_falta_ar', e.target.value)}>
                            <option value="">Selecione</option>
                            <option value="Sim">Sim</option>
                            <option value="Não">Não</option>
                        </select>
                    </div>
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Quantas vezes por mês você sente falta de ar grave a muito grave?</label>
                        <input type="text" className="w-full border rounded p-2" onChange={(e) => handleInputChange('pfsdq_vezes_mes_grave', e.target.value)} />
                    </div>
                    <div className="space-y-4">
                        <p className="font-semibold text-gray-700 mt-4 border-b pb-1">Escala 0-10 (0 = Nenhuma falta de ar, 10 = Falta de ar muito grave)</p>
                        <NumericScale label="Como se sentiu na maioria dos dias no ano passado?" field="pfsdq_maioria_dias_ano" />
                        <NumericScale label="Como se sente hoje?" field="pfsdq_hoje" />
                        <NumericScale label="Como se sente na maioria das atividades do dia-a-dia?" field="pfsdq_maioria_atividades" />
                    </div>
                </div>
            )}

            {/* Avaliação da Dispneia */}
            <SectionHeader id="dispneia" title="Avaliação da Dispnéia (Atividades)" />
            {openSection === 'dispneia' && (
                <div className="bg-white p-6 rounded-b-lg border-x border-b border-gray-200 shadow-sm mb-4 animate-slideDown">
                    <ActivitiesScale title="Classifique a falta de ar (0-10)" prefix="dispneia" />
                </div>
            )}

            {/* Avaliação da Fadiga */}
            <SectionHeader id="fadiga" title="Avaliação da Fadiga (Geral e Atividades)" />
            {openSection === 'fadiga' && (
                <div className="bg-white p-6 rounded-b-lg border-x border-b border-gray-200 shadow-sm mb-4 animate-slideDown">
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Você já se sentiu cansado ou esgotado?</label>
                        <select className="w-full border rounded p-2" onChange={(e) => handleInputChange('fadiga_sentiu_cansado', e.target.value)}>
                            <option value="">Selecione</option>
                            <option value="Sim">Sim</option>
                            <option value="Não">Não</option>
                        </select>
                    </div>
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Quantas vezes por mês você sente cansaço grave a muito grave?</label>
                        <input type="text" className="w-full border rounded p-2" onChange={(e) => handleInputChange('fadiga_vezes_mes_grave', e.target.value)} />
                    </div>
                    <div className="space-y-4">
                        <p className="font-semibold text-gray-700 mt-4 border-b pb-1">Escala 0-10 (0 = Sem cansaço, 10 = Cansaço muito grave)</p>
                        <NumericScale label="Como se sentiu na maioria dos dias no ano passado?" field="fadiga_maioria_dias_ano" />
                        <NumericScale label="Como se sente hoje?" field="fadiga_hoje" />
                        <NumericScale label="Como se sente na maioria das atividades do dia-a-dia?" field="fadiga_maioria_atividades" />
                    </div>

                    <div className="mt-8 pt-4 border-t">
                        <ActivitiesScale title="Grau de Fadiga por Atividade (0-10)" prefix="fadiga_grau" />
                    </div>

                    <div className="mt-8 pt-4 border-t">
                        <ActivitiesScale title="Mudança nas Atividades (0 = Não mudou, 10 = Não faz mais)" prefix="mudanca" />
                    </div>
                </div>
            )}

            {/* Escala de Piper */}
            <SectionHeader id="piper" title="Escala de Fadiga de Piper" />
            {openSection === 'piper' && (
                <div className="bg-white p-6 rounded-b-lg border-x border-b border-gray-200 shadow-sm mb-4 animate-slideDown">
                    <RadioGroup label="Há quanto tempo você sente fadiga?" field="piper_tempo_sentindo" options={['Minutos', 'Horas', 'Dias', 'Semanas', 'Meses', 'Outro']} layout="horizontal" />

                    <h5 className="font-bold text-gray-700 mt-6 mb-4">Dimensões da Fadiga (0-10)</h5>
                    <NumericScale label="Quanto estresse a fadiga causa?" field="piper_estresse_causa" />
                    <NumericScale label="Interfere no trabalho/escola?" field="piper_interfere_trabalho" />
                    <NumericScale label="Interfere com amigos?" field="piper_interfere_amigos" />
                    <NumericScale label="Interfere na atividade sexual?" field="piper_interfere_sexual" />
                    <NumericScale label="Interfere em atividades que gosta?" field="piper_interfere_lazer" />
                    <NumericScale label="Intensidade/Severidade agora?" field="piper_intensidade" />

                    <h5 className="font-bold text-gray-700 mt-6 mb-4">Características (Semântica Diferencial)</h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                        <NumericScale label="Agradável (0) - Desagradável (10)" field="piper_agradavel" min={0} max={10} descriptions={{ 0: 'Agradável', 10: 'Desagradável' }} />
                        <NumericScale label="Aceitável (0) - Inaceitável (10)" field="piper_aceitavel" descriptions={{ 0: 'Aceitável', 10: 'Inaceitável' }} />
                        <NumericScale label="Protetora (0) - Destruidora (10)" field="piper_protetora" descriptions={{ 0: 'Protetora', 10: 'Destruidora' }} />
                        <NumericScale label="Positiva (0) - Negativa (10)" field="piper_positiva" descriptions={{ 0: 'Positiva', 10: 'Negativa' }} />
                        <NumericScale label="Normal (0) - Anormal (10)" field="piper_normal" descriptions={{ 0: 'Normal', 10: 'Anormal' }} />
                        <NumericScale label="Forte (0) - Fraco (10)" field="piper_forte" descriptions={{ 0: 'Forte', 10: 'Fraco' }} />
                        <NumericScale label="Acordado (0) - Sonolento (10)" field="piper_acordado" descriptions={{ 0: 'Acordado', 10: 'Sonolento' }} />
                        <NumericScale label="Com vida (0) - Apático (10)" field="piper_com_vida" descriptions={{ 0: 'Com vida', 10: 'Apático' }} />
                        <NumericScale label="Com vigor (0) - Cansado (10)" field="piper_com_vigor" descriptions={{ 0: 'Com vigor', 10: 'Cansado' }} />
                        <NumericScale label="Com energia (0) - Sem energia (10)" field="piper_com_energia" descriptions={{ 0: 'Com energia', 10: 'Sem energia' }} />
                        <NumericScale label="Paciente (0) - Impaciente (10)" field="piper_paciente" descriptions={{ 0: 'Paciente', 10: 'Impaciente' }} />
                        <NumericScale label="Relaxado (0) - Tenso (10)" field="piper_relaxado" descriptions={{ 0: 'Relaxado', 10: 'Tenso' }} />
                        <NumericScale label="Feliz (0) - Deprimido (10)" field="piper_feliz" descriptions={{ 0: 'Feliz', 10: 'Deprimido' }} />
                        <NumericScale label="Capaz de concentrar (0) - Incapaz (10)" field="piper_capaz_concentrar" descriptions={{ 0: 'Concentra', 10: 'Incapaz' }} />
                        <NumericScale label="Capaz de lembrar (0) - Incapaz (10)" field="piper_capaz_lembrar" descriptions={{ 0: 'Lembra', 10: 'Incapaz' }} />
                        <NumericScale label="Pensar com clareza (0) - Confuso (10)" field="piper_capaz_pensar" descriptions={{ 0: 'Claro', 10: 'Confuso' }} />
                    </div>

                    <div className="mt-6">
                        <label className="block text-sm font-medium text-gray-700 mb-2">De modo geral, o que contribui ou causa a sua fadiga?</label>
                        <textarea className="w-full border rounded p-2" rows={3} onChange={(e) => handleInputChange('piper_causas_contribuem', e.target.value)}></textarea>
                    </div>
                    <div className="mt-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Algo mais que gostaria de dizer?</label>
                        <textarea className="w-full border rounded p-2" rows={3} onChange={(e) => handleInputChange('piper_algo_mais', e.target.value)}></textarea>
                    </div>
                </div>
            )}


            <div className="pt-8 flex justify-between">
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
