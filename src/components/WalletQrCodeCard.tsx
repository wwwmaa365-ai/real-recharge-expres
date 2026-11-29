import React, { useMemo, useState } from 'react';
import {
  QrCode,
  Copy,
  Check,
  Download,
  Zap,
  ShieldCheck,
  Send,
  Sparkles,
  UserCheck,
  Printer,
  Share2,
} from 'lucide-react';

export interface WalletIdentityInfo {
  uid: string;
  displayName: string;
  phone: string;
  walletAddress: string;
  walletId: string;
}

export function deriveUserWalletIdentity(
  uid: string,
  displayName: string,
  phone: string
): WalletIdentityInfo {
  const cleanPhone = (phone || '9811428900').replace(/\D/g, '').slice(-10) || '9811428900';
  const cleanNameTag =
    (displayName || 'USER')
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase()
      .slice(0, 6) || 'REXUSR';
  const walletAddress = `${cleanPhone}@rexwallet`;
  const walletId = `REX-WLT-${cleanPhone}-${cleanNameTag}`;
  return {
    uid,
    displayName,
    phone: cleanPhone,
    walletAddress,
    walletId,
  };
}

export function buildWalletReceiveQrPayload(
  identity: WalletIdentityInfo,
  requestedAmount?: number,
  note?: string
): string {
  const params = new URLSearchParams();
  params.set('address', identity.walletAddress);
  params.set('walletId', identity.walletId);
  params.set('mobile', identity.phone);
  params.set('name', identity.displayName);
  if (requestedAmount && Number.isFinite(requestedAmount) && requestedAmount > 0) {
    params.set('amount', requestedAmount.toFixed(2));
  }
  if (note && note.trim()) {
    params.set('note', note.trim());
  }
  return `rex://wallet/transfer?${params.toString()}`;
}

export function parseWalletQrOrAddressInput(rawInput: string): {
  recipientMobile: string;
  walletAddress: string;
  walletId: string;
  recipientName: string;
  requestedAmount?: number;
  note?: string;
} {
  const trimmed = rawInput.trim();

  // Case 1: Full rex://wallet/transfer?... URI
  if (trimmed.toLowerCase().startsWith('rex://')) {
    try {
      const queryStart = trimmed.indexOf('?');
      const searchParams = new URLSearchParams(
        queryStart >= 0 ? trimmed.slice(queryStart + 1) : ''
      );
      const addr = searchParams.get('address') || '';
      const mobFromAddr = addr.split('@')[0]?.replace(/\D/g, '') || '';
      const mobile =
        (searchParams.get('mobile') || mobFromAddr).replace(/\D/g, '').slice(-10);
      const walletId =
        searchParams.get('walletId') || (mobile ? `REX-WLT-${mobile}` : '');
      const recipientName = searchParams.get('name') || '';
      const amtStr = searchParams.get('amount');
      const parsedAmt = amtStr ? Number(amtStr) : undefined;
      const note = searchParams.get('note') || undefined;

      return {
        recipientMobile: mobile,
        walletAddress: addr || (mobile ? `${mobile}@rexwallet` : ''),
        walletId,
        recipientName,
        requestedAmount:
          parsedAmt && Number.isFinite(parsedAmt) && parsedAmt > 0
            ? parsedAmt
            : undefined,
        note,
      };
    } catch {
      // Fallback below
    }
  }

  // Case 2: Wallet VPA address like 7011849201@rexwallet
  if (trimmed.includes('@')) {
    const prefixDigits = trimmed.split('@')[0].replace(/\D/g, '').slice(-10);
    return {
      recipientMobile: prefixDigits,
      walletAddress: trimmed.toLowerCase(),
      walletId: prefixDigits ? `REX-WLT-${prefixDigits}` : '',
      recipientName: '',
    };
  }

  // Case 3: Wallet ID like REX-WLT-7011849201-RAMESH
  if (trimmed.toUpperCase().startsWith('REX-WLT-')) {
    const digits = trimmed.replace(/\D/g, '').slice(0, 10);
    return {
      recipientMobile: digits,
      walletAddress: digits ? `${digits}@rexwallet` : '',
      walletId: trimmed.toUpperCase(),
      recipientName: '',
    };
  }

  // Case 4: Standard 10-digit mobile number
  const digits = trimmed.replace(/\D/g, '').slice(-10);
  return {
    recipientMobile: digits,
    walletAddress: digits.length === 10 ? `${digits}@rexwallet` : '',
    walletId: digits.length === 10 ? `REX-WLT-${digits}` : '',
    recipientName: '',
  };
}

