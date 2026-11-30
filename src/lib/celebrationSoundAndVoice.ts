// ============================================================================
// RECHARGE EXPRES – PREMIUM SUCCESS SOUND, VOICE (TTS) & RECEIPT ENGINE
// Owner: SANJIT BADYAKAR
// ============================================================================

export interface CelebrationPreferences {
  rechargeSuccessSound: boolean;
  walletCreditVoice: boolean;
  celebrationAnimation: boolean;
  vibrationEnabled: boolean;
  voiceLanguage: 'en-IN' | 'hi-IN';
  soundVolume: number; // 0.0 to 1.0
  voiceSoundEffect: boolean;
}

export const DEFAULT_CELEBRATION_PREFERENCES: CelebrationPreferences = {
  rechargeSuccessSound: true,
  walletCreditVoice: true,
  celebrationAnimation: true,
  vibrationEnabled: true,
  voiceLanguage: 'en-IN',
  soundVolume: 0.85,
  voiceSoundEffect: true,
};

const PREFS_STORAGE_KEY = 'rex_celebration_voice_prefs_v1';
const ANNOUNCED_EVENTS_STORAGE_KEY = 'rex_announced_backend_events_v1';

const announcedMemorySet = new Set<string>();

export function loadCelebrationPreferences(): CelebrationPreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_CELEBRATION_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<CelebrationPreferences>;
    return {
      rechargeSuccessSound:
        typeof parsed.rechargeSuccessSound === 'boolean'
          ? parsed.rechargeSuccessSound
          : DEFAULT_CELEBRATION_PREFERENCES.rechargeSuccessSound,
      walletCreditVoice:
        typeof parsed.walletCreditVoice === 'boolean'
          ? parsed.walletCreditVoice
          : DEFAULT_CELEBRATION_PREFERENCES.walletCreditVoice,
      celebrationAnimation:
        typeof parsed.celebrationAnimation === 'boolean'
          ? parsed.celebrationAnimation
          : DEFAULT_CELEBRATION_PREFERENCES.celebrationAnimation,
      vibrationEnabled:
        typeof parsed.vibrationEnabled === 'boolean'
          ? parsed.vibrationEnabled
          : DEFAULT_CELEBRATION_PREFERENCES.vibrationEnabled,
      voiceLanguage:
        parsed.voiceLanguage === 'hi-IN' || parsed.voiceLanguage === 'en-IN'
          ? parsed.voiceLanguage
          : DEFAULT_CELEBRATION_PREFERENCES.voiceLanguage,
      soundVolume:
        typeof parsed.soundVolume === 'number' &&
        Number.isFinite(parsed.soundVolume)
          ? Math.max(0, Math.min(1, parsed.soundVolume))
          : DEFAULT_CELEBRATION_PREFERENCES.soundVolume,
      voiceSoundEffect:
        typeof parsed.voiceSoundEffect === 'boolean'
          ? parsed.voiceSoundEffect
          : DEFAULT_CELEBRATION_PREFERENCES.voiceSoundEffect,
    };
  } catch {
    return DEFAULT_CELEBRATION_PREFERENCES;
  }
}

export function saveCelebrationPreferences(
  prefs: CelebrationPreferences
): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors in private mode
  }
}

/**
 * Checks if a backend-verified transaction or wallet credit event ID has already
 * triggered its celebration sound / voice announcement to prevent duplicate playback
 * when status refreshes multiple times.
 */
export function hasEventBeenAnnounced(eventId: string): boolean {
  if (!eventId) return true;
  if (announcedMemorySet.has(eventId)) return true;
  try {
    const raw = sessionStorage.getItem(ANNOUNCED_EVENTS_STORAGE_KEY);
    if (raw) {
      const list = JSON.parse(raw) as string[];
      if (Array.isArray(list) && list.includes(eventId)) {
        announcedMemorySet.add(eventId);
        return true;
      }
    }
  } catch {
    // Fallback to memory set
  }
  return false;
}

