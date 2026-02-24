
import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/shared/Sidebar';
import { CalendarGrid } from './components/calendar/CalendarGrid';
import { AppointmentModal } from './components/calendar/AppointmentModal';
import { EventDetailsModal } from './components/calendar/EventDetailsModal';
import { DayView } from './components/calendar/DayView';
import { WeekView } from './components/calendar/WeekView';
import { YearView } from './components/calendar/YearView';
import { Dashboard } from './components/Dashboard';
import { PatientsList } from './components/patients/PatientsList';
import { Profile } from './components/settings/Profile';
import { Support } from './components/support/Support';
import { ProceduresList } from './components/ProceduresList';
import { ZapFisio } from './components/support/ZapFisio';
import { EvaluationsList } from './components/patients/EvaluationsList';
import { MedicalRecord } from './components/patients/MedicalRecord';
import { Financial } from './components/gestao/finance/Financial';
import { Login } from './components/auth/Login';
import { ResetPassword } from './components/auth/ResetPassword';
import { ErrorPage } from './components/shared/ErrorPage';
import { LandingPage } from './components/shared/LandingPage';
import { getCalendarData } from './utils/mockData';
import { DayData, CalendarEvent, ViewMode, AuthPage } from './types';
import { ChevronLeft, ChevronRight, ChevronDown, Clock, Search, MoreVertical, Plus, Calendar, Menu } from 'lucide-react';

