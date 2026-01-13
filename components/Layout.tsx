
import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Package,
  Users,
  FileText,
  Settings,
  Menu,
  X,
  BrainCircuit,
  Moon,
  Sun,
  History,
  Wallet,
  ArrowLeftRight,
  BarChartBig,
  BookOpen,
  LogOut,
  ChevronRight,
  Keyboard,
  HelpCircle,
  ClipboardList,
  Search,
  Zap
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppStore } from '../contexts/AppContext';
import { CurrencySymbols } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { state, dispatch } = useAppStore();
  const location = useLocation();
  const navigate = useNavigate();
  const activeTab = location.pathname.substring(1) || 'dashboard'; // Remove leading slash

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showCommandCenter, setShowCommandCenter] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'billing', label: 'Billing', icon: FileText },
    { id: 'orders', label: 'Orders', icon: ClipboardList },
    { id: 'cashbook', label: 'Cashbook', icon: BookOpen },
    { id: 'reports', label: 'Reports', icon: BarChartBig },
    { id: 'payments', label: 'Payments', icon: ArrowLeftRight },
    { id: 'expenses', label: 'Expenses', icon: Wallet },
    { id: 'invoices', label: 'History', icon: History },
    { id: 'inventory', label: 'Inventory', icon: Package },
    { id: 'parties', label: 'Parties', icon: Users },
    { id: 'ai-insights', label: 'AI Help', icon: BrainCircuit },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const currencySymbol = CurrencySymbols[state.settings.currency];
  const isDark = state.settings.theme === 'dark';

  const toggleTheme = () => {
    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: { theme: isDark ? 'light' : 'dark' }
    });
  };

  useEffect(() => {
    const handleGlobalKeys = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowCommandCenter(true);
      }
    };
    window.addEventListener('keydown', handleGlobalKeys);
    return () => window.removeEventListener('keydown', handleGlobalKeys);
  }, []);

  const handleLogout = () => {
    if (window.confirm("End current session?")) {
      dispatch({ type: 'LOGOUT' });
    }
  };

  const filteredItems = menuItems.filter(i => i.label.toLowerCase().includes(globalSearch.toLowerCase()));

  return (
    <div className="flex h-screen bg-[#F8FAFC] dark:bg-black overflow-hidden transition-colors duration-500 font-sans">
      {/* Sidebar */}
      <aside
        className={`
          print:hidden
          fixed inset-y-0 left-0 z-[60] 
          ${isCollapsed ? 'md:w-[6.5rem]' : 'md:w-72 lg:w-80'} w-72
          bg-white dark:bg-gray-950 
          border-r border-gray-100 dark:border-gray-900 
          transform transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1)
          shadow-2xl shadow-gray-200/50 dark:shadow-none
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
          md:relative md:translate-x-0
        `}
      >
        <div className={`h-24 flex items-center ${isCollapsed ? 'justify-center px-2' : 'justify-between px-6 lg:px-10'}`}>
          <div className="flex items-center gap-4 overflow-hidden">
            <div className="w-10 h-10 lg:w-12 lg:h-12 bg-rose-600 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-2xl shrink-0 transition-all duration-500">
              O
            </div>
            <div className={`overflow-hidden transition-all duration-300 ${isCollapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'}`}>
              <span className="block text-lg lg:text-xl font-black tracking-tighter text-gray-900 dark:text-white font-display leading-tight uppercase truncate">
                Organise
              </span>
              <span className="block text-[8px] lg:text-[10px] font-black text-rose-500 uppercase tracking-[0.4em] mt-0.5 truncate">Business OS</span>
            </div>
          </div>
          <button onClick={() => setIsMobileMenuOpen(false)} className={`md:hidden text-gray-400 p-2 hover:bg-gray-50 rounded-xl shrink-0 ${isCollapsed ? 'hidden' : ''}`}>
            <X size={24} />
          </button>
        </div>

        <div className={`flex flex-col h-[calc(100%-6rem)] ${isCollapsed ? 'px-3' : 'px-6'} pb-10 transition-all duration-500`}>
          <nav className="flex-1 space-y-1 lg:space-y-2 overflow-y-auto custom-scrollbar pr-2 mt-4">
            {menuItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    navigate(`/${item.id}`);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`
                    w-full flex items-center ${isCollapsed ? 'justify-center px-0' : 'px-4 lg:px-6'} py-3 lg:py-4 text-[10px] lg:text-xs font-black uppercase tracking-widest rounded-2xl transition-all duration-300 group
                    ${isActive
                      ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-xl'
                      : 'text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900 hover:text-gray-700 dark:hover:text-gray-200'}
                  `}
                  title={isCollapsed ? item.label : undefined}
                >
                  <item.icon
                    className={`${isCollapsed ? 'mr-0' : 'mr-3 lg:mr-4'} h-5 w-5 lg:h-6 lg:w-6 shrink-0 transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`}
                    strokeWidth={isActive ? 3 : 2}
                  />
                  <span className={`truncate transition-all duration-300 ${isCollapsed ? 'w-0 opacity-0 hidden' : 'w-auto opacity-100 block'}`}>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-8 pt-8 border-t border-gray-50 dark:border-gray-900 shrink-0">
            <div className={`rounded-3xl bg-gray-50/50 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-900 overflow-hidden transition-all duration-500 ${isCollapsed ? 'p-2' : 'p-4'}`}>
              <div className={`flex items-center gap-4 ${isCollapsed ? 'justify-center p-0' : 'p-2'}`}>
                <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-2xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white flex items-center justify-center font-black shadow-sm border border-gray-100 dark:border-gray-800 shrink-0">
                  {state.user?.name.charAt(0).toUpperCase()}
                </div>
                <div className={`overflow-hidden transition-all duration-300 ${isCollapsed ? 'w-0 opacity-0 hidden' : 'w-auto opacity-100 block'}`}>
                  <p className="text-xs lg:text-sm font-black text-gray-900 dark:text-white truncate uppercase tracking-tight">{state.user?.name}</p>
                  <p className="text-[8px] lg:text-[10px] font-bold text-gray-400 truncate uppercase tracking-widest">{state.settings.businessName}</p>
                </div>
              </div>
              <button onClick={handleLogout} className={`w-full mt-4 py-2 lg:py-3 text-[9px] lg:text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-rose-600 flex items-center justify-center gap-2 transition-colors ${isCollapsed ? 'hidden' : ''}`}>
                <LogOut size={14} /> End Session
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Framework */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#F8FAFC] dark:bg-black transition-colors duration-500">
        <header className="print:hidden sticky top-0 z-40 bg-white/60 dark:bg-black/60 backdrop-blur-3xl border-b border-gray-100 dark:border-gray-900 px-6 lg:px-10 h-24 flex items-center justify-between">
          <div className="flex items-center gap-4 lg:gap-8 flex-1 overflow-hidden">
            <button
              onClick={() => window.innerWidth < 768 ? setIsMobileMenuOpen(true) : setIsCollapsed(!isCollapsed)}
              className="p-3 bg-gray-50 dark:bg-gray-900 rounded-2xl text-gray-400 shrink-0 hover:text-indigo-600 transition-colors"
            >
              <Menu size={24} />
            </button>

            <button
              onClick={() => setShowCommandCenter(true)}
              className="hidden lg:flex items-center gap-4 px-6 py-3 bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-900 rounded-2xl text-gray-400 hover:border-indigo-500/30 transition-all w-full max-w-xs group shadow-inner"
            >
              <Search size={18} className="shrink-0" />
              <span className="text-xs font-bold uppercase tracking-widest truncate">Jump to...</span>
              <kbd className="ml-auto px-2 py-1 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-lg text-[10px] font-black opacity-40 shrink-0">Ctrl K</kbd>
            </button>
          </div>

          <div className="flex items-center gap-4 lg:gap-6 shrink-0">
            <div className="hidden sm:flex items-center px-4 lg:px-6 py-3 bg-gray-50 dark:bg-gray-950 rounded-2xl border border-gray-100 dark:border-gray-900 shadow-inner">
              <span className="text-[9px] lg:text-[10px] font-black text-gray-400 mr-3 lg:mr-4 uppercase tracking-[0.2em] whitespace-nowrap">Currency</span>
              <span className="text-xs lg:text-sm font-black text-gray-900 dark:text-white uppercase whitespace-nowrap">{state.settings.currency} {currencySymbol}</span>
            </div>
            <button onClick={toggleTheme} className="w-10 h-10 lg:w-12 lg:h-12 flex items-center justify-center rounded-2xl bg-white dark:bg-gray-950 border border-gray-100 dark:border-gray-900 text-gray-400 hover:text-indigo-600 transition-all shadow-sm">
              {isDark ? <Sun size={20} className="text-yellow-400" /> : <Moon size={20} className="text-indigo-600" />}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 lg:p-10 custom-scrollbar">
          <div className="max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-6 duration-700 print:animate-none pb-20">
            {children}
          </div>
        </main>
      </div>

      {/* Command Center Overlay */}
      {showCommandCenter && (
        <div className="fixed inset-0 z-[100] bg-gray-950/80 backdrop-blur-xl flex items-start justify-center p-8 pt-24 animate-fade-in" onClick={() => setShowCommandCenter(false)}>
          <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] shadow-2xl max-w-2xl w-full border border-gray-100 dark:border-gray-800 animate-scale-in overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="p-8 border-b border-gray-50 dark:border-gray-800 flex items-center gap-6">
              <Search className="text-indigo-600 shrink-0" size={32} />
              <input
                autoFocus
                type="text"
                placeholder="Search menu, products, customers..."
                className="bg-transparent border-none outline-none text-xl lg:text-2xl font-black text-gray-900 dark:text-white w-full placeholder-gray-300"
                value={globalSearch}
                onChange={e => setGlobalSearch(e.target.value)}
                onKeyDown={e => e.key === 'Escape' && setShowCommandCenter(false)}
              />
              <button onClick={() => setShowCommandCenter(false)} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-400 shrink-0"><X size={20} /></button>
            </div>
            <div className="p-4 max-h-[60vh] overflow-y-auto custom-scrollbar">
              <div className="px-6 py-2 mb-2"><p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Quick Access</p></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {filteredItems.map(item => (
                  <button
                    key={item.id}
                    onClick={() => { navigate(`/${item.id}`); setShowCommandCenter(false); }}
                    className="flex items-center gap-4 p-4 rounded-3xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-all text-left group overflow-hidden"
                  >
                    <div className="p-3 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 transition-all shrink-0"><item.icon size={20} /></div>
                    <span className="text-sm font-black text-gray-700 dark:text-gray-300 uppercase tracking-tight truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