export function markEventAsAnnounced(eventId: string): void {
  if (!eventId) return;
  announcedMemorySet.add(eventId);
  try {
    const raw = sessionStorage.getItem(ANNOUNCED_EVENTS_STORAGE_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    if (!list.includes(eventId)) {
      const next = [eventId, ...list].slice(0, 200);
      sessionStorage.setItem(
        ANNOUNCED_EVENTS_STORAGE_KEY,
        JSON.stringify(next)
      );
    }
  } catch {
    // Fallback to memory set
  }
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function triggerHapticVibration(
  pattern: number | number[],
  prefs: CelebrationPreferences
): void {
  if (!prefs.vibrationEnabled) return;
  try {
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on devices without vibration hardware
  }
}

/**
 * Plays a pleasant multi-layered Recharge Success Celebration Sound:
 * 1. Digital crystal chime arpeggio
 * 2. Warm major-9th celebration chord
 * 3. Gentle fireworks-style sparkle shimmer
 */
export function playRechargeSuccessSound(prefs: CelebrationPreferences): void {
  triggerHapticVibration([110, 50, 170], prefs);

  if (!prefs.rechargeSuccessSound || prefs.soundVolume <= 0.01) return;
  if (
    typeof document !== 'undefined' &&
    document.visibilityState === 'hidden'
  ) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(prefs.soundVolume * 0.42, now);
    masterGain.connect(ctx.destination);

    // 1. Digital Success Chime Arpeggio (C5 -> E5 -> G5 -> B5 -> D6 -> G6)
    const chimeNotes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    chimeNotes.forEach((freq, idx) => {
      const startTime = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();

      osc.type = idx < 3 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      noteGain.gain.setValueAtTime(0.001, startTime);
      noteGain.gain.linearRampToValueAtTime(0.32, startTime + 0.02);
      noteGain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.65);

      osc.connect(noteGain);
      noteGain.connect(masterGain);

      osc.start(startTime);
      osc.stop(startTime + 0.68);
    });

    // 2. Warm Harmonic Pad Resolution Chord at +0.38s
    const chordFreqs = [523.25, 659.25, 783.99, 1046.5];
    chordFreqs.forEach((freq) => {
      const start = now + 0.38;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0005, start + 1.15);

      osc.connect(gain);
      gain.connect(masterGain);

      osc.start(start);
      osc.stop(start + 1.18);
    });

    // 3. Celebratory Fireworks Sparkle Shimmer (high bell sparkles)
    const sparkleFreqs = [2093.0, 2637.02, 3135.96, 2349.32, 3520.0];
    sparkleFreqs.forEach((freq, idx) => {
      const start = now + 0.45 + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.06, start + 0.22);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0005, start + 0.25);

      osc.connect(gain);
      gain.connect(masterGain);

      osc.start(start);
      osc.stop(start + 0.27);
    });
  } catch {
    // Graceful fallback if audio context is restricted
  }
}

/**
 * Plays a distinct low descending alert sound when a recharge is confirmed FAILED.
 */
export function playRechargeFailedSound(prefs: CelebrationPreferences): void {
  triggerHapticVibration([100, 60, 100, 60, 180], prefs);

  if (!prefs.rechargeSuccessSound || prefs.soundVolume <= 0.01) return;
  if (
    typeof document !== 'undefined' &&
    document.visibilityState === 'hidden'
  ) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(prefs.soundVolume * 0.35, now);
    masterGain.connect(ctx.destination);

    // Distinct descending minor alert tones (G4 -> Eb4 -> Bb3)
    const failNotes = [
      { freq: 392.0, offset: 0, dur: 0.22 },
      { freq: 311.13, offset: 0.19, dur: 0.24 },
      { freq: 233.08, offset: 0.4, dur: 0.42 },
    ];
    failNotes.forEach((note) => {
      const start = now + note.offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.freq, start);
      osc.frequency.exponentialRampToValueAtTime(
        note.freq * 0.94,
        start + note.dur
      );

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.36, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + note.dur);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(start);
      osc.stop(start + note.dur + 0.02);
    });
  } catch {
    // Graceful fallback
  }
}

