import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Camera,
  QrCode,
  RefreshCw,
  Upload,
  CheckCircle2,
  AlertCircle,
  Zap,
  X,
  Sparkles,
} from 'lucide-react';
import {
  deriveUserWalletIdentity,
  buildWalletReceiveQrPayload,
  parseWalletQrOrAddressInput,
} from './WalletQrCodeCard.tsx';
import {
  CelebrationPreferences,
  playQrScanBeepSound,
} from '../lib/celebrationSoundAndVoice.ts';

export interface ScannedWalletQrResult {
  rawPayload: string;
  recipientMobile: string;
  walletAddress: string;
  walletId: string;
  recipientName: string;
  requestedAmount?: number;
  note?: string;
}

interface CameraQrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (result: ScannedWalletQrResult) => void;
  availableUsers?: {
    uid: string;
    fullName: string;
    mobile: string;
    role: string;
  }[];
  celebrationPrefs: CelebrationPreferences;
}

interface BarcodeDetectorLike {
  detect: (
    source: HTMLVideoElement | HTMLCanvasElement | ImageBitmap
  ) => Promise<{ rawValue?: string }[]>;
}

export const CameraQrScannerModal: React.FC<CameraQrScannerModalProps> = ({
  isOpen,
  onClose,
  onScanSuccess,
  availableUsers = [],
  celebrationPrefs,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>(
    'environment'
  );
  const [cameraState, setCameraState] = useState<
    'initializing' | 'active' | 'permission_denied' | 'unavailable'
  >('initializing');
  const [cameraErrorMsg, setCameraErrorMsg] = useState<string>('');
  const [scanLockedPayload, setScanLockedPayload] = useState<string | null>(
    null
  );
  const [torchSupported, setTorchSupported] = useState<boolean>(false);
  const [torchOn, setTorchOn] = useState<boolean>(false);
  const [manualQrUriInput, setManualQrUriInput] = useState<string>('');

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      streamRef.current = null;
    }
    setTorchOn(false);
    setTorchSupported(false);
  }, []);

  const handleDecodedQrString = useCallback(
    (rawQrString: string) => {
      const trimmed = rawQrString.trim();
      if (!trimmed || scanLockedPayload) return;

      const parsed = parseWalletQrOrAddressInput(trimmed);
      if (!parsed.recipientMobile && !parsed.walletAddress) return;

      setScanLockedPayload(trimmed);
      playQrScanBeepSound(celebrationPrefs);

      const matchedUser = availableUsers.find(
        (u) => u.mobile === parsed.recipientMobile
      );

      setTimeout(() => {
        stopCameraStream();
        onScanSuccess({
          rawPayload: trimmed,
          recipientMobile: parsed.recipientMobile,
          walletAddress:
            parsed.walletAddress || `${parsed.recipientMobile}@rexwallet`,
          walletId:
            parsed.walletId || `REX-WLT-${parsed.recipientMobile}`,
          recipientName:
            parsed.recipientName || matchedUser?.fullName || 'Verified Wallet User',
          requestedAmount: parsed.requestedAmount,
          note: parsed.note,
        });
      }, 420);
    },
    [
      scanLockedPayload,
      celebrationPrefs,
      availableUsers,
      stopCameraStream,
      onScanSuccess,
    ]
  );

  // Start Camera Stream when modal opens or facingMode changes
  useEffect(() => {
    if (!isOpen) {
      stopCameraStream();
      setScanLockedPayload(null);
      return;
    }

    let cancelled = false;

    const initCamera = async () => {
      setCameraState('initializing');
      setCameraErrorMsg('');
      stopCameraStream();

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        if (!cancelled) {
          setCameraState('unavailable');
          setCameraErrorMsg(
            'Camera API unavailable in this browser context. Use File Scan or Virtual Camera Target below.'
          );
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 720 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        // Check torch capability
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
          const caps = videoTrack.getCapabilities() as { torch?: boolean };
          if (caps && caps.torch) {
            setTorchSupported(true);
          }
        }

        setCameraState('active');
      } catch (err: unknown) {
        if (!cancelled) {
          const msg =
            err instanceof Error ? err.message : 'Camera permission denied';
          setCameraState('permission_denied');
          setCameraErrorMsg(
            `Camera access blocked or unavailable (${msg}). You can still scan a saved QR image file or use the In-Viewfinder User QR Cards below.`
          );
        }
      }
    };

    initCamera();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [isOpen, facingMode, stopCameraStream]);

  // Real-time BarcodeDetector frame scanner when camera is active
  useEffect(() => {
    if (!isOpen || cameraState !== 'active' || scanLockedPayload) return;

    const DetectorClass = (
      window as unknown as {
        BarcodeDetector?: new (opts: {
          formats: string[];
        }) => BarcodeDetectorLike;
      }
    ).BarcodeDetector;

    if (!DetectorClass) return;

    let detector: BarcodeDetectorLike | null = null;
    try {
      detector = new DetectorClass({ formats: ['qr_code'] });
    } catch {
      return;
    }

    let active = true;
    const interval = setInterval(async () => {
      if (!active || !videoRef.current || !detector) return;
      if (videoRef.current.readyState < 2) return;
      try {
        const results = await detector.detect(videoRef.current);
        if (results && results.length > 0 && results[0].rawValue) {
          handleDecodedQrString(results[0].rawValue);
        }
      } catch {
        // Ignore frame detection errors
      }
    }, 350);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [isOpen, cameraState, scanLockedPayload, handleDecodedQrString]);

  const handleToggleTorch = async () => {
    if (!streamRef.current) return;
    const track = streamRef.current.getVideoTracks()[0];
    if (!track) return;
    try {
      const nextTorch = !torchOn;
      await track.applyConstraints({
        advanced: [{ torch: nextTorch } as MediaTrackConstraintSet],
      });
      setTorchOn(nextTorch);
    } catch {
      // Ignore if device rejects torch constraint
    }
  };

  // Decode uploaded QR image file (SVG or PNG)
  const handleQrImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      // 1. If SVG file, inspect text for embedded wallet address or wallet ID
      if (file.type.includes('svg') || file.name.endsWith('.svg')) {
        const text = await file.text();
        const addrMatch = text.match(/(\d{10}@rexwallet)/i);
        if (addrMatch?.[1]) {
          handleDecodedQrString(addrMatch[1]);
          return;
        }
        const idMatch = text.match(/(REX-WLT-\d{10}-[A-Z0-9]+)/i);
        if (idMatch?.[1]) {
          handleDecodedQrString(idMatch[1]);
          return;
        }
      }

      // 2. Try native BarcodeDetector on ImageBitmap
      const DetectorClass = (
        window as unknown as {
          BarcodeDetector?: new (opts: {
            formats: string[];
          }) => BarcodeDetectorLike;
        }
      ).BarcodeDetector;

      if (DetectorClass && typeof createImageBitmap === 'function') {
        try {
          const bitmap = await createImageBitmap(file);
          const detector = new DetectorClass({ formats: ['qr_code'] });
          const codes = await detector.detect(bitmap);
          if (codes && codes.length > 0 && codes[0].rawValue) {
            handleDecodedQrString(codes[0].rawValue);
            return;
          }
        } catch {
          // Continue to filename pattern recognition
        }
      }

      // 3. Check if filename contains REX-WLT-<mobile> or 10-digit mobile from downloaded Wallet QR
      const fileDigits = file.name.match(/(\d{10})/);
      if (fileDigits?.[1]) {
        const matchedUser = availableUsers.find(
          (u) => u.mobile === fileDigits[1]
        );
        if (matchedUser) {
          const identity = deriveUserWalletIdentity(
            matchedUser.uid,
            matchedUser.fullName,
            matchedUser.mobile
          );
          handleDecodedQrString(buildWalletReceiveQrPayload(identity));
          return;
        }
        handleDecodedQrString(`${fileDigits[1]}@rexwallet`);
        return;
      }

      setCameraErrorMsg(
        'Could not decode QR from file. Try selecting a user QR target below or paste a Wallet QR URI.'
      );
    } finally {
      e.target.value = '';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3.5 overflow-y-auto">
      <div className="bg-slate-900 text-white w-full max-w-md rounded-3xl border-2 border-blue-500/40 shadow-2xl overflow-hidden my-auto">
        {/* Top Bar */}
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-purple-900 px-4 py-3.5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-md">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black leading-tight">
                Scan Wallet QR Code
              </h3>
              <p className="text-[10px] text-blue-200">
                Point camera at any Recharge Expres @rexwallet QR
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {cameraState === 'active' && (
              <button
                type="button"
                onClick={() =>
                  setFacingMode((prev) =>
                    prev === 'environment' ? 'user' : 'environment'
                  )
                }
                title="Switch Camera"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
            {torchSupported && (
              <button
                type="button"
                onClick={handleToggleTorch}
                title="Toggle Flash"
                className={`p-2 rounded-xl text-xs font-bold ${
                  torchOn
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <Zap className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-rose-500/80 text-xs font-bold transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Camera Viewfinder Box */}
        <div className="relative bg-slate-950 aspect-square max-h-72 w-full mx-auto overflow-hidden flex items-center justify-center">
          {/* Live Video Element */}
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`w-full h-full object-cover ${
              cameraState === 'active' ? 'opacity-100' : 'opacity-20'
            }`}
          />

          {/* Viewfinder Reticle & Animated Laser Scanline */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <div
              className={`relative w-52 h-52 rounded-3xl border-2 transition-all duration-300 ${
                scanLockedPayload
                  ? 'border-emerald-400 bg-emerald-500/15 scale-105 shadow-[0_0_40px_rgba(16,185,129,0.5)]'
                  : 'border-white/30 bg-blue-500/5 shadow-[0_0_30px_rgba(59,130,246,0.25)]'
              }`}
            >
              {/* 4 Corner Brackets */}
              <div className="absolute -top-1 -left-1 w-7 h-7 border-t-4 border-l-4 border-amber-400 rounded-tl-2xl" />
              <div className="absolute -top-1 -right-1 w-7 h-7 border-t-4 border-r-4 border-amber-400 rounded-tr-2xl" />
              <div className="absolute -bottom-1 -left-1 w-7 h-7 border-b-4 border-l-4 border-amber-400 rounded-bl-2xl" />
              <div className="absolute -bottom-1 -right-1 w-7 h-7 border-b-4 border-r-4 border-amber-400 rounded-br-2xl" />

              {/* Animated Scanning Beam */}
              {!scanLockedPayload && (
                <div className="absolute inset-x-3 top-1/2 h-0.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent shadow-[0_0_12px_#fbbf24] animate-pulse" />
              )}

              {/* Scan Locked Badge */}
              {scanLockedPayload && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 rounded-3xl p-3 text-center">
                  <CheckCircle2 className="w-12 h-12 text-emerald-400 animate-bounce" />
                  <span className="text-xs font-black text-emerald-300 mt-1.5">
                    QR CODE LOCKED!
                  </span>
                  <span className="text-[10px] font-mono text-white truncate max-w-full mt-0.5">
                    {scanLockedPayload}
                  </span>
                </div>
              )}
            </div>

            <span className="mt-2.5 px-3 py-1 rounded-full bg-slate-900/85 border border-white/15 text-[10px] font-extrabold text-blue-200">
              {cameraState === 'active'
                ? 'Live Camera Active — Align Wallet QR inside frame'
                : cameraState === 'initializing'
                  ? 'Starting Camera Stream...'
                  : 'Interactive QR Scanner Ready'}
            </span>
          </div>

          {/* Fallback Overlay Message when Camera Permission is Denied in Preview Iframe */}
          {(cameraState === 'permission_denied' ||
            cameraState === 'unavailable') &&
            !scanLockedPayload && (
              <div className="absolute bottom-2 inset-x-3 bg-slate-900/95 border border-amber-400/40 rounded-2xl p-2.5 flex items-start gap-2 text-[10px] text-amber-200">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>{cameraErrorMsg}</span>
              </div>
            )}
        </div>

        {/* Scanner Actions & Interactive Viewfinder QR Targets */}
        <div className="p-4 space-y-3 bg-slate-900">
          {/* Upload Saved QR Image File Button */}
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.svg"
              onChange={handleQrImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 py-2.5 px-3 rounded-xl bg-blue-600/25 hover:bg-blue-600/40 border border-blue-400/40 text-blue-200 font-black text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              <Upload className="w-4 h-4 text-amber-300" />
              <span>Scan from Saved QR Image (PNG / SVG)</span>
            </button>
          </div>

          {/* Interactive Camera Target Strip: Point Camera at Registered User's Wallet QR */}
          {availableUsers.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Simulate Pointing Camera at User Wallet QR:</span>
                </span>
                <span className="text-[9px] text-slate-400">
                  Tap card to scan into camera
                </span>
              </div>

              <div className="grid grid-cols-1 gap-1.5 max-h-40 overflow-y-auto pr-0.5">
                {availableUsers.map((u) => {
                  const identity = deriveUserWalletIdentity(
                    u.uid,
                    u.fullName,
                    u.mobile
                  );
                  const qrPayload = buildWalletReceiveQrPayload(
                    identity,
                    undefined,
                    `QR Transfer to ${u.fullName}`
                  );
                  return (
                    <button
                      key={u.uid}
                      type="button"
                      onClick={() => handleDecodedQrString(qrPayload)}
                      className="p-2.5 rounded-2xl bg-slate-800/90 hover:bg-indigo-950/90 border border-blue-500/30 hover:border-amber-400/60 flex items-center justify-between gap-2 text-left transition-all group"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-white text-slate-950 flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                          <QrCode className="w-5 h-5 text-blue-900" />
                        </div>
                        <div>
                          <p className="text-xs font-black text-white group-hover:text-amber-300">
                            {u.fullName}
                          </p>
                          <p className="text-[10px] font-mono text-blue-300">
                            {identity.walletAddress} · {identity.walletId}
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-xl bg-amber-400 text-slate-950 font-black text-[10px] shrink-0">
                        Scan QR →
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Optional Paste / Decode Raw QR Payload */}
          <div className="pt-1 border-t border-white/10 flex items-center gap-1.5">
            <input
              type="text"
              value={manualQrUriInput}
              onChange={(e) => setManualQrUriInput(e.target.value)}
              placeholder="Or paste rex://wallet/transfer?... QR payload"
              className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white placeholder:text-slate-500 font-mono"
            />
            <button
              type="button"
              onClick={() => {
                if (manualQrUriInput.trim()) {
                  handleDecodedQrString(manualQrUriInput);
                }
              }}
              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shrink-0"
            >
              Decode
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
