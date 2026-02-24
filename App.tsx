
import './styles/theme.css';
import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/shared/Sidebar';
import { CalendarGrid } from './components/calendar/CalendarGrid';
import { AppointmentModal } from './components/calendar/AppointmentModal';
import { EventDetailsModal } from './components/calendar/EventDetailsModal';
import { DailyAppointments } from './components/calendar/DailyAppointments';
import { RescheduleConfirmationModal } from './components/calendar/RescheduleConfirmationModal';
import { BlockTimeModal } from './components/calendar/BlockTimeModal';
import { DayView } from './components/calendar/DayView';
import { WeekView } from './components/calendar/WeekView';
import { YearView } from './components/calendar/YearView';
import { Dashboard } from './components/shared/Dashboard';
import { PatientsList } from './components/patients/PatientsList';
import { Profile } from './components/settings/Profile';
import { Support } from './components/support/Support';
import { ProceduresList } from './components/patients/ProceduresList';
import { ZapFisio } from './components/support/ZapFisio';
import { EvaluationsList } from './components/patients/EvaluationsList';
import { MedicalRecord } from './components/patients/MedicalRecord';
import { Login } from './components/auth/Login';
import { ResetPassword } from './components/auth/ResetPassword';
import { UpdatePassword } from './components/auth/UpdatePassword';
import { RenewalPlanSelector } from './components/plans/RenewalPlanSelector';
import { Financial } from './components/financial/Financial';
import { ErrorPage } from './components/shared/ErrorPage';
import { LandingPage } from './components/shared/LandingPage';
import { PublicProfile } from './components/shared/PublicProfile';
import { Settings as SettingsView } from './components/settings/Settings';
// import ManagementDashboard from './components/gestao/management/ManagementDashboard';
// import StockDashboard from './components/gestao/stock/StockDashboard';
// import ReportsPage from './components/gestao/management/ReportsPage';
// import { AdminPortal } from './components/gestao/AdminPortal';
import { PreviewPage } from './pages/PreviewPage';
import { supabase } from './supabaseClient';
import { getCalendarData } from './utils/mockData';
import { DayData, CalendarEvent, ViewMode, AuthPage } from './types';
import { ChevronLeft, ChevronRight, ChevronDown, Clock, Search, MoreVertical, Plus, Calendar, Menu, AlertCircle, Lock, Unlock, MousePointer2, CheckCircle2 } from 'lucide-react';

import { useTheme } from './components/shared/ThemeContext';
import { WelcomeModal } from './components/auth/WelcomeModal';
import { MySubscription } from './components/plans/MySubscription';
import LoadingScreen from './components/shared/LoadingScreen';



// Expose Supabase for E2E testing
if (typeof window !== 'undefined') {
  (window as any).supabase = supabase;
}

