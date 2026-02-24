// ZapFisio Component - v2.0
import React, { useState, useEffect } from 'react';
import { CheckCircle2, PlayCircle, Edit2, LogOut, RefreshCw, Calendar, Send, ChevronLeft, ChevronRight, Smartphone, MessageSquare, Clock, Eye, AlertCircle, List, ArrowRight, Activity, Search, Save, Copy, CalendarClock, Plus, Trash2, X, QrCode, Loader2, AlertTriangle, MoreHorizontal, DollarSign, XCircle } from 'lucide-react';
import { supabase } from '../../supabaseClient';

type ZapTab = 'painel' | 'agendadas' | 'enviadas' | 'conexoes' | 'modelos';
type ConnectionStatus = 'disconnected' | 'qr_code' | 'connecting' | 'connected';

interface ScheduledMessage {
    id: number;
    patient: string;
    phone: string;
    date: string;
    message: string;
    status: string;
}

interface SentMessage {
    id: string; // Changed to string UUID
    sent_at: string; // DB returns ISO string
    patient_name: string;
    phone: string;
    status: 'sent' | 'failed' | 'pending' | 'queued';
    created_at: string;
}

// --- Internal Component for Pagination ---
const PaginationFooter = ({ currentPage, totalPages, onPageChange }: { currentPage: number, totalPages: number, onPageChange: (page: number) => void }) => {
    const getPageNumbers = () => {
        const pages = [];
        const maxVisiblePages = 7;

        if (totalPages <= maxVisiblePages) {
            for (let i = 1; i <= totalPages; i++) pages.push(i);
        } else {
            if (currentPage <= 4) {
                for (let i = 1; i <= 5; i++) pages.push(i);
                pages.push('...');
                pages.push(totalPages);
            } else if (currentPage >= totalPages - 3) {
                pages.push(1);
                pages.push('...');
                for (let i = totalPages - 4; i <= totalPages; i++) pages.push(i);
            } else {
                pages.push(1);
                pages.push('...');
                pages.push(currentPage - 1);
                pages.push(currentPage);
                pages.push(currentPage + 1);
                pages.push('...');
                pages.push(totalPages);
            }
        }
        return pages;
    };

    if (totalPages <= 1) return null;

    return (
        <div className="p-6 flex items-center justify-between border-t border-gray-100 bg-gray-50/30">
            <button
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-bold text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
            >
                <ChevronLeft size={16} /> Anterior
            </button>

            <div className="flex items-center gap-2">
                {getPageNumbers().map((page, index) => (
                    <button
                        key={index}
                        onClick={() => typeof page === 'number' && onPageChange(page)}
                        disabled={page === '...'}
                        className={`w-9 h-9 flex items-center justify-center rounded-lg text-sm font-bold transition-all ${page === currentPage
                            ? 'bg-[#7B61FF] text-white shadow-md'
                            : page === '...'
                                ? 'text-gray-400 cursor-default'
                                : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-gray-900 shadow-sm'
                            }`}
                    >
                        {page}
                    </button>
                ))}
            </div>

            <button
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-bold text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
            >
                Próximo <ChevronRight size={16} />
            </button>
        </div>
    );
};

