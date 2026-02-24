import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Info } from 'lucide-react';

interface CoordinationBalanceFormProps {
    onBack: () => void;
    onSave: (data: any) => Promise<void>;
    patientName: string;
    color: string;
}

export const CoordinationBalanceForm: React.FC<CoordinationBalanceFormProps> = ({ onBack, onSave, patientName, color }) => {
    const [localData, setLocalData] = useState<any>({
        data_avaliacao: new Date().toISOString().split('T')[0]
    });
    const [isSaving, setIsSaving] = useState(false);
    const [openSection, setOpenSection] = useState<string | null>('index_nariz');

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
            alert('Erro ao salvar avaliação.');
        } finally {
            setIsSaving(false);
        }
    };

    const Section = ({ id, title, instructions, resultInfo, children }: { id: string, title: string, instructions: string, resultInfo?: string[], children: React.ReactNode }) => (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-4 overflow-hidden animate-slideUp">
            <button
                onClick={() => toggleSection(id)}
                className="w-full flex justify-between items-center p-4 bg-gray-50 hover:bg-gray-100 transition-colors"
            >
                <h4 className="font-bold text-gray-800">{title}</h4>
                {openSection === id ? <ChevronUp size={20} className="text-gray-500" /> : <ChevronDown size={20} className="text-gray-500" />}
            </button>

            {openSection === id && (
                <div className="p-6 border-t border-gray-200">
                    <div className="mb-6 bg-blue-50 p-4 rounded-lg text-sm text-gray-700 border border-blue-100">
                        <p className="font-semibold mb-2 flex items-center gap-2 text-blue-800">
                            <Info size={16} /> Instruções:
                        </p>
                        <p className="italic mb-4">{instructions}</p>

                        {resultInfo && (
                            <div className="mt-2">
                                <p className="font-semibold text-blue-800 mb-1">Resultado:</p>
                                <ul className="list-disc list-inside space-y-1 ml-1">
                                    {resultInfo.map((info, idx) => (
                                        <li key={idx}>{info}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                    {children}
                </div>
            )}
        </div>
    );

    const RadioOptions = ({ label, field }: { label: string, field: string }) => (
        <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">{label}</label>
            <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                    <input
                        type="radio"
                        name={field}
                        value="Negativo"
                        checked={localData[field] === 'Negativo'}
                        onChange={() => handleInputChange(field, 'Negativo')}
                        className="text-purple-600 focus:ring-purple-500"
                    />
                    <span className="text-gray-700">Negativo</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                    <input
                        type="radio"
                        name={field}
                        value="Positivo"
                        checked={localData[field] === 'Positivo'}
                        onChange={() => handleInputChange(field, 'Positivo')}
                        className="text-purple-600 focus:ring-purple-500"
                    />
                    <span className="text-gray-700">Positivo</span>
                </label>
            </div>
        </div>
    );

    return (
        <div className="animate-fadeIn max-w-4xl mx-auto pb-10">
            <div className="flex items-center gap-4 mb-6">
                <button onClick={onBack} className="text-gray-500 hover:text-gray-700 font-medium flex items-center gap-2">
                    ← Voltar
                </button>
                <div className="flex-1 text-center">
                    <h3 className="text-xl font-bold text-gray-800">Teste de Coordenação e Equilíbrio</h3>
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

            <Section
                id="index_nariz"
                title="Índex - Nariz"
                instructions="Orientar o paciente para manter seus braços abduzidos na altura do ombro, o paciente deverá realizar movimentos flexionando os cotovelos e tocando com a ponta de seu indicador a ponta de seu nariz. OBS: realizar com os olhos abertos e fechados."
                resultInfo={[
                    "Positivo: Quando o paciente não consegue realizar o movimento solicitado",
                    "Negativo: Quando o paciente consegue realizar o movimento solicitado"
                ]}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <RadioOptions label="Olhos Abertos" field="index_nariz_abertos" />
                    <RadioOptions label="Olhos Fechados" field="index_nariz_fechados" />
                </div>
            </Section>

            <Section
                id="index_index"
                title="Índex - Índex"
                instructions="Orientar o paciente para manter seus braços abduzidos na altura do ombro, o paciente deverá realizar movimentos flexionando os cotovelos e tocando com a ponta de seus indicadores. OBS: realizar com os olhos abertos e fechados"
                resultInfo={[
                    "Positivo: Quando o paciente não consegue realizar o movimento solicitado",
                    "Negativo: Quando o paciente consegue realizar o movimento solicitado"
                ]}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <RadioOptions label="Olhos Abertos" field="index_index_abertos" />
                    <RadioOptions label="Olhos Fechados" field="index_index_fechados" />
                </div>
            </Section>

            <Section
                id="calcanhar_joelho"
                title="Calcanhar - Joelho"
                instructions="Posicionar o paciente em decúbito dorsal e orientá-lo para tocar, com o calcanhar, o joelho do membro inferior oposto e deslizar pela região anterior da tíbia até o pé. OBS: realizar com os olhos abertos e fechados."
                resultInfo={[
                    "Positivo: Quando o paciente não consegue realizar o movimento solicitado",
                    "Negativo: Quando o paciente consegue realizar o movimento solicitado"
                ]}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <RadioOptions label="Olhos Abertos" field="calcanhar_joelho_abertos" />
                    <RadioOptions label="Olhos Fechados" field="calcanhar_joelho_fechados" />
                </div>
            </Section>

            <Section
                id="lemocot"
                title="LEMOCOT (Lower Extremity Motor Coordination Test)"
                instructions="Paciente permanece sentado em uma cadeira com os joelhos a 90º e descalço. Coloca-se 2 alvos de 6 cm de diâmetro, um proximal e outro distal, separados 30 cm entre si. Iniciando no alvo proximal, o paciente deve tocar o alvo distal durante 20 segundos o mais rápido e preciso possível. OBS: Realizar com os 2 membros inferiores."
                resultInfo={[
                    "O número de toques no alvo (acertos) constituiu o escore, onde valores mais altos são indicativos de melhor coordenação motora"
                ]}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <RadioOptions label="Membro Inferior Direito" field="lemocot_direito" />
                    <RadioOptions label="Membro Inferior Esquerdo" field="lemocot_esquerdo" />
                </div>
            </Section>

            <Section
                id="romberg"
                title="Romberg"
                instructions="1 - Orientar o paciente (suporte caso ameace cair); 2 - Paciente levanta e permanece parado, posição ortostática, pés unidos, braços ao lado do tronco; 3 - Profissional ao lado; 4 - Mantém posição por ~1 min (olhos abertos); 5 - Fecha os olhos e permanece por mais 1 min."
                resultInfo={[
                    "Negativo: Mantém postura ereta (pequenas oscilações aceitáveis)",
                    "Positivo: Tendência a cair para frente ou lados"
                ]}
            >
                <RadioOptions label="Resultado encontrado" field="romberg_resultado" />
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
                    ) : 'Adicionar Avaliação'}
                </button>
            </div>
        </div>
    );
};
