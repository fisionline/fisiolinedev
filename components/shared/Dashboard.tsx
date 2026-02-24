import React, { useState, useEffect } from 'react';
import { Users, TrendingUp, Calendar, DollarSign, Activity, ChevronLeft, ChevronRight, MoreVertical, CheckCircle2, XCircle, Clock, User, Filter, ChevronDown } from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface DashboardProps {
   currentUser?: any;
}

interface Appointment {
   id: string;
   patientName: string;
   professionalName: string;
   time: string;
   procedure: string;
   price: string;
   paid: boolean;
   realized: boolean;
   missed: boolean;
   reappointed: boolean;
   date: Date;
   photo?: string;
}

export const Dashboard: React.FC<DashboardProps> = ({ currentUser }) => {
   const [loading, setLoading] = useState(true);
   const [filterDays, setFilterDays] = useState(7);
   const [appointments, setAppointments] = useState<Appointment[]>([]);
   const [stats, setStats] = useState({
      total: 0,
      realized: 0,
      reappointed: 0,
      missed: 0
   });

   // Pagination
   const [currentPage, setCurrentPage] = useState(1);
   const itemsPerPage = 10;

   useEffect(() => {
      if (currentUser) {
         fetchDashboardData();
      }
   }, [currentUser, filterDays]);

   const fetchDashboardData = async () => {
      setLoading(true);
      try {
         const startDate = new Date();
         startDate.setDate(startDate.getDate() - filterDays);

         // Fetch appointments for the period
         let query = supabase
            .from('AGENDAMENTOS')
            .select('*')
            .gte('horaDataInicio', startDate.toISOString())
            .order('horaDataInicio', { ascending: false });

         // If user is a professional (not admin), filter by their appointments
         if (currentUser.user_type !== 'admin') {
            query = query.eq('fisioterapeuta', currentUser.id);
         }

         const { data, error } = await query;

         if (error) throw error;

         const mapped: Appointment[] = (data || []).map((item: any) => ({
            id: item.Id?.toString(),
            patientName: item.nomePaciente || 'Paciente',
            professionalName: item.ProfissionalNome || 'Profissional',
            time: new Date(item.horaDataInicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
            procedure: item.ProcemimentoNome || 'Consulta',
            price: item.ValorAtendimento || 'R$ 0,00',
            paid: item.AtendimentoPago === 'true' || item.AtendimentoPago === true,
            realized: item.AtendimentoRealizado === 'true' || item.AtendimentoRealizado === true,
            missed: item.falta === 'true' || item.falta === true,
            reappointed: !!item.dataReagendamento,
            date: new Date(item.horaDataInicio),
            photo: item.FotoPaciente
         }));

         setAppointments(mapped);

         // Calculate Stats
         setStats({
            total: mapped.length,
            realized: mapped.filter(a => a.realized).length,
            reappointed: mapped.filter(a => a.reappointed).length,
            missed: mapped.filter(a => a.missed).length
         });

      } catch (err) {
         console.error('Error fetching dashboard data:', err);
      } finally {
         setLoading(false);
      }
   };

   const totalPages = Math.ceil(appointments.length / itemsPerPage);
   const currentAppointments = appointments.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
   );

   const formatCurrency = (val: string) => {
      if (val.includes('R$')) return val;
      return `R$ ${val}`;
   };

   const getDayInfo = (date: Date) => {
      const weekDay = date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
      const day = date.getDate().toString().padStart(2, '0');
      const month = date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
      return { weekDay, day, month };
   };

   return (
      <div className="flex-1 overflow-y-auto pb-10 animate-fadeIn custom-scrollbar">
         {/* Header Section */}
         <div className="flex justify-between items-center mb-8">
            <h2 className="text-2xl font-bold text-slate-800">Painel</h2>

            {/* Filter Toggles */}
            <div className="flex bg-white p-1 rounded-xl shadow-sm border border-slate-200">
               {[7, 15, 30].map((days) => (
                  <button
                     key={days}
                     onClick={() => { setFilterDays(days); setCurrentPage(1); }}
                     className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${filterDays === days
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'text-slate-500 hover:text-slate-800'}`}
                  >
                     {days}D
                  </button>
               ))}
            </div>
         </div>

         {/* KPIs Row */}
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
            <KPICard
               title="Últimos atendimentos"
               value={stats.total.toString()}
               icon={<Calendar size={20} />}
               color="text-indigo-600"
            />
            <KPICard
               title="Total realizado"
               value={stats.realized.toString()}
               icon={<CheckCircle2 size={20} />}
               color="text-emerald-600"
            />
            <KPICard
               title="Total reagendados"
               value={stats.reappointed.toString()}
               icon={<Activity size={20} />}
               color="text-amber-600"
            />
            <KPICard
               title="Ausências"
               value={stats.missed.toString()}
               icon={<XCircle size={20} />}
               color="text-rose-600"
            />
         </div>

         {/* Appointments Table Card */}
         <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
               <table className="w-full text-left">
                  <tbody className="divide-y divide-slate-50">
                     {loading ? (
                        <tr>
                           <td colSpan={6} className="py-20 text-center">
                              <div className="flex flex-col items-center gap-2">
                                 <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                                 <span className="text-sm font-medium text-slate-400">Carregando dados...</span>
                              </div>
                           </td>
                        </tr>
                     ) : currentAppointments.length > 0 ? (
                        currentAppointments.map((apt) => {
                           const { weekDay, day, month } = getDayInfo(apt.date);
                           return (
                              <tr key={apt.id} className="hover:bg-slate-50/50 transition-colors group">
                                 <td className="px-6 py-5 min-w-[100px]">
                                    <div className="text-center">
                                       <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{weekDay}</p>
                                       <p className="text-2xl font-black text-slate-600 leading-none my-1">{day}</p>
                                       <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{month}</p>
                                    </div>
                                 </td>
                                 <td className="px-6 py-5">
                                    <div className="flex items-center gap-4">
                                       <div className="w-12 h-12 rounded-full bg-slate-100 border-2 border-white shadow-sm overflow-hidden flex-shrink-0">
                                          {apt.photo ? (
                                             <img src={apt.photo} alt={apt.patientName} className="w-full h-full object-cover" />
                                          ) : (
                                             <div className="w-full h-full flex items-center justify-center text-slate-400 font-bold text-lg">
                                                {apt.patientName.charAt(0)}
                                             </div>
                                          )}
                                       </div>
                                       <div>
                                          <h4 className="text-lg font-black text-slate-800 tracking-tight">{apt.patientName}</h4>
                                          <div className="flex items-center gap-2 mt-1">
                                             <div className="w-5 h-5 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-400">
                                                <User size={12} />
                                             </div>
                                             <span className="text-xs font-bold text-slate-400">{apt.professionalName}</span>
                                          </div>
                                       </div>
                                    </div>
                                 </td>
                                 <td className="px-6 py-5">
                                    <div className="flex items-center gap-2 text-slate-600">
                                       <Clock size={16} className="text-slate-300" />
                                       <span className="text-sm font-black tracking-tight">{apt.time}</span>
                                    </div>
                                    <div className="flex items-center gap-2 mt-1.5">
                                       <Activity size={14} className="text-indigo-400" />
                                       <span className="text-xs font-bold text-slate-400">{apt.procedure}</span>
                                    </div>
                                 </td>
                                 <td className="px-6 py-5">
                                    <span className="text-lg font-black text-slate-700">{formatCurrency(apt.price)}</span>
                                 </td>
                                 <td className="px-6 py-5">
                                    <div className="flex items-center gap-3">
                                       <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border flex items-center gap-1.5 ${apt.paid
                                          ? 'bg-slate-100 text-slate-600 border-slate-200'
                                          : 'bg-orange-50 text-orange-600 border-orange-100'}`}>
                                          <DollarSign size={12} />
                                          {apt.paid ? 'Pago' : 'Pendente'}
                                       </div>
                                       <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border flex items-center gap-1.5 ${apt.realized
                                          ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                                          : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
                                          {apt.realized ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                                          {apt.realized ? 'Realizado' : 'Não Realizado'}
                                       </div>
                                    </div>
                                 </td>
                                 <td className="px-6 py-5 text-right">
                                    <button className="bg-slate-50 hover:bg-slate-100 text-slate-500 font-bold text-xs py-2 px-4 rounded-xl flex items-center gap-2 transition-all active:scale-95 ml-auto">
                                       Ações <ChevronDown size={14} />
                                    </button>
                                 </td>
                              </tr>
                           );
                        })
                     ) : (
                        <tr>
                           <td colSpan={6} className="py-20 text-center">
                              <div className="flex flex-col items-center gap-3 opacity-30">
                                 <Calendar size={48} />
                                 <p className="text-slate-500 font-bold">Nenhum agendamento encontrado neste período.</p>
                              </div>
                           </td>
                        </tr>
                     )}
                  </tbody>
               </table>
            </div>

            {/* Pagination Footer */}
            {!loading && appointments.length > 0 && (
               <div className="px-8 py-6 bg-slate-50/50 flex items-center justify-between border-t border-slate-50">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                     Total de {appointments.length} Pacientes
                  </p>
                  <div className="flex items-center gap-2">
                     <button
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                        className="p-2 text-slate-400 hover:text-indigo-600 disabled:opacity-30 transition-colors"
                     >
                        <ChevronLeft size={20} />
                     </button>
                     <div className="flex items-center gap-1">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                           page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1) ? (
                              <button
                                 key={page}
                                 onClick={() => setCurrentPage(page)}
                                 className={`w-8 h-8 rounded-lg text-xs font-black transition-all ${currentPage === page
                                    ? 'bg-indigo-600 text-white shadow-md'
                                    : 'text-slate-400 hover:bg-slate-100'}`}
                              >
                                 {page}
                              </button>
                           ) : page === 2 || page === totalPages - 1 ? (
                              <span key={page} className="text-slate-300">...</span>
                           ) : null
                        ))}
                     </div>
                     <button
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages}
                        className="p-2 text-slate-400 hover:text-indigo-600 disabled:opacity-30 transition-colors"
                     >
                        <ChevronRight size={20} />
                     </button>
                  </div>
               </div>
            )}
         </div>
      </div >
   );
};

const KPICard: React.FC<{ title: string; value: string; icon: React.ReactNode; color: string }> = ({ title, value, icon, color }) => {
   return (
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-all group">
         <div className="flex justify-between items-start mb-6">
            <div className={`p-4 rounded-2xl bg-slate-50 ${color} transition-transform group-hover:scale-110`}>
               {icon}
            </div>
            <button className="text-slate-300 hover:text-slate-600 transition-colors">
               <MoreVertical size={20} />
            </button>
         </div>
         <h4 className="text-slate-400 text-xs font-black uppercase tracking-widest mb-1">{title}</h4>
         <p className="text-4xl font-black text-slate-800 tracking-tighter">{value}</p>
      </div>
   );
};