/**
 * Plays a calm two-pulse notification chime when a recharge enters PENDING status.
 */
export function playRechargePendingSound(prefs: CelebrationPreferences): void {
  triggerHapticVibration([65, 90, 65], prefs);

  if (!prefs.rechargeSuccessSound || prefs.soundVolume <= 0.01) return;
  if (
    typeof document !== 'undefined' &&
    document.visibilityState === 'hidden'
  ) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(prefs.soundVolume * 0.3, now);
    masterGain.connect(ctx.destination);

    const pendingNotes = [
      { freq: 587.33, offset: 0, dur: 0.22 },
      { freq: 659.25, offset: 0.22, dur: 0.28 },
    ];
    pendingNotes.forEach((note) => {
      const start = now + note.offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.28, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + note.dur);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(start);
      osc.stop(start + note.dur + 0.03);
    });
  } catch {
    // Graceful fallback
  }
}

/**
 * Plays a crisp Golden Coin Cascade Chime when a wallet credit arrives.
 */
export function playWalletCoinCreditSound(prefs: CelebrationPreferences): void {
  triggerHapticVibration([80, 40, 130], prefs);

  if (!prefs.voiceSoundEffect || prefs.soundVolume <= 0.01) return;
  if (
    typeof document !== 'undefined' &&
    document.visibilityState === 'hidden'
  ) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(prefs.soundVolume * 0.38, now);
    masterGain.connect(ctx.destination);

    // Metallic coin drop notes (A5 -> C#6 -> E6 -> A6)
    const coinNotes = [880.0, 1108.73, 1318.51, 1760.0];
    coinNotes.forEach((freq, idx) => {
      const start = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.3, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.5);

      osc.connect(gain);
      gain.connect(masterGain);

      osc.start(start);
      osc.stop(start + 0.52);
    });
  } catch {
    // Ignore audio errors
  }
}

/**
 * Plays a short confirmation beep when the Camera QR Scanner locks onto a Wallet QR code.
 */
export function playQrScanBeepSound(prefs: CelebrationPreferences): void {
  triggerHapticVibration(65, prefs);
  if (prefs.soundVolume <= 0.01) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1046.5, now);
    osc.frequency.setValueAtTime(1396.91, now + 0.07);

    gain.gain.setValueAtTime(prefs.soundVolume * 0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  } catch {
    // Ignore
  }
}

export function stopAllVoiceAnnouncements(): void {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore
  }
}

function selectPreferredVoice(
  lang: 'en-IN' | 'hi-IN'
): SpeechSynthesisVoice | null {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return null;
    }
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    const femaleKeywords = [
      'female',
      'heera',
      'veena',
      'neerja',
      'priya',
      'aditi',
      'raveena',
      'lekha',
      'swara',
      'kavya',
      'samantha',
      'zira',
      'google हिन्दी',
      'google english',
    ];

    if (lang === 'hi-IN') {
      const hindiVoices = voices.filter(
        (v) =>
          v.lang.toLowerCase().startsWith('hi') ||
          v.name.toLowerCase().includes('hindi') ||
          v.name.includes('हिन्दी')
      );
      const femaleHindi = hindiVoices.find((v) =>
        femaleKeywords.some((kw) => v.name.toLowerCase().includes(kw))
      );
      if (femaleHindi) return femaleHindi;
      if (hindiVoices.length > 0) return hindiVoices[0];
    }

    // Default: Indian English female voice ('en-IN')
    const indianEnglishVoices = voices.filter(
      (v) =>
        v.lang.toLowerCase() === 'en-in' ||
        v.lang.toLowerCase().startsWith('en-in') ||
        v.name.toLowerCase().includes('india')
    );
    const femaleIndian = indianEnglishVoices.find((v) =>
      femaleKeywords.some((kw) => v.name.toLowerCase().includes(kw))
    );
    if (femaleIndian) return femaleIndian;
    if (indianEnglishVoices.length > 0) return indianEnglishVoices[0];

    // Next fallback: any English female voice
    const anyEnglishVoices = voices.filter((v) =>
      v.lang.toLowerCase().startsWith('en')
    );
    const femaleEnglish = anyEnglishVoices.find((v) =>
      femaleKeywords.some((kw) => v.name.toLowerCase().includes(kw))
    );
    if (femaleEnglish) return femaleEnglish;
    return anyEnglishVoices[0] || voices[0] || null;
  } catch {
    return null;
  }
}