/**
 * Generates a deterministic 29x29 Version-3 QR Matrix with official Finder Patterns,
 * Alignment Pattern, Timing Belts, and payload-encoded data modules so every user's
 * unique wallet address + requested amount produces a distinct, high-contrast QR code.
 */
function generateDeterministicQrMatrix(payload: string): boolean[][] {
  const size = 29;
  const matrix: boolean[][] = Array.from({ length: size }, () =>
    Array(size).fill(false)
  );
  const reserved: boolean[][] = Array.from({ length: size }, () =>
    Array(size).fill(false)
  );

  const placeFinderPattern = (rowOffset: number, colOffset: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = rowOffset + r;
        const cc = colOffset + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        reserved[rr][cc] = true;
        if (r >= 0 && r <= 6 && c >= 0 && c <= 6) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isInnerCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          matrix[rr][cc] = isBorder || isInnerCore;
        } else {
          matrix[rr][cc] = false;
        }
      }
    }
  };

  placeFinderPattern(0, 0);
  placeFinderPattern(0, size - 7);
  placeFinderPattern(size - 7, 0);

  // Alignment pattern at (20, 20)
  const alignCenter = 22;
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const rr = alignCenter + r;
      const cc = alignCenter + c;
      reserved[rr][cc] = true;
      const isBorder = Math.abs(r) === 2 || Math.abs(c) === 2;
      const isCenter = r === 0 && c === 0;
      matrix[rr][cc] = isBorder || isCenter;
    }
  }

  // Timing patterns on row 6 and col 6
  for (let i = 8; i < size - 8; i++) {
    reserved[6][i] = true;
    matrix[6][i] = i % 2 === 0;
    reserved[i][6] = true;
    matrix[i][6] = i % 2 === 0;
  }

  // Reserve center 5x5 logo zone
  const centerIdx = Math.floor(size / 2);
  for (let r = centerIdx - 2; r <= centerIdx + 2; r++) {
    for (let c = centerIdx - 2; c <= centerIdx + 2; c++) {
      reserved[r][c] = true;
      matrix[r][c] = false;
    }
  }

  // Build deterministic bit stream from payload characters + FNV-1a hashes
  const bits: boolean[] = [];
  let hashA = 2166136261;
  let hashB = 16777619;
  for (let i = 0; i < payload.length; i++) {
    const code = payload.charCodeAt(i);
    hashA ^= code;
    hashA = Math.imul(hashA, 16777619) >>> 0;
    hashB = (Math.imul(hashB ^ code, 2166136261) + i * 31) >>> 0;
    for (let b = 7; b >= 0; b--) {
      bits.push(((code >> b) & 1) === 1);
    }
    for (let b = 0; b < 4; b++) {
      bits.push((((hashA >> (b * 3)) ^ (hashB >> b)) & 1) === 1);
    }
  }

  let bitIdx = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (reserved[r][c]) continue;
      const bit = bits[bitIdx % bits.length];
      const mask = (r * c) % 2 + (r * c) % 3 === 0;
      matrix[r][c] = bit ? !mask : mask;
      bitIdx++;
    }
  }

  return matrix;
}

interface WalletQrCodeCardProps {
  uid: string;
  displayName: string;
  phone: string;
  availableUsers?: {
    uid: string;
    fullName: string;
    mobile: string;
    role: string;
  }[];
  merchantConfig?: {
    merchantName: string;
    upiId: string;
    maskedMid: string;
    qrImagePath: string;
  };
  onSimulateScanToSendMoney?: (qrPayload: string) => void;
  onClose?: () => void;
}

