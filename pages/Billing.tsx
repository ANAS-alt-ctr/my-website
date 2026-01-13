
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useAppStore } from '../contexts/AppContext';
import { CartItem, InventoryItem, Invoice, Party, PaymentMethods } from '../types';
import { 
  Plus, Trash, Calculator, ShoppingCart, Search, X, User, Minus, 
  ChevronRight, Package, RefreshCw, UserPlus, Banknote, 
  RotateCcw, History, Trash2, HandCoins, Star, CheckCircle2, 
  UserCheck, ShieldCheck, Truck, MapPin, ClipboardList, Info, Zap, Loader2, ArrowRight, Percent, MessageSquare, ScanBarcode, QrCode
} from 'lucide-react';
import { CurrencySymbols } from '../types';
import { InvoicePreview } from '../components/InvoicePreview';
import { useScanDebouncer } from '../hooks/useScanDebouncer';
import { usePhysicalScanner } from '../hooks/usePhysicalScanner';
import { CameraScanner } from '../components/CameraScanner';

export const Billing: React.FC = () => {
  const { state, dispatch } = useAppStore();
  const symbol = CurrencySymbols[state.settings.currency] || '$';
  
  const DRAFT_KEY = 'organise_karo_terminal_v8';

  const safeNum = (val: any) => {
      const n = parseFloat(val);
      return isNaN(n) ? 0 : n;
  };

  const getInitialDraft = () => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) { }
    return null;
  };

  const draft = getInitialDraft();

  const availablePaymentMethods = PaymentMethods[state.settings.currency] || PaymentMethods.USD;
  
  // Ensure default is valid for current currency
  const initialPaymentMethod = draft?.paymentMethod && availablePaymentMethods.includes(draft.paymentMethod) 
    ? draft.paymentMethod 
    : availablePaymentMethods[0];

  const [selectedPartyId, setSelectedPartyId] = useState(draft?.partyId || '');
  const [cart, setCart] = useState<CartItem[]>(draft?.cart || []);
  const [paymentMethod, setPaymentMethod] = useState<string>(initialPaymentMethod);
  const [isPaid, setIsPaid] = useState(draft?.isPaid !== undefined ? draft.isPaid : true);
  const [invoiceNote, setInvoiceNote] = useState(draft?.invoiceNote || ''); 
  
  // Return Reason State
  const [returnReason, setReturnReason] = useState(draft?.returnReason || '');

  const [transportDetails, setTransportDetails] = useState(draft?.transportDetails || { transporterName: '', vehicleNumber: '', distance: 0, mode: 'Road' });
  const [ewayBillNo, setEwayBillNo] = useState(draft?.ewayBillNo || '');

  const [isReturnMode, setIsReturnMode] = useState(draft?.isReturnMode || false);
  const [redeemPoints, setRedeemPoints] = useState<number>(0);
  const [showInvoicePreview, setShowInvoicePreview] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Scanner State
  const [showCameraScanner, setShowCameraScanner] = useState(false);

  // Quick Add Party State
  const [isAddPartyModalOpen, setIsAddPartyModalOpen] = useState(false);
  const [newPartyForm, setNewPartyForm] = useState({ name: '', phone: '' });

  // Return Mode Search State
  const [returnSearchTerm, setReturnSearchTerm] = useState('');
  const [foundInvoice, setFoundInvoice] = useState<Invoice | null>(null);

  // Global Discount State (for UI input only, applies to items)
  const [globalDiscountInput, setGlobalDiscountInput] = useState('');

  const searchInputRef = useRef<HTMLInputElement>(null);
  const selectedParty = state.parties.find(p => p.id === selectedPartyId);
  
  const [invoiceDate, setInvoiceDate] = useState(() => draft?.date || new Date().toISOString().split('T')[0]);

  // Safe access to settings with robust fallbacks
  const loyaltySettings = state.settings.loyaltyProgram || { enabled: false, rate: 100, redemptionRate: 1 };
  const taxSettings = state.settings.taxation || { gstin: '', enableEwayBill: false, enableEinvoice: false };

  // --- SCANNER INTEGRATION START ---
  const handleScan = (code: string) => {
      const scannedItem = state.inventory.find(i => i.barcode === code);
      if (scannedItem) {
          addToCart(scannedItem);
          // Optional: Visual feedback or toast here
          setProductSearchTerm(''); 
          setIsProductDropdownOpen(false);
      } else {
          alert(`Product with barcode "${code}" not found.`);
      }
  };

  const { processScan } = useScanDebouncer({ onScan: handleScan, debounceTime: 500 });
  
  usePhysicalScanner({ 
      onScan: processScan,
      isEnabled: !isAddPartyModalOpen && !showInvoicePreview // Disable when modals are open
  });
  // --- SCANNER INTEGRATION END ---

  // Update payment method if currency changes and current method is invalid
  useEffect(() => {
      if (!availablePaymentMethods.includes(paymentMethod)) {
          setPaymentMethod(availablePaymentMethods[0]);
      }
  }, [state.settings.currency, availablePaymentMethods, paymentMethod]);

  useEffect(() => {
      if (state.conversionSource?.type === 'ORDER') {
          const order = state.conversionSource.data;
          setCart(order.items.map(i => ({...i})));
          setSelectedPartyId(order.partyId);
          setInvoiceNote(`Order Conversion: #${order.id.split('-')[1]}`);
          dispatch({ type: 'SET_CONVERSION_SOURCE', payload: undefined });
      }
  }, [state.conversionSource, dispatch]);

  useEffect(() => {
    const draftData = { 
        partyId: selectedPartyId, cart, paymentMethod, isPaid, 
        date: invoiceDate, invoiceNote, isReturnMode, 
        transportDetails, ewayBillNo, returnReason
    };
    if (selectedPartyId || cart.length > 0) localStorage.setItem(DRAFT_KEY, JSON.stringify(draftData));
  }, [selectedPartyId, cart, paymentMethod, isPaid, invoiceDate, isReturnMode, invoiceNote, transportDetails, ewayBillNo, returnReason]);

  // Unified calculation logic to ensure consistency between UI and Saved Data
  const calculateTotals = (currentCart: CartItem[], isReturn: boolean, points: number, redemptionRate: number) => {
    let subTotal = 0, totalTax = 0, totalDiscount = 0;
    
    currentCart.forEach(item => {
      const sellPrice = Number(item.sellPrice) || 0;
      const quantity = Number(item.quantity) || 0;
      const discountPercent = Number(item.discountPercent) || 0;
      const taxPercent = Number(item.taxPercent) || 0;

      const baseTotal = sellPrice * quantity;
      const discountAmount = (baseTotal * discountPercent) / 100;
      const taxableAmount = baseTotal - discountAmount;
      const taxAmount = (taxableAmount * taxPercent) / 100;
      
      subTotal += taxableAmount; 
      totalTax += taxAmount; 
      totalDiscount += discountAmount;
    });

    const loyaltyValue = isReturn ? 0 : Math.min(points * (redemptionRate || 1), subTotal + totalTax);
    
    // Ensure no negative totals (unless return logic dictates, but generally invoice total >= 0)
    // For Returns, we keep positive values representing the refund amount
    const grandTotal = Math.max(0, subTotal + totalTax - loyaltyValue);

    return { subTotal, totalTax, totalDiscount, loyaltyDiscount: loyaltyValue, grandTotal };
  };

  const totals = useMemo(() => {
    return calculateTotals(cart, isReturnMode, redeemPoints, loyaltySettings.redemptionRate);
  }, [cart, isReturnMode, redeemPoints, loyaltySettings.redemptionRate]);

  const toggleReturnMode = () => {
      if (cart.length > 0) {
          if (window.confirm("Switching mode will clear your current cart. Continue?")) {
              setCart([]);
              setIsReturnMode(!isReturnMode);
              setReturnSearchTerm('');
              setFoundInvoice(null);
              setReturnReason('');
          }
      } else {
          setIsReturnMode(!isReturnMode);
          setReturnSearchTerm('');
          setFoundInvoice(null);
          setReturnReason('');
      }
  };

  const handleReturnSearch = (term: string) => {
      setReturnSearchTerm(term);
      if (!term.trim()) {
          setFoundInvoice(null);
          return;
      }
      // Search exact numeric ID match usually, or partial
      const invoice = state.invoices.find(inv => 
          inv.type !== 'RETURN' && // Only search sales invoices for return
          (inv.id.toLowerCase().includes(term.toLowerCase()) || 
           inv.id.split('-')[1]?.includes(term))
      );
      setFoundInvoice(invoice || null);
  };

  const loadReturnItems = (inv: Invoice) => {
      if (window.confirm(`Load items from Invoice #${inv.id.split('-')[1]} for return? This will clear current cart.`)) {
          setCart(inv.items.map(i => ({...i, quantity: i.quantity}))); // Load full quantity initially
          setSelectedPartyId(inv.partyId);
          setInvoiceNote(`Return against Invoice #${inv.id.split('-')[1]}`);
          setReturnSearchTerm('');
          setFoundInvoice(null);
      }
  };

  const addToCart = (item: InventoryItem) => {
    // Check stock before adding
    if (!isReturnMode && item.stock <= 0) {
        alert("Out of stock.");
        return;
    }

    const existing = cart.find(c => c.id === item.id);
    if (existing) {
        if (!isReturnMode && existing.quantity >= item.stock) {
            alert("Max stock reached.");
            return;
        }
        setCart(prev => prev.map(c => c.id === existing.id ? { ...c, quantity: c.quantity + 1 } : c));
    } else {
        setCart(prev => [...prev, { ...item, quantity: 1, discountPercent: 0 }]);
    }
  };

  const updateCartItem = (id: string, field: 'quantity' | 'discountPercent' | 'sellPrice', value: string) => {
    const n = safeNum(value);
    setCart(cart.map(item => {
      if (item.id === id) {
        let val = n;
        if (field === 'quantity') {
             const product = state.inventory.find(i => i.id === id);
             if (product && !isReturnMode && val > product.stock) {
                 val = product.stock; // Cap at max stock
             }
             if (val < 0) val = 0;
        }
        return { ...item, [field]: val };
      }
      return item;
    }));
  };

  const handleGlobalDiscountChange = (val: string) => {
      setGlobalDiscountInput(val);
      const num = parseFloat(val);
      if (!isNaN(num) && num >= 0 && num <= 100) {
          setCart(cart.map(item => ({ ...item, discountPercent: num })));
      } else if (val === '') {
          setCart(cart.map(item => ({ ...item, discountPercent: 0 })));
      }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter' && productSearchTerm) {
          const exactBarcodeMatch = state.inventory.find(i => 
              i.barcode === productSearchTerm
          );
          
          if (exactBarcodeMatch) {
              addToCart(exactBarcodeMatch);
              setProductSearchTerm('');
              setIsProductDropdownOpen(false);
          }
      }
  };

  const filteredInventory = useMemo(() => {
      if (!productSearchTerm) return [];
      return state.inventory.filter(i => 
          i.name.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
          i.barcode?.toLowerCase().includes(productSearchTerm.toLowerCase())
      );
  }, [state.inventory, productSearchTerm]);

  const handleFinalizeInvoice = async () => {
    if (!selectedParty) {
        alert("Please select a customer to proceed.");
        return;
    }
    
    // Filter out 0 quantity items
    const validItems = cart.filter(item => item.quantity > 0);
    
    if (validItems.length === 0) {
        alert("Cart is empty or contains only invalid items.");
        return;
    }

    // Recalculate strictly for submission to avoid any state staleness
    const finalTotals = calculateTotals(validItems, isReturnMode, redeemPoints, loyaltySettings.redemptionRate);

    // Confirmation Dialog
    const confirmMessage = `AUTHORIZED TRANSACTION CONFIRMATION\n\n` +
      `Type: ${isReturnMode ? 'RETURN / REFUND' : 'SALE'}\n` +
      `Customer: ${selectedParty.name}\n` +
      `Total Amount: ${symbol} ${finalTotals.grandTotal.toLocaleString()}\n` +
      `Status: ${isPaid ? (isReturnMode ? 'REFUNDED (Paid Out)' : 'PAID (Received)') : (isReturnMode ? 'CREDIT (On Account)' : 'DUE (On Account)')}\n` +
      `Method: ${paymentMethod}\n\n` +
      `Proceed to generate invoice?`;

    if (!window.confirm(confirmMessage)) return;

    setIsSaving(true);

    // Short delay to allow UI to update state if needed
    await new Promise(resolve => setTimeout(resolve, 100));

    try {
        const invoice: Invoice = {
          id: `INV-${Date.now()}`, 
          type: isReturnMode ? 'RETURN' : 'SALE', 
          date: invoiceDate,
          partyId: selectedParty.id, 
          partyName: selectedParty.name, 
          partyGstin: selectedParty.gstin,
          items: validItems, 
          paymentMethod, 
          isPaid, 
          pointsRedeemed: redeemPoints, 
          loyaltyDiscount: finalTotals.loyaltyDiscount, 
          note: invoiceNote, 
          returnReason: isReturnMode ? returnReason : undefined,
          transportDetails: taxSettings.enableEwayBill ? transportDetails : undefined,
          ewayBillNo: taxSettings.enableEwayBill ? ewayBillNo : undefined,
          subTotal: finalTotals.subTotal,
          totalTax: finalTotals.totalTax,
          totalDiscount: finalTotals.totalDiscount,
          grandTotal: finalTotals.grandTotal
        };
        
        dispatch({ type: 'CREATE_INVOICE', payload: invoice }); 
        localStorage.removeItem(DRAFT_KEY);
        setPreviewInvoice(invoice);
        setShowInvoicePreview(true);
    } catch (error) {
        console.error("Invoice Generation Failed", error);
        alert("An unexpected error occurred while generating the invoice. Please check console.");
    } finally {
        setIsSaving(false);
    }
  };

  const handleNewInvoice = () => { 
    if(window.confirm('Start a fresh invoice? This will clear current form.')) {
        localStorage.removeItem(DRAFT_KEY); 
        
        setCart([]); 
        setSelectedPartyId(''); 
        setInvoiceNote(''); 
        setIsPaid(true); 
        setPaymentMethod(availablePaymentMethods[0]);
        setInvoiceDate(new Date().toISOString().split('T')[0]);

        setIsReturnMode(false);
        setReturnSearchTerm('');
        setFoundInvoice(null);
        setReturnReason('');
        
        setRedeemPoints(0); 
        setGlobalDiscountInput('');
        setProductSearchTerm('');
        setIsProductDropdownOpen(false);

        setEwayBillNo(''); 
        setTransportDetails({ transporterName: '', vehicleNumber: '', distance: 0, mode: 'Road' });

        setShowInvoicePreview(false);
        setPreviewInvoice(null);
        setIsSaving(false);
    }
  };

  const handleAddParty = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newPartyForm.name) return;
      
      const newParty: Party = {
          id: Date.now().toString(),
          name: newPartyForm.name,
          phone: newPartyForm.phone,
          address: '', 
          email: '',
          gstin: '',
          type: 'Customer',
          balance: 0,
          creditLimit: 0,
          loyaltyPoints: 0
      };
      
      dispatch({ type: 'ADD_PARTY', payload: newParty });
      setSelectedPartyId(newParty.id);
      setRedeemPoints(0);
      setIsAddPartyModalOpen(false);
      setNewPartyForm({ name: '', phone: '' });
  };

  if (showInvoicePreview && previewInvoice) {
      const party = state.parties.find(p => p.id === previewInvoice.partyId);
      // Ensure partyDetails is never undefined to prevent crashes in preview if party is missing
      const safePartyDetails = party ? { phone: party.phone, address: party.address, loyaltyPoints: party.loyaltyPoints } : { phone: '', address: '' };
      return <InvoicePreview invoice={previewInvoice} settings={state.settings} partyDetails={safePartyDetails} onBack={() => { setShowInvoicePreview(false); handleNewInvoice(); }} />;
  }

  return (
    <div className="space-y-10 pb-24 max-w-7xl mx-auto animate-fade-in">
      <CameraScanner 
        isScanning={showCameraScanner} 
        onScan={processScan} 
        onClose={() => setShowCameraScanner(false)} 
      />

      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="space-y-1">
              <h1 className="text-4xl md:text-5xl font-black text-gray-900 dark:text-white uppercase tracking-tighter font-display flex items-center gap-4">
                  <ShoppingCart className="text-rose-600 h-10 w-10" /> Billing<span className="text-rose-600">.</span>
              </h1>
              <p className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.4em]">Create & Manage Invoices</p>
          </div>
          <div className="flex flex-wrap gap-4">
              <button onClick={toggleReturnMode} className={`px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border flex items-center gap-3 shadow-sm ${isReturnMode ? 'bg-orange-600 text-white border-orange-600 shadow-orange-600/20' : 'bg-white dark:bg-gray-900 text-gray-500 border-gray-100 dark:border-gray-800 hover:text-orange-600'}`}>
                  <RotateCcw size={16} /> {isReturnMode ? 'Return Mode On' : 'Enable Return'}
              </button>
              <button onClick={handleNewInvoice} className="px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all bg-white dark:bg-gray-900 text-gray-500 border border-gray-100 dark:border-gray-800 flex items-center gap-3 hover:text-rose-600 shadow-sm"><RefreshCw size={16} /> Reset</button>
          </div>
      </div>

      {/* Return Mode Search Panel */}
      {isReturnMode && (
          <div className="glass-panel p-6 border-orange-200 dark:border-orange-900/30 bg-orange-50/10 animate-fade-in">
              <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
                  <div className="relative w-full md:max-w-md group">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-orange-400" size={20} />
                      <input 
                          type="text" 
                          placeholder="Search Original Invoice # (e.g. 172...)" 
                          value={returnSearchTerm}
                          onChange={(e) => handleReturnSearch(e.target.value)}
                          className="w-full pl-12 pr-4 py-3 bg-white dark:bg-gray-900 border border-orange-200 dark:border-orange-900/50 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all shadow-sm outline-none font-medium"
                      />
                  </div>
                  {foundInvoice ? (
                      <div className="flex-1 w-full flex items-center justify-between p-4 bg-white dark:bg-gray-900 rounded-xl border border-orange-100 dark:border-orange-900/30 shadow-sm animate-slide-up">
                          <div>
                              <p className="font-black text-gray-900 dark:text-white text-sm">Invoice #{foundInvoice.id.split('-')[1]}</p>
                              <p className="text-xs text-gray-500 font-bold">{foundInvoice.partyName} â€¢ {new Date(foundInvoice.date).toLocaleDateString()}</p>
                          </div>
                          <button 
                              onClick={() => loadReturnItems(foundInvoice)}
                              className="px-4 py-2 bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300 rounded-lg text-xs font-black uppercase tracking-wider hover:bg-orange-200 transition-colors flex items-center gap-2"
                          >
                              Load Items <ArrowRight size={14} />
                          </button>
                      </div>
                  ) : returnSearchTerm ? (
                      <p className="text-xs font-bold text-gray-400 animate-pulse">Searching...</p>
                  ) : (
                      <p className="text-xs font-bold text-orange-400/60 uppercase tracking-wide">Enter invoice number to load items automatically.</p>
                  )}
              </div>
          </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-10">
          <div className="xl:col-span-8 space-y-8">
              <div className="glass-panel p-8 grid grid-cols-1 md:grid-cols-2 gap-8 border-white/60">
                  <div className="space-y-4">
                      <div className="flex justify-between items-end px-1">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">Select Customer</label>
                          <button onClick={() => setIsAddPartyModalOpen(true)} className="text-[10px] font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1 uppercase tracking-wider transition-colors"><UserPlus size={14} /> New</button>
                      </div>
                      <div className="relative group">
                          <User className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-rose-600 transition-colors" size={20} />
                          <select value={selectedPartyId} onChange={(e) => { setSelectedPartyId(e.target.value); setRedeemPoints(0); }} className="w-full pl-16 pr-8 py-5 bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl font-black text-sm text-gray-900 dark:text-white outline-none focus:ring-4 focus:ring-rose-500/5 transition-all appearance-none shadow-inner">
                              <option value="">-- Choose Customer --</option>
                              {state.parties.filter(p => p.type === 'Customer').map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                          </select>
                      </div>
                  </div>
                  <div className="space-y-4 relative">
                      <div className="flex justify-between items-end px-1">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">Search Product / Barcode</label>
                          <button onClick={() => setShowCameraScanner(true)} className="text-[10px] font-bold text-indigo-500 hover:text-indigo-600 flex items-center gap-1 uppercase tracking-wider transition-colors"><QrCode size={14} /> Scan Camera</button>
                      </div>
                      <div className="relative group">
                          <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-rose-500 transition-colors" size={20} />
                          <input 
                            ref={searchInputRef} 
                            type="text" 
                            placeholder="Type product name or scan..." 
                            value={productSearchTerm} 
                            onChange={(e) => { setProductSearchTerm(e.target.value); setIsProductDropdownOpen(true); }} 
                            onKeyDown={handleSearchKeyDown}
                            className="w-full pl-16 pr-8 py-5 bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl font-black text-sm text-gray-900 dark:text-white outline-none focus:ring-4 focus:ring-rose-500/5 transition-all shadow-inner" 
                          />
                          <ScanBarcode className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-400 opacity-50" size={18} />
                          {isProductDropdownOpen && productSearchTerm && (
                              <div className="absolute top-full left-0 right-0 mt-4 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-[2rem] shadow-premium z-[60] overflow-hidden max-h-96 overflow-y-auto custom-scrollbar animate-scale-in">
                                  {filteredInventory.map(item => (
                                      <button key={item.id} onClick={() => { addToCart(item); setProductSearchTerm(''); setIsProductDropdownOpen(false); }} className={`w-full flex items-center justify-between p-6 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all border-b border-gray-50 dark:border-gray-800 last:border-0 group ${item.stock <= 0 && !isReturnMode ? 'opacity-50 cursor-not-allowed bg-gray-50/50' : ''}`} disabled={item.stock <= 0 && !isReturnMode}>
                                          <div className="text-left flex items-center gap-5">
                                              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${item.stock <= 0 ? 'bg-rose-50 text-rose-400' : 'bg-gray-50 dark:bg-gray-800 text-gray-400 group-hover:text-rose-600'}`}><Package size={22} /></div>
                                              <div>
                                                  <p className="font-black text-sm text-gray-900 dark:text-white uppercase tracking-tight">{item.name}</p>
                                                  <div className="flex items-center gap-2 mt-0.5">
                                                      <span className={`text-[10px] font-bold uppercase tracking-widest ${item.stock <= 0 ? 'text-rose-500' : 'text-gray-400'}`}>Stock: {item.stock} {item.unit} {item.stock <= 0 ? '(Empty)' : ''}</span>
                                                      {item.barcode && <span className="text-[10px] font-bold text-gray-400 flex items-center gap-1"><ScanBarcode size={10}/> {item.barcode}</span>}
                                                  </div>
                                              </div>
                                          </div>
                                          <div className="text-right">
                                              <p className="font-black text-base text-indigo-600">{symbol} {item.sellPrice.toLocaleString()}</p>
                                          </div>
                                      </button>
                                  ))}
                                  {filteredInventory.length === 0 && (
                                      <div className="p-6 text-center text-gray-400 text-sm font-bold">No items found</div>
                                  )}
                              </div>
                          )}
                      </div>
                  </div>
              </div>

              <div className={`glass-panel overflow-hidden border-white/60 min-h-[500px] flex flex-col shadow-premium transition-colors duration-500 ${isReturnMode ? 'border-orange-500/20 shadow-orange-500/5' : ''}`}>
                  <div className={`p-8 border-b border-gray-50 dark:border-gray-800 transition-colors duration-500 flex justify-between items-center ${isReturnMode ? 'bg-orange-50/20 dark:bg-orange-900/10' : 'bg-gray-50/20'}`}>
                      <h3 className="text-xs font-black uppercase tracking-[0.3em] text-gray-400 flex items-center gap-3">
                          <ClipboardList size={18} /> {isReturnMode ? 'Return Cart' : 'Sales Cart'}
                      </h3>
                      <span className={`text-[10px] font-black px-4 py-1.5 rounded-xl uppercase tracking-widest ${isReturnMode ? 'bg-orange-600 text-white' : 'bg-gray-900 dark:bg-white text-white dark:text-gray-900'}`}>{cart.length} Items</span>
                  </div>
                  <div className="flex-1 overflow-x-auto custom-scrollbar">
                      <table className="min-w-full">
                          <thead>
                              <tr className="bg-gray-50/50 dark:bg-gray-950/50 text-[10px] font-black text-gray-400 uppercase tracking-[0.25em]">
                                  <th className="px-10 py-6 text-left">Item</th>
                                  <th className="px-8 py-6 text-center">Qty</th>
                                  <th className="px-8 py-6 text-right">Price</th>
                                  <th className="px-6 py-6 text-center">Disc%</th>
                                  <th className="px-10 py-6 text-right">Total</th>
                                  <th className="px-10 py-6"></th>
                              </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50 dark:divide-gray-900">
                              {cart.map(item => (
                                  <tr key={item.id} className="group hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-all">
                                      <td className="px-10 py-8 whitespace-nowrap">
                                          <div className="flex items-center gap-5">
                                              <div className="w-12 h-12 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 flex items-center justify-center text-gray-400 shadow-sm"><Package size={20} /></div>
                                              <p className="font-black text-sm text-gray-900 dark:text-white uppercase tracking-tight">{item.name}</p>
                                          </div>
                                      </td>
                                      <td className="px-8 py-8 whitespace-nowrap">
                                          <div className="flex items-center justify-center gap-4 bg-gray-50 dark:bg-gray-900 p-2 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-inner">
                                              <button onClick={() => updateCartItem(item.id, 'quantity', (item.quantity - 1).toString())} className="w-10 h-10 rounded-xl bg-white dark:bg-gray-800 flex items-center justify-center text-gray-400 hover:text-rose-600 transition-all shadow-sm active:scale-90"><Minus size={16} /></button>
                                              <input type="number" value={item.quantity === 0 ? '' : item.quantity} onChange={(e) => updateCartItem(item.id, 'quantity', e.target.value)} className="w-14 text-center bg-transparent font-black text-base text-gray-900 dark:text-white outline-none" />
                                              <button onClick={() => updateCartItem(item.id, 'quantity', (item.quantity + 1).toString())} className="w-10 h-10 rounded-xl bg-white dark:bg-gray-800 flex items-center justify-center text-gray-400 hover:text-indigo-600 transition-all shadow-sm active:scale-90"><Plus size={16} /></button>
                                          </div>
                                      </td>
                                      <td className="px-8 py-8 whitespace-nowrap text-right">
                                          <input type="number" value={item.sellPrice === 0 ? '' : item.sellPrice} onChange={(e) => updateCartItem(item.id, 'sellPrice', e.target.value)} className="w-24 text-right bg-transparent font-black text-sm outline-none text-indigo-600 dark:text-indigo-400 focus:bg-white dark:focus:bg-gray-900 px-2 rounded-lg" />
                                      </td>
                                      <td className="px-6 py-8 whitespace-nowrap text-center">
                                          <input 
                                              type="number" 
                                              value={item.discountPercent === 0 ? '' : item.discountPercent} 
                                              onChange={(e) => updateCartItem(item.id, 'discountPercent', e.target.value)} 
                                              className="w-16 text-center bg-transparent font-black text-sm outline-none text-rose-500 focus:bg-white dark:focus:bg-gray-900 px-2 rounded-lg placeholder-gray-300"
                                              placeholder="0"
                                          />
                                      </td>
                                      <td className="px-10 py-8 whitespace-nowrap text-right">
                                          <span className="font-black text-base text-gray-950 dark:text-white tabular-nums">{symbol} {(item.sellPrice * item.quantity * (1 - item.discountPercent / 100)).toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                                      </td>
                                      <td className="px-10 py-8 whitespace-nowrap text-right">
                                          <button onClick={() => setCart(cart.filter(c => c.id !== item.id))} className="p-3 text-gray-200 hover:text-rose-600 transition-all opacity-0 group-hover:opacity-100"><Trash2 size={20} /></button>
                                      </td>
                                  </tr>
                              ))}
                              {cart.length === 0 && (
                                  <tr><td colSpan={6} className="py-40 text-center opacity-30 flex flex-col items-center gap-6"><Package size={64} className="mx-auto text-gray-200 dark:text-gray-800" /><p className="text-sm font-black uppercase tracking-[0.4em]">Cart is Empty</p></td></tr>
                              )}
                          </tbody>
                      </table>
                  </div>
              </div>
          </div>

          <div className="xl:col-span-4 space-y-10">
              <div className="glass-panel p-10 bg-gray-950 dark:bg-black text-white rounded-[3rem] shadow-2xl space-y-10 relative overflow-hidden group border-white/5">
                  <div className="relative z-10 space-y-8">
                      <div className="space-y-5">
                          <div className="flex justify-between items-baseline"><p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.4em]">Subtotal (Gross)</p><p className="text-lg font-black tabular-nums">{symbol} {(totals.subTotal + totals.totalDiscount).toLocaleString()}</p></div>
                          <div className="flex justify-between items-baseline"><p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.4em]">Discount</p><p className="text-lg font-black tabular-nums text-rose-500">-{symbol} {totals.totalDiscount.toLocaleString()}</p></div>
                          <div className="flex justify-between items-center py-2 border-y border-white/10">
                              <p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.4em]">Global Disc.</p>
                              <div className="flex items-center gap-2 bg-white/5 rounded-lg px-2 py-1">
                                  <Percent size={12} className="text-gray-400" />
                                  <input 
                                      type="number" 
                                      placeholder="0"
                                      value={globalDiscountInput}
                                      onChange={(e) => handleGlobalDiscountChange(e.target.value)}
                                      className="w-12 bg-transparent text-right font-black text-sm outline-none text-white placeholder-gray-600"
                                  />
                              </div>
                          </div>
                          <div className="flex justify-between items-baseline"><p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.4em]">Tax</p><p className="text-lg font-black tabular-nums">+{symbol} {totals.totalTax.toLocaleString()}</p></div>
                      </div>
                      
                      <div className="pt-6 border-t border-white/10">
                          <div className="flex flex-col gap-5 overflow-hidden">
                              <p className="text-[10px] font-black text-rose-500 uppercase tracking-[0.6em]">Grand Total {isReturnMode && '(Refund)'}</p>
                              <div className="flex flex-wrap items-baseline gap-x-4 min-w-0">
                                  <span className="text-2xl sm:text-3xl font-black text-white/30 shrink-0 leading-none">{symbol}</span>
                                  <span className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tighter leading-none tabular-nums break-all">
                                      {totals.grandTotal.toLocaleString(undefined, {minimumFractionDigits: 2})}
                                  </span>
                              </div>
                          </div>
                      </div>

                      <div className="pt-10 space-y-6">
                           {/* Payment Status Toggle */}
                           <div className="space-y-4">
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Transaction Status</p>
                                <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10">
                                    <button 
                                        onClick={() => setIsPaid(true)} 
                                        className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${isPaid ? 'bg-emerald-500 text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}
                                    >
                                        {isReturnMode ? 'Refund Paid' : 'Received / Paid'}
                                    </button>
                                    <button 
                                        onClick={() => setIsPaid(false)} 
                                        className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${!isPaid ? 'bg-amber-500 text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}
                                    >
                                        {isReturnMode ? 'Credit Note' : 'Credit / Due'}
                                    </button>
                                </div>
                           </div>

                           <div className="space-y-4">
                               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Payment Method</p>
                               <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                   {availablePaymentMethods.map(method => (
                                       <button 
                                          key={method}
                                          onClick={() => setPaymentMethod(method)} 
                                          className={`px-4 py-3 rounded-xl border-2 text-[10px] font-black uppercase tracking-widest transition-all ${paymentMethod === method ? 'bg-white text-gray-950 border-white shadow-xl scale-105' : 'bg-white/5 border-white/10 text-gray-500 hover:bg-white/10 hover:border-white/20'}`}
                                       >
                                           {method}
                                       </button>
                                   ))}
                               </div>
                           </div>
                           
                           <button onClick={handleFinalizeInvoice} disabled={isSaving} className="w-full mt-6 bg-rose-600 hover:bg-rose-700 text-white py-8 rounded-[2.5rem] font-black text-base uppercase tracking-[0.5em] shadow-2xl shadow-rose-600/30 transition-all hover:-translate-y-1 active:scale-[0.98] flex items-center justify-center gap-5 group disabled:opacity-70 disabled:cursor-not-allowed">
                               {isSaving ? (
                                   <Loader2 size={24} className="animate-spin" />
                               ) : (
                                   <>Save {isReturnMode ? 'Return' : 'Invoice'} <ChevronRight size={22} strokeWidth={4} className="group-hover:translate-x-1 transition-transform" /></>
                               )}
                           </button>
                      </div>
                  </div>
              </div>

              <div className="glass-panel p-10 space-y-10 border-white/60">
                   {loyaltySettings.enabled && !isReturnMode && (
                     <div className="space-y-6">
                          <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest flex items-center gap-3 ml-1"><Star size={16} className="text-amber-500 fill-amber-500" /> Loyalty Points</label>
                          <div className="flex items-center gap-6 bg-gray-50 dark:bg-gray-950 p-6 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-inner">
                               <div className="flex-1 overflow-hidden"><p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Available Points</p><p className="text-2xl font-black text-gray-900 dark:text-white tabular-nums truncate">{selectedParty?.loyaltyPoints || 0}</p></div>
                               <input type="number" placeholder="0" value={redeemPoints === 0 ? '' : redeemPoints} onChange={(e) => setRedeemPoints(Math.max(0, safeNum(e.target.value)))} className="w-28 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 px-5 py-3 rounded-2xl text-center font-black text-sm text-amber-600 outline-none" />
                          </div>
                     </div>
                   )}

                   {taxSettings.enableEwayBill && (
                      <div className="space-y-6">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-3 ml-1"><Truck size={16} /> Transport Details</label>
                          <div className="bg-gray-50 dark:bg-gray-950 p-6 rounded-3xl border border-gray-100 dark:border-gray-800 space-y-4">
                              <input type="text" placeholder="E-Way Bill No." value={ewayBillNo} onChange={(e) => setEwayBillNo(e.target.value)} className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 text-xs font-bold outline-none" />
                              <input type="text" placeholder="Transporter Name" value={transportDetails.transporterName} onChange={(e) => setTransportDetails({...transportDetails, transporterName: e.target.value})} className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 text-xs font-bold outline-none" />
                              <div className="grid grid-cols-2 gap-4">
                                  <input type="text" placeholder="Vehicle No." value={transportDetails.vehicleNumber} onChange={(e) => setTransportDetails({...transportDetails, vehicleNumber: e.target.value})} className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 text-xs font-bold outline-none" />
                                  <input type="number" placeholder="Distance (KM)" value={transportDetails.distance || ''} onChange={(e) => setTransportDetails({...transportDetails, distance: safeNum(e.target.value)})} className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 text-xs font-bold outline-none" />
                              </div>
                          </div>
                      </div>
                   )}

                   {/* Return Reason Field (Only in Return Mode) */}
                   {isReturnMode && (
                       <div className="space-y-6 animate-fade-in">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block ml-1 flex items-center gap-2"><MessageSquare size={14} className="text-orange-500" /> Return Reason</label>
                            <input 
                                type="text" 
                                placeholder="Reason for return (e.g. Defective, Wrong Item)..." 
                                value={returnReason} 
                                onChange={(e) => setReturnReason(e.target.value)} 
                                className="w-full bg-orange-50/50 dark:bg-orange-900/10 border border-orange-200 dark:border-orange-800/50 rounded-2xl px-6 py-4 font-bold text-sm text-gray-900 dark:text-white outline-none focus:ring-4 focus:ring-orange-500/20 transition-all shadow-inner placeholder-orange-300" 
                            />
                       </div>
                   )}

                   <div className="space-y-6">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block ml-1">Invoice Note</label>
                        <textarea rows={4} placeholder="Add a note..." value={invoiceNote} onChange={(e) => setInvoiceNote(e.target.value)} className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 rounded-[2rem] p-8 text-sm font-bold text-gray-700 dark:text-gray-300 resize-none outline-none focus:ring-4 focus:ring-rose-500/5 transition-all shadow-inner" />
                   </div>
              </div>
          </div>
      </div>

      {/* Quick Add Party Modal */}
      {isAddPartyModalOpen && (
        <div className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-[70] flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white dark:bg-gray-900 rounded-[2rem] shadow-2xl w-full max-w-md border border-gray-100 dark:border-gray-800 overflow-hidden animate-scale-in">
                <div className="p-8 border-b border-gray-50 dark:border-gray-800 flex justify-between items-center">
                    <h2 className="text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight font-display">New Customer</h2>
                    <button onClick={() => setIsAddPartyModalOpen(false)} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-gray-400 hover:text-rose-600"><X size={20} /></button>
                </div>
                <form onSubmit={handleAddParty} className="p-8 space-y-6">
                    <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Name</label>
                        <input autoFocus type="text" required value={newPartyForm.name} onChange={e => setNewPartyForm({...newPartyForm, name: e.target.value})} className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 rounded-xl px-4 py-3 font-bold text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-rose-500/20 shadow-inner" placeholder="Customer Name" />
                    </div>
                    <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Phone</label>
                        <input type="text" value={newPartyForm.phone} onChange={e => setNewPartyForm({...newPartyForm, phone: e.target.value})} className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 rounded-xl px-4 py-3 font-bold text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-rose-500/20 shadow-inner" placeholder="Phone Number" />
                    </div>
                    <button type="submit" className="w-full py-4 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-rose-600/20 transition-all active:scale-95">Add Customer</button>
                </form>
            </div>
        </div>
      )}
    </div>
  );
};