export function buildWalletCreditSpeechSentences(
  creditedAmount: number,
  availableBalance: number,
  lang: 'en-IN' | 'hi-IN'
): { sentence1: string; sentence2: string } {
  const cleanCredit = Math.round(creditedAmount);
  const cleanBalance = Math.round(availableBalance);

  if (lang === 'hi-IN') {
    return {
      sentence1: `बधाई हो! आपके वॉलेट में ${cleanCredit} रुपये जमा किए गए हैं।`,
      sentence2: `आपका उपलब्ध वॉलेट बैलेंस ${cleanBalance} रुपये है।`,
    };
  }

  return {
    sentence1: `Congratulations! Your wallet has been credited with ${cleanCredit} rupees.`,
    sentence2: `Your available wallet balance is ${cleanBalance} rupees.`,
  };
}

/**
 * Triggers automatic Text-to-Speech announcement when the backend confirms
 * that money has been credited to the user's wallet.
 */
export function announceWalletCreditVoice(
  creditedAmount: number,
  availableBalance: number,
  prefs: CelebrationPreferences
): { announced: boolean; transcript: string } {
  const { sentence1, sentence2 } = buildWalletCreditSpeechSentences(
    creditedAmount,
    availableBalance,
    prefs.voiceLanguage
  );
  const fullTranscript = `${sentence1} ${sentence2}`;

  // Play optional coin chime before speech
  if (prefs.voiceSoundEffect) {
    playWalletCoinCreditSound(prefs);
  } else {
    triggerHapticVibration([80, 40, 120], prefs);
  }

  if (!prefs.walletCreditVoice || prefs.soundVolume <= 0.01) {
    return { announced: false, transcript: fullTranscript };
  }

  if (
    typeof document !== 'undefined' &&
    document.visibilityState === 'hidden'
  ) {
    return { announced: false, transcript: fullTranscript };
  }

  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return { announced: false, transcript: fullTranscript };
    }

    window.speechSynthesis.cancel();

    const speakSequence = () => {
      const selectedVoice = selectPreferredVoice(prefs.voiceLanguage);
      const hasNativeHindiVoice =
        selectedVoice &&
        (selectedVoice.lang.toLowerCase().startsWith('hi') ||
          selectedVoice.name.toLowerCase().includes('hindi') ||
          selectedVoice.name.includes('हिन्दी'));

      const cleanCredit = Math.round(creditedAmount);
      const cleanBalance = Math.round(availableBalance);

      // If user chose Hindi but device only has an English voice, use phonetic Hindi so TTS speaks clearly
      const text1 =
        prefs.voiceLanguage === 'hi-IN' && !hasNativeHindiVoice
          ? `Badhaai ho! Aapke wallet mein ${cleanCredit} rupaye jama kiye gaye hain.`
          : sentence1;
      const text2 =
        prefs.voiceLanguage === 'hi-IN' && !hasNativeHindiVoice
          ? `Aapka available wallet balance ${cleanBalance} rupaye hai.`
          : sentence2;

      const utter1 = new SpeechSynthesisUtterance(text1);
      const utter2 = new SpeechSynthesisUtterance(text2);

      if (selectedVoice) {
        utter1.voice = selectedVoice;
        utter2.voice = selectedVoice;
      }
      utter1.lang =
        prefs.voiceLanguage === 'hi-IN' && hasNativeHindiVoice
          ? 'hi-IN'
          : 'en-IN';
      utter2.lang = utter1.lang;

      utter1.volume = Math.max(0, Math.min(1, prefs.soundVolume));
      utter2.volume = Math.max(0, Math.min(1, prefs.soundVolume));

      // Slightly warm, clear Indian female cadence
      utter1.pitch = 1.06;
      utter1.rate = 0.98;
      utter2.pitch = 1.06;
      utter2.rate = 0.98;

      window.speechSynthesis.speak(utter1);
      window.speechSynthesis.speak(utter2);
    };

    // Delay 320ms if coin sound effect is enabled so chime and voice blend harmoniously
    const delayMs = prefs.voiceSoundEffect ? 320 : 40;
    setTimeout(speakSequence, delayMs);

    return { announced: true, transcript: fullTranscript };
  } catch {
    return { announced: false, transcript: fullTranscript };
  }
}

