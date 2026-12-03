import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Download,
  Share2,
  Volume2,
  VolumeX,
  Sparkles,
  Wallet,
  ShieldCheck,
  X,
  Vibrate,
  Languages,
  Play,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import {
  CelebrationPreferences,
  ReceiptTransactionData,
  generateReceiptPngBlob,
  playRechargeSuccessSound,
  playRechargeFailedSound,
  playRechargePendingSound,
  announceWalletCreditVoice,
  buildWalletCreditSpeechSentences,
  stopAllVoiceAnnouncements,
} from '../lib/celebrationSoundAndVoice.ts';

export interface ActiveRechargeSuccessCelebration {
  eventId: string;
  txnRef: string;
  operatorRefId: string;
  serviceCategory: string;
  operatorName: string;
  targetIdentifier: string;
  circle: string;
  amount: number;
  cashbackAmount: number;
  planDescription: string;
  timestamp: string;
  customerName: string;
  updatedWalletBalance?: number;
}

export interface ActiveRechargeFailedStatus {
  eventId: string;
  txnRef: string;
  apiTransactionId?: string;
  serviceCategory: string;
  operatorName: string;
  targetIdentifier: string;
  amount: number;
  failureReason: string;
  refundStatus: 'none' | 'refunded' | 'not_applicable';
  refundTransactionId?: string;
  refundAmount?: number;
  updatedWalletBalance?: number;
  timestamp: string;
}

export interface ActiveRechargePendingStatus {
  eventId: string;
  txnRef: string;
  apiTransactionId?: string;
  serviceCategory: string;
  operatorName: string;
  targetIdentifier: string;
  amount: number;
  pendingReason: string;
  updatedWalletBalance?: number;
  timestamp: string;
}

export interface ActiveWalletCreditCelebration {
  eventId: string;
  orderId: string;
  txnId: string;
  bankTxnId: string;
  creditedAmount: number;
  updatedWalletBalance: number;
  paymentMode: string;
  timestamp: string;
  customerName: string;
}

interface CelebrationOverlayProps {
  rechargeCelebration: ActiveRechargeSuccessCelebration | null;
  rechargeFailedStatus?: ActiveRechargeFailedStatus | null;
  rechargePendingStatus?: ActiveRechargePendingStatus | null;
  walletCreditCelebration: ActiveWalletCreditCelebration | null;
  onDismissRecharge: () => void;
  onDismissFailed?: () => void;
  onDismissPending?: () => void;
  onPollPendingStatus?: (txnRef: string) => Promise<void> | void;
  onDismissWalletCredit: () => void;
  prefs: CelebrationPreferences;
  onUpdatePrefs: (next: CelebrationPreferences) => void;
}

interface FireworksParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  decay: number;
  isConfetti: boolean;
  rotation: number;
  rotationSpeed: number;
}

const FLOATING_RUPEE_POSITIONS = [
  { left: '10%', delay: '0s', duration: '3.2s', size: 'text-2xl' },
  { left: '24%', delay: '0.4s', duration: '2.9s', size: 'text-3xl' },
  { left: '38%', delay: '0.8s', duration: '3.5s', size: 'text-xl' },
  { left: '54%', delay: '0.2s', duration: '3.1s', size: 'text-3xl' },
  { left: '68%', delay: '0.6s', duration: '2.8s', size: 'text-2xl' },
  { left: '82%', delay: '0.3s', duration: '3.4s', size: 'text-3xl' },
  { left: '90%', delay: '0.9s', duration: '3.0s', size: 'text-xl' },
];

