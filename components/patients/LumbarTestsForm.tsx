import React, { useState } from 'react';

interface LumbarTestsFormProps {
    onBack: () => void;
    onSave: (data: any) => Promise<void>;
    patientName: string;
    color: string;
}

const LUMBAR_TESTS = [
    {
        title: 'Teste Funcional de L1',
        dbField: 'funcionalL1',
        execution: 'O fisioterapeuta fará pressão com a polpa do dedo indicador na raiz de L1 mantida por cerca de 01 minuto com o avaliado em decúbito ventral, logo em seguida, solicitará ao avaliado se posicione em decúbito dorsal e que realize 10 movimentos de flexão do quadril do lado lesado e depois que repita do lado sadio. Analisa-se assim a integridade motora da raiz de L1.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional de L2',
        dbField: 'funcionalL2',
        execution: 'O fisioterapeuta fará pressão com a polpa do dedo indicador na raiz de L2 mantida por cerca de 01 minuto com o paciente em decúbito ventral, logo em seguida, solicitará ao avaliado se posicione em decúbito dorsal, faça a flexão de joelho e quadril bilateral, o fisioterapeuta cerrará o punho e colocará entre os côndilos mediais dos joelhos, em seguida solicitará ao avaliado que faça 10 movimentos de adução do quadril, de forma bilateral. Analisa-se assim a integridade motora da raiz de L2.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional de L3',
        dbField: 'funcionalL3',
        execution: 'O fisioterapeuta fará pressão com a polpa do dedo indicador na raiz de L3 mantida por cerca de 01 minuto com o paciente em decúbito ventral, logo em seguida, solicitará ao avaliado se posicione sentado e com os joelhos a 90º e faça 10 movimentos de extensão do joelho do lado lesado e em seguida repita do lado sadio. Analisa-se assim a integridade motora da raiz de L3.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional de L4',
        dbField: 'funcionalL4',
        execution: 'O fisioterapeuta fará pressão com a polpa do dedo indicador na raiz de L4 mantida por cerca de 01 minuto com o paciente em decúbito ventral, logo em seguida, solicitará ao avaliado se posicione em pé e caminhe apoiado apenas nos calcanhares mantendo a dorsiflexão dos pés continuamente. Analisa-se assim a integridade motora da raiz de L4.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional de L5',
        dbField: 'funcionalL5',
        execution: 'O fisioterapeuta fará pressão com a polpa do dedo indicador na raiz de L5 mantida por cerca de 01 minuto com o paciente em decúbito ventral, logo em seguida, solicitará ao avaliado se posicione em pé e caminhe apoiado apenas nas pontas dos dedos mantendo a plantiflexão dos pés continuamente. Caso o avaliado não consiga andar, pode solicitar-lhe que faça 10 movimentos de plantiflexão do tornozelo do lado lesado. Analisa-se assim a integridade motora da raiz de L5.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional de S1',
        dbField: 'funcionalS1',
        execution: 'O fisioterapeuta fará pressão com a polpa do dedo indicador na raiz de S1 mantida por cerca de 01 minuto com o paciente em decúbito ventral, logo em seguida, solicitará ao avaliado que se posicione em pé e realize 10 movimentos de flexão de joelho do lado da lesão e em seguida repetir do lado oposto. Analisa-se assim a integridade motora da raiz de S1.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Funcional de S2',
        dbField: 'funcionalS2',
        execution: 'O fisioterapeuta fará pressão com a polpa do dedo indicador na raiz de S2 mantida por cerca de 01 minuto com o paciente em decúbito ventral, logo em seguida, solicitará ao avaliado que se posicione em decúbito dorsal e realize 10 movimentos de flexão e extensão dos dedos do pé do lado da lesão e em seguida repetir do lado oposto. Analisa-se assim a integridade motora da raiz de S2.',
        positive: 'Quando os movimentos são uniformes, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste dinâmico de Flexão Lombar',
        dbField: 'dinamicoFlexaoLombar',
        execution: 'O fisioterapeuta solicitará ao avaliado que fique em pé e realize 10 movimentos de flexão lombar, orienta-se que, ao fletir o tronco, faça uma pequena flexão do joelho desbloqueando o joelho. Analisa-se o comprometimento funcional da lombar decorrente de lesões instaladas, como abaulamento, protusão e hérnia discal posterior ou póstero lateral.',
        positive: 'Quando o avaliado consegue fazer os 10 movimentos de maneira uniformes, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Dinâmico de Extensão Lombar',
        dbField: 'dinamicoExtensaoLombar',
        execution: 'O fisioterapeuta solicitará ao avaliado que fique em pé, com as mãos cruzadas atrás da cabeça (região occipital) e realize 10 movimentos de extensão lombar. Analisa-se o comprometimento funcional da lombar decorrente de lesões instaladas, como artrose lombar e lesões de facetas articulares.',
        positive: 'Quando o avaliado consegue fazer os 10 movimentos de maneira uniforme, equilibrados, simétricos e coordenados.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste de Sobrecarga Estática da Lombar',
        dbField: 'sobrecargaEstaticaLombar',
        execution: 'O fisioterapeuta solicitará ao avaliado que fique em pé e com o tronco posicionado em flexão anterior entre 60 e 90º, com os membros superiores em posição anatômica e fixada ativamente ao lado do tronco; o fisioterapeuta impõe uma leve pressão (peso da mão) na região superior do tronco durante 01 minuto. Analisa-se o comprometimento funcional em uma carga estática da lombar decorrente de lesões instaladas.',
        positive: 'Quando o avaliado consegue ficar na posição durante 01 minuto, sem fadiga e sem alteração na postura.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste do Levantamento de Peso',
        dbField: 'levantamentoPeso',
        execution: 'O fisioterapeuta solicitará ao avaliado que retire do chão, utilizando as 2 mãos, um objeto qualquer que pese 5 kg e coloque em cima de uma maca. Analisa-se o comportamento funcional corporal do avaliado durante o mecanismo de levantamento de peso, verifica se ocorre um comprometimento funcional, decorrente de lesões instaladas.',
        positive: 'Quando o avaliado consegue fazer o movimento de maneira completa, harmônica e sem restrições.',
        negative: 'Quando não apresenta as condições acima.'
    },
    {
        title: 'Teste Andar Agachado',
        dbField: 'andarAgachado',
        execution: 'O fisioterapeuta solicitará ao avaliado que fique na posição agachada, depois solicitará que ele ande em um período de 01 minuto. Analisa-se o comportamento funcional da coluna lombar do avaliado durante o mecanismo de andar na posição agachada, verifica se ocorre um comprometimento funcional, ou mesmo adaptações posturais decorrentes de lesões instaladas.',
        positive: 'Quando o avaliado consegue fazer o movimento de maneira completa, harmônica e sem restrições.',
        negative: 'Quando não apresenta as condições acima.'
    }
];

export const LumbarTestsForm: React.FC<LumbarTestsFormProps> = ({ onBack, onSave, patientName, color }) => {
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
                    <h3 className="text-xl font-bold text-gray-800">Testes Ortopédicos Funcionais - Coluna Lombar</h3>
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
                {LUMBAR_TESTS.map((test) => (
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
