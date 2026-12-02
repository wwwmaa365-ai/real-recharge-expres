// ============================================================================
// RECHARGE EXPRES — SARAL RECHARGE API STATUS PARSER & ATOMIC LEDGER ENGINE
// ============================================================================

export type CanonicalRechargeStatus = 'PENDING' | 'SUCCESS' | 'FAILED';
export type RefundState = 'none' | 'refunded' | 'not_applicable';

export interface PersistentWalletLedgerEntry {
  entryId: string;
  userId: string;
  transactionId: string;
  entryType: 'DEBIT' | 'REFUND' | 'COMMISSION' | 'CREDIT';
  amount: number;
  balanceBefore?: number;
  balanceAfter: number;
  remarks: string;
  createdAt: string;
}

export interface PersistentRechargeTransaction {
  transactionId: string; // Same as txnRef (request_order_id)
  txnRef: string; // Backward-compatible alias
  userId: string;
  mobileNumber: string; // Same as targetIdentifier
  targetIdentifier: string; // Backward-compatible alias
  operatorId: string;
  operatorName: string;
  serviceCategory: string;
  circle: string;
  planDescription: string;
  amount: number;
  commission: number;
  saralCommission: number;
  cashbackAmount: number;
  paymentMethod: 'Wallet' | 'PhonePe' | 'Paytm' | 'UPI';
  apiTransactionId: string; // Saral order_id
  saralCompanyOrderId: string; // Backward-compatible alias
  operatorRefId: string; // Saral operator_id
  saralProviderId: string;
  saralServiceId: string;
  status: 'pending' | 'success' | 'failed' | 'refunded';
  canonicalStatus: CanonicalRechargeStatus;
  failureReason: string;
  saralMessage: string;
  saralRemark: string;
  saralResponseType: 'success' | 'error';
  refundStatus: RefundState;
  refundTransactionId: string;
  rawApiResponse: Record<string, unknown> | null;
  statusHistory: {
    status: CanonicalRechargeStatus;
    source: 'INITIATED' | 'SARAL_RECHARGE' | 'SARAL_STATUS_CHECK' | 'SARAL_WEBHOOK' | 'TIMEOUT_GUARD';
    reason: string;
    timestamp: string;
  }[];
  apiRouteUsed: string;
  apiMode: 'LIVE_API' | 'DEMO_MODE';
  createdAt: string;
  updatedAt: string;
}

export interface AtomicLedgerStoreSlice {
  walletBalances: Record<string, number>;
  rechargeTransactions: PersistentRechargeTransaction[];
  walletLedger: PersistentWalletLedgerEntry[];
  debitedTransactionIds: string[];
  refundedTransactionIds: string[];
  cashbackCreditedTransactionIds: string[];
}

const SECRET_KEY_PATTERN = /(api_?key|pin|password|secret|authorization|cookie|token)/i;

/**
 * Deeply clones and strips any sensitive credential keys before persisting
 * Saral API responses to disk or Firestore.
 */
export function sanitizeSaralResponse(
  raw: unknown
): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object') return null;

  const cleanValue = (val: unknown, depth: number): unknown => {
    if (depth > 4) return '[Truncated]';
    if (val === null || val === undefined) return val;
    if (Array.isArray(val)) {
      return val.slice(0, 25).map((item) => cleanValue(item, depth + 1));
    }
    if (typeof val === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
        if (SECRET_KEY_PATTERN.test(k)) {
          continue;
        }
        out[k] = cleanValue(v, depth + 1);
      }
      return out;
    }
    if (typeof val === 'string') {
      // Redact any accidentally echoed api_key or pin query params
      return val
        .replace(/(api_key=)[^&\s]+/gi, '$1[REDACTED]')
        .replace(/(pin=)[^&\s]+/gi, '$1[REDACTED]')
        .slice(0, 600);
    }
    return val;
  };

  return cleanValue(raw, 0) as Record<string, unknown>;
}

export interface ParsedSaralResponse {
  canonicalStatus: CanonicalRechargeStatus;
  legacyStatus: 'pending' | 'success' | 'failed';
  saralResponseType: 'success' | 'error';
  apiTransactionId: string;
  operatorRefId: string;
  commission: number;
  message: string;
  remark: string;
  failureReason: string;
  sanitizedRaw: Record<string, unknown> | null;
}

/**
 * Strictly parses Saral Recharge API Partner V1 responses.
 * - Never assumes HTTP 200 means success.
 * - Treats network timeout / in-flight connection errors as PENDING (never auto-refunds in-flight requests).
 * - Maps explicit Success / Failed / Pending statuses from Saral JSON.
 */
