
import React, { useState, useMemo } from 'react';
import { useAppStore } from '../contexts/AppContext';
import { CurrencySymbols } from '../types';
import { Calendar, TrendingUp, TrendingDown, Wallet, ArrowRight, ArrowLeft, Filter } from 'lucide-react';

export const Cashbook: React.FC = () => {
  const { state } = useAppStore();
  const symbol = CurrencySymbols[state.settings.currency];
  
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });

  const [viewMode, setViewMode] = useState<'CASH' | 'ALL'>('CASH');

  const cashData = useMemo(() => {
    // Mode filter: if 'CASH', only show 'Cash' paymentMode. If 'ALL', show everything.
    const isModeMatch = (mode: string) => viewMode === 'ALL' || mode === 'Cash';

    const cashSales = state.invoices
      .filter(i => isModeMatch(i.paymentMethod) && i.isPaid)
      .map(i => ({
        id: i.id,
        date: i.date,
        description: i.type === 'RETURN' ? `Refund to ${i.partyName}` : `Sale to ${i.partyName}`,
        type: i.type === 'RETURN' ? 'OUT' : 'IN' as const,
        amount: i.grandTotal,
        category: i.type === 'RETURN' ? 'Refund' : 'Sale',
        mode: i.paymentMethod
      }));

    const cashReceived = (state.payments || [])
      .filter(p => p.type === 'RECEIVED' && isModeMatch(p.paymentMode))
      .map(p => ({
        id: p.id,
        date: p.date,
        description: `Received from ${p.partyName}`,
        type: 'IN' as const,
        amount: p.amount,
        category: 'Payment In',
        mode: p.paymentMode
      }));

    const cashExpenses = (state.expenses || [])
      .filter(e => isModeMatch(e.paymentMethod))
      .map(e => ({
        id: e.id,
        date: e.date,
        description: `${e.category}: ${e.description || ''}`,
        type: 'OUT' as const,
        amount: e.amount,
        category: 'Expense',
        mode: e.paymentMethod
      }));

    const cashPaid = (state.payments || [])
      .filter(p => p.type === 'PAID' && isModeMatch(p.paymentMode))
      .map(p => ({
        id: p.id,
        date: p.date,
        description: `Paid to ${p.partyName}`,
        type: 'OUT' as const,
        amount: p.amount,
        category: 'Payment Out',
        mode: p.paymentMode
      }));

    const allTransactions = [...cashSales, ...cashReceived, ...cashExpenses, ...cashPaid];

    let openingBalance = 0;
    allTransactions.forEach(tx => {
      if (tx.date < selectedDate) {
        if (tx.type === 'IN') openingBalance += tx.amount;
        else openingBalance -= tx.amount;
      }
    });

    const todayTransactions = allTransactions.filter(tx => tx.date === selectedDate);
    const totalIn = todayTransactions.filter(tx => tx.type === 'IN').reduce((sum, tx) => sum + tx.amount, 0);
    const totalOut = todayTransactions.filter(tx => tx.type === 'OUT').reduce((sum, tx) => sum + tx.amount, 0);
    
    return {
      openingBalance,
      totalIn,
      totalOut,
      closingBalance: openingBalance + totalIn - totalOut,
      transactions: todayTransactions.sort((a, b) => a.category.localeCompare(b.category))
    };
  }, [state.invoices, state.payments, state.expenses, selectedDate, viewMode]);

  return (
    <div className="space-y-8 pb-20 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
            <h1 className="text-4xl font-black text-gray-900 dark:text-white tracking-tighter font-display uppercase">Cashbook</h1>
            <p className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.4em] mt-1">{viewMode === 'ALL' ? 'All Transactions Log' : 'Daily Cash Tracking'}</p>
        </div>
        
        <div className="flex items-center gap-4">
             <div className="bg-white dark:bg-gray-900 p-1 rounded-xl border border-gray-200 dark:border-gray-800 flex shadow-sm">
                 <button onClick={() => setViewMode('CASH')} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'CASH' ? 'bg-emerald-500 text-white shadow-lg' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}>Cash Only</button>
                 <button onClick={() => setViewMode('ALL')} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'ALL' ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}>All Modes</button>
             </div>

             <div className="flex items-center gap-4 bg-white dark:bg-gray-900 p-2 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-premium">
                 <button onClick={() => {
                    const d = new Date(selectedDate); d.setDate(d.getDate() - 1);
                    setSelectedDate(d.toISOString().split('T')[0]);
                 }} className="p-3 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl transition-all"><ArrowLeft size={20} /></button>
                 <div className="flex items-center px-4 font-black text-sm text-gray-900 dark:text-white gap-3">
                     <Calendar size={18} className="text-rose-500" />
                     <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="bg-transparent outline-none cursor-pointer uppercase text-xs tracking-widest" />
                 </div>
                 <button onClick={() => {
                    const d = new Date(selectedDate); d.setDate(d.getDate() + 1);
                    setSelectedDate(d.toISOString().split('T')[0]);
                 }} className="p-3 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl transition-all"><ArrowRight size={20} /></button>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="glass-panel p-8 flex flex-col justify-between h-40 border-white/60">
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Opening Balance</p>
              <h3 className="text-3xl font-black text-gray-900 dark:text-white tabular-nums">{symbol} {cashData.openingBalance.toLocaleString()}</h3>
          </div>

          <div className="glass-panel p-8 flex flex-col justify-between h-40 border-l-4 border-emerald-500 bg-emerald-50/5">
              <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Total In</p>
              <h3 className="text-3xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">+{symbol} {cashData.totalIn.toLocaleString()}</h3>
          </div>

          <div className="glass-panel p-8 flex flex-col justify-between h-40 border-l-4 border-rose-500 bg-rose-50/5">
              <p className="text-[10px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-widest">Total Out</p>
              <h3 className="text-3xl font-black text-rose-600 dark:text-rose-400 tabular-nums">-{symbol} {cashData.totalOut.toLocaleString()}</h3>
          </div>

          <div className="glass-panel p-8 flex flex-col justify-between h-40 bg-gray-950 dark:bg-black text-white rounded-[2rem] shadow-premium">
              <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest">Closing Balance</p>
              <h3 className="text-3xl font-black tabular-nums">{symbol} {cashData.closingBalance.toLocaleString()}</h3>
          </div>
      </div>

      <div className="glass-panel overflow-hidden border-white/60 min-h-[400px]">
        <div className="p-8 border-b border-gray-50 dark:border-gray-800 bg-gray-50/20">
           <h3 className="text-xs font-black uppercase tracking-[0.3em] text-gray-400">Transactions</h3>
        </div>
        <div className="overflow-x-auto">
           <table className="min-w-full">
               <thead>
                   <tr className="bg-gray-50/50 dark:bg-gray-950/50 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">
                       <th className="px-8 py-5 text-left">Type</th>
                       <th className="px-8 py-5 text-left">Description</th>
                       <th className="px-8 py-5 text-center">Mode</th>
                       <th className="px-8 py-5 text-right">Debit (In)</th>
                       <th className="px-8 py-5 text-right">Credit (Out)</th>
                   </tr>
               </thead>
               <tbody className="divide-y divide-gray-50 dark:divide-gray-900">
                   {cashData.transactions.length > 0 ? (
                       cashData.transactions.map((tx, idx) => (
                           <tr key={tx.id + idx} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-all">
                               <td className="px-8 py-6 whitespace-nowrap">
                                   <span className={`text-[9px] font-black uppercase px-3 py-1 rounded-lg ${tx.type === 'IN' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30' : 'bg-rose-100 text-rose-700 dark:bg-rose-900/30'}`}>{tx.category}</span>
                               </td>
                               <td className="px-8 py-6 text-sm font-black text-gray-700 dark:text-gray-300 uppercase tracking-tight">{tx.description}</td>
                               <td className="px-8 py-6 text-center text-xs font-bold text-gray-500">{tx.mode}</td>
                               <td className="px-8 py-6 text-right text-sm font-black text-emerald-600 tabular-nums">{tx.type === 'IN' ? `${symbol}${tx.amount.toLocaleString()}` : '-'}</td>
                               <td className="px-8 py-6 text-right text-sm font-black text-rose-600 tabular-nums">{tx.type === 'OUT' ? `${symbol}${tx.amount.toLocaleString()}` : '-'}</td>
                           </tr>
                       ))
                   ) : (
                       <tr><td colSpan={5} className="px-8 py-32 text-center text-gray-400 font-black uppercase text-xs tracking-widest opacity-30">No daily logs registered</td></tr>
                   )}
               </tbody>
           </table>
        </div>
      </div>
    </div>
  );
};
