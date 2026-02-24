import React, { useState } from 'react';

interface PosturalAssessmentFormProps {
    onBack: () => void;
    onSave: (data: any) => Promise<void>;
    patientName: string;
    color: string;
}

interface RadioGroupProps {
    label?: string;
    field: string;
    options: string[];
    layout?: 'vertical' | 'horizontal';
    value: string;
    onChange: (field: string, value: string) => void;
    color: string;
}

const RadioGroup: React.FC<RadioGroupProps> = ({ label, field, options, layout = 'vertical', value, onChange, color }) => (
    <div className="mb-4">
        {label && <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>}
        <div className={`space-y-2 ${layout === 'horizontal' ? 'flex gap-4 space-y-0 flex-wrap' : ''}`}>
            {options.map((option) => (
                <label key={option} className="flex items-center gap-2 cursor-pointer">
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${value === option ? 'border-transparent' : 'border-gray-300'
                        }`}
                        style={{ backgroundColor: value === option ? color : 'transparent' }}
                    >
                        {value === option && <div className="w-2 h-2 rounded-full bg-white" />}
                    </div>
                    <input
                        type="radio"
                        name={field}
                        value={option}
                        checked={value === option}
                        onChange={() => onChange(field, option)}
                        className="sr-only"
                    />
                    <span className="text-gray-600 text-sm">{option}</span>
                </label>
            ))}
        </div>
    </div>
);

const Section = ({ title, children }: { title: string, children: React.ReactNode }) => (
    <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6 shadow-sm">
        <h4 className="text-lg font-bold text-gray-800 mb-6 border-b pb-2">{title}</h4>
        {children}
    </div>
);

const Row = ({ children }: { children: React.ReactNode }) => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 mb-4">
        {children}
    </div>
);

export const PosturalAssessmentForm: React.FC<PosturalAssessmentFormProps> = ({ onBack, onSave, patientName, color }) => {
    const [localData, setLocalData] = useState<any>({
        data_avaliacao: new Date().toISOString().split('T')[0]
    });
    const [isSaving, setIsSaving] = useState(false);

    const handleOptionChange = (field: string, value: string) => {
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

    const renderRadioGroup = (label: string | undefined, field: string, options: string[], layout: 'vertical' | 'horizontal' = 'vertical') => (
        <RadioGroup
            label={label}
            field={field}
            options={options}
            layout={layout}
            value={localData[field]}
            onChange={handleOptionChange}
            color={color}
        />
    );

    return (
        <div className="animate-fadeIn pb-10 max-w-5xl mx-auto">
            <div className="flex items-center gap-4 mb-6">
                <button onClick={onBack} className="text-gray-500 hover:text-gray-700 font-medium flex items-center gap-2">
                    ← Voltar
                </button>
                <div className="flex-1 text-center">
                    <h3 className="text-xl font-bold text-gray-800">Avaliação Postural</h3>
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
                        onChange={(e) => setLocalData({ ...localData, data_avaliacao: e.target.value })}
                    />
                </div>
            </div>

            <Section title="Vista Anterior">
                {renderRadioGroup("Cabeça", "va_cabeca", ['Linha média', 'Rodada para direita', 'Rodada para esquerda', 'Fletida para direita', 'Fletida para esquerda'])}

                <h5 className="font-semibold text-gray-700 mb-3 mt-4">Ombros</h5>
                <Row>
                    {renderRadioGroup("Direito", "va_ombro_d", ['Alinhado', 'Elevado', 'Deprimido'])}
                    {renderRadioGroup("Esquerdo", "va_ombro_e", ['Alinhado', 'Elevado', 'Deprimido'])}
                </Row>

                <h5 className="font-semibold text-gray-700 mb-3 mt-4">Clavículas</h5>
                <Row>
                    {renderRadioGroup("Direita", "va_clavicula_d", ['Alinhada', 'Verticalizada (>20º)', 'Horizontalizada (<20º)'])}
                    {renderRadioGroup("Esquerda", "va_clavicula_e", ['Alinhada', 'Verticalizada (>20º)', 'Horizontalizada (<20º)'])}
                </Row>

                {renderRadioGroup("Tórax", "va_torax", ['Normal', 'Peito de pombo', 'Em tonel'])}

                <h5 className="font-semibold text-gray-700 mb-3 mt-4">Braços</h5>
                <Row>
                    {renderRadioGroup("Direito", "va_braco_d", ['Neutro', 'Pronado', 'Supinado'])}
                    {renderRadioGroup("Esquerdo", "va_braco_e", ['Neutro', 'Pronado', 'Supinado'])}
                </Row>

                {renderRadioGroup("Triângulo de Tales", "va_triangulo_tales", ['Simétrico', 'Diminuído à direita', 'Diminuído à esquerda'])}

                {renderRadioGroup("Pelve", "va_pelve", ['Alinhada', 'Rodada anteriormente'])}

                {renderRadioGroup("Espinha Ilíaca Ântero Superior", "va_eias", ['Alinhadas', 'Elevada à direita', 'Elevada à esquerda'])}

                {renderRadioGroup("Massa do Quadríceps", "va_massa_quadriceps", ['Simétrica', 'Assimétrica'])}

                <h5 className="font-semibold text-gray-700 mb-3 mt-4">Patelas</h5>
                <Row>
                    {renderRadioGroup("Direita", "va_patela_d", ['Simétrica', 'Elevada', 'Lateralizada'])}
                    {renderRadioGroup("Esquerda", "va_patela_e", ['Simétrica', 'Elevada', 'Lateralizada'])}
                </Row>

                <h5 className="font-semibold text-gray-700 mb-3 mt-4">Joelhos</h5>
                <Row>
                    {renderRadioGroup("Direito", "va_joelho_d", ['Normal', 'Valgo', 'Varo'])}
                    {renderRadioGroup("Esquerdo", "va_joelho_e", ['Normal', 'Valgo', 'Varo'])}
                </Row>

                <h5 className="font-semibold text-gray-700 mb-3 mt-4">Hálux</h5>
                <Row>
                    {renderRadioGroup("Direito", "va_halux_d", ['Normal', 'Valgo', 'Varo'])}
                    {renderRadioGroup("Esquerdo", "va_halux_e", ['Normal', 'Valgo', 'Varo'])}
                </Row>

                <h5 className="font-semibold text-gray-700 mb-3 mt-4">Pés</h5>
                <Row>
                    {renderRadioGroup("Direito", "va_pe_d", ['Normal', 'Pronado', 'Supinado', 'Arco normal', 'Arco cavo', 'Arco plano', 'Antepé valgo', 'Antepé varo'])}
                    {renderRadioGroup("Esquerdo", "va_pe_e", ['Normal', 'Pronado', 'Supinado', 'Arco normal', 'Arco cavo', 'Arco plano', 'Antepé valgo', 'Antepé varo'])}
                </Row>
            </Section>

            <Section title="Vista Lateral">
                {renderRadioGroup("Cabeça", "vl_cabeca", ['Alinhada', 'Protrusa', 'Retraída'])}
                {renderRadioGroup("Cervical", "vl_cervical", ['Normal', 'Hiperlordose', 'Retificada'])}

                <h5 className="font-semibold text-gray-700 mb-3 mt-4">Ombros</h5>
                <Row>
                    {renderRadioGroup("Direito", "vl_ombro_d", ['Normal', 'Protruso', 'Retruso'])}
                    {renderRadioGroup("Esquerdo", "vl_ombro_e", ['Normal', 'Protruso', 'Retruso'])}
                </Row>

                {renderRadioGroup("Tórax", "vl_torax", ['Normal', 'Hipercifose', 'Retificado'])}
            </Section>

            <Section title="Vista Posterior">
                {renderRadioGroup("Lombar", "vp_lombar", ['Normal', 'Hiperlordose', 'Retificada'])}
                {renderRadioGroup("Pelve", "vp_pelve", ['Neutro (20º)', 'Anteroversão', 'Retroversão'])}

                <h5 className="font-semibold text-gray-700 mb-3 mt-4">Joelhos</h5>
                <Row>
                    {renderRadioGroup("Direito", "vp_joelho_d", ['Normal', 'Hiperextensão', 'Genoflexo'])}
                    {renderRadioGroup("Esquerdo", "vp_joelho_e", ['Normal', 'Hiperextensão', 'Genoflexo'])}
                </Row>

                <h5 className="font-semibold text-gray-700 mb-3 mt-4">Escápulas</h5>
                <Row>
                    {renderRadioGroup("Direita", "vp_escapula_d", ['Normal', 'Aduzida', 'Abduzida', 'Alada', 'Elevada', 'Deprimida'])}
                    {renderRadioGroup("Esquerda", "vp_escapula_e", ['Normal', 'Aduzida', 'Abduzida', 'Alada', 'Elevada', 'Deprimida'])}
                </Row>

                <h5 className="font-semibold text-gray-700 mb-3 mt-4">Processos Espinhosos</h5>
                <Row>
                    {renderRadioGroup("Direito", "vp_processo_espinhoso_d", ['Alinhados', 'Desviados'])}
                    {renderRadioGroup("Esquerdo", "vp_processo_espinhoso_e", ['Alinhados', 'Desviados'])}
                </Row>

                {renderRadioGroup("Espinha Ilíaca Póstero Superior", "vp_eips", ['Alinhadas', 'Elevadas à direita', 'Elevadas à esquerda'])}

                <h5 className="font-semibold text-gray-700 mb-3 mt-4">Pregas Glúteas</h5>
                <Row>
                    {renderRadioGroup("Direita", "vp_prega_glutea_d", ['Simétrica', 'Assimétrica'])}
                    {renderRadioGroup("Esquerda", "vp_prega_glutea_e", ['Simétrica', 'Assimétrica'])}
                </Row>

                <h5 className="font-semibold text-gray-700 mb-3 mt-4">Massa do Tríceps</h5>
                <Row>
                    {renderRadioGroup("Direito", "vp_massa_triceps_d", ['Simétrica', 'Hipotrófica', 'Hipertrófica'])}
                    {renderRadioGroup("Esquerdo", "vp_massa_triceps_e", ['Simétrica', 'Hipotrófica', 'Hipertrófica'])}
                </Row>

                <h5 className="font-semibold text-gray-700 mb-3 mt-4">Tendão do Calcâneo</h5>
                <Row>
                    {renderRadioGroup("Direito", "vp_tendao_calcaneo_d", ['Normal', 'Valgo', 'Varo'])}
                    {renderRadioGroup("Esquerdo", "vp_tendao_calcaneo_e", ['Normal', 'Valgo', 'Varo'])}
                </Row>

                <div className="mt-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Observações</label>
                    <textarea
                        className="w-full border border-gray-300 rounded-lg p-3 text-gray-700 focus:outline-none focus:ring-2 focus:ring-opacity-50"
                        rows={4}
                        value={localData.observacoes || ''}
                        onChange={(e) => setLocalData({ ...localData, observacoes: e.target.value })}
                        style={{ borderColor: color }}
                    ></textarea>
                </div>
            </Section>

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
                    ) : 'Adicionar'}
                </button>
            </div>
        </div>
    );
};