export function parseSaralApiResponse(
  raw: Record<string, unknown> | null,
  options: {
    calledLiveApi: boolean;
    isTimeout?: boolean;
    isNetworkError?: boolean;
    errorMessage?: string;
    isStatusCheck?: boolean;
  }
): ParsedSaralResponse {
  const sanitizedRaw = sanitizeSaralResponse(raw);

  // Pre-call configuration failure (request was NEVER dispatched to Saral)
  if (!options.calledLiveApi) {
    const reason =
      options.errorMessage ||
      'Saral Recharge API credentials are not configured on backend.';
    return {
      canonicalStatus: 'FAILED',
      legacyStatus: 'failed',
      saralResponseType: 'error',
      apiTransactionId: '',
      operatorRefId: '',
      commission: 0,
      message: reason,
      remark: reason,
      failureReason: reason,
      sanitizedRaw: {
        error: reason,
        calledLiveApi: false,
      },
    };
  }

  // Request WAS dispatched to Saral, but timed out or dropped before a valid JSON response arrived.
  // Keep PENDING so status-check can verify and we never prematurely refund an operator-processed recharge.
  if (options.isTimeout || options.isNetworkError || !raw) {
    const reason =
      options.errorMessage ||
      'Saral API request timed out or network interrupted. Marked PENDING for automatic status verification.';
    return {
      canonicalStatus: 'PENDING',
      legacyStatus: 'pending',
      saralResponseType: 'error',
      apiTransactionId: '',
      operatorRefId: '',
      commission: 0,
      message: reason,
      remark: reason,
      failureReason: reason,
      sanitizedRaw: sanitizedRaw || {
        timeout: Boolean(options.isTimeout),
        networkError: Boolean(options.isNetworkError),
        message: reason,
      },
    };
  }

  const nestedData =
    raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data)
      ? (raw.data as Record<string, unknown>)
      : null;

  const rawStatus = String(nestedData?.status ?? raw.status ?? '')
    .trim()
    .toLowerCase();
  const rawType = String(raw.type ?? nestedData?.type ?? '')
    .trim()
    .toLowerCase();
  const apiTransactionId = String(
    nestedData?.order_id ?? raw.order_id ?? ''
  ).trim();
  const operatorRefId = String(
    nestedData?.operator_id ?? raw.operator_id ?? ''
  ).trim();
  const parsedComm = Number(nestedData?.commission ?? raw.commission);
  const commission =
    Number.isFinite(parsedComm) && parsedComm >= 0 ? parsedComm : 0;
  const topMessage = String(raw.message || '').trim();
  const nestedRemark = String(nestedData?.remark ?? raw.remark ?? '').trim();
  const isGenericGetSuccess =
    topMessage.toLowerCase() === 'get sucessfuly' ||
    topMessage.toLowerCase() === 'get successfully';
  const message =
    isGenericGetSuccess && nestedRemark
      ? nestedRemark
      : topMessage || nestedRemark;
  const remark = nestedRemark || topMessage;

  // Explicit SUCCESS
  if (
    (rawStatus === 'success' || rawStatus === 'completed') &&
    rawType !== 'error'
  ) {
    return {
      canonicalStatus: 'SUCCESS',
      legacyStatus: 'success',
      saralResponseType: 'success',
      apiTransactionId,
      operatorRefId,
      commission,
      message: message || 'Recharge Successful',
      remark: remark || message || 'Confirmed by Saral Recharge API',
      failureReason: '',
      sanitizedRaw,
    };
  }

  // Explicit PENDING / PROCESSING / INITIATED
  if (
    (rawStatus === 'pending' ||
      rawStatus === 'processing' ||
      rawStatus === 'initiated' ||
      rawStatus === 'inprocess' ||
      rawStatus === 'accepted') &&
    rawType !== 'error'
  ) {
    const pendingReason =
      remark ||
      message ||
      'Recharge accepted by operator switch — awaiting final confirmation.';
    return {
      canonicalStatus: 'PENDING',
      legacyStatus: 'pending',
      saralResponseType: 'success',
      apiTransactionId,
      operatorRefId,
      commission,
      message: message || 'Recharge Pending',
      remark: pendingReason,
      failureReason: pendingReason,
      sanitizedRaw,
    };
  }

  // Explicit FAILED / REFUNDED / ERROR
  if (
    rawStatus === 'failed' ||
    rawStatus === 'failure' ||
    rawStatus === 'refunded' ||
    rawStatus === 'reversed' ||
    rawStatus === 'rejected' ||
    rawType === 'error'
  ) {
    // On status-check endpoints, transient "invalid ip" or "record not found" should NOT wrongly claim operator confirmed failure unless explicit failed status
    const lowerMsg = message.toLowerCase();
    if (
      options.isStatusCheck &&
      rawStatus !== 'failed' &&
      rawStatus !== 'failure' &&
      rawStatus !== 'refunded' &&
      (lowerMsg.includes('invaild ip') ||
        lowerMsg.includes('invalid ip') ||
        lowerMsg.includes('could not be found'))
    ) {
      return {
        canonicalStatus: 'PENDING',
        legacyStatus: 'pending',
        saralResponseType: 'error',
        apiTransactionId,
        operatorRefId,
        commission: 0,
        message: message || 'Unable to verify status due to IP whitelist',
        remark: remark || message,
        failureReason: message || 'Status check blocked pending IP whitelist',
        sanitizedRaw,
      };
    }

    const reason =
      [message, remark && remark !== message ? remark : '']
        .filter(Boolean)
        .join(' — ') || 'Recharge failed at Saral Recharge API';
    return {
      canonicalStatus: 'FAILED',
      legacyStatus: 'failed',
      saralResponseType: 'error',
      apiTransactionId,
      operatorRefId,
      commission: 0,
      message: message || 'Recharge Failed',
      remark: remark || reason,
      failureReason: reason,
      sanitizedRaw,
    };
  }

  // Ambiguous response without explicit success or failed: keep PENDING safely
  const ambiguousReason =
    message ||
    remark ||
    `Unrecognized Saral status "${rawStatus || 'empty'}" — marked PENDING for status verification.`;
  return {
    canonicalStatus: 'PENDING',
    legacyStatus: 'pending',
    saralResponseType: rawType === 'success' ? 'success' : 'error',
    apiTransactionId,
    operatorRefId,
    commission: 0,
    message: ambiguousReason,
    remark: ambiguousReason,
    failureReason: ambiguousReason,
    sanitizedRaw,
  };
}

