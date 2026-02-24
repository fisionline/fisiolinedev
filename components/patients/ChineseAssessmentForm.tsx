import React, { useState } from 'react';
import { Save, ArrowLeft } from 'lucide-react';

interface ChineseAssessmentFormProps {
    onBack: () => void;
    onSave: (data: any) => Promise<void>;
    patientName: string;
    color: string;
}

const QUESTIONS = [
    {
        id: 'emocoes',
        question: '1. Quais emoções são mais frequentes?',
        options: [
            'a) Raiva – F',
            'b) Insegurança – R',
            'c) Preocupação – BP',
            'd) Tristeza – P',
            'e) Histerismo – C'
        ]
    },
    {
        id: 'alimentacao',
        question: '2. Em relação com sua alimentação:',
        options: [
            'a) Come muito – Calor no E',
            'b) Come pouco – Def. de Qi do BP, calor/umidade em BP, retenção de alimentos no E',
            'c) Sem apetite – Vazio de Qi em BP e E',
            'd) Prefere alimentos quentes – Síndrome de frio',
            'e) Prefere alimentos frios – Síndrome de calor'
        ]
    },
    {
        id: 'paladar',
        question: '3. Referente ao seu paladar:',
        options: [
            'a) Doce – Def. de BP',
            'b) Ácido – Estag. de Qi do F',
            'c) Salgado – Def. de Qi do R',
            'd) Amargo – Def. de Qi do C',
            'e) Picante – Def. de Qi do P'
        ]
    },
    {
        id: 'sede',
        question: '4. Em relação a sua sede:',
        options: [
            'a) Sem sede – Frio/umidade em BP',
            'b) Pouca sede – Frio no E',
            'c) Muita sede – Calor interno'
        ]
    },
    {
        id: 'gastrointestinal',
        question: '5. Disfunções gastrointestinais:',
        options: [
            'a) Halitose – Retenção de alimentos no E',
            'b) Azia – Qi do E em ascensão',
            'c) Náusea – Calor/umidade em E',
            'd) Gastrite – Calor no E'
        ]
    },
    {
        id: 'fezes',
        question: '6. Em relação a suas fezes:',
        options: [
            'a) Diarreia seguida de alívio – Def. de Yang do R',
            'b) Diarreia com alimentos não digeridos – Def. de Qi do BP',
            'c) Fezes retidas – Excesso de Yin do R',
            'd) Fezes finas com água – Umidade/frio em BP e E',
            'e) Fezes com muco – Umidade no IG',
            'f) Fezes secas – Calor interno, def. de Yin',
            'g) Fezes com sangue – Calor no IG',
            'h) Sem alterações'
        ]
    },
    {
        id: 'urina',
        question: '7. Em relação a urina:',
        options: [
            'a) Escura – Calor no R e B',
            'b) Clara – Frio',
            'c) Muita – Def. de Yang no R, calor/umidade na B',
            'd) Pouca – Síndrome de calor',
            'e) Incontinência – Def. de Qi do R, afundamento de Qi do BP',
            'f) Com sangue – Calor/umidade em B',
            'g) Enurese noturna – Def. de Qi da B e R',
            'h) Nocturia – Sef. De Yang do R'
        ]
    },
    {
        id: 'ciclo_menstrual',
        question: '8. Em relação ao seu ciclo menstrual:',
        options: [
            'a) Ciclo prolongado e escasso com coloração clara - Def. de Qi e Xue, Qi perverso, frio',
            'b) Menorragia/ciclo diminuído com muito sangue e coloração escura - Est. de Xue, calor Xue, def. Qi P, hiperatividade do Yang do F',
            'c) Metrorragia/irregular - Est. e Qi perverso, calor em Xue',
            'd) Dismenorréia/cólicas - Est. de Qi e Xue do F',
            'e) Leucorréia com corrimento branco e aquoso - ef. Yang do BP e do R',
            'f) Leucorréia espessa com cor amarela e odor desagradável - Qi perverso, umidade/calor em TA inferior'
        ]
    },
    {
        id: 'olhos',
        question: '9. Manifestações físicas nos olhos:',
        options: [
            'a) Visão fraca - Est. Qi do F, def. Yin na B e R',
            'b) Visão turva - Qi perverso frio/umidade em BP',
            'c) Vermelhidão - Fogo, ascensão do Yang do F',
            'd) Secura - Vazio de Yin do F',
            'e) Lacrimejamento – Vento'
        ]
    },
    {
        id: 'ouvidos',
        question: '10. Manifestações físicas nos ouvidos:',
        options: [
            'a) Zumbido - Def. Yin na B e R, vento',
            'b) Prurido/coceira - Calor/secura',
            'c) Audição fraca - Def. Yin da B e R',
            'd) Surdez - Def. de Xue no C, def. Yin na B e R',
            'e) Surdez súbita - Fogo no F',
            'f) Tinnitus/apito - Excesso de Yang no F'
        ]
    },
    {
        id: 'quadro_algico',
        question: '11. De acordo com seu quadro álgico:',
        options: [
            'a) Dor do tipo fixa - Estag. de Xue',
            'b) Dor migratória – Estag. de Qi',
            'c) Contínua e crônica - Def. de Qi e/ou xue',
            'd) Sensação de peso - Umidade ou fleuma',
            'e) Pulsante - Aumento do Yang do F',
            'f) Maçante - Estase de Xue'
        ]
    },
    {
        id: 'piora_dor',
        question: '12. Em qual horário a dor piora?',
        options: [
            'a) Dia – Def. de Qi ou Yang',
            'b) Noite – Def. de Xue ou Yin'
        ]
    },
    {
        id: 'clima_dor',
        question: '13. Condição climática em que a dor é agravada:',
        options: [
            'a) Aversão ao vento ou frio - Invasão externa',
            'b) Agravada pelo frio - Padrão de frio',
            'c) Agravada pelo calor - Padrão de calor',
            'd) Agravada pela fadiga e melhora com o repouso - Def. de Qi'
        ]
    },
    {
        id: 'dores_musculares',
        question: '14. Dores musculares:',
        options: [
            'a) Tendinites - Estag. de Qi do F',
            'b) Dor migratória muscular - Vento',
            'c) Espasmo agudo, Facada, Pontada, Inflamação - Vazio de Yin, Qi perverso de Calor',
            'd) Câimbras - Def. Xue do F',
            'e) Contraturas, queimação, contínua e profunda - Qi perverso, frio, vazio de Yang'
        ]
    },
    {
        id: 'dores_articulares',
        question: '15. Dores articulares:',
        options: [
            'a) Bi errante: dor nas articulações das extremidades com limitação do movimento - artrose - Vento',
            'b) Bi fixa: dor localizada com dormência e sensação de peso/edema - Estag. de Qi e Xue, Frio/umidade',
            'c) Bi dolorida: dor aliviada com calor e agravada pelo frio - Frio',
            'd) Bi febril: com vermelhidão, inchaço e sensibilidade local - vento/frio/umidade se transformam em calor',
            'e) Dores migratórias/fibromialgia - Vento, disfunção de VB'
        ]
    },
    {
        id: 'dores_cabeca',
        question: '16. Dores de cabeça:',
        options: [
            'a) Frontal - Retenção de alimentos no E',
            'b) Temporal - Hiperatividade Yang do F; calor/umidade de F e VB',
            'c) Occipital - distúrbios de B e ID',
            'd) Orbital - Def. de Xue do F',
            'e) No interior da cabeça - Def. do R'
        ]
    },
    {
        id: 'sono',
        question: '17. Em relação ao seu sono:',
        options: [
            'a) Acorda várias vezes a noite - Fogo no F: noite agitada; fogo no C: pensamentos',
            'b) Dificuldade para dormir, mas dorme bem - Def. de Yin',
            'c) Vaga durante a noite - Def. Yin do R',
            'd) Acorda com fome - Def. Yin do C',
            'e) Sonolência - Def. de B'
        ]
    }
];