const App: React.FC = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authPage, setAuthPage] = useState<AuthPage>('landing');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date(2025, 10, 1));
  const [days, setDays] = useState<DayData[]>([]);
  const [selectedDay, setSelectedDay] = useState<DayData | null>(null);
  const [isAppointmentModalOpen, setIsAppointmentModalOpen] = useState(false);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('dashboard');
  const [selectedPatientId, setSelectedPatientId] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!isAuthenticated) return;
    const data = getCalendarData(currentDate.getFullYear(), currentDate.getMonth());
    setDays(data);
    const existingDay = data.find(d => d.day === currentDate.getDate() && d.month === 'current');
    setSelectedDay(existingDay || data.find(d => d.isToday) || data.find(d => d.day === 1 && d.month === 'current') || null);
  }, [currentDate, isAuthenticated]);

  if (!isOnline) return <ErrorPage type="offline" onRetry={() => window.location.reload()} />;

  const handleLogin = () => setIsAuthenticated(true);
  const handleLogout = () => { setIsAuthenticated(false); setAuthPage('landing'); };
  const handlePrev = () => {
    const newDate = new Date(currentDate);
    if (viewMode === 'month') newDate.setMonth(newDate.getMonth() - 1);
    else if (viewMode === 'day') newDate.setDate(newDate.getDate() - 1);
    else if (viewMode === 'week') newDate.setDate(newDate.getDate() - 7);
    else if (viewMode === 'year') newDate.setFullYear(newDate.getFullYear() - 1);
    setCurrentDate(newDate);
  };
  const handleNext = () => {
    const newDate = new Date(currentDate);
    if (viewMode === 'month') newDate.setMonth(newDate.getMonth() + 1);
    else if (viewMode === 'day') newDate.setDate(newDate.getDate() + 1);
    else if (viewMode === 'week') newDate.setDate(newDate.getDate() + 7);
    else if (viewMode === 'year') newDate.setFullYear(newDate.getFullYear() + 1);
    setCurrentDate(newDate);
  };
  const handleToday = () => setCurrentDate(new Date());
  const handleSelectDay = (day: DayData) => setSelectedDay(day);
  const handleJumpToDay = (date: Date) => { setCurrentDate(date); setViewMode('day'); };
  const handleOpenAppointmentModal = (day?: DayData) => { if (day) setSelectedDay(day); setIsAppointmentModalOpen(true); };
  const handleEventClick = (event: CalendarEvent) => { if (event.isMore) return; setSelectedEvent(event); setIsEventModalOpen(true); };
  const handleMonthSelectFromYear = (monthIndex: number) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(monthIndex);
    setCurrentDate(newDate);
    setViewMode('month');
  };
  const handleNavigate = (mode: ViewMode) => setViewMode(mode);
  const handleOpenMedicalRecord = (patientId: string) => { setSelectedPatientId(patientId); setViewMode('medical_record'); };
  const handleBackToPatients = () => { setSelectedPatientId(undefined); setViewMode('patients'); };

  const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  const getHeaderTitle = () => {
    if (viewMode === 'year') return `${currentDate.getFullYear()}`;
    if (viewMode === 'day') return `${currentDate.getDate()} de ${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    return `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
  };

  const selectedEvents = (selectedDay && Array.isArray(selectedDay.events)) ? selectedDay.events.filter(e => !e.isMore) : [];
  const isAgendaView = ['month', 'week', 'day', 'year'].includes(viewMode);
  const isMedicalRecord = viewMode === 'medical_record';
  const isGenericView = ['patients', 'profile', 'support', 'procedures', 'zapfisio', 'evaluations', 'financial'].includes(viewMode) || isMedicalRecord;

  if (!isAuthenticated) {
    if (authPage === 'landing') return <LandingPage onLoginClick={() => setAuthPage('login')} />;
    if (authPage === 'login') return <Login onLogin={handleLogin} onForgotPassword={() => setAuthPage('reset')} />;
    if (authPage === 'reset') return <ResetPassword onBack={() => setAuthPage('login')} />;
    if (authPage === '404') return <ErrorPage type="404" onGoHome={() => setAuthPage('landing')} />;
  }

  return (
    <div className="flex w-full h-screen bg-[#F8FAFC] font-['Inter'] overflow-hidden">
      {!isMedicalRecord && (
        <Sidebar currentView={viewMode} onNavigate={handleNavigate} isMobileOpen={isSidebarOpen} onMobileClose={() => setIsSidebarOpen(false)} />
      )}

      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden relative">
        <div className={`flex-1 overflow-y-auto ${isMedicalRecord ? 'p-0' : ''}`}>
          <div className={`${isMedicalRecord ? 'w-full h-full' : 'p-4 md:p-8 max-w-[1920px] mx-auto w-full flex flex-col min-h-full'}`}>

            {!isMedicalRecord && (
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4 shrink-0">
                <div className="flex items-center gap-3">
                  <button onClick={() => setIsSidebarOpen(true)} className="md:hidden p-2 bg-white rounded-xl shadow-sm text-slate-700 hover:bg-slate-50 transition-standard">
                    <Menu size={24} />
                  </button>
                  <div>
                    <h1 className="text-2xl md:text-3xl font-semibold text-slate-900 tracking-tight">
                      {viewMode === 'dashboard' ? 'Visão Geral' : !isGenericView ? 'Agenda' : ''}
                      {viewMode === 'patients' && 'Pacientes'}
                      {viewMode === 'procedures' && 'Procedimentos'}
                      {viewMode === 'evaluations' && 'Avaliações'}
                      {viewMode === 'zapfisio' && 'ZapFisio'}
                      {viewMode === 'support' && 'Suporte'}
                      {viewMode === 'profile' && 'Meu Perfil'}
                      {viewMode === 'financial' && 'Financeiro'}
                    </h1>
                    {viewMode === 'dashboard' && <p className="text-sm text-slate-500 font-normal mt-1">Bem-vindo de volta, Márcio Andrei.</p>}
                  </div>
                </div>

                {!isGenericView && (
                  <div className="flex items-center gap-4">
                    <div className="relative group">
                      <button className="bg-white border border-slate-200 text-slate-700 px-4 py-2.5 rounded-xl shadow-sm text-sm font-medium flex items-center gap-3 hover:bg-slate-50 transition-standard min-w-[200px] justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs font-semibold border border-indigo-200">MA</div>
                          <span className="truncate">Márcio Andrei</span>
                        </div>
                        <ChevronDown size={14} className="text-slate-400" />
                      </button>
                      <div className="absolute right-0 top-full mt-2 w-full bg-white border border-slate-200 rounded-2xl shadow-xl opacity-0 group-hover:opacity-100 invisible group-hover:visible transition-all transform origin-top p-1.5 z-20">
                        <button onClick={handleLogout} className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-xl font-medium transition-standard">Sair da conta</button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {isAgendaView && (
              <div className="bg-white p-2 md:p-3 rounded-2xl shadow-sm border border-slate-200 mb-8 flex flex-col lg:flex-row items-center justify-between gap-4 shrink-0 backdrop-blur-md bg-white/80 sticky top-0 z-30">
                <div className="flex items-center gap-4 w-full lg:w-auto">
                  <div className="flex items-center bg-slate-100 p-1 rounded-xl">
                    <button onClick={handleToday} className="px-5 py-2 bg-white text-slate-800 shadow-sm rounded-lg text-sm font-semibold hover:shadow-md transition-standard">Hoje</button>
                    <div className="h-4 w-px bg-slate-300 mx-3"></div>
                    <button onClick={handlePrev} className="p-2 hover:bg-white rounded-lg text-slate-600 transition-standard"><ChevronLeft size={18} /></button>
                    <button onClick={handleNext} className="p-2 hover:bg-white rounded-lg text-slate-600 transition-standard"><ChevronRight size={18} /></button>
                  </div>
                  <h2 className="text-lg md:text-xl text-slate-900 font-semibold capitalize min-w-[180px]">{getHeaderTitle()}</h2>
                </div>
                <div className="flex items-center gap-3 w-full lg:w-auto justify-end">
                  <div className="flex bg-slate-100 p-1 rounded-xl overflow-x-auto">
                    {['year', 'month', 'week', 'day'].map((m) => (
                      <button key={m} onClick={() => setViewMode(m as any)} className={`px-4 py-2 rounded-lg text-xs font-semibold transition-standard whitespace-nowrap ${viewMode === m ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                        {m === 'year' ? 'Ano' : m === 'month' ? 'Mês' : m === 'week' ? 'Semana' : 'Dia'}
                      </button>
                    ))}
                  </div>
                  <button onClick={() => handleOpenAppointmentModal(selectedDay || undefined)} className="bg-[#7B61FF] text-white px-5 py-2.5 rounded-xl font-semibold text-sm hover:bg-[#6A51E6] shadow-lg shadow-indigo-100 transition-standard flex items-center gap-2">
                    <Plus size={18} strokeWidth={2.5} /> <span className="hidden md:inline">Novo</span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex-1">
              {viewMode === 'dashboard' && <Dashboard />}
              {viewMode === 'patients' && <PatientsList onPatientClick={handleOpenMedicalRecord} />}
              {viewMode === 'profile' && <Profile />}
              {viewMode === 'support' && <Support />}
              {viewMode === 'procedures' && <ProceduresList />}
              {viewMode === 'zapfisio' && <ZapFisio />}
              {viewMode === 'evaluations' && <EvaluationsList />}
              {viewMode === 'medical_record' && <MedicalRecord patientId={selectedPatientId} onBack={handleBackToPatients} />}
              {viewMode === 'financial' && <Financial />}
              {viewMode === 'month' && <CalendarGrid days={days} selectedDay={selectedDay} onSelectDay={handleSelectDay} onAddEvent={handleOpenAppointmentModal} onEventClick={handleEventClick} />}
              {viewMode === 'day' && <DayView currentDate={currentDate} onAddEvent={(date, time) => handleOpenAppointmentModal(selectedDay || undefined)} onEventClick={handleEventClick} />}
              {viewMode === 'week' && <WeekView currentDate={currentDate} onSelectDay={handleJumpToDay} onAddEvent={(date) => handleOpenAppointmentModal(undefined)} onEventClick={handleEventClick} />}
              {viewMode === 'year' && <YearView currentYear={currentDate.getFullYear()} onSelectMonth={handleMonthSelectFromYear} />}
            </div>
          </div>
        </div>
        <AppointmentModal isOpen={isAppointmentModalOpen} onClose={() => setIsAppointmentModalOpen(false)} selectedDate={selectedDay} />
        <EventDetailsModal isOpen={isEventModalOpen} onClose={() => setIsEventModalOpen(false)} event={selectedEvent} />
      </main>
    </div>
  );
};

export default App;