const App: React.FC = () => {
  const { resetTheme, refreshTheme } = useTheme();

  // -- Public Profile Route Detection --
  const isPublicProfile = window.location.pathname === '/public-profile';
  if (isPublicProfile) {
    return <PublicProfile />;
  }

  // Debug App State
  // Moved to after declarations

  if (window.location.pathname === '/preview-layout') {
    return <PreviewPage />;
  }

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
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [authPage, setAuthPage] = useState<AuthPage>('landing');
  const [isRecoveryMode, setIsRecoveryMode] = useState(false); // Lock state for recovery
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(true); // Keep this for now, or replace with global?
  // const [isTransitioning, setIsTransitioning] = useState(false); // REMOVED: Using Global LoadingContext

  console.log('APP_DEBUG: Render', { isAuthenticated, isAuthLoading, authPage });

  // Helper for transitions - REMOVED
  // const triggerTransition = ...

  const [currentDate, setCurrentDate] = useState(new Date(2025, 10, 1));
  const [days, setDays] = useState<DayData[]>([]);
  const [selectedDay, setSelectedDay] = useState<DayData | null>(null);
  const [isAppointmentModalOpen, setIsAppointmentModalOpen] = useState(false);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('dashboard');

  console.log('APP_DEBUG: Render', { isAuthenticated, isAuthLoading, authPage, viewMode, currentUser });
  const [selectedPatientId, setSelectedPatientId] = useState<string | undefined>(undefined);
  const [totalAppointmentsCount, setTotalAppointmentsCount] = useState(0);
  const [allEvents, setAllEvents] = useState<CalendarEvent[]>([]);

  // Reschedule Modal State
  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false);
  const [pendingReschedule, setPendingReschedule] = useState<{ event: CalendarEvent, newDate: Date } | null>(null);
  const [isRescheduling, setIsRescheduling] = useState(false);

  // Block Time Modal State
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);

  // 🔒 REF para travamento síncrono (não espera re-render)
  const recoveryLockRef = React.useRef(false);
  const welcomeModalShownRef = React.useRef(false);

  const [isManagerPortal, setIsManagerPortal] = useState(false);

  // 🚨 CAPTURA IMEDIATA DO HASH DE RECUPERAÇÃO (ANTES DE QUALQUER COISA)
  useEffect(() => {
    const hash = window.location.hash;
    const urlParams = new URLSearchParams(window.location.search);
    const portal = urlParams.get('portal');

    console.log('🔍 [INIT] Hash/Query capturado no mount:', { hash, portal });

    if (portal === 'admin') {
      setIsManagerPortal(true);
    }

    if (hash && hash.includes('type=recovery')) {
      console.log('🔒 [INIT] Recovery mode ATIVADO pelo hash!');
      recoveryLockRef.current = true; // SÍNCRONO
      setIsRecoveryMode(true);
      setAuthPage('update_password');
    }
  }, []); // Executa apenas UMA vez no mount

  useEffect(() => {
    // Check initial session
    const initAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        // Usa REF para checagem síncrona
        if (recoveryLockRef.current) {
          console.log('🛑 [getSession] Recovery lock ATIVO (ref), ignorando sessão.');
          setIsAuthLoading(false);
          return;
        }
        if (session) {
          await checkUserStatus(session.user);
        } else {
          setIsAuthLoading(false);
        }
      } catch (error) {
        console.error(error);
        setIsAuthLoading(false);
      }
    };
    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('🔔 Auth Event:', event);

      // CHECAGEM DE HASH PRIORITÁRIA (Antes de qualquer evento)
      if (window.location.hash && window.location.hash.includes('type=recovery')) {
        console.log('🔒 RECOVERY LOCKED: Hash detectado.');
        recoveryLockRef.current = true;
        setIsRecoveryMode(true);
        setAuthPage('update_password');
        return;
      }

      if (event === 'PASSWORD_RECOVERY') {
        console.log('🔒 RECOVERY LOCKED: Evento detectado.');
        recoveryLockRef.current = true;
        setIsRecoveryMode(true);
        setAuthPage('update_password');
        return;
      }

      if (event === 'SIGNED_IN') {
        setAuthPage('login'); // Garante que sai da landing
        // Usa REF para checagem síncrona
        if (recoveryLockRef.current) {
          return;
        }
        if (session?.user) {
          checkUserStatus(session.user);
        }
      } else if (event === 'SIGNED_OUT') {
        setIsAuthenticated(false);
        resetTheme();
        recoveryLockRef.current = false; // Destrava
        setIsRecoveryMode(false);
        setCurrentUser(null);
        setAuthPage('login'); // Redireciona para login ao invés de landing
        setShowWelcomeModal(false);
        welcomeModalShownRef.current = false;
      } else if (event === 'TOKEN_REFRESHED') {
        // FIX: Ensure auth status is checked in case we started unauthenticated
        if (!isAuthenticated && session) {
          checkUserStatus(session.user);
        }
      } else if (event === 'USER_UPDATED') {
        console.log('👤 Dados do usuário atualizados');
        if (session) {
          checkUserStatus(session.user);
        }
      }

      // 🔴 DETECÇÃO DE SESSÃO EXPIRADA/INVÁLIDA
      // Se não há sessão mas o usuário estava autenticado
      if (!session && isAuthenticated && event !== 'SIGNED_OUT') {
        console.log('⚠️ Sessão expirada detectada - redirecionando para login');
        setIsAuthenticated(false);
        resetTheme();
        setCurrentUser(null);
        setAuthPage('login');
        setShowWelcomeModal(false);
        alert('Sua sessão expirou. Por favor, faça login novamente.');
      }
    });

    return () => subscription.unsubscribe();
  }, [isAuthenticated]); // Adiciona isAuthenticated como dependência

  // 🕐 VERIFICAÇÃO PERIÓDICA DA SESSÃO (a cada 30 segundos)
  useEffect(() => {
    if (!isAuthenticated) return;

    const checkSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error || !session) {
          console.log('🔴 Verificação periódica: Sessão inválida ou expirada');
          setIsAuthenticated(false);
          resetTheme();
          setCurrentUser(null);
          setAuthPage('login');
          setShowWelcomeModal(false);
          alert('Sua sessão expirou. Por favor, faça login novamente.');
        }
      } catch (err) {
        console.error('Erro ao verificar sessão:', err);
      }
    };

    // Verifica a cada 30 segundos
    const interval = setInterval(checkSession, 30000);

    return () => clearInterval(interval);
  }, [isAuthenticated]);


  // ✅ CONTROLADOR DO MODAL DE BOAS-VINDAS
  useEffect(() => {
    if (currentUser && !currentUser.welcome_modal_seen && !welcomeModalShownRef.current) {
      console.log('🎉 Showing Welcome Modal (First time in session)');
      setShowWelcomeModal(true);
      welcomeModalShownRef.current = true;
    }
  }, [currentUser]);

  const checkUserStatus = async (user: any) => {
    try {
      // Se estamos num fluxo de recuperação, não force redirecionamento para landing/dashboard
      const isRecovery = window.location.hash && window.location.hash.includes('type=recovery');

      // Verify payment status and profile data in public.users
      const { data, error } = await supabase
        .from('users')
        .select('*') // Select all fields to get avatar, name, welcome_modal_seen
        .eq('id', user.id)
        .single();

      if (data) {
        const fullUser = { ...user, ...data };
        setCurrentUser(fullUser);

        // Checagem síncrona com REF (garante que não foi alterado por race condition)
        if (isRecovery || recoveryLockRef.current) {
          console.warn('🚨 checkUserStatus: BLOQUEANDO - Recovery Lock ativo!');
          recoveryLockRef.current = true;
          setIsRecoveryMode(true);
          setIsAuthenticated(true);
          setAuthPage('update_password');
          return; // TRAVA AQUI
        }

        if (data.must_change_password) {
          console.log('🔒 Account requires password change. Redirecting to updates...');
          setIsAuthenticated(true);
          setAuthPage('update_password');
          return;
        }

        // Logic for Member Subscription Inheritance
        let finalPaymentStatus = data.payment_status;
        let finalTrialEnds = data.trial_ends_at;

        // Verify if user is a member and inherit owner status
        console.log('🔍 CheckUserStatus Debug:', { type: data.user_type, owner: data.owner_id, status: data.payment_status });

        // Track access_ends_at for cancelled subscriptions
        let finalAccessEndsAt = data.access_ends_at;

        if (data.user_type === 'member' && data.owner_id) {
          console.log('👤 Member detected. Fetching owner status...', data.owner_id);
          try {
            const { data: result, error: rpcError } = await supabase.rpc('get_owner_status', { owner_uuid: data.owner_id });

            if (rpcError) {
              console.error('❌ RPC Error:', rpcError);
            } else if (result) {
              console.log('📦 RPC Result:', result);
              console.log('👑 Owner status inherited:', result.payment_status);
              finalPaymentStatus = result.payment_status;
              finalTrialEnds = result.trial_ends_at;
              finalAccessEndsAt = result.access_ends_at; // Inherit access_ends_at from owner
            } else {
              console.warn('⚠️ RPC returned null result');
            }
          } catch (err) {
            console.error('❌ Failed to inherit owner status via RPC:', err);
          }
        }

        if (finalPaymentStatus === 'active') {
          setIsAuthenticated(true);
          refreshTheme();
          setAuthPage('landing');


        } else if (finalPaymentStatus === 'trial') {
          const trialEnds = new Date(finalTrialEnds);
          const now = new Date();

          if (now > trialEnds) {
            setIsAuthenticated(false);
            if (data.user_type === 'member') setAuthPage('clinic_suspended');
            else setAuthPage('renew');
          } else {
            setIsAuthenticated(true);
            refreshTheme();
            setAuthPage('landing');

          }
        } else if (finalPaymentStatus === 'cancelled' || finalPaymentStatus === 'canceled') {
          // Cancelled but may still have access until access_ends_at
          const accessEndsAt = finalAccessEndsAt ? new Date(finalAccessEndsAt) : null;
          const now = new Date();

          if (accessEndsAt && now < accessEndsAt) {
            // Still has access until end date
            console.log('🔄 Cancelled subscription but access until:', accessEndsAt);
            setIsAuthenticated(true);
            refreshTheme();
            setAuthPage('landing');
          } else {
            // Access period ended
            setIsAuthenticated(false);
            if (data.user_type === 'member') setAuthPage('clinic_suspended');
            else setAuthPage('renew');
          }
        } else {
          setIsAuthenticated(false);
          if (data.user_type === 'member') setAuthPage('clinic_suspended');
          else setAuthPage('renew');
        }
      } else {
        console.error('User not found in DB', error);
        // Fallback
        setIsAuthenticated(true);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAuthLoading(false);
    }
  };


  // Multi-select state
  const [selectedDays, setSelectedDays] = useState<DayData[]>([]);
  const [isSelectionMode, setIsSelectionMode] = useState(false); // Toggle for mobile/easier selection

  const handleSelectDay = (day: DayData, modifiers?: { ctrl?: boolean, shift?: boolean }) => {
    // If modifiers used OR Selection Mode is on, handle multi-select
    if (modifiers?.ctrl || isSelectionMode) {
      // Toggle
      const alreadySelected = selectedDays.find(d => d.dateObj?.getTime() === day.dateObj?.getTime());
      if (alreadySelected) {
        const newSelection = selectedDays.filter(d => d.dateObj?.getTime() !== day.dateObj?.getTime());
        setSelectedDays(newSelection);
        // Update primary selection to last one or null
        setSelectedDay(newSelection.length > 0 ? newSelection[newSelection.length - 1] : null);
      } else {
        const newSelection = [...selectedDays, day];
        setSelectedDays(newSelection);
        setSelectedDay(day);
      }
    } else {
      // Single select
      setSelectedDays([day]);
      setSelectedDay(day);
    }
  };

  // Calendar Switching State
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [selectedCalendarUserId, setSelectedCalendarUserId] = useState<string | null>(null);

  const fetchTeamMembers = async () => {
    if (!currentUser) return;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;

      // Use /api/team to get ALL team members (owner + members), bypassing RLS
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
      console.log('[App] Fetching team from:', `${API_URL}/api/team`);
      const response = await fetch(`${API_URL}/api/team`, {
        headers: {
          'Authorization': `Bearer ${session.access_token}`
        }
      });

      const result = await response.json();
      console.log('[App] Team API Result:', result);

      if (result.status === 'success' && Array.isArray(result.data)) {
        // Filter out current user from the list (they already have "Minha Agenda")
        const otherMembers = result.data.filter((m: any) => m.id !== currentUser?.id);
        setTeamMembers(otherMembers);
      } else {
        console.warn("Fetched team but status not success:", result);
      }
    } catch (err) {
      console.error("Error fetching team members:", err);
    }
  };

  useEffect(() => {
    if (currentUser) {
      setSelectedCalendarUserId(currentUser.id);
      fetchTeamMembers();
    }
  }, [currentUser]);

  const fetchAppointments = React.useCallback(async () => {
    if (!isAuthenticated) return;

    // 1. Get grid structure
    const gridData = getCalendarData(currentDate.getFullYear(), currentDate.getMonth());

    try {
      // 2. Fetch real data (Filter by selected user)
      const targetUserId = selectedCalendarUserId || currentUser?.id;

      let appointmentQuery = supabase.from('AGENDAMENTOS').select('*');
      if (targetUserId) {
        appointmentQuery = appointmentQuery.eq('fisioterapeuta', targetUserId);
      }

      const [appointmentsResult, blocksResult] = await Promise.all([
        appointmentQuery,
        supabase.from('bloqueios').select('*')
      ]);

      const data = appointmentsResult.data;
      const blocksData = blocksResult.data || [];

      // Process Blocks
      const blockedDaysSet = new Set<string>();
      blocksData.forEach((block: any) => {
        if (block.hora_inicio === '00:00' && block.hora_fim === '23:59') {
          blockedDaysSet.add(block.data);
        }
      });

      if (data) {
        setTotalAppointmentsCount(data.length);
      }

      if (appointmentsResult.error) {
        console.error('Error fetching appointments:', appointmentsResult.error);
        setDays(gridData);
        return;
      }


      // Fetch QueixaPrincipal from PACIENTES
      const patientIds = Array.from(new Set((data || []).map((item: any) => item.IdPaciente).filter((id: any) => id)));
      let patientsMap: Record<string, any> = {};

      if (patientIds.length > 0) {
        const { data: patientsData } = await supabase
          .from('PACIENTES')
          .select('IDP, QueixaPrincipal, Foto')
          .in('IDP', patientIds);

        if (patientsData) {
          patientsData.forEach((p: any) => {
            patientsMap[p.IDP] = p;
          });
        }
      }

      const realEvents: CalendarEvent[] = (data || []).map((item: any) => {
        const dateObj = new Date(item.horaDataInicio);
        const timeStr = dateObj.getHours().toString().padStart(2, '0') + ':' + dateObj.getMinutes().toString().padStart(2, '0');

        let color: 'yellow' | 'red' | 'black' | 'cyan' | 'gray' = 'black';
        const type = item.tipoAtendimento?.toLowerCase();

        if (type === 'individual') color = 'yellow';
        else if (type === 'pacote') color = 'cyan';
        else if (type === 'mensal') color = 'gray';

        // Get QueixaPrincipal from fetched patients map
        const patientInfo = patientsMap[item.IdPaciente?.toString()];
        const complaint = (patientInfo?.QueixaPrincipal && patientInfo.QueixaPrincipal.length > 0)
          ? patientInfo.QueixaPrincipal
          : ((item.queixaPrincipal && item.queixaPrincipal.length > 0) ? item.queixaPrincipal : 'Sem queixa registrada');

        return {
          id: item.Id?.toString() || Math.random().toString(),
          time: timeStr,
          patientName: item.nomePaciente || 'Paciente',
          color: color,
          status: item.AtendimentoRealizado === 'true' ? 'realizado' : 'pendente',
          date: dateObj,
          procedure: item.ProcemimentoNome,
          complaint: complaint,
          photo: patientInfo?.Foto || null,
          missed: item.falta === 'true',
          missedReason: item.motivoFalta,
          missedDescription: item.descricaoFalta
        };
      });

      setAllEvents(realEvents);

      // 3. Merge into grid
      const newDays = gridData.map(dayInfo => {
        if (!dayInfo.dateObj) return dayInfo;
        const dayDate = dayInfo.dateObj;

        // Check if fully blocked
        const yyyy = dayDate.getFullYear();
        const mm = String(dayDate.getMonth() + 1).padStart(2, '0');
        const dd = String(dayDate.getDate()).padStart(2, '0');
        const dateStr = `${yyyy}-${mm}-${dd}`;
        const isBlocked = blockedDaysSet.has(dateStr);

        const dayEvents = realEvents.filter(evt =>
          evt.date &&
          evt.date.getDate() === dayDate.getDate() &&
          evt.date.getMonth() === dayDate.getMonth() &&
          evt.date.getFullYear() === dayDate.getFullYear()
        );

        dayEvents.sort((a, b) => a.time.localeCompare(b.time));

        return { ...dayInfo, events: dayEvents, isBlocked };
      });

      setDays(newDays);

      // Update selected day logic
      const existingDay = newDays.find(d => d.day === currentDate.getDate() && d.month === 'current');
      setSelectedDay(existingDay || newDays.find(d => d.isToday) || newDays.find(d => d.day === 1 && d.month === 'current') || null);

    } catch (err) {
      console.error(err);
      setDays(gridData);
    }
  }, [currentDate, isAuthenticated, selectedCalendarUserId]);

  // Initial Load
  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  // Realtime Subscription
  useEffect(() => {
    if (!isAuthenticated) return;

    const channel = supabase.channel('main_calendar_channel')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'AGENDAMENTOS' },
        (payload) => {
          console.log('🔄 [Realtime] AGENDAMENTOS changed:', payload.eventType);
          fetchAppointments();
        }
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'PACIENTES' },
        (payload) => {
          console.log('🔄 [Realtime] PACIENTES changed:', payload.eventType);
          fetchAppointments();
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('✅ [Realtime] Connected to calendar updates');
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAuthenticated, fetchAppointments]);

  if (!isOnline) return <ErrorPage type="offline" onRetry={() => window.location.reload()} />;

  const handleLogin = () => setIsAuthenticated(true);
  const handleLogout = async () => {
    await supabase.auth.signOut();
  };
  const handleRenewalSuccess = async () => {
    // Force reload user data to ensure 'active' status is reflected
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      await checkUserStatus(session.user);
    }
    // Force auth just in case checkUserStatus has a delay or race condition
    setIsAuthenticated(true);
    setAuthPage('landing'); // Reset to default
    window.location.reload(); // Hard reload to ensure fresh state and clear any cache
  };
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



  const handleJumpToDay = (date: Date) => { setCurrentDate(date); setViewMode('day'); };
  const handleOpenAppointmentModal = (day?: DayData) => {
    if (day) {
      setSelectedDay(day);
      setSelectedDays([day]);
    }
    setIsAppointmentModalOpen(true);
  };
  const handleEventClick = (event: CalendarEvent) => { if (event.isMore) return; setSelectedEvent(event); setIsEventModalOpen(true); };
  const handleMonthSelectFromYear = (monthIndex: number) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(monthIndex);
    setCurrentDate(newDate);
    setViewMode('month');
  };
  const handleNavigate = (mode: ViewMode) => {
    if (mode === viewMode) return;
    setViewMode(mode);
  };
  const handleOpenMedicalRecord = (patientId: string) => {
    setSelectedPatientId(patientId);
    setViewMode('medical_record');
  };

  const handleEventDrop = (event: CalendarEvent, newDate: Date) => {
    if (!event.id || !event.date) return;

    // Prevent dropping on the exact same time
    // Note: Day/Week view drops might have specific times, Month view has 00:00 usually?
    // Let's rely on user intent. If they drop it, they probably want to move it.
    setPendingReschedule({ event, newDate });
    setIsRescheduleModalOpen(true);
  };

  const confirmReschedule = async (finalDate: Date) => {
    if (!pendingReschedule) return;
    const { event } = pendingReschedule;

    setIsRescheduling(true);

    try {
      // Construct ISO string for the final confirmed date/time
      const yyyy = finalDate.getFullYear();
      const mm = String(finalDate.getMonth() + 1).padStart(2, '0');
      const dd = String(finalDate.getDate()).padStart(2, '0');
      const hh = String(finalDate.getHours()).padStart(2, '0');
      const min = String(finalDate.getMinutes()).padStart(2, '0');

      // Ensure we use the exact time provided by the modal (either kept or custom)
      const isoString = `${yyyy}-${mm}-${dd}T${hh}:${min}:00`;

      const { error } = await supabase
        .from('AGENDAMENTOS')
        .update({ horaDataInicio: isoString })
        .eq('Id', event.id);

      if (error) throw error;

      await fetchAppointments();
      setIsRescheduleModalOpen(false);
      setPendingReschedule(null);

    } catch (err) {
      console.error('Error moving event:', err);
      alert('Erro ao reagendar atendimento.');
    } finally {
      setIsRescheduling(false);
    }
  };

  const handleBackToPatients = () => {
    setSelectedPatientId(undefined);
    setViewMode('patients');
  };

  const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  const getHeaderTitle = () => {
    if (viewMode === 'year') return `${currentDate.getFullYear()} `;
    if (viewMode === 'day') return `${currentDate.getDate()} de ${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()} `;
    return `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()} `;
  };

  const selectedEvents = (selectedDay && Array.isArray(selectedDay.events)) ? selectedDay.events.filter(e => !e.isMore) : [];
  const isAgendaView = ['month', 'week', 'day', 'year'].includes(viewMode);
  const isMedicalRecord = viewMode === 'medical_record';
  const isGenericView = ['patients', 'profile', 'support', 'procedures', 'zapfisio', 'evaluations', 'financial', 'settings', 'management', 'stock', 'reports'].includes(viewMode) || isMedicalRecord;


  // PRIORITY: Update Password Screen
  if (authPage === 'update_password') return <UpdatePassword onBack={() => { setIsAuthenticated(false); setIsRecoveryMode(false); setAuthPage('login'); }} />;

  if (isAuthLoading) {
    // We can just return null here if we trigger the global loader on mount, 
    // but to avoid flashes, let's keep the local spinner OR use the new styled loader here too?
    // Actually, let's stick to the requested change: use the animation.
    // Since we can't easily access Context inside App (outside of return) without a wrapper component logic change,
    // I'll leave this local spinner for now OR replace the spinner UI in-place with the text 'Carregando...'.
    // But wait, the user wants the *logo animation*.
    // I can import LoadingScreen and render it here directly for the auth check!
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    if (authPage === 'landing') return <LandingPage onLoginClick={() => setAuthPage('login')} />;
    if (authPage === 'login') return <Login onLogin={handleLogin} onForgotPassword={() => setAuthPage('reset')} />;
    if (authPage === 'reset') return <ResetPassword onBack={() => setAuthPage('login')} />;
    if (authPage === 'renew') return <RenewalPlanSelector user={currentUser} onBack={() => setAuthPage('landing')} onSuccess={handleRenewalSuccess} />;
    if (authPage === '404') return <ErrorPage type="404" onGoHome={() => setAuthPage('landing')} />;
    if (authPage === 'clinic_suspended') return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-4 animate-in fade-in duration-500">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center space-y-6">
          <div className="w-20 h-20 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto shadow-sm">
            <AlertCircle size={32} />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Acesso Suspenso</h1>
            <p className="text-slate-500 font-medium leading-relaxed">
              A conta da clínica principal está inativa ou suspensa.
              Por favor, entre em contato com o administrador da clínica para regularizar o acesso.
            </p>
          </div>
          <button
            onClick={async () => { await supabase.auth.signOut(); window.location.reload(); }}
            className="w-full py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all active:scale-95"
          >
            Voltar ao Login
          </button>
        </div>
      </div>
    );
  }


  // Fallback name if nothing in Profile yet
  const userName = currentUser?.nome || currentUser?.user_metadata?.nome || 'Usuário';

  return (
    <div className="flex w-full h-screen bg-[#F8FAFC] font-['Inter'] overflow-hidden">
      {/* {isTransitioning && <LoadingScreen />} Managed by Context */}

      {!isMedicalRecord && (
        <Sidebar currentView={viewMode} onNavigate={handleNavigate} isMobileOpen={isSidebarOpen} onMobileClose={() => setIsSidebarOpen(false)} currentUser={currentUser} />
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
                      {viewMode === 'management' && 'Gestão'}
                      {viewMode === 'stock' && 'Controle de Estoque'}
                      {viewMode === 'reports' && 'Relatórios'}
                      {viewMode === 'financial' && 'Financeiro'}
                      {viewMode === 'settings' && 'Configurações'}
                      {viewMode === 'subscription' && 'Minha Assinatura'}
                    </h1>
                    {viewMode === 'dashboard' && <p className="text-sm text-slate-500 font-normal mt-1">Bem-vindo de volta, {userName.split(' ')[0]}.</p>}
                    {!isGenericView && viewMode !== 'dashboard' && (
                      <p className="text-sm text-slate-500 font-normal mt-1">
                        Total de <strong className="text-indigo-600">{totalAppointmentsCount}</strong> agendamentos
                      </p>
                    )}
                  </div>
                </div>

                {!isGenericView && (
                  <div className="flex items-center gap-4">
                    <div className="relative group">
                      <button className="bg-white border border-slate-200 text-slate-700 px-4 py-2.5 rounded-xl shadow-sm text-sm font-medium flex items-center gap-3 hover:bg-slate-50 transition-standard min-w-[200px] justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs font-semibold border border-indigo-200">
                            {/* Show Avatar of SELECTED calendar user if possible, or just keep current user? 
                                 Let's keep Current User Avatar/Name as this is the Profile Menu. 
                                 But we can show "Viewing: XYZ" ? No, keep it simple. Start with profile menu extension. 
                             */}
                            {currentUser?.avatar_url ? <img src={currentUser.avatar_url} className="w-full h-full rounded-full object-cover" /> : userName.substr(0, 2).toUpperCase()}
                          </div>
                          <div className="flex flex-col items-start overflow-hidden">
                            <span className="truncate font-semibold text-slate-900 leading-tight">{userName}</span>
                            {selectedCalendarUserId && selectedCalendarUserId !== currentUser?.id && (
                              <span className="text-[10px] text-indigo-600 font-bold uppercase tracking-wide truncate">
                                Visualizando: {teamMembers.find(m => m.id === selectedCalendarUserId)?.nome || 'Membro'}
                              </span>
                            )}
                          </div>
                        </div>
                        <ChevronDown size={14} className="text-slate-400" />
                      </button>
                      <div className="absolute right-0 top-full mt-2 w-full min-w-[240px] bg-white border border-slate-200 rounded-2xl shadow-xl opacity-0 group-hover:opacity-100 invisible group-hover:visible transition-all transform origin-top p-1.5 z-50 flex flex-col gap-1">

                        {/* Calendar Source Selection */}
                        <div className="px-3 py-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
                          Fonte da Agenda
                        </div>

                        <button
                          onClick={() => setSelectedCalendarUserId(currentUser?.id || null)}
                          className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition-colors flex items-center justify-between ${(!selectedCalendarUserId || selectedCalendarUserId === currentUser?.id)
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                          <span>Minha Agenda</span>
                          {(!selectedCalendarUserId || selectedCalendarUserId === currentUser?.id) && <CheckCircle2 size={14} />}
                        </button>

                        {teamMembers.length > 0 && (
                          <>
                            {teamMembers.map(member => (
                              <button
                                key={member.id}
                                onClick={() => setSelectedCalendarUserId(member.id)}
                                className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition-colors flex items-center justify-between ${selectedCalendarUserId === member.id
                                  ? 'bg-indigo-50 text-indigo-700'
                                  : 'text-slate-600 hover:bg-slate-50'
                                  }`}
                              >
                                <span className="truncate">{member.nome || 'Membro sem nome'}</span>
                                {selectedCalendarUserId === member.id && <CheckCircle2 size={14} />}
                              </button>
                            ))}
                          </>
                        )}

                        <div className="h-px bg-slate-100 my-1"></div>

                        <button onClick={handleLogout} className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-xl font-medium transition-standard">
                          Sair da conta
                        </button>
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
                  <button
                    onClick={() => setIsSelectionMode(!isSelectionMode)}
                    className={`p-2.5 rounded-xl transition-all border ${isSelectionMode ? 'bg-indigo-100 border-indigo-200 text-indigo-700 shadow-inner' : 'bg-white border-slate-200 text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
                    title={isSelectionMode ? "Modo Seleção Ativo" : "Ativar Seleção Múltipla"}
                  >
                    <MousePointer2 size={18} strokeWidth={isSelectionMode ? 2.5 : 2} />
                  </button>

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
                  {selectedDays.length > 0 && (
                    <button
                      onClick={() => setIsBlockModalOpen(true)}
                      className={`px-5 py-2.5 rounded-xl font-semibold text-sm shadow-lg transition-standard flex items-center gap-2 ${selectedDays.every(d => d.isBlocked)
                        ? 'bg-amber-100 text-amber-800 hover:bg-amber-200 shadow-amber-100'
                        : 'bg-slate-800 text-white hover:bg-slate-900 shadow-slate-200'
                        }`}
                    >
                      {selectedDays.every(d => d.isBlocked) ? <Unlock size={18} strokeWidth={2.5} /> : <Lock size={18} strokeWidth={2.5} />}
                      <span className="hidden md:inline">
                        {selectedDays.every(d => d.isBlocked) ? 'Desbloquear' : 'Bloquear'} {selectedDays.length > 1 ? `(${selectedDays.length})` : ''}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="flex-1">
              {viewMode === 'dashboard' && <Dashboard currentUser={currentUser} />}
              {viewMode === 'patients' && <PatientsList onPatientClick={handleOpenMedicalRecord} />}
              {viewMode === 'profile' && <Profile currentUser={currentUser} onUpdateUser={checkUserStatus} />}
              {viewMode === 'support' && <Support />}
              {viewMode === 'procedures' && <ProceduresList />}
              {viewMode === 'zapfisio' && <ZapFisio />}
              {viewMode === 'evaluations' && <EvaluationsList />}
              {viewMode === 'medical_record' && <MedicalRecord patientId={selectedPatientId} onBack={handleBackToPatients} />}
              {viewMode === 'financial' && <Financial />}
              {viewMode === 'settings' && <SettingsView />}
              {/* {viewMode === 'management' && <ManagementDashboard />} */}
              {/* {viewMode === 'stock' && <StockDashboard />} */}
              {/* {viewMode === 'reports' && <ReportsPage />} */}
              {viewMode === 'subscription' && <MySubscription />}
              {viewMode === 'month' && <CalendarGrid days={days} selectedDay={selectedDay} selectedDays={selectedDays} onSelectDay={handleSelectDay} onAddEvent={handleOpenAppointmentModal} onEventClick={handleEventClick} onEventDrop={handleEventDrop} />}
              {viewMode === 'day' && <DayView currentDate={currentDate} events={allEvents} onAddEvent={(date, time) => handleOpenAppointmentModal(selectedDay || undefined)} onEventClick={handleEventClick} onEventDrop={handleEventDrop} />}
              {viewMode === 'week' && <WeekView currentDate={currentDate} events={allEvents} onSelectDay={handleJumpToDay} onAddEvent={(date) => handleOpenAppointmentModal(undefined)} onEventClick={handleEventClick} onEventDrop={handleEventDrop} />}
              {viewMode === 'year' && <YearView currentYear={currentDate.getFullYear()} onSelectMonth={handleMonthSelectFromYear} />}

              {/* Daily Appointments List - Only in Agenda/Calendar Views */}
              {isAgendaView && <DailyAppointments />}
            </div>
          </div>
        </div>
        <AppointmentModal isOpen={isAppointmentModalOpen} onClose={() => setIsAppointmentModalOpen(false)} selectedDate={selectedDay} />
        <EventDetailsModal isOpen={isEventModalOpen} onClose={() => setIsEventModalOpen(false)} event={selectedEvent} />

        {/* Reschedule Confirmation Modal */}
        <RescheduleConfirmationModal
          isOpen={isRescheduleModalOpen}
          onClose={() => setIsRescheduleModalOpen(false)}
          onConfirm={confirmReschedule}
          event={pendingReschedule?.event || null}
          newDate={pendingReschedule?.newDate || null}
          isSaving={isRescheduling}
        />

        <BlockTimeModal
          isOpen={isBlockModalOpen}
          onClose={() => setIsBlockModalOpen(false)}
          selectedDates={selectedDays.map(d => d.dateObj).filter((d): d is Date => !!d)}
          onSuccess={fetchAppointments}
        />
        {
          currentUser && (
            <WelcomeModal isOpen={showWelcomeModal} onClose={() => setShowWelcomeModal(false)} userId={currentUser.id} />
          )
        }
      </main>
    </div>
  );
};

export default App;