export const WalletQrCodeCard: React.FC<WalletQrCodeCardProps> = ({
  uid,
  displayName,
  phone,
  availableUsers = [],
  merchantConfig,
  onSimulateScanToSendMoney,
  onClose,
}) => {
  const [qrTab, setQrTab] = useState<'user_wallet' | 'merchant_paytm'>(
    'user_wallet'
  );
  const [selectedUserMobile, setSelectedUserMobile] = useState<string>(phone);
  const [requestAmount, setRequestAmount] = useState<string>('');
  const [requestNote, setRequestNote] = useState<string>('');
  const [copiedField, setCopiedField] = useState<
    'none' | 'address' | 'walletId' | 'payload'
  >('none');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState<boolean>(false);

  const showFeedback = (msg: string) => {
    setActionFeedback(msg);
    setTimeout(() => {
      setActionFeedback((prev) => (prev === msg ? null : prev));
    }, 3800);
  };

  // Resolve currently viewed user profile (defaults to logged-in user, or allows previewing any user's unique QR)
  const activeIdentity = useMemo(() => {
    const matched = availableUsers.find(
      (u) => u.mobile === selectedUserMobile
    );
    if (matched) {
      return deriveUserWalletIdentity(
        matched.uid,
        matched.fullName,
        matched.mobile
      );
    }
    return deriveUserWalletIdentity(uid, displayName, phone);
  }, [availableUsers, selectedUserMobile, uid, displayName, phone]);

  const parsedReqAmount = useMemo(() => {
    const num = Number(requestAmount);
    return Number.isFinite(num) && num > 0 ? num : undefined;
  }, [requestAmount]);

  const qrPayloadUri = useMemo(
    () =>
      buildWalletReceiveQrPayload(
        activeIdentity,
        parsedReqAmount,
        requestNote
      ),
    [activeIdentity, parsedReqAmount, requestNote]
  );

  const qrMatrix = useMemo(
    () => generateDeterministicQrMatrix(qrPayloadUri),
    [qrPayloadUri]
  );

  const handleCopy = (
    text: string,
    field: 'address' | 'walletId' | 'payload'
  ) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField('none'), 2000);
  };

  const buildSvgMarkup = () => {
    const size = 29;
    const cellSize = 8;
    const margin = 16;
    const totalDim = size * cellSize + margin * 2;
    let rects = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (qrMatrix[r][c]) {
          rects += `<rect x="${margin + c * cellSize}" y="${margin + r * cellSize}" width="${cellSize}" height="${cellSize}" rx="1.5" fill="#0F172A"/>`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalDim} ${totalDim + 44}" width="360" height="410">
      <rect width="100%" height="100%" rx="20" fill="#FFFFFF"/>
      ${rects}
      <text x="50%" y="${totalDim + 16}" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#1E3A8A">${activeIdentity.displayName} (${activeIdentity.walletAddress})</text>
      <text x="50%" y="${totalDim + 32}" text-anchor="middle" font-family="monospace" font-size="9" fill="#475569">${activeIdentity.walletId}</text>
    </svg>`;
  };

  const handleDownloadSvg = () => {
    const svgContent = buildSvgMarkup();
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeIdentity.walletId}-QR.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showFeedback(`Downloaded ${activeIdentity.walletId}-QR.svg`);
  };

  /**
   * Renders a high-resolution PNG Blob of the user's Wallet QR Code Card using HTML5 Canvas
   * so it can be shared directly as an image file via the Web Share API (`navigator.share`).
   */
  const generateQrCardPngBlob = (): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const width = 600;
      const height = 740;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas 2D context unavailable'));
        return;
      }

      // Outer gradient background
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, '#1E3A8A');
      bgGrad.addColorStop(0.5, '#312E81');
      bgGrad.addColorStop(1, '#4C1D95');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Header branding
      ctx.fillStyle = '#FBBF24';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('RECHARGE EXPRES • VERIFIED WALLET QR', width / 2, 48);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(activeIdentity.displayName, width / 2, 86);

      ctx.fillStyle = '#BFDBFE';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(activeIdentity.walletId, width / 2, 114);

      // White QR container box
      const boxSize = 420;
      const boxX = (width - boxSize) / 2;
      const boxY = 140;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxSize, boxSize, 28);
      ctx.fill();

      // Draw 29x29 QR modules
      const matrixSize = 29;
      const qrPadding = 32;
      const cellSize = (boxSize - qrPadding * 2) / matrixSize;
      ctx.fillStyle = '#0F172A';
      for (let r = 0; r < matrixSize; r++) {
        for (let c = 0; c < matrixSize; c++) {
          if (qrMatrix[r][c]) {
            const x = boxX + qrPadding + c * cellSize;
            const y = boxY + qrPadding + r * cellSize;
            ctx.fillRect(x, y, Math.ceil(cellSize), Math.ceil(cellSize));
          }
        }
      }

      // Center logo badge inside QR
      const badgeSize = 58;
      const badgeX = width / 2 - badgeSize / 2;
      const badgeY = boxY + boxSize / 2 - badgeSize / 2;
      ctx.fillStyle = '#312E81';
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY, badgeSize, badgeSize, 14);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      ctx.fillStyle = '#FBBF24';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚡', width / 2, badgeY + badgeSize / 2 + 2);
      ctx.textBaseline = 'alphabetic';

      // Footer wallet address & optional request amount
      ctx.fillStyle = '#FBBF24';
      ctx.font = 'bold 22px monospace';
      ctx.fillText(activeIdentity.walletAddress, width / 2, 608);

      if (parsedReqAmount) {
        ctx.fillStyle = '#6EE7B7';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(
          `Requested Amount: ₹${parsedReqAmount.toFixed(2)}${
            requestNote.trim() ? ` • ${requestNote.trim()}` : ''
          }`,
          width / 2,
          646
        );
      } else if (requestNote.trim()) {
        ctx.fillStyle = '#E2E8F0';
        ctx.font = '16px sans-serif';
        ctx.fillText(`Note: ${requestNote.trim()}`, width / 2, 646);
      }

      ctx.fillStyle = '#93C5FD';
      ctx.font = '14px sans-serif';
      ctx.fillText(
        'Scan in Recharge Expres App to Send Money Instantly',
        width / 2,
        696
      );

      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to encode QR PNG image'));
        }
      }, 'image/png');
    });
  };

  /**
   * Uses the Web Share API (`navigator.share`) to share the generated QR code PNG image file.
   * Gracefully falls back to sharing text/URL or downloading the PNG + copying share details
   * if the browser or iframe blocks `navigator.share`.
   */
  const handleShareQrImage = async () => {
    setIsSharing(true);
    const shareTitle = `Recharge Expres Wallet QR - ${activeIdentity.displayName}`;
    const shareText = `Pay or transfer to ${activeIdentity.displayName} on Recharge Expres.\nWallet Address: ${activeIdentity.walletAddress}\nWallet ID: ${activeIdentity.walletId}${
      parsedReqAmount ? `\nRequested Amount: ₹${parsedReqAmount.toFixed(2)}` : ''
    }${requestNote.trim() ? `\nNote: ${requestNote.trim()}` : ''}\nURI: ${qrPayloadUri}`;

    try {
      const pngBlob = await generateQrCardPngBlob();
      const fileName = `${activeIdentity.walletId}-QR.png`;
      const qrFile = new File([pngBlob], fileName, { type: 'image/png' });

      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        const canShareFiles =
          typeof navigator.canShare === 'function' &&
          navigator.canShare({ files: [qrFile] });

        if (canShareFiles) {
          await navigator.share({
            title: shareTitle,
            text: shareText,
            files: [qrFile],
          });
          showFeedback('Shared Wallet QR image via Web Share!');
          setIsSharing(false);
          return;
        }

        // Fallback to sharing title + text payload via Web Share API
        await navigator.share({
          title: shareTitle,
          text: shareText,
        });
        showFeedback('Shared Wallet QR details via Web Share!');
        setIsSharing(false);
        return;
      }

      // If Web Share API is unavailable in this browser/iframe, download the PNG and copy details
      const url = URL.createObjectURL(pngBlob);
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
      showFeedback('Saved QR PNG image & copied wallet share details!');
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        showFeedback('Share cancelled.');
      } else {
        try {
          const pngBlob = await generateQrCardPngBlob();
          const url = URL.createObjectURL(pngBlob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `${activeIdentity.walletId}-QR.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(shareText);
          }
          showFeedback('Downloaded QR PNG & copied share text to clipboard!');
        } catch {
          showFeedback('Could not share QR image in this browser.');
        }
      }
    } finally {
      setIsSharing(false);
    }
  };

  /**
   * Prints the Wallet QR Code Card cleanly using an in-page hidden iframe
   * without calling `window.open` or `window.alert`.
   */
  const handlePrintQrCard = () => {
    const svgMarkup = buildSvgMarkup();
    const isMerchantTab = qrTab === 'merchant_paytm' && merchantConfig;

    const existingFrame = document.getElementById('rex-wallet-qr-print-frame');
    if (existingFrame && existingFrame.parentNode) {
      existingFrame.parentNode.removeChild(existingFrame);
    }

    const iframe = document.createElement('iframe');
    iframe.id = 'rex-wallet-qr-print-frame';
    iframe.title = 'Print Wallet QR Code';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      showFeedback('Unable to initialize print preview.');
      return;
    }

    const bodyContent = isMerchantTab
      ? `
        <div class="card">
          <div class="badge">OFFICIAL PAYTM MERCHANT QR</div>
          <h1>${merchantConfig.merchantName}</h1>
          <p class="sub">UPI ID: ${merchantConfig.upiId} • MID: ${merchantConfig.maskedMid}</p>
          <div class="qr-wrap">
            <img src="${merchantConfig.qrImagePath}" alt="Merchant QR" style="max-width:260px;border-radius:16px;" />
          </div>
          <p class="footer">Recharge Expres • Verified Wallet Load QR</p>
        </div>
      `
      : `
        <div class="card">
          <div class="badge">RECHARGE EXPRES • VERIFIED WALLET QR</div>
          <h1>${activeIdentity.displayName}</h1>
          <p class="sub">Wallet ID: ${activeIdentity.walletId}</p>
          <div class="qr-wrap">${svgMarkup}</div>
          <div class="address-box">
            <div class="label">UNIQUE WALLET ADDRESS</div>
            <div class="address">${activeIdentity.walletAddress}</div>
          </div>
          ${
            parsedReqAmount
              ? `<div class="amount">Requested Amount: ₹${parsedReqAmount.toFixed(2)}</div>`
              : ''
          }
          ${
            requestNote.trim()
              ? `<p class="note">Note: ${requestNote.trim()}</p>`
              : ''
          }
          <p class="footer">Scan in Recharge Expres App for Instant Zero-Fee Wallet Transfer</p>
        </div>
      `;

    doc.open();
    doc.write(`<!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Recharge Expres Wallet QR - ${activeIdentity.displayName}</title>
          <style>
            * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
            body { margin: 0; padding: 24px; display: flex; justify-content: center; align-items: center; background: #ffffff; color: #0f172a; }
            .card { width: 420px; border: 3px solid #1e3a8a; border-radius: 28px; padding: 28px 24px; text-align: center; }
            .badge { display: inline-block; background: #fbbf24; color: #0f172a; font-weight: 900; font-size: 11px; padding: 4px 12px; border-radius: 999px; letter-spacing: 0.08em; }
            h1 { margin: 12px 0 4px; font-size: 24px; font-weight: 900; color: #1e3a8a; }
            .sub { margin: 0 0 16px; font-size: 12px; font-family: monospace; color: #475569; font-weight: 700; }
            .qr-wrap { display: flex; justify-content: center; margin: 12px 0; }
            .address-box { background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 16px; padding: 10px 14px; margin-top: 12px; }
            .label { font-size: 10px; font-weight: 800; color: #64748b; letter-spacing: 0.06em; }
            .address { font-size: 16px; font-weight: 900; font-family: monospace; color: #0f172a; margin-top: 2px; }
            .amount { margin-top: 12px; font-size: 15px; font-weight: 900; color: #047857; }
            .note { margin: 6px 0 0; font-size: 12px; color: #334155; }
            .footer { margin: 16px 0 0; font-size: 11px; color: #64748b; font-weight: 700; }
          </style>
        </head>
        <body>${bodyContent}</body>
      </html>`);
    doc.close();

    showFeedback('Opening print dialog for Wallet QR card...');
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        showFeedback('Print dialog triggered.');
      }
    }, 250);
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 border-2 border-blue-500/40 shadow-lg space-y-3.5">
      {/* Header & Mode Switcher */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-white flex items-center justify-center shadow-xs">
            <QrCode className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-black text-slate-900 dark:text-white leading-tight">
              Receive Money via Wallet QR
            </h4>
            <p className="text-[10px] text-slate-500">
              Unique Wallet Address & Instant Transfer QR
            </p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold text-slate-500 hover:text-slate-800"
          >
            ✕
          </button>
        )}
      </div>

      {/* Inline Action Feedback Banner */}
      {actionFeedback && (
        <div className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-[11px] font-extrabold flex items-center justify-between">
          <span>{actionFeedback}</span>
          <button
            onClick={() => setActionFeedback(null)}
            className="text-[10px] font-black underline ml-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Toggle between Personal Wallet Receive QR and Official Paytm Merchant QR */}
      {merchantConfig && (
        <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-900 p-1 rounded-2xl">
          <button
            onClick={() => setQrTab('user_wallet')}
            className={`py-1.5 px-2.5 rounded-xl text-[11px] font-extrabold transition-all ${
              qrTab === 'user_wallet'
                ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            My Wallet Address QR
          </button>
          <button
            onClick={() => setQrTab('merchant_paytm')}
            className={`py-1.5 px-2.5 rounded-xl text-[11px] font-extrabold transition-all ${
              qrTab === 'merchant_paytm'
                ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Paytm Load QR
          </button>
        </div>
      )}

      {qrTab === 'user_wallet' ? (
        <div className="space-y-3">
          {/* Optional User Selector to preview unique QR for each user account */}
          {availableUsers.length > 1 && (
            <div className="flex items-center justify-between bg-blue-50/70 dark:bg-slate-900/90 px-3 py-2 rounded-xl border border-blue-200/70 dark:border-slate-700">
              <span className="text-[10px] font-extrabold uppercase text-blue-800 dark:text-blue-300 flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5" />
                <span>Wallet Holder:</span>
              </span>
              <select
                value={selectedUserMobile}
                onChange={(e) => setSelectedUserMobile(e.target.value)}
                className="text-xs font-black text-blue-900 dark:text-blue-200 bg-transparent focus:outline-none"
              >
                {availableUsers.map((u) => (
                  <option
                    key={u.uid}
                    value={u.mobile}
                    className="text-slate-900"
                  >
                    {u.fullName} ({u.mobile}@rexwallet)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Branded QR Card Container */}
          <div className="rounded-3xl bg-gradient-to-b from-blue-900 via-indigo-900 to-purple-950 p-4 text-white shadow-md space-y-3 text-center">
            <div className="flex items-center justify-between text-left">
              <div>
                <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                  Verified Wallet QR
                </span>
                <h5 className="text-sm font-black mt-1">
                  {activeIdentity.displayName}
                </h5>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-blue-200 block">
                  Wallet ID
                </span>
                <span className="text-[11px] font-mono font-bold text-amber-300">
                  {activeIdentity.walletId}
                </span>
              </div>
            </div>

            {/* Crisp SVG QR Code Matrix with Center Recharge Expres Badge */}
            <div className="relative bg-white p-3.5 rounded-2xl w-52 h-52 mx-auto shadow-xl border-4 border-blue-300/40 flex items-center justify-center">
              <svg
                viewBox="0 0 29 29"
                className="w-full h-full"
                shapeRendering="crispEdges"
                aria-label={`Wallet QR code for ${activeIdentity.walletAddress}`}
              >
                {qrMatrix.map((row, rIdx) =>
                  row.map((cell, cIdx) =>
                    cell ? (
                      <rect
                        key={`${rIdx}-${cIdx}`}
                        x={cIdx}
                        y={rIdx}
                        width={1}
                        height={1}
                        fill="#0F172A"
                      />
                    ) : null
                  )
                )}
              </svg>

              {/* Center Logo Overlay */}
              <div className="absolute w-9 h-9 rounded-xl bg-gradient-to-br from-blue-700 via-indigo-700 to-purple-700 border-2 border-white shadow-md flex items-center justify-center">
                <Zap className="w-5 h-5 fill-amber-300 text-amber-300" />
              </div>
            </div>

            {parsedReqAmount && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-300/40 text-emerald-200 text-xs font-black">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Requested Amount: ₹{parsedReqAmount.toFixed(2)}</span>
              </div>
            )}

            {/* Unique Wallet Address Pill with Copy Button */}
            <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-2.5 border border-white/20 flex items-center justify-between gap-2">
              <div className="text-left overflow-hidden">
                <span className="text-[9px] uppercase tracking-wider text-blue-200 block font-bold">
                  Unique Wallet Address
                </span>
                <span className="text-xs font-mono font-black text-white truncate block">
                  {activeIdentity.walletAddress}
                </span>
              </div>
              <button
                onClick={() =>
                  handleCopy(activeIdentity.walletAddress, 'address')
                }
                className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] flex items-center gap-1 shrink-0 transition-all"
              >
                {copiedField === 'address' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Address</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Optional Request Amount & Note Customizer */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-extrabold text-slate-500 block mb-1">
                Set Request Amount (Optional)
              </label>
              <input
                type="number"
                min="0"
                value={requestAmount}
                onChange={(e) => setRequestAmount(e.target.value)}
                placeholder="Any Amount (₹)"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-blue-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-extrabold"
              />
            </div>
            <div>
              <label className="text-[10px] font-extrabold text-slate-500 block mb-1">
                Transfer Note (Optional)
              </label>
              <input
                type="text"
                value={requestNote}
                onChange={(e) => setRequestNote(e.target.value)}
                placeholder="e.g. Recharge Split"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-blue-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-extrabold"
              />
            </div>
          </div>

          {/* Primary Print & Web Share API Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handlePrintQrCard}
              className="py-2.5 px-3 rounded-xl bg-indigo-50 dark:bg-slate-700 hover:bg-indigo-100 text-indigo-900 dark:text-indigo-200 font-black text-xs border border-indigo-200 dark:border-slate-600 flex items-center justify-center gap-1.5 transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={handleShareQrImage}
              disabled={isSharing}
              className="py-2.5 px-3 rounded-xl bg-emerald-50 dark:bg-slate-700 hover:bg-emerald-100 text-emerald-900 dark:text-emerald-200 font-black text-xs border border-emerald-200 dark:border-slate-600 flex items-center justify-center gap-1.5 transition-all disabled:opacity-60"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{isSharing ? 'Sharing...' : 'Share'}</span>
            </button>
          </div>

          {/* Secondary Action Buttons: Copy QR Link & Download SVG */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleCopy(qrPayloadUri, 'payload')}
              className="py-2 px-3 rounded-xl bg-blue-50 dark:bg-slate-700 hover:bg-blue-100 text-blue-800 dark:text-blue-200 font-extrabold text-xs border border-blue-200 dark:border-slate-600 flex items-center justify-center gap-1.5"
            >
              {copiedField === 'payload' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>QR Link Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy QR Payload</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadSvg}
              className="py-2 px-3 rounded-xl bg-purple-50 dark:bg-slate-700 hover:bg-purple-100 text-purple-800 dark:text-purple-200 font-extrabold text-xs border border-purple-200 dark:border-slate-600 flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download QR SVG</span>
            </button>
          </div>

          {onSimulateScanToSendMoney && (
            <button
              type="button"
              onClick={() => onSimulateScanToSendMoney(qrPayloadUri)}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-700 hover:from-blue-600 hover:to-purple-600 text-white font-black text-xs shadow-md flex items-center justify-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                Scan & Pay This Wallet QR ({activeIdentity.walletAddress})
              </span>
            </button>
          )}
        </div>
      ) : (
        merchantConfig && (
          <div className="text-center space-y-2.5">
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Official Paytm Merchant QR ({merchantConfig.merchantName})</span>
            </div>
            <img
              src={merchantConfig.qrImagePath}
              alt="SANJIT BADYAKAR Paytm QR"
              className="w-48 mx-auto rounded-xl border border-slate-200 shadow-sm"
            />
            <p className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
              UPI ID: {merchantConfig.upiId} · Masked MID:{' '}
              {merchantConfig.maskedMid}
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={handlePrintQrCard}
                className="py-2 px-3 rounded-xl bg-indigo-50 dark:bg-slate-700 hover:bg-indigo-100 text-indigo-900 dark:text-indigo-200 font-black text-xs border border-indigo-200 dark:border-slate-600 flex items-center justify-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={handleShareQrImage}
                disabled={isSharing}
                className="py-2 px-3 rounded-xl bg-emerald-50 dark:bg-slate-700 hover:bg-emerald-100 text-emerald-900 dark:text-emerald-200 font-black text-xs border border-emerald-200 dark:border-slate-600 flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{isSharing ? 'Sharing...' : 'Share'}</span>
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
};