/**
 * Ensures atomic single-debit per transactionId before calling Saral API.
 */
export function debitWalletOnceForRecharge(
  store: AtomicLedgerStoreSlice,
  params: {
    userId: string;
    transactionId: string;
    amount: number;
    operatorName: string;
    mobileNumber: string;
    nowIso: string;
  }
): {
  debited: boolean;
  alreadyDebited: boolean;
  insufficientBalance: boolean;
  balanceBefore: number;
  balanceAfter: number;
  ledgerEntry: PersistentWalletLedgerEntry | null;
} {
  const balanceBefore = Number(
    (store.walletBalances[params.userId] ?? 2500).toFixed(2)
  );

  if (store.debitedTransactionIds.includes(params.transactionId)) {
    return {
      debited: false,
      alreadyDebited: true,
      insufficientBalance: false,
      balanceBefore,
      balanceAfter: balanceBefore,
      ledgerEntry: null,
    };
  }

  if (balanceBefore < params.amount) {
    return {
      debited: false,
      alreadyDebited: false,
      insufficientBalance: true,
      balanceBefore,
      balanceAfter: balanceBefore,
      ledgerEntry: null,
    };
  }

  const balanceAfter = Number((balanceBefore - params.amount).toFixed(2));
  store.walletBalances[params.userId] = balanceAfter;
  store.debitedTransactionIds.push(params.transactionId);

  const ledgerEntry: PersistentWalletLedgerEntry = {
    entryId: `WLD_${Date.now()}_${params.transactionId.slice(-6)}`,
    userId: params.userId,
    transactionId: params.transactionId,
    entryType: 'DEBIT',
    amount: params.amount,
    balanceAfter,
    remarks: `Recharge debit for ${params.operatorName} (${params.mobileNumber})`,
    createdAt: params.nowIso,
  };
  store.walletLedger.unshift(ledgerEntry);

  return {
    debited: true,
    alreadyDebited: false,
    insufficientBalance: false,
    balanceBefore,
    balanceAfter,
    ledgerEntry,
  };
}

/**
 * Guarantees a failed recharge is refunded AT MOST ONCE (strict idempotency lock).
 */
