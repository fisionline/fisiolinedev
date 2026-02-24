import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';
import {
    Calendar,
    ChevronDown,
    FileText,
    Search,
    Clock,
    CheckCircle2,
    XCircle,
    MoreVertical,
    Check,
    Filter,
    ArrowRight,
    Download,
    DollarSign,
    MessageSquare,
    Trash2
} from 'lucide-react';

interface PatientAppointmentsProps {
    patientId: string;
    patientName: string;
    patientPhone?: string;
    color?: string;
}

interface AppointmentRecord {
    id: string;
    data: string;
    procedimento: string;
    valor: number;
    status: 'realizado' | 'pendente' | 'cancelado' | 'falta';
    pago: boolean;
}

const hexToRgba = (hex: string, alpha: number) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const PatientAppointments: React.FC<PatientAppointmentsProps> = ({ patientId, patientName, patientPhone, color = '#7B61FF' }) => {
    const [activeSubTab, setActiveSubTab] = useState<'agendamentos' | 'mensagens'>('agendamentos');
    const [messages, setMessages] = useState<any[]>([]);
    const [msgLoading, setMsgLoading] = useState(false);
    const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);
    const [messageForm, setMessageForm] = useState({
        message: '',
        date: '',
        time: ''
    });

    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

    const [records, setRecords] = useState<AppointmentRecord[]>([]);
    const [loading, setLoading] = useState(false);
    const [startDate, setStartDate] = useState(() => {
        const d = new Date();
        d.setFullYear(d.getFullYear() - 1);
        return d.toISOString().split('T')[0];
    });
    const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedProcedure, setSelectedProcedure] = useState<string>('all');
    const [procedures, setProcedures] = useState<string[]>([]);
    const [actionMenuOpen, setActionMenuOpen] = useState<string | null>(null);
    const [menuPosition, setMenuPosition] = useState<{ top: number, left: number } | null>(null);
    const [confirmModal, setConfirmModal] = useState<{
        isOpen: boolean;
        id: string;
        currentStatus: boolean;
        type: 'realizado' | 'pago';
    }>({ isOpen: false, id: '', currentStatus: false, type: 'realizado' });
    const [absenceModal, setAbsenceModal] = useState<{
        isOpen: boolean;
        id: string;
        motivo: string;
        descricao: string;
    }>({ isOpen: false, id: '', motivo: '', descricao: '' });
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        if (patientId) {
            fetchAppointments();
        }
    }, [patientId, startDate, endDate, selectedProcedure]);

    useEffect(() => {
        if (activeSubTab === 'mensagens' && patientPhone) {
            fetchMessages();
        }
    }, [activeSubTab, patientPhone]);

    const fetchMessages = async () => {
        setMsgLoading(true);
        try {
            // Fetch ALL scheduled messages for the clinic (since backend doesn't filter perfectly yet)
            // But ideally we filter by phone
            const { data, error } = await supabase
                .from('whatsapp_schedule')
                .select('*')
                .order('scheduled_at', { ascending: true });

            if (error) throw error;

            // Filter locally by patient phone (sanitize both) and type
            const cleanPhone = patientPhone?.replace(/\D/g, '') || '';
            const filtered = (data || []).filter((msg: any) => {
                const msgPhone = msg.patient_phone?.replace(/\D/g, '') || '';
                // Check if phones match (allow for 55 prefix difference)
                const phoneMatch = msgPhone.includes(cleanPhone) || cleanPhone.includes(msgPhone);

                // Show ONLY messages created via this specific manual flow
                const typeMatch = msg.type === 'prontuario_manual';

                return phoneMatch && typeMatch;
            });

            setMessages(filtered);
        } catch (error) {
            console.error('Error fetching messages:', error);
        } finally {
            setMsgLoading(false);
        }
    };

    const handleScheduleMessage = async () => {
        if (!messageForm.message || !messageForm.date || !messageForm.time) {
            alert('Preencha todos os campos!');
            return;
        }

        setMsgLoading(true);
        try {
            const scheduledAt = new Date(`${messageForm.date}T${messageForm.time}:00`).toISOString();

            const response = await fetch(`${API_URL}/api/whatsapp/schedule`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
                },
                body: JSON.stringify({
                    patientName,
                    phone: patientPhone,
                    message: messageForm.message,
                    scheduledAt,
                    type: 'prontuario_manual' // Specific type to isolate this flow
                })
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || 'Failed to schedule');
            }

            alert('Mensagem agendada com sucesso!');
            setIsMessageModalOpen(false);
            setMessageForm({ message: '', date: '', time: '' });
            fetchMessages(); // Refresh list

        } catch (error: any) {
            console.error('Error scheduling message:', error);
            alert('Erro ao agendar: ' + error.message);
        } finally {
            setMsgLoading(false);
        }
    };

    const handleDeleteMessage = async (id: number) => {
        if (!confirm('Tem certeza que deseja cancelar essa mensagem agendada?')) return;

        try {
            const { error } = await supabase
                .from('whatsapp_schedule')
                .delete()
                .eq('id', id);

            if (error) throw error;

            setMessages(prev => prev.filter(m => m.id !== id));
        } catch (error) {
            console.error('Error deleting message:', error);
            alert('Erro ao deletar mensagem.');
        }
    };

    const fetchAppointments = async () => {
        setLoading(true);
        try {
            let query = supabase
                .from('AGENDAMENTOS')
                .select('*')
                .eq('IdPaciente', patientId)
                .order('horaDataInicio', { ascending: false });

            if (startDate) query = query.gte('horaDataInicio', `${startDate}T00:00:00`);
            if (endDate) query = query.lte('horaDataInicio', `${endDate}T23:59:59`);

            const { data, error } = await query;
            if (error) throw error;

            const formatted: AppointmentRecord[] = (data || []).map(appt => ({
                id: String(appt.Id),
                data: appt.horaDataInicio,
                procedimento: appt.ProcedimentoNome || appt.ProcemimentoNome || 'Procedimento',
                valor: appt.ValorAtendimento || 0,
                status: appt.AtendimentoRealizado === 'true' ? 'realizado' : 'pendente',
                pago: appt.AtendimentoPago === 'true'
            }));

            // Filter by procedure if selected
            let filtered = formatted;
            if (selectedProcedure !== 'all') {
                filtered = formatted.filter(r => r.procedimento === selectedProcedure);
            }

            setRecords(filtered);

            // Extract unique procedures for the filter
            if (procedures.length === 0) {
                const uniqueProcs = Array.from(new Set(formatted.map(r => r.procedimento))).filter(Boolean);
                setProcedures(uniqueProcs);
            }

        } catch (error) {
            console.error('Error fetching appointments:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateStr: string) => {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleDateString('pt-BR');
    };

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value);
    };

    const handleToggleStatus = async (appointmentId: string, field: string, currentValue: boolean) => {
        try {
            const { error } = await supabase
                .from('AGENDAMENTOS')
                .update({ [field]: (!currentValue).toString() })
                .eq('Id', appointmentId);

            if (error) throw error;

            // Update local state
            setRecords(prev => prev.map(r => {
                if (r.id === appointmentId) {
                    if (field === 'AtendimentoRealizado') {
                        return { ...r, status: !currentValue ? 'realizado' : 'pendente' };
                    }
                    if (field === 'AtendimentoPago') {
                        return { ...r, pago: !currentValue };
                    }
                }
                return r;
            }));

            setActionMenuOpen(null);
        } catch (error) {
            console.error(`Error updating ${field}:`, error);
            alert('Erro ao atualizar status.');
        }
    };

    const handleSaveAbsence = async () => {
        if (!absenceModal.motivo) {
            alert('Por favor, selecione um motivo.');
            return;
        }

        setProcessing(true);
        try {
            const { error } = await supabase
                .from('AGENDAMENTOS')
                .update({
                    AtendimentoRealizado: 'false',
                    Falta: 'true',
                    MotivoFalta: absenceModal.motivo,
                    DescricaoFalta: absenceModal.descricao
                })
                .eq('Id', absenceModal.id);

            if (error) throw error;

            setRecords(prev => prev.map(r =>
                r.id === absenceModal.id ? { ...r, status: 'falta' } : r
            ));

            setAbsenceModal({ ...absenceModal, isOpen: false });
        } catch (error) {
            console.error('Error saving absence:', error);
            alert('Erro ao salvar justificativa.');
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div className="flex flex-col gap-6 animate-fadeIn pb-20">
            {/* Header with Title and Report Button */}
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold text-gray-800">Agendamentos</h2>
                <button
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-bold transition-all shadow-lg hover:brightness-110 active:scale-95"
                    style={{ backgroundColor: color, boxShadow: `0 8px 15px -3px ${hexToRgba(color, 0.4)}` }}
                >
                    <FileText size={20} />
                    Gerar Relatório
                </button>
            </div>

            {/* Sub Tabs */}
            <div className="flex border-b border-gray-100 w-full">
                <button
                    onClick={() => setActiveSubTab('agendamentos')}
                    className={`px-6 py-3 border-b-2 font-bold text-sm transition-all ${activeSubTab === 'agendamentos' ? '' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
                    style={activeSubTab === 'agendamentos' ? { color: color, borderColor: color } : undefined}
                >
                    Agendamentos
                </button>
                <button
                    onClick={() => setActiveSubTab('mensagens')}
                    className={`px-6 py-3 border-b-2 font-bold text-sm transition-all ${activeSubTab === 'mensagens' ? '' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
                    style={activeSubTab === 'mensagens' ? { color: color, borderColor: color } : undefined}
                >
                    Mensagens
                </button>
            </div>

            {activeSubTab === 'agendamentos' ? (
                <div className="space-y-6">
                    {/* Filters Section */}
                    <div className="flex flex-wrap items-end justify-between gap-6">
                        <h3 className="text-gray-800 font-bold text-xl">Atendimentos</h3>

                        <div className="flex flex-wrap items-end gap-4">
                            {/* Date Initial */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-sm font-bold text-gray-500">Inicial</label>
                                <input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 outline-none transition-all shadow-sm"
                                    style={{ '--tw-ring-color': hexToRgba(color, 0.3) } as React.CSSProperties}
                                />
                            </div>

                            {/* Date Final */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-sm font-bold text-gray-500">Final</label>
                                <input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 outline-none transition-all shadow-sm"
                                    style={{ '--tw-ring-color': hexToRgba(color, 0.3) } as React.CSSProperties}
                                />
                            </div>

                            {/* Procedure Select */}
                            <div className="flex flex-col gap-1.5 min-w-[200px]">
                                <label className="text-sm font-bold text-gray-500">Procedimento</label>
                                <select
                                    value={selectedProcedure}
                                    onChange={(e) => setSelectedProcedure(e.target.value)}
                                    className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 outline-none transition-all shadow-sm appearance-none cursor-pointer pr-10"
                                    style={{ '--tw-ring-color': hexToRgba(color, 0.3) } as React.CSSProperties}
                                >
                                    <option value="all">Selecione</option>
                                    {procedures.map((proc, idx) => (
                                        <option key={idx} value={proc}>{proc}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Table Section */}
                    <div className="bg-white border border-gray-100 rounded-3xl overflow-hidden shadow-sm">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-gray-50/50 border-b border-gray-100">
                                    <th className="px-8 py-5 text-gray-400 font-bold text-xs uppercase tracking-wider">DATA</th>
                                    <th className="px-8 py-5 text-gray-400 font-bold text-xs uppercase tracking-wider">PROCEDIMENTO</th>
                                    <th className="px-8 py-5 text-gray-400 font-bold text-xs uppercase tracking-wider">Valor</th>
                                    <th className="px-8 py-5 text-gray-400 font-bold text-xs uppercase tracking-wider text-center">STATUS</th>
                                    <th className="px-8 py-5"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {loading ? (
                                    <tr>
                                        <td colSpan={5} className="px-8 py-20 text-center">
                                            <div className="flex flex-col items-center gap-3">
                                                <div className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin" style={{ borderColor: hexToRgba(color, 0.2), borderTopColor: color }}></div>
                                                <span className="text-gray-400 text-sm">Carregando agendamentos...</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : records.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-8 py-20 text-center">
                                            <div className="flex flex-col items-center gap-3">
                                                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center text-gray-300">
                                                    <Calendar size={32} />
                                                </div>
                                                <span className="text-gray-500 font-medium">Nenhum agendamento encontrado.</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    records.map((record) => (
                                        <tr key={record.id} className="hover:bg-gray-50/50 transition-colors group">
                                            <td className="px-8 py-6 text-sm font-bold text-gray-700">
                                                {formatDate(record.data)}
                                            </td>
                                            <td className="px-8 py-6 text-sm text-gray-500 font-medium">
                                                {record.procedimento}
                                            </td>
                                            <td className="px-8 py-6 text-sm text-gray-700 font-bold">
                                                {formatCurrency(record.valor)}
                                            </td>
                                            <td className="px-8 py-6">
                                                <div className="flex justify-center">
                                                    <div
                                                        className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold border ${record.status === 'realizado'
                                                            ? 'bg-green-50 text-green-600 border-green-200'
                                                            : 'bg-orange-50 text-orange-600 border-orange-200'
                                                            }`}
                                                    >
                                                        {record.status === 'realizado' ? <CheckCircle2 size={14} /> : <Clock size={14} />}
                                                        {record.status === 'realizado' ? 'Realizado' : 'Não Realizado'}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6 text-right">
                                                <button
                                                    onClick={(e) => {
                                                        const rect = e.currentTarget.getBoundingClientRect();
                                                        setMenuPosition({ top: rect.bottom + 5, left: rect.right - 160 });
                                                        setActionMenuOpen(actionMenuOpen === record.id ? null : record.id);
                                                        e.stopPropagation();
                                                    }}
                                                    className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs transition-colors"
                                                >
                                                    Ações
                                                    <ChevronDown size={14} className={`transition-transform duration-200 ${actionMenuOpen === record.id ? 'rotate-180' : ''}`} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Header with Add Button */}
                    <div className="flex justify-between items-center">
                        <h3 className="text-gray-800 font-bold text-xl">Mensagens Agendadas</h3>
                        <button
                            onClick={() => setIsMessageModalOpen(true)}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl text-white font-bold text-sm transition-all shadow-md hover:brightness-110 active:scale-95"
                            style={{ backgroundColor: color }}
                        >
                            <Calendar size={16} />
                            Agendar mensagem
                        </button>
                    </div>

                    {/* Messages Table */}
                    <div className="bg-white border border-gray-100 rounded-3xl overflow-hidden shadow-sm">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-gray-50/50 border-b border-gray-100">
                                    <th className="px-8 py-5 text-gray-400 font-bold text-xs uppercase tracking-wider">DATA / HORA</th>
                                    <th className="px-8 py-5 text-gray-400 font-bold text-xs uppercase tracking-wider">MENSAGEM</th>
                                    <th className="px-8 py-5 text-gray-400 font-bold text-xs uppercase tracking-wider text-center">STATUS</th>
                                    <th className="px-8 py-5 text-gray-400 font-bold text-xs uppercase tracking-wider text-right">AÇÃO</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {msgLoading ? (
                                    <tr>
                                        <td colSpan={4} className="px-8 py-20 text-center">
                                            <div className="flex flex-col items-center gap-3">
                                                <div className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin" style={{ borderColor: hexToRgba(color, 0.2), borderTopColor: color }}></div>
                                                <span className="text-gray-400 text-sm">Carregando mensagens...</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : messages.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="px-8 py-20 text-center">
                                            <div className="flex flex-col items-center gap-3">
                                                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center text-gray-300">
                                                    <MessageSquare size={32} />
                                                </div>
                                                <span className="text-gray-500 font-medium">Nenhuma mensagem agendada.</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    messages.map((msg) => (
                                        <tr key={msg.id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-8 py-6 text-sm font-bold text-gray-700">
                                                {new Date(msg.scheduled_at).toLocaleString('pt-BR')}
                                            </td>
                                            <td className="px-8 py-6 text-sm text-gray-500 font-medium max-w-md truncate" title={msg.message_body}>
                                                {msg.message_body}
                                            </td>
                                            <td className="px-8 py-6">
                                                <div className="flex justify-center">
                                                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${msg.status === 'sent' ? 'bg-green-100 text-green-700' :
                                                        msg.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                                            'bg-gray-100 text-gray-700'
                                                        }`}>
                                                        {msg.status === 'sent' ? 'Enviado' :
                                                            msg.status === 'pending' ? 'Pendente' : msg.status}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6 text-right">
                                                {msg.status === 'pending' && (
                                                    <button
                                                        onClick={() => handleDeleteMessage(msg.id)}
                                                        className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Cancelar mensagem"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {actionMenuOpen && menuPosition && (
                <div
                    className="fixed z-[100] bg-white rounded-2xl shadow-2xl border border-gray-100 py-2 w-48 animate-fadeIn"
                    style={{ top: menuPosition.top, left: menuPosition.left }}
                    onClick={(e) => e.stopPropagation()}
                >
                    {records.find(r => r.id === actionMenuOpen) && (
                        <>
                            <button
                                onClick={() => {
                                    const record = records.find(r => r.id === actionMenuOpen);
                                    if (record) {
                                        setConfirmModal({
                                            isOpen: true,
                                            id: record.id,
                                            currentStatus: record.status === 'realizado',
                                            type: 'realizado'
                                        });
                                    }
                                    setActionMenuOpen(null);
                                }}
                                className="w-full px-4 py-2.5 text-left text-sm font-bold text-gray-700 hover:bg-gray-50 flex items-center gap-3 transition-colors"
                            >
                                <CheckCircle2 size={18} className={records.find(r => r.id === actionMenuOpen)?.status === 'realizado' ? "text-green-500" : "text-gray-400"} />
                                Realizado
                            </button>
                            <button
                                onClick={() => {
                                    const record = records.find(r => r.id === actionMenuOpen);
                                    if (record) {
                                        setConfirmModal({
                                            isOpen: true,
                                            id: record.id,
                                            currentStatus: record.pago || false,
                                            type: 'pago'
                                        });
                                    }
                                    setActionMenuOpen(null);
                                }}
                                className="w-full px-4 py-2.5 text-left text-sm font-bold text-gray-700 hover:bg-gray-50 flex items-center gap-3 transition-colors"
                            >
                                <DollarSign size={18} className={records.find(r => r.id === actionMenuOpen)?.pago ? "text-green-500" : "text-gray-400"} />
                                Pago
                            </button>
                            <button
                                onClick={() => {
                                    setAbsenceModal({
                                        isOpen: true,
                                        id: actionMenuOpen || '',
                                        motivo: '',
                                        descricao: ''
                                    });
                                    setActionMenuOpen(null);
                                }}
                                className="w-full px-4 py-2.5 text-left text-sm font-bold text-gray-700 hover:bg-gray-50 flex items-center gap-3 transition-colors"
                            >
                                <MessageSquare size={18} className="text-gray-400" />
                                Ausência
                            </button>
                        </>
                    )}
                </div>
            )}

            {/* Confirmation Modal */}
            {confirmModal.isOpen && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fadeIn">
                    <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden animate-slideUp p-8">
                        <div className="flex flex-col items-start gap-6">
                            {/* Icon Wrapper */}
                            <div className={`w-16 h-16 rounded-full flex items-center justify-center relative ${confirmModal.type === 'realizado' ? 'bg-blue-50' : 'bg-green-50'}`}>
                                <div className={`absolute inset-0 rounded-full animate-ping opacity-20 ${confirmModal.type === 'realizado' ? 'bg-blue-100/50' : 'bg-green-100/50'}`}></div>
                                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${confirmModal.type === 'realizado' ? 'bg-blue-100' : 'bg-green-100'}`}>
                                    {confirmModal.type === 'realizado' ? (
                                        <Check size={32} className="text-blue-500 stroke-[3px]" />
                                    ) : (
                                        <DollarSign size={32} className="text-green-600 stroke-[3px]" />
                                    )}
                                </div>
                            </div>

                            <h3 className="text-2xl font-bold text-gray-900 leading-tight">
                                {confirmModal.type === 'realizado'
                                    ? 'Sessão realizada com sucesso?'
                                    : 'Pagamento recebido?'}
                            </h3>

                            <div className="flex gap-4 w-full pt-2">
                                <button
                                    onClick={() => setConfirmModal({ ...confirmModal, isOpen: false })}
                                    className={`flex-1 py-4 border-2 rounded-2xl font-bold text-lg transition-all active:scale-95 bg-white ${confirmModal.type === 'realizado'
                                        ? 'border-blue-200 text-blue-600 hover:bg-blue-50/30'
                                        : 'border-green-200 text-green-700 hover:bg-green-50/30'
                                        }`}
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={async () => {
                                        setProcessing(true);
                                        const field = confirmModal.type === 'realizado' ? 'AtendimentoRealizado' : 'AtendimentoPago';
                                        await handleToggleStatus(confirmModal.id, field, confirmModal.currentStatus);
                                        setConfirmModal({ ...confirmModal, isOpen: false });
                                        setProcessing(false);
                                    }}
                                    disabled={processing}
                                    className={`flex-1 py-4 text-white rounded-2xl font-bold text-lg shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 ${confirmModal.type === 'realizado'
                                        ? 'bg-blue-600 shadow-blue-200 hover:brightness-110'
                                        : 'bg-green-600 shadow-green-200 hover:brightness-110'
                                        }`}
                                >
                                    {processing ? (
                                        <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        'Sim'
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Absence Modal */}
            {absenceModal.isOpen && (
                <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fadeIn text-left">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-slideUp">
                        <div className="p-6 space-y-4">
                            <h3 className="text-2xl font-bold text-gray-800">Justificar Ausência</h3>
                            <p className="text-gray-500 font-medium">{patientName}</p>

                            <hr className="border-gray-100" />

                            <div className="space-y-4 pt-2">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5 text-left">Motivo</label>
                                    <div className="relative">
                                        <select
                                            value={absenceModal.motivo}
                                            onChange={(e) => setAbsenceModal(prev => ({ ...prev, motivo: e.target.value }))}
                                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 outline-none transition-all appearance-none cursor-pointer pr-10"
                                            style={{ '--tw-ring-color': hexToRgba(color, 0.3) } as React.CSSProperties}
                                        >
                                            <option value="">Selecione um motivo</option>
                                            <option value="Paciente esqueceu">Paciente esqueceu</option>
                                            <option value="Imprevisto pessoal">Imprevisto pessoal</option>
                                            <option value="Doença">Doença</option>
                                            <option value="Trabalho">Trabalho</option>
                                            <option value="Outro">Outro</option>
                                        </select>
                                        <ChevronDown size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5 text-left">Descrição</label>
                                    <textarea
                                        value={absenceModal.descricao}
                                        onChange={(e) => setAbsenceModal(prev => ({ ...prev, descricao: e.target.value }))}
                                        placeholder="Descrição"
                                        rows={4}
                                        className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 outline-none transition-all resize-none shadow-sm"
                                        style={{ '--tw-ring-color': hexToRgba(color, 0.3) } as React.CSSProperties}
                                    />
                                </div>
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button
                                    onClick={() => setAbsenceModal({ ...absenceModal, isOpen: false })}
                                    className="flex-1 py-3 bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-xl font-bold text-sm shadow-sm transition-all active:scale-95"
                                >
                                    Fechar
                                </button>
                                <button
                                    onClick={handleSaveAbsence}
                                    disabled={processing}
                                    className="flex-1 py-3 bg-green-500 hover:bg-green-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-green-100 transition-all active:scale-95 flex items-center justify-center gap-2"
                                >
                                    {processing ? (
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        'Salvar alterações'
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Message Modal */}
            {isMessageModalOpen && (
                <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fadeIn text-left">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-slideUp">
                        <div className="p-6 space-y-4">
                            <h3 className="text-2xl font-bold text-gray-800">Agendar Mensagem</h3>
                            <p className="text-gray-500 font-medium">Para: {patientName}</p>

                            <hr className="border-gray-100" />

                            <div className="space-y-4 pt-2">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Mensagem</label>
                                    <textarea
                                        value={messageForm.message}
                                        onChange={(e) => setMessageForm(prev => ({ ...prev, message: e.target.value }))}
                                        placeholder="Digite sua mensagem..."
                                        rows={4}
                                        className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 outline-none transition-all resize-none shadow-sm"
                                        style={{ '--tw-ring-color': hexToRgba(color, 0.3) } as React.CSSProperties}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-1.5">Data</label>
                                        <input
                                            type="date"
                                            value={messageForm.date}
                                            onChange={(e) => setMessageForm(prev => ({ ...prev, date: e.target.value }))}
                                            className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 outline-none transition-all shadow-sm"
                                            style={{ '--tw-ring-color': hexToRgba(color, 0.3) } as React.CSSProperties}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-1.5">Horário</label>
                                        <input
                                            type="time"
                                            value={messageForm.time}
                                            onChange={(e) => setMessageForm(prev => ({ ...prev, time: e.target.value }))}
                                            className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 outline-none transition-all shadow-sm"
                                            style={{ '--tw-ring-color': hexToRgba(color, 0.3) } as React.CSSProperties}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button
                                    onClick={() => setIsMessageModalOpen(false)}
                                    className="flex-1 py-3 bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-xl font-bold text-sm shadow-sm transition-all active:scale-95"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={handleScheduleMessage}
                                    disabled={msgLoading}
                                    className="flex-1 py-3 text-white rounded-xl font-bold text-sm shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2"
                                    style={{ backgroundColor: color, boxShadow: `0 4px 14px 0 ${hexToRgba(color, 0.4)}` }}
                                >
                                    {msgLoading ? (
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        'Agendar'
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
