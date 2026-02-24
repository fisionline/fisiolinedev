import React, { useState, useEffect } from 'react';
import { Info, Calculator } from 'lucide-react';

interface BergScaleFormProps {
    onBack: () => void;
    onSave: (data: any) => Promise<void>;
    patientName: string;
    color: string;
}

const BERG_ITEMS = [
    {
        id: 'sentado_para_pe',
        title: '1. Posição sentada para posição em pé',
        instruction: 'Por favor, levante-se. Tente não usar suas mãos para se apoiar.',
        options: [
            { value: 4, label: '(4) Capaz de levantar-se sem utilizar as mãos e estabilizar-se independentemente' },
            { value: 3, label: '(3) Capaz de levantar-se independentemente utilizando as mãos' },
            { value: 2, label: '(2) Capaz de levantar-se utilizando as mãos após diversas tentativas' },
            { value: 1, label: '(1) Necessita de ajuda mínima para levantar-se ou estabilizar-se' },
            { value: 0, label: '(0) Necessita de ajuda moderada ou máxima para levantar-se' }
        ]
    },
    {
        id: 'pe_sem_apoio',
        title: '2. Permanecer em pé sem apoio',
        instruction: 'Por favor, fique em pé por 2 minutos sem se apoiar.',
        options: [
            { value: 4, label: '(4) Capaz de permanecer em pé com segurança por 2 minutos' },
            { value: 3, label: '(3) Capaz de permanecer em pé por 2 minutos com supervisão' },
            { value: 2, label: '(2) Capaz de permanecer em pé por 30 segundos sem apoio' },
            { value: 1, label: '(1) Necessita de várias tentativas para permanecer em pé por 30 segundos sem apoio' },
            { value: 0, label: '(0) Incapaz de permanecer em pé por 30 segundos sem apoio' }
        ]
    },
    {
        id: 'sentado_sem_apoio',
        title: '3. Permanecer sentado sem apoio nas costas',
        instruction: 'Por favor, fique sentado sem apoiar as costas com os braços cruzados por 2 minutos.',
        options: [
            { value: 4, label: '(4) Capaz de permanecer sentado com segurança e com firmeza por 2 minutos' },
            { value: 3, label: '(3) Capaz de permanecer sentado por 2 minutos sob supervisão' },
            { value: 2, label: '(2) Capaz de permanecer sentado por 30 segundos' },
            { value: 1, label: '(1) Capaz de permanecer sentado por 10 segundos' },
            { value: 0, label: '(0) Incapaz de permanecer sentado sem apoio durante 10 segundos' }
        ]
    },
    {
        id: 'pe_para_sentado',
        title: '4. Posição em pé para posição sentada',
        instruction: 'Por favor, sente-se.',
        options: [
            { value: 4, label: '(4) Senta-se com segurança com uso mínimo das mãos' },
            { value: 3, label: '(3) Controla a descida utilizando as mãos' },
            { value: 2, label: '(2) Utiliza a parte posterior das pernas contra a cadeira para controlar a descida' },
            { value: 1, label: '(1) Senta-se independentemente, mas tem descida sem controle' },
            { value: 0, label: '(0) Necessita de ajuda para sentar-se' }
        ]
    },
    {
        id: 'transferencias',
        title: '5. Transferências',
        instruction: 'Arrume as cadeiras perpendicularmente ou uma de frente para a outra para uma transferência em pivô. Peça ao paciente para transferir-se de uma cadeira com apoio de braço para uma cadeira sem apoio de braço, e vice-versa.',
        options: [
            { value: 4, label: '(4) Capaz de transferir-se com segurança com uso mínimo das mãos' },
            { value: 3, label: '(3) Capaz de transferir-se com segurança com o uso das mãos' },
            { value: 2, label: '(2) Capaz de transferir-se seguindo orientações verbais e/ou supervisão' },
            { value: 1, label: '(1) Necessita de uma pessoa para ajudar' },
            { value: 0, label: '(0) Necessita de duas pessoas para ajudar ou supervisionar para realizar a tarefa com segurança' }
        ]
    },
    {
        id: 'pe_olhos_fechados',
        title: '6. Permanecer em pé sem apoio com os olhos fechados',
        instruction: 'Por favor, fique em pé e feche os olhos por 10 segundos.',
        options: [
            { value: 4, label: '(4) Capaz de permanecer em pé por 10 segundos com segurança' },
            { value: 3, label: '(3) Capaz de permanecer em pé por 10 segundos com supervisão' },
            { value: 2, label: '(2) Capaz de permanecer em pé por 3 segundos' },
            { value: 1, label: '(1) Incapaz de permanecer com os olhos fechados durante 3 segundos, mas mantém-se em pé' },
            { value: 0, label: '(0) Necessita de ajuda para não cair' }
        ]
    },
    {
        id: 'pe_pes_juntos',
        title: '7. Permanecer em pé sem apoio com os pés juntos',
        instruction: 'Junte seus pés e fique em pé sem se apoiar.',
        options: [
            { value: 4, label: '(4) Capaz de posicionar os pés juntos independentemente e permanecer por 1 minuto com segurança' },
            { value: 3, label: '(3) Capaz de posicionar os pés juntos independentemente e permanecer por 1 minuto com supervisão' },
            { value: 2, label: '(2) Capaz de posicionar os pés juntos independentemente e permanecer por 30 segundos' },
            { value: 1, label: '(1) Necessita de ajuda para posicionar-se, mas é capaz de permanecer com os pés juntos durante 15 segundos' },
            { value: 0, label: '(0) Necessita de ajuda para posicionar-se e é incapaz de permanecer nessa posição por 15 segundos' }
        ]
    },
    {
        id: 'alcance_anterior',
        title: '8. Alcançar a frente com o braço estendido permanecendo em pé',
        instruction: 'Levante o braço a 90º. Estique os dedos e tente alcançar a frente o mais longe possível.',
        options: [
            { value: 4, label: '(4) Pode avançar a frente >25 cm com segurança' },
            { value: 3, label: '(3) Pode avançar a frente >12,5 cm com segurança' },
            { value: 2, label: '(2) Pode avançar a frente >5 cm com segurança' },
            { value: 1, label: '(1) Pode avançar a frente, mas necessita de supervisão' },
            { value: 0, label: '(0) Perde o equilíbrio na tentativa, ou necessita de apoio externo' }
        ]
    },
    {
        id: 'pegar_objeto',
        title: '9. Pegar um objeto do chão a partir de uma posição em pé',
        instruction: 'Pegue o sapato/chinelo que está na frente dos seus pés.',
        options: [
            { value: 4, label: '(4) Capaz de pegar o chinelo com facilidade e segurança' },
            { value: 3, label: '(3) Capaz de pegar o chinelo, mas necessita de supervisão' },
            { value: 2, label: '(2) Incapaz de pegá-lo, mas se estica até ficar a 2-5 cm do chinelo e mantém o equilíbrio independentemente' },
            { value: 1, label: '(1) Incapaz de pegá-lo, necessitando de supervisão enquanto está tentando' },
            { value: 0, label: '(0) Incapaz de tentar, ou necessita de ajuda para não perder o equilíbrio ou cair' }
        ]
    },
    {
        id: 'virar_olhar_tras',
        title: '10. Virar-se e olhar para trás por cima dos ombros direito e esquerdo',
        instruction: 'Vire-se para olhar diretamente atrás de você por cima do seu ombro esquerdo sem tirar os pés do chão. Faça o mesmo por cima do ombro direito.',
        options: [
            { value: 4, label: '(4) Olha para trás de ambos os lados com uma boa distribuição do peso' },
            { value: 3, label: '(3) Olha para trás somente de um lado, o lado contrário demonstra menor distribuição do peso' },
            { value: 2, label: '(2) Vira somente para os lados, mas mantém o equilíbrio' },
            { value: 1, label: '(1) Necessita de supervisão para virar' },
            { value: 0, label: '(0) Necessita de ajuda para não perder o equilíbrio ou cair' }
        ]
    },
    {
        id: 'girar_360',
        title: '11. Girar 360 graus',
        instruction: 'Gire-se completamente ao redor de si mesmo. Pausa. Gire-se completamente ao redor de si mesmo em sentido contrário.',
        options: [
            { value: 4, label: '(4) Capaz de girar 360 graus com segurança em 4 segundos ou menos' },
            { value: 3, label: '(3) Capaz de girar 360 graus com segurança somente para um lado em 4 segundos ou menos' },
            { value: 2, label: '(2) Capaz de girar 360 graus com segurança, mas lentamente' },
            { value: 1, label: '(1) Necessita de supervisão próxima ou orientações verbais' },
            { value: 0, label: '(0) Necessita de ajuda enquanto gira' }
        ]
    },
    {
        id: 'pes_alternados_degrau',
        title: '12. Posicionar os pés alternadamente no degrau ou banquinho',
        instruction: 'Toque cada pé alternadamente no degrau/banquinho. Continue até que cada pé tenha tocado o degrau/banquinho quatro vezes.',
        options: [
            { value: 4, label: '(4) Capaz de permanecer em pé independentemente e com segurança, completando 8 movimentos em 20 segundos' },
            { value: 3, label: '(3) Capaz de permanecer em pé independentemente e completar 8 movimentos em >20 segundos' },
            { value: 2, label: '(2) Capaz de completar 4 movimentos sem ajuda' },
            { value: 1, label: '(1) Capaz de completar >2 movimentos com o mínimo de ajuda' },
            { value: 0, label: '(0) Incapaz de tentar, ou necessita de ajuda para não cair' }
        ]
    },
    {
        id: 'pe_um_pe_frente',
        title: '13. Permanecer em pé sem apoio com um pé à frente',
        instruction: 'Coloque um pé diretamente à frente do outro na mesma linha. Se você achar que não irá conseguir, coloque o pé um pouco mais à frente do outro pé e levemente para o lado.',
        options: [
            { value: 4, label: '(4) Capaz de colocar um pé imediatamente à frente do outro, independentemente, e permanecer por 30 segundos' },
            { value: 3, label: '(3) Capaz de colocar um pé um pouco mais à frente do outro e levemente para o lado, independentemente, e permanecer por 30 segundos' },
            { value: 2, label: '(2) Capaz de dar um pequeno passo, independentemente, e permanecer por 30 segundos' },
            { value: 1, label: '(1) Necessita de ajuda para dar o passo, porém permanece por 15 segundos' },
            { value: 0, label: '(0) Perde o equilíbrio ao tentar dar um passo ou ficar de pé' }
        ]
    },
    {
        id: 'pe_uma_perna',
        title: '14. Permanecer em pé sobre uma perna',
        instruction: 'Fique em pé sobre uma perna o máximo que você puder sem se segurar.',
        options: [
            { value: 4, label: '(4) Capaz de levantar uma perna independentemente e permanecer por >10 segundos' },
            { value: 3, label: '(3) Capaz de levantar uma perna independentemente e permanecer por 5-10 segundos' },
            { value: 2, label: '(2) Capaz de levantar uma perna independentemente e permanecer por ≥3 segundos' },
            { value: 1, label: '(1) Tenta levantar uma perna, mas é incapaz de permanecer por 3 segundos' },
            { value: 0, label: '(0) Incapaz de tentar, ou necessita de ajuda para não cair' }
        ]
    },
];

