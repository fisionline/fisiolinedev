import React, { useState, useEffect } from 'react';
import {
    Search, Calendar, Filter, ChevronLeft, ChevronRight,
    Eye, Download, RefreshCw, Smartphone, Monitor, Shield,
    User, AlertCircle, CheckCircle, Database, FileText
} from 'lucide-react';
import { supabase } from '../../supabaseClient';

interface Log {
    id: string;
    action: string;
    resource: string;
    details: any;
    ip_address: string;
    created_at: string;
    users?: {
        nome: string;
        email: string;
    };
}

export const SystemLogs: React.FC = () => {
    const [logs, setLogs] = useState<Log[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalLogs, setTotalLogs] = useState(0);

    // Filters
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    // Details Modal
    const [selectedLog, setSelectedLog] = useState<Log | null>(null);

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            const params = new URLSearchParams({
                page: page.toString(),
                limit: '10',
                search: searchTerm,
            });

            if (startDate) params.append('startDate', new Date(startDate).toISOString());
            if (endDate) params.append('endDate', new Date(endDate).toISOString());

            const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/logs?${params.toString()}`, {
                headers: {
                    'Authorization': `Bearer ${session.access_token}`
                }
            });

            const data = await res.json();

            if (data.status === 'success') {
                setLogs(data.data);
                setTotalPages(data.meta.totalPages);
                setTotalLogs(data.meta.total);
            }
        } catch (error) {
            console.error('Error fetching logs:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timeout = setTimeout(() => {
            fetchLogs();
        }, 500); // Debounce search
        return () => clearTimeout(timeout);
    }, [page, searchTerm, startDate, endDate]);

    const getActionColor = (action: string) => {
        switch (action.toUpperCase()) {
            case 'LOGIN': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
            case 'CRIACAO': return 'bg-blue-100 text-blue-700 border-blue-200';
            case 'EDICAO':
            case 'ALTERACAO': return 'bg-amber-100 text-amber-700 border-amber-200';
            case 'EXCLUSAO':
            case 'CANCELAMENTO': return 'bg-red-100 text-red-700 border-red-200';
            default: return 'bg-slate-100 text-slate-700 border-slate-200';
        }
    };

    const formatDetails = (details: any) => {
        if (!details) return 'Nenhum detalhe disponível';
        return JSON.stringify(details, null, 2);
    };

    return (
        <div className="space-y-6 animate-fadeIn">
            {/* Header & Filters */}
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">Logs do Sistema</h2>
                        <p className="text-slate-500 text-sm">Rastreie todas as atividades e alterações realizadas.</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="bg-slate-50 px-3 py-2 rounded-xl flex items-center gap-2 border border-slate-200">
                            <Calendar size={16} className="text-slate-400" />
                            <input
                                type="date"
                                className="bg-transparent text-sm outline-none text-slate-600"
                                value={startDate}
                                onChange={e => setStartDate(e.target.value)}
                            />
                            <span className="text-slate-300">|</span>
                            <input
                                type="date"
                                className="bg-transparent text-sm outline-none text-slate-600"
                                value={endDate}
                                onChange={e => setEndDate(e.target.value)}
                            />
                        </div>
                    </div>
                </div>

                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                    <input
                        type="text"
                        placeholder="Buscar por usuário, ação ou recurso..."
                        className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7B61FF] transition-all"
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-slate-50 border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Ação</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Data / Hora</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Usuário</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Recurso</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">IP</th>
                                <th className="px-6 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">Original</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i} className="animate-pulse">
                                        <td colSpan={6} className="px-6 py-4">
                                            <div className="h-8 bg-slate-100 rounded-lg"></div>
                                        </td>
                                    </tr>
                                ))
                            ) : logs.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                                        <Search size={48} className="mx-auto mb-4 opacity-50" />
                                        <p>Nenhum log encontrado para os filtros selecionados.</p>
                                    </td>
                                </tr>
                            ) : (
                                logs.map((log) => (
                                    <tr key={log.id} className="hover:bg-slate-50 transition-colors group">
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getActionColor(log.action)}`}>
                                                {log.action}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-slate-600">
                                            {new Date(log.created_at).toLocaleString('pt-BR')}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <div className="w-8 h-8 rounded-full bg-[#7B61FF]/10 flex items-center justify-center text-[#7B61FF] font-bold text-xs">
                                                    {log.users?.nome?.charAt(0) || 'U'}
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-sm font-medium text-slate-800">{log.users?.nome || 'Desconhecido'}</span>
                                                    <span className="text-xs text-slate-400">{log.users?.email}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-slate-600 font-medium">
                                            {log.resource}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-slate-500 font-mono">
                                            {log.ip_address}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button
                                                onClick={() => setSelectedLog(log)}
                                                className="text-slate-400 hover:text-[#7B61FF] transition-colors p-2 hover:bg-[#7B61FF]/10 rounded-lg"
                                            >
                                                <Eye size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-between">
                    <span className="text-sm text-slate-500">
                        Mostrando {logs.length} de {totalLogs} registros
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            disabled={page === 1}
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                            className="p-2 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            <ChevronLeft size={18} />
                        </button>
                        <span className="text-sm font-bold text-slate-700 bg-white px-3 py-1 rounded-lg border border-slate-200">
                            {page} / {totalPages || 1}
                        </span>
                        <button
                            disabled={page >= totalPages}
                            onClick={() => setPage(p => p + 1)}
                            className="p-2 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            <ChevronRight size={18} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Details Modal */}
            {selectedLog && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn" onClick={() => setSelectedLog(null)}>
                    <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[85vh] overflow-hidden shadow-2xl animate-scaleIn" onClick={e => e.stopPropagation()}>
                        <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                            <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-xl border ${getActionColor(selectedLog.action)} bg-opacity-20`}>
                                    <FileText size={20} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-slate-800">Detalhes do Log</h3>
                                    <p className="text-xs text-slate-500 font-mono">ID: {selectedLog.id}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setSelectedLog(null)}
                                className="p-2 hover:bg-slate-200 rounded-full transition-colors"
                            >
                                <span className="text-slate-500 font-bold">✕</span>
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto max-h-[60vh] space-y-6">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Usuário</span>
                                    <p className="font-medium text-slate-800">{selectedLog.users?.nome}</p>
                                    <p className="text-xs text-slate-500">{selectedLog.users?.email}</p>
                                </div>
                                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Data</span>
                                    <p className="font-medium text-slate-800">{new Date(selectedLog.created_at).toLocaleString()}</p>
                                </div>
                            </div>

                            <div>
                                <h4 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
                                    <Database size={16} className="text-[#7B61FF]" />
                                    Dados Registrados
                                </h4>
                                <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto border border-slate-800">
                                    <pre className="text-xs font-mono text-emerald-400 leading-relaxed">
                                        {JSON.stringify(selectedLog.details, null, 2)}
                                    </pre>
                                </div>
                            </div>
                        </div>

                        <div className="p-6 border-t border-slate-200 bg-slate-50 flex justify-end">
                            <button
                                onClick={() => setSelectedLog(null)}
                                className="px-6 py-2.5 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-100 transition-colors"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
