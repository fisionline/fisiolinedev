import React, { useState } from 'react';

interface LowerLimbTestsFormProps {
    onBack: () => void;
    onSave: (data: any) => Promise<void>;
    patientName: string;
    color: string;
}

const LOWER_LIMB_TESTS = [
    {
        title: 'Teste de Andar Agachado',
        dbField: 'andarAgachado',
        execution: 'O fisioterapeuta solicitará ao avaliado que fique na posição agachada, depois solicitará que ele ande em um período de 01 minuto. Com esse teste, pode-se testar os segmentos do quadril, joelho e tornozelo, onde a postura adotada pelo avaliado aumenta muito a sobrecarga nessas articulações. Analisa-se o comportamento funcional dos segmentos dos membros inferiores do avaliado durante o mecanismo de andar na posição agachada, verifica se ocorre um comprometimento funcional, ou mesmo adaptações posturais e em qual segmento elas ocorrem, decorrentes de lesões instaladas.',
        positive: 'Quando o avaliado consegue fazer o movimento de andar, na posição agachada, de maneira completa, harmônica e sem restrições.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste de Sobrecarga Estática dos Membros Inferiores',
        dbField: 'sobrecargaEstaticaMI',
        execution: 'O fisioterapeuta posiciona o avaliado em flexão de joelho entre 60 e 90º (priorizando 90º), com os membros superiores apoiados em uma cadeira, o tronco tem de ficar mais próximo do neutro e solicita-se que mantenha essa posição durante 01 minuto. Analisa-se o comprometimento funcional em uma carga estática dos membros inferiores decorrente de lesões instaladas. Avalia-se as adequações posturais realizadas durante o teste de forma protetora.',
        positive: 'Quando o avaliado consegue ficar na posição durante 01 minuto, sem fadiga e sem alterações na postura.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Dinâmico de Flexoextensão de Membros Inferiores',
        dbField: 'dinamicoFlexoextensaoMI',
        execution: 'O fisioterapeuta posiciona o avaliado em pé e em frente a uma cadeira, com as mãos apoiadas no encosto da mesma, solicita-lhe que faça 10 movimentos de flexão máxima e extensão completa dos joelhos, dessa forma ele fará os movimentos de flexoextensão dos segmentos do quadril, joelho e tornozelo. Analisa-se o comprometimento funcional dos membros inferiores decorrente de lesões instaladas. Avalia-se a amplitude de movimento bilateral, a coordenação dos movimentos e adequações posturais de forma protetora.',
        positive: 'Quando o avaliado consegue fazer os 10 movimentos de maneira que os mesmos sejam uniformes, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Dinâmico de Flexão Plantar de Tornozelo',
        dbField: 'dinamicoFlexaoPlantarTornozelo',
        execution: 'O fisioterapeuta posiciona o avaliado em pé e em frente a uma cadeira, com as mãos apoiadas no encosto da mesma, solicita-lhe que faça 10 movimentos de flexão plantar máxima. Avalia-se o comprometimento funcional dos tornozelos decorrentes de lesões instaladas. Avaliar a amplitude de movimento bilateral, a coordenação dos movimentos e adequações posturais de forma protetora.',
        positive: 'Quando o avaliado consegue fazer os 10 movimentos de maneira que os mesmos sejam uniformes, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional de Flexão Plantar de Tornozelo',
        dbField: 'funcionalFlexaoPlantarTornozelo',
        execution: 'O fisioterapeuta posiciona o avaliado em pé e solicita ao avaliado que ande somente com as pontas dos pés, mantendo a flexão plantar continuamente. Avalia-se o comprometimento funcional do tornozelo, gastrocnêmio e tibial posterior, decorrente de lesões instaladas. Avaliar a amplitude de movimento bilateral, a coordenação dos movimentos e adequações posturais de forma protetora.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional de Dorsiflexão de Tornozelo',
        dbField: 'funcionalDorsiflexaoTornozelo',
        execution: 'O fisioterapeuta posiciona o avaliado em pé e solicita ao avaliado que ande somente com os calcanhares, mantendo a dorsiflexão plantar continuamente. Avalia-se o comprometimento funcional do tornozelo e tibial anterior, decorrente de lesões instaladas. Avaliar a amplitude de movimento bilateral, a coordenação dos movimentos e adequações posturais de forma protetora.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste do Salto',
        dbField: 'salto',
        execution: 'O fisioterapeuta posiciona o avaliado em pé e solicita que faça 5 saltos, continuamente, fazendo a flexão máxima do joelho e saltando o mais alto que consiga. Analisa-se o comprometimento funcional do membro inferior como um todo, decorrente de lesões instaladas. Avaliar a amplitude de movimento bilateral, a coordenação dos movimentos e adequações posturais de forma protetora.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos e coordenados e quando o avaliado consegue realizar os 5 saltos.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste de Coordenação em Linha Reta',
        dbField: 'coordenacaoLinhaReta',
        execution: 'O fisioterapeuta posiciona o avaliado em pé e solicita que caminhe em uma linha reta de aproximadamente 2 a 3 metros, com um pé na frente do outro, sempre mantendo-os em cima da linha. Analisa-se o comprometimento funcional do membro inferior como um todo, decorrente de lesões instaladas. Avaliar a coordenação do avaliado durante a marcha em uma linha reta.',
        positive: 'Quando o avaliado consegue percorrer o percurso sem retirar um ou ambos os pés da linha, de maneira coordenada e harmônica.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Circuito de Teste de Funcionalidade para Membros Inferiores',
        dbField: 'circuitoFuncionalidadeMembros',
        execution: 'Primeiro o fisioterapeuta realiza o Teste Dinâmico de Flexoextensão dos membros inferiores, depois pede para o avaliado Andar Agachado, em seguida executar o Teste do Salto, depois coloca o avaliado na posição do teste de Sobrecarga Estática dos Membros Inferiores e por fim solicita-lhe que faça o Teste de Coordenação em Linha Reta. Analisa-se o comprometimento funcional do avaliado decorrente da lesão instalada, durante uma grande exposição à sobrecarga biomecânica.',
        positive: 'Quando o avaliado consegue cumprir todo o percurso, sem alterações ou prejuízos durante cada teste.',
        negative: 'Quando não apresenta as condições acima.'
    }
];

export const LowerLimbTestsForm: React.FC<LowerLimbTestsFormProps> = ({ onBack, onSave, patientName, color }) => {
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
                    <h3 className="text-xl font-bold text-gray-800">Testes Ortopédicos Funcionais - Membros Inferiores</h3>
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

            <div className="space-y-4 max-w-4xl mx-auto">
                {LOWER_LIMB_TESTS.map((test) => (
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
