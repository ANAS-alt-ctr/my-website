
import React, { useState, useMemo, useEffect } from 'react';
import { useAppStore } from '../contexts/AppContext';
import { InventoryItem, CurrencySymbols, Batch, Warehouse } from '../types';
import { 
  Plus, Edit2, Trash2, Search, Package, Box, Coins, AlertTriangle, 
  Filter, History, Settings as SettingsIcon, Building, 
  Tag, ArrowUp, LayoutGrid, CheckCircle2, ChevronRight, Zap, 
  MapPin, Layers, Archive, ShieldCheck, TrendingUp,
  X,
  Warehouse as WarehouseIcon,
  Calendar,
  ScanBarcode,
  QrCode
} from 'lucide-react';
import { useScanDebouncer } from '../hooks/useScanDebouncer';
import { usePhysicalScanner } from '../hooks/usePhysicalScanner';
import { CameraScanner } from '../components/CameraScanner';

export const Inventory: React.FC = () => {
  const { state, dispatch } = useAppStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const [mainTab, setMainTab] = useState<'PRODUCTS' | 'WAREHOUSES'>('PRODUCTS');

  // Warehouse Modal State
  const [isWarehouseModalOpen, setIsWarehouseModalOpen] = useState(false);
  const [warehouseName, setWarehouseName] = useState('');
  const [warehouseLocation, setWarehouseLocation] = useState('');

  // Product Form Data
  const [formData, setFormData] = useState<Partial<InventoryItem>>({});
  
  // Batch Management State (Local to Product Modal)
  const [productBatches, setProductBatches] = useState<Batch[]>([]);
  const [batchForm, setBatchForm] = useState<Partial<Batch>>({});

  // Scanner State
  const [showCameraScanner, setShowCameraScanner] = useState(false);

  const symbol = CurrencySymbols[state.settings.currency];

  // --- SCANNER INTEGRATION START ---
  const handleScan = (code: string) => {
      if (isModalOpen) {
          // If modal is open, fill the barcode field
          setFormData(prev => ({ ...prev, barcode: code }));
      } else {
          // Otherwise, search for the product
          setSearchTerm(code);
      }
      // Always close scanner after a successful scan for better UX
      setShowCameraScanner(false);
  };

  const { processScan } = useScanDebouncer({ onScan: handleScan, debounceTime: 500 });
  usePhysicalScanner({ onScan: processScan });
  // --- SCANNER INTEGRATION END ---

  // Initialize batches when editing item
  useEffect(() => {
    if (editingItem) {
        let initBatches = editingItem.batches || [];
        // If batching is enabled but item has no batches (legacy stock), suggest a default batch
        if (state.settings.enableBatching && initBatches.length === 0 && editingItem.stock > 0) {
             initBatches = [{
                 id: 'legacy-' + Date.now(),
                 itemId: editingItem.id,
                 batchNumber: 'LEGACY-STOCK',
                 quantity: editingItem.stock,
                 warehouseId: state.warehouses[0]?.id || 'wh-1',
                 manufacturingDate: new Date().toISOString().split('T')[0],
                 expiryDate: ''
             }];
        }
        setProductBatches(initBatches);
    } else {
        setProductBatches([]);
    }
  }, [editingItem, state.settings.enableBatching, state.warehouses]);

  const filteredInventory = useMemo(() => {
    return state.inventory.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || item.barcode?.includes(searchTerm);
      const matchesLowStock = showLowStockOnly ? item.stock < 10 : true;
      const matchesCategory = categoryFilter === 'All' || (item.category || 'Uncategorized') === categoryFilter;
      return matchesSearch && matchesLowStock && matchesCategory;
    });
  }, [state.inventory, searchTerm, categoryFilter, showLowStockOnly]);

  const stats = useMemo(() => {
    const totalValue = state.inventory.reduce((acc, item) => acc + (item.stock * item.buyPrice), 0);
    const lowStockCount = state.inventory.filter(i => i.stock < 10).length;
    return { totalValue, lowStockCount, totalSKUs: state.inventory.length };
  }, [state.inventory]);

  const cleanNum = (val: any) => {
      const parsed = parseFloat(val);
      return isNaN(parsed) ? 0 : parsed;
  };

  const handleAddBatch = () => {
      if (!batchForm.batchNumber || !batchForm.quantity) {
          alert("Batch Number and Quantity are required");
          return;
      }
      const newBatch: Batch = {
          id: `BATCH-${Date.now()}`,
          itemId: editingItem?.id || 'temp',
          batchNumber: batchForm.batchNumber,
          quantity: cleanNum(batchForm.quantity),
          warehouseId: batchForm.warehouseId || state.warehouses[0]?.id || '',
          expiryDate: batchForm.expiryDate,
          manufacturingDate: batchForm.manufacturingDate
      };
      setProductBatches([...productBatches, newBatch]);
      setBatchForm({}); // Reset mini form
  };

  const removeBatch = (id: string) => {
      setProductBatches(productBatches.filter(b => b.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const finalBatches = state.settings.enableBatching ? productBatches : [];
    const finalStock = state.settings.enableBatching 
        ? productBatches.reduce((acc, b) => acc + b.quantity, 0)
        : cleanNum(formData.stock);

    const payload = { 
        ...formData, 
        buyPrice: cleanNum(formData.buyPrice), 
        sellPrice: cleanNum(formData.sellPrice), 
        taxPercent: cleanNum(formData.taxPercent), 
        stock: finalStock,
        category: formData.category || 'General',
        name: formData.name || 'Unnamed Item',
        unit: formData.unit || 'pcs',
        barcode: formData.barcode || '',
        batches: finalBatches
    } as InventoryItem;

    if (editingItem) {
        dispatch({ type: 'UPDATE_ITEM', payload: { ...editingItem, ...payload } });
    } else {
        dispatch({ type: 'ADD_ITEM', payload: { ...payload, id: `SKU-${Date.now()}` } });
    }
    setIsModalOpen(false);
  };

  const handleAddWarehouse = (e: React.FormEvent) => {
      e.preventDefault();
      if (!warehouseName) return;
      dispatch({ 
          type: 'ADD_WAREHOUSE', 
          payload: { id: `wh-${Date.now()}`, name: warehouseName, location: warehouseLocation } 
      });
      setIsWarehouseModalOpen(false);
      setWarehouseName('');
      setWarehouseLocation('');
  };

  return (
    <div className="space-y-10 pb-24 max-w-7xl mx-auto animate-fade-in">
      <CameraScanner 
        isScanning={showCameraScanner} 
        onScan={processScan} 
        onClose={() => setShowCameraScanner(false)} 
      />

      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-8">
          <div className="space-y-1">
            <h1 className="text-5xl font-black text-gray-900 dark:text-white uppercase tracking-tighter font-display flex items-center gap-4">
              <Package className="text-rose-600 h-12 w-12" />
              Inventory<span className="text-rose-600">.</span>
            </h1>
            <p className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.4em] ml-1">Stock Management</p>
          </div>
          
          <div className="flex items-center gap-4">
              {state.settings.enableWarehousing && (
                  <div className="flex bg-white dark:bg-gray-900 p-1.5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
                      <button onClick={() => setMainTab('PRODUCTS')} className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${mainTab === 'PRODUCTS' ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-xl' : 'text-gray-400 hover:text-gray-600'}`}>Products</button>
                      <button onClick={() => setMainTab('WAREHOUSES')} className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${mainTab === 'WAREHOUSES' ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-xl' : 'text-gray-400 hover:text-gray-600'}`}>Warehouses</button>
                  </div>
              )}
              {mainTab === 'PRODUCTS' ? (
                  <button onClick={() => { setFormData({}); setEditingItem(null); setProductBatches([]); setIsModalOpen(true); }} className="bg-rose-600 hover:bg-rose-700 text-white px-10 py-4 rounded-[1.5rem] flex items-center justify-center shadow-2xl shadow-rose-600/20 font-black text-xs uppercase tracking-widest transition-all hover:-translate-y-1 active:scale-95 group">
                    <Plus size={18} className="mr-3" strokeWidth={3} /> Add Product
                  </button>
              ) : (
                  <button onClick={() => setIsWarehouseModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-10 py-4 rounded-[1.5rem] flex items-center justify-center shadow-2xl shadow-indigo-600/20 font-black text-xs uppercase tracking-widest transition-all hover:-translate-y-1 active:scale-95 group">
                    <Plus size={18} className="mr-3" strokeWidth={3} /> Add Warehouse
                  </button>
              )}
          </div>
      </div>

      {mainTab === 'PRODUCTS' ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="glass-panel p-8 border-white/60">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total Value</p>
                    <h3 className="text-3xl font-black text-gray-900 dark:text-white tabular-nums mt-2">{symbol} {stats.totalValue.toLocaleString()}</h3>
                </div>
                <div className="glass-panel p-8 border-indigo-100 bg-indigo-50/5">
                    <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Total Items</p>
                    <h3 className="text-3xl font-black text-gray-900 dark:text-white mt-2">{stats.totalSKUs}</h3>
                </div>
                <button onClick={() => setShowLowStockOnly(!showLowStockOnly)} className={`glass-panel p-8 transition-all ${showLowStockOnly ? 'bg-amber-600 text-white border-amber-600' : 'border-white/60'}`}>
                    <p className={`text-[10px] font-black uppercase tracking-widest ${showLowStockOnly ? 'text-white/60' : 'text-gray-400'}`}>Low Stock Alerts</p>
                    <h3 className="text-3xl font-black mt-2">{stats.lowStockCount}</h3>
                </button>
            </div>

            <div className="glass-panel overflow-hidden border-white/60">
                <div className="p-8 border-b border-gray-50 dark:border-gray-800 bg-gray-50/20">
                    <div className="relative group max-w-xl flex items-center gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                            <input type="text" placeholder="Search Products or Scan Barcode..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-16 pr-8 py-4 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl text-sm font-black text-gray-900 dark:text-white outline-none focus:ring-4 focus:ring-rose-500/5 transition-all" />
                        </div>
                        <button onClick={() => setShowCameraScanner(true)} className="p-4 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-indigo-600 dark:text-indigo-400"><QrCode size={20} /></button>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full">
                        <thead>
                            <tr className="bg-gray-50/50 dark:bg-gray-950/50 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">
                            <th className="px-10 py-6 text-left">Product Name</th>
                            <th className="px-10 py-6 text-center">Stock</th>
                            <th className="px-10 py-6 text-right">Price</th>
                            <th className="px-10 py-6"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50 dark:divide-gray-900">
                        {filteredInventory.map((item) => (
                            <tr key={item.id} className="group hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-all">
                                <td className="px-10 py-8">
                                    <div className="flex items-center gap-6">
                                        <div className="w-12 h-12 rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 flex items-center justify-center text-gray-400"><Layers size={20} /></div>
                                        <div>
                                            <span className="block text-sm font-black text-gray-900 dark:text-white uppercase tracking-tight">{item.name}</span>
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className="text-[9px] font-black text-indigo-500 uppercase tracking-widest">{item.category}</span>
                                                {item.barcode && <span className="text-[9px] font-bold text-gray-400 flex items-center gap-1"><ScanBarcode size={10}/> {item.barcode}</span>}
                                            </div>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-10 py-8 text-center">
                                    <span className={`text-sm font-black tabular-nums ${item.stock < 10 ? 'text-rose-600' : 'text-gray-900 dark:text-white'}`}>{item.stock} <span className="text-[10px] opacity-40">{item.unit}</span></span>
                                </td>
                                <td className="px-10 py-8 text-right">
                                    <span className="text-sm font-black tabular-nums">{symbol} {item.sellPrice.toLocaleString()}</span>
                                </td>
                                <td className="px-10 py-8 text-right">
                                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all">
                                        <button onClick={() => { setFormData(item); setEditingItem(item); setIsModalOpen(true); }} className="p-3 text-gray-400 hover:text-indigo-600 transition-colors"><Edit2 size={18} /></button>
                                        <button onClick={() => dispatch({ type: 'DELETE_ITEM', payload: item.id })} className="p-3 text-gray-300 hover:text-rose-600 transition-colors"><Trash2 size={18} /></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </div>
          </>
      ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {state.warehouses.map(wh => (
                  <div key={wh.id} className="glass-panel p-8 border border-white/60 hover:border-indigo-200 dark:hover:border-indigo-900 transition-all group relative">
                      <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mb-6"><WarehouseIcon size={28} /></div>
                      <h3 className="text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight mb-2">{wh.name}</h3>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{wh.location}</p>
                      
                      <button onClick={() => dispatch({ type: 'DELETE_WAREHOUSE', payload: wh.id })} className="absolute top-6 right-6 p-2 text-gray-300 hover:text-rose-600 transition-colors opacity-0 group-hover:opacity-100"><Trash2 size={18} /></button>
                  </div>
              ))}
              <button onClick={() => setIsWarehouseModalOpen(true)} className="glass-panel p-8 border border-dashed border-gray-300 dark:border-gray-700 flex flex-col items-center justify-center text-gray-400 hover:text-indigo-600 hover:border-indigo-300 transition-all gap-4 group h-full min-h-[240px]">
                  <div className="w-14 h-14 rounded-full bg-gray-50 dark:bg-gray-900 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-900/20 flex items-center justify-center transition-colors"><Plus size={24} /></div>
                  <span className="text-xs font-black uppercase tracking-widest">New Warehouse</span>
              </button>
          </div>
      )}

      {/* PRODUCT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-950/90 backdrop-blur-xl z-[100] flex items-center justify-center p-4">
          <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-900 rounded-[2.5rem] shadow-2xl w-full max-w-3xl border border-white/20 dark:border-gray-800 overflow-hidden animate-scale-in max-h-[90vh] flex flex-col">
              <div className="p-10 border-b border-gray-50 dark:border-gray-800 flex justify-between items-center shrink-0">
                  <h2 className="text-2xl font-black uppercase tracking-tight">{editingItem ? 'Edit Product' : 'Add Product'}</h2>
                  <button type="button" onClick={() => setIsModalOpen(false)} className="p-2 text-gray-400 hover:text-rose-600"><X size={24} /></button>
              </div>
              <div className="p-10 space-y-8 overflow-y-auto custom-scrollbar">
                  <div>
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-3">Product Name</label>
                      <input type="text" required value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 rounded-2xl px-6 py-4 font-black text-sm outline-none focus:ring-4 focus:ring-rose-500/5 transition-all" placeholder="E.g. Pro Laptop 2024" />
                  </div>
                  <div className="grid grid-cols-2 gap-6">
                      <div>
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-3">Barcode</label>
                          <div className="relative">
                              <ScanBarcode className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                              <input type="text" value={formData.barcode || ''} onChange={e => setFormData({...formData, barcode: e.target.value})} className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 rounded-2xl pl-12 pr-6 py-4 font-black text-sm outline-none focus:ring-4 focus:ring-rose-500/5 transition-all" placeholder="Scan or enter code" />
                              <button type="button" onClick={() => setShowCameraScanner(true)} className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-indigo-600"><QrCode size={16} /></button>
                          </div>
                      </div>
                      <div>
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-3">Unit</label>
                          <input type="text" value={formData.unit || 'pcs'} onChange={e => setFormData({...formData, unit: e.target.value})} className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 rounded-2xl px-6 py-4 font-black text-sm" />
                      </div>
                  </div>
                  <div className="grid grid-cols-2 gap-6">
                      <div>
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-3">Cost Price</label>
                          <input type="number" step="0.01" value={formData.buyPrice === undefined ? '' : formData.buyPrice} onChange={e => setFormData({...formData, buyPrice: parseFloat(e.target.value)})} className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 rounded-2xl px-6 py-4 font-black text-sm" />
                      </div>
                      <div>
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-3">Sale Price</label>
                          <input type="number" step="0.01" value={formData.sellPrice === undefined ? '' : formData.sellPrice} onChange={e => setFormData({...formData, sellPrice: parseFloat(e.target.value)})} className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 rounded-2xl px-6 py-4 font-black text-sm" />
                      </div>
                  </div>

                  {state.settings.enableBatching ? (
                      <div className="bg-gray-50 dark:bg-gray-950/50 p-6 rounded-3xl border border-gray-100 dark:border-gray-800">
                          <h3 className="text-xs font-black uppercase tracking-widest mb-6 flex items-center gap-2"><Layers size={14} className="text-indigo-600" /> Batch Management</h3>
                          
                          {/* Mini Form for Batch */}
                          <div className="grid grid-cols-12 gap-3 mb-6 items-end">
                              <div className="col-span-3">
                                  <label className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1 block">Batch #</label>
                                  <input type="text" value={batchForm.batchNumber || ''} onChange={e => setBatchForm({...batchForm, batchNumber: e.target.value})} className="w-full p-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-xs font-bold" placeholder="B-001" />
                              </div>
                              <div className="col-span-2">
                                  <label className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1 block">Qty</label>
                                  <input type="number" value={batchForm.quantity || ''} onChange={e => setBatchForm({...batchForm, quantity: parseFloat(e.target.value)})} className="w-full p-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-xs font-bold" />
                              </div>
                              <div className="col-span-3">
                                  <label className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1 block">Expiry</label>
                                  <input type="date" value={batchForm.expiryDate || ''} onChange={e => setBatchForm({...batchForm, expiryDate: e.target.value})} className="w-full p-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-xs font-bold" />
                              </div>
                              <div className="col-span-3">
                                  <label className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1 block">Warehouse</label>
                                  <select value={batchForm.warehouseId || ''} onChange={e => setBatchForm({...batchForm, warehouseId: e.target.value})} className="w-full p-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-xs font-bold">
                                      <option value="">-- Select --</option>
                                      {state.warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                                  </select>
                              </div>
                              <div className="col-span-1">
                                  <button type="button" onClick={handleAddBatch} className="w-full p-3 bg-indigo-600 rounded-xl text-white flex items-center justify-center hover:bg-indigo-700"><Plus size={16} /></button>
                              </div>
                          </div>

                          {/* Batch List */}
                          <div className="max-h-40 overflow-y-auto custom-scrollbar space-y-2">
                              {productBatches.map(b => {
                                  const whName = state.warehouses.find(w => w.id === b.warehouseId)?.name || 'Unknown WH';
                                  return (
                                      <div key={b.id} className="flex items-center justify-between p-3 bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800">
                                          <div className="flex items-center gap-4">
                                              <span className="text-xs font-black bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-gray-600 dark:text-gray-300">{b.batchNumber}</span>
                                              <span className="text-[10px] font-bold text-gray-400 uppercase">{whName}</span>
                                              {b.expiryDate && <span className="text-[10px] font-bold text-rose-400 flex items-center gap-1"><Calendar size={10} /> {b.expiryDate}</span>}
                                          </div>
                                          <div className="flex items-center gap-4">
                                              <span className="text-sm font-black">{b.quantity}</span>
                                              <button type="button" onClick={() => removeBatch(b.id)} className="text-gray-300 hover:text-rose-500"><Trash2 size={14} /></button>
                                          </div>
                                      </div>
                                  );
                              })}
                              {productBatches.length === 0 && <div className="text-center py-4 text-xs text-gray-400 font-bold uppercase tracking-widest opacity-50">No batches added</div>}
                          </div>
                          
                          <div className="mt-4 pt-4 border-t border-dashed border-gray-200 dark:border-gray-700 flex justify-between items-center">
                              <span className="text-xs font-black uppercase tracking-widest text-gray-500">Total Calculated Stock</span>
                              <span className="text-xl font-black text-indigo-600 tabular-nums">{productBatches.reduce((acc, b) => acc + b.quantity, 0)}</span>
                          </div>
                      </div>
                  ) : (
                      <div className="grid grid-cols-2 gap-6">
                          <div>
                              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-3">Current Stock</label>
                              <input type="number" value={formData.stock === undefined ? '' : formData.stock} onChange={e => setFormData({...formData, stock: parseFloat(e.target.value)})} className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 rounded-2xl px-6 py-4 font-black text-sm" />
                          </div>
                      </div>
                  )}
              </div>
              <div className="p-10 border-t border-gray-50 dark:border-gray-800 bg-gray-50/20 flex justify-end gap-4 shrink-0">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-8 py-4 font-black text-[10px] uppercase tracking-widest text-gray-400 hover:text-rose-600 transition-colors">Discard</button>
                  <button type="submit" className="px-12 py-4 bg-gray-950 dark:bg-white text-white dark:text-gray-950 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl active:scale-95 transition-all">Save Product</button>
              </div>
          </form>
        </div>
      )}
    </div>
  );
};
