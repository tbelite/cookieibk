
import React, { useEffect, useRef, useState } from 'react';
import { X, AlertCircle, RefreshCw, Loader2, Keyboard, ArrowRight, ArrowLeft } from 'lucide-react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";

interface ScannerProps {
  onScan: (data: string) => void;
  onClose: () => void;
}

const Scanner: React.FC<ScannerProps> = ({ onScan, onClose }) => {
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  
  // Manual Input State
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualCode, setManualCode] = useState('');

  // Sound effect for successful scan
  const playScanSound = () => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, audioContext.currentTime); // High beep
      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.00001, audioContext.currentTime + 0.1);
      
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.1);
    } catch (e) {
      console.warn("Audio play failed", e);
    }
  };

  useEffect(() => {
    // If Manual Input is active, do NOT start the camera logic
    if (showManualInput) {
        return;
    }

    const scannerId = "qr-reader";
    let isMounted = true;
    let scannerInstance: Html5Qrcode | null = null;

    const startScanner = async () => {
      // Delay start slightly to ensure DOM is ready and previous cleanup finished
      await new Promise(r => setTimeout(r, 100));
      if (!isMounted) return;
      
      setIsInitializing(true);
      setError(null);

      try {
        // Create new instance
        const html5QrCode = new Html5Qrcode(scannerId);
        scannerInstance = html5QrCode;

        const config = {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: window.innerHeight / window.innerWidth,
            formatsToSupport: [ Html5QrcodeSupportedFormats.QR_CODE ]
        };

        // Start scanning
        await html5QrCode.start(
            { facingMode: facingMode },
            config,
            (decodedText) => {
                if (isMounted) {
                    playScanSound();
                    if (navigator.vibrate) navigator.vibrate(200);
                    onScan(decodedText);
                    // Note: We don't stop here automatically to allow continuous scanning if needed, 
                    // or the parent component will unmount us (triggering cleanup) if it wants to close.
                }
            },
            () => {
                // Ignore frame errors
            }
        );

        if (isMounted) {
            setPermissionGranted(true);
            setIsInitializing(false);
        }

      } catch (err: any) {
         console.warn("Scanner initialization warning:", err);
         if (isMounted) {
            setPermissionGranted(false);
            setIsInitializing(false);
            
            // Only show error if it's a permission issue
            if (err.name === 'NotAllowedError' || err.name === 'NotFoundError') {
                 setError("Camera access denied or camera not found.");
            }
         }
      }
    };

    startScanner();

    // CLEANUP
    return () => {
        isMounted = false;
        if (scannerInstance) {
            try {
                // Check state before stopping to avoid "Cannot stop..." errors
                // 2 = SCANNING, 3 = PAUSED
                const state = (scannerInstance as any).getState();
                if (state === 2 || state === 3) {
                    scannerInstance.stop()
                        .then(() => scannerInstance?.clear())
                        .catch((err) => {
                            console.log("Scanner stop suppressed:", err);
                            try { scannerInstance?.clear(); } catch(e) {}
                        });
                } else {
                    // Not running, just clear
                    scannerInstance.clear();
                }
            } catch (e) {
                // Fallback catch for any synchronous errors during stop/clear
                console.warn("Scanner cleanup error:", e);
                try { scannerInstance?.clear(); } catch(e2) {}
            }
        }
    };
  }, [facingMode, showManualInput]); 

  const toggleCamera = () => {
      setFacingMode(prev => prev === 'environment' ? 'user' : 'environment');
  };

  const handleManualSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (manualCode.trim().length > 0) {
          playScanSound();
          onScan(manualCode.trim());
      }
  };

  return (
    <div className="absolute inset-0 z-50 bg-black flex flex-col font-sans w-full h-full">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-start z-[60] bg-gradient-to-b from-black/90 via-black/60 to-transparent pt-12">
        <div>
          <h3 className="font-serif font-bold text-2xl text-white tracking-wide">Scan Code</h3>
          <p className="text-xs text-[var(--primary-color)] uppercase tracking-[0.2em] font-bold mt-1">Acquire Stars</p>
        </div>
        <button 
          onClick={(e) => {
              e.stopPropagation();
              onClose();
          }}
          className="bg-white/10 backdrop-blur-xl px-5 py-3 rounded-full text-white hover:bg-white/20 transition-colors border border-white/10 shadow-lg cursor-pointer active:scale-95 flex items-center gap-2 min-w-[100px] justify-center"
        >
          <ArrowLeft size={18} />
          <span className="text-xs font-bold uppercase tracking-widest">Return</span>
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 relative overflow-hidden bg-[#050505] flex flex-col">
        
        {/* MANUAL INPUT VIEW (Overlays everything when active) */}
        {showManualInput ? (
            <div className="absolute inset-0 z-[70] bg-[#111] flex flex-col items-center justify-center p-8 animate-fade-in">
                <div className="w-full max-w-sm">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-2xl font-serif font-bold text-white">Enter ID</h3>
                        <button onClick={() => setShowManualInput(false)} className="p-2 bg-white/5 rounded-full text-gray-400 hover:text-white">
                            <X size={20}/>
                        </button>
                    </div>
                    
                    <form onSubmit={handleManualSubmit} className="space-y-4">
                        <div className="bg-black border border-white/20 rounded-2xl p-2 flex items-center focus-within:border-[var(--primary-color)] transition-colors">
                             <input 
                                type="text" 
                                inputMode="numeric"
                                pattern="[0-9]*"
                                value={manualCode}
                                onChange={(e) => setManualCode(e.target.value)}
                                placeholder="Member ID (e.g. 123456)"
                                className="flex-1 bg-transparent px-4 py-3 text-white text-xl font-mono outline-none placeholder:text-gray-700"
                                autoFocus
                             />
                        </div>
                        <button 
                            type="submit"
                            disabled={!manualCode.trim()}
                            className="w-full bg-[var(--primary-color)] text-black py-4 rounded-xl font-bold uppercase tracking-widest text-sm hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg"
                        >
                            Confirm ID <ArrowRight size={16} />
                        </button>
                    </form>
                    
                    <div className="mt-8 text-center">
                        <p className="text-gray-600 text-xs">Enter the 6-digit code from the guest's card.</p>
                    </div>
                </div>
            </div>
        ) : (
            /* CAMERA VIEW */
            <div className="absolute inset-0 flex items-center justify-center bg-black">
                {/* ID for Html5Qrcode */}
                <div id="qr-reader" className="w-full h-full object-cover"></div>

                {isInitializing && (
                    <div className="absolute inset-0 flex items-center justify-center z-10 bg-black/50">
                        <div className="flex flex-col items-center">
                            <Loader2 size={48} className="mb-4 text-[var(--primary-color)] animate-spin" />
                            <p className="text-white text-xs font-bold uppercase tracking-widest">Starting Camera...</p>
                        </div>
                    </div>
                )}

                {!isInitializing && error && (
                   <div className="absolute inset-0 flex items-center justify-center z-20 bg-black/80 p-8">
                       <div className="text-red-400 flex flex-col items-center text-center max-w-xs">
                        <AlertCircle size={48} className="mb-4" />
                        <p className="font-bold mb-2 font-serif text-xl">Camera Error</p>
                        <p className="text-xs text-gray-400 leading-relaxed mb-6">{error}</p>
                        <button onClick={() => setShowManualInput(true)} className="bg-white/10 text-white px-6 py-3 rounded-full text-xs font-bold uppercase tracking-widest">
                            Use Manual Entry
                        </button>
                      </div>
                  </div>
                )}

                {/* Overlay UI when scanning */}
                {permissionGranted && !error && !isInitializing && (
                    <>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-72 h-72 border border-white/20 rounded-[2.5rem] flex items-center justify-center shadow-[0_0_100px_rgba(0,0,0,0.5)] pointer-events-none">
                            <div className="absolute top-0 left-0 w-12 h-12 border-t-2 border-l-2 border-[var(--primary-color)] -mt-0.5 -ml-0.5 rounded-tl-[2rem]"></div>
                            <div className="absolute top-0 right-0 w-12 h-12 border-t-2 border-r-2 border-[var(--primary-color)] -mt-0.5 -mr-0.5 rounded-tr-[2rem]"></div>
                            <div className="absolute bottom-0 left-0 w-12 h-12 border-b-2 border-l-2 border-[var(--primary-color)] -mb-0.5 -ml-0.5 rounded-bl-[2rem]"></div>
                            <div className="absolute bottom-0 right-0 w-12 h-12 border-b-2 border-r-2 border-[var(--primary-color)] -mb-0.5 -mr-0.5 rounded-br-[2rem]"></div>
                            <div className="absolute w-[90%] h-[2px] bg-[var(--primary-color)] shadow-[0_0_20px_rgba(var(--primary-rgb),1)] animate-[scan_2s_ease-in-out_infinite] opacity-80"></div>
                        </div>

                        <button 
                            onClick={toggleCamera}
                            className="absolute bottom-32 right-8 z-30 bg-black/40 backdrop-blur-md p-4 rounded-full border border-white/10 hover:bg-black/60 transition-all text-white shadow-lg"
                        >
                            <RefreshCw size={20} />
                        </button>
                    </>
                )}
            </div>
        )}
      </div>

      {/* Footer Controls */}
      {!showManualInput && (
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black via-black/95 to-transparent pt-24 pb-12 px-8 flex flex-col items-center z-[60]">
            <p className="text-gray-400 text-xs text-center max-w-xs leading-relaxed font-light tracking-wide mb-6">
              Align the User QR Code within the frame.
            </p>
            
            <button 
                onClick={() => setShowManualInput(true)}
                className="flex items-center gap-2 text-white bg-white/10 backdrop-blur-md border border-white/10 px-8 py-4 rounded-full text-xs font-bold uppercase tracking-widest hover:bg-white/20 transition-all shadow-lg active:scale-95"
            >
                <Keyboard size={16} />
                Enter ID Manually
            </button>
          </div>
      )}

      <style>{`
        #qr-reader video {
            object-fit: cover !important;
            width: 100% !important;
            height: 100% !important;
            border-radius: 0 !important;
        }
        @keyframes scan {
          0%, 100% { top: 10%; opacity: 0; }
          10% { opacity: 1; }
          50% { top: 90%; opacity: 1; }
          90% { opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export default Scanner;
