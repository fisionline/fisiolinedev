import React, { useState, useEffect } from 'react';
import { Clock, CheckCircle2, DollarSign, Ban, FileText, Edit, Trash2, ChevronDown, User } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface DailyAppointment {
    id: string;
    patientName: string;
    professionalName: string;
    time: string;
    procedure: string;
    price: number;
    paid: boolean;
    status: string;
    photo?: string;
    date: Date;
}

export const DailyAppointments: React.FC = () => {
    const [appointments, setAppointments] = useState<DailyAppointment[]>([]);
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);

    useEffect(() => {
        fetchDailyAppointments();

        const channel = supabase.channel('daily_appointments')
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'AGENDAMENTOS' },
                () => fetchDailyAppointments()
            )
            .subscribe();

        // Close menu on click outside
        const handleClickOutside = (e: MouseEvent) => {
            if (!(e.target as Element).closest('.action-menu-trigger')) {
                setOpenMenuId(null);
            }
        };
        document.addEventListener('click', handleClickOutside);
        return () => {
            document.removeEventListener('click', handleClickOutside);
            supabase.removeChannel(channel);
        };
    }, []);

    const fetchDailyAppointments = async () => {
        const today = new Date();
        // Set specific mock date or use real today - User wants REAL DATA now
        // BUT wait, app is using 2025/2026 dates? Best to use true today for "Daily Appointments" usually.
        // However, context in other files used 2025 mock. User asked for "Agenda dia atual", implies real 'today',
        // or the date selected in the main calendar??? 
        // Usually "Atendimentos do dia" implies TODAY (real time). 
        // If the main calendar current view is different, it might be confusing. 
        // Let's assume REAL TODAY for now as per "dia atual" request.

        const startOfDay = new Date(today);
        startOfDay.setHours(0, 0, 0, 0);

        const endOfDay = new Date(today);
        endOfDay.setHours(23, 59, 59, 999);

        // Note: timezone handling might be needed depending on DB storage (UTC vs Local)
        // Assuming ISO strings in DB

        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return;

        try {
            const { data, error } = await supabase
                .from('AGENDAMENTOS')
                .select('*')
                .eq('fisioterapeuta', session.user.id)
                .gte('horaDataInicio', startOfDay.toISOString())
                .lte('horaDataInicio', endOfDay.toISOString())
                .order('horaDataInicio', { ascending: true });

            if (error) throw error;

            const mapped: DailyAppointment[] = (data || []).map((item: any) => ({
                id: item.Id?.toString(),
                patientName: item.nomePaciente || 'Paciente',
                professionalName: item.ProfissionalNome || item.fisioterapeuta || 'Profissional', // Fallback
                time: new Date(item.horaDataInicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
                procedure: item.ProcemimentoNome || 'Consulta',
                price: (() => {
                    const price = item.ValorAtendimento;
                    // If proper number
                    if (typeof price === 'number') return price;
                    // If string, clean it up (replace comma with dot if needed, remove non-numeric except dot)
                    if (typeof price === 'string') {
                        const cleaned = price.replace('R$', '').trim().replace(',', '.');
                        const p = parseFloat(cleaned);
                        return isNaN(p) ? 0 : p;
                    }
                    return 0;
                })(),
                paid: item.pago === true || item.pago === 'true', // Handle potential string/bool
                status: item.AtendimentoRealizado || 'pendente',
                date: new Date(item.horaDataInicio),
                // Photo logic depends on patient relation, keeping optional/null for now similar to mock
                photo: undefined
            }));

            setAppointments(mapped);
        } catch (err) {
            console.error('Error fetching daily appointments:', err);
        }
    };

    const toggleMenu = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        setOpenMenuId(openMenuId === id ? null : id);
    };

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
    };

    const getDayData = (date: Date) => {
        const weekDay = date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
        const day = date.getDate().toString().padStart(2, '0');
        const month = date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
        return { weekDay, day, month };
    };

    return (
        <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 mt-8 mb-8">
            <div className="flex items-center gap-3 mb-6">
                <h3 className="text-xl font-bold text-gray-800">Atendimentos do dia</h3>
                <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-2.5 py-0.5 rounded-full border border-indigo-100">
                    {appointments.length}
                </span>
            </div>

            <div className="space-y-3">
                {appointments.map((apt) => {
                    const { weekDay, day, month } = getDayData(apt.date);

                    return (
                        <div key={apt.id} className="group flex items-center justify-between p-4 rounded-xl border border-gray-100 hover:border-gray-200 hover:shadow-sm transition-all bg-white">

                            {/* Left Side: Date + Info */}
                            <div className="flex items-center gap-6">
                                {/* Date Block */}
                                <div className="flex flex-col items-center justify-center border-r border-gray-100 pr-6 min-w-[60px]">
                                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{weekDay}</span>
                                    <span className="text-2xl font-bold text-gray-600 leading-none my-0.5">{day}</span>
                                    <span className="text-xs font-medium text-gray-400 capitalize">{month}</span>
                                </div>

                                {/* Patient Info */}
                                <div>
                                    <h4 className="font-bold text-gray-800 text-base mb-1">{apt.patientName}</h4>
                                    <div className="flex items-center gap-4 text-sm text-gray-500">
                                        <div className="flex items-center gap-1.5">
                                            {/* Avatar placeholder or image */}
                                            <div className="w-5 h-5 rounded-full bg-indigo-100 flex items-center justify-center overflow-hidden">
                                                {apt.photo ? (
                                                    <img src={apt.photo} alt="" className="w-full h-full object-cover" />
                                                ) : (
                                                    <User size={12} className="text-indigo-500" />
                                                )}
                                            </div>
                                            <span>{apt.professionalName}</span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <Clock size={14} className="text-gray-400" />
                                            <span className="font-medium text-gray-700">{apt.time}</span>
                                        </div>
                                        <div className="flex items-center gap-1.5 pl-2 border-l border-gray-200">
                                            <div className="w-2 h-2 rounded-full border border-gray-400"></div>
                                            <span>{apt.procedure}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Side: Status + Actions */}
                            <div className="flex items-center gap-4">
                                <span className="font-bold text-gray-700 mr-2">{formatCurrency(apt.price)}</span>

                                {/* Status Badges */}
                                <div className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1 ${apt.paid ? 'bg-gray-100 text-gray-600 border-gray-200' : 'bg-orange-50 text-orange-600 border-orange-100'}`}>
                                    <DollarSign size={13} />
                                    {apt.paid ? 'Pago' : 'Pendente'}
                                </div>

                                <div className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1 ${apt.status === 'realizado' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-gray-50 text-gray-500 border-gray-200'}`}>
                                    <CheckCircle2 size={13} />
                                    {apt.status === 'realizado' ? 'Realizado' : 'Pendente'}
                                </div>

                                {/* Action Menu */}
                                <div className="relative action-menu-trigger">
                                    <button
                                        onClick={(e) => toggleMenu(apt.id, e)}
                                        className="flex items-center gap-1 px-3 py-1.5 bg-gray-50 hover:bg-gray-100 rounded-lg text-sm font-medium text-gray-600 transition-colors"
                                    >
                                        Ações
                                        <ChevronDown size={14} className={`transition-transform duration-200 ${openMenuId === apt.id ? 'rotate-180' : ''}`} />
                                    </button>

                                    {/* Dropdown */}
                                    {openMenuId === apt.id && (
                                        <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-10 animate-fadeIn">
                                            <button className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                                                <CheckCircle2 size={16} className="text-emerald-500" /> Realizado
                                            </button>
                                            <button className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                                                <DollarSign size={16} className="text-gray-500" /> Pago
                                            </button>
                                            <button className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                                                <Ban size={16} className="text-gray-500" /> Ausência
                                            </button>
                                            <button className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                                                <FileText size={16} className="text-gray-500" /> Prontuário
                                            </button>
                                            <div className="h-px bg-gray-100 my-1 mx-2"></div>
                                            <button className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                                                <Edit size={16} className="text-gray-500" /> Editar
                                            </button>
                                            <button className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2">
                                                <Trash2 size={16} /> Excluir
                                            </button>
                                        </div>
                                    )}
                                </div>

                            </div>
                        </div>
                    );
                })}
            </div>

            {appointments.length === 0 && (
                <p className="text-center text-gray-400 py-10">Nenhum atendimento para hoje.</p>
            )}
        </div>
    );
};
