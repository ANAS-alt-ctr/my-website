
import React, { useState } from 'react';
import { useAppStore } from '../contexts/AppContext';
import { CurrencySymbols, Order, OrderStatus, Party, CartItem, InventoryItem } from '../types';
import { Plus, Search, ClipboardList, Clock, CheckCircle, XCircle, Trash2, Edit, ChevronRight, User, Package, Calendar, AlertCircle, ShoppingCart, ChevronDown } from 'lucide-react';

import { useNavigate } from 'react-router-dom';

interface OrdersProps { }

export const Orders: React.FC<OrdersProps> = () => {
  const navigate = useNavigate();
  const { state, dispatch } = useAppStore();
  const symbol = CurrencySymbols[state.settings.currency];

  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'SALE' | 'PURCHASE'>('SALE');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [selectedPartyId, setSelectedPartyId] = useState('');
  const [orderItems, setOrderItems] = useState<CartItem[]>([]);
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0]);
  const [expectedDelivery, setExpectedDelivery] = useState('');
  const [orderNote, setOrderNote] = useState('');

  const [itemSearch, setItemSearch] = useState('');

  const filteredOrders = state.orders.filter(o =>
    o.type === activeTab &&
    (o.partyName.toLowerCase().includes(searchTerm.toLowerCase()) || o.id.includes(searchTerm))
  ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const parties = state.parties.filter(p => activeTab === 'SALE' ? p.type === 'Customer' : p.type === 'Supplier');
  const filteredInventory = state.inventory.filter(i => i.name.toLowerCase().includes(itemSearch.toLowerCase()));

  const handleAddItem = (item: InventoryItem) => {
    const existing = orderItems.find(i => i.id === item.id);
    if (existing) {
      setOrderItems(orderItems.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      setOrderItems([...orderItems, { ...item, quantity: 1, discountPercent: 0 }]);
    }
  };

  const handleRemoveItem = (id: string) => { setOrderItems(orderItems.filter(i => i.id !== id)); };
  const calculateTotal = () => orderItems.reduce((sum, item) => sum + (item.sellPrice * item.quantity), 0);

  const handleCreateOrder = () => {
    if (!selectedPartyId || orderItems.length === 0) return;
    const party = state.parties.find(p => p.id === selectedPartyId);
    if (!party) return;

    const newOrder: Order = {
      id: `ORD-${Date.now()}`, type: activeTab, date: orderDate,
      partyId: party.id, partyName: party.name, items: orderItems,
      totalAmount: calculateTotal(), status: 'Pending', note: orderNote, expectedDelivery
    };

    dispatch({ type: 'CREATE_ORDER', payload: newOrder });
    setIsModalOpen(false); resetForm();
  };

  const resetForm = () => { setSelectedPartyId(''); setOrderItems([]); setOrderNote(''); setExpectedDelivery(''); };

  const handleConvertToInvoice = (order: Order) => {
    // Set conversion source
    dispatch({ type: 'SET_CONVERSION_SOURCE', payload: { type: 'ORDER', data: order } });
    // We do NOT mark as 'Completed' here, because completing it triggers a second stock adjustment.
    // The Invoice creation will handle the final stock movement.
    navigate('/billing');
  };

  const updateStatus = (orderId: string, status: OrderStatus) => {
    dispatch({ type: 'UPDATE_ORDER_STATUS', payload: { orderId, status } });
  };

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case 'Pending': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
      case 'Confirmed': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'Completed': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
      case 'Cancelled': return 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400';
    }
  };

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-gray-900 dark:text-white tracking-tight mb-2 font-display uppercase">Orders</h1>
          <p className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mt-1">Contractual Commitments & Pipelines</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-2xl flex items-center justify-center shadow-2xl shadow-indigo-600/30 transition-all font-black text-xs uppercase tracking-widest active:scale-95"><Plus size={18} className="mr-2" strokeWidth={3} /> New {activeTab === 'SALE' ? 'Sale Order' : 'Purchase'}</button>
      </div>

      <div className="flex bg-white dark:bg-gray-900 p-1.5 rounded-2xl border border-gray-100 dark:border-gray-800 w-fit shadow-sm">
        <button onClick={() => setActiveTab('SALE')} className={`px-8 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'SALE' ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-xl' : 'text-gray-400 hover:text-gray-600'}`}>Sale Orders</button>
        <button onClick={() => setActiveTab('PURCHASE')} className={`px-8 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'PURCHASE' ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-xl' : 'text-gray-400 hover:text-gray-600'}`}>Purchase Orders</button>
      </div>

      {/* Table Section */}
      <div className="glass-panel overflow-hidden flex flex-col min-h-[500px]">
        <div className="p-8 border-b border-gray-50 dark:border-gray-800 bg-gray-50/30 dark:bg-gray-900/40">
          <div className="relative max-w-md w-full group">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input type="text" placeholder="Search by party or ID..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-14 pr-6 py-4 bg-white dark:bg-gray-950 border border-gray-100 dark:border-gray-800 rounded-2xl text-sm font-black text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/20" />
          </div>
        </div>

        <div className="overflow-x-auto flex-1 custom-scrollbar">
          <table className="min-w-full">
            <thead>
              <tr className="bg-gray-50/50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-800 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">
                <th className="px-8 py-5 text-left">Order Ref</th>
                <th className="px-8 py-5 text-left">Party</th>
                <th className="px-8 py-5 text-center">Status</th>
                <th className="px-8 py-5 text-right">Amount</th>
                <th className="px-8 py-5 text-right">Quick Flow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
              {filteredOrders.map(order => (
                <tr key={order.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors group">
                  <td className="px-8 py-6 whitespace-nowrap"><div className="flex items-center gap-4"><div className="p-2.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 rounded-xl group-hover:scale-110 transition-transform"><ClipboardList size={18} /></div><span className="font-black text-sm text-gray-900 dark:text-white">#{order.id.split('-')[1]}</span></div></td>
                  <td className="px-8 py-6 whitespace-nowrap text-sm font-black text-gray-700 dark:text-gray-300">{order.partyName}</td>
                  <td className="px-8 py-6 whitespace-nowrap text-center">
                    <div className="relative inline-block group/status">
                      <select
                        value={order.status}
                        onChange={(e) => updateStatus(order.id, e.target.value as OrderStatus)}
                        className={`appearance-none px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest cursor-pointer outline-none border-none transition-all ${getStatusColor(order.status)} pr-8`}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Completed">{order.type === 'PURCHASE' ? 'Received' : 'Completed'}</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                      <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-40" size={12} />
                    </div>
                  </td>
                  <td className="px-8 py-6 whitespace-nowrap text-right text-sm font-black text-gray-900 dark:text-white">{symbol} {order.totalAmount.toLocaleString()}</td>
                  <td className="px-8 py-6 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-2">
                      {activeTab === 'SALE' && order.status !== 'Completed' && (
                        <button onClick={() => handleConvertToInvoice(order)} className="px-4 py-2 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-100 transition-all flex items-center gap-2"><ShoppingCart size={14} /> Create Invoice</button>
                      )}
                      <button onClick={() => dispatch({ type: 'DELETE_ORDER', payload: order.id })} className="p-3 text-gray-300 hover:text-rose-600 transition-colors"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredOrders.length === 0 && (
                <tr><td colSpan={5} className="px-8 py-24 text-center text-gray-400 opacity-50 flex flex-col items-center gap-4"><ClipboardList size={64} strokeWidth={1} /><p className="text-xs font-black uppercase tracking-widest">No order matches found</p></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal remains largely same but updated with consistent styling */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-950/80 backdrop-blur-md z-[80] flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] shadow-2xl w-full max-w-5xl border border-gray-100 dark:border-gray-800 overflow-hidden animate-scale-in flex flex-col max-h-[90vh]">
            <div className="p-10 border-b border-gray-50 dark:border-gray-800 flex justify-between items-center">
              <div><h2 className="text-3xl font-black text-gray-900 dark:text-white uppercase tracking-tight font-display">Create Order</h2><p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Drafting a new {activeTab.toLowerCase()} commitment</p></div>
              <button onClick={() => setIsModalOpen(false)} className="p-3 rounded-2xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"><XCircle size={28} className="text-gray-400" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-10 grid grid-cols-1 lg:grid-cols-2 gap-12 bg-gray-50/20">
              <div className="space-y-8">
                <div><label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 block">Entity Selection</label><select value={selectedPartyId} onChange={(e) => setSelectedPartyId(e.target.value)} className="w-full bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl px-6 py-4 font-black text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500/20 shadow-sm transition-all"><option value="">-- Choose Party --</option>{parties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
                <div className="grid grid-cols-2 gap-6">
                  <div><label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 block">Order Date</label><input type="date" value={orderDate} onChange={(e) => setOrderDate(e.target.value)} className="w-full bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl px-6 py-4 font-black text-sm" /></div>
                  <div><label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 block">Exp. Delivery</label><input type="date" value={expectedDelivery} onChange={(e) => setExpectedDelivery(e.target.value)} className="w-full bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl px-6 py-4 font-black text-sm" /></div>
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 block">Inventory Picker</label>
                  <div className="relative mb-6 group"><Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-600 transition-colors" size={18} /><input type="text" placeholder="Quick find items..." value={itemSearch} onChange={(e) => setItemSearch(e.target.value)} className="w-full pl-14 pr-6 py-4 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl text-sm font-bold shadow-sm" /></div>
                  <div className="h-64 overflow-y-auto custom-scrollbar border border-gray-100 dark:border-gray-800 rounded-[2rem] p-3 space-y-2 bg-white dark:bg-gray-950">
                    {filteredInventory.map(item => (
                      <button key={item.id} onClick={() => handleAddItem(item)} className="w-full flex justify-between items-center p-4 bg-gray-50/50 dark:bg-gray-900/50 rounded-2xl hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all border border-transparent hover:border-indigo-100 dark:hover:border-indigo-800 text-left">
                        <div><p className="font-black text-sm text-gray-700 dark:text-gray-300">{item.name}</p><p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">{item.stock} left in stock</p></div>
                        <span className="text-xs font-black text-indigo-600">{symbol} {item.sellPrice}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex flex-col h-full gap-8">
                <div className="flex-1 bg-white dark:bg-gray-900 rounded-[2.5rem] p-10 border border-gray-100 dark:border-gray-800 shadow-xl overflow-y-auto custom-scrollbar">
                  <h3 className="font-black text-[10px] text-gray-400 uppercase tracking-[0.3em] mb-8 pb-4 border-b border-gray-50 dark:border-gray-800">Review Items</h3>
                  <div className="space-y-6">
                    {orderItems.map(item => (
                      <div key={item.id} className="flex justify-between items-center group animate-fade-in">
                        <div><p className="font-black text-sm text-gray-900 dark:text-white">{item.name}</p><p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Qty: {item.quantity} x {item.sellPrice}</p></div>
                        <div className="flex items-center gap-6"><span className="font-black text-sm text-gray-900 dark:text-white">{symbol} {(item.sellPrice * item.quantity).toLocaleString()}</span><button onClick={() => handleRemoveItem(item.id)} className="text-gray-300 hover:text-rose-500 transition-colors"><Trash2 size={16} /></button></div>
                      </div>
                    ))}
                    {orderItems.length === 0 && <div className="text-center py-20 text-gray-300 flex flex-col items-center gap-4"><Package size={48} strokeWidth={1} /><p className="text-[10px] font-black uppercase tracking-widest">Cart is empty</p></div>}
                  </div>
                </div>
                <div className="p-8 bg-gray-900 dark:bg-black rounded-[2.5rem] text-white shadow-2xl">
                  <div className="flex justify-between items-baseline mb-8"><span className="text-[10px] font-black uppercase tracking-[0.4em] opacity-50">Grand Total</span><span className="text-3xl font-black tracking-tighter">{symbol} {calculateTotal().toLocaleString()}</span></div>
                  <button onClick={handleCreateOrder} disabled={!selectedPartyId || orderItems.length === 0} className="w-full bg-white text-gray-900 hover:bg-gray-100 font-black py-5 rounded-2xl shadow-xl transition-all uppercase tracking-widest text-xs disabled:opacity-30">Commit Order</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