export interface ReceiptTransactionData {
  txnRef: string;
  operatorRefId?: string;
  serviceCategory: string;
  operatorName: string;
  targetIdentifier: string;
  circle?: string;
  amount: number;
  cashbackAmount?: number;
  planDescription?: string;
  timestamp: string;
  customerName: string;
}

/**
 * Generates a high-resolution PNG Blob for a Recharge / Bill Payment Receipt
 * without calling window.open or window.alert.
 */
export function generateReceiptPngBlob(
  receipt: ReceiptTransactionData
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    const width = 680;
    const height = 860;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Canvas context unavailable'));
      return;
    }

    // Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#0F172A');
    bgGrad.addColorStop(0.5, '#1E1B4B');
    bgGrad.addColorStop(1, '#311042');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // White receipt card
    const cardX = 44;
    const cardY = 48;
    const cardW = width - 88;
    const cardH = height - 96;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 32);
    ctx.fill();

    // Top banner inside card
    const headerGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + 150);
    headerGrad.addColorStop(0, '#1D4ED8');
    headerGrad.addColorStop(0.5, '#4338CA');
    headerGrad.addColorStop(1, '#6D28D9');
    ctx.fillStyle = headerGrad;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, 155, [32, 32, 0, 0]);
    ctx.fill();

    ctx.fillStyle = '#FBBF24';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RECHARGE EXPRES • OFFICIAL PAYMENT RECEIPT', width / 2, cardY + 42);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('TRANSACTION SUCCESSFUL', width / 2, cardY + 86);

    ctx.fillStyle = '#A7F3D0';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(`TXN ID: ${receipt.txnRef}`, width / 2, cardY + 122);

    // Green Check Circle
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.arc(width / 2, cardY + 215, 36, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('✓', width / 2, cardY + 227);

    // Amount
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText(`₹${receipt.amount.toFixed(2)}`, width / 2, cardY + 305);

    if (receipt.cashbackAmount && receipt.cashbackAmount > 0) {
      ctx.fillStyle = '#059669';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(
        `+₹${receipt.cashbackAmount.toFixed(2)} Instant Cashback Credited`,
        width / 2,
        cardY + 334
      );
    }

    // Divider
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cardX + 36, cardY + 360);
    ctx.lineTo(cardX + cardW - 36, cardY + 360);
    ctx.stroke();

    // Receipt Details Table
    const rows: [string, string][] = [
      ['Service Type', receipt.serviceCategory.toUpperCase()],
      ['Operator / Biller', receipt.operatorName],
      ['Mobile / Account No.', receipt.targetIdentifier],
      ['Telecom Circle', receipt.circle || 'All India'],
      ['Operator Ref ID', receipt.operatorRefId || receipt.txnRef],
      ['Date & Time', receipt.timestamp],
      ['Customer Name', receipt.customerName],
      ['Merchant Owner', 'SANJIT BADYAKAR'],
    ];

    let rowY = cardY + 402;
    rows.forEach(([label, val]) => {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#64748B';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(label, cardX + 44, rowY);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(String(val).slice(0, 34), cardX + cardW - 44, rowY);

      rowY += 42;
    });

    // Footer
    ctx.textAlign = 'center';
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(
      'Thank you for using Recharge Expres • Verified Backend Transaction',
      width / 2,
      cardY + cardH - 26
    );

    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode receipt PNG'));
    }, 'image/png');
  });
}
