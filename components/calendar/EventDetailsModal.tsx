import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, Calendar, Ban, RefreshCw, Trash2, ArrowLeft, Save } from 'lucide-react';
import { CalendarEvent } from '../../types';
import { supabase } from '../../supabaseClient';

interface EventDetailsModalProps {
   isOpen: boolean;
   onClose: () => void;
   event: CalendarEvent | null;
}

export const EventDetailsModal: React.FC<EventDetailsModalProps> = ({ isOpen, onClose, event }) => {
   const [view, setView] = useState<'details' | 'absence' | 'reschedule' | 'delete'>('details');
   const [absenceReason, setAbsenceReason] = useState('');
   const [absenceDescription, setAbsenceDescription] = useState('');

   // Reschedule State
   const [rescheduleDate, setRescheduleDate] = useState('');
   const [rescheduleTime, setRescheduleTime] = useState('');
   const [selectedProcedure, setSelectedProcedure] = useState('');
   const [notificationTime, setNotificationTime] = useState('');
   const [isNonMonthly, setIsNonMonthly] = useState(false);
   const [proceduresList, setProceduresList] = useState<any[]>([]);

   const [saving, setSaving] = useState(false);

   // Blocked Slots State
   const [blockedSlots, setBlockedSlots] = useState<{ start: string, end: string }[]>([]);

   useEffect(() => {
      if (isOpen) {
         setView('details');
         setAbsenceReason(event?.missedReason || '');
         setAbsenceDescription(event?.missedDescription || '');

         // Initialize reschedule form with current event data
         if (event?.date) {
            const d = event.date.toISOString().split('T')[0];
            setRescheduleDate(d);
            fetchBlockedSlots(d);
         }
         if (event?.time) {
            setRescheduleTime(event.time);
         }
         // Fetch procedures when modal opens
         fetchProcedures();
      }
   }, [isOpen, event]);

   // Listen for date changes to fetch new blocks
   useEffect(() => {
      if (rescheduleDate) {
         fetchBlockedSlots(rescheduleDate);
      }
   }, [rescheduleDate]);

   const fetchBlockedSlots = async (dateStr: string) => {
      if (!dateStr) return;
      try {
         const { data, error } = await supabase
            .from('bloqueios')
            .select('hora_inicio, hora_fim')
            .eq('data', dateStr);

         if (data) {
            setBlockedSlots(data.map(b => ({ start: b.hora_inicio.slice(0, 5), end: b.hora_fim.slice(0, 5) })));
         } else {
            setBlockedSlots([]);
         }
      } catch (err) {
         console.error("Error fetching blocks", err);
      }
   };

   // Helper: Generate Available Time Slots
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

   // Reset time if current selection becomes blocked
   useEffect(() => {
      if (view === 'reschedule' && rescheduleTime && !timeOptions.includes(rescheduleTime)) {
         // If current time is blocked, try to pick first available
         // But if it's the initial load, we might want to keep it visually but show error
         // For now, let's just clear it or pick first available
         if (timeOptions.length > 0) {
            // Optional: don't auto-change immediately to avoid confusing user, 
            // but for consistency with AppointmentModal let's set it to valid or empty
            setRescheduleTime(timeOptions[0]);
         } else {
            setRescheduleTime('');
         }
      }
   }, [blockedSlots, rescheduleDate]);

   const fetchProcedures = async () => {
      try {
         const { data: { user } } = await supabase.auth.getUser();
         if (!user) return;
         const { data: userData } = await supabase.from('users').select('owner_id').eq('id', user.id).single();
         const targetUserId = userData?.owner_id || user.id;

         const { data, error } = await supabase.from('Procedimentos').select('*').eq('user_id', targetUserId);
         if (error) throw error;
         setProceduresList(data || []);
         // Try to pre-select procedure if event has one
         if (data && event?.procedure) {
            const found = data.find((p: any) => p.nome === event.procedure);
            if (found) setSelectedProcedure(found.id);
         }
      } catch (err) {
         console.error('Error fetching procedures:', err);
      }
   };

   if (!isOpen || !event) return null;

   // Format date if available, otherwise just mock
   const dateStr = event.date
      ? event.date.toLocaleDateString('pt-BR')
      : 'Data não informada';

   // Determine status color and text
   const getStatusConfig = () => {
      if (event.missed) {
         return { bg: 'bg-red-50', text: 'text-red-600', label: 'Faltou', icon: <Ban size={16} /> };
      }
      switch (event.status) {
         case 'realizado': return { bg: 'bg-emerald-50', text: 'text-emerald-600', label: 'Realizado', icon: <CheckCircle2 size={16} /> };
         case 'pendente': return { bg: 'bg-amber-50', text: 'text-amber-600', label: 'Pendente', icon: <Calendar size={16} /> };
         case 'cancelado': return { bg: 'bg-red-50', text: 'text-red-600', label: 'Cancelado', icon: <Ban size={16} /> };
         case 'confirmado': return { bg: 'bg-cyan-50', text: 'text-cyan-600', label: 'Confirmado', icon: <CheckCircle2 size={16} /> };
         default: return { bg: 'bg-gray-50', text: 'text-gray-600', label: 'Desconhecido', icon: <Calendar size={16} /> };
      }
   };

   const statusConfig = getStatusConfig();

   const handleReschedule = async () => {
      if (!rescheduleDate || !rescheduleTime || !selectedProcedure) {
         alert('Por favor, preencha todos os campos obrigatórios.');
         return;
      }

      // Validation against blocked slots
      if (!timeOptions.includes(rescheduleTime)) {
         alert('Horário inválido ou bloqueado. Por favor, selecione um horário disponível.');
         return;
      }

      setSaving(true);
      try {
         // Find selected procedure details
         const procDetails = proceduresList.find(p => p.id === selectedProcedure);
         if (!procDetails) throw new Error('Procedimento não encontrado');

         // Construct new timestamp
         const newDateTime = new Date(`${rescheduleDate}T${rescheduleTime}:00`);

         const updatePayload: any = {
            horaDataInicio: newDateTime.toISOString(),
            IdProcedimento: selectedProcedure,
            ProcemimentoNome: procDetails.nome,
            ValorAtendimento: procDetails.preco,
            codcor: procDetails.cor || 'black', // Default or fetch from proc
            dataReagendamento: new Date().toISOString(),
            TipoMensal: isNonMonthly ? 'nao_mensal' : 'mensal' // Assuming 'mensal' is default or based on current
         };

         // Correctly handle absence removal if missed was true previously
         if (event.missed) {
            updatePayload.falta = 'false'; // or null depending on DB schema, usually 'false' string based on previous reads
            updatePayload.motivoFalta = null;
            updatePayload.descricaoFalta = null;
         }

         const { error } = await supabase
            .from('AGENDAMENTOS')
            .update(updatePayload)
            .eq('Id', event.id);

         if (error) throw error;

         alert('Sessão reagendada com sucesso!');
         onClose();

      } catch (error: any) {
         console.error('Error rescheduling:', error);
         alert(`Erro ao reagendar: ${error.message || 'Erro desconhecido'}`);
      } finally {
         setSaving(false);
      }
   };

   const handleSaveAbsence = async () => {
      setSaving(true);
      try {
         const { error } = await supabase
            .from('AGENDAMENTOS')
            .update({
               falta: 'true',
               motivoFalta: absenceReason,
               descricaoFalta: absenceDescription
            })
            .eq('Id', event.id);

         if (error) throw error;

         alert('Ausência justificada com sucesso!');
         onClose(); // Close modal upon success

      } catch (error: any) {
         console.error('Error saving absence:', error);
         alert(`Erro ao salvar ausência: ${error.message || 'Erro desconhecido'}`);
      } finally {
         setSaving(false);
      }
   };

   const handleDelete = async () => {
      setSaving(true);
      try {
         const { error } = await supabase
            .from('AGENDAMENTOS')
            .delete()
            .eq('Id', event.id);

         if (error) throw error;

         // alert('Agendamento excluído com sucesso!'); // Feedback might be too intrusive if list updates automatically, but keeping for safety
         onClose();
      } catch (error: any) {
         console.error('Error deleting event:', error);
         alert(`Erro ao excluir: ${error.message || 'Erro desconhecido'}`);
      } finally {
         setSaving(false);
      }
   };

   return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
         {/* Backdrop */}
         <div
            className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm transition-opacity"
            onClick={onClose}
         />

         {/* Modal Card */}
         <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md animate-fadeIn scale-100 transition-all overflow-hidden flex flex-col max-h-[90vh]">

            {view === 'details' && (
               <>
                  {/* Header content */}
                  <div className="p-6 pb-4">
                     <div className="flex justify-end absolute top-2 right-2">
                        <button
                           onClick={onClose}
                           className="text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100 transition-colors"
                        >
                           <X size={20} />
                        </button>
                     </div>

                     <div className="flex items-start gap-4 mb-4 pr-6">
                        {/* Avatar */}
                        <div className="w-16 h-16 rounded-full border-2 border-indigo-100 flex items-center justify-center bg-indigo-50 overflow-hidden shrink-0 shadow-sm">
                           {event.photo ? (
                              <img src={event.photo} alt={event.patientName} className="w-full h-full object-cover" />
                           ) : (
                              <span className="text-xl font-bold text-indigo-400">
                                 {event.patientName.substr(0, 2).toUpperCase()}
                              </span>
                           )}
                        </div>

                        <div className="flex-1">
                           <h3 className="text-lg font-bold text-gray-800 uppercase leading-snug">
                              {event.patientName}
                           </h3>
                           <div className="mt-1 text-sm text-gray-600">
                              <span className="font-bold text-gray-700">Procedimento: </span>
                              {event.procedure || 'Fisioterapia Geral'}
                           </div>
                           <div className="mt-0.5 text-sm text-gray-500">
                              <span className="font-medium text-gray-600">Queixa Principal: </span>
                              {event.complaint || 'Não informada'}
                           </div>
                        </div>
                     </div>

                     <div className="border-t border-b border-gray-100 py-4 mb-4 flex items-center justify-between">
                        <div>
                           <span className="font-bold text-gray-800 text-lg">Hora: </span>
                           <span className="text-gray-700 text-base font-medium">{dateStr} - {event.time}</span>
                        </div>
                        <div className="text-right">
                           <span className="font-bold text-gray-800 text-base">Nº de sessões: </span>
                           <span className="text-gray-700 font-medium">{event.sessionNumber || 1}</span>
                        </div>
                     </div>

                     {/* Status Badge */}
                     <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full ${statusConfig.bg} ${statusConfig.text} font-bold text-sm`}>
                        {statusConfig.icon}
                        {statusConfig.label}
                     </div>

                     {event.missed && (
                        <div className="mt-4 p-3 bg-red-50 rounded-lg border border-red-100">
                           <p className="text-xs font-bold text-red-500 uppercase mb-1">Motivo da Falta</p>
                           <p className="text-sm text-gray-700">{event.missedReason || 'Não informado'}</p>
                           {event.missedDescription && <p className="text-xs text-gray-500 mt-1 italic">"{event.missedDescription}"</p>}
                        </div>
                     )}
                  </div>

                  {/* Action Buttons */}
                  <div className="p-6 pt-2 grid grid-cols-3 gap-3">
                     <button
                        onClick={() => setView('absence')}
                        className="flex items-center justify-center gap-2 py-2 px-3 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 hover:text-gray-800 font-medium text-sm transition-colors"
                     >
                        <Ban size={16} />
                        {event.missed ? 'Editar Ausência' : 'Ausência'}
                     </button>

                     <button
                        onClick={() => setView('reschedule')}
                        className="flex items-center justify-center gap-2 py-2 px-3 border border-indigo-200 text-indigo-600 rounded-lg hover:bg-indigo-50 font-medium text-sm transition-colors">
                        <RefreshCw size={16} />
                        Reagendar
                     </button>

                     <button
                        onClick={() => setView('delete')}
                        className="flex items-center justify-center gap-2 py-2 px-3 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 font-medium text-sm transition-colors">
                        <Trash2 size={16} />
                        Excluir
                     </button>
                  </div>
               </>
            )}

            {view === 'absence' && (
               <>
                  {/* ABSENCE FORM View */}
                  <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                     <h3 className="text-lg font-bold text-gray-800">Justificar Ausência</h3>
                     <button onClick={() => setView('details')} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
                  </div>

                  <div className="p-6 space-y-4">
                     <p className="text-sm font-bold text-gray-500">{event.patientName}</p>

                     <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5">Motivo</label>
                        <select
                           value={absenceReason}
                           onChange={(e) => setAbsenceReason(e.target.value)}
                           className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#7B61FF]"
                        >
                           <option value="">Selecione o motivo</option>
                           <option value="Ausência do paciente">Ausência do paciente</option>
                           <option value="Paciente internado">Paciente internado</option>
                           <option value="Mal tempo">Mal tempo</option>
                           <option value="Falta de transporte">Falta de transporte</option>
                           <option value="Outros">Outros</option>
                        </select>
                     </div>

                     <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5">Descrição</label>
                        <textarea
                           value={absenceDescription}
                           onChange={(e) => setAbsenceDescription(e.target.value)}
                           placeholder="Descreva observações adicionais..."
                           rows={4}
                           className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] resize-none"
                        />
                     </div>
                  </div>

                  <div className="p-6 border-t border-gray-100 bg-gray-50/50 flex gap-3 justify-end">
                     <button
                        onClick={() => setView('details')}
                        className="px-4 py-2.5 border border-gray-200 text-gray-600 font-bold rounded-xl hover:bg-white transition-colors"
                     >
                        Voltar
                     </button>
                     <button
                        onClick={handleSaveAbsence}
                        disabled={!absenceReason || saving}
                        className="px-6 py-2.5 bg-[#10B981] hover:bg-[#059669] text-white font-bold rounded-xl shadow-md transition-colors disabled:opacity-50 flex items-center gap-2"
                     >
                        {saving ? 'Salvando...' : 'Salvar alterações'}
                     </button>
                  </div>
               </>
            )}

            {view === 'reschedule' && (
               <>
                  <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                     <h3 className="text-lg font-bold text-gray-800">Reagendar sessão</h3>
                     <button onClick={() => setView('details')} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
                  </div>

                  <div className="p-6 space-y-4">
                     <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5">Data e Horário</label>
                        <div className="flex gap-2">
                           <input
                              type="date"
                              value={rescheduleDate}
                              onChange={(e) => setRescheduleDate(e.target.value)}
                              className="flex-1 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#7B61FF]"
                           />
                           {/* CHANGED TO SELECT FOR BLOCKING SUPPORT */}
                           <select
                              value={rescheduleTime}
                              onChange={(e) => setRescheduleTime(e.target.value)}
                              className="w-32 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#7B61FF]"
                           >
                              {timeOptions.map(t => (
                                 <option key={t} value={t}>{t}</option>
                              ))}
                              {rescheduleTime && !timeOptions.includes(rescheduleTime) && (
                                 <option value={rescheduleTime} disabled>{rescheduleTime} (Bloqueado)</option>
                              )}
                           </select>
                        </div>
                     </div>

                     <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5 flex items-center gap-2">
                           Notificar por ZapFisio <span className="text-green-500">💬</span>
                        </label>
                        <select
                           value={notificationTime}
                           onChange={(e) => setNotificationTime(e.target.value)}
                           disabled={true}
                           className="w-full px-4 py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-gray-400 cursor-not-allowed"
                        >
                           <option value="">Selecione o tempo</option>
                           <option value="1_hour">1 hora antes</option>
                           <option value="24_hours">24 horas antes</option>
                        </select>
                     </div>

                     <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5 flex items-center gap-2">
                           Procedimento <span className="w-2 h-2 rounded-full bg-black"></span>
                        </label>
                        <select
                           value={selectedProcedure}
                           onChange={(e) => setSelectedProcedure(e.target.value)}
                           className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#7B61FF]"
                        >
                           <option value="">Selecione o procedimento</option>
                           {proceduresList.map((proc) => (
                              <option key={proc.id} value={proc.id}>{proc.nome}</option>
                           ))}
                        </select>
                     </div>

                     <div className="flex items-center gap-3 pt-2">
                        <div
                           onClick={() => setIsNonMonthly(!isNonMonthly)}
                           className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${isNonMonthly ? 'bg-[#7B61FF]' : 'bg-gray-200'}`}
                        >
                           <div className={`w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${isNonMonthly ? 'translate-x-5' : 'translate-x-0'}`}></div>
                        </div>
                        <span className="text-sm font-bold text-gray-700">Não Mensal</span>
                     </div>
                  </div>

                  <div className="p-6 border-t border-gray-100 bg-gray-50/50 flex gap-3 justify-end">
                     <button
                        onClick={() => setView('details')}
                        className="px-4 py-2.5 border border-gray-200 text-gray-600 font-bold rounded-xl hover:bg-white transition-colors"
                     >
                        Voltar
                     </button>
                     <button
                        onClick={handleReschedule}
                        disabled={saving}
                        className="px-6 py-2.5 bg-[#10B981] hover:bg-[#059669] text-white font-bold rounded-xl shadow-md transition-colors disabled:opacity-50 flex items-center gap-2"
                     >
                        {saving ? 'Salvando...' : 'Salvar alterações'}
                     </button>
                  </div>
               </>
            )}

            {view === 'delete' && (
               <div className="p-8 flex flex-col items-center text-center animate-fadeIn">
                  <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mb-6">
                     <Trash2 size={36} className="text-red-500" />
                  </div>

                  <h3 className="text-xl font-bold text-gray-800 mb-2">Excluir agendamento</h3>
                  <p className="text-gray-500 mb-8 max-w-[300px] leading-relaxed">
                     Tem certeza que deseja excluir esse agendamento de, <span className="font-bold text-gray-800">{event.patientName}</span>?
                  </p>

                  <div className="flex gap-4 w-full">
                     <button
                        onClick={() => setView('details')}
                        className="flex-1 py-3.5 border border-gray-300 text-gray-500 font-bold rounded-xl hover:bg-gray-50 transition-colors uppercase text-sm tracking-wide"
                     >
                        Cancelar
                     </button>
                     <button
                        onClick={handleDelete}
                        disabled={saving}
                        className="flex-1 py-3.5 bg-[#EF4444] text-white font-bold rounded-xl hover:bg-[#DC2626] transition-colors shadow-lg shadow-red-200 uppercase text-sm tracking-wide flex items-center justify-center gap-2 disabled:opacity-70"
                     >
                        {saving ? (
                           'Excluindo...'
                        ) : (
                           <>
                              <Trash2 size={18} />
                              Excluir
                           </>
                        )}
                     </button>
                  </div>
               </div>
            )}
         </div>
      </div>
   );
};