export const ChineseAssessmentForm: React.FC<ChineseAssessmentFormProps> = ({ onBack, onSave, patientName, color }) => {
    const [localData, setLocalData] = useState<any>({
        data_avaliacao: new Date().toISOString().split('T')[0]
    });
    const [isSaving, setIsSaving] = useState(false);

    const handleToggleOption = (questionId: string, option: string) => {
        setLocalData((prev: any) => {
            const currentOptions = prev[questionId] ? prev[questionId].split(';') : [];
            const exists = currentOptions.includes(option);

            let newOptions;
            if (exists) {
                newOptions = currentOptions.filter((opt: string) => opt !== option);
            } else {
                newOptions = [...currentOptions, option];
            }

            return {
                ...prev,
                [questionId]: newOptions.join(';')
            };
        });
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

    return (
        <div className="animate-fadeIn max-w-4xl mx-auto pb-10">
            {/* Header */}
            <div className="flex items-center gap-4 mb-6 sticky top-0 bg-white/80 backdrop-blur-md p-4 rounded-xl shadow-sm z-20 border border-gray-100">
                <button onClick={onBack} className="text-gray-500 hover:text-gray-700 font-medium flex items-center gap-2 p-2 rounded-lg hover:bg-gray-100 transition-colors">
                    <ArrowLeft size={20} />
                    Voltar
                </button>
                <div className="flex-1 text-center">
                    <h3 className="text-xl font-bold text-gray-800">FICHA DE AVALIAÇÃO DA MEDICINA TRADICIONAL CHINESA</h3>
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
                            onChange={(e) => setLocalData((prev: any) => ({ ...prev, data_avaliacao: e.target.value }))}
                        />
                    </div>
                </div>

                {QUESTIONS.map((q) => (
                    <div key={q.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <h4 className="font-bold text-gray-800 mb-4 text-base">{q.question}</h4>
                        <div className="space-y-3">
                            {q.options.map((option) => {
                                const isSelected = localData[q.id]?.split(';').includes(option);
                                return (
                                    <div
                                        key={option}
                                        className={`flex items-start gap-3 p-3 rounded-lg transition-colors cursor-pointer border ${isSelected ? 'bg-purple-50 border-purple-200' : 'hover:bg-gray-50 border-transparent'}`}
                                        onClick={() => handleToggleOption(q.id, option)}
                                    >
                                        <div
                                            className={`mt-0.5 relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none ${isSelected ? 'bg-purple-600' : 'bg-gray-200'}`}
                                            style={{ backgroundColor: isSelected ? color : undefined }}
                                        >
                                            <span
                                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isSelected ? 'translate-x-6' : 'translate-x-1'}`}
                                            />
                                        </div>
                                        <span className={`text-sm ${isSelected ? 'text-gray-900 font-medium' : 'text-gray-700'}`}>{option}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ))}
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
