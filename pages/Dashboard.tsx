
import React, { useState, useMemo } from 'react';
import { useAppStore } from '../contexts/AppContext';
import { Wallet, AlertTriangle, TrendingUp, DollarSign, ArrowRight, BarChart3, PieChart, Coins, Package, Plus, TrendingDown, Calendar, UserPlus, ShoppingCart, CreditCard, ChevronRight, User, MousePointer2, ClipboardList, Clock, CheckCircle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { CurrencySymbols } from '../types';

interface StatsCardProps {
    title: string;
    value: string;
    icon: React.ElementType;
    trend: string;
    trendPositive?: boolean;
    isAlert?: boolean;
}

const StatsCard: React.FC<StatsCardProps> = ({ title, value, icon: Icon, trend, trendPositive, isAlert }) => (
    <div className={`
        relative overflow-hidden p-6 rounded-3xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-card hover:shadow-card-hover transition-all duration-500 group
        ${isAlert ? 'ring-2 ring-rose-500/20' : ''}
    `}>
        <div className="flex justify-between items-start mb-6">
            <div className={`
                p-4 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 shrink-0
                ${isAlert
                    ? 'bg-rose-50 text-rose-600 dark:bg-rose-900/40'
                    : 'bg-gray-50 text-gray-600 dark:bg-gray-800 dark:text-gray-300 group-hover:bg-indigo-600 group-hover:text-white group-hover:shadow-lg group-hover:shadow-indigo-500/30'}
            `}>
                <Icon size={24} strokeWidth={2.5} />
            </div>
        </div>

        <div className="space-y-1.5 overflow-hidden">
            <h3 className="text-xl md:text-2xl font-black text-gray-900 dark:text-white tracking-tight leading-tight font-display break-all min-h-[1.5em] tabular-nums">
                {value}
            </h3>
            <p className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest truncate">
                {title}
            </p>
        </div>

        <div className="mt-4 pt-4 border-t border-gray-50 dark:border-gray-800 flex items-center">
            <span className={`inline-flex items-center text-[9px] xl:text-[10px] font-black px-2 py-1 rounded-full uppercase tracking-tighter ${trendPositive ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20' : isAlert ? 'bg-rose-50 text-rose-600 dark:bg-rose-900/20' : 'text-gray-400'}`}>
                {trendPositive ? <TrendingUp size={12} className="mr-1" /> : isAlert ? <AlertTriangle size={12} className="mr-1" /> : null}
                <span className="truncate">{trend}</span>
            </span>
        </div>
    </div>
);

import { useNavigate } from 'react-router-dom';

interface DashboardProps { }

export const Dashboard: React.FC<DashboardProps> = () => {
    const navigate = useNavigate();
    const { state } = useAppStore();
    const { invoices, inventory, settings, expenses, orders } = state;
    const isDark = settings.theme === 'dark';
    const [productMetric, setProductMetric] = useState<'quantity' | 'profit'>('quantity');
    const [timeRange, setTimeRange] = useState<7 | 30>(7);

    const symbol = CurrencySymbols[settings.currency];

    const totalSales = useMemo(() => invoices.reduce((sum, inv) => {
        const amount = inv.grandTotal;
        return sum + (inv.type === 'RETURN' ? -amount : amount);
    }, 0), [invoices]);

    const totalExpenses = useMemo(() => (expenses || []).reduce((sum, exp) => sum + exp.amount, 0), [expenses]);

    const totalGrossProfit = useMemo(() => invoices.reduce((sum, inv) => {
        const multiplier = inv.type === 'RETURN' ? -1 : 1;
        const revenue = inv.subTotal;
        const cogs = inv.items.reduce((c, item) => c + ((item.buyPrice || 0) * item.quantity), 0);
        return sum + ((revenue - cogs) * multiplier);
    }, 0), [invoices]);

    const netProfit = totalGrossProfit - totalExpenses;
    const profitMargin = totalSales !== 0 ? ((netProfit / Math.abs(totalSales)) * 100).toFixed(1) : '0';

    const totalReceivables = state.parties
        .filter(p => p.type === 'Customer' && p.balance > 0)
        .reduce((sum, p) => sum + p.balance, 0);

    const lowStockItems = inventory.filter(item => item.stock < 10).length;

    const chartData = useMemo(() => {
        const dates = [];
        for (let i = timeRange - 1; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            dates.push(d.toISOString().split('T')[0]);
        }
        return dates.map(dateStr => {
            const dayInvoices = invoices.filter(inv => inv.date === dateStr);
            let sales = 0;
            let profit = 0;
            dayInvoices.forEach(inv => {
                const m = inv.type === 'RETURN' ? -1 : 1;
                sales += inv.grandTotal * m;
                const cogs = inv.items.reduce((c, item) => c + ((item.buyPrice || 0) * item.quantity), 0);
                profit += (inv.subTotal - cogs) * m;
            });
            return { name: new Date(dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), sales, profit };
        });
    }, [invoices, timeRange]);

    const productStats = useMemo(() => invoices.reduce((acc, inv) => {
        inv.items.forEach(item => {
            if (!acc[item.name]) acc[item.name] = { quantity: 0, profit: 0 };
            const m = inv.type === 'RETURN' ? -1 : 1;
            const revenue = (item.sellPrice * item.quantity) * (1 - item.discountPercent / 100);
            const cost = (item.buyPrice || 0) * item.quantity;
            acc[item.name].quantity += item.quantity * m;
            acc[item.name].profit += (revenue - cost) * m;
        });
        return acc;
    }, {} as Record<string, { quantity: number, profit: number }>), [invoices]);

    const topProductsData = useMemo(() => Object.keys(productStats)
        .map(name => ({
            name: name.length > 15 ? name.substring(0, 15) + '...' : name,
            value: Math.max(0, productMetric === 'quantity' ? productStats[name].quantity : productStats[name].profit)
        }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5), [productStats, productMetric]);

    const recentActivity = useMemo(() => {
        const combined = [
            ...invoices.slice(0, 5).map(i => ({ type: 'INVOICE', id: i.id, party: i.partyName, amount: i.grandTotal, date: i.date, status: i.isPaid ? 'PAID' : 'DUE' })),
            ...orders.slice(0, 5).map(o => ({ type: 'ORDER', id: o.id, party: o.partyName, amount: o.totalAmount, date: o.date, status: o.status }))
        ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 6);
        return combined;
    }, [invoices, orders]);

    const BAR_COLORS = ['#6366F1', '#8B5CF6', '#EC4899', '#F43F5E', '#F97316'];
    const axisColor = isDark ? '#9CA3AF' : '#6B7280';
    const gridColor = isDark ? '#1F2937' : '#F3F4F6';

    return (
        <div className="space-y-10 pb-20 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-3xl md:text-4xl font-black text-gray-900 dark:text-white tracking-tighter font-display uppercase">Dashboard</h1>
                    <p className="text-gray-500 dark:text-gray-400 font-bold mt-1 uppercase tracking-[0.2em] text-[10px]">
                        Business Overview â€¢ {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                </div>
                <div className="flex items-center gap-2 bg-white dark:bg-gray-900 p-1.5 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-x-auto max-w-full">
                    {[{ id: 'billing', label: 'New Sale', icon: ShoppingCart, color: 'bg-rose-500' }, { id: 'orders', label: 'Orders', icon: ClipboardList, color: 'bg-indigo-500' }, { id: 'expenses', label: 'Expense', icon: CreditCard, color: 'bg-amber-500' }].map(action => (
                        <button key={action.id} onClick={() => navigate(`/${action.id}`)} className="flex flex-col items-center gap-1.5 p-3 px-4 rounded-2xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-all group shrink-0">
                            <div className={`p-2.5 rounded-xl ${action.color} text-white shadow-lg transition-transform group-hover:scale-110`}><action.icon size={18} strokeWidth={2.5} /></div>
                            <span className="text-[10px] font-black uppercase text-gray-500 dark:text-gray-400 whitespace-nowrap">{action.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
                <StatsCard title="Sales" value={`${symbol} ${totalSales.toLocaleString()}`} icon={TrendingUp} trend="Revenue" trendPositive={totalSales > 0} />
                <StatsCard title="Profit" value={`${symbol} ${netProfit.toLocaleString()}`} icon={Coins} trend={`${profitMargin}% Margin`} trendPositive={netProfit > 0} />
                <StatsCard title="Expenses" value={`${symbol} ${totalExpenses.toLocaleString()}`} icon={TrendingDown} trend="Total Costs" trendPositive={false} />
                <StatsCard title="Due Amount" value={`${symbol} ${totalReceivables.toLocaleString()}`} icon={Wallet} trend="To Collect" trendPositive={false} />
                <StatsCard title="Stock" value={lowStockItems.toString()} icon={Package} trend={lowStockItems > 0 ? "Low Stock" : "Healthy"} trendPositive={lowStockItems === 0} isAlert={lowStockItems > 0} />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
                <div className="xl:col-span-8 glass-panel p-6 md:p-8 flex flex-col h-[480px]">
                    <div className="flex flex-col sm:flex-row justify-between items-start mb-10 gap-4">
                        <div><h2 className="text-xl font-black text-gray-900 dark:text-white font-display uppercase tracking-tight">Sales Trends</h2><p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mt-1">Revenue Performance</p></div>
                        <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-2xl shrink-0 shadow-inner">
                            <button onClick={() => setTimeRange(7)} className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${timeRange === 7 ? 'bg-white dark:bg-gray-700 shadow-sm text-indigo-600' : 'text-gray-400'}`}>7D</button>
                            <button onClick={() => setTimeRange(30)} className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${timeRange === 30 ? 'bg-white dark:bg-gray-700 shadow-sm text-indigo-600' : 'text-gray-400'}`}>30D</button>
                        </div>
                    </div>
                    <div className="flex-1 w-full min-h-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366F1" stopOpacity={0.15} /><stop offset="95%" stopColor="#6366F1" stopOpacity={0} /></linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="4 4" stroke={gridColor} vertical={false} />
                                <XAxis dataKey="name" stroke={axisColor} tick={{ fill: axisColor, fontSize: 9, fontWeight: 900 }} tickLine={false} axisLine={false} dy={10} />
                                <YAxis stroke={axisColor} tick={{ fill: axisColor, fontSize: 9, fontWeight: 900 }} tickLine={false} axisLine={false} dx={-5} width={40} />
                                <Tooltip contentStyle={{ backgroundColor: isDark ? '#111827' : '#fff', border: 'none', borderRadius: '16px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }} />
                                <Area type="monotone" dataKey="sales" stroke="#6366F1" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="xl:col-span-4 glass-panel p-8 flex flex-col h-[480px] overflow-hidden">
                    <div className="flex justify-between items-center mb-8 shrink-0">
                        <h2 className="text-xl font-black text-gray-900 dark:text-white font-display uppercase tracking-tight">Recent Activity</h2>
                        <button onClick={() => navigate('/invoices')} className="text-[10px] font-black uppercase text-rose-500 tracking-widest hover:translate-x-1 transition-transform flex items-center gap-1">History <ArrowRight size={12} /></button>
                    </div>
                    <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4">
                        {recentActivity.map((act, i) => (
                            <div key={i} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 rounded-2xl group hover:bg-white dark:hover:bg-gray-800 transition-all shadow-sm">
                                <div className="flex items-center gap-4">
                                    <div className={`p-2.5 rounded-xl ${act.type === 'INVOICE' ? 'bg-indigo-50 text-indigo-600' : 'bg-rose-50 text-rose-600'} dark:bg-gray-900 group-hover:scale-110 transition-transform`}>
                                        {act.type === 'INVOICE' ? <Clock size={16} /> : <ClipboardList size={16} />}
                                    </div>
                                    <div>
                                        <p className="text-xs font-black text-gray-900 dark:text-white uppercase tracking-tight truncate max-w-[120px]">{act.party}</p>
                                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">#{act.id.split('-')[1]}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs font-black text-gray-900 dark:text-white tabular-nums">{symbol}{act.amount.toLocaleString()}</p>
                                    <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-md ${act.status === 'PAID' || act.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{act.status}</span>
                                </div>
                            </div>
                        ))}
                        {recentActivity.length === 0 && (
                            <div className="h-full flex flex-col items-center justify-center text-gray-300 gap-4 opacity-30 py-20">
                                <Clock size={48} strokeWidth={1} />
                                <p className="text-[10px] font-black uppercase tracking-widest">No Activity Yet</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
