import React from 'react';
import { Calendar, Clock, ArrowRight, AlertCircle, X } from 'lucide-react';
import { CalendarEvent } from '../../types';
import { supabase } from '../../supabaseClient';

interface RescheduleConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (finalDate: Date) => void;
    event: CalendarEvent | null;
    newDate: Date | null;
    isSaving?: boolean;
}

export const RescheduleConfirmationModal: React.FC<RescheduleConfirmationModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    event,
    newDate,
    isSaving = false
}) => {
    const [keepTime, setKeepTime] = React.useState(true);
    const [customTime, setCustomTime] = React.useState('');
    const [blockedSlots, setBlockedSlots] = React.useState<{ start: string, end: string }[]>([]);
    const [isLoadingBlocks, setIsLoadingBlocks] = React.useState(false);

    // Reset state when opening
    React.useEffect(() => {
        if (isOpen && event && newDate) {
            setKeepTime(true);
            setCustomTime(event.time);
            fetchBlockedSlots(newDate);
        }
    }, [isOpen, event, newDate]);

    const fetchBlockedSlots = async (date: Date) => {
        setIsLoadingBlocks(true);
        try {
            const yyyy = date.getFullYear();
            const mm = String(date.getMonth() + 1).padStart(2, '0');
            const dd = String(date.getDate()).padStart(2, '0');
            const dateStr = `${yyyy}-${mm}-${dd}`;

            const { data, error } = await supabase
                .from('bloqueios')
                .select('hora_inicio, hora_fim')
                .eq('data', dateStr);

            if (data) {
                setBlockedSlots(data.map(b => ({ start: b.hora_inicio.slice(0, 5), end: b.hora_fim.slice(0, 5) })));
            }
        } catch (err) {
            console.error("Error fetching blocks", err);
        } finally {
            setIsLoadingBlocks(false);
        }
    };

    if (!isOpen || !event || !newDate) return null;

    // Helper: Check if a specific time string is blocked
    const isTimeBlocked = (timeStr: string) => {
        if (!timeStr) return false;

        // Convert to minutes for range check
        const toMinutes = (t: string) => {
            const [h, m] = t.split(':').map(Number);
            return (h * 60) + m;
        };

        const checkMinutes = toMinutes(timeStr);

        return blockedSlots.some(block => {
            const start = toMinutes(block.start);
            const end = toMinutes(block.end);
            return checkMinutes >= start && checkMinutes < end;
        });
    };

    // Helper to generate available time slots for dropdown
    const getAvailableTimeSlots = () => {
        const slots: string[] = [];
        const startHour = 6;
        const endHour = 22;

        const toMinutes = (t: string) => {
            const [h, m] = t.split(':').map(Number);
            return (h * 60) + m;
        };

        for (let h = startHour; h <= endHour; h++) {
            for (let m = 0; m < 60; m += 15) {
                const timeString = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;

                // Block logic
                const slotMin = toMinutes(timeString);
                const isBlocked = blockedSlots.some(block => {
                    const s = toMinutes(block.start);
                    const e = toMinutes(block.end);
                    return slotMin >= s && slotMin < e;
                });

                if (!isBlocked) {
                    slots.push(timeString);
                }
            }
        }
        return slots;
    };

    const timeOptions = getAvailableTimeSlots();

    // Formatação de data e hora
    const formatDate = (date: Date) => date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    // Para o evento original, usamos a string de hora dele combinada com a data dele
    const originalDateObj = new Date(event.date);
    const [origHour, origMin] = event.time.split(':');
    originalDateObj.setHours(parseInt(origHour), parseInt(origMin));

    // Calculate display date/time
    const targetDate = new Date(newDate);
    let targetTimeStr = keepTime ? event.time : customTime;

    if (targetTimeStr) {
        const [h, m] = targetTimeStr.split(':');
        if (!isNaN(parseInt(h))) {
            targetDate.setHours(parseInt(h), parseInt(m));
        }
    }

    const currentSelectionBlocked = isTimeBlocked(targetTimeStr);

    const handleConfirmClick = () => {
        if (currentSelectionBlocked) {
            alert('O horário selecionado está bloqueado. Por favor, escolha outro horário.');
            return;
        }
        onConfirm(targetDate);
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden transform transition-all scale-100">

                {/* Header */}
                <div className="bg-indigo-600 p-6 flex items-center gap-4 text-white">
                    <div className="bg-white/20 p-3 rounded-2xl backdrop-blur-md">
                        <Clock size={28} className="text-white" />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold">Confirmar Reagendamento</h3>
                        <p className="text-indigo-100 text-sm opacity-90">Alteração de horário</p>
                    </div>
                    <button onClick={onClose} className="ml-auto text-white/70 hover:text-white transition-colors">
                        <X size={24} />
                    </button>
                </div>

                <div className="p-6 space-y-6">

                    {/* Visual Comparison */}
                    <div className="flex flex-col gap-4 relative">
                        {/* From */}
                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 relative group hover:border-red-200 transition-colors">
                            <span className="absolute top-3 right-3 text-xs font-bold text-slate-400 uppercase tracking-wider">De</span>
                            <div className="flex items-center gap-3 mb-2">
                                <div className="w-2 h-2 rounded-full bg-red-500"></div>
                                <span className="text-sm text-slate-500 font-medium line-through decoration-red-300">Anterior</span>
                            </div>
                            <div className="flex items-end gap-2">
                                <span className="text-lg font-bold text-slate-700">{formatDate(originalDateObj)}</span>
                            </div>
                            <div className="text-2xl font-black text-slate-800 tracking-tight mt-1">
                                {event.time}
                            </div>
                        </div>

                        {/* Arrow Indicator */}
                        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white border border-slate-200 p-2 rounded-full shadow-lg z-10 text-indigo-500">
                            <ArrowRight size={20} />
                        </div>

                        {/* To */}
                        <div className={`p-4 rounded-2xl border relative group transition-colors ${currentSelectionBlocked ? 'bg-red-50 border-red-200' : 'bg-indigo-50 border-indigo-100 hover:border-indigo-300'}`}>
                            <span className={`absolute top-3 right-3 text-xs font-bold uppercase tracking-wider ${currentSelectionBlocked ? 'text-red-400' : 'text-indigo-300'}`}>Para</span>
                            <div className="flex items-center gap-3 mb-2">
                                <div className={`w-2 h-2 rounded-full ${currentSelectionBlocked ? 'bg-red-500' : 'bg-emerald-500'}`}></div>
                                <span className={`text-sm font-medium ${currentSelectionBlocked ? 'text-red-600' : 'text-indigo-600'}`}>Novo Horário</span>
                            </div>
                            <div className="flex items-end gap-2">
                                <span className={`text-lg font-bold ${currentSelectionBlocked ? 'text-red-800' : 'text-indigo-900'}`}>{formatDate(targetDate)}</span>
                            </div>
                            <div className="mt-2">
                                {!keepTime ? (
                                    // Custom Time Dropdown
                                    <select
                                        value={customTime}
                                        onChange={(e) => setCustomTime(e.target.value)}
                                        className={`text-xl font-bold bg-white border rounded-lg px-2 py-1 w-full focus:outline-none focus:ring-2 ${currentSelectionBlocked ? 'border-red-300 text-red-700 focus:ring-red-400' : 'border-indigo-200 text-indigo-700 focus:ring-indigo-400'}`}
                                    >
                                        <option value="" disabled>Selecione...</option>
                                        {timeOptions.map(t => (
                                            <option key={t} value={t}>{t}</option>
                                        ))}
                                        {/* If current value is blocked/not in options, show it disabled */}
                                        {customTime && !timeOptions.includes(customTime) && (
                                            <option value={customTime} disabled>{customTime} (Bloqueado)</option>
                                        )}
                                    </select>
                                ) : (
                                    <div className="flex items-center gap-2">
                                        <div className={`text-2xl font-black tracking-tight ${currentSelectionBlocked ? 'text-red-600 line-through decoration-red-400' : 'text-indigo-700'}`}>
                                            {event.time}
                                        </div>
                                        {currentSelectionBlocked && <span className="text-xs font-bold text-red-500 bg-red-100 px-2 py-1 rounded-full">Bloqueado</span>}
                                    </div>
                                )}
                            </div>
                            {currentSelectionBlocked && (
                                <p className="text-xs text-red-600 mt-2 font-medium">Este horário está bloqueado nesta data.</p>
                            )}
                        </div>
                    </div>

                    {/* Time Options */}
                    <div className="flex flex-col gap-3">
                        <p className="text-sm font-semibold text-slate-700">Deseja manter o horário original ({event.time})?</p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setKeepTime(true)}
                                className={`flex-1 py-2 px-3 rounded-xl border text-sm font-medium transition-all ${keepTime
                                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md transform scale-105'
                                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                            >
                                Sim, manter
                            </button>
                            <button
                                onClick={() => {
                                    setKeepTime(false);
                                    // If current time is blocked, try to find first available slot
                                    if (isTimeBlocked(event.time)) {
                                        const avail = getAvailableTimeSlots();
                                        if (avail.length > 0) setCustomTime(avail[0]);
                                        else setCustomTime(event.time);
                                    } else {
                                        setCustomTime(event.time);
                                    }
                                }}
                                className={`flex-1 py-2 px-3 rounded-xl border text-sm font-medium transition-all ${!keepTime
                                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md transform scale-105'
                                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                            >
                                Não, alterar
                            </button>
                        </div>
                    </div>

                    <div className="bg-orange-50 p-4 rounded-xl flex items-start gap-3 border border-orange-100">
                        <AlertCircle className="text-orange-500 shrink-0 mt-0.5" size={20} />
                        <p className="text-sm text-orange-700 leading-relaxed">
                            Você está movendo o atendimento de <strong>{event.patientName}</strong>. O paciente será notificado automaticamente se esta opção estiver ativa.
                        </p>
                    </div>

                </div>

                {/* Actions */}
                <div className="p-6 pt-0 flex items-center gap-3">
                    <button
                        onClick={onClose}
                        disabled={isSaving}
                        className="flex-1 py-3.5 px-4 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-colors disabled:opacity-50"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={handleConfirmClick}
                        disabled={isSaving || currentSelectionBlocked}
                        className={`flex-1 py-3.5 px-4 rounded-xl font-bold shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 ${isSaving || currentSelectionBlocked
                                ? 'bg-gray-400 text-gray-200 cursor-not-allowed shadow-none'
                                : 'bg-[#7B61FF] text-white hover:bg-[#6a51e6] shadow-indigo-200'
                            }`}
                    >
                        {isSaving ? (
                            <>
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Salvando...
                            </>
                        ) : (
                            <>Confirmar Troca</>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};
