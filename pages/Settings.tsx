
import React, { useRef, useState } from 'react';
import { useAppStore, STORAGE_KEY } from '../contexts/AppContext';
import { Currency, AppState, CurrencySymbols } from '../types';
import { 
  Download, Upload, Settings as SettingsIcon, Save, RefreshCw, 
  Trash2, AlertOctagon, Award, FileText, Truck, 
  Box, CalendarClock, Globe, Building, ChevronDown, 
  ShieldAlert, Database, Zap, X, CheckCircle2, Package, Layers
} from 'lucide-react';

export const Settings: React.FC = () => {
  const { state, dispatch } = useAppStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const symbol = CurrencySymbols[state.settings.currency];

  const triggerSavePulse = () => {
    setSaveStatus('Saving...');
    setTimeout(() => setSaveStatus('Saved'), 800);
    setTimeout(() => setSaveStatus(null), 2500);
  };

  const handleBackup = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `vault_ledger_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const handleRestore = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (event.target.files && event.target.files.length > 0) {
      fileReader.readAsText(event.target.files[0], "UTF-8");
      fileReader.onload = (e) => {
        try {
          const parsedData = JSON.parse(e.target?.result as string) as AppState;
          if (parsedData.inventory && parsedData.parties) {
             const currentUser = state.user; // Preserve current user
             
             // Inject current user into restored data to prevent lockout
             parsedData.user = currentUser;
             parsedData.isAuthenticated = true;

             dispatch({ type: 'RESTORE_DATA', payload: parsedData });
             alert("Data restored successfully.");
             window.location.reload();
          } else {
             alert("Error: Invalid backup file.");
          }
        } catch (error) {
          alert("Error: Failed to parse file.");
        }
      };
    }
  };

  const handleReset = () => {
    if (window.confirm("Are you sure? This will delete all data permanently.")) {
        dispatch({ type: 'RESET_DATA' });
        localStorage.removeItem(STORAGE_KEY);
        window.location.reload();
    }
  };

  const safeNum = (val: string) => {
      const parsed = parseFloat(val);
      return isNaN(parsed) ? 0 : parsed;
  };

  return (
    <div className="max-w-5xl mx-auto space-y-12 pb-32 animate-fade-in relative">
      {/* Save Status Pulse */}
      {saveStatus && (
          <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[100] animate-slide-up">
              <div className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-6 py-3 rounded-full shadow-2xl flex items-center gap-3 border border-white/10">
                  {saveStatus === 'Saving...' ? <RefreshCw size={16} className="animate-spin" /> : <CheckCircle2 size={16} className="text-emerald-500" />}
                  <span className="text-xs font-black uppercase tracking-widest">{saveStatus}</span>
              </div>
          </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div className="space-y-1">
            <h1 className="text-5xl font-black text-gray-900 dark:text-white uppercase tracking-tighter font-display flex items-center gap-4">
              <SettingsIcon className="text-rose-600 h-10 w-10" /> Settings<span className="text-rose-600">.</span>
            </h1>
            <p className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.4em]">App Configuration</p>
        </div>
        <div className="flex gap-4">
            <button onClick={handleBackup} className="glass-panel p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all flex items-center gap-3 shadow-sm">
                <Download size={20} className="text-indigo-600" />
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">Backup</span>
            </button>
            <button onClick={() => fileInputRef.current?.click()} className="glass-panel p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all flex items-center gap-3 shadow-sm">
                <Upload size={20} className="text-emerald-600" />
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">Restore</span>
                <input type="file" accept=".json" ref={fileInputRef} className="hidden" onChange={handleRestore} />
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-10">
              <div className="glass-panel p-10 space-y-10 border-white/60 shadow-premium">
                  <div className="flex items-center gap-6">
                      <div className="w-14 h-14 bg-gray-950 text-white rounded-2xl flex items-center justify-center"><Building size={28} /></div>
                      <div className="space-y-1">
                        <h2 className="text-2xl font-black text-gray-900 dark:text-white uppercase tracking-tight">Business Info</h2>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Company Details</p>
                      </div>
                  </div>

                  <div className="space-y-8">
                      <div className="space-y-3">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Business Name</label>
                          <input 
                            type="text" 
                            value={state.settings.businessName} 
                            onChange={(e) => { dispatch({ type: 'UPDATE_SETTINGS', payload: { businessName: e.target.value } }); triggerSavePulse(); }} 
                            className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl px-6 py-4 font-black text-sm outline-none focus:ring-4 focus:ring-rose-500/5 transition-all shadow-inner"
                          />
                      </div>
                      <div className="space-y-3">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Address</label>
                          <textarea 
                            value={state.settings.businessAddress} 
                            onChange={(e) => { dispatch({ type: 'UPDATE_SETTINGS', payload: { businessAddress: e.target.value } }); triggerSavePulse(); }} 
                            rows={3} 
                            className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl px-6 py-4 font-black text-sm outline-none focus:ring-4 focus:ring-rose-500/5 transition-all shadow-inner"
                          />
                      </div>
                  </div>
              </div>

              {/* Inventory Config */}
              <div className="glass-panel p-10 space-y-10 border-indigo-50 dark:border-indigo-900/30">
                  <div className="flex items-center gap-6">
                      <div className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-600/20"><Package size={28} /></div>
                      <div className="space-y-1">
                        <h2 className="text-2xl font-black text-gray-900 dark:text-white uppercase tracking-tight">Inventory Config</h2>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Advanced Stock Control</p>
                      </div>
                  </div>

                  <div className="space-y-4">
                      {/* Toggle Warehousing */}
                      <div className="p-6 bg-indigo-50/10 border border-indigo-100 dark:border-indigo-900/40 rounded-3xl flex items-center justify-between">
                          <div className="flex items-center gap-5">
                              <Building size={24} className="text-indigo-600" />
                              <div>
                                  <p className="text-sm font-black uppercase">Multi-Warehousing</p>
                                  <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Manage stock across locations</p>
                              </div>
                          </div>
                          <button 
                              onClick={() => { dispatch({ type: 'UPDATE_SETTINGS', payload: { enableWarehousing: !state.settings.enableWarehousing } }); triggerSavePulse(); }}
                              className={`w-12 h-6 rounded-full transition-all relative ${state.settings.enableWarehousing ? 'bg-indigo-600' : 'bg-gray-200 dark:bg-gray-800'}`}
                          >
                              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${state.settings.enableWarehousing ? 'right-1' : 'left-1'}`} />
                          </button>
                      </div>

                      {/* Toggle Batching */}
                      <div className="p-6 bg-indigo-50/10 border border-indigo-100 dark:border-indigo-900/40 rounded-3xl flex items-center justify-between">
                          <div className="flex items-center gap-5">
                              <Layers size={24} className="text-indigo-600" />
                              <div>
                                  <p className="text-sm font-black uppercase">Batch Tracking</p>
                                  <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Track Expiry & Batches</p>
                              </div>
                          </div>
                          <button 
                              onClick={() => { dispatch({ type: 'UPDATE_SETTINGS', payload: { enableBatching: !state.settings.enableBatching } }); triggerSavePulse(); }}
                              className={`w-12 h-6 rounded-full transition-all relative ${state.settings.enableBatching ? 'bg-indigo-600' : 'bg-gray-200 dark:bg-gray-800'}`}
                          >
                              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${state.settings.enableBatching ? 'right-1' : 'left-1'}`} />
                          </button>
                      </div>
                  </div>
              </div>

              {/* Taxation */}
              <div className="glass-panel p-10 space-y-10 border-indigo-50 dark:border-indigo-900/30">
                  <div className="flex items-center gap-6">
                      <div className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-600/20"><ShieldAlert size={28} /></div>
                      <div className="space-y-1">
                        <h2 className="text-2xl font-black text-gray-900 dark:text-white uppercase tracking-tight">Taxes</h2>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Tax Settings</p>
                      </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-3">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Tax Name (e.g. GST/VAT)</label>
                          <input 
                            type="text" 
                            value={state.settings.taxName} 
                            onChange={(e) => { dispatch({ type: 'UPDATE_SETTINGS', payload: { taxName: e.target.value } }); triggerSavePulse(); }} 
                            className="w-full bg-white dark:bg-gray-950 border border-gray-100 dark:border-gray-800 rounded-2xl px-6 py-4 font-black uppercase text-sm"
                          />
                      </div>
                      <div className="space-y-3">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Tax ID / GSTIN</label>
                          <input 
                            type="text" 
                            value={state.settings.taxation?.gstin || ''} 
                            onChange={(e) => { dispatch({ type: 'UPDATE_SETTINGS', payload: { taxation: { ...state.settings.taxation, gstin: e.target.value.toUpperCase() } } }); triggerSavePulse(); }} 
                            placeholder="Enter Tax ID..."
                            className="w-full bg-white dark:bg-gray-950 border border-gray-100 dark:border-gray-800 rounded-2xl px-6 py-4 font-black uppercase text-sm text-indigo-600"
                          />
                      </div>
                  </div>

                  <div className="p-6 bg-indigo-50/10 border border-indigo-100 dark:border-indigo-900/40 rounded-3xl flex items-center justify-between">
                      <div className="flex items-center gap-5">
                        <Truck size={24} className="text-indigo-600" />
                        <div>
                           <p className="text-sm font-black uppercase">Transport Details</p>
                           <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Enable E-Way Bill / Delivery Note</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => { dispatch({ type: 'UPDATE_SETTINGS', payload: { taxation: { ...state.settings.taxation, enableEwayBill: !state.settings.taxation.enableEwayBill } }}); triggerSavePulse(); }}
                        className={`w-12 h-6 rounded-full transition-all relative ${state.settings.taxation.enableEwayBill ? 'bg-indigo-600' : 'bg-gray-200 dark:bg-gray-800'}`}
                      >
                         <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${state.settings.taxation.enableEwayBill ? 'right-1' : 'left-1'}`} />
                      </button>
                  </div>
              </div>
          </div>

          <div className="space-y-10">
              <div className="glass-panel p-8 space-y-8">
                   <div className="flex items-center gap-4"><Globe className="text-gray-400" size={24} /><h3 className="text-sm font-black uppercase tracking-[0.2em] text-gray-500">Currency</h3></div>
                   <div className="space-y-6">
                        <div className="space-y-3">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Select Country</label>
                            <div className="relative">
                                <select 
                                    value={state.settings.currency}
                                    onChange={(e) => { dispatch({ type: 'UPDATE_SETTINGS', payload: { currency: e.target.value as Currency } }); triggerSavePulse(); }}
                                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl px-6 py-4 font-black text-sm appearance-none outline-none shadow-inner cursor-pointer"
                                >
                                    {Object.values(Currency).map(c => <option key={c} value={c}>{c} ({CurrencySymbols[c]})</option>)}
                                </select>
                                <ChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
                            </div>
                        </div>
                   </div>
              </div>

              <div className="glass-panel p-8 space-y-6">
                   <div className="flex items-center gap-4"><Award className="text-amber-500" size={24} /><h3 className="text-sm font-black uppercase tracking-[0.2em] text-gray-500">Loyalty Points</h3></div>
                   <div className="space-y-5">
                       <div className="flex items-center justify-between p-4 bg-amber-50/10 rounded-2xl border border-amber-100/50">
                           <span className="text-xs font-black uppercase tracking-tight">Enable Feature</span>
                           <button onClick={() => { dispatch({ type: 'UPDATE_SETTINGS', payload: { loyaltyProgram: { ...state.settings.loyaltyProgram, enabled: !state.settings.loyaltyProgram.enabled }}}); triggerSavePulse(); }} className={`w-10 h-5 rounded-full transition-all relative ${state.settings.loyaltyProgram.enabled ? 'bg-amber-500' : 'bg-gray-200'}`}><div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${state.settings.loyaltyProgram.enabled ? 'right-1' : 'left-1'}`} /></button>
                       </div>
                       <div className={`space-y-3 transition-all ${state.settings.loyaltyProgram.enabled ? 'opacity-100' : 'opacity-30 pointer-events-none'}`}>
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Points Per {symbol}100</label>
                            <input 
                                type="number" 
                                value={state.settings.loyaltyProgram.rate}
                                onChange={(e) => { dispatch({ type: 'UPDATE_SETTINGS', payload: { loyaltyProgram: { ...state.settings.loyaltyProgram, rate: safeNum(e.target.value) } } }); triggerSavePulse(); }}
                                className="w-full bg-white dark:bg-gray-950 border border-gray-100 dark:border-gray-800 rounded-xl px-6 py-3 font-black text-sm shadow-inner"
                            />
                       </div>
                   </div>
              </div>

              <div className="bg-rose-50/30 dark:bg-rose-900/10 border-2 border-rose-100 dark:border-rose-900/30 p-8 rounded-[2.5rem] space-y-6">
                  <div className="flex items-center gap-4"><AlertOctagon className="text-rose-600" size={24} /><h3 className="text-xs font-black text-rose-700 dark:text-rose-400 uppercase tracking-[0.2em]">Danger Zone</h3></div>
                  <p className="text-[10px] font-bold text-gray-600 dark:text-gray-400 leading-relaxed uppercase">Delete all data and reset app.</p>
                  <button onClick={handleReset} className="w-full bg-white dark:bg-gray-950 text-rose-600 border border-rose-200 dark:border-rose-800 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-rose-600/5 hover:bg-rose-600 hover:text-white transition-all active:scale-95">Reset All Data</button>
              </div>
          </div>
      </div>
    </div>
  );
};
