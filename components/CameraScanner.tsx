
import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { X, Flashlight, AlertCircle, RefreshCw, Lock, Zap, Scan, Info } from 'lucide-react';

interface CameraScannerProps {
  onScan: (barcode: string) => void;
  onClose: () => void;
  isScanning: boolean;
}

export const CameraScanner: React.FC<CameraScannerProps> = ({ 
  onScan, 
  onClose,
  isScanning 
}) => {
  const divId = "html5-qrcode-reader-overlay";
  const [hasFlash, setHasFlash] = useState(false);
  const [isFlashOn, setIsFlashOn] = useState(false);
  const [error, setError] = useState<string>('');
  const [debugInfo, setDebugInfo] = useState<string>('Initializing...');
  
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isRunningRef = useRef(false);
  const lastScanTime = useRef<number>(0);
  const scanCountRef = useRef<number>(0);
  
  // Use a ref for the callback to prevent effect re-runs
  const onScanRef = useRef(onScan);
  useEffect(() => { onScanRef.current = onScan; }, [onScan]);

  // Helper to safely stop and clear without throwing DOM errors
  const stopAndClear = async (scanner: Html5Qrcode) => {
      try {
          if (isRunningRef.current) {
              await scanner.stop();
          }
      } catch (e) {
          // stop() often throws if called too early or late, ignore it.
          console.debug("Scanner stop ignored:", e);
      } finally {
          isRunningRef.current = false;
          try {
              // Only attempt clear if the element exists to avoid "removeChild" errors
              // If React already removed the div, clear() is unnecessary/unsafe
              if (document.getElementById(divId)) {
                  await scanner.clear();
              }
          } catch (e) {
              // Suppress "parameter 1 is not of type 'Node'" error
              console.debug("Scanner clear suppressed:", e);
          }
      }
  };

  useEffect(() => {
    if (!isScanning) return;

    setError('');
    setHasFlash(false);
    setIsFlashOn(false);
    setDebugInfo('Starting camera...');
    
    let isMounted = true;

    const startScanner = async () => {
      // Wait for DOM to be ready
      await new Promise(r => setTimeout(r, 200));
      
      const element = document.getElementById(divId);
      if (!element) {
          if(isMounted) setError("Scanner element unavailable.");
          return;
      }

      if (window.isSecureContext === false && window.location.hostname !== 'localhost') {
          setError("HTTPS is required for camera access.");
          return;
      }

      // Cleanup any lingering instance
      if (scannerRef.current) {
          await stopAndClear(scannerRef.current);
          scannerRef.current = null;
      }

      try {
        const html5QrCode = new Html5Qrcode(divId);
        scannerRef.current = html5QrCode;

        // Configuration optimized for detection reliability
        const config = {
            fps: 12, 
            qrbox: { width: 300, height: 180 }, 
            aspectRatio: 1.0, 
            formatsToSupport: [ 
                Html5QrcodeSupportedFormats.CODE_128,
                Html5QrcodeSupportedFormats.EAN_13,
                Html5QrcodeSupportedFormats.UPC_A,
                Html5QrcodeSupportedFormats.QR_CODE,
                Html5QrcodeSupportedFormats.CODE_39,
                Html5QrcodeSupportedFormats.EAN_8,
                Html5QrcodeSupportedFormats.ITF,
                Html5QrcodeSupportedFormats.RSS_14,
                Html5QrcodeSupportedFormats.PDF_417,
                Html5QrcodeSupportedFormats.DATA_MATRIX
            ],
            experimentalFeatures: {
                useBarCodeDetectorIfSupported: true 
            },
            videoConstraints: {
                facingMode: "environment",
                focusMode: "continuous",
                width: { min: 640, ideal: 1280, max: 1920 },
                height: { min: 480, ideal: 720, max: 1080 }
            },
            verbose: false
        };

        const cameraSelector = { facingMode: "environment" };

        if (!isMounted) return; // Abort if unmounted

        await html5QrCode.start(
            cameraSelector,
            config,
            (decodedText, result) => {
                const now = Date.now();
                if (now - lastScanTime.current > 1000) { // 1s debounce
                    lastScanTime.current = now;
                    scanCountRef.current += 1;
                    
                    if (navigator.vibrate) navigator.vibrate(50);
                    
                    const format = result?.result?.format?.formatName || 'Unknown';
                    setDebugInfo(`Scanned: ${format} (${scanCountRef.current})`);

                    if (onScanRef.current) onScanRef.current(decodedText);
                }
            },
            (errorMessage) => {
                // Ignore frame errors
            }
        );

        if (isMounted) {
            isRunningRef.current = true;
            setDebugInfo('Camera active. Scanning...');
            
            try {
                const caps = html5QrCode.getRunningTrackCameraCapabilities();
                if (caps && 'torch' in caps) {
                    setHasFlash(true);
                }
            } catch (e) {
                console.warn("Torch check failed", e);
            }
        } else {
            // If component unmounted while starting, stop immediately
            await stopAndClear(html5QrCode);
        }

      } catch (err: any) {
        if (!isMounted) return;

        // Ignore interruptions (e.g. user closed modal quickly)
        if (err?.name === 'AbortError' || err?.message?.includes('interrupted')) {
            return; 
        }

        console.error("Scanner Error:", err);
        let msg = "Unable to start camera.";
        if (err?.name === 'NotAllowedError') msg = "Permission denied. Allow camera access.";
        else if (err?.name === 'NotFoundError') msg = "No suitable camera found.";
        else if (err?.name === 'NotReadableError') msg = "Camera hardware error or in use.";
        else if (typeof err === 'string') msg = err;
        
        setError(msg);
      }
    };

    startScanner();

    return () => {
        isMounted = false;
        if (scannerRef.current) {
            const scanner = scannerRef.current;
            scannerRef.current = null;
            // Detach stop process
            stopAndClear(scanner);
        }
    };
  }, [isScanning]);

  const toggleFlash = async () => {
    if (!scannerRef.current || !isRunningRef.current) return;
    try {
        await scannerRef.current.applyVideoConstraints({
            advanced: [{ torch: !isFlashOn }] as any
        });
        setIsFlashOn(!isFlashOn);
    } catch (err) {
        console.error("Flash toggle error", err);
    }
  };

  if (!isScanning) return null;

  return (
    <div className="fixed inset-0 z-[200] bg-black/95 flex flex-col items-center justify-center p-4 animate-fade-in backdrop-blur-md">
        <div className="relative w-full max-w-lg bg-black rounded-[2rem] overflow-hidden shadow-2xl border border-gray-800 flex flex-col max-h-[90vh]">
            
            {/* Header */}
            <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-20 bg-gradient-to-b from-black/90 via-black/50 to-transparent">
                <div className="flex items-center gap-3">
                    <span className="text-white text-[10px] font-black uppercase tracking-widest px-3 py-1.5 bg-white/10 border border-white/10 rounded-full backdrop-blur-md flex items-center gap-2 shadow-lg">
                        <div className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"/> Live
                    </span>
                    <span className="hidden sm:flex text-gray-400 text-[10px] font-bold uppercase tracking-widest px-2 items-center gap-1">
                        <Scan size={12} /> Auto-Detect
                    </span>
                </div>
                <button onClick={onClose} className="p-2.5 bg-black/40 border border-white/10 hover:bg-rose-600/90 hover:border-rose-600 backdrop-blur-md rounded-full text-white transition-all shadow-lg group">
                    <X size={18} className="group-hover:scale-110 transition-transform" />
                </button>
            </div>

            {/* Viewport */}
            <div className="w-full aspect-[4/5] sm:aspect-square bg-gray-900 relative overflow-hidden">
                {!error && <div id={divId} className="w-full h-full object-cover [&>video]:object-cover" />}
                
                {/* HUD Overlay */}
                {!error && (
                    <div className="absolute inset-0 pointer-events-none z-10 flex flex-col items-center justify-center">
                        {/* Scan Box Frame - Wider for 1D Barcodes */}
                        <div className="relative w-[300px] h-[180px] rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.7)]">
                            {/* Animated Corners */}
                            <div className="absolute top-0 left-0 w-10 h-10 border-t-4 border-l-4 border-rose-500 rounded-tl-2xl -mt-1 -ml-1"></div>
                            <div className="absolute top-0 right-0 w-10 h-10 border-t-4 border-r-4 border-rose-500 rounded-tr-2xl -mt-1 -mr-1"></div>
                            <div className="absolute bottom-0 left-0 w-10 h-10 border-b-4 border-l-4 border-rose-500 rounded-bl-2xl -mb-1 -ml-1"></div>
                            <div className="absolute bottom-0 right-0 w-10 h-10 border-b-4 border-r-4 border-rose-500 rounded-br-2xl -mb-1 -mr-1"></div>
                            
                            {/* Scanning Laser */}
                            <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-rose-500/80 shadow-[0_0_15px_rgba(244,63,94,0.8)] animate-scan-line"></div>
                        </div>

                        {/* Hint Text */}
                        <div className="absolute bottom-16 flex flex-col items-center gap-2">
                            <p className="text-white/90 text-[10px] font-black uppercase tracking-[0.2em] bg-black/60 px-4 py-2 rounded-full backdrop-blur-md border border-white/10 shadow-lg">
                                Align Code in Box
                            </p>
                            <p className="text-gray-400 text-[9px] font-bold uppercase tracking-wider bg-black/40 px-3 py-1 rounded-full backdrop-blur-md">
                                {debugInfo}
                            </p>
                        </div>
                    </div>
                )}

                {/* Error State */}
                {error && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-8 text-center bg-gray-900 z-30">
                        <div className="w-20 h-20 bg-rose-500/10 rounded-full flex items-center justify-center mb-6 text-rose-500 border border-rose-500/20 shadow-xl shadow-rose-900/20">
                            {error.includes('Permission') ? <Lock size={40} /> : <AlertCircle size={40} />}
                        </div>
                        <h3 className="text-xl font-black uppercase tracking-tight mb-2">Scanner Issue</h3>
                        <p className="text-sm font-bold text-gray-400 mb-8 leading-relaxed max-w-xs">{error}</p>
                        <div className="flex flex-col gap-3 w-full max-w-xs">
                            <button onClick={() => window.location.reload()} className="w-full py-4 bg-white text-black rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-gray-200 flex items-center justify-center gap-2 transition-all">
                                <RefreshCw size={16} /> Reload App
                            </button>
                            <button onClick={onClose} className="w-full py-4 bg-gray-800 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-gray-700 transition-all">
                                Close
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Footer */}
            {!error && (
                <div className="p-6 flex justify-center items-center gap-8 bg-black border-t border-gray-800">
                    {hasFlash ? (
                        <button 
                            onClick={toggleFlash}
                            className={`flex flex-col items-center gap-2 p-4 rounded-2xl transition-all w-24 border ${isFlashOn ? 'bg-amber-500 border-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.4)]' : 'bg-gray-900 border-gray-800 text-gray-400 hover:bg-gray-800 hover:text-white'}`}
                        >
                            <Flashlight size={24} fill={isFlashOn ? "currentColor" : "none"} />
                            <span className="text-[10px] font-black uppercase tracking-widest">Torch</span>
                        </button>
                    ) : (
                        <div className="text-center opacity-40">
                            <div className="w-12 h-12 bg-gray-900 rounded-2xl flex items-center justify-center mx-auto mb-2"><Flashlight size={20} className="text-gray-600"/></div>
                            <p className="text-[9px] font-black uppercase tracking-widest text-gray-600">No Torch</p>
                        </div>
                    )}
                    
                    <div className="hidden sm:block text-center opacity-40">
                         <div className="w-12 h-12 bg-gray-900 rounded-2xl flex items-center justify-center mx-auto mb-2"><Info size={20} className="text-gray-600"/></div>
                         <p className="text-[9px] font-black uppercase tracking-widest text-gray-600">Help</p>
                    </div>
                </div>
            )}
        </div>
        <style>{`
            #html5-qrcode-reader-overlay video {
                object-fit: cover;
                border-radius: 0;
            }
            .animate-scan-line {
                animation: scan-line 2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
            }
            @keyframes scan-line {
                0% { transform: translateY(-90px); opacity: 0; }
                20% { opacity: 1; }
                80% { opacity: 1; }
                100% { transform: translateY(90px); opacity: 0; }
            }
        `}</style>
    </div>
  );
};
