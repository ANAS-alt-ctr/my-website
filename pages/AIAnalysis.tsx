
import React, { useState, useEffect, useRef } from 'react';
import { useAppStore } from '../contexts/AppContext';
import { 
  BrainCircuit, Send, Loader2, Sparkles, Bot, TrendingUp, CheckCircle2, AlertTriangle, BarChart3, Zap, RefreshCw, Globe, MoreHorizontal
} from 'lucide-react';
import { GoogleGenAI, Type } from '@google/genai';

interface Recommendation {
  title: string;
  priority: 'High' | 'Medium' | 'Low';
  action: string;
}

interface BusinessReport {
  healthScore: number;
  summary: string;
  keyTrends: string[];
  recommendations: Recommendation[];
}

interface ChatMessage {
    role: 'user' | 'bot';
    text: string;
    isStreaming?: boolean;
    groundingLinks?: {uri: string, title: string}[];
}

export const AIAnalysis: React.FC = () => {
  const { state } = useAppStore();
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reportData, setReportData] = useState<BusinessReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isReportMode, setIsReportMode] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
        scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isLoading]);

  const resetChat = () => {
      setMessages([]);
      setReportData(null);
      setPrompt('');
      setError('');
      setIsReportMode(false);
  };

  const handleAskGemini = async (textOverride?: string, forceReport = false) => {
    const textToUse = textOverride || prompt;
    if (!textToUse.trim() && !forceReport) return;
    
    setError('');
    setIsLoading(true);
    setIsReportMode(forceReport);

    if (!forceReport) {
        setMessages(prev => [...prev, { role: 'user', text: textToUse }]);
        setPrompt('');
    }

    try {
      const netSales = state.invoices.reduce((sum, i) => sum + (i.type === 'RETURN' ? -i.grandTotal : i.grandTotal), 0);
      const totalExpenses = (state.expenses || []).reduce((sum, e) => sum + e.amount, 0);
      const receivables = state.parties.filter(p => p.type === 'Customer').reduce((sum, p) => sum + p.balance, 0);
      const inventoryVal = state.inventory.reduce((sum, i) => sum + (i.stock * i.buyPrice), 0);

      const contextData = {
        identity: {
           name: state.settings.businessName,
           currency: state.settings.currency,
           taxId: state.settings.taxation?.gstin
        },
        metrics: { netSales, totalExpenses, profit: netSales - totalExpenses, receivables, inventoryValuation: inventoryVal },
        inventoryCount: state.inventory.length,
        recentOrders: state.orders.slice(0, 5).map(o => ({ party: o.partyName, amount: o.totalAmount, status: o.status }))
      };

      const systemInstruction = `You are 'Vault AI', the intelligence unit for ${contextData.identity.name}.
      Operational Context: ${JSON.stringify(contextData)}.
      Rules: Use markdown. Be strategic. Use 'googleSearch' for real-time market data matching the business identity.
      Tone: Elite corporate advisor.`;

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      if (forceReport) {
        setReportData(null);
        const res = await ai.models.generateContent({
          model: 'gemini-3-pro-preview',
          contents: `Evaluate full operational data. Output a structured JSON health audit for ${contextData.identity.name}.`,
          config: {
            systemInstruction: systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                healthScore: { type: Type.NUMBER },
                summary: { type: Type.STRING },
                keyTrends: { type: Type.ARRAY, items: { type: Type.STRING } },
                recommendations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: { title: { type: Type.STRING }, priority: { type: Type.STRING }, action: { type: Type.STRING } }
                  }
                }
              }
            }
          }
        });
        setReportData(JSON.parse(res.text || '{}'));
      } else {
        const stream = await ai.models.generateContentStream({
          model: 'gemini-3-flash-preview',
          contents: textToUse,
          config: { systemInstruction, tools: [{ googleSearch: {} }] }
        });

        setMessages(prev => [...prev, { role: 'bot', text: '', isStreaming: true, groundingLinks: [] }]);
        let fullText = '';
        let links: {uri: string, title: string}[] = [];

        for await (const chunk of stream) {
          fullText += chunk.text || '';
          const chunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
          if (chunks) {
            const found = chunks.map((c: any) => c.web).filter(Boolean);
            found.forEach((l: any) => { if (!links.find(nl => nl.uri === l.uri)) links.push(l); });
          }

          setMessages(prev => {
              const newMsgs = [...prev];
              const last = newMsgs[newMsgs.length - 1];
              if (last && last.role === 'bot') {
                  last.text = fullText;
                  last.groundingLinks = links;
              }
              return newMsgs;
          });
        }
        setMessages(prev => {
            const newMsgs = [...prev];
            const last = newMsgs[newMsgs.length - 1];
            if (last) last.isStreaming = false;
            return newMsgs;
        });
      }
    } catch (err: any) {
      setError("Analysis unavailable. Verify AI engine connectivity.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto h-[calc(100vh-10rem)] flex flex-col gap-6 animate-fade-in">
       <div className="flex flex-col md:flex-row md:items-center justify-between shrink-0 gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-xl shadow-indigo-600/20"><BrainCircuit size={24} /></div>
            <h1 className="text-2xl font-black text-gray-900 dark:text-white uppercase tracking-tight font-display">Intelligence Dock</h1>
          </div>
          <div className="flex gap-2">
              <button onClick={resetChat} className="px-4 py-2 text-gray-500 hover:text-rose-600 font-black text-[10px] uppercase tracking-widest flex items-center gap-2 transition-all"><RefreshCw size={14} /> Reset Session</button>
              <button onClick={() => handleAskGemini('', true)} disabled={isLoading} className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all shadow-lg active:scale-95 disabled:opacity-50">
                {isLoading && isReportMode ? <Loader2 size={16} className="animate-spin" /> : <BarChart3 size={16} className="mr-2 inline" />} Audit Snapshot
              </button>
          </div>
       </div>

       <div className="flex-1 bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-premium overflow-hidden flex flex-col relative">
           <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 md:p-10 space-y-10 custom-scrollbar">
               {messages.length === 0 && !reportData && !isLoading && (
                   <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto py-12">
                       <div className="w-20 h-20 bg-indigo-50 dark:bg-indigo-900/30 rounded-full flex items-center justify-center mb-6 border border-indigo-100 dark:border-indigo-800"><Sparkles size={32} className="text-indigo-600 animate-pulse" /></div>
                       <h2 className="text-xl font-black text-gray-900 dark:text-white mb-2 font-display uppercase tracking-tight">Active Intelligence</h2>
                       <p className="text-gray-500 dark:text-gray-400 mb-10 text-[10px] font-black uppercase tracking-widest">Consultancy unit ready for directives...</p>
                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                           {["Audit revenue leakages", "Inventory optimization", "Supply chain risks", "Local market trends"].map((p, i) => (
                               <button key={i} onClick={() => handleAskGemini(p)} className="p-4 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40 hover:bg-white dark:hover:bg-gray-800 hover:border-indigo-300 transition-all text-left"><p className="text-[10px] font-black text-gray-700 dark:text-gray-300 uppercase tracking-widest">{p}</p></button>
                           ))}
                       </div>
                   </div>
               )}

               <div className="space-y-12 pb-4">
                   {messages.map((msg, idx) => (
                       <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} animate-slide-up`}>
                            <div className={`flex items-end gap-3 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm font-black text-[10px] uppercase ${msg.role === 'bot' ? 'bg-indigo-600 text-white' : 'bg-gray-200 dark:bg-gray-800 text-gray-500'}`}>{msg.role === 'bot' ? <Bot size={16} /> : state.user?.name.charAt(0)}</div>
                                <div className={`px-5 py-4 rounded-2xl text-sm leading-relaxed border ${msg.role === 'user' ? 'bg-gray-900 text-white border-gray-900 rounded-br-sm' : 'bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-gray-200 border-gray-100 dark:border-gray-700 rounded-bl-sm shadow-sm'} whitespace-pre-wrap`}>
                                    {msg.text || (msg.isStreaming ? <MoreHorizontal className="animate-pulse" /> : '')}
                                </div>
                            </div>
                            {msg.groundingLinks && msg.groundingLinks.length > 0 && (
                                <div className="mt-3 ml-11 flex flex-wrap gap-2">
                                    {msg.groundingLinks.map((link, lidx) => (
                                        <a key={lidx} href={link.uri} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-1 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-full text-[9px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400 hover:shadow-md transition-all"><Globe size={10} /> {link.title || 'Market Source'}</a>
                                    ))}
                                </div>
                            )}
                       </div>
                   ))}
               </div>

               {reportData && !isLoading && (
                   <div className="space-y-8 pb-10 animate-fade-in">
                        <div className="flex flex-col lg:flex-row gap-8">
                            <div className="bg-gray-950 rounded-[2.5rem] p-10 text-white shadow-2xl flex-1 relative overflow-hidden group border-white/10">
                                <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity"><Zap size={200} /></div>
                                <div className="relative z-10">
                                    <h3 className="text-rose-500 font-black uppercase tracking-[0.3em] text-[10px] mb-6">Aggregate Index</h3>
                                    <div className="flex items-baseline gap-2 mb-8"><span className="text-8xl font-black tracking-tighter leading-none">{reportData.healthScore}</span><span className="text-xl font-bold opacity-30 uppercase tracking-widest">/ 100</span></div>
                                    <p className="text-xs font-bold text-gray-300 leading-relaxed pl-6 border-l-2 border-rose-500 uppercase tracking-widest">{reportData.summary}</p>
                                </div>
                            </div>
                            <div className="flex-1 bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 rounded-[2.5rem] p-10">
                                <h3 className="text-xs font-black uppercase tracking-[0.3em] text-gray-400 mb-8">Vector Insights</h3>
                                <ul className="space-y-4">
                                    {reportData.keyTrends.map((trend, i) => (
                                        <li key={i} className="flex items-start text-[10px] text-gray-700 dark:text-gray-300 font-black uppercase tracking-widest"><div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1 mr-4 shrink-0"></div><span>{trend}</span></li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                   </div>
               )}
           </div>

           <div className="p-6 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-t border-gray-100 dark:border-gray-800 shrink-0">
               <div className="relative flex items-center max-w-4xl mx-auto group">
                   <input type="text" value={prompt} onChange={(e) => setPrompt(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAskGemini()} placeholder="Initiate strategic consultation..." className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-700 rounded-2xl py-5 pl-8 pr-16 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-4 focus:ring-indigo-500/5 outline-none font-bold text-sm transition-all" disabled={isLoading} />
                   <button onClick={() => handleAskGemini()} disabled={!prompt.trim() || isLoading} className="absolute right-3 p-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl disabled:opacity-50 transition-all active:scale-90 shadow-lg shadow-indigo-600/20">{isLoading ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}</button>
               </div>
           </div>
       </div>
    </div>
  );
};