export const BergScaleForm: React.FC<BergScaleFormProps> = ({ onBack, onSave, patientName, color }) => {
    const [localData, setLocalData] = useState<any>({
        data_avaliacao: new Date().toISOString().split('T')[0]
    });
    const [score, setScore] = useState(0);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        let total = 0;
        BERG_ITEMS.forEach(item => {
            if (localData[item.id] !== undefined) {
                total += parseInt(localData[item.id]);
            }
        });
        setScore(total);
        setLocalData((prev: any) => ({ ...prev, score_total: total }));
    }, [localData]);

    const handleInputChange = (field: string, value: string) => {
        setLocalData((prev: any) => ({ ...prev, [field]: parseInt(value) }));
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await onSave(localData);
        } catch (error) {
            console.error(error);
            alert('Erro ao salvar escala de Berg.');
        } finally {
            setIsSaving(false);
        }
    };

    const getInterpretation = (score: number) => {
        if (score <= 20) return { text: 'Prejuízo do equilíbrio', color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200' };
        if (score <= 40) return { text: 'Equilíbrio aceitável', color: 'text-yellow-600', bg: 'bg-yellow-50', border: 'border-yellow-200' };
        return { text: 'Bom equilíbrio', color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200' };
    };

    const interpretation = getInterpretation(score);

    return (
        <div className="animate-fadeIn max-w-4xl mx-auto pb-10">
            {/* Header */}
            <div className="flex items-center gap-4 mb-6">
                <button onClick={onBack} className="text-gray-500 hover:text-gray-700 font-medium flex items-center gap-2">
                    ← Voltar
                </button>
                <div className="flex-1 text-center">
                    <h3 className="text-xl font-bold text-gray-800">Escala de Berg</h3>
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
                        onChange={(e) => setLocalData({ ...localData, data_avaliacao: e.target.value })}
                    />
                </div>
            </div>

            {/* Questions */}
            <div className="space-y-6">
                {BERG_ITEMS.map((item) => (
                    <div key={item.id} className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 animate-slideUp">
                        <h4 className="font-bold text-gray-800 mb-2">{item.title}</h4>
                        <div className="bg-blue-50 p-3 rounded-lg text-sm text-blue-800 border border-blue-100 mb-4 flex gap-2">
                            <Info size={16} className="mt-0.5 flex-shrink-0" />
                            <p className="italic">{item.instruction}</p>
                        </div>

                        <div className="space-y-2">
                            {item.options.map((option) => (
                                <label key={option.value} className="flex items-start gap-3 cursor-pointer p-2 hover:bg-gray-50 rounded-lg transition-colors">
                                    <div className="flex items-center h-5 mt-0.5">
                                        <input
                                            type="radio"
                                            name={item.id}
                                            value={option.value}
                                            checked={localData[item.id] === option.value}
                                            onChange={(e) => handleInputChange(item.id, e.target.value)}
                                            className="w-4 h-4 text-purple-600 focus:ring-purple-500 border-gray-300"
                                        />
                                    </div>
                                    <span className={`text-sm ${localData[item.id] === option.value ? 'text-gray-900 font-semibold' : 'text-gray-600'}`}>
                                        {option.label}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            {/* Floating Score Footer */}
            <div className="sticky bottom-4 mt-8 bg-white p-4 rounded-xl shadow-xl border border-gray-200 z-10 flex flex-col md:flex-row items-center justify-between gap-4 animate-slideUp">
                <div className="flex items-center gap-3">
                    <div className={`p-3 rounded-full ${interpretation.bg} ${interpretation.color}`}>
                        <Calculator size={24} />
                    </div>
                    <div>
                        <p className="text-sm text-gray-500">Score Total</p>
                        <p className="text-2xl font-bold text-gray-800">{score} / 56</p>
                    </div>
                </div>

                <div className={`flex-1 w-full text-center md:text-left px-4 py-2 ${interpretation.bg} border ${interpretation.border} rounded-lg`}>
                    <p className={`font-bold ${interpretation.color}`}>{interpretation.text}</p>
                    <p className="text-xs text-gray-600 mt-1">
                        0-20: Prejuízo | 21-40: Aceitável | 41-56: Bom
                    </p>
                </div>

                <div className="flex gap-3 w-full md:w-auto">
                    <button
                        onClick={onBack}
                        className="flex-1 md:flex-none px-6 py-3 rounded-lg font-bold border border-gray-300 text-gray-600 hover:bg-gray-50 transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        className="flex-1 md:flex-none text-white px-8 py-3 rounded-lg font-bold hover:brightness-110 transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
                        style={{ backgroundColor: color }}
                        onClick={handleSave}
                        disabled={isSaving}
                    >
                        {isSaving ? (
                            <>
                                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                                Salvando...
                            </>
                        ) : 'Salvar Avaliação'}
                    </button>
                </div>
            </div>

            <div className="h-4"></div>
        </div>
    );
};
