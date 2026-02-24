import React, { useMemo } from 'react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    AreaChart,
    Area
} from 'recharts';

interface Transaction {
    id: string;
    tipo: 'receita' | 'despesa';
    valor: number;
    originalDate?: string; // YYYY-MM-DD
    categoria?: string;
    status: 'pago' | 'pendente';
}

interface FinancialChartsProps {
    transactions: Transaction[];
}

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff8042', '#a4de6c', '#d0ed57', '#8dd1e1', '#83a6ed'];

export const FinancialCharts: React.FC<FinancialChartsProps> = ({ transactions }) => {

    // Process data for DAILY evolution chart
    const dailyData = useMemo(() => {
        const grouped: Record<string, { date: string, receita: number, despesa: number }> = {};

        // Sort transactions by date asc
        const sorted = [...transactions].sort((a, b) =>
            (a.originalDate || '').localeCompare(b.originalDate || '')
        );

        sorted.forEach(t => {
            const date = t.originalDate || '';
            if (!date) return;

            if (!grouped[date]) {
                grouped[date] = { date: new Date(date).toLocaleDateString('pt-BR').slice(0, 5), receita: 0, despesa: 0 };
            }

            if (t.tipo === 'receita') {
                grouped[date].receita += t.valor;
            } else {
                grouped[date].despesa += t.valor;
            }
        });

        return Object.values(grouped);
    }, [transactions]);

    // Process data for CATEGORY pie chart (Expenses only)
    const categoryData = useMemo(() => {
        const grouped: Record<string, number> = {};

        transactions
            .filter(t => t.tipo === 'despesa')
            .forEach(t => {
                const cat = t.categoria || 'Outros';
                grouped[cat] = (grouped[cat] || 0) + t.valor;
            });

        return Object.entries(grouped)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value); // Higher expenses first
    }, [transactions]);

    // Process data for Revenue Category pie chart
    const revenueCategoryData = useMemo(() => {
        const grouped: Record<string, number> = {};

        transactions
            .filter(t => t.tipo === 'receita')
            .forEach(t => {
                const cat = t.categoria || 'Outros';
                grouped[cat] = (grouped[cat] || 0) + t.valor;
            });

        return Object.entries(grouped)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value);
    }, [transactions]);


    if (transactions.length === 0) {
        return (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-400 mb-6">
                <p>Adicione transações para ver os gráficos.</p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 animate-fadeIn">

            {/* Gráfico de Evolução Diária */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-96 flex flex-col">
                <h3 className="text-lg font-bold text-slate-800 mb-6">Evolução Diária (Receitas x Despesas)</h3>
                <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={dailyData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                            <XAxis
                                dataKey="date"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#64748B', fontSize: 12 }}
                                dy={10}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#64748B', fontSize: 12 }}
                                tickFormatter={(val) => `R$ ${val}`}
                            />
                            <Tooltip
                                contentStyle={{
                                    borderRadius: '12px',
                                    border: 'none',
                                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                                    padding: '12px'
                                }}
                                formatter={(value: number) => [`R$ ${value.toFixed(2)}`, '']}
                                labelStyle={{ color: '#1E293B', fontWeight: 'bold', marginBottom: '8px' }}
                            />
                            <Legend wrapperStyle={{ paddingTop: '20px' }} />
                            <Bar name="Receita" dataKey="receita" fill="#10B981" radius={[4, 4, 0, 0]} maxBarSize={50} />
                            <Bar name="Despesa" dataKey="despesa" fill="#EF4444" radius={[4, 4, 0, 0]} maxBarSize={50} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Gráfico de Despesas por Categoria */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-96 flex flex-col">
                <h3 className="text-lg font-bold text-slate-800 mb-2">Despesas por Categoria</h3>
                <div className="flex-1 min-h-0">
                    {categoryData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={categoryData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    paddingAngle={2}
                                    dataKey="value"
                                >
                                    {categoryData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="white" strokeWidth={2} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value: number) => `R$ ${value.toFixed(2)}`} />
                                <Legend layout="vertical" align="right" verticalAlign="middle" wrapperStyle={{ fontSize: '12px' }} />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="h-full flex items-center justify-center text-slate-400">
                            Nenhuma despesa registrada.
                        </div>
                    )}
                </div>
            </div>

            {/* Gráfico de Receitas por Categoria (Opcional, se sobrar espaço ou quiser expandir dashboard) */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-96 flex flex-col lg:col-span-2">
                <h3 className="text-lg font-bold text-slate-800 mb-6">Composição de Receitas</h3>
                <div className="flex-1 min-h-0 flex flex-col md:flex-row items-center justify-around">
                    {revenueCategoryData.length > 0 ? (
                        <div className="w-full h-full flex">
                            <div className="w-1/2 h-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={revenueCategoryData}
                                            cx="50%"
                                            cy="50%"
                                            outerRadius={100}
                                            dataKey="value"
                                            label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                                        >
                                            {revenueCategoryData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip formatter={(value: number) => `R$ ${value.toFixed(2)}`} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="w-1/2 h-full flex flex-col justify-center gap-2 pl-8">
                                {revenueCategoryData.map((entry, index) => (
                                    <div key={index} className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                                        <span className="text-sm text-slate-600 font-medium">{entry.name}</span>
                                        <span className="text-sm text-slate-900 font-bold ml-auto">R$ {entry.value.toFixed(2)}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="h-full w-full flex items-center justify-center text-slate-400">
                            Nenhuma receita registrada.
                        </div>
                    )}
                </div>
            </div>

        </div>
    );
};