export const CelebrationAndVoiceOverlay: React.FC<CelebrationOverlayProps> = ({
  rechargeCelebration,
  rechargeFailedStatus = null,
  rechargePendingStatus = null,
  walletCreditCelebration,
  onDismissRecharge,
  onDismissFailed,
  onDismissPending,
  onPollPendingStatus,
  onDismissWalletCredit,
  prefs,
  onUpdatePrefs,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [countedAmount, setCountedAmount] = useState<number>(0);
  const [countedBalance, setCountedBalance] = useState<number>(0);
  const [receiptActionMsg, setReceiptActionMsg] = useState<string | null>(null);
  const [isGeneratingReceipt, setIsGeneratingReceipt] =
    useState<boolean>(false);
  const [pollCountdown, setPollCountdown] = useState<number>(5);
  const [isPollingNow, setIsPollingNow] = useState<boolean>(false);

  const activeMode = rechargeCelebration
    ? 'recharge_success'
    : rechargeFailedStatus
      ? 'recharge_failed'
      : rechargePendingStatus
        ? 'recharge_pending'
        : walletCreditCelebration
          ? 'wallet_credit'
          : null;

  const onPollPendingStatusRef = useRef(onPollPendingStatus);
  onPollPendingStatusRef.current = onPollPendingStatus;

  // Automatic 5-second Saral /RechargeStatus polling while PENDING modal is open
  useEffect(() => {
    if (
      activeMode !== 'recharge_pending' ||
      !rechargePendingStatus ||
      !onPollPendingStatusRef.current
    ) {
      return;
    }
    const pendingTxnRef = rechargePendingStatus.txnRef;
    let remaining = 5;
    setPollCountdown(5);

    const intervalId = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        remaining = 5;
        setPollCountdown(5);
        const pollFn = onPollPendingStatusRef.current;
        if (pollFn) {
          setIsPollingNow(true);
          Promise.resolve(pollFn(pendingTxnRef)).finally(() => {
            setIsPollingNow(false);
          });
        }
      } else {
        setPollCountdown(remaining);
      }
    }, 1000);

    return () => clearInterval(intervalId);
  }, [activeMode, rechargePendingStatus?.txnRef]);

  const targetAmount = rechargeCelebration
    ? rechargeCelebration.amount
    : walletCreditCelebration
      ? walletCreditCelebration.creditedAmount
      : 0;

  const targetBalance = walletCreditCelebration
    ? walletCreditCelebration.updatedWalletBalance
    : rechargeCelebration?.updatedWalletBalance || 0;

  // Smooth Number Counting Animation from 0 to targetAmount
  useEffect(() => {
    if (
      (activeMode !== 'recharge_success' && activeMode !== 'wallet_credit') ||
      targetAmount <= 0
    ) {
      setCountedAmount(0);
      setCountedBalance(0);
      return;
    }

    let rafId = 0;
    const durationMs = 1150;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setCountedAmount(Number((targetAmount * eased).toFixed(2)));
      if (targetBalance > 0) {
        setCountedBalance(Number((targetBalance * eased).toFixed(2)));
      }
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setCountedAmount(targetAmount);
        setCountedBalance(targetBalance);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [activeMode, targetAmount, targetBalance]);

  // Lightweight 60fps Celebratory Fireworks & Golden Confetti Canvas Effect (ONLY for verified SUCCESS / WALLET CREDIT)
  useEffect(() => {
    if (
      (activeMode !== 'recharge_success' && activeMode !== 'wallet_credit') ||
      !prefs.celebrationAnimation
    ) {
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    const width = (canvas.width = window.innerWidth);
    const height = (canvas.height = window.innerHeight);

    const palette = [
      '#FBBF24', // Gold
      '#F59E0B', // Amber
      '#10B981', // Emerald
      '#34D399', // Mint
      '#60A5FA', // Sky Blue
      '#A78BFA', // Purple
      '#FDE047', // Bright Yellow
    ];

    const particles: FireworksParticle[] = [];

    const spawnCelebrationBurst = (cx: number, cy: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
        const speed = 2.2 + Math.random() * 5.8;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          color: palette[i % palette.length],
          size: 3 + Math.random() * 4.5,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.01,
          isConfetti: i % 2 === 0,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.16,
        });
      }
    };

    // Initial celebratory bursts
    spawnCelebrationBurst(width * 0.5, height * 0.28, 42);
    const t1 = setTimeout(
      () => spawnCelebrationBurst(width * 0.25, height * 0.32, 30),
      260
    );
    const t2 = setTimeout(
      () => spawnCelebrationBurst(width * 0.75, height * 0.32, 30),
      520
    );
    const t3 = setTimeout(
      () => spawnCelebrationBurst(width * 0.5, height * 0.22, 36),
      880
    );

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.09; // gentle gravity
        p.vx *= 0.985;
        p.alpha -= p.decay;
        p.rotation += p.rotationSpeed;

        if (p.alpha <= 0.02) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.isConfetti) {
          ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (particles.length > 0) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      cancelAnimationFrame(animationFrameId);
    };
  }, [activeMode, prefs.celebrationAnimation]);

  if (!activeMode) return null;

  const handleDownloadReceipt = async () => {
    if (!rechargeCelebration) return;
    setIsGeneratingReceipt(true);
    try {
      const receiptData: ReceiptTransactionData = {
        txnRef: rechargeCelebration.txnRef,
        operatorRefId: rechargeCelebration.operatorRefId,
        serviceCategory: rechargeCelebration.serviceCategory,
        operatorName: rechargeCelebration.operatorName,
        targetIdentifier: rechargeCelebration.targetIdentifier,
        circle: rechargeCelebration.circle,
        amount: rechargeCelebration.amount,
        cashbackAmount: rechargeCelebration.cashbackAmount,
        planDescription: rechargeCelebration.planDescription,
        timestamp: rechargeCelebration.timestamp,
        customerName: rechargeCelebration.customerName,
      };
      const blob = await generateReceiptPngBlob(receiptData);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `RechargeExpres-Receipt-${rechargeCelebration.txnRef}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setReceiptActionMsg(
        `Receipt downloaded (${rechargeCelebration.txnRef}.png)`
      );
    } catch {
      setReceiptActionMsg('Unable to generate receipt image.');
    } finally {
      setIsGeneratingReceipt(false);
    }
  };

  const handleShareReceipt = async () => {
    if (!rechargeCelebration) return;
    setIsGeneratingReceipt(true);
    const shareTitle = `Zeropoisa Receipt - ${rechargeCelebration.txnRef}`;
    const shareText = `Zeropoisa Payment Successful!\nAmount: ₹${rechargeCelebration.amount.toFixed(2)}\nOperator: ${rechargeCelebration.operatorName}\nNumber/ID: ${rechargeCelebration.targetIdentifier}\nTransaction ID: ${rechargeCelebration.txnRef}\nDate: ${rechargeCelebration.timestamp}`;

    try {
      const receiptData: ReceiptTransactionData = {
        txnRef: rechargeCelebration.txnRef,
        operatorRefId: rechargeCelebration.operatorRefId,
        serviceCategory: rechargeCelebration.serviceCategory,
        operatorName: rechargeCelebration.operatorName,
        targetIdentifier: rechargeCelebration.targetIdentifier,
        circle: rechargeCelebration.circle,
        amount: rechargeCelebration.amount,
        cashbackAmount: rechargeCelebration.cashbackAmount,
        planDescription: rechargeCelebration.planDescription,
        timestamp: rechargeCelebration.timestamp,
        customerName: rechargeCelebration.customerName,
      };
      const blob = await generateReceiptPngBlob(receiptData);
      const fileName = `RechargeExpres-Receipt-${rechargeCelebration.txnRef}.png`;
      const receiptFile = new File([blob], fileName, { type: 'image/png' });

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function'
      ) {
        if (
          typeof navigator.canShare === 'function' &&
          navigator.canShare({ files: [receiptFile] })
        ) {
          await navigator.share({
            title: shareTitle,
            text: shareText,
            files: [receiptFile],
          });
          setReceiptActionMsg('Shared receipt image via Web Share!');
          setIsGeneratingReceipt(false);
          return;
        }
        await navigator.share({
          title: shareTitle,
          text: shareText,
        });
        setReceiptActionMsg('Shared receipt details via Web Share!');
        setIsGeneratingReceipt(false);
        return;
      }

      // Fallback: download PNG and copy receipt summary
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
      }
      setReceiptActionMsg('Saved receipt PNG & copied summary to clipboard!');
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        setReceiptActionMsg('Share cancelled.');
      } else {
        setReceiptActionMsg('Receipt copied to clipboard.');
      }
    } finally {
      setIsGeneratingReceipt(false);
    }
  };

  const backdropClass =
    activeMode === 'recharge_failed'
      ? 'bg-gradient-to-br from-rose-950/95 via-red-950/95 to-slate-950/95'
      : activeMode === 'recharge_pending'
        ? 'bg-gradient-to-br from-amber-950/95 via-orange-950/95 to-slate-950/95'
        : 'bg-gradient-to-br from-emerald-950/95 via-indigo-950/95 to-purple-950/95';

  return (
    <div className={`fixed inset-0 z-50 ${backdropClass} backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto`}>
      {/* Celebratory Fireworks & Golden Confetti Canvas (Success only) */}
      {(activeMode === 'recharge_success' || activeMode === 'wallet_credit') && (
        <canvas
          ref={canvasRef}
          className="fixed inset-0 pointer-events-none z-0"
        />
      )}

      {/* Ambient Glowing Orbs + Floating Rupee Symbols */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div
          className={`absolute -top-20 -left-20 w-80 h-80 rounded-full blur-3xl animate-pulse ${
            activeMode === 'recharge_failed'
              ? 'bg-rose-500/25'
              : activeMode === 'recharge_pending'
                ? 'bg-amber-500/25'
                : 'bg-emerald-500/25'
          }`}
        />
        <div
          className={`absolute -bottom-20 -right-20 w-80 h-80 rounded-full blur-3xl animate-pulse ${
            activeMode === 'recharge_failed'
              ? 'bg-red-600/25'
              : activeMode === 'recharge_pending'
                ? 'bg-orange-500/25'
                : 'bg-purple-500/25'
          }`}
        />

        {(activeMode === 'recharge_success' || activeMode === 'wallet_credit') &&
          FLOATING_RUPEE_POSITIONS.map((item, idx) => (
            <span
              key={idx}
              style={{
                left: item.left,
                animationDelay: item.delay,
                animationDuration: item.duration,
              }}
              className={`absolute bottom-8 ${item.size} font-black text-amber-300/35 animate-bounce select-none`}
            >
              ₹
            </span>
          ))}
      </div>

      {/* ===================================================================== */}
      {/* MODE 1: FULL-SCREEN RECHARGE / BILL PAYMENT SUCCESSFUL ANIMATION      */}
      {/* ===================================================================== */}
      {rechargeCelebration && (
        <div className="relative z-10 w-full max-w-md rounded-3xl bg-gradient-to-b from-emerald-950/95 via-slate-900/95 to-indigo-950/95 border-2 border-emerald-400/60 shadow-[0_0_60px_rgba(16,185,129,0.45)] p-5 text-white text-center space-y-4 my-auto">
          {/* Top Bar Controls */}
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Backend Verified Success</span>
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = {
                    ...prefs,
                    rechargeSuccessSound: !prefs.rechargeSuccessSound,
                  };
                  onUpdatePrefs(next);
                  if (next.rechargeSuccessSound) {
                    playRechargeSuccessSound(next, {
                      amount: rechargeCelebration.amount,
                      operatorName: rechargeCelebration.operatorName,
                    });
                  }
                }}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-amber-300 text-xs"
                title="Toggle Celebration Sound"
              >
                {prefs.rechargeSuccessSound ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                )}
              </button>
              <button
                type="button"
                onClick={onDismissRecharge}
                className="p-2 rounded-xl bg-white/10 hover:bg-rose-500/80 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Animated Glowing Green Tick Mark & Golden Halo */}
          <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
            <div className="absolute inset-0 rounded-full bg-emerald-400/30 animate-ping" />
            <div className="absolute -inset-2 rounded-full bg-gradient-to-r from-amber-400/40 via-emerald-400/40 to-purple-500/40 blur-md animate-pulse" />
            <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-600 border-4 border-amber-300 shadow-[0_0_35px_rgba(16,185,129,0.85)] flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10 text-white stroke-[2.5]" />
            </div>
          </div>

          {/* Large Animated SUCCESSFUL Headline */}
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1 text-amber-300 text-xs font-black uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Zeropoisa Superfast Expres</span>
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-wider bg-gradient-to-r from-amber-200 via-emerald-300 to-amber-300 bg-clip-text text-transparent">
              RECHARGE SUCCESSFUL
            </h2>
            <p className="text-xs text-blue-200 font-bold">
              {rechargeCelebration.serviceCategory.toUpperCase()} PAYMENT
              CONFIRMED
            </p>
          </div>

          {/* =============================================================== */}
          {/* RECHARGE EXPRES HIGH-SPEED RUNNING TRAIN ANIMATION STAGE        */}
          {/* =============================================================== */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-900 border border-amber-400/50 shadow-inner pt-2.5 pb-4 px-3">
            <style>{`
              @keyframes rexTrainRun {
                0% { transform: translateX(-115%); }
                100% { transform: translateX(125%); }
              }
              @keyframes rexTrackMove {
                0% { background-position: 0 0; }
                100% { background-position: -48px 0; }
              }
              @keyframes rexWheelSpin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
              }
            `}</style>

            {/* Top Track Status Bar + Horn Replay Button */}
            <div className="flex items-center justify-between text-[10px] font-black mb-2 relative z-10">
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                <span>SIGNAL GREEN · SUPERFAST EXPRES</span>
              </span>
              <button
                type="button"
                onClick={() =>
                  playRechargeSuccessSound(
                    { ...prefs, rechargeSuccessSound: true },
                    {
                      amount: rechargeCelebration.amount,
                      operatorName: rechargeCelebration.operatorName,
                    }
                  )
                }
                className="px-2.5 py-0.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] flex items-center gap-1 shadow-xs cursor-pointer"
              >
                <Volume2 className="w-3 h-3" />
                <span>Blow Train Horn</span>
              </button>
            </div>

            {/* Overhead Electric Wire */}
            <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-amber-300/50 to-transparent mb-2" />

            {/* Moving High-Speed Express Train SVG */}
            <div className="relative h-14 w-full overflow-hidden">
              {/* Speed lines in background */}
              <div className="absolute inset-y-2 inset-x-0 flex flex-col justify-between pointer-events-none opacity-35">
                <div className="h-[1.5px] w-24 bg-gradient-to-r from-transparent to-amber-300 animate-pulse ml-4" />
                <div className="h-[1.5px] w-32 bg-gradient-to-r from-transparent to-emerald-400 animate-pulse ml-24" />
                <div className="h-[1.5px] w-20 bg-gradient-to-r from-transparent to-blue-400 animate-pulse ml-12" />
              </div>

              <div
                style={{
                  animation: 'rexTrainRun 3.1s linear infinite',
                }}
                className="absolute top-0.5 left-0 flex items-end"
              >
                <svg
                  width="270"
                  height="52"
                  viewBox="0 0 270 52"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="drop-shadow-[0_0_12px_rgba(251,191,36,0.45)]"
                >
                  {/* Rear Coach */}
                  <rect
                    x="4"
                    y="10"
                    width="96"
                    height="28"
                    rx="6"
                    fill="url(#coachGrad)"
                    stroke="#FBBF24"
                    strokeWidth="1.5"
                  />
                  {/* Rear Coach Stripe */}
                  <rect x="6" y="25" width="92" height="4" fill="#FBBF24" />
                  {/* Rear Coach Windows */}
                  <rect x="14" y="15" width="14" height="7" rx="2" fill="#E0F2FE" />
                  <rect x="33" y="15" width="14" height="7" rx="2" fill="#E0F2FE" />
                  <rect x="52" y="15" width="14" height="7" rx="2" fill="#E0F2FE" />
                  <rect x="71" y="15" width="14" height="7" rx="2" fill="#E0F2FE" />
                  <text
                    x="52"
                    y="35"
                    fill="#A7F3D0"
                    fontSize="6.5"
                    fontWeight="900"
                    textAnchor="middle"
                  >
                    INSTANT SUCCESS
                  </text>

                  {/* Coupler */}
                  <rect x="100" y="24" width="7" height="6" fill="#94A3B8" />

                  {/* Front Aerodynamic Bullet Locomotive */}
                  <path
                    d="M107 14C107 10.6863 109.686 8 113 8H206C219 8 233 17 244 27C247.5 30 246 38 240 38H107V14Z"
                    fill="url(#locoGrad)"
                    stroke="#FDE047"
                    strokeWidth="1.7"
                  />
                  {/* Pantograph on Roof */}
                  <path
                    d="M128 8L135 2L143 8M131 2H140"
                    stroke="#FDE047"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                  {/* Golden & Emerald Express Ribbon */}
                  <path
                    d="M108 25H238L243 29H108V25Z"
                    fill="#FBBF24"
                  />
                  {/* Cockpit Windshield */}
                  <path
                    d="M214 12H224L236 22H214V12Z"
                    fill="#38BDF8"
                    stroke="#BAE6FD"
                    strokeWidth="1"
                  />
                  {/* Locomotive Windows & Branding */}
                  <rect x="116" y="13" width="13" height="7" rx="2" fill="#FEF08A" />
                  <rect x="133" y="13" width="13" height="7" rx="2" fill="#FEF08A" />
                  <rect x="150" y="13" width="13" height="7" rx="2" fill="#FEF08A" />
                  <text
                    x="170"
                    y="35"
                    fill="#FFFFFF"
                    fontSize="7.5"
                    fontWeight="900"
                    letterSpacing="0.6"
                    textAnchor="middle"
                  >
                    ZEROPOISA EXPRES
                  </text>

                  {/* High-Beam Headlight Cone */}
                  <polygon
                    points="244,29 270,20 270,38"
                    fill="url(#beamGrad)"
                  />

                  {/* Wheels Rear Coach */}
                  <circle cx="24" cy="41" r="5" fill="#1E293B" stroke="#FBBF24" strokeWidth="1.8" />
                  <circle cx="42" cy="41" r="5" fill="#1E293B" stroke="#FBBF24" strokeWidth="1.8" />
                  <circle cx="76" cy="41" r="5" fill="#1E293B" stroke="#FBBF24" strokeWidth="1.8" />

                  {/* Wheels Locomotive */}
                  <circle cx="128" cy="41" r="5" fill="#1E293B" stroke="#34D399" strokeWidth="1.8" />
                  <circle cx="152" cy="41" r="5" fill="#1E293B" stroke="#34D399" strokeWidth="1.8" />
                  <circle cx="192" cy="41" r="5" fill="#1E293B" stroke="#34D399" strokeWidth="1.8" />
                  <circle cx="218" cy="41" r="5" fill="#1E293B" stroke="#34D399" strokeWidth="1.8" />

                  <defs>
                    <linearGradient id="coachGrad" x1="4" y1="10" x2="100" y2="38" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#1E3A8A" />
                      <stop offset="1" stopColor="#065F46" />
                    </linearGradient>
                    <linearGradient id="locoGrad" x1="107" y1="8" x2="245" y2="38" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#059669" />
                      <stop offset="0.55" stopColor="#1D4ED8" />
                      <stop offset="1" stopColor="#047857" />
                    </linearGradient>
                    <linearGradient id="beamGrad" x1="244" y1="29" x2="270" y2="29" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#FEF08A" stopOpacity="0.95" />
                      <stop offset="1" stopColor="#FEF08A" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>

            {/* Steel Railway Track + Moving Sleepers */}
            <div className="w-full h-1 bg-gradient-to-r from-slate-400 via-amber-200 to-slate-400 rounded-full" />
            <div
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, rgba(251,191,36,0.75) 0px, rgba(251,191,36,0.75) 10px, transparent 10px, transparent 24px)',
                backgroundSize: '48px 100%',
                animation: 'rexTrackMove 0.45s linear infinite',
              }}
              className="w-full h-1.5 mt-0.5 opacity-80"
            />
          </div>

          {/* Counting Recharge Amount Display */}
          <div className="py-3 px-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs space-y-1">
            <span className="text-[10px] uppercase tracking-widest text-blue-200 font-extrabold block">
              Confirmed Amount Paid
            </span>
            <div className="text-4xl font-black text-amber-300 tracking-tight">
              ₹{countedAmount.toFixed(2)}
            </div>
            {rechargeCelebration.cashbackAmount > 0 && (
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-[11px] font-black">
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>
                  +₹{rechargeCelebration.cashbackAmount.toFixed(2)} Instant
                  Cashback Credited
                </span>
              </div>
            )}
          </div>

          {/* Operator Name, Mobile Number, Transaction ID & Date/Time */}
          <div className="rounded-2xl bg-slate-950/75 border border-blue-400/25 p-3.5 text-left space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-bold">Operator / Biller</span>
              <span className="font-black text-white">
                {rechargeCelebration.operatorName}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-bold">
                Mobile / Consumer No.
              </span>
              <span className="font-mono font-black text-amber-300 text-sm">
                {rechargeCelebration.targetIdentifier}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-bold">Circle / Region</span>
              <span className="font-bold text-blue-200">
                {rechargeCelebration.circle}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1.5 border-t border-white/10">
              <span className="text-slate-400 font-bold">Transaction ID</span>
              <span className="font-mono font-black text-emerald-300">
                {rechargeCelebration.txnRef}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-bold">Operator Ref ID</span>
              <span className="font-mono text-[11px] text-blue-200">
                {rechargeCelebration.operatorRefId}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-bold">Date & Time</span>
              <span className="text-[11px] font-bold text-slate-300">
                {rechargeCelebration.timestamp}
              </span>
            </div>
            {typeof rechargeCelebration.updatedWalletBalance === 'number' && (
              <div className="flex items-center justify-between pt-1.5 border-t border-white/10">
                <span className="text-slate-400 font-bold">Updated Wallet Balance</span>
                <span className="font-mono font-black text-amber-300">
                  ₹{rechargeCelebration.updatedWalletBalance.toFixed(2)}
                </span>
              </div>
            )}
          </div>

          {receiptActionMsg && (
            <div className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-extrabold">
              {receiptActionMsg}
            </div>
          )}

          {/* Download Receipt & Share Receipt Buttons */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadReceipt}
              disabled={isGeneratingReceipt}
              className="py-2.5 px-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-black text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              <Download className="w-4 h-4 text-amber-300" />
              <span>Download Receipt</span>
            </button>

            <button
              type="button"
              onClick={handleShareReceipt}
              disabled={isGeneratingReceipt}
              className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md transition-all"
            >
              <Share2 className="w-4 h-4" />
              <span>Share Receipt</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onDismissRecharge}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 font-black text-xs shadow-lg"
          >
            Done · Continue to Zeropoisa
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODE 1B: RED RECHARGE FAILED ANIMATION & AUTO-REFUND CONFIRMATION     */}
      {/* ===================================================================== */}
      {!rechargeCelebration && rechargeFailedStatus && (
        <div className="relative z-10 w-full max-w-md rounded-3xl bg-gradient-to-b from-rose-950/95 via-slate-950/95 to-red-950/95 border-2 border-rose-500/70 shadow-[0_0_60px_rgba(244,63,94,0.45)] p-5 text-white text-center space-y-4 my-auto">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/20 border border-rose-400/50 text-rose-200 text-[10px] font-black uppercase tracking-wider">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Confirmed API Failure</span>
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => playRechargeFailedSound(prefs)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-rose-300 text-xs"
                title="Replay Failure Sound"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onDismissFailed}
                className="p-2 rounded-xl bg-white/10 hover:bg-rose-500/80 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Animated Red Failure Ring */}
          <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
            <div className="absolute inset-0 rounded-full bg-rose-500/35 animate-ping" />
            <div className="absolute -inset-2 rounded-full bg-gradient-to-r from-rose-500/40 via-red-600/40 to-rose-400/40 blur-md animate-pulse" />
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-rose-500 via-red-600 to-rose-700 border-4 border-rose-200 shadow-[0_0_35px_rgba(244,63,94,0.85)] flex items-center justify-center">
              <XCircle className="w-12 h-12 text-white stroke-[2.5]" />
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-black tracking-wider text-rose-300">
              RECHARGE FAILED
            </h2>
            <p className="text-xs text-rose-200 font-bold">
              {rechargeFailedStatus.serviceCategory.toUpperCase()} · ₹
              {rechargeFailedStatus.amount.toFixed(2)}
            </p>
          </div>

          {/* Actual Failure Reason Box */}
          <div className="rounded-2xl bg-rose-950/75 border border-rose-400/40 p-3.5 text-left space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-rose-300 block">
              Failure Reason from Saral API
            </span>
            <p className="text-xs font-bold text-white leading-relaxed">
              {rechargeFailedStatus.failureReason ||
                'Recharge rejected by operator switch.'}
            </p>
          </div>

          {/* Automatic Single-Refund Status Banner */}
          {rechargeFailedStatus.refundStatus === 'refunded' && (
            <div className="rounded-2xl bg-emerald-950/70 border border-emerald-400/45 p-3 text-left flex items-start gap-2.5">
              <RotateCcw className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <div className="space-y-0.5 text-xs">
                <p className="font-black text-emerald-300">
                  Wallet Auto-Refunded: +₹
                  {(
                    rechargeFailedStatus.refundAmount ??
                    rechargeFailedStatus.amount
                  ).toFixed(2)}
                </p>
                <p className="text-[11px] font-mono text-emerald-100">
                  Refund Txn ID: {rechargeFailedStatus.refundTransactionId}
                </p>
              </div>
            </div>
          )}

          {/* Transaction Metadata */}
          <div className="rounded-2xl bg-slate-950/75 border border-rose-400/25 p-3.5 text-left space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-bold">Transaction ID</span>
              <span className="font-mono font-black text-rose-300">
                {rechargeFailedStatus.txnRef}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-bold">Operator</span>
              <span className="font-black text-white">
                {rechargeFailedStatus.operatorName}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-bold">Mobile / Account No.</span>
              <span className="font-mono font-black text-amber-300">
                {rechargeFailedStatus.targetIdentifier}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-bold">Date & Time</span>
              <span className="text-[11px] font-bold text-slate-300">
                {rechargeFailedStatus.timestamp}
              </span>
            </div>
            {typeof rechargeFailedStatus.updatedWalletBalance === 'number' && (
              <div className="flex items-center justify-between pt-1.5 border-t border-white/10">
                <span className="text-slate-400 font-bold">Current Wallet Balance</span>
                <span className="font-mono font-black text-emerald-300">
                  ₹{rechargeFailedStatus.updatedWalletBalance.toFixed(2)}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onDismissFailed}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-400 hover:to-red-500 text-white font-black text-xs shadow-lg"
          >
            Close · View Transaction History
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODE 1C: ORANGE/AMBER RECHARGE PENDING ANIMATION + AUTO STATUS CHECK  */}
      {/* ===================================================================== */}
      {!rechargeCelebration && !rechargeFailedStatus && rechargePendingStatus && (
        <div className="relative z-10 w-full max-w-md rounded-3xl bg-gradient-to-b from-amber-950/95 via-slate-950/95 to-orange-950/95 border-2 border-amber-400/70 shadow-[0_0_60px_rgba(245,158,11,0.45)] p-5 text-white text-center space-y-4 my-auto">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10px] font-black uppercase tracking-wider">
              <Clock className="w-3.5 h-3.5 animate-spin" />
              <span>Awaiting Operator Switch</span>
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => playRechargePendingSound(prefs)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-amber-300 text-xs"
                title="Replay Pending Notification Sound"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onDismissPending}
                className="p-2 rounded-xl bg-white/10 hover:bg-amber-500/80 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Animated Orange/Amber Pending Radar Ring */}
          <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
            <div className="absolute inset-0 rounded-full bg-amber-400/35 animate-ping" />
            <div className="absolute -inset-2 rounded-full bg-gradient-to-r from-amber-400/40 via-orange-500/40 to-yellow-400/40 blur-md animate-pulse" />
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-amber-400 via-orange-500 to-amber-600 border-4 border-amber-200 shadow-[0_0_35px_rgba(245,158,11,0.85)] flex items-center justify-center">
              <Clock className="w-11 h-11 text-slate-950 stroke-[2.5] animate-pulse" />
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-black tracking-wider text-amber-300">
              RECHARGE PENDING
            </h2>
            <p className="text-xs text-amber-100 font-bold">
              ₹{rechargePendingStatus.amount.toFixed(2)} ·{' '}
              {rechargePendingStatus.operatorName}
            </p>
          </div>

          {/* Auto-Polling Status Indicator */}
          <div className="rounded-2xl bg-amber-950/75 border border-amber-400/40 p-3.5 text-left space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                Auto-Checking Saral Status API
              </span>
              <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200">
                {isPollingNow ? 'Checking...' : `Next check in ${pollCountdown}s`}
              </span>
            </div>
            <p className="text-xs font-bold text-amber-100 leading-relaxed">
              {rechargePendingStatus.pendingReason}
            </p>
            <p className="text-[10px] text-amber-200/80 font-semibold">
              Wallet funds are held securely — automatic refund triggers only if Saral confirms final FAILED status.
            </p>
          </div>

          {/* Transaction Details */}
          <div className="rounded-2xl bg-slate-950/75 border border-amber-400/25 p-3.5 text-left space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-bold">Transaction ID</span>
              <span className="font-mono font-black text-amber-300">
                {rechargePendingStatus.txnRef}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-bold">Mobile / Account No.</span>
              <span className="font-mono font-black text-white">
                {rechargePendingStatus.targetIdentifier}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-bold">Date & Time</span>
              <span className="text-[11px] font-bold text-slate-300">
                {rechargePendingStatus.timestamp}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={isPollingNow}
              onClick={() => {
                if (!onPollPendingStatus) return;
                setIsPollingNow(true);
                setPollCountdown(5);
                Promise.resolve(onPollPendingStatus(rechargePendingStatus.txnRef)).finally(() =>
                  setIsPollingNow(false)
                );
              }}
              className="py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isPollingNow ? 'animate-spin' : ''}`} />
              <span>Check Status Now</span>
            </button>
            <button
              type="button"
              onClick={onDismissPending}
              className="py-2.5 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-black text-xs"
            >
              Continue in Background
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODE 2: WALLET CREDIT ANIMATION & VOICE ANNOUNCEMENT OVERLAY          */}
      {/* ===================================================================== */}
      {walletCreditCelebration && (
        <div className="relative z-10 w-full max-w-md rounded-3xl bg-gradient-to-b from-blue-950/95 via-indigo-950/95 to-purple-950/95 border-2 border-amber-400/60 shadow-[0_0_65px_rgba(251,191,36,0.35)] p-5 text-white text-center space-y-4 my-auto">
          {/* Top Bar */}
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-[10px] font-black uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Verified Wallet Credit</span>
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const nextLang: 'en-IN' | 'hi-IN' =
                    prefs.voiceLanguage === 'en-IN' ? 'hi-IN' : 'en-IN';
                  const nextPrefs = { ...prefs, voiceLanguage: nextLang };
                  onUpdatePrefs(nextPrefs);
                  announceWalletCreditVoice(
                    walletCreditCelebration.creditedAmount,
                    walletCreditCelebration.updatedWalletBalance,
                    nextPrefs
                  );
                }}
                className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-amber-300 text-[10px] font-black flex items-center gap-1"
              >
                <Languages className="w-3.5 h-3.5" />
                <span>
                  {prefs.voiceLanguage === 'hi-IN' ? 'हिंदी Voice' : 'EN-IN Voice'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopAllVoiceAnnouncements();
                  onDismissWalletCredit();
                }}
                className="p-2 rounded-xl bg-white/10 hover:bg-rose-500/80 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Golden Coin & Glowing Wallet Emblem with Green Tick */}
          <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
            <div className="absolute inset-0 rounded-full bg-amber-400/25 animate-ping" />
            <div className="absolute -inset-3 rounded-full bg-gradient-to-tr from-blue-500/35 via-amber-400/40 to-purple-500/35 blur-lg animate-pulse" />

            {/* Glowing Wallet Circle */}
            <div className="relative w-22 h-22 rounded-3xl bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-600 border-4 border-white shadow-[0_0_40px_rgba(251,191,36,0.85)] flex flex-col items-center justify-center text-slate-950">
              <Wallet className="w-9 h-9 stroke-[2.4]" />
              <span className="text-xs font-black mt-0.5">₹ COIN</span>
            </div>

            {/* Green Success Tick Corner Badge */}
            <div className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-emerald-500 border-2 border-white shadow-lg flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-white" />
            </div>
          </div>

          {/* Required Text: MONEY RECEIVED SUCCESSFULLY */}
          <div className="space-y-1">
            <span className="text-[11px] font-black uppercase tracking-widest text-amber-300 block">
              Zeropoisa Instant Wallet Ledger
            </span>
            <h2 className="text-xl sm:text-2xl font-black tracking-wide bg-gradient-to-r from-amber-200 via-yellow-300 to-emerald-300 bg-clip-text text-transparent">
              MONEY RECEIVED SUCCESSFULLY
            </h2>
          </div>

          {/* Counting Credited Amount & Updated Available Balance */}
          <div className="rounded-2xl bg-white/10 border border-amber-300/30 p-4 space-y-2">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-blue-200 font-bold block">
                Credited Amount
              </span>
              <div className="text-4xl font-black text-emerald-300">
                +₹{countedAmount.toFixed(2)}
              </div>
            </div>

            <div className="pt-2 border-t border-white/15 flex items-center justify-between text-xs">
              <span className="text-blue-200 font-bold">
                Updated Available Wallet Balance:
              </span>
              <span className="text-base font-black text-amber-300">
                ₹{countedBalance.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Live Voice Announcement Transcript Box */}
          {(() => {
            const speech = buildWalletCreditSpeechSentences(
              walletCreditCelebration.creditedAmount,
              walletCreditCelebration.updatedWalletBalance,
              prefs.voiceLanguage
            );
            return (
              <div className="rounded-2xl bg-slate-950/80 border border-blue-400/30 p-3.5 text-left space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                    <span>
                      Voice Announcement (
                      {prefs.voiceLanguage === 'hi-IN'
                        ? 'Hindi'
                        : 'Indian English Female'}
                      )
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      announceWalletCreditVoice(
                        walletCreditCelebration.creditedAmount,
                        walletCreditCelebration.updatedWalletBalance,
                        { ...prefs, walletCreditVoice: true }
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] flex items-center gap-1"
                  >
                    <Play className="w-3 h-3 fill-slate-950" />
                    <span>Replay Voice</span>
                  </button>
                </div>
                <p className="text-xs font-extrabold text-emerald-200 leading-relaxed">
                  “{speech.sentence1}”
                </p>
                <p className="text-xs font-extrabold text-blue-200 leading-relaxed">
                  “{speech.sentence2}”
                </p>
              </div>
            );
          })()}

          {/* Backend Verification Details */}
          <div className="rounded-2xl bg-slate-950/60 border border-white/10 p-3 text-left space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-400">Order / Credit Ref:</span>
              <span className="font-mono font-bold text-white">
                {walletCreditCelebration.orderId}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Bank UTR / TXN ID:</span>
              <span className="font-mono font-bold text-amber-300">
                {walletCreditCelebration.bankTxnId ||
                  walletCreditCelebration.txnId}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Payment Channel:</span>
              <span className="font-bold text-emerald-300">
                {walletCreditCelebration.paymentMode}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopAllVoiceAnnouncements();
              onDismissWalletCredit();
            }}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 font-black text-xs shadow-lg"
          >
            Done · View My Wallet
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// USER PROFILE NOTIFICATION, SOUND & VOICE PREFERENCES CARD
// ============================================================================

