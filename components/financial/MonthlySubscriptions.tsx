import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';
import { Search, Calendar, Download, User, CheckCircle2, DollarSign, MoreVertical, FileText, Edit, Trash2, Ban } from 'lucide-react';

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

export const MonthlySubscriptions: React.FC = () => {
    const [appointments, setAppointments] = useState<FinancialAppointment[]>([]);
    const [loading, setLoading] = useState(true);
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);

    // Filters
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).toLocaleDateString('en-CA');
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).toLocaleDateString('en-CA');

    const [dateFrom, setDateFrom] = useState(firstDay);
    const [dateTo, setDateTo] = useState(lastDay);
    const [selectedProfessional, setSelectedProfessional] = useState('');
    const [selectedPatient, setSelectedPatient] = useState('');

    // Select Options
    const [professionals, setProfessionals] = useState<any[]>([]);
    const [patients, setPatients] = useState<any[]>([]);

    // Summary
    const [summary, setSummary] = useState({
        total: 0,
        paid: 0,
        pending: 0,
        commission: 0,
        balance: 0
    });

    useEffect(() => {
        fetchOptions();
        fetchAppointments();

        // Realtime subscription
        const channel = supabase.channel('monthly_financial')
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
    }, [dateFrom, dateTo, selectedProfessional, selectedPatient]);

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

            // Professionals
            const { data: profs } = await supabase
                .from('users')
                .select('id, nome')
                .eq('is_active', true);
            setProfessionals(profs || []);

            // Patients
            const { data: pats } = await supabase
                .from('PACIENTES')
                .select('IDP, Nome')
                .eq('user_id', session.user.id);
            setPatients(pats || []);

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
                .eq('tipoAtendimento', 'mensal') // Filter by Monthly Type
                .gte('horaDataInicio', `${dateFrom}T00:00:00`)
                .lte('horaDataInicio', `${dateTo}T23:59:59`)
                .order('horaDataInicio', { ascending: true });

            // Apply Filters
            if (selectedProfessional) query = query.eq('fisioterapeuta', selectedProfessional);
            if (selectedPatient) query = query.eq('IdPaciente', selectedPatient);

            const { data, error } = await query;

            if (error) throw error;

            const mapped: FinancialAppointment[] = await Promise.all((data || []).map(async (item: any) => {
                return {
                    id: item.Id?.toString(),
                    patientName: item.nomePaciente || 'Paciente',
                    patientId: item.IdPaciente,
                    professionalName: item.ProfissionalNome || 'Profissional',
                    professionalId: item.fisioterapeuta,
                    date: new Date(item.horaDataInicio),
                    time: new Date(item.horaDataInicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
                    procedureName: item.ProcemimentoNome || 'Mensalidade',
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
        const paid = data.filter(i => i.paid).reduce((acc, curr) => acc + (curr.value || 0), 0);
        const pending = total - paid;

        // Placeholder for commission calculation (e.g., 10% for now or 0 if unknown)
        const commissionRate = 0.1;
        const commission = paid * commissionRate;
        const balance = paid - commission;

        setSummary({
            total,
            paid,
            pending,
            commission,
            balance
        });
    };

    const toggleStatus = async (id: string, field: 'pago' | 'AtendimentoRealizado', currentValue: any) => {
        try {
            let newValue;
            if (field === 'pago') newValue = !currentValue;
            else newValue = currentValue === 'realizado' ? 'pendente' : 'realizado';

            const payload: any = {};
            payload[field] = newValue;

            const { error } = await supabase
                .from('AGENDAMENTOS')
                .update(payload)
                .eq('Id', id);

            if (error) throw error;
            fetchAppointments();
        } catch (error) {
            console.error('Error updating status:', error);
            alert('Erro ao atualizar status');
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Tem certeza que deseja excluir esta mensalidade?')) return;
        try {
            const { error } = await supabase.from('AGENDAMENTOS').delete().eq('Id', id);
            if (error) throw error;
            fetchAppointments();
        } catch (error) {
            console.error('Error deleting:', error);
            alert('Erro ao excluir mensalidade');
        }
    };

    // Formatting
    const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

    return (
        <div className="space-y-6 animate-fadeIn text-slate-600">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                    <p className="text-2xl font-bold text-emerald-500">{formatCurrency(summary.total)}</p>
                    <p className="text-xs text-slate-400">Total de mensalidade</p>
                </div>
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                    <p className="text-2xl font-bold text-blue-500">{formatCurrency(summary.paid)}</p>
                    <p className="text-xs text-slate-400">Pagas</p>
                </div>
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                    <p className="text-2xl font-bold text-red-500">{formatCurrency(summary.pending)}</p>
                    <p className="text-xs text-slate-400">Pendentes</p>
                </div>
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                    <p className="text-2xl font-bold text-purple-600">{formatCurrency(summary.commission)}</p>
                    <p className="text-xs text-slate-400">Comissão/Pagamento</p>
                </div>
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                    <p className="text-2xl font-bold text-emerald-600">{formatCurrency(summary.balance)}</p>
                    <p className="text-xs text-slate-400">Faturamento do Período</p>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-end md:items-center justify-between">
                <div>
                    <h3 className="text-lg font-bold text-slate-700">Lista de Mensalidades</h3>
                </div>

                <div className="flex flex-col md:flex-row gap-4 items-end md:items-center">
                    <div className="flex items-center gap-2 bg-slate-50 p-1 rounded-lg border border-slate-200">
                        <span className="text-xs font-bold text-slate-400 px-2">De</span>
                        <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="bg-transparent border-none text-sm focus:ring-0 text-slate-600 outline-none" />
                        <span className="text-xs font-bold text-slate-400 px-2">Até</span>
                        <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="bg-transparent border-none text-sm focus:ring-0 text-slate-600 outline-none" />
                    </div>

                    <select
                        value={selectedProfessional}
                        onChange={(e) => setSelectedProfessional(e.target.value)}
                        className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-100 bg-white text-sm min-w-[200px]"
                    >
                        <option value="">Filtrar por Profissional</option>
                        {professionals.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
                    </select>

                    <button className="p-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors border border-indigo-100">
                        <Download size={20} />
                    </button>
                </div>
            </div>

            {/* List */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <table className="w-full">
                    <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Paciente</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Vencimento</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Mensalidades</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Comissão</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Clinica</th>
                            <th className="px-6 py-4 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-4 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">Ações</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {loading ? (
                            <tr>
                                <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                                    <div className="flex flex-col items-center gap-2">
                                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-500"></div>
                                        <span>Carregando...</span>
                                    </div>
                                </td>
                            </tr>
                        ) : appointments.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                                    Nenhuma mensalidade encontrada.
                                </td>
                            </tr>
                        ) : (
                            appointments.map((apt) => {
                                const commissionVal = apt.value * 0.1; // Placeholder logic
                                const clinicVal = apt.value - commissionVal;

                                return (
                                    <tr key={apt.id} className="hover:bg-slate-50 transition-colors group">
                                        {/* Paciente */}
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col gap-1">
                                                <p className="font-bold text-slate-800 text-sm">{apt.patientName}</p>
                                                <p className="text-xs text-slate-500">{apt.procedureName}</p>
                                                <div className="flex items-center gap-1 mt-0.5">
                                                    <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center overflow-hidden">
                                                        {apt.professionalPhoto ? (
                                                            <img src={apt.professionalPhoto} alt="" className="w-full h-full object-cover" />
                                                        ) : (
                                                            <User size={12} className="text-slate-400" />
                                                        )}
                                                    </div>
                                                    <span className="text-xs text-slate-500">{apt.professionalName}</span>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Vencimento */}
                                        <td className="px-6 py-4 text-sm text-slate-600 font-medium">
                                            {apt.date.toLocaleDateString('pt-BR')}
                                        </td>

                                        {/* Mensalidades */}
                                        <td className="px-6 py-4 text-sm text-slate-800 font-bold">
                                            {formatCurrency(apt.value)}
                                        </td>

                                        {/* Comissão */}
                                        <td className="px-6 py-4 text-sm text-purple-600 font-bold flex items-center gap-1">
                                            <div className="w-4 h-4 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 text-[10px] font-bold">+</div>
                                            {formatCurrency(commissionVal)}
                                        </td>

                                        {/* Clinica */}
                                        <td className="px-6 py-4 text-sm text-slate-600 font-medium">
                                            {formatCurrency(clinicVal)}
                                        </td>

                                        {/* Status */}
                                        <td className="px-6 py-4 text-center">
                                            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${apt.paid
                                                    ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                                                    : 'bg-amber-50 text-amber-600 border-amber-200'
                                                }`}>
                                                {apt.paid ? 'Pago' : 'Não pago'}
                                            </span>
                                        </td>

                                        {/* Ações */}
                                        <td className="px-6 py-4 text-center relative action-menu-trigger">
                                            <button
                                                onClick={() => setOpenMenuId(openMenuId === apt.id ? null : apt.id)}
                                                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-bold text-slate-600 flex items-center gap-2 mx-auto transition-colors"
                                            >
                                                Ações
                                                <MoreVertical size={14} />
                                            </button>

                                            {openMenuId === apt.id && (
                                                <div className="absolute right-0 top-full mt-1 w-40 bg-white rounded-xl shadow-xl border border-slate-100 py-1 z-20 text-left animate-fadeIn">
                                                    <button
                                                        onClick={() => { toggleStatus(apt.id, 'pago', apt.paid); setOpenMenuId(null); }}
                                                        className="w-full px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                                    >
                                                        <DollarSign size={16} className="text-emerald-500" />
                                                        {apt.paid ? 'Marcar Pendente' : 'Marcar Pago'}
                                                    </button>
                                                    <button className="w-full px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2">
                                                        <Edit size={16} className="text-blue-500" /> Editar
                                                    </button>
                                                    <button
                                                        onClick={() => { handleDelete(apt.id); setOpenMenuId(null); }}
                                                        className="w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                                                    >
                                                        <Trash2 size={16} /> Excluir
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
