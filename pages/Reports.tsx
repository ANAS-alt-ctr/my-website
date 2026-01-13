
import React, { useState, useMemo } from 'react';
import { useAppStore } from '../contexts/AppContext';
import { CurrencySymbols } from '../types';
import { 
  BarChartBig, 
  TrendingUp, 
  TrendingDown, 
  Calendar, 
  Printer, 
  Package, 
  DollarSign, 
  AlertTriangle,
  PieChart,
  Box,
  Landmark,
  User,
  Download,
  Search,
  ChevronDown,
  ArrowRight,
  Filter
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell 
} from 'recharts';

export const Reports: React.FC = () => {
  const { state } = useAppStore();
  const symbol = CurrencySymbols[state.settings.currency];
  const [activeReport, setActiveReport] = useState<'PNL' | 'STOCK' | 'TAX' | 'LEDGER'>('PNL');
  
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(1); 
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });
  
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });

  const [ledgerPartyId, setLedgerPartyId] = useState<string>('');

  const filteredInvoices = state.invoices.filter(inv => {
    const d = inv.date;
    return d >= startDate && d <= endDate;
  });

  const filteredExpenses = (state.expenses || []).filter(exp => {
    const d = exp.date;
    return d >= startDate && d <= endDate;
  });

  const totalRevenue = filteredInvoices.reduce((sum, inv) => {
    const multiplier = inv.type === 'RETURN' ? -1 : 1;
    return sum + (inv.subTotal * multiplier);
  }, 0);
  
  const totalCOGS = filteredInvoices.reduce((sum, inv) => {
    const multiplier = inv.type === 'RETURN' ? -1 : 1;
    const invoiceCost = inv.items.reduce((c, item) => c + ((item.buyPrice || 0) * item.quantity), 0);
    return sum + (invoiceCost * multiplier);
  }, 0);

  const grossProfit = totalRevenue - totalCOGS;
  const grossMargin = totalRevenue !== 0 ? ((grossProfit / Math.abs(totalRevenue)) * 100).toFixed(1) : '0';
  const totalOpExpenses = filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  const netProfit = grossProfit - totalOpExpenses;
  const netMargin = totalRevenue !== 0 ? ((netProfit / Math.abs(totalRevenue)) * 100).toFixed(1) : '0';

  const expenseByCategory = filteredExpenses.reduce((acc, curr) => {
    acc[curr.category] = (acc[curr.category] || 0) + curr.amount;
    return acc;
  }, {} as Record<string, number>);
  const expenseChartData = Object.entries(expenseByCategory).map(([name, value]) => ({ name, value }));

  // Stock Logic
  const totalStockItems = state.inventory.reduce((acc, item) => acc + item.stock, 0);
  const totalStockValueCost = state.inventory.reduce((acc, item) => acc + (item.stock * item.buyPrice), 0);
  const totalStockValueSales = state.inventory.reduce((acc, item) => acc + (item.stock * item.sellPrice), 0);
  const potentialProfit = totalStockValueSales - totalStockValueCost;

  // Tax Logic
  const taxInvoices = state.invoices.filter(inv => {
      const d = inv.date;
      return d >= startDate && d <= endDate;
  });
  const totalTaxableValue = taxInvoices.reduce((sum, inv) => {
      const multiplier = inv.type === 'RETURN' ? -1 : 1;
      return sum + (inv.subTotal * multiplier);
  }, 0);
  const totalTaxCollected = taxInvoices.reduce((sum, inv) => {
      const multiplier = inv.type === 'RETURN' ? -1 : 1;
      return sum + (inv.totalTax * multiplier);
  }, 0);

  // Ledger Logic
  const ledgerOpeningBalance = useMemo(() => {
    if (!ledgerPartyId) return 0;
    
    // Invoices before startDate
    let bal = 0;
    state.invoices.filter(i => i.partyId === ledgerPartyId && i.date < startDate).forEach(i => {
       const isReturn = i.type === 'RETURN';
       bal += isReturn ? -i.grandTotal : i.grandTotal;
       if (i.isPaid) {
           bal += isReturn ? i.grandTotal : -i.grandTotal;
       }
    });

    // Payments before startDate
    (state.payments || []).filter(p => p.partyId === ledgerPartyId && p.date < startDate).forEach(p => {
       if (p.type === 'RECEIVED') bal -= p.amount; 
       if (p.type === 'PAID') bal += p.amount; 
    });
    
    return bal;
  }, [ledgerPartyId, startDate, state.invoices, state.payments]);

  const getLedgerTransactions = () => {
      if (!ledgerPartyId) return [];
      const invoiceTransactions = state.invoices
        .filter(i => i.partyId === ledgerPartyId && i.date >= startDate && i.date <= endDate)
        .flatMap(i => {
            const isReturn = i.type === 'RETURN';
            const entries = [];
            // Invoice Entry
            entries.push({
                date: i.date,
                type: isReturn ? 'RETURN' : 'INVOICE',
                ref: i.id.split('-')[1],
                description: isReturn ? 'Return Credit Note' : 'Sales Invoice',
                debit: isReturn ? 0 : i.grandTotal,  
                credit: isReturn ? i.grandTotal : 0, 
            });
            // Payment Entry (if paid and NOT covered by a separate Payment Record)
            if (i.isPaid && !i.paidByPaymentRecord) {
                entries.push({
                    date: i.date,
                    type: isReturn ? 'REFUND' : 'RECEIPT',
                    ref: 'AUTO',
                    description: isReturn ? `Refund Settled (${i.paymentMethod})` : `Payment Received (${i.paymentMethod})`,
                    debit: isReturn ? i.grandTotal : 0, 
                    credit: isReturn ? 0 : i.grandTotal 
                });
            }
            return entries;
        });

      const manualPayments = (state.payments || [])
        .filter(p => p.partyId === ledgerPartyId && p.date >= startDate && p.date <= endDate)
        .map(p => ({
          date: p.date,
          type: 'PAYMENT',
          ref: 'PAY',
          description: `Payment Record (${p.paymentMode})`,
          debit: p.type === 'PAID' ? p.amount : 0,
          credit: p.type === 'RECEIVED' ? p.amount : 0
      }));
      return [...invoiceTransactions, ...manualPayments].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  };

  const ledgerTransactions = getLedgerTransactions();
  const selectedParty = state.parties.find(p => p.id === ledgerPartyId);

  const handlePrint = () => { window.print(); };

  const handleExport = () => {
      let csvContent = '';
      let fileName = `report_${activeReport}_${new Date().toISOString().slice(0,10)}.csv`;

      if (activeReport === 'PNL') {
          csvContent = `Metric,Value\n` +
          `Total Sales Revenue,${totalRevenue}\n` +
          `Cost of Goods Sold,${totalCOGS}\n` +
          `Gross Profit,${grossProfit}\n` +
          `Operating Expenses,${totalOpExpenses}\n` +
          `Net Profit,${netProfit}\n\n` +
          `Expense Breakdown\nCategory,Amount\n` + 
          Object.entries(expenseByCategory).map(([k,v]) => `${k},${v}`).join('\n');
      } else if (activeReport === 'STOCK') {
          csvContent = `Item Name,Stock Qty,Unit,Buy Price,Sell Price,Total Cost Value,Total Sales Value\n` + 
          state.inventory.map(i => `"${i.name}",${i.stock},${i.unit},${i.buyPrice},${i.sellPrice},${i.stock*i.buyPrice},${i.stock*i.sellPrice}`).join('\n');
      } else if (activeReport === 'TAX') {
          csvContent = `Date,Invoice No,Party,GSTIN,Taxable Value,Tax Amount,Total\n` + 
          taxInvoices.map(inv => {
               const m = inv.type === 'RETURN' ? -1 : 1;
               return `${inv.date},${inv.id.split('-')[1]},"${inv.partyName}","${inv.partyGstin||''}",${inv.subTotal*m},${inv.totalTax*m},${inv.grandTotal*m}`;
          }).join('\n');
      } else if (activeReport === 'LEDGER' && ledgerPartyId) {
          csvContent = `Date,Type,Ref,Description,Debit,Credit\n` + 
          ledgerTransactions.map(t => `${t.date},${t.type},${t.ref},"${t.description}",${t.debit},${t.credit}`).join('\n');
      }

      if (!csvContent) return;
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 pb-20 animate-fade-in">
       <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 print:hidden">
            <div className="flex-1">
                <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-2 font-display uppercase">Reports</h1>
                <p className="text-gray-500 dark:text-gray-400 font-medium">Deep financial audit & inventory snapshots.</p>
            </div>
            
            <div className="flex gap-4 overflow-x-auto pb-2 md:pb-0">
                <div className="bg-white dark:bg-gray-900 p-1 rounded-xl border border-gray-200 dark:border-gray-700 flex shadow-sm min-w-max">
                    <button onClick={() => setActiveReport('PNL')} className={`px-4 py-2.5 rounded-lg text-sm font-bold transition-all ${activeReport === 'PNL' ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}>Profit & Loss</button>
                    <button onClick={() => setActiveReport('STOCK')} className={`px-4 py-2.5 rounded-lg text-sm font-bold transition-all ${activeReport === 'STOCK' ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}>Stock Summary</button>
                    <button onClick={() => setActiveReport('TAX')} className={`px-4 py-2.5 rounded-lg text-sm font-bold transition-all ${activeReport === 'TAX' ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}>Tax Report</button>
                    <button onClick={() => setActiveReport('LEDGER')} className={`px-4 py-2.5 rounded-lg text-sm font-bold transition-all ${activeReport === 'LEDGER' ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}>Party Ledger</button>
                </div>
                <button onClick={handleExport} className="bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 px-4 py-2 rounded-xl flex items-center justify-center shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors font-bold"><Download size={20} /></button>
                <button onClick={handlePrint} className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-xl flex items-center justify-center shadow-lg shadow-rose-600/30 hover:shadow-xl hover:-translate-y-0.5 transition-all font-bold"><Printer size={20} /></button>
            </div>
       </div>

       {/* PROFIT & LOSS REPORT */}
       {activeReport === 'PNL' && (
           <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
               <div className="glass-panel p-6 flex flex-col md:flex-row items-center gap-6 print:hidden border-white/60">
                   <div className="flex items-center gap-2">
                       <Calendar size={18} className="text-gray-400" />
                       <span className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Period:</span>
                   </div>
                   <div className="flex gap-4 w-full md:w-auto">
                       <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm font-bold text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-rose-500/20 shadow-inner" />
                       <span className="text-gray-400 self-center"><ArrowRight size={16} /></span>
                       <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm font-bold text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-rose-500/20 shadow-inner" />
                   </div>
               </div>

               <div className="hidden print:block text-center mb-8">
                   <h2 className="text-2xl font-bold text-black">Profit & Loss Statement</h2>
                   <p className="text-gray-600">Period: {new Date(startDate).toLocaleDateString()} to {new Date(endDate).toLocaleDateString()}</p>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                   <div className="glass-panel p-6 border-l-4 border-indigo-500">
                       <p className="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-1">Total Sales</p>
                       <h3 className="text-2xl font-black text-gray-900 dark:text-white tabular-nums">{symbol} {totalRevenue.toLocaleString()}</h3>
                       <p className="text-[10px] text-indigo-500 font-bold mt-2 flex items-center uppercase tracking-wider"><TrendingUp size={12} className="mr-1"/> Net Value</p>
                   </div>
                   <div className="glass-panel p-6 border-l-4 border-amber-500">
                       <p className="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-1">Cost (COGS)</p>
                       <h3 className="text-2xl font-black text-gray-900 dark:text-white tabular-nums">{symbol} {totalCOGS.toLocaleString()}</h3>
                       <p className="text-[10px] text-amber-500 font-bold mt-2 flex items-center uppercase tracking-wider"><Package size={12} className="mr-1"/> Stock Value</p>
                   </div>
                   <div className="glass-panel p-6 border-l-4 border-rose-500">
                       <p className="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-1">Op. Expenses</p>
                       <h3 className="text-2xl font-black text-gray-900 dark:text-white tabular-nums">{symbol} {totalOpExpenses.toLocaleString()}</h3>
                       <p className="text-[10px] text-rose-500 font-bold mt-2 flex items-center uppercase tracking-wider"><TrendingDown size={12} className="mr-1"/> Overheads</p>
                   </div>
                   <div className={`glass-panel p-6 border-l-4 ${netProfit >= 0 ? 'border-emerald-500' : 'border-rose-600'}`}>
                       <p className="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-1">Net Earnings</p>
                       <h3 className={`text-2xl font-black tabular-nums ${netProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>{symbol} {netProfit.toLocaleString()}</h3>
                       <p className={`text-[10px] font-bold mt-2 flex items-center uppercase tracking-wider ${netProfit >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{netMargin}% Net Margin</p>
                   </div>
               </div>

               <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                   <div className="lg:col-span-2 glass-panel overflow-hidden border-white/60">
                       <div className="p-6 border-b border-gray-100 dark:border-gray-800 bg-gray-50/20"><h3 className="font-black text-gray-900 dark:text-white font-display text-sm uppercase tracking-wider">Statement Details</h3></div>
                       <div className="p-6 space-y-4">
                           <div>
                               <div className="flex justify-between items-center mb-2"><h4 className="font-black text-gray-400 text-xs uppercase tracking-widest">Income</h4></div>
                               <div className="pl-4 border-l-2 border-gray-100 dark:border-gray-800 space-y-3">
                                   <div className="flex justify-between text-sm"><span className="text-gray-600 dark:text-gray-300 font-bold">Net Sales Revenue</span><span className="font-black text-gray-900 dark:text-white tabular-nums">{symbol} {totalRevenue.toLocaleString()}</span></div>
                                   <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400"><span>Cost of Goods Sold</span><span className="tabular-nums">({symbol} {totalCOGS.toLocaleString()})</span></div>
                                   <div className="flex justify-between text-sm font-bold pt-2 border-t border-dashed border-gray-200 dark:border-gray-700"><span className="text-indigo-600 dark:text-indigo-400 uppercase text-xs tracking-wider">Gross Profit</span><span className="text-indigo-600 dark:text-indigo-400 tabular-nums">{symbol} {grossProfit.toLocaleString()}</span></div>
                               </div>
                           </div>
                           <div>
                               <div className="flex justify-between items-center mb-2 mt-6"><h4 className="font-black text-gray-400 text-xs uppercase tracking-widest">Operating Expenses</h4></div>
                               <div className="pl-4 border-l-2 border-gray-100 dark:border-gray-800 space-y-2">
                                   {Object.entries(expenseByCategory).map(([cat, amount]) => (
                                       <div key={cat} className="flex justify-between text-sm"><span className="text-gray-600 dark:text-gray-300 font-medium">{cat}</span><span className="font-bold text-gray-900 dark:text-white tabular-nums">{symbol} {amount.toLocaleString()}</span></div>
                                   ))}
                                   {Object.keys(expenseByCategory).length === 0 && <div className="text-xs text-gray-400 dark:text-gray-500 italic font-medium">No expenses recorded</div>}
                                   <div className="flex justify-between text-sm font-bold pt-2 border-t border-dashed border-gray-200 dark:border-gray-700"><span className="text-rose-600 dark:text-rose-400 uppercase text-xs tracking-wider">Total Expenses</span><span className="text-rose-600 dark:text-rose-400 tabular-nums">({symbol} {totalOpExpenses.toLocaleString()})</span></div>
                               </div>
                           </div>
                           <div className="mt-6 pt-4 border-t-2 border-gray-100 dark:border-gray-700 flex justify-between items-center">
                               <h3 className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-tight">Period Net Profit</h3>
                               <h3 className={`text-xl font-black tabular-nums ${netProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>{symbol} {netProfit.toLocaleString()}</h3>
                           </div>
                       </div>
                   </div>
                   <div className="glass-panel p-6 flex flex-col border-white/60">
                       <h3 className="font-black text-gray-900 dark:text-white font-display mb-6 uppercase text-sm tracking-widest">Expense Map</h3>
                       <div className="flex-1 min-h-[300px]">
                           {expenseChartData.length > 0 ? (
                               <ResponsiveContainer width="100%" height="100%">
                                   <BarChart data={expenseChartData} layout="vertical">
                                       <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#e5e7eb" />
                                       <XAxis type="number" hide />
                                       <YAxis type="category" dataKey="name" tick={{fontSize: 10, fontWeight: 700, fill: '#9ca3af'}} width={80} axisLine={false} tickLine={false} />
                                       <Tooltip cursor={{fill: 'transparent'}} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                       <Bar dataKey="value" fill="#f43f5e" radius={[0, 4, 4, 0]} barSize={20} />
                                   </BarChart>
                               </ResponsiveContainer>
                           ) : (
                               <div className="h-full flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 opacity-20"><PieChart size={48} className="mb-2"/><p className="text-[10px] font-black uppercase tracking-widest">Zero Overheads</p></div>
                           )}
                       </div>
                   </div>
               </div>
           </div>
       )}

       {/* STOCK SUMMARY REPORT */}
       {activeReport === 'STOCK' && (
           <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                   <div className="glass-panel p-6 border-l-4 border-indigo-500">
                       <p className="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-1">Total SKUs</p>
                       <h3 className="text-2xl font-black text-gray-900 dark:text-white tabular-nums">{state.inventory.length}</h3>
                       <p className="text-[10px] text-indigo-500 font-bold mt-2 flex items-center uppercase tracking-wider"><Package size={12} className="mr-1"/> Unique Items</p>
                   </div>
                   <div className="glass-panel p-6 border-l-4 border-amber-500">
                       <p className="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-1">Stock Cost Value</p>
                       <h3 className="text-2xl font-black text-gray-900 dark:text-white tabular-nums">{symbol} {totalStockValueCost.toLocaleString()}</h3>
                       <p className="text-[10px] text-amber-500 font-bold mt-2 flex items-center uppercase tracking-wider"><DollarSign size={12} className="mr-1"/> Capital Tied</p>
                   </div>
                   <div className="glass-panel p-6 border-l-4 border-emerald-500">
                       <p className="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-1">Retail Value</p>
                       <h3 className="text-2xl font-black text-gray-900 dark:text-white tabular-nums">{symbol} {totalStockValueSales.toLocaleString()}</h3>
                       <p className="text-[10px] text-emerald-500 font-bold mt-2 flex items-center uppercase tracking-wider"><TrendingUp size={12} className="mr-1"/> Potential Rev.</p>
                   </div>
                   <div className="glass-panel p-6 border-l-4 border-violet-500">
                       <p className="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-1">Projected Margin</p>
                       <h3 className="text-2xl font-black text-violet-600 dark:text-violet-400 tabular-nums">{symbol} {potentialProfit.toLocaleString()}</h3>
                       <p className="text-[10px] text-violet-500 font-bold mt-2 flex items-center uppercase tracking-wider"><Landmark size={12} className="mr-1"/> Gross Potential</p>
                   </div>
               </div>

               <div className="glass-panel overflow-hidden border-white/60">
                    <div className="p-6 border-b border-gray-100 dark:border-gray-800 bg-gray-50/20"><h3 className="font-black text-gray-900 dark:text-white font-display text-sm uppercase tracking-wider">Inventory Valuation</h3></div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full">
                            <thead>
                                <tr className="bg-gray-50/50 dark:bg-gray-950/50 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">
                                    <th className="px-8 py-5 text-left">Item Name</th>
                                    <th className="px-8 py-5 text-center">Stock</th>
                                    <th className="px-8 py-5 text-right">Cost Price</th>
                                    <th className="px-8 py-5 text-right">Sell Price</th>
                                    <th className="px-8 py-5 text-right">Total Cost</th>
                                    <th className="px-8 py-5 text-right">Total Value</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                                {state.inventory.map(item => (
                                    <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                                        <td className="px-8 py-4 font-bold text-sm text-gray-700 dark:text-gray-200">{item.name}</td>
                                        <td className="px-8 py-4 text-center font-bold text-gray-600 dark:text-gray-400">{item.stock} <span className="text-[10px] uppercase">{item.unit}</span></td>
                                        <td className="px-8 py-4 text-right font-medium text-gray-500">{symbol} {item.buyPrice.toLocaleString()}</td>
                                        <td className="px-8 py-4 text-right font-medium text-gray-500">{symbol} {item.sellPrice.toLocaleString()}</td>
                                        <td className="px-8 py-4 text-right font-bold text-gray-700 dark:text-gray-300 tabular-nums">{symbol} {(item.stock * item.buyPrice).toLocaleString()}</td>
                                        <td className="px-8 py-4 text-right font-black text-emerald-600 dark:text-emerald-400 tabular-nums">{symbol} {(item.stock * item.sellPrice).toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
               </div>
           </div>
       )}

       {/* TAX REPORT */}
       {activeReport === 'TAX' && (
           <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
               <div className="glass-panel p-6 flex flex-col md:flex-row items-center gap-6 print:hidden border-white/60">
                   <div className="flex items-center gap-2">
                       <Calendar size={18} className="text-gray-400" />
                       <span className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Period:</span>
                   </div>
                   <div className="flex gap-4 w-full md:w-auto">
                       <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm font-bold text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-rose-500/20 shadow-inner" />
                       <span className="text-gray-400 self-center"><ArrowRight size={16} /></span>
                       <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm font-bold text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-rose-500/20 shadow-inner" />
                   </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                   <div className="glass-panel p-6 border-l-4 border-gray-500">
                       <p className="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-1">Total Invoices</p>
                       <h3 className="text-2xl font-black text-gray-900 dark:text-white tabular-nums">{taxInvoices.length}</h3>
                       <p className="text-[10px] text-gray-400 font-bold mt-2 flex items-center uppercase tracking-wider">Filtered Count</p>
                   </div>
                   <div className="glass-panel p-6 border-l-4 border-indigo-500">
                       <p className="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-1">Total Taxable Value</p>
                       <h3 className="text-2xl font-black text-indigo-600 dark:text-indigo-400 tabular-nums">{symbol} {totalTaxableValue.toLocaleString()}</h3>
                       <p className="text-[10px] text-indigo-500 font-bold mt-2 flex items-center uppercase tracking-wider">Pre-Tax Base</p>
                   </div>
                   <div className="glass-panel p-6 border-l-4 border-rose-500">
                       <p className="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-1">Total Tax Collected</p>
                       <h3 className="text-2xl font-black text-rose-600 dark:text-rose-400 tabular-nums">{symbol} {totalTaxCollected.toLocaleString()}</h3>
                       <p className="text-[10px] text-rose-500 font-bold mt-2 flex items-center uppercase tracking-wider">Output Liability</p>
                   </div>
               </div>

               <div className="glass-panel overflow-hidden border-white/60">
                    <div className="p-6 border-b border-gray-100 dark:border-gray-800 bg-gray-50/20"><h3 className="font-black text-gray-900 dark:text-white font-display text-sm uppercase tracking-wider">Transaction Registry</h3></div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full">
                            <thead>
                                <tr className="bg-gray-50/50 dark:bg-gray-950/50 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">
                                    <th className="px-8 py-5 text-left">Date</th>
                                    <th className="px-8 py-5 text-left">Invoice #</th>
                                    <th className="px-8 py-5 text-left">Party</th>
                                    <th className="px-8 py-5 text-left">Tax ID</th>
                                    <th className="px-8 py-5 text-right">Taxable</th>
                                    <th className="px-8 py-5 text-right">Tax</th>
                                    <th className="px-8 py-5 text-right">Total</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                                {taxInvoices.map(inv => {
                                    const multiplier = inv.type === 'RETURN' ? -1 : 1;
                                    return (
                                    <tr key={inv.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                                        <td className="px-8 py-4 text-sm font-bold text-gray-600 dark:text-gray-400 whitespace-nowrap">{new Date(inv.date).toLocaleDateString()}</td>
                                        <td className="px-8 py-4 text-sm font-black text-gray-900 dark:text-white">#{inv.id.split('-')[1]}</td>
                                        <td className="px-8 py-4 text-sm font-bold text-gray-700 dark:text-gray-300">{inv.partyName}</td>
                                        <td className="px-8 py-4 text-xs font-bold text-gray-500 dark:text-gray-400 font-mono">{inv.partyGstin || '-'}</td>
                                        <td className="px-8 py-4 text-right font-medium text-gray-600 dark:text-gray-400 tabular-nums">{symbol} {(inv.subTotal * multiplier).toLocaleString()}</td>
                                        <td className="px-8 py-4 text-right font-bold text-rose-600 dark:text-rose-400 tabular-nums">{symbol} {(inv.totalTax * multiplier).toLocaleString()}</td>
                                        <td className="px-8 py-4 text-right font-black text-gray-900 dark:text-white tabular-nums">{symbol} {(inv.grandTotal * multiplier).toLocaleString()}</td>
                                    </tr>
                                )})}
                            </tbody>
                        </table>
                    </div>
               </div>
           </div>
       )}

       {/* PARTY LEDGER REPORT */}
       {activeReport === 'LEDGER' && (
           <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
               <div className="glass-panel p-6 grid grid-cols-1 md:grid-cols-12 gap-6 print:hidden border-white/60 items-end">
                   <div className="md:col-span-4">
                       <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 block">Select Party</label>
                       <div className="relative">
                            <select 
                                value={ledgerPartyId}
                                onChange={(e) => setLedgerPartyId(e.target.value)}
                                className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 font-black text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-rose-500/20 shadow-inner appearance-none cursor-pointer"
                            >
                                <option value="">-- Choose Account --</option>
                                {state.parties.map(p => <option key={p.id} value={p.id}>{p.name} ({p.type})</option>)}
                            </select>
                            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                       </div>
                   </div>
                   <div className="md:col-span-5">
                       <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 block">Date Range</label>
                       <div className="flex gap-4">
                           <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-sm font-bold text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-rose-500/20 shadow-inner" />
                           <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-sm font-bold text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-rose-500/20 shadow-inner" />
                       </div>
                   </div>
                   <div className="md:col-span-3">
                        {selectedParty && (
                            <div className="text-right">
                                <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Current Net Balance</p>
                                <p className={`text-2xl font-black tabular-nums ${selectedParty.balance > 0 ? 'text-emerald-600' : selectedParty.balance < 0 ? 'text-rose-600' : 'text-gray-900'}`}>{symbol} {selectedParty.balance.toLocaleString()}</p>
                            </div>
                        )}
                   </div>
               </div>

               {ledgerPartyId ? (
                   <>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                            <div className="glass-panel p-6 bg-gray-50/50 dark:bg-gray-900/30">
                                <p className="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-1">Opening Balance</p>
                                <h3 className="text-xl font-black text-gray-900 dark:text-white tabular-nums">{symbol} {ledgerOpeningBalance.toLocaleString()}</h3>
                                <p className="text-[9px] text-gray-400 font-bold mt-1 uppercase tracking-wider">Before {new Date(startDate).toLocaleDateString()}</p>
                            </div>
                            <div className="glass-panel p-6">
                                <p className="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-1">Period Debit</p>
                                <h3 className="text-xl font-black text-rose-600 dark:text-rose-400 tabular-nums">{symbol} {ledgerTransactions.reduce((acc, t) => acc + t.debit, 0).toLocaleString()}</h3>
                                <p className="text-[9px] text-gray-400 font-bold mt-1 uppercase tracking-wider">Invoiced / Paid</p>
                            </div>
                            <div className="glass-panel p-6">
                                <p className="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-1">Period Credit</p>
                                <h3 className="text-xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">{symbol} {ledgerTransactions.reduce((acc, t) => acc + t.credit, 0).toLocaleString()}</h3>
                                <p className="text-[9px] text-gray-400 font-bold mt-1 uppercase tracking-wider">Received / Returned</p>
                            </div>
                            <div className="glass-panel p-6 bg-gray-900 dark:bg-black text-white rounded-2xl">
                                <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest mb-1">Closing Balance</p>
                                <h3 className="text-xl font-black tabular-nums">{symbol} {(ledgerOpeningBalance + ledgerTransactions.reduce((acc, t) => acc + t.debit - t.credit, 0)).toLocaleString()}</h3>
                                <p className="text-[9px] text-gray-500 font-bold mt-1 uppercase tracking-wider">As of {new Date(endDate).toLocaleDateString()}</p>
                            </div>
                        </div>

                        <div className="glass-panel overflow-hidden border-white/60">
                             <div className="p-6 border-b border-gray-100 dark:border-gray-800 bg-gray-50/20"><h3 className="font-black text-gray-900 dark:text-white font-display text-sm uppercase tracking-wider">Detailed Statement</h3></div>
                             <div className="overflow-x-auto">
                                <table className="min-w-full">
                                    <thead>
                                        <tr className="bg-gray-50/50 dark:bg-gray-950/50 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">
                                            <th className="px-8 py-5 text-left">Date</th>
                                            <th className="px-8 py-5 text-left">Ref #</th>
                                            <th className="px-8 py-5 text-left">Description</th>
                                            <th className="px-8 py-5 text-center">Type</th>
                                            <th className="px-8 py-5 text-right">Debit</th>
                                            <th className="px-8 py-5 text-right">Credit</th>
                                            <th className="px-8 py-5 text-right">Running Bal</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                                        <tr className="bg-gray-50/30 dark:bg-gray-800/20">
                                            <td className="px-8 py-4 text-xs font-bold text-gray-400" colSpan={6}>OPENING BALANCE</td>
                                            <td className="px-8 py-4 text-right font-black text-gray-900 dark:text-white tabular-nums">{symbol} {ledgerOpeningBalance.toLocaleString()}</td>
                                        </tr>
                                        {ledgerTransactions.map((tx, idx) => {
                                            const runningTotal = ledgerOpeningBalance + ledgerTransactions.slice(0, idx + 1).reduce((acc, t) => acc + t.debit - t.credit, 0);
                                            return (
                                                <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                                                    <td className="px-8 py-4 text-sm font-bold text-gray-600 dark:text-gray-400 whitespace-nowrap">{new Date(tx.date).toLocaleDateString()}</td>
                                                    <td className="px-8 py-4 text-xs font-bold text-indigo-600 dark:text-indigo-400 font-mono">{tx.ref}</td>
                                                    <td className="px-8 py-4 text-sm font-medium text-gray-700 dark:text-gray-300">{tx.description}</td>
                                                    <td className="px-8 py-4 text-center">
                                                        <span className={`text-[9px] font-black uppercase px-2 py-1 rounded-md ${
                                                            tx.type === 'INVOICE' || tx.type === 'PAYMENT' && tx.debit > 0 ? 'bg-amber-100 text-amber-700' :
                                                            tx.type === 'RECEIPT' || tx.type === 'PAYMENT' && tx.credit > 0 ? 'bg-emerald-100 text-emerald-700' :
                                                            'bg-gray-100 text-gray-600'
                                                        }`}>
                                                            {tx.type}
                                                        </span>
                                                    </td>
                                                    <td className="px-8 py-4 text-right font-bold text-gray-900 dark:text-white tabular-nums">{tx.debit > 0 ? `${symbol} ${tx.debit.toLocaleString()}` : '-'}</td>
                                                    <td className="px-8 py-4 text-right font-bold text-gray-900 dark:text-white tabular-nums">{tx.credit > 0 ? `${symbol} ${tx.credit.toLocaleString()}` : '-'}</td>
                                                    <td className="px-8 py-4 text-right font-black text-gray-900 dark:text-white tabular-nums bg-gray-50/50 dark:bg-gray-900/20">{symbol} {runningTotal.toLocaleString()}</td>
                                                </tr>
                                            );
                                        })}
                                        {ledgerTransactions.length === 0 && (
                                            <tr><td colSpan={7} className="px-8 py-20 text-center text-gray-400 font-bold text-xs uppercase tracking-widest opacity-50">No transactions in selected period</td></tr>
                                        )}
                                    </tbody>
                                </table>
                             </div>
                        </div>
                   </>
               ) : (
                   <div className="glass-panel p-20 flex flex-col items-center justify-center text-center">
                       <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center text-gray-400 mb-6"><User size={40} /></div>
                       <h3 className="text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight">Select an Account</h3>
                       <p className="text-gray-500 mt-2 max-w-sm">Choose a customer or supplier from the dropdown above to view their detailed transaction ledger.</p>
                   </div>
               )}
           </div>
       )}
    </div>
  );
};
