
import React, { useState, useMemo, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  History,
  Plus,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Printer,
  MoreVertical,
  RefreshCcw,
  ChevronDown,
  LogOut,
  Check,
  User as UserIcon
} from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface Appointment {
  id: string;
  time: string; // Formato HH:mm
  patient: string;
  type: string; // Changed to string to allow dynamic mapping, but we will style based on mapped values
  date: Date;
  status?: string;
}

const Agenda: React.FC = () => {
  const [view, setView] = useState<'year' | 'month' | 'week' | 'day'>('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [searchTerm, setSearchTerm] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(false);

  const [sourceMenuOpen, setSourceMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [selectedProfessional, setSelectedProfessional] = useState<{ id: string, name: string } | null>(null);
  const [professionalsList, setProfessionalsList] = useState<{ id: string, name: string, role: string }[]>([]);

  // Atualiza o indicador de hora atual a cada minuto e inicializa dados
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    initializeData();
    return () => clearInterval(timer);
  }, []);

  // Fetch appointments whenever the view, date, or selected professional changes
  useEffect(() => {
    if (selectedProfessional) {
      fetchAppointments();
    }
  }, [currentDate, view, selectedProfessional]);

  const initializeData = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session || !session.user) return;
    const user = session.user;

    // Check if user exists in public.users to get name
    const { data: publicUser } = await supabase
      .from('users')
      .select('nome, owner_id, user_type')
      .eq('id', user.id)
      .single();

    const userName = publicUser?.nome || user.user_metadata?.name || 'Eu';
    const userInfo = { id: user.id, name: userName, role: publicUser?.user_type || 'owner' };

    setCurrentUser(userInfo);

    // Default selection is current user
    if (!selectedProfessional) {
      setSelectedProfessional({ id: user.id, name: 'Minha Agenda' });
    }

    // Now fetch related professionals via API to bypass RLS
    try {
      console.log('[Agenda] Fetching team from API...');
      console.log('[Agenda] Session access_token present:', !!session.access_token, 'Length:', session.access_token?.length);
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/team`, {
        headers: {
          'Authorization': `Bearer ${session.access_token}`
        }
      });

      console.log('[Agenda] Team API Response Status:', response.status);
      if (response.ok) {
        const result = await response.json();
        console.log('[Agenda] Team API Result:', result);
        if (result.status === 'success' && result.data) {
          const formattedList = result.data.map((m: any) => ({
            id: m.id,
            name: m.nome || 'Sem Nome',
            role: m.user_type === 'owner' ? 'Dono' : (m.cargo || 'Membro')
          }));
          console.log('[Agenda] Formatted Professionals List:', formattedList);
          setProfessionalsList(formattedList);
        }
      } else {
        console.error('[Agenda] Team API failed:', await response.text());
      }
    } catch (err) {
      console.error('Failed to fetch team:', err);
    }
  };

  const fetchAppointments = async () => {
    if (!selectedProfessional) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('AGENDAMENTOS')
        .select('*')
        .eq('fisioterapeuta', selectedProfessional.id);

      if (error) throw error;

      const mappedApps: Appointment[] = (data || []).map((item: any) => {
        const dateTime = new Date(item.horaDataInicio);
        // Fallback if parsing fails or formatted differently
        const timeStr = item.horaDataInicio ? item.horaDataInicio.split('T')[1]?.substring(0, 5) : '00:00';

        // Map types to colors
        let typeColor = 'black';
        const tipo = item.tipoAtendimento?.toLowerCase() || '';
        if (tipo === 'individual') typeColor = 'yellow';
        else if (tipo === 'pacote') typeColor = 'blue';
        else if (tipo === 'mensal') typeColor = 'indigo';

        return {
          id: item.Id?.toString() || Math.random().toString(),
          time: timeStr,
          patient: item.nomePaciente || 'Paciente',
          type: typeColor,
          date: new Date(item.horaDataInicio), // Ensure this creates a valid Date object
          status: item.AtendimentoRealizado
        };
      });

      setAppointments(mappedApps);
    } catch (error) {
      console.error('Error fetching appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTypeStyles = (type: string) => {
    switch (type) {
      case 'blue': return 'bg-[#E0F2FE] text-[#0369A1] border-l-4 border-[#0EA5E9]';
      case 'yellow': return 'bg-[#FEF9C3] text-[#A16207] border-l-4 border-[#EAB308]';
      case 'black': return 'bg-[#1E293B] text-white border-l-4 border-[#64748B]';
      case 'red': return 'bg-[#FFE4E6] text-[#BE123C] border-l-4 border-[#FB7185]';
      case 'indigo': return 'bg-[#E0E7FF] text-[#4338CA] border-l-4 border-[#6366F1]';
      default: return 'bg-slate-100 text-slate-600';
    }
  };

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const fullDaysOfWeek = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
  const shortDaysOfWeek = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

  const next = () => {
    const newDate = new Date(currentDate);
    if (view === 'year') newDate.setFullYear(currentDate.getFullYear() + 1);
    else if (view === 'month') newDate.setMonth(currentDate.getMonth() + 1);
    else if (view === 'week') newDate.setDate(currentDate.getDate() + 7);
    else newDate.setDate(currentDate.getDate() + 1);
    setCurrentDate(newDate);
  };

  const prev = () => {
    const newDate = new Date(currentDate);
    if (view === 'year') newDate.setFullYear(currentDate.getFullYear() - 1);
    else if (view === 'month') newDate.setMonth(currentDate.getMonth() - 1);
    else if (view === 'week') newDate.setDate(currentDate.getDate() - 7);
    else newDate.setDate(currentDate.getDate() - 1);
    setCurrentDate(newDate);
  };

  const goToToday = () => setCurrentDate(new Date());

  const getDaysInMonth = (month: number, year: number) => {
    const date = new Date(year, month, 1);
    const days = [];
    const firstDayIndex = date.getDay() === 0 ? 6 : date.getDay() - 1;
    for (let i = 0; i < firstDayIndex; i++) days.push(null);
    const lastDay = new Date(year, month + 1, 0).getDate();
    for (let i = 1; i <= lastDay; i++) days.push(i);
    return days;
  };

  const renderYearView = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 p-6">
      {monthNames.map((month, idx) => {
        const days = getDaysInMonth(idx, currentDate.getFullYear());
        return (
          <div key={month} className="bg-white rounded-lg border border-slate-200 shadow-sm p-5 hover:shadow-md transition-shadow cursor-pointer" onClick={() => {
            const d = new Date(currentDate);
            d.setMonth(idx);
            setCurrentDate(d);
            setView('month');
          }}>
            <h3 className="text-center font-bold text-slate-800 mb-4">{month}</h3>
            <div className="grid grid-cols-7 gap-y-2 text-center">
              {shortDaysOfWeek.map((d, i) => (
                <span key={i} className="text-[10px] font-bold text-slate-300">{d}</span>
              ))}
              {days.map((day, i) => (
                <span key={i} className={`text-[10px] py-1 ${day ? 'text-slate-600 font-medium' : ''}`}>
                  {day}
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderMonthView = () => {
    const days = getDaysInMonth(currentDate.getMonth(), currentDate.getFullYear());
    const totalSlots = Math.ceil(days.length / 7) * 7;
    while (days.length < totalSlots) days.push(null);

    return (
      <div className="grid grid-cols-7 border-l border-slate-200">
        {['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM'].map(day => (
          <div key={day} className="bg-white py-3 px-4 text-center text-[10px] font-black text-slate-400 border-r border-b border-slate-200 tracking-widest uppercase">
            {day}
          </div>
        ))}
        {days.map((day, i) => {
          const isToday = day === new Date().getDate() &&
            currentDate.getMonth() === new Date().getMonth() &&
            currentDate.getFullYear() === new Date().getFullYear();
          return (
            <div key={i} className={`min-h-[140px] bg-white border-r border-b border-slate-200 p-2 transition-all hover:bg-slate-50/50 ${day ? 'cursor-pointer' : 'bg-slate-50/20'}`}>
              {day && (
                <>
                  <div className="flex justify-between items-start mb-2">
                    <span className={`text-xs font-black ${isToday ? 'bg-indigo-600 text-white w-6 h-6 flex items-center justify-center rounded-full' : 'text-slate-400'}`}>
                      {day}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {appointments
                      .filter(app => app.date.getDate() === day && app.date.getMonth() === currentDate.getMonth())
                      .map(app => (
                        <div key={app.id} className={`px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1.5 truncate shadow-sm transition-transform hover:scale-[1.02] border ${getTypeStyles(app.type)}`}>
                          <span className="opacity-70 whitespace-nowrap">{app.time}</span>
                          <span className="truncate">{app.patient}</span>
                        </div>
                      ))}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderWeekView = () => {
    const startOfWeek = new Date(currentDate);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - (day === 0 ? 6 : day - 1);
    startOfWeek.setDate(diff);

    const weekDays = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      weekDays.push(d);
    }

    return (
      <div className="grid grid-cols-7 border-l border-slate-200 h-full min-h-[600px]">
        {weekDays.map((d, i) => (
          <div key={i} className="bg-white border-r border-slate-200 flex flex-col">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col items-center gap-1">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{fullDaysOfWeek[d.getDay() === 0 ? 0 : d.getDay()].substring(0, 3)}</span>
              <span className={`text-xl font-black ${d.getDate() === new Date().getDate() && d.getMonth() === new Date().getMonth() ? 'text-indigo-600' : 'text-slate-700'}`}>{d.getDate()}</span>
            </div>
            <div className="flex-1 p-2 space-y-2 overflow-y-auto">
              {appointments
                .filter(app => app.date.getDate() === d.getDate() && app.date.getMonth() === d.getMonth())
                .map(app => (
                  <div key={app.id} className={`p-2 rounded-md text-xs font-bold flex flex-col gap-1 shadow-sm border ${getTypeStyles(app.type)}`}>
                    <div className="flex items-center gap-1 opacity-80">
                      <Clock size={12} /> {app.time}
                    </div>
                    <div className="truncate">{app.patient}</div>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Renderizador da Visão de Dia (Layout Timeline Detalhado)
  const renderDayView = () => {
    const dayApps = appointments.filter(app =>
      app.date.getDate() === currentDate.getDate() &&
      app.date.getMonth() === currentDate.getMonth() &&
      app.date.getFullYear() === currentDate.getFullYear()
    );

    const hours = Array.from({ length: 18 }, (_, i) => i + 5); // Das 05:00 às 22:00

    // Cálculo da linha vermelha (indicador de tempo real)
    const isToday = currentDate.toDateString() === new Date().toDateString();
    const currentHour = currentTime.getHours();
    const currentMinutes = currentTime.getMinutes();

    const calculateRedLineTop = () => {
      if (!isToday || currentHour < 5 || currentHour >= 23) return -1;
      const hourIndex = currentHour - 5;
      const minutePercent = (currentMinutes / 60) * 80; // 80px é a altura de cada bloco de hora
      return (hourIndex * 80) + minutePercent;
    };

    const redLineTop = calculateRedLineTop();

    return (
      <div className="flex flex-col bg-white h-full overflow-hidden">
        {/* Day View Header */}
        <div className="px-8 py-4 flex items-center justify-between border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-800">
              {fullDaysOfWeek[currentDate.getDay()]}, {currentDate.getDate()} de {monthNames[currentDate.getMonth()]}
            </h2>
            <p className="text-[10px] text-slate-400 font-medium">Programação diária detalhada</p>
          </div>
          <div className="flex items-center gap-2">
            <button className="p-2 text-slate-400 hover:text-indigo-600 transition-colors">
              <Printer size={18} />
            </button>
            <button className="p-2 text-slate-400 hover:text-indigo-600 transition-colors">
              <MoreVertical size={18} />
            </button>
          </div>
        </div>

        {/* Timeline Container */}
        <div className="flex-1 overflow-y-auto relative scroll-smooth scrollbar-hide">
          <div className="relative min-w-[800px] h-[1440px]"> {/* 18 horas * 80px */}

            {/* Hour Grid Lines */}
            {hours.map((hour) => (
              <div key={hour} className="flex h-20 border-b border-slate-50 relative group">
                <div className="w-20 flex-shrink-0 flex items-start justify-center pt-2">
                  <span className="text-[10px] font-bold text-slate-300">
                    {hour.toString().padStart(2, '0')}:00
                  </span>
                </div>
                <div className="flex-1 border-l border-slate-100 bg-white group-hover:bg-slate-50/30 transition-colors" />
              </div>
            ))}

            {/* Current Time Indicator (Red Line) */}
            {redLineTop !== -1 && (
              <div
                className="absolute left-0 right-0 z-10 flex items-center pointer-events-none"
                style={{ top: `${redLineTop}px` }}
              >
                <div className="w-20 flex justify-end pr-2">
                  <span className="text-[10px] font-bold text-red-500 bg-white px-1">
                    {currentTime.getHours().toString().padStart(2, '0')}:{currentTime.getMinutes().toString().padStart(2, '0')}
                  </span>
                </div>
                <div className="flex-1 h-px bg-red-500 relative">
                  <div className="absolute -left-1 -top-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white shadow-sm" />
                </div>
              </div>
            )}

            {/* Appointments Overlay */}
            <div className="absolute top-0 left-20 right-0 bottom-0 pointer-events-none">
              {dayApps.map(app => {
                const [h, m] = app.time.split(':').map(Number);
                const appTop = ((h - 5) * 80) + ((m / 60) * 80);

                return (
                  <div
                    key={app.id}
                    className={`absolute left-4 right-10 p-3 rounded-md border shadow-sm pointer-events-auto cursor-pointer hover:shadow-md transition-all group ${getTypeStyles(app.type)}`}
                    style={{ top: `${appTop}px`, minHeight: '60px' }}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-1.5 text-[10px] font-black mb-0.5">
                          <Clock size={12} className="opacity-60" /> {app.time}
                        </div>
                        <h4 className="text-xs font-bold truncate">{app.patient}</h4>
                        <p className="text-[9px] opacity-70 mt-1 flex items-center gap-1">
                          <MapPin size={10} /> Unidade Principal
                        </p>
                      </div>
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                        <MoreVertical size={14} className="text-slate-400" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-[#F8FAFC] animate-in fade-in duration-500 overflow-hidden">
      {/* Top Header */}
      <header className="p-6 md:px-8 flex items-center justify-between bg-white border-b border-slate-100 flex-shrink-0 relative z-20">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B] tracking-tight">Agenda</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="bg-[#EEF2FF] text-[#4338CA] px-2 py-0.5 rounded-md text-[10px] font-bold">7372</span>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">agendamentos totais</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button className="flex items-center gap-2 px-4 py-2 bg-[#10B981] hover:bg-emerald-600 text-white rounded-lg font-bold text-sm transition-all shadow-sm">
            <History size={18} /> Histórico Completo
          </button>

          <div className="h-8 w-px bg-slate-200 mx-2"></div>

          <div className="flex items-center gap-3">
            <div className="flex flex-col items-end">
              <span className="text-sm font-bold text-slate-700">{currentUser?.name}</span>
              <span className="text-[10px] text-slate-400 font-bold uppercase">{currentUser?.role === 'owner' ? 'Administrador' : 'Membro'}</span>
            </div>
            <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-bold border-2 border-white shadow-sm">
              {currentUser?.name?.substring(0, 2).toUpperCase() || 'EU'}
            </div>
            <button
              onClick={async () => {
                await supabase.auth.signOut();
                window.location.reload();
              }}
              className="p-2 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg transition-colors"
              title="Sair da conta"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Toolbar */}
      <div className="p-4 md:px-8 flex flex-wrap items-center justify-between gap-4 bg-white/50 border-b border-slate-100 backdrop-blur-sm flex-shrink-0 relative z-[10]">
        <div className="flex items-center gap-2">
          <button
            onClick={goToToday}
            className="px-4 py-1.5 border border-slate-200 rounded-md text-sm font-bold text-slate-600 hover:bg-white transition-all shadow-sm"
          >
            Hoje
          </button>
          <div className="flex items-center gap-1 ml-2">
            <button onClick={prev} className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-400 transition-colors">
              <ChevronLeft size={20} />
            </button>
            <button onClick={next} className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-400 transition-colors">
              <ChevronRight size={20} />
            </button>
          </div>
          <h2 className="text-lg font-bold text-slate-800 ml-4">
            {view === 'year' ? currentDate.getFullYear() :
              view === 'month' ? `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}` :
                view === 'week' ? `Semana de ${currentDate.getDate()} de ${monthNames[currentDate.getMonth()]}` :
                  `${currentDate.getDate()} de ${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`}
          </h2>
        </div>

        <div className="flex items-center gap-4 flex-1 max-w-2xl justify-end">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
            <input
              type="text"
              placeholder="Buscar paciente..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-10 pl-10 pr-4 bg-white border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-all shadow-sm"
            />
          </div>

          {/* Agenda Source Selector moved to Toolbar */}
          <div className="relative z-50">
            <button
              onClick={() => setSourceMenuOpen(!sourceMenuOpen)}
              className="flex items-center gap-2 bg-white hover:bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg transition-all min-w-[170px] shadow-sm"
            >
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${selectedProfessional?.id === currentUser?.id ? 'bg-indigo-100 text-indigo-600' : 'bg-emerald-100 text-emerald-600'}`}>
                {selectedProfessional?.name?.substring(0, 2).toUpperCase() || 'AG'}
              </div>
              <div className="flex flex-col items-start flex-1 overflow-hidden">
                <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider leading-none">Visualizando:</span>
                <span className="text-xs font-bold text-slate-700 truncate w-full text-left leading-tight mt-0.5">
                  {selectedProfessional?.id === currentUser?.id ? 'Minha Agenda' : selectedProfessional?.name}
                </span>
              </div>
              <ChevronDown size={14} className={`text-slate-400 transition-transform ${sourceMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {sourceMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setSourceMenuOpen(false)}
                />
                <div className="absolute top-full right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-100 z-50 overflow-hidden animate-fadeIn p-1.5">
                  <div className="px-3 py-2 border-b border-slate-50 mb-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Fonte da Agenda</span>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedProfessional({ id: currentUser.id, name: 'Minha Agenda' });
                      setSourceMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-colors mb-1
                                ${selectedProfessional?.id === currentUser?.id ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}
                  >
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs ${selectedProfessional?.id === currentUser?.id ? 'bg-indigo-200 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>
                      <UserIcon size={14} />
                    </div>
                    <span className="font-bold flex-1 text-left text-xs">Minha Agenda</span>
                    {selectedProfessional?.id === currentUser?.id && <Check size={14} />}
                  </button>

                  <div className="max-h-48 overflow-y-auto custom-scrollbar space-y-1">
                    {professionalsList.filter(p => p.id !== currentUser?.id).map(prof => (
                      <button
                        key={prof.id}
                        onClick={() => {
                          setSelectedProfessional(prof);
                          setSourceMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-colors
                                        ${selectedProfessional?.id === prof.id ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}
                      >
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold ${selectedProfessional?.id === prof.id ? 'bg-indigo-200 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>
                          {prof.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div className="flex flex-col items-start flex-1 overflow-hidden">
                          <span className="font-bold truncate w-full text-left text-xs">{prof.name}</span>
                          <span className="text-[9px] opacity-70 truncate w-full text-left">{prof.role}</span>
                        </div>
                        {selectedProfessional?.id === prof.id && <Check size={14} />}
                      </button>
                    ))}
                  </div>

                  <div className="h-px bg-slate-100 my-1 mx-2"></div>

                  <button
                    onClick={async () => {
                      await supabase.auth.signOut();
                      window.location.reload();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <LogOut size={14} />
                    <span className="font-bold text-xs">Sair da conta</span>
                  </button>
                </div>
              </>
            )}
          </div>
          <div className="flex bg-slate-100 p-1 rounded-xl shadow-inner">
            {(['year', 'month', 'week', 'day'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all capitalize ${view === v ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'
                  }`}
              >
                {v === 'year' ? 'Ano' : v === 'month' ? 'Mês' : v === 'week' ? 'Semana' : 'Dia'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Scrollable */}
      <div className="flex-1 overflow-y-auto bg-slate-50 scrollbar-hide">
        {view === 'year' && renderYearView()}
        {view === 'month' && renderMonthView()}
        {view === 'week' && renderWeekView()}
        {view === 'day' && renderDayView()}
      </div>
    </div>
  );
};

export default Agenda;