export function refundWalletOnceForRecharge(
  store: AtomicLedgerStoreSlice,
  txn: PersistentRechargeTransaction,
  reason: string,
  nowIso: string
): {
  refunded: boolean;
  alreadyRefunded: boolean;
  refundDelta: number;
  refundTransactionId: string;
  balanceAfter: number;
  ledgerEntry: PersistentWalletLedgerEntry | null;
} {
  const currentBalance = Number(
    (store.walletBalances[txn.userId] ?? 2500).toFixed(2)
  );

  // Strict double-refund guard
  if (
    txn.refundStatus === 'refunded' ||
    Boolean(txn.refundTransactionId) ||
    store.refundedTransactionIds.includes(txn.transactionId)
  ) {
    return {
      refunded: false,
      alreadyRefunded: true,
      refundDelta: 0,
      refundTransactionId: txn.refundTransactionId || '',
      balanceAfter: currentBalance,
      ledgerEntry: null,
    };
  }

  // Only refund if wallet was actually debited for this transaction
  if (!store.debitedTransactionIds.includes(txn.transactionId)) {
    txn.refundStatus = 'not_applicable';
    return {
      refunded: false,
      alreadyRefunded: false,
      refundDelta: 0,
      refundTransactionId: '',
      balanceAfter: currentBalance,
      ledgerEntry: null,
    };
  }

  // If cashback was previously credited (e.g., rare webhook reversal), net it cleanly
  const netRefund = Number(
    Math.max(0, txn.amount - (txn.cashbackAmount || 0)).toFixed(2)
  );
  const balanceAfter = Number((currentBalance + netRefund).toFixed(2));
  const refundTransactionId = `RFD${Date.now().toString().slice(-8)}${txn.transactionId.slice(-4)}`;

  store.walletBalances[txn.userId] = balanceAfter;
  store.refundedTransactionIds.push(txn.transactionId);

  txn.refundStatus = 'refunded';
  txn.refundTransactionId = refundTransactionId;
  txn.cashbackAmount = 0;

  const ledgerEntry: PersistentWalletLedgerEntry = {
    entryId: refundTransactionId,
    userId: txn.userId,
    transactionId: txn.transactionId,
    entryType: 'REFUND',
    amount: netRefund,
    balanceAfter,
    remarks: `Auto-refund for failed recharge ${txn.transactionId}: ${reason.slice(0, 140)}`,
    createdAt: nowIso,
  };
  store.walletLedger.unshift(ledgerEntry);

  return {
    refunded: true,
    alreadyRefunded: false,
    refundDelta: netRefund,
    refundTransactionId,
    balanceAfter,
    ledgerEntry,
  };
}

/**
 * Credits cashback / commission AT MOST ONCE when recharge reaches confirmed SUCCESS.
 */
export function creditCashbackOnceForRecharge(
  store: AtomicLedgerStoreSlice,
  txn: PersistentRechargeTransaction,
  cashbackAmount: number,
  nowIso: string
): {
  credited: boolean;
  balanceAfter: number;
  ledgerEntry: PersistentWalletLedgerEntry | null;
} {
  const currentBalance = Number(
    (store.walletBalances[txn.userId] ?? 2500).toFixed(2)
  );
  const cleanCashback = Number(Math.max(0, cashbackAmount).toFixed(2));

  if (
    cleanCashback <= 0 ||
    store.cashbackCreditedTransactionIds.includes(txn.transactionId)
  ) {
    return {
      credited: false,
      balanceAfter: currentBalance,
      ledgerEntry: null,
    };
  }

  const balanceAfter = Number((currentBalance + cleanCashback).toFixed(2));
  store.walletBalances[txn.userId] = balanceAfter;
  store.cashbackCreditedTransactionIds.push(txn.transactionId);
  txn.cashbackAmount = cleanCashback;

  const ledgerEntry: PersistentWalletLedgerEntry = {
    entryId: `CBK${Date.now().toString().slice(-8)}${txn.transactionId.slice(-4)}`,
    userId: txn.userId,
    transactionId: txn.transactionId,
    entryType: 'COMMISSION',
    amount: cleanCashback,
    balanceAfter,
    remarks: `Instant cashback/commission for ${txn.operatorName} (${txn.mobileNumber})`,
    createdAt: nowIso,
  };
  store.walletLedger.unshift(ledgerEntry);

  return {
    credited: true,
    balanceAfter,
    ledgerEntry,
  };
}

/**
 * Computes Admin Recharge Analytics summary from persistent recharge transactions.
 */
export function computeAdminRechargeSummary(
  transactions: PersistentRechargeTransaction[]
) {
  let totalCount = 0;
  let successCount = 0;
  let failedCount = 0;
  let pendingCount = 0;
  let totalRechargeAmount = 0;
  let successAmount = 0;
  let refundedCount = 0;
  let totalRefundAmount = 0;

  for (const t of transactions) {
    // Only count actual recharge / bill payment transactions (not wallet_transfer)
    if (
      t.serviceCategory === 'wallet_transfer' ||
      t.serviceCategory === 'wallet_withdraw' ||
      t.serviceCategory === 'wallet_add'
    ) {
      continue;
    }
    totalCount += 1;
    totalRechargeAmount += Number(t.amount || 0);
    const st = (t.canonicalStatus || t.status || '').toUpperCase();
    if (st === 'SUCCESS') {
      successCount += 1;
      successAmount += Number(t.amount || 0);
    } else if (st === 'PENDING') {
      pendingCount += 1;
    } else {
      failedCount += 1;
    }
    if (t.refundStatus === 'refunded') {
      refundedCount += 1;
      totalRefundAmount += Number(t.amount || 0);
    }
  }

  return {
    totalCount,
    successCount,
    failedCount,
    pendingCount,
    totalRechargeAmount: Number(totalRechargeAmount.toFixed(2)),
    successAmount: Number(successAmount.toFixed(2)),
    refundedCount,
    totalRefundAmount: Number(totalRefundAmount.toFixed(2)),
  };
}
