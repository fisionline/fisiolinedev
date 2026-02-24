import React, { useState, useEffect } from 'react';
import { X, Plus, Calendar, Clock, User, Phone, MessageCircle, FileText, CheckCircle2, Layers, Activity, ChevronDown, Trash2, Stethoscope } from 'lucide-react';
import { DayData, Procedure, ProcedureType } from '../../types';
import { supabase } from '../../supabaseClient';

// Helper for API calls
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const fetchWithAuth = async (endpoint: string, options: RequestInit = {}) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return null;

    const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
        ...(options.headers || {})
    };

    const res = await fetch(`${API_URL}/api/whatsapp${endpoint}`, {
        ...options,
        headers
    });
    return res.json();
};


interface AppointmentModalProps {
    isOpen: boolean;
    onClose: () => void;
    selectedDate: DayData | null;
}

export const AppointmentModal: React.FC<AppointmentModalProps> = ({ isOpen, onClose, selectedDate }) => {
    const [activeTab, setActiveTab] = useState<'new' | 'list'>('new');

    // Data State
    const [procedures, setProcedures] = useState<Procedure[]>([]);
    const [loadingProcs, setLoadingProcs] = useState(false);

    // Form State
    const [selectedType, setSelectedType] = useState<ProcedureType>('individual');
    const [selectedProcedureId, setSelectedProcedureId] = useState<string>('');

    const [patientName, setPatientName] = useState('');
    const [selectedPatientId, setSelectedPatientId] = useState('');
    const [patients, setPatients] = useState<any[]>([]);
    const [patientPhone, setPatientPhone] = useState('');
    const [clinicId, setClinicId] = useState('');
    const [notification, setNotification] = useState('Não notificar');

    // Professional State
    const [professionals, setProfessionals] = useState<any[]>([]);
    const [selectedProfessionalId, setSelectedProfessionalId] = useState('');
    const [selectedProfessionalName, setSelectedProfessionalName] = useState('');

    // Single Appointment State
    const [date, setDate] = useState('');
    const [time, setTime] = useState('08:00');
    // Repeat State
    const [repeat, setRepeat] = useState(false);
    const [extraDates, setExtraDates] = useState<{ date: string, time: string }[]>([]);

    // Package State
    const [packageDates, setPackageDates] = useState<{ date: string, time: string }[]>([]);

    // Blocked Times State
    const [blockedSlots, setBlockedSlots] = useState<{ start: string, end: string }[]>([]);

    // WhatsApp Templates State
    const [templates, setTemplates] = useState<any[]>([]);

    // Saving State

    // Saving State
    const [isSaving, setIsSaving] = useState(false);


    // Watch date change to fetch blocks
    const fetchBlockedSlots = async (dateStr: string) => {
        if (!dateStr) return;
        try {
            const { data, error } = await supabase
                .from('bloqueios')
                .select('hora_inicio, hora_fim')
                .eq('data', dateStr);

            if (error) {
                // Silect fail if table doesn't exist yet to avoid breaking app
                console.warn("Could not fetch blocks (maybe table missing?)", error);
                return;
            }
            if (data) {
                setBlockedSlots(data.map(b => ({ start: b.hora_inicio.slice(0, 5), end: b.hora_fim.slice(0, 5) })));
            }
        } catch (err) {
            console.error("Error fetching blocks", err);
        }
    };

    useEffect(() => {
        fetchProcedures();
        fetchPatients();
        fetchProfessionals();
        fetchClinicId();
        fetchTemplates();

        // Initialize date from calendar selection if available
        if (selectedDate && selectedDate.dateObj) {
            const yyyy = selectedDate.dateObj.getFullYear();
            const mm = String(selectedDate.dateObj.getMonth() + 1).padStart(2, '0');
            const dd = String(selectedDate.dateObj.getDate()).padStart(2, '0');
            const isoDate = `${yyyy}-${mm}-${dd}`;
            setDate(isoDate);
            fetchBlockedSlots(isoDate);
        }
    }, [isOpen, selectedDate]); // Added selectedDate to deps just in case

    useEffect(() => {
        if (date) {
            fetchBlockedSlots(date);
        } else {
            setBlockedSlots([]);
        }
    }, [date]);

    // Helper to generate available time slots
    const getAvailableTimeSlots = () => {
        const slots: string[] = [];
        const startHour = 6;
        const endHour = 22; // 22:00 last slot

        // Helper: Convert "HH:MM" to minutes
        const toMinutes = (t: string) => {
            if (!t) return 0;
            const [h, m] = t.split(':').map(Number);
            return (h * 60) + m;
        };

        for (let h = startHour; h <= endHour; h++) {
            for (let m = 0; m < 60; m += 15) {
                const timeString = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
                const slotMinutes = toMinutes(timeString);

                // Check if blocked
                const isBlocked = blockedSlots.some(block => {
                    const startMin = toMinutes(block.start);
                    const endMin = toMinutes(block.end);
                    return slotMinutes >= startMin && slotMinutes < endMin;
                });

                if (!isBlocked) {
                    slots.push(timeString);
                }
            }
        }
        return slots;
    };

    const timeOptions = getAvailableTimeSlots();

    // Reset time if current selection becomes blocked
    useEffect(() => {
        if (time && !timeOptions.includes(time)) {
            // Find first available slot
            if (timeOptions.length > 0) {
                setTime(timeOptions[0]);
            } else {
                setTime(''); // No slots available today
            }
        }
    }, [blockedSlots, date]); // Re-run when blocks or date changes

    const fetchProcedures = async () => {
        setLoadingProcs(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { data: userData } = await supabase
                .from('users')
                .select('owner_id')
                .eq('id', user.id)
                .single();

            const targetUserId = userData?.owner_id || user.id;

            const { data, error } = await supabase
                .from('Procedimentos')
                .select('*')
                .eq('user_id', targetUserId);

            if (error) throw error;

            const mapped: Procedure[] = (data || []).map(p => ({
                id: p.id,
                name: p.nome,
                price: p.preco,
                type: p.tipo as ProcedureType,
                description: p.descricao,
                sessions: p.sessoes,
                customColor: p.cor,
                colorClass: ''
            }));
            setProcedures(mapped);
        } catch (err) {
            console.error('Error fetching procedures:', err);
        } finally {
            setLoadingProcs(false);
        }
    };

    const fetchPatients = async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            const { data, error } = await supabase
                .from('PACIENTES')
                .select('IDP, Nome, Celular')
                .eq('user_id', session.user.id);

            if (error) throw error;
            setPatients(data || []);
        } catch (error) {
            console.error('Error fetching patients:', error);
        }
    };

    const fetchClinicId = async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            const { data, error } = await supabase
                .from('PROD-USUARIOS')
                .select('IdClinica')
                .eq('uid', session.user.id)
                .maybeSingle();

            if (data) {
                setClinicId(data.IdClinica);
            }
        } catch (error) {
            console.error('Error fetching clinic ID:', error);
        }
    };

    const fetchProfessionals = async () => {
        try {
            const { data, error } = await supabase
                .from('users')
                .select('id, nome, cargo, user_type')
                .eq('is_active', true);

            if (error) {
                console.error('Error fetching professionals:', error);
                // Fallback in case users table is restricted (using auth.users is simpler but not directly Queryable often)
                // But we know 'users' table works from previous query.
                return;
            }

            // Filter logic: Exclude 'Secretária' if needed? 
            // For now, allow all users as professionals
            setProfessionals(data || []);

            // Set default default to current user
            const { data: { session } } = await supabase.auth.getSession();
            if (session && data) {
                const me = data.find((u: any) => u.id === session.user.id);
                if (me) {
                    setSelectedProfessionalId(me.id);
                    setSelectedProfessionalName(me.nome);
                }
            }

        } catch (error) {
            console.error('Error fetching professionals:', error);
        }
    };

    const handleProfessionalChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const id = e.target.value;
        setSelectedProfessionalId(id);
        const prof = professionals.find(p => p.id === id);
        if (prof) {
            setSelectedProfessionalName(prof.nome);
        } else {
            setSelectedProfessionalName('');
        }
    };

    const fetchTemplates = async () => {
        try {
            const data = await fetchWithAuth('/templates');
            if (data && Array.isArray(data)) {
                setTemplates(data);
            }
        } catch (error) {
            console.error('Error fetching templates:', error);
        }
    };

    const handlePatientChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const id = e.target.value;
        setSelectedPatientId(id);

        const patient = patients.find(p => p.IDP === id);
        if (patient) {
            setPatientName(patient.Nome);
            setPatientPhone(patient.Celular || '');
        } else {
            setPatientName('');
            setPatientPhone('');
        }
    };

    const handleProcedureChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const id = e.target.value;
        setSelectedProcedureId(id);

        const proc = procedures.find(p => p.id === id);
        if (proc && proc.type === 'pacote' && proc.sessions) {
            // Initialize package slots
            const slots = Array(proc.sessions).fill(null).map(() => ({ date: '', time: '08:00' }));
            setPackageDates(slots);
        }
    };

    const handlePackageDateChange = (index: number, field: 'date' | 'time', value: string) => {
        const newSlots = [...packageDates];
        newSlots[index] = { ...newSlots[index], [field]: value };
        setPackageDates(newSlots);
    };

    // Repeat Logic handlers
    const addExtraDate = () => {
        setExtraDates([...extraDates, { date: '', time: '08:00' }]);
    };

    const removeExtraDate = (index: number) => {
        const newDates = [...extraDates];
        newDates.splice(index, 1);
        setExtraDates(newDates);
    };

    const handleExtraDateChange = (index: number, field: 'date' | 'time', value: string) => {
        const newSlots = [...extraDates];
        newSlots[index] = { ...newSlots[index], [field]: value };
        setExtraDates(newSlots);
    };

    const resetForm = () => {
        setActiveTab('new');
        setSelectedType('individual');
        setSelectedProcedureId('');
        setPatientName('');
        setSelectedPatientId('');
        setPatientPhone('');
        setNotification('Não notificar');
        setDate('');
        setTime('08:00');
        setRepeat(false);
        setExtraDates([]);
        setPackageDates([]);
    };

    // Helper function to create financial records
    const createFinancialRecords = async (appointments: any[]) => {
        console.log('Iniciando criação de registros financeiros para:', appointments.length, 'agendamentos.');
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                console.error('Sessão não encontrada ao criar financeiro');
                return;
            }

            const proc = procedures.find(p => p.id === selectedProcedureId);
            if (!proc) {
                console.error('Procedimento não encontrado ao criar financeiro. ID:', selectedProcedureId);
                return;
            }

            let successCount = 0;
            let errorCount = 0;

            for (const appointment of appointments) {
                // Ajuste de Data: Usar a data correta considerando fuso horário ou a string direta se possível
                // appointment.horaDataInicio é ISO String (UTC).
                // Se quisermos a data "visual" do agendamento, converte para objeto Date e formata YYYY-MM-DD local
                const apptDate = new Date(appointment.horaDataInicio);
                // Ajuste simples para pegar a data YYYY-MM-DD local (offset do browser)
                const localDate = apptDate.toLocaleDateString('en-CA'); // formata YYYY-MM-DD locais

                console.log('Criando transação para agendamento:', appointment.Id, 'Data:', localDate);

                const { error } = await supabase.rpc('add_transaction', {
                    p_user_id: session.user.id,
                    p_tipo: 'receita',
                    p_descricao: `Agendamento - ${proc.name}`,
                    p_valor: proc.price, // Garante que é número
                    p_data: localDate, // Usa data corrigida
                    p_vencimento: localDate,
                    p_status: 'pendente',
                    p_categoria: 'Atendimento',
                    p_centro_custo: null,
                    p_forma_pagamento: null,
                    p_observacoes: `Paciente: ${patientName}`,
                    p_id_clinica: clinicId,
                    p_agendamento_id: appointment.Id
                });

                if (error) {
                    console.error('Erro RPC add_transaction:', error);
                    errorCount++;
                } else {
                    successCount++;
                }
            }

            if (errorCount > 0) {
                alert(`Atenção: ${errorCount} registro(s) financeiro(s) não puderam ser criados. Verifique o console.`);
            }
            console.log(`Financeiro: ${successCount} sucessos, ${errorCount} erros.`);

        } catch (error) {
            console.error('Erro fatal ao criar registros financeiros:', error);
            alert('Erro ao processar financeiro automático.');
        }
    };

    const handleSave = async () => {
        // Validation
        if (!selectedPatientId) return alert('Selecione um paciente');
        if (!selectedProcedureId) return alert('Selecione um procedimento');

        setIsSaving(true);
        try {
            const proc = procedures.find(p => p.id === selectedProcedureId);
            if (!proc) throw new Error('Procedimento inválido');

            const { data: { user } } = await supabase.auth.getUser();
            // const professionalName = user?.user_metadata?.name || 'Profissional'; // Removed to use selected

            const linkProcedure = true; // Use FK if column exists, else just data

            let createdAppointments: any[] = [];

            const commonData = {
                nomePaciente: patientName,
                IdPaciente: selectedPatientId,
                ProcemimentoNome: proc.name,
                IdProcedimento: linkProcedure ? proc.id : null,
                tipoAtendimento: proc.type,
                LembreteEnvio: notification,
                AtendimentoRealizado: 'pendente',
                ProfissionalNome: selectedProfessionalName || 'Profissional', // Use selected name
                fisioterapeuta: selectedProfessionalId || user?.id, // Use selected ID
                IdClinica: clinicId,
                ValorAtendimento: proc.price // Adding the price
            };

            if (proc.type === 'pacote') {
                // Validate all dates filled
                const incomplete = packageDates.some(s => !s.date || !s.time);
                if (incomplete) {
                    alert('Por favor, preencha todas as datas e horários do pacote.');
                    setIsSaving(false);
                    return;
                }

                const records = packageDates.map(slot => ({
                    ...commonData,
                    Id: Math.floor(Math.random() * 9000000000) + 1000000000,
                    horaDataInicio: `${slot.date}T${slot.time}:00`
                }));
                createdAppointments = records;

                const { error } = await supabase.from('AGENDAMENTOS').insert(records);
                if (error) throw error;

                // Create financial records for paid procedures
                if (proc.price > 0) {
                    await createFinancialRecords(records);
                }

            } else {
                // Individual / Mensal
                if (!date) {
                    alert('Selecione uma data.');
                    setIsSaving(false);
                    return;
                }

                if (!time || !timeOptions.includes(time)) {
                    alert('Horário inválido ou bloqueado. Por favor, selecione um horário disponível.');
                    setIsSaving(false);
                    return;
                }

                const recordsToInsert = [];

                // Primary appointment
                recordsToInsert.push({
                    ...commonData,
                    Id: Math.floor(Math.random() * 9000000000) + 1000000000,
                    horaDataInicio: `${date}T${time}:00`,
                    TipoMensal: selectedType === 'mensal' ? 'true' : 'false'
                });

                // Extra appointments if repeat is active
                if (repeat && extraDates.length > 0) {
                    const incomplete = extraDates.some(d => !d.date || !d.time);
                    if (incomplete) {
                        alert('Por favor, preencha todas as datas de repetição.');
                        setIsSaving(false);
                        return;
                    }

                    extraDates.forEach(slot => {
                        recordsToInsert.push({
                            ...commonData,
                            Id: Math.floor(Math.random() * 9000000000) + 1000000000,
                            horaDataInicio: `${slot.date}T${slot.time}:00`,
                            TipoMensal: selectedType === 'mensal' ? 'true' : 'false'
                        });
                    });
                }

                const { error } = await supabase.from('AGENDAMENTOS').insert(recordsToInsert);
                if (error) throw error;
                createdAppointments = recordsToInsert;

                // Create financial records for paid procedures
                if (proc.price > 0) {
                    await createFinancialRecords(recordsToInsert);
                }
            }


            // --- WHATSAPP SCHEDULING ---
            // --- WHATSAPP SCHEDULING ---
            if (notification !== 'Não notificar' && selectedPatientId && patientPhone && createdAppointments.length > 0) {
                const scheduleWhatsApp = async (apptDate: string, apptTime: string, appointmentId: number) => {
                    let minutesBefore = 0;
                    if (notification === '15 min antes') minutesBefore = 15;
                    else if (notification === '30 min antes') minutesBefore = 30;
                    else if (notification === '1 hora antes') minutesBefore = 60;
                    else if (notification === '2 horas antes') minutesBefore = 120;
                    else if (notification === '24 horas antes') minutesBefore = 1440;
                    else if (notification === 'Imediatamente') minutesBefore = 0; // Send now

                    const apptDateTime = new Date(`${apptDate}T${apptTime}:00`);
                    const scheduleTime = new Date(apptDateTime.getTime() - (minutesBefore * 60000));

                    // Get Template
                    const template = templates.find(t => t.type === 'confirmation') || {
                        content: 'Olá Sr(a) [Paciente]!!\n🚨 Não se esqueça do seu atendimento!\nData: [Data] Horário: [Horário]\nFisioterapeuta: Dra. [Profissional]'
                    };

                    const { data: { user } } = await supabase.auth.getUser();
                    const professionalName = user?.user_metadata?.name || user?.email || 'Profissional';

                    // Replace Variables
                    let msg = template.content
                        .replace(/\[Paciente\]/gi, patientName)
                        .replace(/\[Data\]/gi, apptDate.split('-').reverse().join('/'))
                        .replace(/\[Horário\]/gi, apptTime)
                        .replace(/\[Profissional\]/gi, professionalName);

                    // Call API
                    await fetchWithAuth('/schedule', {
                        method: 'POST',
                        body: JSON.stringify({
                            patientName,
                            phone: patientPhone,
                            message: msg,
                            scheduledAt: scheduleTime.toISOString(),
                            appointmentId
                        })
                    });
                };

                // Schedule for all created appointments
                for (const appt of createdAppointments) {
                    // Extract date/time from ISO string (YYYY-MM-DDTHH:MM:SS)
                    if (appt.horaDataInicio) {
                        const [datePart, timeFull] = appt.horaDataInicio.split('T');
                        const timePart = timeFull.substring(0, 5);
                        await scheduleWhatsApp(datePart, timePart, appt.Id);
                    }
                }
            }

            alert('Agendamento realizado com sucesso!');
            resetForm();
            onClose();

        } catch (err: any) {
            console.error('Error saving:', err);
            alert('Erro ao salvar agendamento: ' + (err.message || 'Erro desconhecido'));
        } finally {
            setIsSaving(false);
        }
    };


    const filteredProcedures = procedures.filter(p => p.type === selectedType);
    const selectedProcedure = procedures.find(p => p.id === selectedProcedureId);

    // Helper for type buttons
    const TypeButton = ({ type, label, icon: Icon }: { type: ProcedureType, label: string, icon: any }) => (
        <button
            onClick={() => { setSelectedType(type); setSelectedProcedureId(''); }}
            className={`flex-1 py-3 rounded-xl border-2 transition-all flex flex-col items-center justify-center gap-1
          ${selectedType === type
                    ? 'border-[#7B61FF] bg-[#7B61FF]/5 text-[#7B61FF]'
                    : 'border-transparent bg-gray-50 text-gray-400 hover:bg-gray-100'}`}
        >
            <Icon size={20} className={selectedType === type ? 'text-[#7B61FF]' : 'text-gray-400'} />
            <span className="text-xs font-bold uppercase">{label}</span>
        </button>
    );

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
                className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            />

            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh] animate-fadeIn">

                {/* Header */}
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-white shrink-0">
                    <h2 className="text-xl font-bold text-[#7B61FF]">
                        Novo Agendamento
                    </h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-2 hover:bg-gray-50 rounded-full">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-6">

                    {/* Professional Selector */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-gray-700 ml-1 uppercase">Profissional</label>
                        <div className="relative">
                            <Stethoscope className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <select
                                value={selectedProfessionalId}
                                onChange={handleProfessionalChange}
                                className="w-full pl-10 pr-4 py-3 bg-white border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#7B61FF] appearance-none text-gray-700"
                            >
                                <option value="">Selecione o profissional...</option>
                                {professionals.map(p => (
                                    <option key={p.id} value={p.id}>{p.nome}</option>
                                ))}
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                        </div>
                    </div>

                    {/* Patient Name - Replaced with Select */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-gray-700 ml-1 uppercase">Nome do Paciente</label>
                        <div className="relative">
                            <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <select
                                value={selectedPatientId}
                                onChange={handlePatientChange}
                                className="w-full pl-10 pr-4 py-3 bg-white border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#7B61FF] appearance-none text-gray-700"
                            >
                                <option value="">Selecione o paciente...</option>
                                {patients.map(p => (
                                    <option key={p.IDP} value={p.IDP}>{p.Nome}</option>
                                ))}
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                        </div>
                    </div>

                    {/* Type Selector */}
                    <div className="flex gap-3">
                        <TypeButton type="individual" label="Individual" icon={User} />
                        <TypeButton type="mensal" label="Mensal" icon={Calendar} />
                        <TypeButton type="pacote" label="Pacote" icon={Layers} />
                    </div>

                    {/* Procedure Dropdown */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-gray-700 ml-1 uppercase">Procedimento</label>
                        <select
                            value={selectedProcedureId}
                            onChange={handleProcedureChange}
                            className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] appearance-none"
                            disabled={loadingProcs}
                        >
                            <option value="">Selecione o procedimento...</option>
                            {filteredProcedures.map(p => (
                                <option key={p.id} value={p.id}>{p.name} - {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(p.price)}</option>
                            ))}
                        </select>
                        {filteredProcedures.length === 0 && !loadingProcs && (
                            <p className="text-xs text-orange-500 ml-1">Nenhum procedimento desse tipo encontrado.</p>
                        )}
                    </div>

                    {/* CONDITIONAL CONTENT */}
                    {selectedType === 'pacote' ? (
                        // PACKAGE FLOW
                        <div className="space-y-4 animate-fadeIn">
                            <div className="bg-purple-50 p-4 rounded-xl border border-purple-100">
                                <div className="flex items-center gap-2 mb-2 text-purple-700 font-bold text-sm">
                                    <Layers size={16} />
                                    Agendamento de Pacote
                                </div>
                                <p className="text-xs text-purple-600 mb-4">
                                    Este procedimento possui <strong>{selectedProcedure?.sessions || 0} sessões</strong>.
                                    Por favor, defina a data e horário de cada uma.
                                </p>

                                <div className="space-y-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                                    {packageDates.map((slot, idx) => (
                                        <div key={idx} className="flex gap-2 items-center">
                                            <span className="text-xs font-bold text-purple-400 w-6">#{idx + 1}</span>
                                            <input
                                                type="date"
                                                value={slot.date}
                                                min={`${new Date().getFullYear()}-01-01`}
                                                onChange={(e) => handlePackageDateChange(idx, 'date', e.target.value)}
                                                className="flex-1 p-2 text-sm border border-purple-200 rounded-lg focus:outline-none focus:border-purple-500"
                                                required
                                            />
                                            <input
                                                type="time"
                                                value={slot.time}
                                                step="900"
                                                onChange={(e) => handlePackageDateChange(idx, 'time', e.target.value)}
                                                className="w-24 p-2 text-sm border border-purple-200 rounded-lg focus:outline-none focus:border-purple-500"
                                                required
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ) : (
                        // INDIVIDUAL / MENSAL FLOW
                        <div className="space-y-5 animate-fadeIn">
                            <div className="grid grid-cols-3 gap-4">
                                <div className="col-span-2 space-y-1.5">
                                    <label className="text-xs font-bold text-gray-700 ml-1 uppercase">Data</label>
                                    <input
                                        type="date"
                                        value={date}
                                        min={`${new Date().getFullYear()}-01-01`}
                                        onChange={(e) => setDate(e.target.value)}
                                        className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#7B61FF]"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-gray-700 ml-1 uppercase">Horário</label>
                                    <select
                                        value={time}
                                        onChange={(e) => setTime(e.target.value)}
                                        className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl text-sm font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] appearance-none"
                                    >
                                        {timeOptions.map(t => (
                                            <option key={t} value={t}>{t}</option>
                                        ))}
                                        {!timeOptions.includes(time) && time && (
                                            <option value={time} disabled>{time} (Bloqueado/Indisponível)</option>
                                        )}
                                    </select>
                                    <div className="text-[10px] text-gray-400 mt-1 ml-1">
                                        Horários bloqueados não são exibidos.
                                    </div>
                                </div>
                            </div>

                            {/* Checkbox Repeat */}
                            <div className="bg-orange-50 border border-orange-100 rounded-xl p-4 space-y-4">
                                <label className="flex items-center gap-3 cursor-pointer group">
                                    <div className="relative flex items-center">
                                        <input
                                            type="checkbox"
                                            checked={repeat}
                                            onChange={(e) => setRepeat(e.target.checked)}
                                            className="peer w-5 h-5 cursor-pointer appearance-none rounded border border-gray-300 checked:bg-[#7B61FF] checked:border-transparent transition-all bg-white"
                                            disabled={!selectedProcedureId}
                                        />
                                        <CheckCircle2 size={14} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 peer-checked:opacity-100 pointer-events-none" />
                                    </div>
                                    <span className={`text-sm font-medium transition-colors ${selectedProcedureId ? 'text-gray-700 group-hover:text-[#7B61FF]' : 'text-gray-400'}`}>Quero repetir este atendimento</span>
                                </label>

                                {repeat && (
                                    <div className="pl-8 space-y-3 animate-fadeIn">
                                        <p className="text-xs text-orange-700">Adicione datas adicionais para este mesmo procedimento:</p>

                                        <div className="space-y-2">
                                            {extraDates.map((slot, idx) => (
                                                <div key={idx} className="flex gap-2 items-center animate-fadeIn">
                                                    <span className="text-xs font-bold text-orange-400 w-4">#{idx + 1}</span>
                                                    <input
                                                        type="date"
                                                        value={slot.date}
                                                        min={`${new Date().getFullYear()}-01-01`}
                                                        onChange={(e) => handleExtraDateChange(idx, 'date', e.target.value)}
                                                        className="flex-1 p-2 text-sm border border-orange-200 rounded-lg focus:outline-none focus:border-orange-500"
                                                    />
                                                    <input
                                                        type="time"
                                                        value={slot.time}
                                                        onChange={(e) => handleExtraDateChange(idx, 'time', e.target.value)}
                                                        className="w-24 p-2 text-sm border border-orange-200 rounded-lg focus:outline-none focus:border-orange-500"
                                                    />
                                                    <button
                                                        onClick={() => removeExtraDate(idx)}
                                                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>

                                        <button
                                            onClick={addExtraDate}
                                            className="text-xs flex items-center gap-1 font-bold text-orange-600 hover:text-orange-800 bg-orange-100 px-3 py-1.5 rounded-lg transition-colors"
                                        >
                                            <Plus size={14} />
                                            Adicionar data
                                        </button>
                                    </div>
                                )}

                                {!selectedProcedureId && (
                                    <p className="text-xs text-orange-400 pl-8">
                                        Selecione um procedimento para habilitar a repetição.
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Common Fields */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-gray-700 ml-1 uppercase">Celular do Paciente</label>
                        <div className="relative">
                            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                type="text"
                                value={patientPhone}
                                readOnly
                                disabled
                                placeholder="(00) 00000-0000"
                                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-500 cursor-not-allowed focus:outline-none"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-gray-700 ml-1 uppercase flex items-center gap-1">
                            Notificar por ZapFisio
                            <MessageCircle size={14} className="text-green-500 fill-current" />
                        </label>
                        <select
                            value={notification}
                            onChange={(e) => setNotification(e.target.value)}
                            className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#7B61FF]"
                        >
                            <option>Não notificar</option>
                            <option>Imediatamente</option>
                            <option>15 min antes</option>
                            <option>30 min antes</option>
                            <option>1 hora antes</option>
                            <option>2 horas antes</option>
                            <option>24 horas antes</option>
                        </select>

                    </div>

                </div>

                {/* Footer */}
                <div className="p-6 border-t border-gray-100 bg-gray-50/50 shrink-0">
                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="w-full bg-[#7B61FF] hover:bg-[#6A51E6] text-white font-bold text-sm uppercase tracking-wide py-3.5 rounded-xl shadow-lg shadow-indigo-200 transition-all transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {isSaving ? <div className="w-5 h-5 border-2 border-white/50 border-t-white rounded-full animate-spin" /> : 'Criar Agendamento'}
                    </button>
                </div>

            </div>
        </div>
    );
};