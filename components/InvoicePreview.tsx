
import React, { useState } from 'react';
import { Invoice, AppSettings, CurrencySymbols } from '../types';
import { ArrowLeft, Printer, Share2, Loader2, Award, Truck, FileText, Receipt, Scissors, Globe, MessageSquare, Share } from 'lucide-react';

interface InvoicePreviewProps {
  invoice: Invoice;
  settings: AppSettings;
  partyDetails?: {
    phone: string;
    address?: string;
    loyaltyPoints?: number;
  };
  onBack?: () => void;
  showBackButton?: boolean;
}

declare global {
  interface Window {
    html2pdf: any;
  }
}

export const InvoicePreview: React.FC<InvoicePreviewProps> = ({ 
  invoice, 
  settings, 
  partyDetails, 
  onBack,
  showBackButton = true
}) => {
  // Defensive fallbacks for missing objects
  const safeInvoice = (invoice || {}) as Invoice;
  const safeSettings = (settings || { 
      currency: 'USD', 
      businessName: 'Business Name',
      taxName: 'Tax',
      businessAddress: '',
      invoiceTerms: '',
      theme: 'light',
      enableWarehousing: false,
      enableBatching: false,
      loyaltyProgram: { enabled: false, rate: 0, redemptionRate: 0 },
      taxation: { gstin: '', enableEwayBill: false, enableEinvoice: false }
  }) as AppSettings;
  
  const symbol = CurrencySymbols[safeSettings.currency] || '$';
  const [isGenerating, setIsGenerating] = useState(false);
  const [viewMode, setViewMode] = useState<'INVOICE' | 'EWAY' | 'THERMAL'>('INVOICE');
  
  const isReturn = safeInvoice.type === 'RETURN';
  const themeColor = isReturn ? '#f97316' : '#111827';

  // Compliance Logic
  const getComplianceDetails = (currency: string) => {
    switch (currency) {
      case 'PKR': return { docName: 'Delivery Challan', docSub: 'Goods Dispatch Note', taxLabel: 'NTN' };
      case 'AED': return { docName: 'Delivery Note', docSub: 'Commercial Transport', taxLabel: 'TRN' };
      case 'USD': return { docName: 'Bill of Lading', docSub: 'Packing List', taxLabel: 'EIN' };
      case 'INR': return { docName: 'E-Way Bill', docSub: 'FORM GST EWB-01', taxLabel: 'GSTIN' };
      default: return { docName: 'Transport Document', docSub: 'Shipment Details', taxLabel: 'Tax ID' };
    }
  };

  const comp = getComplianceDetails(safeSettings.currency);

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(safeInvoice.id || 'N/A')}`;
  const barcodeUrl = `https://bwipjs-api.metafloor.com/?bcid=code128&text=${safeInvoice.ewayBillNo || safeInvoice.id || 'N/A'}&scale=2&height=10&includetext`;

  const handleWhatsAppShare = () => {
    const businessName = safeSettings.businessName || 'Our Store';
    const invoiceId = safeInvoice.id ? safeInvoice.id.split('-')[1] : 'N/A';
    const itemsList = (safeInvoice.items || []).map(it => `- ${it.name} (${it.quantity} x ${symbol}${it.sellPrice})`).join('\n');
    const total = `${symbol}${(safeInvoice.grandTotal || 0).toLocaleString()}`;
    const status = safeInvoice.isPaid ? (isReturn ? 'REFUNDED' : 'PAID') : (isReturn ? 'PENDING REFUND' : 'DUE / PENDING');
    const docType = isReturn ? 'Credit Note / Refund' : 'Invoice';

    let message = `*${docType} from ${businessName}*\n`;
    message += `--------------------------\n`;
    message += `*Ref #:* ${invoiceId}\n`;
    message += `*Date:* ${safeInvoice.date ? new Date(safeInvoice.date).toLocaleDateString() : 'N/A'}\n`;
    message += `*Customer:* ${safeInvoice.partyName}\n`;
    message += `--------------------------\n`;
    message += `*Items:*\n${itemsList}\n`;
    message += `--------------------------\n`;
    message += `*Grand Total:* ${total}\n`;
    message += `*Status:* ${status}\n`;
    if (safeInvoice.ewayBillNo) message += `*E-Way Bill:* ${safeInvoice.ewayBillNo}\n`;
    message += `\nThank you for choosing ${businessName}!`;

    const encodedMessage = encodeURIComponent(message);
    const phone = partyDetails?.phone ? partyDetails.phone.replace(/[^0-9]/g, '') : '';
    const whatsappUrl = `https://wa.me/${phone}?text=${encodedMessage}`;
    
    window.open(whatsappUrl, '_blank');
  };

  const handleSharePDF = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    
    // Check if html2pdf is available
    if (typeof window.html2pdf === 'undefined') {
        alert("PDF generator not loaded. Please check your internet connection and try again.");
        setIsGenerating(false);
        return;
    }
    
    const element = document.getElementById('invoice-content');
    const invoiceId = safeInvoice.id ? safeInvoice.id.split('-')[1] : 'draft';
    const fileName = `${viewMode}_${invoiceId}.pdf`;

    const opt = {
      margin: 0,
      filename: fileName,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, logging: false },
      jsPDF: { unit: 'mm', format: viewMode === 'THERMAL' ? [80, 200] : 'a4', orientation: 'portrait' }
    };

    try {
      // Generate PDF as Blob
      const pdfBlob = await window.html2pdf().from(element).set(opt).output('blob');
      const file = new File([pdfBlob], fileName, { type: 'application/pdf' });

      // Use Web Share API if supported
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${safeSettings.businessName} - ${viewMode} #${invoiceId}`,
          text: `Please find the attached ${viewMode.toLowerCase()} from ${safeSettings.businessName}.`
        });
      } else {
        // Fallback: Just trigger download
        const url = URL.createObjectURL(pdfBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error("PDF generation/share failed", error);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const renderEwayBill = () => (
    <div className="p-8 md:p-12 border-[4px] md:border-[8px] border-black h-full font-sans bg-white min-h-[1123px]">
        <div className="flex justify-between items-start border-b-4 border-black pb-8 mb-8">
           <div className="flex-1 overflow-hidden pr-4">
               <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tighter text-black leading-none break-words">{comp.docName}</h1>
               <div className="flex flex-wrap items-center gap-2 mt-2">
                   <span className="bg-black text-white px-3 py-1 font-bold text-[9px] md:text-xs uppercase tracking-widest">{comp.docSub}</span>
                   <span className="font-bold text-gray-400 uppercase text-[9px] md:text-xs">Original for Recipient</span>
               </div>
           </div>
           <div className="border-2 md:border-4 border-black p-1 shrink-0"><img src={qrUrl} alt="QR" className="w-16 h-16 md:w-24 md:h-24" /></div>
        </div>

        <div className="grid grid-cols-2 gap-6 md:gap-10 mb-10">
            <div className="border-l-4 border-black pl-5 overflow-hidden">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Document No</p>
                <p className="text-xl md:text-3xl font-black font-mono text-black truncate">{safeInvoice.ewayBillNo || (safeInvoice.id ? safeInvoice.id.split('-')[1] : 'N/A')}</p>
            </div>
            <div className="border-l-4 border-gray-200 pl-5 overflow-hidden">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Generated Date</p>
                <p className="text-xl md:text-3xl font-black text-black">{safeInvoice.date ? new Date(safeInvoice.date).toLocaleDateString() : 'N/A'}</p>
            </div>
        </div>

        <div className="border-2 border-black mb-10 overflow-hidden rounded-xl">
             <div className="bg-black text-white px-6 py-2 text-xs font-black uppercase tracking-widest">Part A: Transaction Details</div>
             <div className="grid grid-cols-1 md:grid-cols-2 divide-y-2 md:divide-y-0 md:divide-x-2 divide-black">
                 <div className="p-6">
                     <p className="text-[10px] font-black text-gray-400 uppercase mb-2 tracking-widest">Consignor</p>
                     <p className="font-black text-lg md:text-xl text-black break-words">{safeSettings.businessName}</p>
                     <p className="text-xs font-bold text-gray-600 mb-2 truncate">{comp.taxLabel}: {safeSettings.taxation?.gstin || 'N/A'}</p>
                     <p className="text-xs font-medium text-gray-500 uppercase leading-relaxed">{safeSettings.businessAddress}</p>
                 </div>
                 <div className="p-6">
                     <p className="text-[10px] font-black text-gray-400 uppercase mb-2 tracking-widest">Consignee</p>
                     <p className="font-black text-lg md:text-xl text-black break-words">{safeInvoice.partyName}</p>
                     <p className="text-xs font-bold text-gray-600 mb-2 truncate">{comp.taxLabel}: {safeInvoice.partyGstin || 'N/A'}</p>
                     <p className="text-xs font-medium text-gray-500 uppercase leading-relaxed">{partyDetails?.address || 'N/A'}</p>
                 </div>
             </div>
             <div className="border-t-2 border-black grid grid-cols-2 sm:grid-cols-4 divide-x-2 divide-black bg-gray-50 p-4 text-center">
                 <div className="py-2"><p className="text-[9px] font-black text-gray-400 uppercase">Inv Ref</p><p className="font-bold text-sm truncate">#{safeInvoice.id ? safeInvoice.id.split('-')[1] : 'N/A'}</p></div>
                 <div className="py-2"><p className="text-[9px] font-black text-gray-400 uppercase">Reason</p><p className="font-bold text-sm uppercase">Outward</p></div>
                 <div className="py-2"><p className="text-[9px] font-black text-gray-400 uppercase">Mode</p><p className="font-bold text-sm uppercase">{safeInvoice.transportDetails?.mode || 'Road'}</p></div>
                 <div className="bg-gray-200 py-2"><p className="text-[9px] font-black text-gray-600 uppercase">Total Value</p><p className="font-black text-sm">{symbol} {(safeInvoice.grandTotal || 0).toLocaleString()}</p></div>
             </div>
        </div>

        <div className="border-2 border-black mb-10 overflow-hidden rounded-xl">
             <div className="bg-black text-white px-6 py-2 text-xs font-black uppercase tracking-widest">Part B: Transport Details</div>
             <div className="grid grid-cols-1 sm:grid-cols-3 divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black p-6 gap-4 sm:gap-0">
                 <div className="overflow-hidden"><p className="text-[10px] font-black text-gray-400 uppercase mb-1">Transporter</p><p className="font-black text-base md:text-lg text-black truncate">{safeInvoice.transportDetails?.transporterName || 'Self'}</p></div>
                 <div className="sm:px-6 overflow-hidden"><p className="text-[10px] font-black text-gray-400 uppercase mb-1">Vehicle No</p><p className="font-black text-base md:text-lg text-black font-mono truncate">{safeInvoice.transportDetails?.vehicleNumber || 'N/A'}</p></div>
                 <div className="sm:px-6 overflow-hidden"><p className="text-[10px] font-black text-gray-400 uppercase mb-1">Distance</p><p className="font-black text-base md:text-lg text-black truncate">{safeInvoice.transportDetails?.distance || 0} KM</p></div>
             </div>
        </div>

        <div className="mt-auto pt-20 text-center">
             <div className="mb-6"><img src={barcodeUrl} alt="Barcode" className="h-16 md:h-20 w-full max-w-xl mx-auto" style={{ imageRendering: 'pixelated' }} /></div>
             <p className="text-[9px] md:text-[10px] font-black text-gray-400 uppercase tracking-[0.4em] px-4">Digital Compliance Document â€¢ System Generated</p>
        </div>
    </div>
  );

  const renderThermal = () => (
      <div className="w-[80mm] bg-white text-black font-mono text-[10px] leading-tight mx-auto p-4 border border-gray-100">
          <div className="text-center border-b border-dashed border-gray-400 pb-4 mb-4">
              <h2 className="text-sm font-black uppercase break-words">{safeSettings.businessName}</h2>
              <p className="text-[8px] mt-1 break-words">{safeSettings.businessAddress}</p>
          </div>
          <div className="flex justify-between mb-4">
              <span>#{safeInvoice.id ? safeInvoice.id.split('-')[1] : 'N/A'}</span>
              <span>{safeInvoice.date ? new Date(safeInvoice.date).toLocaleDateString() : ''}</span>
          </div>
          <table className="w-full mb-4">
              <thead><tr className="border-b border-dashed border-gray-400 text-left"><th className="pb-1">Item</th><th className="pb-1 text-right">Qty</th><th className="pb-1 text-right">Amt</th></tr></thead>
              <tbody>{(safeInvoice.items || []).map((it, i) => (<tr key={i}><td className="py-1 break-words max-w-[40mm]">{it.name}</td><td className="py-1 text-right">{it.quantity}</td><td className="py-1 text-right">{(it.sellPrice * it.quantity).toFixed(2)}</td></tr>))}</tbody>
          </table>
          <div className="border-t border-dashed border-gray-400 pt-2 space-y-1">
              <div className="flex justify-between"><span>Subtotal</span><span>{(safeInvoice.subTotal || 0).toFixed(2)}</span></div>
              <div className="flex justify-between font-black text-xs pt-2"><span>TOTAL ({safeSettings.currency})</span><span>{(safeInvoice.grandTotal || 0).toFixed(2)}</span></div>
          </div>
          <div className="text-center mt-6 pt-4 border-t border-dashed border-gray-400">
              <img src={qrUrl} alt="QR" className="w-16 h-16 mx-auto mb-2" />
              <p className="uppercase font-black text-[8px]">Thank you for your business</p>
          </div>
      </div>
  );

  if (!invoice) return null;

  return (
    <div className="max-w-4xl mx-auto my-8 print:m-0 print:w-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 print:hidden px-4 gap-4">
        {showBackButton && (
            <button onClick={onBack} className="text-gray-500 hover:text-gray-900 font-bold text-xs uppercase tracking-widest flex items-center gap-2"><ArrowLeft size={16}/> Back</button>
        )}
        <div className="flex flex-wrap gap-2">
            <button onClick={handleSharePDF} disabled={isGenerating} className="bg-indigo-600 text-white px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition-all flex items-center gap-2 disabled:opacity-50">
                {isGenerating ? <Loader2 size={14} className="animate-spin" /> : <Share size={14} />} PDF
            </button>
            <button onClick={handleWhatsAppShare} className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all flex items-center gap-2"><MessageSquare size={14} /> WhatsApp</button>
            <button onClick={() => setViewMode(viewMode === 'THERMAL' ? 'INVOICE' : 'THERMAL')} className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${viewMode === 'THERMAL' ? 'bg-gray-900 text-white' : 'bg-white text-gray-500'}`}>Receipt</button>
            {safeInvoice.ewayBillNo && <button onClick={() => setViewMode(viewMode === 'EWAY' ? 'INVOICE' : 'EWAY')} className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${viewMode === 'EWAY' ? 'bg-blue-600 text-white' : 'bg-white text-blue-600'}`}>E-Way</button>}
            <button onClick={() => window.print()} className="bg-rose-600 text-white px-5 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-rose-600/20"><Printer size={16} className="inline mr-2" /> Print</button>
        </div>
      </div>

      <div id="invoice-content" className={`bg-white shadow-premium overflow-hidden transition-all duration-500 ${viewMode === 'THERMAL' ? 'w-[80mm] mx-auto rounded-none' : 'rounded-[2rem] md:rounded-[2.5rem] border border-gray-100 print:border-none print:shadow-none'}`}>
        {viewMode === 'THERMAL' ? renderThermal() : viewMode === 'EWAY' ? renderEwayBill() : (
            <div className="p-6 md:p-16 relative">
                <div className={`absolute top-8 right-8 md:top-12 md:right-12 border-[3px] md:border-4 px-4 py-1 md:px-6 md:py-2 text-base md:text-xl font-black uppercase tracking-widest -rotate-12 opacity-30 ${safeInvoice.isPaid ? (isReturn ? 'border-orange-600 text-orange-600' : 'border-emerald-600 text-emerald-600') : 'border-rose-600 text-rose-600'}`}>
                    {safeInvoice.isPaid ? (isReturn ? 'REFUNDED' : 'PAID') : (isReturn ? 'CREDIT DUE' : 'DUE')}
                </div>
                
                <div className="flex flex-col md:flex-row justify-between items-start mb-12 md:mb-16 gap-8">
                    <div className="overflow-hidden w-full md:w-auto">
                        <h1 className="text-2xl md:text-4xl font-black text-gray-900 dark:text-white uppercase tracking-tighter mb-2 break-words leading-tight">{safeSettings.businessName}</h1>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest max-w-sm leading-relaxed">{safeSettings.businessAddress}</p>
                        {safeSettings.taxation?.gstin && <p className="mt-2 text-[10px] font-black text-gray-700 uppercase tracking-widest">{comp.taxLabel}: {safeSettings.taxation.gstin}</p>}
                    </div>
                    <div className="text-left md:text-right shrink-0">
                        <h2 className="text-4xl md:text-6xl font-black text-gray-100 uppercase tracking-tighter leading-none mb-4">{isReturn ? 'CREDIT' : 'INVOICE'}</h2>
                        <p className="text-[10px] md:text-xs font-black text-gray-400 uppercase tracking-widest">#{safeInvoice.id ? safeInvoice.id.split('-')[1] : 'N/A'} â€¢ {safeInvoice.date ? new Date(safeInvoice.date).toLocaleDateString() : ''}</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-20 mb-12 md:mb-16">
                    <div className="overflow-hidden">
                        <h3 className="text-[9px] md:text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">Billed Recipient</h3>
                        <p className="text-lg md:text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight mb-2 break-words">{safeInvoice.partyName}</p>
                        <p className="text-[10px] md:text-xs font-bold text-gray-500 uppercase leading-relaxed">{partyDetails?.address || 'No address provided'}</p>
                        <p className="text-[10px] md:text-xs font-black text-gray-700 mt-2">{partyDetails?.phone}</p>
                    </div>
                    <div className="text-left md:text-right shrink-0">
                        <h3 className="text-[9px] md:text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">Payment Method</h3>
                        <p className="text-lg md:text-xl font-black text-indigo-600 uppercase tracking-tight">{safeInvoice.paymentMethod}</p>
                        {isReturn && <p className="text-[10px] font-bold text-orange-600 mt-2 uppercase italic">{safeInvoice.returnReason}</p>}
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full mb-12 min-w-[500px]">
                        <thead>
                            <tr className="border-b-4 border-gray-900 text-left">
                                <th className="py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Description</th>
                                <th className="py-4 text-center text-[10px] font-black text-gray-400 uppercase tracking-widest">Qty</th>
                                <th className="py-4 text-right text-[10px] font-black text-gray-400 uppercase tracking-widest">Rate</th>
                                <th className="py-4 text-right text-[10px] font-black text-gray-400 uppercase tracking-widest">Total</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {(safeInvoice.items || []).map((item, i) => (
                                <tr key={i} className="group">
                                    <td className="py-6 font-black text-sm uppercase text-gray-800 break-words max-w-[200px]">{item.name}</td>
                                    <td className="py-6 text-center font-bold text-gray-600">{item.quantity}</td>
                                    <td className="py-6 text-right font-bold text-gray-600 whitespace-nowrap">{symbol} {item.sellPrice.toLocaleString()}</td>
                                    <td className="py-6 text-right font-black text-gray-900 whitespace-nowrap">{symbol} {(item.sellPrice * item.quantity).toLocaleString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-col md:flex-row justify-between pt-10 border-t-4 border-gray-900 gap-10">
                    <div className="max-w-sm shrink-0">
                        <img src={qrUrl} alt="QR" className="w-20 h-20 md:w-24 md:h-24 mb-6 mix-blend-multiply opacity-80" />
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest leading-loose">{safeSettings.invoiceTerms}</p>
                    </div>
                    <div className="w-full md:w-72 space-y-4">
                        <div className="flex justify-between text-xs font-bold text-gray-400 uppercase tracking-widest"><span>Subtotal</span><span className="whitespace-nowrap">{symbol} {(safeInvoice.subTotal || 0).toLocaleString()}</span></div>
                        <div className="flex justify-between text-xs font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100 pb-4"><span>Tax ({safeSettings.taxName})</span><span className="whitespace-nowrap">+{symbol} {(safeInvoice.totalTax || 0).toLocaleString()}</span></div>
                        <div className="flex flex-col sm:flex-row justify-between items-baseline pt-4 gap-2">
                            <span className="text-[10px] font-black text-gray-900 uppercase tracking-widest shrink-0">Grand Total</span>
                            <span className="text-3xl lg:text-4xl font-black text-gray-900 tracking-tighter break-all text-right w-full" style={{ color: themeColor }}>{symbol} {(safeInvoice.grandTotal || 0).toLocaleString()}</span>
                        </div>
                    </div>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};