export const ZapFisio: React.FC = () => {
    const [activeTab, setActiveTab] = useState<ZapTab>('painel');
    const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
    const [qrCodeBase64, setQrCodeBase64] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const ITEMS_PER_PAGE = 20;

    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

    // --- API Helpers ---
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

    // --- Real Connection Logic ---
    const checkStatus = async () => {
        try {
            const data = await fetchWithAuth('/status');
            if (data) {
                setConnectionStatus(data.status);
                if (data.qrcode) {
                    setQrCodeBase64(data.qrcode);
                }
                if (data.last_updated) {
                    setLastSync(data.last_updated);
                }
            }
        } catch (e) {
            console.error('Error checking status', e);
        }
    };

    // Poll status every 3s when on conexoes tab
    useEffect(() => {
        if (!loading) {
            checkStatus();
        }

        const interval = setInterval(() => {
            if (activeTab === 'conexoes' && !loading) {
                checkStatus();
            }
        }, 3000);

        return () => clearInterval(interval);
    }, [activeTab, loading]);

    const handleStartConnection = async () => {
        setLoading(true);
        try {
            const data = await fetchWithAuth('/connect', { method: 'POST' });
            if (data) {
                setConnectionStatus(data.status);
                if (data.qrcode) {
                    setQrCodeBase64(data.qrcode);
                }
            }
        } catch (e) {
            console.error('Connection failed', e);
            alert('Falha ao iniciar conexão');
        } finally {
            setLoading(false);
        }
    };

    const handleDisconnect = async () => {
        if (!confirm('Tem certeza que deseja desconectar?')) return;
        setLoading(true);
        try {
            await fetchWithAuth('/disconnect', { method: 'POST' });
            setConnectionStatus('disconnected');
            setQrCodeBase64(null);
        } catch (e) {
            console.error('Disconnect failed', e);
        } finally {
            setLoading(false);
        }
    };

    const handleCancelConnection = () => {
        setConnectionStatus('disconnected');
        setQrCodeBase64(null);
    };

    const [lastSync, setLastSync] = useState<string | null>(null);

    // --- Sent Messages State ---
    const [sentMessages, setSentMessages] = useState<SentMessage[]>([]);
    const [sentPage, setSentPage] = useState(1);
    const [totalSentPages, setTotalSentPages] = useState(1);
    const [totalSentCount, setTotalSentCount] = useState(0);
    const [sentSearchTerm, setSentSearchTerm] = useState('');
    const [loadingSent, setLoadingSent] = useState(false);

    const fetchSentMessages = async (page = 1, search = '') => {
        setLoadingSent(true);
        try {
            const data = await fetchWithAuth(`/messages/history?page=${page}&limit=${ITEMS_PER_PAGE}&search=${search}`);
            if (data && data.data) {
                setSentMessages(data.data);
                setTotalSentPages(data.meta.pages);
                setSentPage(data.meta.page);
                setTotalSentCount(data.meta.total);
            } else {
                setSentMessages([]);
            }
        } catch (error) {
            console.error('Failed to fetch history', error);
        } finally {
            setLoadingSent(false);
        }
    };

    // --- New Message State ---
    const [newMessageNumber, setNewMessageNumber] = useState('');
    const [newMessageText, setNewMessageText] = useState('');
    const [sendingMessage, setSendingMessage] = useState(false);
    const [sendMessageResult, setSendMessageResult] = useState<{ success: boolean; message: string } | null>(null);

    // --- Action Menu States ---
    const [actionMenuOpen, setActionMenuOpen] = useState<number | null>(null);
    const [menuPosition, setMenuPosition] = useState<{ top: number, left: number } | null>(null);
    const [confirmRealizado, setConfirmRealizado] = useState<{ id: number, apptId: number, currentStatus: boolean } | null>(null);
    const [confirmPago, setConfirmPago] = useState<{ id: number, apptId: number, currentStatus: boolean } | null>(null);
    const [absenceModal, setAbsenceModal] = useState<{ isOpen: boolean, id: number, apptId: number, motivo: string, descricao: string } | null>(null);
    const [processingAction, setProcessingAction] = useState(false);

    const handleSendMessage = async () => {
        if (!newMessageNumber.trim() || !newMessageText.trim()) {
            setSendMessageResult({ success: false, message: 'Preencha o número e a mensagem' });
            return;
        }

        // Format number
        let formattedNumber = newMessageNumber.replace(/\D/g, '');
        if (formattedNumber.length === 11 && !formattedNumber.startsWith('55')) {
            formattedNumber = '55' + formattedNumber;
        }
        if (formattedNumber.length === 10 && !formattedNumber.startsWith('55')) {
            formattedNumber = '55' + formattedNumber;
        }

        setSendingMessage(true);
        setSendMessageResult(null);
        try {
            const response = await fetchWithAuth('/message/text', {
                method: 'POST',
                body: JSON.stringify({
                    number: formattedNumber,
                    text: newMessageText
                })
            });

            if (response?.error) {
                setSendMessageResult({ success: false, message: response.error });
            } else {
                setSendMessageResult({ success: true, message: 'Mensagem enviada com sucesso!' });
                setNewMessageNumber('');
                setNewMessageText('');
                // Refresh history
                // Refresh history
                if (activeTab === 'enviadas' || activeTab === 'painel') {
                    fetchSentMessages(1, '');
                }
            }
        } catch (e) {
            console.error('Error sending message:', e);
            setSendMessageResult({ success: false, message: 'Erro ao enviar mensagem' });
        } finally {
            setSendingMessage(false);
        }
    };



    // Load history when tab changes to 'enviadas' or page/search changes
    useEffect(() => {
        if (activeTab === 'enviadas' || activeTab === 'painel') {
            fetchSentMessages(sentPage, sentSearchTerm);
        }
    }, [activeTab, sentPage, sentSearchTerm]);

    // --- Scheduled Messages State (CRUD) ---
    // --- Scheduled Messages State (CRUD) ---
    const [schedulePage, setSchedulePage] = useState(1);
    const [scheduledMessages, setScheduledMessages] = useState<ScheduledMessage[]>([]);
    const [loadingScheduled, setLoadingScheduled] = useState(false);

    const fetchScheduledMessages = async () => {
        setLoadingScheduled(true);
        try {
            // Filter by pending status directly from API
            const data = await fetchWithAuth('/scheduled?status=pending');
            if (data && Array.isArray(data)) {
                // Map backend fields to frontend interface
                const mapped = data.map((msg: any) => ({
                    id: msg.id,
                    patient: msg.patient_name || 'Paciente',
                    phone: msg.patient_phone || '',
                    date: new Date(msg.scheduled_at).toLocaleString('pt-BR'),
                    message: msg.message_body || '',
                    status: msg.status // Keep raw status (pending, sent, etc) for styling
                }));
                setScheduledMessages(mapped);
            }
        } catch (error) {
            console.error('Error fetching scheduled messages:', error);
        } finally {
            setLoadingScheduled(false);
        }
    };

    useEffect(() => {
        if (activeTab === 'agendadas' || activeTab === 'painel') {
            fetchScheduledMessages();
        }
    }, [activeTab]);





    // --- Logic: Scheduled Messages Pagination ---
    const totalSchedulePages = Math.ceil(scheduledMessages.length / ITEMS_PER_PAGE);
    const currentScheduledMessages = scheduledMessages.slice((schedulePage - 1) * ITEMS_PER_PAGE, schedulePage * ITEMS_PER_PAGE);

    const handleSchedulePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= totalSchedulePages) setSchedulePage(newPage);
    };

    // Replaced by real logic above

    // --- Logic: Dashboard Preview ---
    const previewMessages = sentMessages.slice(0, 10);

    const getStatusStyle = (status: string) => {
        switch (status) {
            case 'sent': return 'bg-emerald-100 text-emerald-700';
            case 'failed': return 'bg-red-100 text-red-700';
            case 'pending': return 'bg-amber-100 text-amber-600';
            case 'queued': return 'bg-blue-100 text-blue-700';
            default: return 'bg-gray-100 text-gray-600';
        }
    };



    return (
        <div className="flex flex-col animate-fadeIn pb-10">

            {/* Header Area with Status */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 shrink-0">
                <div>
                    {/* Title is handled by App.tsx */}
                    <p className="text-gray-500">Gerencie a automação de mensagens do WhatsApp</p>
                </div>
                <div className={`flex items-center gap-2 px-4 py-2 bg-white border rounded-xl shadow-sm transition-colors
            ${connectionStatus === 'connected' ? 'border-emerald-100' : connectionStatus === 'disconnected' ? 'border-red-100' : 'border-amber-100'}
        `}>
                    <span className="relative flex h-3 w-3">
                        <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75
                ${connectionStatus === 'connected' ? 'bg-emerald-400' : connectionStatus === 'disconnected' ? 'bg-red-400' : 'bg-amber-400'}
            `}></span>
                        <span className={`relative inline-flex rounded-full h-3 w-3
                ${connectionStatus === 'connected' ? 'bg-emerald-500' : connectionStatus === 'disconnected' ? 'bg-red-500' : 'bg-amber-500'}
            `}></span>
                    </span>
                    <span className={`font-bold text-sm
              ${connectionStatus === 'connected' ? 'text-emerald-700' : connectionStatus === 'disconnected' ? 'text-red-700' : 'text-amber-700'}
          `}>
                        {connectionStatus === 'connected' ? 'Sistema Conectado' :
                            connectionStatus === 'disconnected' ? 'Desconectado' : 'Conectando...'}
                    </span>
                </div>
            </div>

            {/* Tabs Navigation */}
            <div className="flex gap-2 mb-8 border-b border-gray-200 overflow-x-auto shrink-0 pb-1">
                <button
                    onClick={() => setActiveTab('painel')}
                    className={`px-6 py-2.5 rounded-t-lg font-bold text-sm transition-all flex items-center gap-2 whitespace-nowrap border-b-2 ${activeTab === 'painel' ? 'border-[#7B61FF] text-[#7B61FF] bg-indigo-50/50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                >
                    <Activity size={18} /> Painel Geral
                </button>
                <button
                    onClick={() => setActiveTab('agendadas')}
                    className={`px-6 py-2.5 rounded-t-lg font-bold text-sm transition-all flex items-center gap-2 whitespace-nowrap border-b-2 ${activeTab === 'agendadas' ? 'border-[#7B61FF] text-[#7B61FF] bg-indigo-50/50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                >
                    <CalendarClock size={18} /> Agendadas
                </button>
                <button
                    onClick={() => setActiveTab('enviadas')}
                    className={`px-6 py-2.5 rounded-t-lg font-bold text-sm transition-all flex items-center gap-2 whitespace-nowrap border-b-2 ${activeTab === 'enviadas' ? 'border-[#7B61FF] text-[#7B61FF] bg-indigo-50/50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                >
                    <List size={18} /> Enviadas
                </button>
                <button
                    onClick={() => setActiveTab('conexoes')}
                    className={`px-6 py-2.5 rounded-t-lg font-bold text-sm transition-all flex items-center gap-2 whitespace-nowrap border-b-2 ${activeTab === 'conexoes' ? 'border-[#7B61FF] text-[#7B61FF] bg-indigo-50/50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                >
                    <Smartphone size={18} /> Conexões
                </button>
                <button
                    onClick={() => setActiveTab('modelos')}
                    className={`px-6 py-2.5 rounded-t-lg font-bold text-sm transition-all flex items-center gap-2 whitespace-nowrap border-b-2 ${activeTab === 'modelos' ? 'border-[#7B61FF] text-[#7B61FF] bg-indigo-50/50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                >
                    <MessageSquare size={18} /> Modelos
                </button>
            </div>

            {/* Content Area */}
            <div className="flex-1">

                {/* === TAB: PAINEL === */}
                {activeTab === 'painel' && (
                    <div className="space-y-8 animate-fadeIn">
                        {/* Stats Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <StatsCard
                                title="Dispositivos"
                                value={connectionStatus === 'connected' ? "1" : "0"}
                                subValue={connectionStatus === 'connected' ? "Conectado" : "Offline"}
                                icon={<Smartphone size={24} className="text-white" />}
                                color={connectionStatus === 'connected' ? "bg-emerald-500" : "bg-red-400"}
                                actionLabel="Gerenciar"
                                onClick={() => setActiveTab('conexoes')}
                            />
                            <StatsCard
                                title="Mensagens Enviadas"
                                value={totalSentCount.toLocaleString('pt-BR')}
                                subValue="Total histórico"
                                icon={<Send size={24} className="text-white" />}
                                color="bg-[#7B61FF]"
                                actionLabel="Ver histórico completo"
                                onClick={() => setActiveTab('enviadas')}
                            />
                            <StatsCard
                                title="Agendamentos"
                                value={`${scheduledMessages.length}`}
                                subValue="Mensagens futuras"
                                icon={<Calendar size={24} className="text-white" />}
                                color="bg-blue-500"
                                actionLabel="Ver agendadas"
                                onClick={() => setActiveTab('agendadas')}
                            />
                        </div>

                        {/* Quick Message Form */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                                <Send size={20} className="text-[#7B61FF]" />
                                Enviar Mensagem Rápida
                            </h3>
                            <div className="flex flex-col md:flex-row gap-4 items-end">
                                <div className="w-full md:w-1/3">
                                    <label className="block text-sm font-medium text-gray-700 mb-1 ml-1">WhatsApp (DDD + Número)</label>
                                    <input
                                        type="text"
                                        placeholder="(11) 99999-9999"
                                        value={newMessageNumber}
                                        onChange={(e) => setNewMessageNumber(e.target.value)}
                                        className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#7B61FF] focus:border-transparent outline-none transition-all placeholder:text-gray-400 text-gray-700"
                                    />
                                </div>
                                <div className="w-full md:w-2/3">
                                    <label className="block text-sm font-medium text-gray-700 mb-1 ml-1">Mensagem</label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            placeholder="Digite sua mensagem aqui..."
                                            value={newMessageText}
                                            onChange={(e) => setNewMessageText(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                            className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#7B61FF] focus:border-transparent outline-none transition-all placeholder:text-gray-400 text-gray-700"
                                        />
                                        <button
                                            onClick={handleSendMessage}
                                            disabled={sendingMessage || !newMessageNumber || !newMessageText}
                                            className="bg-[#7B61FF] hover:bg-[#6A51E6] text-white p-3 rounded-xl transition-all shadow-md shadow-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-w-[54px]"
                                            title="Enviar mensagem"
                                        >
                                            {sendingMessage ? <Loader2 size={24} className="animate-spin" /> : <Send size={24} />}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Feedback Message */}
                            {sendMessageResult && (
                                <div className={`mt-4 p-3 rounded-xl flex items-center gap-3 animate-fadeIn ${sendMessageResult.success
                                    ? 'bg-green-50 text-green-700 border border-green-100'
                                    : 'bg-red-50 text-red-700 border border-red-100'
                                    }`}>
                                    {sendMessageResult.success ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
                                    <span className="text-sm font-medium">{sendMessageResult.message}</span>

                                    {sendMessageResult.success && (
                                        <button
                                            onClick={() => setSendMessageResult(null)}
                                            className="ml-auto p-1 hover:bg-green-100 rounded-full transition-colors"
                                        >
                                            <X size={14} />
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Recent Activity Preview - Updated to show 10 items */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                            <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                                <div>
                                    <h3 className="text-lg font-bold text-gray-800">Últimas Atividades</h3>
                                    <p className="text-sm text-gray-500">As 10 últimas mensagens enviadas</p>
                                </div>
                                <button
                                    onClick={() => setActiveTab('enviadas')}
                                    className="text-sm font-bold text-[#7B61FF] hover:underline flex items-center gap-1"
                                >
                                    Ver tudo <ArrowRight size={16} />
                                </button>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="border-b border-gray-200">
                                            <th className="px-6 py-5 text-xs font-bold text-gray-500 uppercase tracking-wider">Data/Hora</th>
                                            <th className="px-6 py-5 text-xs font-bold text-gray-500 uppercase tracking-wider">Paciente</th>
                                            <th className="px-6 py-5 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-50">
                                        {previewMessages.map((msg) => (
                                            <tr key={`preview-${msg.id}`} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2 text-sm text-gray-600 font-medium">
                                                        <Clock size={16} className="text-gray-400" />
                                                        {new Date(msg.sent_at).toLocaleString('pt-BR')}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="text-sm font-bold text-gray-800">{msg.patient_name}</span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${getStatusStyle(msg.status)}`}>
                                                        {msg.status === 'sent' ? 'Enviada' :
                                                            msg.status === 'failed' ? 'Falha' :
                                                                msg.status === 'pending' ? 'Pendente' : msg.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* === TAB: AGENDADAS === */}
                {activeTab === 'agendadas' && (
                    <div className="space-y-6 animate-fadeIn">
                        <div className="flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-bold text-gray-800">Mensagens Agendadas</h3>
                                <p className="text-sm text-gray-500">Gerencie os envios futuros</p>
                            </div>

                        </div>

                        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse min-w-[700px]">
                                    <thead>
                                        <tr className="border-b border-gray-200">
                                            <th className="px-6 py-5 text-xs font-bold text-gray-500 uppercase tracking-wider">Data de Envio</th>
                                            <th className="px-6 py-5 text-xs font-bold text-gray-500 uppercase tracking-wider">Paciente</th>
                                            <th className="px-6 py-5 text-xs font-bold text-gray-500 uppercase tracking-wider">Conteúdo</th>
                                            <th className="px-6 py-5 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>

                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {loadingScheduled ? (
                                            <tr>
                                                <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                                                    <div className="flex flex-col items-center justify-center">
                                                        <Loader2 size={32} className="text-[#7B61FF] animate-spin mb-2" />
                                                        <p>Carregando agendamentos...</p>
                                                    </div>
                                                </td>
                                            </tr>
                                        ) : currentScheduledMessages.length > 0 ? (
                                            currentScheduledMessages.map((msg) => (
                                                <tr key={msg.id} className="hover:bg-gray-50 transition-colors group">
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-2 text-sm text-gray-600 font-medium">
                                                            <CalendarClock size={16} className="text-[#7B61FF]" />
                                                            {msg.date}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div>
                                                            <p className="text-sm font-bold text-gray-800">{msg.patient}</p>
                                                            <p className="text-xs text-gray-400">{msg.phone}</p>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <p className="text-sm text-gray-600 truncate max-w-[250px]" title={msg.message}>
                                                            {msg.message}
                                                        </p>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${getStatusStyle(msg.status)}`}>
                                                            <Clock size={12} />
                                                            {msg.status === 'sent' ? 'Enviado' :
                                                                msg.status === 'failed' ? 'Falha' :
                                                                    msg.status === 'pending' ? 'Pendente' : msg.status}
                                                        </span>
                                                    </td>

                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={5} className="px-6 py-16 text-center text-gray-400">
                                                    <div className="flex flex-col items-center justify-center">
                                                        <CalendarClock size={48} className="text-gray-200 mb-4" />
                                                        <h3 className="text-lg font-bold text-gray-600">Nenhum agendamento</h3>
                                                        <p className="text-sm text-gray-400 mb-6">Crie mensagens para serem enviadas automaticamente no futuro.</p>

                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination Footer */}
                            <PaginationFooter
                                currentPage={schedulePage}
                                totalPages={totalSchedulePages}
                                onPageChange={handleSchedulePageChange}
                            />
                        </div>
                    </div>
                )}

                {/* === TAB: MENSAGENS ENVIADAS (Updated Layout & Pagination) === */}
                {activeTab === 'enviadas' && (
                    <div className="space-y-6 animate-fadeIn">
                        {/* Toolbar */}
                        <div className="flex flex-col md:flex-row justify-between items-end gap-4">
                            <div>
                                <h3 className="text-xl font-bold text-gray-800">Histórico de Envios</h3>
                                <p className="text-sm text-gray-500">Acompanhe o status de entrega de todas as mensagens</p>
                            </div>
                            <div className="flex gap-2 w-full md:w-auto">
                                <div className="relative w-full md:w-72">
                                    <input
                                        type="text"
                                        placeholder="Buscar por paciente ou telefone..."
                                        value={sentSearchTerm}
                                        onChange={(e) => { setSentSearchTerm(e.target.value); setSentPage(1); }}
                                        className="w-full pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-[#7B61FF] focus:outline-none shadow-sm"
                                    />
                                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                </div>
                            </div>
                        </div>

                        {/* Table with Clean Design */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse min-w-[700px]">
                                    <thead>
                                        <tr className="border-b border-gray-200">
                                            <th className="px-6 py-5 text-xs font-bold text-gray-500 uppercase tracking-wider">Data/Hora</th>
                                            <th className="px-6 py-5 text-xs font-bold text-gray-500 uppercase tracking-wider">Paciente</th>
                                            <th className="px-6 py-5 text-xs font-bold text-gray-500 uppercase tracking-wider">WhatsApp</th>
                                            <th className="px-6 py-5 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                                            <th className="px-6 py-5 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {loadingSent ? (
                                            <tr>
                                                <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                                                    <div className="flex flex-col items-center justify-center">
                                                        <Loader2 size={32} className="text-[#7B61FF] animate-spin mb-2" />
                                                        <p>Carregando histórico...</p>
                                                    </div>
                                                </td>
                                            </tr>
                                        ) : sentMessages.length > 0 ? (
                                            sentMessages.map((msg) => (
                                                <tr key={msg.id} className="hover:bg-gray-50 transition-colors">
                                                    <td className="px-6 py-4">
                                                        <div className="text-sm text-gray-600 font-medium">
                                                            {new Date(msg.sent_at).toLocaleString('pt-BR')}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className="text-sm font-bold text-gray-800">{msg.patient_name}</span>
                                                    </td>
                                                    <td className="px-6 py-4 text-sm text-gray-500">{msg.phone}</td>
                                                    <td className="px-6 py-4">
                                                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold capitalize 
                                                            ${msg.status === 'sent' ? 'bg-green-100 text-green-700' :
                                                                msg.status === 'failed' ? 'bg-red-100 text-red-700' :
                                                                    'bg-yellow-100 text-yellow-700'}`}>
                                                            {msg.status === 'sent' ? 'Enviada' :
                                                                msg.status === 'failed' ? 'Falha' :
                                                                    msg.status === 'pending' ? 'Pendente' : msg.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-right">
                                                        <div className="flex items-center justify-end gap-2">
                                                            {/* Actions can be implemented later */}
                                                            <button className="text-gray-400 hover:text-red-500 p-1.5 rounded-lg transition-colors border border-transparent hover:border-red-100 hover:bg-red-50">
                                                                <Trash2 size={18} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                                                    <div className="flex flex-col items-center justify-center">
                                                        <Search size={32} className="mb-2 opacity-30" />
                                                        <p>Nenhuma mensagem encontrada.</p>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination Footer */}
                            <PaginationFooter
                                currentPage={sentPage}
                                totalPages={totalSentPages}
                                onPageChange={setSentPage}
                            />
                        </div>
                    </div>
                )}

                {/* === TAB: CONEXÕES (With Flow Logic) === */}
                {activeTab === 'conexoes' && (
                    <div className="flex flex-col items-center justify-center py-16 animate-fadeIn">
                        <div className="bg-white p-8 md:p-12 rounded-3xl shadow-sm border border-gray-200 max-w-2xl w-full text-center relative overflow-hidden">

                            {/* 1. DISCONNECTED STATE */}
                            {connectionStatus === 'disconnected' && (
                                <div className="animate-fadeIn">
                                    <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6 relative">
                                        <Smartphone size={40} className="text-gray-400" />
                                        <div className="absolute top-0 right-0 p-1 bg-white rounded-full">
                                            <AlertTriangle size={20} className="text-red-500 fill-current" />
                                        </div>
                                    </div>

                                    <h3 className="text-2xl font-bold text-gray-800 mb-2">WhatsApp Desconectado</h3>
                                    <p className="text-gray-500 mb-8 max-w-md mx-auto leading-relaxed">
                                        Conecte seu WhatsApp para habilitar o envio automático de lembretes, confirmações e mensagens de aniversário.
                                    </p>

                                    <button
                                        onClick={handleStartConnection}
                                        disabled={loading}
                                        className="bg-[#7B61FF] hover:bg-[#6A51E6] text-white font-bold px-8 py-3.5 rounded-xl shadow-lg shadow-indigo-200 transition-all transform hover:-translate-y-1 disabled:opacity-70 disabled:cursor-wait flex items-center gap-2 mx-auto"
                                    >
                                        {loading ? <Loader2 size={20} className="animate-spin" /> : null}
                                        {loading ? 'Iniciando...' : 'Conectar WhatsApp'}
                                    </button>
                                </div>
                            )}

                            {/* 2. QR CODE STATE */}
                            {connectionStatus === 'qr_code' && (
                                <div className="animate-fadeIn">
                                    <h3 className="text-xl font-bold text-gray-800 mb-4">Escaneie o QR Code</h3>
                                    <p className="text-sm text-gray-500 mb-6">
                                        Abra o WhatsApp no seu celular {'>'} Configurações {'>'} Aparelhos Conectados {'>'} Conectar Aparelho
                                    </p>

                                    {/* QR Code Display */}
                                    <div className="bg-white p-2 border-2 border-dashed border-gray-300 rounded-2xl w-64 h-64 mx-auto mb-6 flex items-center justify-center relative group">
                                        {qrCodeBase64 ? (
                                            <img src={qrCodeBase64} alt="QR Code" className="w-full h-full object-contain" />
                                        ) : (
                                            <div className="flex flex-col items-center">
                                                <Loader2 size={40} className="text-[#7B61FF] animate-spin mb-2" />
                                                <span className="text-xs text-gray-400">Gerando QR Code...</span>
                                            </div>
                                        )}
                                    </div>

                                    <button
                                        onClick={handleCancelConnection}
                                        className="text-gray-400 hover:text-gray-600 font-bold text-sm"
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            )}

                            {/* 3. CONNECTING STATE - Treat as QR Code (keep showing QR until actually connected) */}
                            {connectionStatus === 'connecting' && (
                                <div className="animate-fadeIn">
                                    <h3 className="text-xl font-bold text-gray-800 mb-4">Escaneie o QR Code</h3>
                                    <p className="text-sm text-gray-500 mb-6">
                                        Abra o WhatsApp no seu celular {'>'} Configurações {'>'} Aparelhos Conectados {'>'} Conectar Aparelho
                                    </p>

                                    {/* QR Code Display */}
                                    <div className="bg-white p-2 border-2 border-dashed border-gray-300 rounded-2xl w-64 h-64 mx-auto mb-6 flex items-center justify-center relative group">
                                        {qrCodeBase64 ? (
                                            <img src={qrCodeBase64} alt="QR Code" className="w-full h-full object-contain" />
                                        ) : (
                                            <div className="flex flex-col items-center">
                                                <Loader2 size={40} className="text-[#7B61FF] animate-spin mb-2" />
                                                <span className="text-xs text-gray-400">Conectando...</span>
                                            </div>
                                        )}
                                    </div>

                                    <button
                                        onClick={handleCancelConnection}
                                        className="text-gray-400 hover:text-gray-600 font-bold text-sm"
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            )}

                            {/* 4. CONNECTED STATE */}
                            {connectionStatus === 'connected' && (
                                <div className="animate-fadeIn">
                                    <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-400 to-emerald-600"></div>

                                    <div className="mb-8 relative inline-block">
                                        <div className="w-24 h-24 bg-emerald-50 rounded-full flex items-center justify-center relative z-10">
                                            <Smartphone size={40} className="text-emerald-500" />
                                        </div>
                                        <div className="absolute inset-0 bg-emerald-100 rounded-full animate-ping opacity-50 z-0"></div>
                                    </div>

                                    <h3 className="text-2xl font-bold text-gray-800 mb-2">WhatsApp Conectado</h3>
                                    <p className="text-gray-500 mb-8 max-w-md mx-auto leading-relaxed">
                                        Seu dispositivo está sincronizado e enviando mensagens automaticamente. Para manter a conexão estável, abra o WhatsApp no seu celular ocasionalmente.
                                    </p>

                                    <div className="flex flex-col sm:flex-row justify-center gap-4">
                                        <button
                                            onClick={checkStatus}
                                            className="flex items-center justify-center gap-2 px-6 py-3 bg-white border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
                                        >
                                            <RefreshCw size={18} /> Sincronizar Agora
                                        </button>
                                        <button
                                            onClick={handleDisconnect}
                                            className="flex items-center justify-center gap-2 px-6 py-3 bg-red-50 text-red-600 border border-red-100 font-bold rounded-xl hover:bg-red-100 transition-all"
                                        >
                                            <LogOut size={18} /> Desconectar
                                        </button>
                                    </div>

                                    <div className="mt-8 pt-6 border-t border-gray-100 flex items-center justify-center gap-2 text-xs text-gray-400 font-medium uppercase tracking-wide">
                                        <CheckCircle2 size={14} className="text-emerald-500" />
                                        {lastSync ? `Última sincronização: ${new Date(lastSync).toLocaleString('pt-BR')}` : 'Sincronizado'}
                                    </div>
                                </div>
                            )}

                        </div>
                    </div>
                )}

                {/* === TAB: MODELOS === */}
                {activeTab === 'modelos' && (
                    <div className="animate-fadeIn">
                        <div className="flex justify-between items-end mb-6">
                            <div>
                                <h3 className="text-xl font-bold text-gray-800">Modelos de Mensagem</h3>
                                <p className="text-sm text-gray-500">Personalize os textos enviados automaticamente</p>
                            </div>
                            <button className="text-[#7B61FF] font-bold text-sm hover:underline flex items-center gap-1">
                                <PlayCircle size={16} /> Como configurar
                            </button>
                        </div>

                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                            <MessageTemplate
                                title="Confirmação de Agendamento"
                                defaultContent={`🤩 Olá Sr(a) [Paciente]!!
🚨 Não se esqueça do seu atendimento!
Data: [Data]  Horário: [Horário]
Fisioterapeuta: Dra. [Profissional]
Local:  Cachoeira do Campo Grande 44

➡ Não esqueça de confirmar sua presença!!

Digite: 1-Sim
        2-Não`}
                                variables={['Paciente', 'Profissional', 'Data', 'Horário']}
                                color="border-l-4 border-l-[#7B61FF]"
                            />

                            <MessageTemplate
                                title="Lembrete de Pagamento"
                                defaultContent="Olá [Paciente], identificamos uma pendência no valor de [Valor] referente ao serviço prestado. Por favor, entre em contato para regularização."
                                variables={['Paciente', 'Valor', 'DataVencimento', 'Profissional']}
                                color="border-l-4 border-l-amber-500"
                            />

                            <MessageTemplate
                                title="Feliz Aniversário"
                                defaultContent={`Feliz Aniversário, Sr(a) [Paciente]! 🎈🎂🥳

Desejo a você um aniversário cheio de alegrias e momentos especiais. Conte sempre com a Fisionline!`}
                                variables={['Paciente']}
                                color="border-l-4 border-l-pink-500"
                            />

                            <MessageTemplate
                                title="Pós-Atendimento"
                                defaultContent={`Olá [Paciente], como você está se sentindo após a sessão de hoje?

Qualquer dúvida ou desconforto, estou à disposição!`}
                                variables={['Paciente', 'Profissional']}
                                color="border-l-4 border-l-emerald-500"
                            />
                        </div>
                    </div>
                )}

            </div>




        </div >
    );
};

// --- Sub-components for Cleaner Code ---

const StatsCard = ({ title, value, subValue, icon, color, actionLabel, onClick }: any) => (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col hover:shadow-md transition-shadow">
        <div className="flex justify-between items-start mb-4">
            <div className={`p-3 rounded-2xl shadow-lg shadow-gray-200 ${color}`}>
                {icon}
            </div>
            {actionLabel && (
                <button
                    onClick={onClick}
                    className="text-xs font-bold text-gray-400 hover:text-[#7B61FF] uppercase tracking-wide transition-colors"
                >
                    {actionLabel}
                </button>
            )}
        </div>
        <div>
            <h4 className="text-gray-500 text-sm font-medium">{title}</h4>
            <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-bold text-gray-800">{value}</span>
                <span className="text-xs font-medium text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded">{subValue}</span>
            </div>
        </div>
    </div>
);

const MessageTemplate = ({ title, defaultContent, variables, color }: any) => {
    const [content, setContent] = useState(defaultContent);

    return (
        <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden ${color} flex flex-col`}>
            <div className="p-5 border-b border-gray-50 flex justify-between items-center bg-gray-50/30">
                <h4 className="font-bold text-gray-800 flex items-center gap-2">
                    <MessageSquare size={16} className="text-gray-400" />
                    {title}
                </h4>
                <div className="flex gap-2">
                    <button className="p-1.5 text-gray-400 hover:text-[#7B61FF] rounded hover:bg-gray-100" title="Copiar">
                        <Copy size={16} />
                    </button>
                    <button className="p-1.5 text-gray-400 hover:text-emerald-500 rounded hover:bg-gray-100" title="Salvar">
                        <Save size={16} />
                    </button>
                </div>
            </div>
            <div className="p-5">
                <textarea
                    className="w-full text-sm text-gray-600 leading-relaxed bg-white border border-gray-200 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[#7B61FF] resize-none min-h-[160px]"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                />
                <div className="mt-4">
                    <p className="text-xs font-bold text-gray-400 uppercase mb-2">Variáveis Disponíveis</p>
                    <div className="flex flex-wrap gap-2">
                        {variables.map((v: string) => (
                            <span key={v} className="text-xs font-bold text-[#7B61FF] bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-md cursor-pointer hover:bg-indigo-100 transition-colors">
                                [{v}]
                            </span>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};