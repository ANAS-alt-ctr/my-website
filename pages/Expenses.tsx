import React, { useState } from 'react';
import { useAppStore } from '../contexts/AppContext';
import { CurrencySymbols, Expense } from '../types';
import { Plus, Wallet, TrendingDown, Calendar, Search, Trash2, X, Tag } from 'lucide-react';

export const Expenses: React.FC = () => {
  const { state, dispatch } = useAppStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getTodayString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [formData, setFormData] = useState<Partial<Expense>>({
    date: getTodayString(),
    category: 'Other',
    amount: 0,
    description: '',
    paymentMethod: 'Cash'
  });

  const symbol = CurrencySymbols[state.settings.currency];

  const categories = ['Rent', 'Salaries', 'Utilities', 'Transportation', 'Maintenance', 'Marketing', 'Other'];

  const filteredExpenses = (state.expenses || []).filter(exp => 
    exp.description?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    exp.category.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const totalExpenses = (state.expenses || []).reduce((acc, curr) => acc + curr.amount, 0);

  // Group by Category for Stats
  const categoryStats = (state.expenses || []).reduce((acc, curr) => {
    acc[curr.category] = (acc[curr.category] || 0) + curr.amount;
    return acc;
  }, {} as Record<string, number>);

  const topCategory = Object.entries(categoryStats).sort((a: [string, number], b: [string, number]) => b[1] - a[1])[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newExpense: Expense = {
      id: Date.now().toString(),
      date: formData.date!,
      category: formData.category!,
      amount: Number(formData.amount),
      description: formData.description,
      paymentMethod: formData.paymentMethod!
    };
    dispatch({ type: 'ADD_EXPENSE', payload: newExpense });
    setIsModalOpen(false);
    setFormData({
        date: getTodayString(),
        category: 'Other',
        amount: 0,
        description: '',
        paymentMethod: 'Cash'
    });
  };

  return (
    <div className="space-y-8">
      {/* Header & Stats */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex-1">
            <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-2 font-display">Expenses</h1>
            <p className="text-gray-500 dark:text-gray-400 font-medium">Track money out and manage business costs.</p>
        </div>
        
        <div className="flex gap-4 overflow-x-auto pb-2 md:pb-0">
            <div className="px-5 py-3 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm flex items-center gap-4 min-w-[200px]">
                <div className="p-2.5 bg-rose-50 dark:bg-rose-900/20 text-rose-600 rounded-xl">
                    <TrendingDown size={20} />
                </div>
                <div>
                    <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Total Expenses</p>
                    <p className="text-xl font-bold text-gray-900 dark:text-white">{symbol} {totalExpenses.toLocaleString()}</p>
                </div>
            </div>
            {topCategory && (
                <div className="px-5 py-3 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm flex items-center gap-4 min-w-[200px]">
                    <div className="p-2.5 bg-orange-50 dark:bg-orange-900/20 text-orange-600 rounded-xl">
                        <Tag size={20} />
                    </div>
                    <div>
                        <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Top Category</p>
                        <p className="text-lg font-bold text-gray-900 dark:text-white truncate">{topCategory[0]}</p>
                        <p className="text-xs text-gray-500 font-medium">{symbol} {topCategory[1].toLocaleString()}</p>
                    </div>
                </div>
            )}
        </div>

        <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-rose-600 hover:bg-rose-700 text-white px-6 py-3 rounded-xl flex items-center justify-center shadow-lg shadow-rose-600/30 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 font-bold tracking-wide text-sm whitespace-nowrap"
        >
            <Plus size={20} className="mr-2" strokeWidth={3} />
            Record Expense
        </button>
      </div>

      <div className="glass-panel rounded-3xl shadow-sm border border-white/60 dark:border-gray-800 overflow-hidden flex flex-col min-h-[500px]">
        <div className="p-6 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40">
          <div className="relative max-w-md w-full group">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-rose-500 transition-colors" size={20} />
            <input 
              type="text" 
              placeholder="Search by description or category..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all shadow-sm outline-none font-medium"
            />
          </div>
        </div>
        
        <div className="overflow-x-auto flex-1">
          <table className="min-w-full">
            <thead>
              <tr className="bg-gray-50/80 dark:bg-gray-800/80 border-b border-gray-100 dark:border-gray-800 backdrop-blur-sm">
                <th className="px-8 py-5 text-left text-[10px] font-extrabold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Date</th>
                <th className="px-8 py-5 text-left text-[10px] font-extrabold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Category</th>
                <th className="px-8 py-5 text-left text-[10px] font-extrabold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Description</th>
                <th className="px-8 py-5 text-right text-[10px] font-extrabold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Amount</th>
                <th className="px-8 py-5 text-right text-[10px] font-extrabold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
              {filteredExpenses.map(expense => (
                <tr key={expense.id} className="group hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                  <td className="px-8 py-5 whitespace-nowrap text-sm font-bold text-gray-600 dark:text-gray-300">
                      <div className="flex items-center">
                          <Calendar size={14} className="mr-2 text-gray-400" />
                          {new Date(expense.date).toLocaleDateString()}
                      </div>
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                          {expense.category}
                      </span>
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap text-sm font-medium text-gray-500 dark:text-gray-400">
                      {expense.description || '-'}
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap text-right text-sm font-black text-rose-600 dark:text-rose-400">
                      {symbol} {expense.amount.toLocaleString()}
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap text-right">
                      <button 
                        onClick={() => {
                            if(confirm('Are you sure you want to delete this expense?')) {
                                dispatch({ type: 'DELETE_EXPENSE', payload: expense.id });
                            }
                        }} 
                        className="p-2 text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/30 transition-colors"
                      >
                          <Trash2 size={16} />
                      </button>
                  </td>
                </tr>
              ))}
              {filteredExpenses.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-8 py-24 text-center text-gray-400 dark:text-gray-600">
                    <div className="flex flex-col items-center">
                        <Wallet size={48} className="mb-4 opacity-20" />
                        <p className="font-medium">No expenses found.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Expense Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/40 dark:bg-black/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-lg border border-white/20 dark:border-gray-800 transform transition-all scale-100 overflow-hidden animate-scale-in">
            <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight font-display">Record Expense</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div className="grid grid-cols-2 gap-5">
                <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Date</label>
                    <input 
                    type="date" 
                    required
                    value={formData.date}
                    onChange={e => setFormData({...formData, date: e.target.value})}
                    className="block w-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 rounded-xl px-4 py-3 text-gray-900 dark:text-white focus:ring-2 focus:ring-rose-500 outline-none transition-all font-bold shadow-sm"
                    />
                </div>
                <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Category</label>
                    <select
                    value={formData.category}
                    onChange={e => setFormData({...formData, category: e.target.value})}
                    className="block w-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 rounded-xl px-4 py-3 text-gray-900 dark:text-white focus:ring-2 focus:ring-rose-500 outline-none transition-all font-bold cursor-pointer shadow-sm"
                    >
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Amount</label>
                <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">{symbol}</span>
                    <input 
                    type="number" 
                    step="0.01"
                    required
                    autoFocus
                    value={formData.amount || ''}
                    onChange={e => setFormData({...formData, amount: parseFloat(e.target.value)})}
                    className="block w-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 rounded-xl px-4 py-3 pl-10 text-gray-900 dark:text-white focus:ring-2 focus:ring-rose-500 outline-none transition-all font-bold shadow-sm"
                    placeholder="0.00"
                    />
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Description</label>
                <textarea 
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                  rows={2}
                  className="block w-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 rounded-xl px-4 py-3 text-gray-900 dark:text-white focus:ring-2 focus:ring-rose-500 outline-none resize-none transition-all font-bold shadow-sm"
                  placeholder="Optional details..."
                />
              </div>

              <div className="flex justify-end space-x-3 pt-6 border-t border-gray-100 dark:border-gray-800">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-3 rounded-xl text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 font-bold transition-colors">Cancel</button>
                <button type="submit" className="px-8 py-3 bg-rose-600 text-white rounded-xl hover:bg-rose-700 shadow-lg shadow-rose-600/20 transform hover:-translate-y-0.5 transition-all font-bold tracking-wide">Save Expense</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
