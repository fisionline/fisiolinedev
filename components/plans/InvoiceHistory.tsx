import React from 'react';
import { FileText, ExternalLink, Download, Check, Clock, AlertCircle } from 'lucide-react';

interface Invoice {
    id: string;
    date: string;
    value: number;
    status: string; // 'RECEIVED', 'PENDING', 'OVERDUE'
    pdfUrl?: string; // URL for PDF download
    invoiceUrl?: string; // URL for Payment/Invoice
}

interface InvoiceHistoryProps {
    invoices: Invoice[];
    isLoading: boolean;
}

export const InvoiceHistory: React.FC<InvoiceHistoryProps> = ({ invoices, isLoading }) => {

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'RECEIVED':
            case 'RECEIVED_IN_CASH':
            case 'CONFIRMED':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                        <Check size={12} /> Pago
                    </span>
                );
            case 'PENDING':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
                        <Clock size={12} /> Pendente
                    </span>
                );
            case 'OVERDUE':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-700">
                        <AlertCircle size={12} /> Vencido
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                        {status}
                    </span>
                );
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('pt-BR');
    }

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
    }

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 mt-8 overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-800">Histórico de Faturas</h3>
                <button className="text-sm text-indigo-600 font-semibold hover:text-indigo-700 transition-colors">
                    Ver todas
                </button>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider text-xs">
                        <tr>
                            <th className="px-6 py-4">Data</th>
                            <th className="px-6 py-4">Valor</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4 text-right">Fatura</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {isLoading ? (
                            [1, 2, 3].map((i) => (
                                <tr key={i} className="animate-pulse">
                                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-24"></div></td>
                                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-16"></div></td>
                                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-20"></div></td>
                                    <td className="px-6 py-4 text-right"><div className="h-4 bg-slate-200 rounded w-8 ml-auto"></div></td>
                                </tr>
                            ))
                        ) : invoices.length === 0 ? (
                            <tr>
                                <td colSpan={4} className="px-6 py-8 text-center text-slate-500">
                                    Nenhuma fatura encontrada.
                                </td>
                            </tr>
                        ) : (
                            invoices.map((inv) => (
                                <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4 text-slate-700 font-medium">{formatDate(inv.date)}</td>
                                    <td className="px-6 py-4 text-slate-700">{formatCurrency(inv.value)}</td>
                                    <td className="px-6 py-4">
                                        {getStatusBadge(inv.status)}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        {(inv.status === 'PENDING' || inv.status === 'OVERDUE') ? (
                                            <a
                                                href={inv.invoiceUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1.5 text-indigo-600 font-semibold hover:text-indigo-800 transition-colors"
                                            >
                                                Pagar <ExternalLink size={14} />
                                            </a>
                                        ) : (
                                            <a
                                                href={inv.pdfUrl || inv.invoiceUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1.5 text-slate-500 font-medium hover:text-slate-800 transition-colors"
                                            >
                                                <FileText size={14} /> PDF
                                            </a>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
