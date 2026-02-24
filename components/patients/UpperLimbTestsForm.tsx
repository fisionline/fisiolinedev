import React, { useState } from 'react';

interface UpperLimbTestsFormProps {
    onBack: () => void;
    onSave: (data: any) => Promise<void>;
    patientName: string;
    color: string;
}

const UPPER_LIMB_TESTS = [
    // --- OMBRO ---
    {
        title: 'Teste Funcional do Supraespinhal',
        section: 'Testes Funcionais para Ombro',
        dbField: 'funcionalSupraespinhal',
        execution: 'O fisioterapeuta fará pressão com a polpa do dedo indicador no tendão do supraespinhal mantida por cerca de 01 minuto, logo em seguida, solicitará ao avaliado que realize 10 movimentos de abdução do ombro com rotação interna para aumentar o estresse mecânico do tendão. Analisa-se assim a funcionalidade do supraespinhal, decorrente de uma lesão instalada.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional do Bíceps (Porção Proximal)',
        section: 'Testes Funcionais para Ombro',
        dbField: 'funcionalBicepsPorcaoProximal',
        execution: 'O fisioterapeuta fará pressão com a polpa do dedo indicador no tendão do supraespinhal mantida por cerca de 01 minuto, logo em seguida, solicitará ao avaliado que realize 10 movimentos de abdução do ombro com rotação interna para aumentar o estresse mecânico do tendão. Analisa-se assim a funcionalidade do supraespinhal, decorrente de uma lesão instalada.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional do Infraespinhal',
        section: 'Testes Funcionais para Ombro',
        dbField: 'funcionalInfraespinhal',
        execution: 'O fisioterapeuta fará pressão com a polpa do dedo indicador no tendão do infraespinhal mantida por cerca de 01 minuto, logo em seguida, solicitará ao avaliado que realize 10 movimentos de rotação externa de ombro com o cotovelo encostado no tronco. Analisa-se assim a funcionalidade do infraespinhal, decorrente de uma lesão instalada.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional da Bursa Subacromial',
        section: 'Testes Funcionais para Ombro',
        dbField: 'funcionalBursaSubacromial',
        execution: 'O fisioterapeuta fará uma extensão passiva do ombro, logo em seguida aplicará uma pressão com a polpa do dedo indicador na face anterior da bursa subacromial mantida por cerca de 01 minuto, logo em seguida, solicitará ao avaliado que realize 10 movimentos de abdução de ombro com o cotovelo estendido e elevando a mão até a altura do ombro. Analisa-se assim se a lesão instalada na bursa subacromial está interferindo na funcionalidade do movimento de abdução do ombro.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },

    // --- COTOVELO ---
    {
        title: 'Teste Funcional do Bíceps',
        section: 'Testes Funcionais para Cotovelo',
        dbField: 'funcionalBiceps',
        execution: 'O fisioterapeuta fará pressão com a polpa do dedo indicador no tendão distal do bíceps mantida por cerca de 01 minuto, logo em seguida, solicitará ao avaliado que realize 10 movimentos de flexão do cotovelo com supinação para aumentar o estresse mecânico do tendão. Analisa-se assim a funcionalidade do tendão distal do bíceps, decorrente de uma lesão instalada.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional do Tríceps',
        section: 'Testes Funcionais para Cotovelo',
        dbField: 'funcionalTriceps',
        execution: 'O fisioterapeuta fará pressão com a polpa do dedo indicador no tendão distal do tríceps mantida por cerca de 01 minuto, logo em seguida, solicitará ao avaliado que realize 10 movimentos de extensão do cotovelo com pronação para aumentar o estresse mecânico do tendão. Analisa-se assim a funcionalidade do tríceps, decorrente de uma lesão instalada.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },

    // --- PUNHO E MÃO ---
    {
        title: 'Teste do Compartimento Flexor',
        section: 'Testes Funcionais para Punho e Mão',
        dbField: 'compartimentoFlexor',
        execution: 'O fisioterapeuta solicitará ao avaliado que faça durante 01 minuto o movimento de flexão dos dedos, apertando a maçã do esfigmomanômetro. Antes de se abrir a válvula do aparelho, solicita-se então que o avaliado fique apertando de forma continua e lenta a maçã do aparelho, orientando para que o avaliado tente chegar aos 180 mmHg. Analisa-se assim a funcionalidade do compartimento flexor, decorrente de uma lesão instalada em um dos segmentos.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos e coordenados e que o avaliado consiga fazer as contrações durante 01 minuto do teste.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste do Compartimento Extensor',
        section: 'Testes Funcionais para Punho e Mão',
        dbField: 'compartimentoExtensor',
        execution: 'O fisioterapeuta solicitará ao avaliado que segure uma caneta e faça durante 01 minuto movimentos de extensão do punho de forma continua e lenta. Analisa-se assim a funcionalidade do compartimento extensor, decorrente de uma lesão instalada em um dos segmentos.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos e coordenados e que o avaliado consiga fazer as contrações durante 01 minuto do teste.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional da Pinça Pulpar',
        section: 'Testes Funcionais para Punho e Mão',
        dbField: 'pincaPulpar',
        execution: 'O fisioterapeuta solicitará ao avaliado que faça vários movimentos de pinça pulpar, realizada entre as polpas digitais do polegar e os demais dedos, como pegar uma caneta, pegar e puxar um pano. Analisa-se assim a capacidade funcional de pinça pulpar.',
        positive: 'Quando o avaliado consegue segurar corretamente os objetos, sem alterações funcionais.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional da Pinça Palmar',
        section: 'Testes Funcionais para Punho e Mão',
        dbField: 'pincaPalmar',
        execution: 'O fisioterapeuta solicitará ao avaliado que faça vários movimentos de pinça palmar, realizada entre todos os dedos, como pegar uma garrafa, pegar uma escova de dente. Analisa-se assim a capacidade funcional de pinça palmar utilizada em condições laborais e de vida diária.',
        positive: 'Quando o avaliado consegue segurar corretamente os objetos, sem alterações funcionais.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste da Escrita',
        section: 'Testes Funcionais para Punho e Mão',
        dbField: 'escrita',
        execution: 'O fisioterapeuta solicita ao avaliado que pegue uma caneta (pinça pulpar de três apoios) e que escreva algo. Então analisaremos a qualidade gráfica da escrita. Analisa-se assim a capacidade funcional de escrita utilizada em condições laborais e de vida diária.',
        positive: 'Quando o avaliado consegue segurar corretamente a caneta e realizar o procedimento da escrita de forma coordenada.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional do Nó',
        section: 'Testes Funcionais para Punho e Mão',
        dbField: 'funcionalNo',
        execution: 'O fisioterapeuta solicita ao avaliado que pegue um cordão ou cadarço de calçado e pede-lhe que faça um nó (pinça pulpar de três apoios). Analisa-se assim a capacidade funcional de dar um nó no calçado utilizada em condições de vida diária.',
        positive: 'Quando o avaliado consegue segurar corretamente o cordão ou cadarço e realizar o procedimento do nó de forma coordenada e segura.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional de Abotoar e Desabotoar',
        section: 'Testes Funcionais para Punho e Mão',
        dbField: 'funcionarAbotoarDesabotoar',
        execution: 'O fisioterapeuta solicita ao avaliado que abotoe e depois desabotoe sua camisa ou outra camisa de botão (pinça pulpar de dois apoios). Analisa-se assim a capacidade funcional de pôr e retirar uma camisa utilizada em condições de vida diária.',
        positive: 'Quando o avaliado consegue segurar corretamente o botão da camisa e realizar o procedimento de abotoar e desabotoar de forma coordenada e segura.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional de Segurar Objetos Cilíndricos (Cabo de Vassoura)',
        section: 'Testes Funcionais para Punho e Mão',
        dbField: 'funcionalObjCilindricosCaboVassoura',
        execution: 'O fisioterapeuta solicita ao avaliado que segure um cabo de vassoura durante 01 minuto (pinça palmar). Analisa-se assim a capacidade funcional de segurar um objeto cilíndrico, gerando a capacidade para atividades laborais como: cabo de vassoura (atividade de limpeza), cabo de enxada (atividade de capinar), cabo de carrinho de mão (atividade de pedreiro), cabo de foice (atividade de capinar, roçar e cortar cana).',
        positive: 'Quando o avaliado consegue segurar corretamente o cabo e consegue segurar o cabo durante 01 minuto, de modo coordenado e seguro.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional de Segurar Objetos Cilíndricos (Cabo de Panela)',
        section: 'Testes Funcionais para Punho e Mão',
        dbField: 'funcionalObjCilindricosCaboPanela',
        execution: 'O fisioterapeuta solicita ao avaliado que segure um cabo de panela durante 01 minuto (pinça palmar). Analisa-se assim a capacidade funcional de segurar um objeto cilíndrico, gerando a capacidade para atividades de vida diária (domésticas).',
        positive: 'Quando o avaliado consegue segurar corretamente o cabo e consegue segurar o cabo durante 01 minuto, de modo coordenado e seguro.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional de Torcer Roupa',
        section: 'Testes Funcionais para Punho e Mão',
        dbField: 'funcionalTorcerRoupa',
        execution: 'O fisioterapeuta solicita ao avaliado para torcer um pano durante 01 minuto. Analisa-se assim a capacidade funcional de torção, gerando a capacidade para atividades de vida diária (domésticas).',
        positive: 'Quando o avaliado consegue realizar o movimento de torção durante 01 minuto, de forma coordenada e segura.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional de Todo o Membro Superior',
        section: 'Testes Funcionais para Punho e Mão',
        dbField: 'funcionalTodoMembroSuperior',
        execution: 'O fisioterapeuta solicita ao avaliado que faça 10 movimentos de flexão de braço no chão, quando mulher solicita que os 10 movimentos sejam realizados com apoio na parede. Este teste avalia a capacidade funcional do membro superior como um todo, observando a resposta corporal do avaliado durante o teste.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos, coordenados e que o avaliado consiga fazer os 10 movimentos do teste.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste da Coordenação Motora com Elevação do Membro Superior',
        section: 'Testes Funcionais para Punho e Mão',
        dbField: 'coordenacaoMotoraElevacaoMembroSuperior',
        execution: 'O fisioterapeuta solicita ao avaliado que segure uma folha na parede, com os membros superiores em flexão acima de 140º, depois solicita que ele escreva um texto ditado pelo avaliador durante 01 minuto. Este teste avalia a coordenação motora durante a escrita em momento de sobrecarga biomecânica em individuo com lesão de ombro.',
        positive: 'Quando o avaliado consegue escrever de forma coordenada durante 01 minuto, onde avaliaremos o formato das letras do inicio ao fim do texto.',
        negative: 'Quando o texto escrito apresenta deformidade entre o inicio e fim do texto, indicando uma escrita de forma descoordenada.'
    }
];

export const UpperLimbTestsForm: React.FC<UpperLimbTestsFormProps> = ({ onBack, onSave, patientName, color }) => {
    const [localData, setLocalData] = useState<any>({
        data_avaliacao: new Date().toISOString().split('T')[0]
    });
    const [openSections, setOpenSections] = useState<string[]>([]);
    const [isSaving, setIsSaving] = useState(false);

    const toggleSection = (title: string) => {
        setOpenSections(prev =>
            prev.includes(title) ? [] : [title]
        );
    };

    const handleOptionChange = (dbField: string, value: string) => {
        setLocalData((prev: any) => ({ ...prev, [dbField]: value }));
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

    // Group tests by section
    const groupedData = UPPER_LIMB_TESTS.reduce((acc, test) => {
        if (!acc[test.section]) {
            acc[test.section] = [];
        }
        acc[test.section].push(test);
        return acc;
    }, {} as Record<string, typeof UPPER_LIMB_TESTS>);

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
                    <h3 className="text-xl font-bold text-gray-800">Testes Ortopédicos Funcionais - Membros Superiores</h3>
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
                            value={localData.data_avaliacao || ''}
                            onChange={(e) => setLocalData({ ...localData, data_avaliacao: e.target.value })}
                        />
                    </div>
                </div>
            </div>

            <div className="space-y-8 max-w-4xl mx-auto">
                {Object.entries(groupedData).map(([sectionTitle, tests]) => (
                    <div key={sectionTitle}>
                        <h4 className="font-bold text-lg text-gray-700 mb-4 ml-1">{sectionTitle}</h4>
                        <div className="space-y-4">
                            {tests.map((test) => (
                                <div key={test.dbField} className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
                                    <button
                                        type="button"
                                        onClick={() => toggleSection(test.title)}
                                        className="w-full px-6 py-4 flex items-center justify-between bg-white hover:bg-gray-50 transition-colors"
                                    >
                                        <h5 className="font-bold text-gray-700 text-left">{test.title}</h5>
                                        {openSections.includes(test.title) ? (
                                            <span className="text-gray-400 font-bold">▲</span>
                                        ) : (
                                            <span className="text-gray-400 font-bold">▼</span>
                                        )}
                                    </button>

                                    {openSections.includes(test.title) && (
                                        <div className="px-6 pb-6 pt-2 border-t border-gray-100 text-sm">
                                            <div className="space-y-4 mb-4">
                                                <p className="text-gray-600 leading-relaxed">
                                                    <strong className="text-gray-800">Execução do teste:</strong> {test.execution}
                                                </p>
                                                <div>
                                                    <strong className="text-gray-800">Resultado:</strong>
                                                    <div className="ml-2 mt-1">
                                                        <p className="text-gray-600"><span className="font-semibold text-gray-700">Positivo:</span> {test.positive}</p>
                                                        <p className="text-gray-600"><span className="font-semibold text-gray-700">Negativo:</span> {test.negative}</p>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-50">
                                                <span className="font-bold text-gray-700 text-sm mr-4">Resultado encontrado:</span>

                                                <label className="flex items-center gap-2 cursor-pointer mr-6">
                                                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${localData[test.dbField] === 'N/A' || !localData[test.dbField]
                                                        ? 'border-gray-400'
                                                        : 'border-gray-300'
                                                        }`}>
                                                        {(localData[test.dbField] === 'N/A' || !localData[test.dbField]) && (
                                                            <div className="w-2 h-2 rounded-full bg-gray-400" />
                                                        )}
                                                    </div>
                                                    <input
                                                        type="radio"
                                                        name={test.dbField}
                                                        value="N/A"
                                                        checked={localData[test.dbField] === 'N/A' || !localData[test.dbField]}
                                                        onChange={() => handleOptionChange(test.dbField, 'N/A')}
                                                        className="sr-only"
                                                    />
                                                    <span className="text-gray-600">N/A</span>
                                                </label>

                                                <label className="flex items-center gap-2 cursor-pointer mr-6">
                                                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${localData[test.dbField] === 'Positivo'
                                                        ? 'border-transparent'
                                                        : 'border-gray-300'
                                                        }`}
                                                        style={{ backgroundColor: localData[test.dbField] === 'Positivo' ? color : 'transparent' }}
                                                    >
                                                        {localData[test.dbField] === 'Positivo' && (
                                                            <div className="w-2 h-2 rounded-full bg-white" />
                                                        )}
                                                    </div>
                                                    <input
                                                        type="radio"
                                                        name={test.dbField}
                                                        value="Positivo"
                                                        checked={localData[test.dbField] === 'Positivo'}
                                                        onChange={() => handleOptionChange(test.dbField, 'Positivo')}
                                                        className="sr-only"
                                                    />
                                                    <span className="text-gray-600">Positivo</span>
                                                </label>

                                                <label className="flex items-center gap-2 cursor-pointer">
                                                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${localData[test.dbField] === 'Negativo'
                                                        ? 'border-transparent'
                                                        : 'border-gray-300'
                                                        }`}
                                                        style={{ backgroundColor: localData[test.dbField] === 'Negativo' ? color : 'transparent' }}
                                                    >
                                                        {localData[test.dbField] === 'Negativo' && (
                                                            <div className="w-2 h-2 rounded-full bg-white" />
                                                        )}
                                                    </div>
                                                    <input
                                                        type="radio"
                                                        name={test.dbField}
                                                        value="Negativo"
                                                        checked={localData[test.dbField] === 'Negativo'}
                                                        onChange={() => handleOptionChange(test.dbField, 'Negativo')}
                                                        className="sr-only"
                                                    />
                                                    <span className="text-gray-600">Negativo</span>
                                                </label>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                ))}

                <div className="mt-8 text-xs text-gray-500 max-w-4xl mx-auto pl-2">
                    <p className="font-semibold mb-1">Referência Bibliográfica:</p>
                    <p>VERONESI JÚNIOR, José Ronaldo. Testes Ortopédicos Funcionais Para Fisioterapia.</p>
                    <p>São Paulo: Andreoli, 2012.</p>
                </div>
            </div>

            <div className="pt-8 flex justify-between max-w-4xl mx-auto">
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
