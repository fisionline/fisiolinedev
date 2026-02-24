import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';
import { DollarSign, Search, Calendar, CheckCircle2, Clock, Check, Send, X, XCircle, Loader2, Trash2, Plus, ChevronDown, Pencil } from 'lucide-react';

interface PatientFinancialProps {
    patientId: string;
    patientName: string;
    patientPhone?: string;
    color?: string;
}

interface FinancialRecord {
    id: any;
    data: string;
    procedimento: string;
    valor: number;
    status: 'pago' | 'pendente' | 'atrasado';
    atendimentoStatus: 'realizado' | 'pendente' | 'cancelado';
    agendamentoId: string;
    tipoAtendimento: 'individual' | 'mensal' | 'pacote';
}

interface MensalidadeRecord {
    id: string;
    data: string;
    procedimento: string;
    valor: number;
    status: 'pago' | 'pendente';
    profissionalNome: string;
    grupoId: string;
}

export const PatientFinancial: React.FC<PatientFinancialProps> = ({ patientId, patientName, patientPhone, color = '#7B61FF' }) => {
    const [activeTab, setActiveTab] = useState<'atendimentos' | 'mensalidades'>('atendimentos');
    const [records, setRecords] = useState<FinancialRecord[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [typeFilter, setTypeFilter] = useState<'individual' | 'mensal' | 'pacote'>('individual');

    // Mensalidades State
    const [mensalidades, setMensalidades] = useState<MensalidadeRecord[]>([]);
    const [mensalidadesLoading, setMensalidadesLoading] = useState(false);
    const [mensStartDate, setMensStartDate] = useState('');
    const [mensEndDate, setMensEndDate] = useState('');
    const [showMensalidadeModal, setShowMensalidadeModal] = useState(false);
    const [professionals, setProfessionals] = useState<{ id: string, nome: string }[]>([]);
    const [mensalProcedures, setMensalProcedures] = useState<{ id: string, nome: string, preco: number }[]>([]);
    const [mensalidadeForm, setMensalidadeForm] = useState({
        profissionalId: '',
        profissionalNome: '',
        procedimento: '',
        valor: '',
        dataInicial: new Date().toISOString().split('T')[0],
        quantidade: 1
    });
    const [savingMensalidade, setSavingMensalidade] = useState(false);
    const [showEditMensalidadeModal, setShowEditMensalidadeModal] = useState(false);
    const [editMensalidadeForm, setEditMensalidadeForm] = useState({
        id: '',
        valor: '',
        data: ''
    });
    const [updatingMensalidade, setUpdatingMensalidade] = useState(false);

    // Charge Modal State
    const [showChargeModal, setShowChargeModal] = useState(false);
    const [chargeData, setChargeData] = useState({
        sendDate: new Date().toISOString().split('T')[0],
        sendTime: '09:00',
        dueDate: new Date().toISOString().split('T')[0],
        phone: patientPhone || ''
    });
    const [sendingCharge, setSendingCharge] = useState(false);
    const [templates, setTemplates] = useState<any[]>([]);

    // --- Actions State ---
    const [actionMenuOpen, setActionMenuOpen] = useState<number | null>(null);
    const [menuPosition, setMenuPosition] = useState<{ top: number, left: number } | null>(null);
    const [confirmRealizado, setConfirmRealizado] = useState<{ id: any, currentStatus: boolean } | null>(null);
    const [confirmPago, setConfirmPago] = useState<{ id: any, currentStatus: boolean } | null>(null);
    const [absenceModal, setAbsenceModal] = useState<{ isOpen: boolean, id: any, motivo: string, descricao: string } | null>(null);
    const [processingAction, setProcessingAction] = useState(false);

    useEffect(() => {
        if (patientPhone) {
            setChargeData(prev => ({ ...prev, phone: patientPhone }));
        }
    }, [patientPhone]);

    useEffect(() => {
        fetchTemplates();
        fetchProfessionals();
        fetchMensalProcedures();
        if (patientId) {
            fetchFinancials();
        }
    }, [patientId, startDate, endDate]);

    useEffect(() => {
        if (patientId && activeTab === 'mensalidades') {
            fetchMensalidades();
        }
    }, [patientId, activeTab, mensStartDate, mensEndDate]);

    const fetchFinancials = async () => {
        setLoading(true);
        try {
            // Fetch Appointments (Agendamentos) only
            let query = supabase
                .from('AGENDAMENTOS')
                .select('*')
                .eq('IdPaciente', patientId)
                .order('horaDataInicio', { ascending: false });

            if (startDate) query = query.gte('horaDataInicio', `${startDate}T00:00:00`);
            if (endDate) query = query.lte('horaDataInicio', `${endDate}T23:59:59`);

            const { data: agendamentos, error: agendError } = await query;
            if (agendError) throw agendError;

            const formatted: FinancialRecord[] = (agendamentos || []).map(appt => ({
                id: String(appt.Id),
                agendamentoId: appt.Id,
                data: appt.horaDataInicio,
                procedimento: appt.ProcedimentoNome || appt.ProcemimentoNome || 'Procedimento',
                valor: appt.ValorAtendimento || 0,
                status: appt.AtendimentoPago === 'true' ? 'pago' : 'pendente',
                atendimentoStatus: appt.AtendimentoRealizado === 'true' ? 'realizado' : 'pendente',
                tipoAtendimento: (appt.tipoAtendimento?.toLowerCase() || 'individual') as 'individual' | 'mensal' | 'pacote'
            }));

            setRecords(formatted);

        } catch (error) {
            console.error('Error fetching appointments:', error);
            // toast.error('Erro ao carregar atendimentos');
        } finally {
            setLoading(false);
        }
    };

    const fetchTemplates = async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
            const res = await fetch(`${API_URL}/api/whatsapp/templates`, {
                headers: {
                    'Authorization': `Bearer ${session.access_token}`
                }
            });
            const data = await res.json();
            if (Array.isArray(data)) {
                setTemplates(data);
            }
        } catch (error) {
            console.error('Error fetching templates:', error);
        }
    };

    const fetchMensalidades = async () => {
        setMensalidadesLoading(true);
        try {
            let query = supabase
                .from('MENSALIDADES')
                .select('*')
                .eq('idPaciente', patientId)
                .order('DiadeVencimento', { ascending: false });

            if (mensStartDate) query = query.gte('DiadeVencimento', `${mensStartDate}T00:00:00`);
            if (mensEndDate) query = query.lte('DiadeVencimento', `${mensEndDate}T23:59:59`);

            const { data, error } = await query;
            if (error) throw error;

            const formatted: MensalidadeRecord[] = (data || []).map(m => ({
                id: String(m.id || m.Id),
                data: m.DiadeVencimento || m.dataVencimento || m.DataVencimento,
                procedimento: m.ProcedNome || m.procedimentoNome || m.ProcedimentoNome,
                valor: parseFloat(m.ValorInteiro) || m.valor || m.Valor || 0,
                status: (m.Pago === 'true') ? 'pago' : 'pendente',
                profissionalNome: m.Profissional || m.nomeProfissional || m.NomeProfissional || '',
                grupoId: m.FluxodeCaixa || m.grupoId || ''
            }));

            setMensalidades(formatted);
        } catch (error) {
            console.error('Error fetching mensalidades:', error);
        } finally {
            setMensalidadesLoading(false);
        }
    };

    const fetchProfessionals = async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const { data: userData } = await supabase.from('users').select('owner_id').eq('id', session.user.id).single();
            const targetUserId = userData?.owner_id || session.user.id;

            // Fetch everyone in the ONG: the owner (id = targetUserId) and employees (owner_id = targetUserId)
            const { data, error } = await supabase
                .from('users')
                .select('id, nome')
                .or(`id.eq.${targetUserId},owner_id.eq.${targetUserId}`)
                .eq('is_active', true);

            if (error) throw error;
            setProfessionals(data || []);
        } catch (error) {
            console.error('Error fetching professionals:', error);
        }
    };

    const fetchMensalProcedures = async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const { data: userData } = await supabase.from('users').select('owner_id').eq('id', session.user.id).single();
            const targetUserId = userData?.owner_id || session.user.id;

            console.log('Fetching mensal procedures for targetUserId:', targetUserId);

            // Busca todos os procedimentos para verificar o tipo manualmente (mais robusto)
            const { data, error } = await supabase
                .from('Procedimentos')
                .select('*')
                .eq('user_id', targetUserId);

            if (error) throw error;

            console.log('All procedures fetched:', data);

            const filtered = (data || []).filter(p => (p.tipo || p.Tipo || '').toLowerCase() === 'mensal');

            console.log('Procedures filtered by type mensal:', filtered);

            setMensalProcedures(filtered.map(p => ({
                id: p.id || p.Id,
                nome: p.nome || p.Nome,
                preco: p.preco || p.Preco || 0
            })));
        } catch (error) {
            console.error('Error fetching procedures:', error);
        }
    };

    const handleCreateMensalidades = async () => {
        if (!mensalidadeForm.profissionalId || !mensalidadeForm.procedimento || !mensalidadeForm.dataInicial || mensalidadeForm.quantidade < 1) {
            alert('Preencha todos os campos obrigatórios.');
            return;
        }
        setSavingMensalidade(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            // Busca o ID numérico da clínica
            const { data: clinicData } = await supabase
                .from('CLINICA')
                .select('id')
                .single();

            const clinicId = clinicData?.id || 1;

            // Busca o maior ID atual de MENSALIDADES para incrementar (já que não é auto-incremento)
            const { data: maxIdData } = await supabase
                .from('MENSALIDADES')
                .select('id')
                .order('id', { ascending: false })
                .limit(1);

            let lastId = maxIdData && maxIdData.length > 0 ? Number(maxIdData[0].id) : 0;
            if (isNaN(lastId)) lastId = Date.now(); // Fallback seguro

            const valorNumerico = parseFloat(mensalidadeForm.valor.replace(/[^\d,.-]/g, '').replace(',', '.')) || 0;
            const registros = [];

            for (let i = 0; i < mensalidadeForm.quantidade; i++) {
                const date = new Date(mensalidadeForm.dataInicial + 'T12:00:00');
                date.setMonth(date.getMonth() + i);

                lastId++;

                registros.push({
                    id: lastId,
                    idPaciente: patientId,
                    IdProfissional: mensalidadeForm.profissionalId,
                    Profissional: mensalidadeForm.profissionalNome,
                    ProcedNome: mensalidadeForm.procedimento,
                    ValorInteiro: valorNumerico.toString(),
                    DiadeVencimento: date.toISOString(),
                    Pago: 'false',
                    IdClinica: clinicId.toString()
                });
            }

            const { error } = await supabase.from('MENSALIDADES').insert(registros);
            if (error) throw error;

            setShowMensalidadeModal(false);
            setMensalidadeForm({ profissionalId: '', profissionalNome: '', procedimento: '', valor: '', dataInicial: new Date().toISOString().split('T')[0], quantidade: 1 });
            fetchMensalidades();
        } catch (error: any) {
            console.error('Error creating mensalidades:', error);
            alert('Erro ao criar mensalidades: ' + (error.message || 'Erro deconhecido'));
        } finally {
            setSavingMensalidade(false);
        }
    };

    const handleToggleMensalidadePago = async (id: string, currentStatus: string) => {
        try {
            const newValue = currentStatus === 'pago' ? 'false' : 'true';
            const { error } = await supabase
                .from('MENSALIDADES')
                .update({ Pago: newValue })
                .eq('id', id);

            if (error) throw error;
            setMensalidades(prev => prev.map(m => m.id === id ? { ...m, status: newValue === 'true' ? 'pago' : 'pendente' } : m));
            setActionMenuOpen(null);
        } catch (error) {
            console.error('Error updating mensalidade:', error);
        }
    };

    const handleDeleteMensalidade = async (id: string) => {
        if (!confirm('Tem certeza que deseja excluir esta mensalidade?')) return;
        try {
            const { error } = await supabase.from('MENSALIDADES').delete().eq('id', id);
            if (error) throw error;
            setMensalidades(prev => prev.filter(m => m.id !== id));
            setActionMenuOpen(null);
        } catch (error) {
            console.error('Error deleting mensalidade:', error);
            alert('Erro ao excluir mensalidade.');
        }
    };

    const handleEditMensalidade = (mens: MensalidadeRecord) => {
        setEditMensalidadeForm({
            id: mens.id,
            valor: `R$ ${mens.valor.toFixed(2).replace('.', ',')}`,
            data: mens.data.split('T')[0]
        });
        setShowEditMensalidadeModal(true);
        setActionMenuOpen(null);
    };

    const handleUpdateMensalidade = async () => {
        setUpdatingMensalidade(true);
        try {
            const valorNumerico = parseFloat(editMensalidadeForm.valor.replace(/[^\d,.-]/g, '').replace(',', '.')) || 0;
            const { error } = await supabase
                .from('MENSALIDADES')
                .update({
                    ValorInteiro: valorNumerico.toString(),
                    DiadeVencimento: new Date(editMensalidadeForm.data + 'T12:00:00').toISOString()
                })
                .eq('id', editMensalidadeForm.id);

            if (error) throw error;

            setMensalidades(prev => prev.map(m =>
                m.id === editMensalidadeForm.id
                    ? { ...m, valor: valorNumerico, data: new Date(editMensalidadeForm.data + 'T12:00:00').toISOString() }
                    : m
            ));
            setShowEditMensalidadeModal(false);
        } catch (error) {
            console.error('Error updating mensalidade:', error);
            alert('Erro ao atualizar mensalidade.');
        } finally {
            setUpdatingMensalidade(false);
        }
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(records.map(r => String(r.id)));
        } else {
            setSelectedIds([]);
        }
    };

    const handleSelectOne = (id: string) => {
        if (selectedIds.includes(id)) {
            setSelectedIds(selectedIds.filter(i => i !== id));
        } else {
            setSelectedIds([...selectedIds, id]);
        }
    };

    const handleGenerateCharge = () => {
        if (selectedIds.length === 0) return;
        setShowChargeModal(true);
    };

    const handleConfirmCharge = async () => {
        setSendingCharge(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            // Validate phone
            if (!chargeData.phone) {
                alert('Por favor, informe o telefone do paciente.');
                setSendingCharge(false);
                return;
            }

            // Get selected records from the appropriate source
            let selectedItems: { procedimento: string, data: string, valor: number }[] = [];

            if (activeTab === 'mensalidades') {
                selectedItems = mensalidades
                    .filter(m => selectedIds.includes(String(m.id)))
                    .map(m => ({ procedimento: m.procedimento, data: m.data, valor: m.valor }));
            } else {
                selectedItems = records
                    .filter(r => selectedIds.includes(String(r.id)))
                    .map(r => ({ procedimento: r.procedimento, data: r.data, valor: r.valor }));
            }

            if (selectedItems.length === 0) {
                alert('Nenhum item selecionado para cobrança.');
                setSendingCharge(false);
                return;
            }

            // Calculate total
            const totalValue = selectedItems.reduce((acc, curr) => acc + (Number(curr.valor) || 0), 0);
            const formattedTotal = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalValue);

            // Format Items List
            const itemsList = selectedItems.map(item =>
                `- ${item.procedimento} (${new Date(item.data).toLocaleDateString('pt-BR')}) - ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.valor)}`
            ).join('\n');

            // Find Template (Prioritizing "Lembrete de Pagamento")
            const template = templates.find(t => t.name === 'Lembrete de Pagamento' || t.type === 'payment_reminder') || {
                content: 'Olá [Paciente], segue lembrete de pagamento referente ao(s) serviço(s):\n\n[Lista]\n\nTotal: [Total]\nVencimento: [Vencimento]\n\nQualquer dúvida, estamos à disposição!'
            };

            // Replace Variables
            const message = template.content
                .replace(/\[Paciente\]/gi, patientName)
                .replace(/\[Lista\]/gi, itemsList)
                .replace(/\[Total\]/gi, formattedTotal)
                .replace(/\[Vencimento\]/gi, new Date(chargeData.dueDate).toLocaleDateString('pt-BR'))
                .replace(/\\n/g, '\n');

            // Calculate Schedule Time
            const scheduleDateTime = new Date(`${chargeData.sendDate}T${chargeData.sendTime}:00`);

            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

            // Send Request
            await fetch(`${API_URL}/api/whatsapp/schedule`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify({
                    patientName,
                    phone: chargeData.phone,
                    message: message,
                    scheduledAt: scheduleDateTime.toISOString(),
                    type: 'payment_reminder'
                })
            });

            // toast.success('Cobrança agendada com sucesso!');
            setShowChargeModal(false);
            setSelectedIds([]);
            alert('Cobrança agendada com sucesso!');

        } catch (error) {
            console.error('Error scheduling charge:', error);
            alert('Erro ao agendar cobrança');
        } finally {
            setSendingCharge(false);
        }
    };

    // Date Format Helper
    const formatDate = (dateString: string) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString('pt-BR');
    };

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
    };

    const hexToRgba = (hex: string, alpha: number) => {
        if (!hex) return 'rgba(0,0,0,0)';
        let r = 0, g = 0, b = 0;
        if (hex.length === 4) {
            r = parseInt(hex[1] + hex[1], 16);
            g = parseInt(hex[2] + hex[2], 16);
            b = parseInt(hex[3] + hex[3], 16);
        } else if (hex.length === 7) {
            r = parseInt(hex.substring(1, 3), 16);
            g = parseInt(hex.substring(3, 5), 16);
            b = parseInt(hex.substring(5, 7), 16);
        }
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    };

    const handleMarkRealizado = async () => {
        if (!confirmRealizado) return;
        setProcessingAction(true);
        try {
            const newStatus = confirmRealizado.currentStatus ? 'pendente' : 'true';
            const { error } = await supabase
                .from('AGENDAMENTOS')
                .update({ AtendimentoRealizado: newStatus })
                .eq('Id', confirmRealizado.id);

            if (error) throw error;
            fetchFinancials();
            setConfirmRealizado(null);
            setActionMenuOpen(null);
        } catch (err: any) {
            console.error('Error updating realizado:', err);
            alert('Erro ao atualizar status: ' + err.message);
        } finally {
            setProcessingAction(false);
        }
    };

    const handleMarkPago = async () => {
        if (!confirmPago) return;
        setProcessingAction(true);
        try {
            const newStatus = confirmPago.currentStatus ? 'false' : 'true';
            const { error } = await supabase
                .from('AGENDAMENTOS')
                .update({ AtendimentoPago: newStatus })
                .eq('Id', confirmPago.id);

            if (error) throw error;
            fetchFinancials();
            setConfirmPago(null);
            setActionMenuOpen(null);
        } catch (err: any) {
            console.error('Error updating pago:', err);
            alert('Erro ao atualizar pagamento: ' + err.message);
        } finally {
            setProcessingAction(false);
        }
    };

    const handleSaveAbsence = async () => {
        if (!absenceModal) return;
        setProcessingAction(true);
        try {
            const { error } = await supabase
                .from('AGENDAMENTOS')
                .update({
                    falta: 'true',
                    motivoFalta: absenceModal.motivo,
                    descricaoFalta: absenceModal.descricao
                })
                .eq('Id', absenceModal.id);

            if (error) throw error;
            fetchFinancials();
            setAbsenceModal(null);
            setActionMenuOpen(null);
        } catch (err: any) {
            console.error('Error recording absence:', err);
            alert('Erro ao justificar ausência: ' + err.message);
        } finally {
            setProcessingAction(false);
        }
    };

    return (
        <div className="space-y-6 animate-fadeIn font-sans relative">
            {/* Click overlay to close action menu */}
            {actionMenuOpen !== null && (
                <div className="fixed inset-0 z-40 bg-transparent" onClick={() => setActionMenuOpen(null)} />
            )}

            {/* --- Floating Action Menu (Fixed Position) --- */}
            {actionMenuOpen && menuPosition && (() => {
                const record = records.find(r => r.id === actionMenuOpen);
                if (!record) return null;
                return (
                    <div
                        className="fixed w-56 bg-white rounded-xl shadow-xl border border-gray-100 z-50 overflow-hidden animate-fadeIn"
                        style={{ top: menuPosition.top, left: menuPosition.left }}
                    >
                        <button
                            onClick={() => {
                                setConfirmRealizado({
                                    id: record.id,
                                    currentStatus: record.atendimentoStatus === 'realizado'
                                });
                                setActionMenuOpen(null);
                            }}
                            className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-2 text-sm text-gray-700 border-b border-gray-50"
                        >
                            <CheckCircle2 size={16} className={record.atendimentoStatus === 'realizado' ? "text-green-500" : "text-gray-400"} />
                            {record.atendimentoStatus === 'realizado' ? 'Desmarcar Realizado' : 'Marcar Realizado'}
                        </button>
                        <button
                            onClick={() => {
                                setConfirmPago({
                                    id: record.id,
                                    currentStatus: record.status === 'pago'
                                });
                                setActionMenuOpen(null);
                            }}
                            className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-2 text-sm text-gray-700 border-b border-gray-50"
                        >
                            <DollarSign size={16} className={record.status === 'pago' ? "text-blue-500" : "text-gray-400"} />
                            {record.status === 'pago' ? 'Desmarcar Pago' : 'Marcar Pago'}
                        </button>
                        <button
                            onClick={() => {
                                setAbsenceModal({
                                    isOpen: true,
                                    id: record.id,
                                    motivo: 'Paciente não compareceu',
                                    descricao: ''
                                });
                                setActionMenuOpen(null);
                            }}
                            className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-2 text-sm text-gray-700 border-b border-gray-50"
                        >
                            <XCircle size={16} className="text-gray-400" />
                            Justificar Ausência
                        </button>
                    </div>
                );
            })()}

            {/* --- Modals for Actions --- */}
            {/* Mark Realizado Modal */}
            {confirmRealizado && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
                        <div className="p-6 text-center space-y-4">
                            <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center ${confirmRealizado.currentStatus ? 'bg-amber-100 text-amber-500' : 'bg-green-100 text-green-500'}`}>
                                <CheckCircle2 size={32} />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-gray-800">
                                    {confirmRealizado.currentStatus ? 'Desmarcar como Realizado?' : 'Confirmar Realização?'}
                                </h3>
                                <p className="text-sm text-gray-500 mt-2">
                                    {confirmRealizado.currentStatus
                                        ? 'O status do agendamento voltará para pendente.'
                                        : 'O agendamento será marcado como concluído na agenda.'}
                                </p>
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button onClick={() => setConfirmRealizado(null)} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-bold text-sm hover:bg-gray-50 transition-colors">Cancelar</button>
                                <button
                                    onClick={handleMarkRealizado}
                                    disabled={processingAction}
                                    className="flex-1 py-2.5 rounded-xl bg-[#7B61FF] text-white font-bold text-sm hover:bg-[#6A51E6] transition-colors flex justify-center items-center gap-2"
                                >
                                    {processingAction && <Loader2 size={16} className="animate-spin" />}
                                    Confirmar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Mark Pago Modal */}
            {confirmPago && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
                        <div className="p-6 text-center space-y-4">
                            <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center ${confirmPago.currentStatus ? 'bg-amber-100 text-amber-500' : 'bg-blue-100 text-blue-500'}`}>
                                <DollarSign size={32} />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-gray-800">
                                    {confirmPago.currentStatus ? 'Remover Pagamento?' : 'Confirmar Pagamento?'}
                                </h3>
                                <p className="text-sm text-gray-500 mt-2">
                                    {confirmPago.currentStatus
                                        ? 'O status de pagamento será removido.'
                                        : 'O agendamento serÃ¡ marcado como pago.'}
                                </p>
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button onClick={() => setConfirmPago(null)} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-bold text-sm hover:bg-gray-50 transition-colors">Cancelar</button>
                                <button
                                    onClick={handleMarkPago}
                                    disabled={processingAction}
                                    className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 transition-colors flex justify-center items-center gap-2"
                                >
                                    {processingAction && <Loader2 size={16} className="animate-spin" />}
                                    Confirmar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Absence Modal */}
            {absenceModal && absenceModal.isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                            <h3 className="text-lg font-bold text-gray-800">Justificar Ausência</h3>
                            <button onClick={() => setAbsenceModal(null)}><X size={20} className="text-gray-400" /></button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Motivo</label>
                                <select
                                    value={absenceModal.motivo}
                                    onChange={(e) => setAbsenceModal({ ...absenceModal, motivo: e.target.value })}
                                    className="w-full p-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#7B61FF]"
                                >
                                    <option>Paciente não compareceu</option>
                                    <option>Paciente desmarcou em cima da hora</option>
                                    <option>Paciente esqueceu</option>
                                    <option>Outro</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Descrição (Opcional)</label>
                                <textarea
                                    value={absenceModal.descricao}
                                    onChange={(e) => setAbsenceModal({ ...absenceModal, descricao: e.target.value })}
                                    className="w-full p-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#7B61FF] h-24 resize-none"
                                    placeholder="Detalhes adicionais..."
                                />
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button onClick={() => setAbsenceModal(null)} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-bold text-sm hover:bg-gray-50 transition-colors">Cancelar</button>
                                <button
                                    onClick={handleSaveAbsence}
                                    disabled={processingAction}
                                    className="flex-1 py-2.5 rounded-xl bg-red-500 text-white font-bold text-sm hover:bg-red-600 transition-colors flex justify-center items-center gap-2"
                                >
                                    {processingAction && <Loader2 size={16} className="animate-spin" />}
                                    Registrar Falta
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <h2 className="text-2xl font-bold text-gray-800">Financeiro</h2>

            {/* Header Section */}
            <div className="flex flex-col gap-6">
                <div className="flex justify-between items-end">
                    {/* Tabs */}
                    <div className="flex border-b border-gray-200 w-full max-w-md">
                        <button
                            onClick={() => setActiveTab('atendimentos')}
                            className={`px-6 py-3 border-b-2 font-bold text-sm transition-colors ${activeTab === 'atendimentos' ? '' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
                            style={activeTab === 'atendimentos' ? { color: color, borderColor: color } : undefined}
                        >
                            Atendimentos
                        </button>
                        <button
                            onClick={() => setActiveTab('mensalidades')}
                            className={`px-6 py-3 border-b-2 font-bold text-sm transition-colors ${activeTab === 'mensalidades' ? '' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
                            style={activeTab === 'mensalidades' ? { color: color, borderColor: color } : undefined}
                        >
                            Mensalidades
                        </button>
                    </div>

                    {/* Action Button */}
                    {activeTab === 'mensalidades' ? (
                        <button
                            onClick={() => setShowMensalidadeModal(true)}
                            className="px-5 py-2.5 text-white rounded-xl font-bold text-sm shadow-lg transition-all flex items-center gap-2 hover:opacity-90"
                            style={{ backgroundColor: color }}
                        >
                            <Calendar size={16} />
                            Gerar mensalidade
                        </button>
                    ) : (
                        <button
                            className="p-2 rounded-lg border transition-colors hover:bg-gray-50"
                            style={{ color: color, borderColor: hexToRgba(color, 0.2) }}
                            title="Exportar PDF"
                        >
                            <DollarSign size={20} />
                        </button>
                    )}
                </div>

                {/* Filters Bar - Atendimentos only */}
                {activeTab === 'atendimentos' && (
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        {/* Left: Title */}
                        <h3 className="text-gray-800 font-bold text-lg">Atendimentos</h3>

                        {/* Right: Filters */}
                        <div className="flex items-end gap-3">
                            {/* Date Range Inputs */}
                            <div className="flex items-center gap-1 bg-white p-1.5 rounded-xl border border-gray-200 shadow-sm">
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider transition-colors" style={{ color: startDate ? color : undefined }}>DE</span>
                                    </div>
                                    <input
                                        type="date"
                                        className="pl-8 pr-2 py-1.5 bg-gray-50/50 hover:bg-gray-100 border border-transparent rounded-lg text-sm text-gray-700 font-semibold focus:outline-none focus:bg-white focus:shadow-sm transition-all w-32 cursor-pointer focus:ring-1"
                                        style={{ '--tw-ring-color': hexToRgba(color, 0.5) } as React.CSSProperties}
                                        value={startDate}
                                        onChange={(e) => setStartDate(e.target.value)}
                                    />
                                </div>
                                <div className="w-px h-6 bg-gray-200"></div>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider transition-colors" style={{ color: endDate ? color : undefined }}>ATÉ</span>
                                    </div>
                                    <input
                                        type="date"
                                        className="pl-9 pr-2 py-1.5 bg-gray-50/50 hover:bg-gray-100 border border-transparent rounded-lg text-sm text-gray-700 font-semibold focus:outline-none focus:bg-white focus:shadow-sm transition-all w-32 cursor-pointer focus:ring-1"
                                        style={{ '--tw-ring-color': hexToRgba(color, 0.5) } as React.CSSProperties}
                                        value={endDate}
                                        onChange={(e) => setEndDate(e.target.value)}
                                    />
                                </div>
                            </div>

                            {/* Toggle Type */}
                            <div className="flex bg-gray-100 rounded-xl p-1 h-[42px] items-center">
                                {(['individual', 'mensal', 'pacote'] as const).map((type) => (
                                    <button
                                        key={type}
                                        onClick={() => setTypeFilter(type)}
                                        className={`h-full px-4 rounded-lg text-xs font-bold transition-all ${typeFilter === type
                                            ? 'bg-white shadow-sm border border-gray-100'
                                            : 'text-gray-500 hover:text-gray-700 hover:bg-white/50'}`}
                                        style={typeFilter === type ? { color: color } : undefined}
                                    >
                                        {type === 'individual' ? 'Individual' : type === 'mensal' ? 'Mensal' : 'Pacote'}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'atendimentos' && (
                    <>
                        {/* Selection Notification Bar */}
                        <div className={`transition-all duration-300 overflow-hidden ${selectedIds.length > 0 ? 'h-16 opacity-100' : 'h-0 opacity-0'}`}>
                            <div
                                className="text-white px-6 py-3 rounded-xl flex justify-between items-center shadow-lg mx-1"
                                style={{ backgroundColor: color, boxShadow: `0 10px 15px -3px ${hexToRgba(color, 0.5)}, 0 4px 6px -2px ${hexToRgba(color, 0.05)}` }}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="bg-white/20 p-1.5 rounded-full">
                                        <Check size={16} className="text-white" />
                                    </div>
                                    <span className="font-medium text-sm">
                                        <strong className="text-white text-lg mr-1">{selectedIds.length}</strong>
                                        atendimento(s) selecionado(s)
                                    </span>
                                </div>
                                <button
                                    onClick={handleGenerateCharge}
                                    className="px-5 py-2.5 bg-white rounded-lg font-bold text-sm hover:bg-gray-50 transition-colors flex items-center gap-2 shadow-sm"
                                    style={{ color: color }}
                                >
                                    <DollarSign size={16} />
                                    Gerar Cobrança
                                </button>
                            </div>
                        </div>

                        {/* Main Table */}
                        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
                            <table className="w-full">
                                <thead>
                                    <tr className="bg-gray-50/50 border-b border-gray-100">
                                        <th className="px-6 py-5 text-left w-14">
                                            {/* Custom Checkbox Header */}
                                            <label className="relative flex items-center justify-center cursor-pointer group">
                                                <input
                                                    type="checkbox"
                                                    className="peer sr-only"
                                                    onChange={handleSelectAll}
                                                    checked={selectedIds.length === records.length && records.length > 0}
                                                />
                                                <div
                                                    className="w-5 h-5 border-2 border-gray-300 rounded-full transition-all peer-checked:border-transparent"
                                                    style={{ backgroundColor: selectedIds.length === records.length && records.length > 0 ? color : 'transparent', borderColor: selectedIds.length === records.length && records.length > 0 ? color : '#D1D5DB' }}
                                                ></div>
                                                <Check size={12} className="absolute text-white opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none" />
                                            </label>
                                        </th>
                                        <th className="px-6 py-5 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Data</th>
                                        <th className="px-6 py-5 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Procedimento</th>
                                        <th className="px-6 py-5 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Valor</th>
                                        <th className="px-6 py-5 text-center text-xs font-bold text-gray-400 uppercase tracking-wider">Status</th>
                                        <th className="px-6 py-5 text-right text-xs font-bold text-gray-400 uppercase tracking-wider">Ação</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {loading ? (
                                        <tr>
                                            <td colSpan={6} className="px-6 py-20 text-center">
                                                <div className="flex flex-col items-center gap-3">
                                                    <div
                                                        className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin"
                                                        style={{ borderColor: hexToRgba(color, 0.2), borderTopColor: color }}
                                                    ></div>
                                                    <span className="text-gray-400 text-sm">Carregando agendamentos...</span>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (() => {
                                        const filteredRecords = records.filter(r => r.tipoAtendimento === typeFilter);
                                        return filteredRecords.length === 0 ? (
                                            <tr>
                                                <td colSpan={6} className="px-6 py-20 text-center">
                                                    <div className="flex flex-col items-center gap-3">
                                                        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center text-gray-300">
                                                            <Calendar size={32} />
                                                        </div>
                                                        <span className="text-gray-500 font-medium">Nenhum atendimento encontrado neste período.</span>
                                                    </div>
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredRecords.map((record) => {
                                                const isSelected = selectedIds.includes(record.id);
                                                return (
                                                    <tr
                                                        key={record.id}
                                                        className="group transition-all duration-200 hover:bg-gray-50/50"
                                                        style={{ backgroundColor: isSelected ? hexToRgba(color, 0.05) : undefined }}
                                                        onClick={() => handleSelectOne(record.id)}
                                                    >
                                                        <td className="px-6 py-5">
                                                            {/* Custom Row Checkbox */}
                                                            <label className="relative flex items-center justify-center cursor-pointer" onClick={(e) => e.stopPropagation()}>
                                                                <input
                                                                    type="checkbox"
                                                                    className="peer sr-only"
                                                                    checked={isSelected}
                                                                    onChange={() => handleSelectOne(record.id)}
                                                                />
                                                                <div
                                                                    className={`w-5 h-5 border-2 rounded-full transition-all ${!isSelected ? 'bg-white border-gray-200 group-hover:border-gray-300' : ''}`}
                                                                    style={{
                                                                        backgroundColor: isSelected ? color : undefined,
                                                                        borderColor: isSelected ? color : undefined
                                                                    }}
                                                                ></div>
                                                                <Check size={12} className={`absolute text-white transition-opacity pointer-events-none ${isSelected ? 'opacity-100' : 'opacity-0'}`} />
                                                            </label>
                                                        </td>
                                                        <td className="px-6 py-5 text-sm text-gray-500 font-medium">
                                                            {formatDate(record.data)}
                                                        </td>
                                                        <td className="px-6 py-5 text-sm text-gray-800 font-bold">
                                                            {record.procedimento}
                                                        </td>
                                                        <td className="px-6 py-5 text-sm text-gray-600 font-medium">
                                                            {formatCurrency(record.valor)}
                                                        </td>
                                                        <td className="px-6 py-5">
                                                            <div className="flex justify-center gap-2">
                                                                <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors
                                                    ${record.status === 'pago'
                                                                        ? 'bg-green-50 text-green-600 border-green-200'
                                                                        : 'bg-gray-50 text-gray-400 border-gray-200'}`}>
                                                                    <DollarSign size={12} />
                                                                    Pago
                                                                </div>
                                                                <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors
                                                    ${record.atendimentoStatus === 'realizado'
                                                                        ? 'bg-green-50 text-green-600 border-green-200'
                                                                        : 'bg-gray-50 text-gray-400 border-gray-200'}`}>
                                                                    <CheckCircle2 size={12} />
                                                                    Realizado
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-5">
                                                            <div className="flex justify-end">
                                                                <button
                                                                    className="text-gray-400 p-2 rounded-lg transition-colors hover:bg-gray-50 flex items-center gap-1"
                                                                    onClick={(e) => {
                                                                        const rect = e.currentTarget.getBoundingClientRect();
                                                                        const menuWidth = 224;
                                                                        setMenuPosition({ top: rect.bottom + 5, left: rect.right - menuWidth });
                                                                        setActionMenuOpen(actionMenuOpen === record.id ? null : record.id);
                                                                        e.stopPropagation();
                                                                    }}
                                                                    style={{ color: 'var(--hover-color)' } as React.CSSProperties}
                                                                    onMouseEnter={(e) => (e.currentTarget.style.setProperty('--hover-color', color))}
                                                                    onMouseLeave={(e) => (e.currentTarget.style.removeProperty('--hover-color'))}
                                                                >
                                                                    <span className="text-xs font-bold flex items-center gap-1 px-2">
                                                                        Ações <span className="text-[10px]">▼</span>
                                                                    </span>
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )
                                            })
                                        )
                                    })()
                                    }
                                </tbody>
                            </table>
                        </div>
                    </>
                )}

                {/* ============ MENSALIDADES TAB ============ */}
                {activeTab === 'mensalidades' && (
                    <>
                        {/* Mensalidades Filters */}
                        <div className="flex justify-between items-end bg-gray-50/70 px-6 py-5 rounded-2xl border border-gray-100">
                            <h3 className="text-gray-800 font-bold text-lg">Mensalidades geradas</h3>
                            <div className="flex items-end gap-3">
                                <div className="flex items-center gap-1 bg-white p-1.5 rounded-xl border border-gray-200 shadow-sm">
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider" style={{ color: mensStartDate ? color : undefined }}>Inicial</span>
                                        </div>
                                        <input
                                            type="date"
                                            className="pl-12 pr-2 py-1.5 bg-gray-50/50 hover:bg-gray-100 border border-transparent rounded-lg text-sm text-gray-700 font-semibold focus:outline-none focus:bg-white focus:shadow-sm transition-all w-36 cursor-pointer focus:ring-1"
                                            style={{ '--tw-ring-color': hexToRgba(color, 0.5) } as React.CSSProperties}
                                            value={mensStartDate}
                                            onChange={(e) => setMensStartDate(e.target.value)}
                                        />
                                    </div>
                                    <div className="w-px h-6 bg-gray-200"></div>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider" style={{ color: mensEndDate ? color : undefined }}>Final</span>
                                        </div>
                                        <input
                                            type="date"
                                            className="pl-11 pr-2 py-1.5 bg-gray-50/50 hover:bg-gray-100 border border-transparent rounded-lg text-sm text-gray-700 font-semibold focus:outline-none focus:bg-white focus:shadow-sm transition-all w-36 cursor-pointer focus:ring-1"
                                            style={{ '--tw-ring-color': hexToRgba(color, 0.5) } as React.CSSProperties}
                                            value={mensEndDate}
                                            onChange={(e) => setMensEndDate(e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Mensalidades Table */}
                        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
                            <table className="w-full">
                                <thead>
                                    <tr className="bg-gray-50/50 border-b border-gray-100">
                                        <th className="px-6 py-5 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Data</th>
                                        <th className="px-6 py-5 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Valor</th>
                                        <th className="px-6 py-5 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Procedimento</th>
                                        <th className="px-6 py-5 text-center text-xs font-bold text-gray-400 uppercase tracking-wider">Status</th>
                                        <th className="px-6 py-5 text-right text-xs font-bold text-gray-400 uppercase tracking-wider">Ação</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {mensalidadesLoading ? (
                                        <tr>
                                            <td colSpan={5} className="px-6 py-20 text-center">
                                                <div className="flex flex-col items-center gap-3">
                                                    <div className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin" style={{ borderColor: hexToRgba(color, 0.2), borderTopColor: color }}></div>
                                                    <span className="text-gray-400 text-sm">Carregando mensalidades...</span>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : mensalidades.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="px-6 py-20 text-center">
                                                <div className="flex flex-col items-center gap-3">
                                                    <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center text-gray-300">
                                                        <Calendar size={32} />
                                                    </div>
                                                    <span className="text-gray-500 font-medium">Nenhuma mensalidade encontrada.</span>
                                                    <button
                                                        onClick={() => setShowMensalidadeModal(true)}
                                                        className="mt-2 px-4 py-2 text-white rounded-lg text-sm font-bold hover:opacity-90 transition-all flex items-center gap-2"
                                                        style={{ backgroundColor: color }}
                                                    >
                                                        <Plus size={14} /> Gerar primeira mensalidade
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        mensalidades.map((mens) => (
                                            <tr key={mens.id} className="group transition-all duration-200 hover:bg-gray-50/50">
                                                <td className="px-6 py-5 text-sm text-gray-500 font-medium">
                                                    {formatDate(mens.data)}
                                                </td>
                                                <td className="px-6 py-5">
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-bold text-gray-800">{formatCurrency(mens.valor)}</span>
                                                        <span className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                                                            <div className="w-4 h-4 rounded-full bg-gray-200 flex items-center justify-center text-[8px] text-gray-500">ðŸ‘¤</div>
                                                            {mens.profissionalNome}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5 text-sm text-gray-600 font-medium">
                                                    {mens.procedimento}
                                                </td>
                                                <td className="px-6 py-5">
                                                    <div className="flex justify-center">
                                                        <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors
                                                    ${mens.status === 'pago'
                                                                ? 'bg-green-50 text-green-600 border-green-200'
                                                                : 'bg-yellow-50 text-yellow-600 border-yellow-200'}`}>
                                                            <div className={`w-1.5 h-1.5 rounded-full ${mens.status === 'pago' ? 'bg-green-500' : 'bg-yellow-500'}`}></div>
                                                            {mens.status === 'pago' ? 'Pago' : 'Não pago'}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5">
                                                    <div className="flex justify-end">
                                                        <button
                                                            className="text-gray-400 p-2 rounded-lg transition-colors hover:bg-gray-50 flex items-center gap-1"
                                                            onClick={(e) => {
                                                                const rect = e.currentTarget.getBoundingClientRect();
                                                                const menuWidth = 180;
                                                                setMenuPosition({ top: rect.bottom + 5, left: rect.right - menuWidth });
                                                                setActionMenuOpen(actionMenuOpen === `mens-${mens.id}` ? null : `mens-${mens.id}`);
                                                                e.stopPropagation();
                                                            }}
                                                            style={{ color: 'var(--hover-color)' } as React.CSSProperties}
                                                            onMouseEnter={(e) => (e.currentTarget.style.setProperty('--hover-color', color))}
                                                            onMouseLeave={(e) => (e.currentTarget.style.removeProperty('--hover-color'))}
                                                        >
                                                            <span className="text-sm font-bold flex items-center gap-1.5 px-2 bg-gray-50 py-1.5 rounded-lg border border-gray-100 text-gray-600">
                                                                Ações <ChevronDown size={14} className={`transition-transform duration-200 ${actionMenuOpen === `mens-${mens.id}` ? 'rotate-180' : ''}`} />
                                                            </span>
                                                        </button>

                                                        {actionMenuOpen === `mens-${mens.id}` && (
                                                            <div
                                                                className="fixed z-[100] bg-white rounded-2xl shadow-2xl border border-gray-100 py-2 w-48 animate-fadeIn animate-slideInDown"
                                                                style={{ top: menuPosition.top, left: menuPosition.left }}
                                                                onClick={(e) => e.stopPropagation()}
                                                            >
                                                                <button
                                                                    onClick={() => handleToggleMensalidadePago(mens.id, mens.status)}
                                                                    className="w-full px-4 py-2.5 text-left text-sm font-bold text-gray-700 hover:bg-gray-50 flex items-center gap-3 transition-colors"
                                                                >
                                                                    <DollarSign size={16} className="text-gray-400" />
                                                                    {mens.status === 'pago' ? 'Marcar Pendente' : 'Pago'}
                                                                </button>
                                                                <button
                                                                    onClick={() => handleEditMensalidade(mens)}
                                                                    className="w-full px-4 py-2.5 text-left text-sm font-bold text-gray-700 hover:bg-gray-50 flex items-center gap-3 transition-colors"
                                                                >
                                                                    <Pencil size={16} className="text-gray-400" />
                                                                    Editar
                                                                </button>
                                                                <button
                                                                    onClick={() => {
                                                                        // Trigger charge modal for this specific mensalidade
                                                                        setSelectedIds([String(mens.id)]);
                                                                        setShowChargeModal(true);
                                                                        setActionMenuOpen(null);
                                                                    }}
                                                                    className="w-full px-4 py-2.5 text-left text-sm font-bold text-gray-700 hover:bg-gray-50 flex items-center gap-3 transition-colors"
                                                                >
                                                                    <DollarSign size={16} className="text-gray-400" />
                                                                    Cobrança
                                                                </button>
                                                                <div className="h-px bg-gray-100 my-1 mx-2"></div>
                                                                <button
                                                                    onClick={() => handleDeleteMensalidade(mens.id)}
                                                                    className="w-full px-4 py-2.5 text-left text-sm font-bold text-red-500 hover:bg-red-50 flex items-center gap-3 transition-colors"
                                                                >
                                                                    <Trash2 size={16} />
                                                                    Excluir
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>

            {/* ============ GERAR MENSALIDADE MODAL ============ */}
            {showMensalidadeModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fadeIn">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-slideUp ring-1 ring-black/5">
                        <div className="px-8 py-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <h3 className="text-lg font-bold text-gray-800">Gerar mensalidade</h3>
                            <button onClick={() => setShowMensalidadeModal(false)}><X size={20} className="text-gray-400 hover:text-gray-600" /></button>
                        </div>
                        <div className="p-6 space-y-5">
                            {/* Profissional */}
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1.5">Profissional</label>
                                <select
                                    value={mensalidadeForm.profissionalId}
                                    onChange={(e) => {
                                        const prof = professionals.find(p => p.id === e.target.value);
                                        setMensalidadeForm(prev => ({ ...prev, profissionalId: e.target.value, profissionalNome: prof?.nome || '' }));
                                    }}
                                    className="w-full p-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 transition-all bg-white"
                                    style={{ '--tw-ring-color': hexToRgba(color, 0.3) } as React.CSSProperties}
                                >
                                    <option value="">Selecione o profissional</option>
                                    {professionals.map(p => (
                                        <option key={p.id} value={p.id}>{p.nome}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Procedimento */}
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1.5">Tipo de procedimento</label>
                                <select
                                    value={mensalidadeForm.procedimento}
                                    onChange={(e) => {
                                        const proc = mensalProcedures.find(p => p.nome === e.target.value);
                                        setMensalidadeForm(prev => ({
                                            ...prev,
                                            procedimento: e.target.value,
                                            valor: proc ? `R$ ${proc.preco.toFixed(2).replace('.', ',')}` : prev.valor
                                        }));
                                    }}
                                    className="w-full p-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 transition-all bg-white"
                                    style={{ '--tw-ring-color': hexToRgba(color, 0.3) } as React.CSSProperties}
                                >
                                    <option value="">Selecione o procedimento</option>
                                    {mensalProcedures.map(p => (
                                        <option key={p.id} value={p.nome}>{p.nome}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Valor */}
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1.5">Valor</label>
                                <input
                                    type="text"
                                    value={mensalidadeForm.valor}
                                    onChange={(e) => setMensalidadeForm(prev => ({ ...prev, valor: e.target.value }))}
                                    placeholder="R$ 0,00"
                                    className="w-full p-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 transition-all"
                                    style={{ '--tw-ring-color': hexToRgba(color, 0.3) } as React.CSSProperties}
                                />
                            </div>

                            {/* Data Inicial */}
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1.5">Data inicial</label>
                                <input
                                    type="date"
                                    value={mensalidadeForm.dataInicial}
                                    onChange={(e) => setMensalidadeForm(prev => ({ ...prev, dataInicial: e.target.value }))}
                                    className="w-full p-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 transition-all"
                                    style={{ '--tw-ring-color': hexToRgba(color, 0.3) } as React.CSSProperties}
                                />
                            </div>

                            {/* Quantidade */}
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1.5">Quant. de Mensalidades</label>
                                <select
                                    value={mensalidadeForm.quantidade}
                                    onChange={(e) => setMensalidadeForm(prev => ({ ...prev, quantidade: Number(e.target.value) }))}
                                    className="w-full p-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 transition-all bg-white"
                                    style={{ '--tw-ring-color': hexToRgba(color, 0.3) } as React.CSSProperties}
                                >
                                    <option value="" disabled>Quantidade</option>
                                    {Array.from({ length: 24 }, (_, i) => i + 1).map(n => (
                                        <option key={n} value={n}>{n} {n === 1 ? 'mês' : 'meses'}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Actions */}
                            <div className="flex gap-3 pt-2">
                                <button
                                    onClick={() => setShowMensalidadeModal(false)}
                                    className="flex-1 py-3 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-xl font-bold text-sm transition-all"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={handleCreateMensalidades}
                                    disabled={savingMensalidade}
                                    className="flex-1 py-3 text-white rounded-xl font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                                    style={{ backgroundColor: color }}
                                >
                                    {savingMensalidade ? (
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        'Salvar'
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )
            }

            {/* Charge Modal */}
            {
                showChargeModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fadeIn">
                        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-slideUp ring-1 ring-black/5">
                            <div className="px-8 py-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                                <div>
                                    <h3 className="text-xl font-bold text-gray-800">Gerar Cobrança</h3>
                                    <p className="text-xs text-gray-500 mt-1">Configurar envio de lembrete</p>
                                </div>
                                <button
                                    onClick={() => setShowChargeModal(false)}
                                    className="w-8 h-8 flex items-center justify-center rounded-full bg-white border border-gray-200 text-gray-400 hover:text-gray-600 hover:border-gray-300 transition-all shadow-sm"
                                >
                                    <Check size={16} className="rotate-45" />
                                </button>
                            </div>
                            <div className="p-8 space-y-6">
                                <div
                                    className="rounded-xl p-4 border"
                                    style={{ backgroundColor: hexToRgba(color, 0.05), borderColor: hexToRgba(color, 0.1) }}
                                >
                                    <p className="text-sm leading-relaxed" style={{ color: color }}>
                                        Será enviada uma mensagem para <strong className="font-bold text-gray-900">{patientName}</strong> listando
                                        <strong className="font-bold text-gray-900"> {selectedIds.length} {activeTab === 'mensalidades' ? 'mensalidade(s)' : 'atendimento(s)'}</strong> pendente(s).
                                    </p>
                                </div>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Data de Envio</label>
                                        <div className="relative group">
                                            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-purple-500 transition-colors" size={18} />
                                            <input
                                                type="date"
                                                value={chargeData.sendDate}
                                                onChange={(e) => setChargeData({ ...chargeData, sendDate: e.target.value })}
                                                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 focus:outline-none focus:bg-white transition-all shadow-sm focus:ring-2 focus:border-transparent"
                                                style={{ '--tw-ring-color': color } as React.CSSProperties}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Horário de Envio</label>
                                        <div className="relative group">
                                            <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-purple-500 transition-colors" size={18} />
                                            <input
                                                type="time"
                                                value={chargeData.sendTime}
                                                onChange={(e) => setChargeData({ ...chargeData, sendTime: e.target.value })}
                                                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 focus:outline-none focus:bg-white transition-all shadow-sm focus:ring-2 focus:border-transparent"
                                                style={{ '--tw-ring-color': color } as React.CSSProperties}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Celular (WhatsApp)</label>
                                        <div className="relative group">
                                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-purple-500 transition-colors">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                                            </div>
                                            <input
                                                type="text"
                                                value={chargeData.phone}
                                                onChange={(e) => setChargeData({ ...chargeData, phone: e.target.value })}
                                                placeholder="55..."
                                                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 focus:outline-none focus:bg-white transition-all shadow-sm focus:ring-2 focus:border-transparent"
                                                style={{ '--tw-ring-color': color } as React.CSSProperties}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Data de Vencimento</label>
                                        <div className="relative group">
                                            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-purple-500 transition-colors" size={18} />
                                            <input
                                                type="date"
                                                value={chargeData.dueDate}
                                                onChange={(e) => setChargeData({ ...chargeData, dueDate: e.target.value })}
                                                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 focus:outline-none focus:bg-white transition-all shadow-sm focus:ring-2 focus:border-transparent"
                                                style={{ '--tw-ring-color': color } as React.CSSProperties}
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div className="pt-4 flex gap-3">
                                    <button
                                        onClick={() => setShowChargeModal(false)}
                                        className="flex-1 py-3.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-xl font-bold text-sm transition-all shadow-sm"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        onClick={handleConfirmCharge}
                                        disabled={sendingCharge}
                                        className="flex-1 py-3.5 text-white rounded-xl font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 transform active:scale-95 disabled:opacity-70 disabled:active:scale-100"
                                        style={{ backgroundColor: color, boxShadow: `0 10px 15px -3px ${hexToRgba(color, 0.3)}, 0 4px 6px -2px ${hexToRgba(color, 0.05)}` }}
                                    >
                                        {sendingCharge ? (
                                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        ) : (
                                            <>
                                                <Send size={18} />
                                                Agendar Envio
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

            {/* Edit Mensalidade Modal */}
            {showEditMensalidadeModal && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fadeIn">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-slideUp ring-1 ring-black/5">
                        <div className="px-8 py-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <h3 className="text-xl font-bold text-gray-800">Editar Mensalidade</h3>
                            <button onClick={() => setShowEditMensalidadeModal(false)}>
                                <X size={24} className="text-gray-400 hover:text-gray-600 transition-colors" />
                            </button>
                        </div>
                        <div className="p-8 space-y-6">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Valor</label>
                                    <input
                                        type="text"
                                        value={editMensalidadeForm.valor}
                                        onChange={(e) => setEditMensalidadeForm(prev => ({ ...prev, valor: e.target.value }))}
                                        className="w-full p-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 transition-all shadow-sm"
                                        style={{ '--tw-ring-color': hexToRgba(color, 0.3) } as React.CSSProperties}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Data inicial</label>
                                    <input
                                        type="date"
                                        value={editMensalidadeForm.data}
                                        onChange={(e) => setEditMensalidadeForm(prev => ({ ...prev, data: e.target.value }))}
                                        className="w-full p-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 transition-all shadow-sm"
                                        style={{ '--tw-ring-color': hexToRgba(color, 0.3) } as React.CSSProperties}
                                    />
                                </div>
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button
                                    onClick={() => setShowEditMensalidadeModal(false)}
                                    className="flex-1 py-3 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-xl font-bold text-sm transition-all shadow-sm"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={handleUpdateMensalidade}
                                    disabled={updatingMensalidade}
                                    className="flex-1 py-3 text-white rounded-xl font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 transform active:scale-95 disabled:opacity-70 disabled:active:scale-100"
                                    style={{ backgroundColor: color, boxShadow: `0 10px 15px -3px ${hexToRgba(color, 0.3)}, 0 4px 6px -2px ${hexToRgba(color, 0.05)}` }}
                                >
                                    {updatingMensalidade ? (
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        'Salvar'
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

