
import React, { useState, useEffect } from 'react';
import { useAppStore } from '../contexts/AppContext';
import { CurrencySymbols, PaymentRecord, Party, PaymentMethods } from '../types';
import { ArrowLeftRight, ArrowDownLeft, ArrowUpRight, Search, Plus, Calendar, X, Banknote, CreditCard, Landmark, RotateCcw, Save } from 'lucide-react';

export const Payments: React.FC = () => {
  const { state, dispatch } = useAppStore();
  const symbol = CurrencySymbols[state.settings.currency];
  const availablePaymentMethods = PaymentMethods[state.settings.currency] || PaymentMethods.USD;
  
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'ALL' | 'RECEIVED' | 'PAID'>('ALL');
  
  // -- AUTO-SAVE LOGIC START --
  const DRAFT_KEY = 'organise_karo_payment_draft';

  const getInitialDraft = () => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error("Failed to load draft", e);
    }
    return null;
  };

  const draft = getInitialDraft();

  const getTodayString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [paymentType, setPaymentType] = useState<'RECEIVED' | 'PAID'>(draft?.type || 'RECEIVED');
  
  const [formData, setFormData] = useState<Partial<PaymentRecord>>(draft?.formData || {
    date: getTodayString(),
    amount: 0,
    paymentMode: availablePaymentMethods[0],
    note: ''
  });
  
  const [selectedPartyId, setSelectedPartyId] = useState(draft?.partyId || '');

  // Persist draft on change
  useEffect(() => {
    const draftData = {
      type: paymentType,
      formData,
      partyId: selectedPartyId
    };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draftData));
  }, [paymentType, formData, selectedPartyId]);

  // Update form payment mode if currency changes
  useEffect(() => {
      if (!availablePaymentMethods.includes(formData.paymentMode || '')) {
          setFormData(prev => ({...prev, paymentMode: availablePaymentMethods[0]}));
      }
  }, [state.settings.currency, availablePaymentMethods]);

  const clearDraft = () => {
    const defaultForm = {
        date: getTodayString(),
        amount: 0,
        paymentMode: availablePaymentMethods[0],
        note: ''
    };
    setFormData(defaultForm);
    setSelectedPartyId('');
    localStorage.removeItem(DRAFT_KEY);
  };
  // -- AUTO-SAVE LOGIC END --

  const filteredPayments = (state.payments || []).filter(p => {
    const matchesSearch = p.partyName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTab = activeTab === 'ALL' || p.type === activeTab;
    return matchesSearch && matchesTab;
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const totalReceived = (state.payments || []).filter(p => p.type === 'RECEIVED').reduce((acc, curr) => acc + curr.amount, 0);
  const totalPaid = (state.payments || []).filter(p => p.type === 'PAID').reduce((acc, curr) => acc + curr.amount, 0);

  // Filter parties based on type of payment
  const availableParties = state.parties.filter(p => 
    paymentType === 'RECEIVED' ? p.type === 'Customer' : p.type === 'Supplier'
  );

  const openModal = (type: 'RECEIVED' | 'PAID') => {
    // If switching type, we might need to clear the party if it doesn't match the new type
    // But we preserve the form data (amount, date, note)
    if (type !== paymentType) {
        setSelectedPartyId('');
    }
    setPaymentType(type);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartyId || !formData.amount) return;

    const party = state.parties.find(p => p.id === selectedPartyId);
    if (!party) return;

    const newPayment: PaymentRecord = {
        id: Date.now().toString(),
        date: formData.date!,
        partyId: party.id,
        partyName: party.name,
        type: paymentType,
        amount: Number(formData.amount),
        paymentMode: formData.paymentMode!,
        note: formData.note
    };

    dispatch({ type: 'ADD_PAYMENT', payload: newPayment });
    clearDraft(); // Clear draft on successful submission
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-8">
      {/* Header & Stats */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex-1">
            <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-2 font-display">Payments Ledger</h1>
            <p className="text-gray-500 dark:text-gray-400 font-medium">Record money received and paid.</p>
        </div>
        
        <div className="flex gap-4">
             <div className="px-5 py-3 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm flex items-center gap-4 min-w-[200px]">
                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 rounded-xl">
                    <ArrowDownLeft size={20} />
                </div>
                <div>
                    <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Total Received</p>
                    <p className="text-lg font-bold text-gray-900 dark:text-white">{symbol} {totalReceived.toLocaleString()}</p>
                </div>
            </div>
            <div className="px-5 py-3 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm flex items-center gap-4 min-w-[200px]">
                <div className="p-2.5 bg-rose-50 dark:bg-rose-900/20 text-rose-600 rounded-xl">
                    <ArrowUpRight size={20} />
                </div>
                <div>
                    <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Total Paid</p>
                    <p className="text-lg font-bold text-gray-900 dark:text-white">{symbol} {totalPaid.toLocaleString()}</p>
                </div>
            </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-4">
         <button 
           onClick={() => openModal('RECEIVED')}
           className="p-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20 flex flex-col items-center justify-center gap-2 transition-all hover:-translate-y-0.5 group"
         >
            <div className="p-3 bg-white/10 rounded-full group-hover:scale-110 transition-transform">
                <ArrowDownLeft size={32} />
            </div>
            <span className="font-bold text-lg">Payment In (Receive)</span>
            <span className="text-emerald-100 text-sm font-medium">From Customer</span>
         </button>

         <button 
           onClick={() => openModal('PAID')}
           className="p-6 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-600/20 flex flex-col items-center justify-center gap-2 transition-all hover:-translate-y-0.5 group"
         >
            <div className="p-3 bg-white/10 rounded-full group-hover:scale-110 transition-transform">
                <ArrowUpRight size={32} />
            </div>
            <span className="font-bold text-lg">Payment Out (Pay)</span>
            <span className="text-rose-100 text-sm font-medium">To Supplier</span>
         </button>
      </div>

      {/* History List */}
      <div className="glass-panel rounded-3xl shadow-sm border border-white/60 dark:border-gray-800 overflow-hidden flex flex-col min-h-[500px]">
        <div className="p-6 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40">
           <div className="flex flex-col md:flex-row justify-between gap-4">
                {/* Tabs */}
                <div className="flex bg-white dark:bg-gray-800 p-1 rounded-xl border border-gray-200 dark:border-gray-700 w-fit">
                    {(['ALL', 'RECEIVED', 'PAID'] as const).map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-6 py-2 rounded-lg text-xs font-bold uppercase tracking-wide transition-all ${
                                activeTab === tab 
                                ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-sm' 
                                : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                            }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                <div className="relative max-w-md w-full group">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-rose-500 transition-colors" size={20} />
                    <input 
                    type="text" 
                    placeholder="Search by party name..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all shadow-sm outline-none font-medium"
                    />
                </div>
           </div>
        </div>
        
        <div className="overflow-x-auto flex-1">
          <table className="min-w-full">
            <thead>
              <tr className="bg-gray-50/80 dark:bg-gray-800/80 border-b border-gray-100 dark:border-gray-800 backdrop-blur-sm">
                <th className="px-8 py-5 text-left text-[10px] font-extrabold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Date</th>
                <th className="px-8 py-5 text-left text-[10px] font-extrabold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Party Name</th>
                <th className="px-8 py-5 text-center text-[10px] font-extrabold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Type</th>
                <th className="px-8 py-5 text-center text-[10px] font-extrabold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Mode</th>
                <th className="px-8 py-5 text-right text-[10px] font-extrabold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
              {filteredPayments.map(payment => (
                <tr key={payment.id} className="group hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                  <td className="px-8 py-5 whitespace-nowrap text-sm font-bold text-gray-600 dark:text-gray-300">
                      {new Date(payment.date).toLocaleDateString()}
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap">
                      <div className="flex flex-col">
                          <span className="text-sm font-bold text-gray-900 dark:text-white">{payment.partyName}</span>
                          {payment.note && <span className="text-xs text-gray-400 font-medium italic">{payment.note}</span>}
                      </div>
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap text-center">
                      {payment.type === 'RECEIVED' ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                             <ArrowDownLeft size={12} className="mr-1"/> Received
                          </span>
                      ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400">
                             <ArrowUpRight size={12} className="mr-1"/> Paid
                          </span>
                      )}
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap text-center text-sm font-medium text-gray-600 dark:text-gray-400">
                      {payment.paymentMode}
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap text-right text-sm font-black text-gray-900 dark:text-white">
                      {symbol} {payment.amount.toLocaleString()}
                  </td>
                </tr>
              ))}
              {filteredPayments.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-8 py-24 text-center text-gray-400 dark:text-gray-600">
                    <div className="flex flex-col items-center">
                        <ArrowLeftRight size={48} className="mb-4 opacity-20" />
                        <p className="font-medium">No transactions found.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Payment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/40 dark:bg-black/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-lg border border-white/20 dark:border-gray-800 transform transition-all scale-100 overflow-hidden animate-scale-in">
            <div className={`flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-800 ${paymentType === 'RECEIVED' ? 'bg-emerald-50 dark:bg-emerald-900/10' : 'bg-rose-50 dark:bg-rose-900/10'}`}>
              <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight font-display flex items-center">
                      {paymentType === 'RECEIVED' ? 'Receive Payment' : 'Make Payment'}
                      <span className="ml-3 px-2 py-0.5 rounded text-[10px] bg-white/50 dark:bg-black/20 text-gray-500 font-bold uppercase tracking-wider flex items-center">
                          <Save size={10} className="mr-1" /> Auto-saving
                      </span>
                  </h2>
                  <p className="text-xs font-bold uppercase opacity-60 mt-1">
                      {paymentType === 'RECEIVED' ? 'Money In (Customer)' : 'Money Out (Supplier)'}
                  </p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 rounded-full hover:bg-white/50 dark:hover:bg-black/20 transition-colors text-gray-500">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-8 space-y-6">
               <div className="flex justify-end">
                   <button 
                    type="button" 
                    onClick={clearDraft} 
                    className="text-xs font-bold text-rose-500 hover:text-rose-700 flex items-center"
                   >
                       <RotateCcw size={12} className="mr-1" /> Clear Form
                   </button>
               </div>
               <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Select Party</label>
                  <select 
                    required
                    value={selectedPartyId}
                    onChange={(e) => setSelectedPartyId(e.target.value)}
                    className="block w-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 rounded-xl px-4 py-3 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold cursor-pointer"
                  >
                    <option value="">-- Select --</option>
                    {availableParties.map(p => (
                        <option key={p.id} value={p.id}>{p.name} (Bal: {p.balance})</option>
                    ))}
                  </select>
               </div>

               <div className="grid grid-cols-2 gap-5">
                   <div>
                        <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Date</label>
                        <input 
                        type="date" 
                        required
                        value={formData.date}
                        onChange={e => setFormData({...formData, date: e.target.value})}
                        className="block w-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 rounded-xl px-4 py-3 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold shadow-sm"
                        />
                   </div>
                   <div>
                        <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Mode</label>
                        <select 
                        value={formData.paymentMode}
                        onChange={e => setFormData({...formData, paymentMode: e.target.value})}
                        className="block w-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 rounded-xl px-4 py-3 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold cursor-pointer"
                        >
                            {availablePaymentMethods.map(method => (
                                <option key={method} value={method}>{method}</option>
                            ))}
                        </select>
                   </div>
               </div>

               <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Amount</label>
                    <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">{symbol}</span>
                        <input 
                        type="number" 
                        required
                        autoFocus
                        value={formData.amount || ''}
                        onChange={e => setFormData({...formData, amount: parseFloat(e.target.value)})}
                        className="block w-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 rounded-xl px-4 py-3 pl-10 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold shadow-sm"
                        />
                    </div>
               </div>

               <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Note (Optional)</label>
                    <input 
                        type="text" 
                        value={formData.note}
                        onChange={e => setFormData({...formData, note: e.target.value})}
                        className="block w-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 rounded-xl px-4 py-3 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold shadow-sm"
                        placeholder="Ref # or details"
                    />
               </div>

               <div className="flex justify-end space-x-3 pt-6 border-t border-gray-100 dark:border-gray-800">
                    <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-3 rounded-xl text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 font-bold transition-colors">Cancel</button>
                    <button 
                        type="submit" 
                        className={`px-8 py-3 text-white rounded-xl shadow-lg transform hover:-translate-y-0.5 transition-all font-bold tracking-wide ${
                            paymentType === 'RECEIVED' 
                            ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20' 
                            : 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20'
                        }`}
                    >
                        Confirm {paymentType === 'RECEIVED' ? 'Receipt' : 'Payment'}
                    </button>
               </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
