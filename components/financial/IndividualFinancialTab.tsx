import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';
import { Search, Calendar, Filter, Download, User, CheckCircle2, DollarSign, Clock, MoreVertical, FileText, Edit, Trash2, Ban } from 'lucide-react';

interface FinancialAppointment {
    id: string;
    patientName: string;
    patientId: string;
    professionalName: string;
    professionalId: string;
    date: Date;
    time: string;
    procedureName: string;
    procedureId: string;
    value: number;
    paid: boolean;
    status: 'realizado' | 'pendente' | 'cancelado' | 'confirmado';
    photo?: string;
    professionalPhoto?: string;
}

export const IndividualFinancialTab: React.FC = () => {
    const [appointments, setAppointments] = useState<FinancialAppointment[]>([]);
    const [loading, setLoading] = useState(true);
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);

    // Filters
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).toLocaleDateString('en-CA');
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).toLocaleDateString('en-CA');

    const [dateFrom, setDateFrom] = useState(firstDay);
    const [dateTo, setDateTo] = useState(lastDay);
    const [selectedPatient, setSelectedPatient] = useState('');
    const [selectedProfessional, setSelectedProfessional] = useState('');
    const [selectedProcedure, setSelectedProcedure] = useState('');

    // Select Options
    const [patients, setPatients] = useState<any[]>([]);
    const [professionals, setProfessionals] = useState<any[]>([]);
    const [procedures, setProcedures] = useState<any[]>([]);

    // Summary
    const [summary, setSummary] = useState({
        predicted: 0,
        received: 0,
        pending: 0,
        commission: 0,
        balance: 0
    });

    useEffect(() => {
        fetchOptions();
        fetchAppointments();

        // Realtime subscription
        const channel = supabase.channel('individual_financial')
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'AGENDAMENTOS' },
                () => fetchAppointments()
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    useEffect(() => {
        fetchAppointments();
    }, [dateFrom, dateTo, selectedPatient, selectedProfessional, selectedProcedure]);

    // Close menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (!(e.target as Element).closest('.action-menu-trigger')) {
                setOpenMenuId(null);
            }
        };
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, []);


    const fetchOptions = async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            // Patients
            const { data: pats } = await supabase
                .from('PACIENTES')
                .select('IDP, Nome')
                .eq('user_id', session.user.id);
            setPatients(pats || []);

            // Professionals
            const { data: profs } = await supabase
                .from('users') // Assuming users table holds professionals
                .select('id, nome')
                .eq('is_active', true);
            setProfessionals(profs || []);

            // Procedures
            const { data: userData } = await supabase.from('users').select('owner_id').eq('id', session.user.id).single();
            const targetUserId = userData?.owner_id || session.user.id;

            const { data: procs } = await supabase
                .from('Procedimentos')
                .select('id, nome, tipo')
                .eq('user_id', targetUserId)
                .eq('tipo', 'individual'); // Only individual procedures logic? Or fetch all but filter later? 
            // The tab is "Financeiro Individual", implying only individual type usually.
            setProcedures(procs || []);

        } catch (error) {
            console.error('Error fetching options', error);
        }
    };

    const fetchAppointments = async () => {
        setLoading(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            let query = supabase
                .from('AGENDAMENTOS')
                .select('*')
                .eq('tipoAtendimento', 'individual') // Filter by Individual Type
                .gte('horaDataInicio', `${dateFrom}T00:00:00`)
                .lte('horaDataInicio', `${dateTo}T23:59:59`)
                .order('horaDataInicio', { ascending: true });

            // Apply Filters
            if (selectedPatient) query = query.eq('IdPaciente', selectedPatient);
            if (selectedProfessional) query = query.eq('fisioterapeuta', selectedProfessional);
            if (selectedProcedure) query = query.eq('IdProcedimento', selectedProcedure);

            const { data, error } = await query;

            if (error) throw error;

            const mapped: FinancialAppointment[] = await Promise.all((data || []).map(async (item: any) => {
                // Try to fetch photos if possible, or just keep null
                // For now, let's keep it simple and fast
                return {
                    id: item.Id?.toString(),
                    patientName: item.nomePaciente || 'Paciente',
                    patientId: item.IdPaciente,
                    professionalName: item.ProfissionalNome || 'Profissional',
                    professionalId: item.fisioterapeuta,
                    date: new Date(item.horaDataInicio),
                    time: new Date(item.horaDataInicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
                    procedureName: item.ProcemimentoNome || 'Procedimento',
                    procedureId: item.IdProcedimento,
                    value: typeof item.ValorAtendimento === 'number' ? item.ValorAtendimento : parseFloat(String(item.ValorAtendimento || '0').replace('R$', '').replace(',', '.')),
                    paid: item.pago === true || item.pago === 'true',
                    status: item.AtendimentoRealizado || 'pendente'
                };
            }));

            setAppointments(mapped);
            calculateSummary(mapped);

        } catch (error) {
            console.error('Error fetching appointments:', error);
        } finally {
            setLoading(false);
        }
    };

    const calculateSummary = (data: FinancialAppointment[]) => {
        const total = data.reduce((acc, curr) => acc + (curr.value || 0), 0);
        const received = data.filter(i => i.paid).reduce((acc, curr) => acc + (curr.value || 0), 0);
        const pending = total - received;

        setSummary({
            predicted: total,
            received: received,
            pending: pending,
            commission: 0, // Need logic for commission usually from ProfessionalsTab logic
            balance: received // Simplified for now
        });
    };

    const toggleStatus = async (id: string, field: 'pago' | 'AtendimentoRealizado', currentValue: any) => {
        try {
            let newValue;
            if (field === 'pago') newValue = !currentValue;
            else newValue = currentValue === 'realizado' ? 'pendente' : 'realizado';

            const payload: any = {};
            payload[field] = newValue;
            // If paying, verify logic to create transaction? 
            // The user instruction "this financeiro pull all appointments..." suggests we manage AGENDAMENTOS here.

            const { error } = await supabase
                .from('AGENDAMENTOS')
                .update(payload)
                .eq('Id', id);

            if (error) throw error;

            // Optimistic update
            fetchAppointments();

        } catch (error) {
            console.error('Error updating status:', error);
            alert('Erro ao atualizar status');
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Tem certeza que deseja excluir este agendamento?')) return;
        try {
            const { error } = await supabase.from('AGENDAMENTOS').delete().eq('Id', id);
            if (error) throw error;
            fetchAppointments();
        } catch (error) {
            console.error('Error deleting:', error);
            alert('Erro ao excluir agendamento');
        }
    };

    // Formatting
    const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
    const getMonthName = (date: Date) => date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
    const getWeekDay = (date: Date) => date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');

    return (
        <div className="space-y-6 animate-fadeIn text-slate-600">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Faturamento previsto</p>
                    <p className="text-2xl font-bold text-slate-900">{formatCurrency(summary.predicted)}</p>
                </div>
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Receita</p>
                    <p className="text-2xl font-bold text-blue-600">{formatCurrency(summary.received)}</p>
                </div>
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Pendente</p>
                    <p className="text-2xl font-bold text-red-600">{formatCurrency(summary.pending)}</p>
                </div>
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Comissão/Pagamento</p>
                    <p className="text-2xl font-bold text-purple-600">{formatCurrency(summary.commission)}</p>
                </div>
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Saldo do período</p>
                    <p className="text-2xl font-bold text-emerald-600">{formatCurrency(summary.balance)}</p>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-end md:items-center">
                <div className="flex-1 w-full">
                    <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Buscar Paciente</label>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <select
                            value={selectedPatient}
                            onChange={(e) => setSelectedPatient(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-100 appearance-none bg-white"
                        >
                            <option value="">Todos os pacientes</option>
                            {patients.map(p => <option key={p.IDP} value={p.IDP}>{p.Nome}</option>)}
                        </select>
                    </div>
                </div>

                <div className="flex-1 w-full">
                    <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Procedimento</label>
                    <select
                        value={selectedProcedure}
                        onChange={(e) => setSelectedProcedure(e.target.value)}
                        className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-100 bg-white"
                    >
                        <option value="">Selecione por procedimento</option>
                        {procedures.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
                    </select>
                </div>

                <div className="flex-1 w-full">
                    <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Profissional</label>
                    <select
                        value={selectedProfessional}
                        onChange={(e) => setSelectedProfessional(e.target.value)}
                        className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-100 bg-white"
                    >
                        <option value="">Todos os profissionais</option>
                        {professionals.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
                    </select>
                </div>

                <div className="flex items-center gap-2">
                    <div>
                        <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">De</label>
                        <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg focus:outline-none" />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Até</label>
                        <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg focus:outline-none" />
                    </div>
                    <button className="p-2.5 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors mt-5 shadow-sm border border-indigo-100">
                        <Download size={20} />
                    </button>
                </div>
            </div>

            {/* List */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                {loading ? (
                    <div className="p-12 text-center text-slate-400">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500 mx-auto mb-4"></div>
                        Carregando agendamentos...
                    </div>
                ) : appointments.length === 0 ? (
                    <div className="p-16 text-center text-slate-400 flex flex-col items-center">
                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                            <Calendar size={32} className="opacity-50" />
                        </div>
                        <p className="font-medium text-lg text-slate-600">Nenhum agendamento encontrado</p>
                        <p className="text-sm">Tente ajustar os filtros de busca.</p>
                    </div>
                ) : (
                    <div className="divide-y divide-slate-50">
                        {appointments.map((apt) => (
                            <div key={apt.id} className="p-5 hover:bg-slate-50 transition-colors flex flex-col md:flex-row items-center gap-6 group">

                                {/* Date Box */}
                                <div className="flex flex-col items-center justify-center border-r border-slate-100 pr-6 min-w-[70px]">
                                    <span className="text-xs font-bold text-slate-300 uppercase tracking-wide">{getWeekDay(apt.date)}</span>
                                    <span className="text-2xl font-bold text-slate-600 leading-none my-1">{apt.date.getDate().toString().padStart(2, '0')}</span>
                                    <span className="text-xs font-bold text-slate-400 uppercase">{getMonthName(apt.date)}</span>
                                </div>

                                {/* Patient Info */}
                                <div className="flex-1 min-w-[200px]">
                                    <h4 className="font-bold text-slate-800 text-lg mb-1">{apt.patientName}</h4>
                                    <div className="flex items-center gap-2 text-sm text-slate-500">
                                        <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center overflow-hidden">
                                            {apt.professionalPhoto ? (
                                                <img src={apt.professionalPhoto} alt="" className="w-full h-full object-cover" />
                                            ) : (
                                                <User size={14} className="text-slate-400" />
                                            )}
                                        </div>
                                        <span className="font-medium text-slate-600">{apt.professionalName}</span>
                                        <span className="text-slate-300 mx-1">|</span>
                                        <div className="flex items-center gap-1">
                                            <Clock size={14} className="text-slate-400" />
                                            {apt.time}
                                        </div>
                                        <span className="text-slate-300 mx-1">|</span>
                                        <div className="flex items-center gap-1 text-[#7B61FF] font-medium">
                                            <span>{apt.procedureName}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Financials & Status */}
                                <div className="flex items-center gap-8 justify-between w-full md:w-auto">
                                    <div className="flex items-center gap-2">
                                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${apt.value > 0 ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-400'}`}>
                                            + {formatCurrency(apt.value)}
                                        </span>
                                        <span className="text-lg font-bold text-slate-700">{formatCurrency(apt.value)}</span>
                                    </div>

                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => toggleStatus(apt.id, 'pago', apt.paid)}
                                            className={`px-3 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1 transition-all ${apt.paid
                                                ? 'bg-slate-100 text-slate-500 border-slate-200 opacity-80'
                                                : 'bg-white text-slate-400 border-slate-200 hover:border-slate-300'}`}
                                        >
                                            <DollarSign size={14} />
                                            {apt.paid ? 'Pago' : 'Pendente'}
                                        </button>

                                        <button
                                            onClick={() => toggleStatus(apt.id, 'AtendimentoRealizado', apt.status)}
                                            className={`px-3 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1 transition-all ${apt.status === 'realizado'
                                                ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                                                : 'bg-white text-slate-400 border-slate-200 hover:border-slate-300'}`}
                                        >
                                            <CheckCircle2 size={14} />
                                            {apt.status === 'realizado' ? 'Realizado' : 'Realizar'}
                                        </button>
                                    </div>

                                    {/* Action Menu */}
                                    <div className="relative action-menu-trigger">
                                        <button
                                            onClick={() => setOpenMenuId(openMenuId === apt.id ? null : apt.id)}
                                            className="flex items-center gap-1 px-3 py-2 bg-slate-50 hover:bg-slate-100 rounded-lg text-sm font-medium text-slate-600 transition-colors"
                                        >
                                            Ações
                                            <MoreVertical size={16} />
                                        </button>

                                        {openMenuId === apt.id && (
                                            <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-10 animate-fadeIn">
                                                <button onClick={() => { toggleStatus(apt.id, 'AtendimentoRealizado', 'pendente'); setOpenMenuId(null); }} className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2">
                                                    <CheckCircle2 size={16} className="text-emerald-500" /> Marcar Realizado
                                                </button>
                                                <button onClick={() => { toggleStatus(apt.id, 'pago', false); setOpenMenuId(null); }} className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2">
                                                    <DollarSign size={16} className="text-slate-500" /> Marcar Pago
                                                </button>
                                                <button className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2">
                                                    <Ban size={16} className="text-slate-500" /> Ausência
                                                </button>
                                                <button className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2">
                                                    <FileText size={16} className="text-slate-500" /> Prontuário
                                                </button>
                                                <div className="h-px bg-slate-100 my-1 mx-2"></div>
                                                <button className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2">
                                                    <Edit size={16} className="text-slate-500" /> Editar
                                                </button>
                                                <button onClick={() => handleDelete(apt.id)} className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2">
                                                    <Trash2 size={16} /> Excluir
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};