interface UserSoundAndVoiceSettingsCardProps {
  prefs: CelebrationPreferences;
  onChangePrefs: (next: CelebrationPreferences) => void;
  onPreviewRechargeCelebration: () => void;
  onPreviewWalletVoiceAnnouncement: () => void;
}

export const UserSoundAndVoiceSettingsCard: React.FC<
  UserSoundAndVoiceSettingsCardProps
> = ({
  prefs,
  onChangePrefs,
  onPreviewRechargeCelebration,
  onPreviewWalletVoiceAnnouncement,
}) => {
  const toggleKey = (key: keyof CelebrationPreferences) => {
    const next = {
      ...prefs,
      [key]: !prefs[key],
    };
    onChangePrefs(next);
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 border-2 border-purple-500/35 shadow-md space-y-3.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-xs">
            <Volume2 className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-black text-slate-900 dark:text-white">
              Success Animation, Sound & Voice Settings
            </h4>
            <p className="text-[10px] text-slate-500">
              Customize Recharge Chime, Wallet TTS Voice & Haptics
            </p>
          </div>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
          Active
        </span>
      </div>

      {/* 4 Toggle Rows: Recharge Success Sound, Wallet Credit Voice, Celebration Animation, Vibration */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {[
          {
            key: 'rechargeSuccessSound' as const,
            label: 'Recharge Success Sound',
            sub: 'Cinematic chime & fireworks audio',
          },
          {
            key: 'walletCreditVoice' as const,
            label: 'Wallet Credit Voice (TTS)',
            sub: 'Spoken balance credit announcement',
          },
          {
            key: 'celebrationAnimation' as const,
            label: 'Celebration Animation',
            sub: 'Fireworks, golden coins & confetti',
          },
          {
            key: 'vibrationEnabled' as const,
            label: 'Haptic Vibration',
            sub: 'Vibrate on verified success',
          },
        ].map((item) => {
          const isOn = Boolean(prefs[item.key]);
          return (
            <div
              key={item.key}
              className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-blue-100 dark:border-slate-700 flex items-center justify-between gap-2"
            >
              <div>
                <p className="text-xs font-black text-slate-800 dark:text-slate-100">
                  {item.label}
                </p>
                <p className="text-[10px] text-slate-500">{item.sub}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleKey(item.key)}
                className={`px-3 py-1 rounded-full text-[10px] font-black transition-all ${
                  isOn
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {isOn ? 'ON' : 'OFF'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Voice Language Selector (English vs Hindi) & Volume Slider */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
        <div className="p-2.5 rounded-2xl bg-blue-50/60 dark:bg-slate-900 border border-blue-200/70 dark:border-slate-700 space-y-1.5">
          <label className="text-[10px] font-black uppercase text-blue-900 dark:text-blue-300 flex items-center gap-1">
            <Languages className="w-3.5 h-3.5" />
            <span>Voice Announcement Language</span>
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() =>
                onChangePrefs({ ...prefs, voiceLanguage: 'en-IN' })
              }
              className={`py-1.5 px-2 rounded-xl text-[11px] font-black transition-all ${
                prefs.voiceLanguage === 'en-IN'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              English (India)
            </button>
            <button
              type="button"
              onClick={() =>
                onChangePrefs({ ...prefs, voiceLanguage: 'hi-IN' })
              }
              className={`py-1.5 px-2 rounded-xl text-[11px] font-black transition-all ${
                prefs.voiceLanguage === 'hi-IN'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              हिंदी (Hindi)
            </button>
          </div>
        </div>

        <div className="p-2.5 rounded-2xl bg-purple-50/60 dark:bg-slate-900 border border-purple-200/70 dark:border-slate-700 space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[10px] font-black uppercase text-purple-900 dark:text-purple-300 flex items-center gap-1">
              <Vibrate className="w-3.5 h-3.5" />
              <span>Sound & Voice Volume</span>
            </label>
            <span className="text-xs font-black text-purple-800 dark:text-purple-300">
              {Math.round(prefs.soundVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(prefs.soundVolume * 100)}
            onChange={(e) =>
              onChangePrefs({
                ...prefs,
                soundVolume: Number(e.target.value) / 100,
              })
            }
            className="w-full accent-purple-700 cursor-pointer"
          />
        </div>
      </div>

      {/* Interactive Preview / Test Buttons */}
      <div className="grid grid-cols-2 gap-2 pt-1">
        <button
          type="button"
          onClick={onPreviewRechargeCelebration}
          className="py-2 px-3 rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-600 hover:to-indigo-600 text-white font-black text-[11px] flex items-center justify-center gap-1.5 shadow-xs"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>Test Recharge Animation</span>
        </button>
        <button
          type="button"
          onClick={onPreviewWalletVoiceAnnouncement}
          className="py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-[11px] flex items-center justify-center gap-1.5 shadow-xs"
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span>Test Wallet Credit Voice</span>
        </button>
      </div>
    </div>
  );
};
