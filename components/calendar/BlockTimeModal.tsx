import React, { useState, useEffect } from 'react';
import { X, Lock, Clock, AlertCircle, Calendar as CalendarIcon, Unlock, CheckCircle } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface BlockTimeModalProps {
    isOpen: boolean;
    onClose: () => void;
    selectedDates: Date[];
    onSuccess: () => void;
}

export const BlockTimeModal: React.FC<BlockTimeModalProps> = ({ isOpen, onClose, selectedDates, onSuccess }) => {
    const [startTime, setStartTime] = useState('08:00');
    const [endTime, setEndTime] = useState('18:00');
    const [reason, setReason] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [existingBlocksCount, setExistingBlocksCount] = useState(0);

    // Reset and check blocks when opening
    useEffect(() => {
        if (isOpen && selectedDates.length > 0) {
            setStartTime('08:00');
            setEndTime('18:00');
            setReason('');
            checkExistingBlocks();
        }
    }, [isOpen, selectedDates]);

    const checkExistingBlocks = async () => {
        if (selectedDates.length === 0) return;

        const dateStrings = selectedDates.map(d => {
            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            return `${yyyy}-${mm}-${dd}`;
        });

        const { data, error } = await supabase
            .from('bloqueios')
            .select('data')
            .in('data', dateStrings);

        if (data) {
            // Count unique days that have at least one block
            const uniqueDays = new Set(data.map(b => b.data));
            setExistingBlocksCount(uniqueDays.size);
        }
    };

    const handleSave = async () => {
        if (!startTime || !endTime) {
            alert('Selecione os horários de início e fim.');
            return;
        }

        if (startTime >= endTime) {
            alert('O horário final deve ser maior que o inicial.');
            return;
        }

        setIsSaving(true);

        try {
            const records = selectedDates.map(date => {
                const yyyy = date.getFullYear();
                const mm = String(date.getMonth() + 1).padStart(2, '0');
                const dd = String(date.getDate()).padStart(2, '0');
                return {
                    data: `${yyyy}-${mm}-${dd}`,
                    hora_inicio: startTime,
                    hora_fim: endTime,
                    motivo: reason
                };
            });

            const { error } = await supabase
                .from('bloqueios')
                .insert(records);

            if (error) throw error;

            onSuccess();
            onClose();
            alert(`Horário bloqueado com sucesso para ${selectedDates.length} dia(s)!`);

        } catch (err) {
            console.error('Error blocking time:', err);
            alert('Erro ao bloquear horário.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleUnlock = async () => {
        if (!confirm(`Deseja realmente desbloquear os ${selectedDates.length} dias selecionados? Isso removerá todos os bloqueios destes dias.`)) return;

        setIsSaving(true);
        try {
            const dateStrings = selectedDates.map(d => {
                const yyyy = d.getFullYear();
                const mm = String(d.getMonth() + 1).padStart(2, '0');
                const dd = String(d.getDate()).padStart(2, '0');
                return `${yyyy}-${mm}-${dd}`;
            });

            const { error } = await supabase
                .from('bloqueios')
                .delete()
                .in('data', dateStrings);

            if (error) throw error;

            onSuccess();
            onClose();
            alert('Dias desbloqueados com sucesso!');
        } catch (err) {
            console.error('Error unlocking:', err);
            alert('Erro ao desbloquear dias.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleFullDayBlock = () => {
        setStartTime('00:00');
        setEndTime('23:59');
    };

    const formatDate = (date: Date) => {
        return date.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
    };

    if (!isOpen || selectedDates.length === 0) return null;

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">

                {/* Header */}
                <div className="bg-slate-800 p-6 flex items-center gap-4 text-white shrink-0">
                    <div className="bg-white/10 p-3 rounded-2xl backdrop-blur-md">
                        <Lock size={24} className="text-white" />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold">Bloquear Horário</h3>
                        <p className="text-slate-300 text-sm opacity-90">
                            {selectedDates.length === 1
                                ? formatDate(selectedDates[0])
                                : `${selectedDates.length} dias selecionados`}
                        </p>
                    </div>
                    <button onClick={onClose} className="ml-auto text-white/70 hover:text-white transition-colors">
                        <X size={24} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar">

                    {existingBlocksCount > 0 && (
                        <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl flex flex-col gap-3">
                            <div className="flex gap-3 text-amber-800 text-sm">
                                <AlertCircle size={20} className="shrink-0" />
                                <p>Alguns dos dias selecionados já possuem bloqueios ({existingBlocksCount}/{selectedDates.length}).</p>
                            </div>
                            <button
                                onClick={handleUnlock}
                                className="w-full py-2 bg-white border border-amber-200 text-amber-700 font-semibold rounded-lg hover:bg-amber-100 transition-colors flex items-center justify-center gap-2 text-sm"
                            >
                                <Unlock size={16} />
                                Desbloquear Dias Selecionados
                            </button>
                        </div>
                    )}

                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex gap-3 text-slate-600 text-sm">
                        <CalendarIcon size={20} className="shrink-0 text-slate-400" />
                        <p>Defina o intervalo de tempo para bloquear nos dias selecionados.</p>
                    </div>

                    <button
                        onClick={handleFullDayBlock}
                        type="button"
                        className="w-full py-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl font-semibold hover:bg-indigo-100 transition-colors flex items-center justify-center gap-2 text-sm"
                    >
                        <CheckCircle size={16} />
                        Bloquear Dia Todo (00:00 - 23:59)
                    </button>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                                <Clock size={16} /> Início
                            </label>
                            <input
                                type="time"
                                value={startTime}
                                onChange={(e) => setStartTime(e.target.value)}
                                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-400 outline-none font-bold text-slate-700"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                                <Clock size={16} /> Fim
                            </label>
                            <input
                                type="time"
                                value={endTime}
                                onChange={(e) => setEndTime(e.target.value)}
                                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-400 outline-none font-bold text-slate-700"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">Motivo (Opcional)</label>
                        <input
                            type="text"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Ex: Férias, Feriado..."
                            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-400 outline-none font-medium text-slate-700"
                        />
                    </div>

                </div>

                {/* Footer */}
                <div className="p-6 pt-0 shrink-0">
                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="w-full py-3.5 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-900 transition-all shadow-lg active:scale-95 disabled:opacity-70 flex items-center justify-center gap-2"
                    >
                        {isSaving ? 'Salvando...' : `Confirmar Bloqueio (${selectedDates.length})`}
                    </button>
                </div>

            </div>
        </div>
    );
};
