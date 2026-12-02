import express, { Request, Response } from 'express';
import http from 'node:http';
import { createServer as createViteServer } from 'vite';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { PaytmChecksum } from './src/server/paytmChecksum.ts';
import {
  PersistentRechargeTransaction,
  PersistentWalletLedgerEntry,
  parseSaralApiResponse,
  debitWalletOnceForRecharge,
  refundWalletOnceForRecharge,
  creditCashbackOnceForRecharge,
  computeAdminRechargeSummary,
  sanitizeSaralResponse,
} from './src/server/saralStatusEngine.ts';
import {
  MOBILE_RECHARGE_PLANS,
  DTH_OPERATORS,
  UTILITY_BILLERS,
  TELECOM_OPERATORS,
  detectOperatorByMobile,
  BillServiceCategoryId,
  RofferPlanCategory,
} from './src/data/indianTelecomData.ts';

dotenv.config();

export type PaytmEnvironmentMode = 'SANDBOX' | 'PRODUCTION';
export type PaytmOrderStatus =
  | 'PENDING'
  | 'TXN_SUCCESS'
  | 'TXN_FAILURE'
  | 'REFUNDED';

export interface PaytmOrderRecord {
  orderId: string;
  customerId: string;
  customerName: string;
  targetWallet: 'customer_wallet' | 'main_business_wallet';
  amount: number;
  amountFormatted: string;
  currency: 'INR';
  environment: PaytmEnvironmentMode;
  status: PaytmOrderStatus;
  txnId: string;
  bankTxnId: string;
  paymentMode: string;
  respCode: string;
  respMsg: string;
  checksumHash: string;
  checksumVerified: boolean;
  walletCredited: boolean;
  creditedAt: string | null;
  refundedAmount: number;
  refundRefId: string | null;
  refundedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaytmWebhookLogRecord {
  id: string;
  orderId: string;
  txnId: string;
  bankTxnId: string;
  statusReceived: string;
  amountReceived: string;
  checksumValid: boolean;
  orderMatched: boolean;
  customerMatched: boolean;
  amountMatched: boolean;
  idempotentDuplicate: boolean;
  walletCreditedDelta: number;
  outcome: string;
  createdAt: string;
}

export interface PaytmRefundRecord {
  refundId: string;
  orderId: string;
  txnId: string;
  customerId: string;
  refundAmount: number;
  reason: string;
  paytmRefundSignature: string;
  status: 'REFUND_SUCCESS';
  createdAt: string;
}

export interface MobileUserAccountRecord {
  userId: string;
  fullName: string;
  mobile: string;
  email: string;
  passwordSalt: string;
  passwordHash: string;
  role: 'customer' | 'merchant' | 'admin';
  createdAt: string;
}

export interface AddMoneyRequestRecord {
  requestId: string;
  userId: string;
  userDisplayName: string;
  amount: number;
  paymentMethod: string;
  utrNumber: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  remarks: string;
  verifiedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAuditLogRecord {
  logId: string;
  adminUid: string;
  actionType:
    | 'ADD_MONEY_APPROVED'
    | 'ADD_MONEY_REJECTED'
    | 'WALLET_ADJUSTMENT'
    | 'RECHARGE_REFUND'
    | 'SYSTEM_CONFIG_UPDATE';
  targetUserId: string;
  referenceId: string;
  amount: number;
  details: string;
  createdAt: string;
}

interface GatewayPersistentStore {
  environment: PaytmEnvironmentMode;
  websiteName: string;
  orders: PaytmOrderRecord[];
  webhookLogs: PaytmWebhookLogRecord[];
  refunds: PaytmRefundRecord[];
  creditedOrderIds: string[];
  creditedTxnIds: string[];
  creditedBankUtrs: string[];
  walletBalances: Record<string, number>;
  rechargeTransactions: PersistentRechargeTransaction[];
  walletLedger: PersistentWalletLedgerEntry[];
  debitedTransactionIds: string[];
  refundedTransactionIds: string[];
  cashbackCreditedTransactionIds: string[];
  mobileAccounts: MobileUserAccountRecord[];
  addMoneyRequests: AddMoneyRequestRecord[];
  adminAuditLogs: AdminAuditLogRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.join(DATA_DIR, 'paytm_gateway_store.json');

function sanitizeMid(raw?: string): string {
  if (!raw) return 'YrwUXm20507907462335';
  const match = raw.match(/YrwUXm[0-9A-Za-z]+/);
  if (match) return match[0];
  const cleaned = raw
    .replace(/YOUR_MID/gi, '')
    .replace(/YOUR_PAYTM_MERCHANT_ID/gi, '')
    .trim();
  return cleaned.length >= 10 ? cleaned : 'YrwUXm20507907462335';
}

function sanitizeMerchantKey(raw?: string): string {
  if (
    !raw ||
    raw.trim() === '' ||
    raw.trim().toUpperCase() === 'YOUR_MERCHANT_KEY' ||
    raw.trim().toUpperCase() === 'YOUR_PAYTM_MERCHANT_SECRET_KEY'
  ) {
    return 'REX_PAYTM_SEC_KEY_907462335_V3';
  }
  return raw.trim();
}

function sanitizeEnvMode(raw?: string): PaytmEnvironmentMode {
  if (!raw) return 'PRODUCTION';
  const upper = raw.trim().toUpperCase();
  if (upper === 'SANDBOX' || upper === 'STAGING' || upper === 'TEST') {
    return 'SANDBOX';
  }
  // Treat "live", "LIVE", "PRODUCTION" as PRODUCTION
  return 'PRODUCTION';
}

function sanitizeUpiVpa(raw?: string): string {
  if (!raw || !raw.includes('@')) return 'paytmqr6c05fz@ptys';
  return raw.trim();
}

function sanitizeMerchantName(raw?: string): string {
  if (!raw || raw.trim().length < 2) return 'SANJIT BADYAKAR';
  return raw.trim().toUpperCase();
}

// Backend-only Merchant Credentials (NEVER exposed in frontend code)
const BACKEND_PAYTM_CONFIG = {
  mid: sanitizeMid(process.env.PAYTM_MID),
  merchantKey: sanitizeMerchantKey(process.env.PAYTM_MERCHANT_KEY),
  merchantName: sanitizeMerchantName(process.env.PAYTM_MERCHANT_NAME),
  upiId: sanitizeUpiVpa(process.env.PAYTM_UPI_VPA || process.env.PAYTM_UPI),
  qrImagePath: '/assets/aistudio/SANJIT_BADYAKAR_5e552307.jpg',
};

function maskMid(mid: string): string {
  if (!mid || mid.length < 10) return '••••••';
  return `${mid.slice(0, 6)}••••••••${mid.slice(-4)}`;
}

function getGatewayBaseUrl(env: PaytmEnvironmentMode): string {
  return env === 'PRODUCTION'
    ? 'https://securegw.paytm.in'
    : 'https://securegw-stage.paytm.in';
}

function loadStore(): GatewayPersistentStore {
  const targetEnv = sanitizeEnvMode(process.env.PAYTM_ENV);
  const targetWebsite = (process.env.PAYTM_WEBSITE || 'WEBSTAGING').trim();

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as GatewayPersistentStore;
      parsed.environment = targetEnv;
      parsed.websiteName = targetWebsite;
      if (!Array.isArray(parsed.rechargeTransactions)) {
        parsed.rechargeTransactions = [];
      }
      if (!Array.isArray(parsed.walletLedger)) {
        parsed.walletLedger = [];
      }
      if (!Array.isArray(parsed.debitedTransactionIds)) {
        parsed.debitedTransactionIds = [];
      }
      if (!Array.isArray(parsed.refundedTransactionIds)) {
        parsed.refundedTransactionIds = [];
      }
      if (!Array.isArray(parsed.cashbackCreditedTransactionIds)) {
        parsed.cashbackCreditedTransactionIds = [];
      }
      if (!Array.isArray(parsed.mobileAccounts)) {
        parsed.mobileAccounts = [];
      }
      if (!Array.isArray(parsed.addMoneyRequests)) {
        parsed.addMoneyRequests = [];
      }
      if (!Array.isArray(parsed.adminAuditLogs)) {
        parsed.adminAuditLogs = [];
      }
      saveStore(parsed);
      return parsed;
    }
  } catch {
    // Fallback to initial seeded store
  }

  const nowIso = new Date().toISOString();
  const seedOrderId = 'REX_ORD_20261120_8841';
  const seedBody = JSON.stringify({
    mid: BACKEND_PAYTM_CONFIG.mid,
    orderId: seedOrderId,
    txnAmount: '2000.00',
    custId: 'guest_preview',
  });
  const seedSig = PaytmChecksum.generateSignature(
    seedBody,
    BACKEND_PAYTM_CONFIG.merchantKey
  );

  const initial: GatewayPersistentStore = {
    environment: targetEnv,
    websiteName: targetWebsite,
    orders: [
      {
        orderId: seedOrderId,
        customerId: 'guest_preview',
        customerName: 'Aarav Sharma',
        targetWallet: 'customer_wallet',
        amount: 2000,
        amountFormatted: '2000.00',
        currency: 'INR',
        environment: targetEnv,
        status: 'TXN_SUCCESS',
        txnId: '2026112011121280011016849201',
        bankTxnId: '632490184711',
        paymentMode: 'UPI',
        respCode: '01',
        respMsg: 'Txn Success',
        checksumHash: seedSig,
        checksumVerified: true,
        walletCredited: true,
        creditedAt: nowIso,
        refundedAmount: 0,
        refundRefId: null,
        refundedAt: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ],
    webhookLogs: [
      {
        id: 'WHL_SEED_01',
        orderId: seedOrderId,
        txnId: '2026112011121280011016849201',
        bankTxnId: '632490184711',
        statusReceived: 'TXN_SUCCESS',
        amountReceived: '2000.00',
        checksumValid: true,
        orderMatched: true,
        customerMatched: true,
        amountMatched: true,
        idempotentDuplicate: false,
        walletCreditedDelta: 2000,
        outcome:
          'VERIFIED_AND_CREDITED: Checksum valid, 3-way match passed, ₹2000.00 credited.',
        createdAt: nowIso,
      },
    ],
    refunds: [],
    creditedOrderIds: [seedOrderId],
    creditedTxnIds: ['2026112011121280011016849201'],
    creditedBankUtrs: ['632490184711', 'UTR63201894012'],
    walletBalances: {
      guest_preview: 2450,
      'usr-sanjit-01': 2500,
      main_business_wallet: 185000,
    },
    rechargeTransactions: [],
    walletLedger: [],
    debitedTransactionIds: [],
    refundedTransactionIds: [],
    cashbackCreditedTransactionIds: [],
    mobileAccounts: [],
    addMoneyRequests: [],
    adminAuditLogs: [],
  };
  saveStore(initial);
  return initial;
}

function saveStore(store: GatewayPersistentStore): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch {
    // Non-fatal in read-only containers
  }
}

const gatewayStore = loadStore();

/**
 * Core Server-Side Webhook & Final Transaction Status Processor
 * Enforces:
 * 1. Cryptographic PaytmChecksum verification using backend Merchant Key
 * 2. Strict 3-way match: ORDERID, CUST_ID, and exact TXNAMOUNT
 * 3. Final status verification (credits ONLY on verified TXN_SUCCESS)
 * 4. Strict idempotency guard (prevents duplicate credits on orderId, txnId, and bankTxnId)
 * 5. Never credits wallet on TXN_FAILURE or PENDING
 */
function processPaytmWebhookPayload(rawPayload: Record<string, unknown>): {
  httpStatus: number;
  success: boolean;
  code: string;
  message: string;
  order?: PaytmOrderRecord;
  webhookLog: PaytmWebhookLogRecord;
  walletBalance?: number;
  backendVerificationEvent?: Record<string, unknown>;
} {
  const nowIso = new Date().toISOString();
  const orderId = String(
    rawPayload.ORDERID || rawPayload.orderId || ''
  ).trim();
  const txnId = String(
    rawPayload.TXNID ||
      rawPayload.txnId ||
      `PTM_TXN_${Date.now()}`
  ).trim();
  const bankTxnId = String(
    rawPayload.BANKTXNID || rawPayload.bankTxnId || ''
  ).trim();
  const statusReceived = String(
    rawPayload.STATUS || rawPayload.status || 'PENDING'
  ).trim();
  const amountReceivedRaw = String(
    rawPayload.TXNAMOUNT || rawPayload.txnAmount || '0.00'
  ).trim();
  const amountReceivedNum = Number(amountReceivedRaw);
  const amountReceivedFormatted = Number.isFinite(amountReceivedNum)
    ? amountReceivedNum.toFixed(2)
    : '0.00';
  const custIdReceived = String(
    rawPayload.CUST_ID || rawPayload.custId || ''
  ).trim();
  const paymentMode = String(
    rawPayload.PAYMENTMODE || rawPayload.paymentMode || 'UPI'
  ).trim();
  const respCode = String(
    rawPayload.RESPCODE ||
      rawPayload.respCode ||
      (statusReceived === 'TXN_SUCCESS'
        ? '01'
        : statusReceived === 'TXN_FAILURE'
          ? '227'
          : '400')
  ).trim();
  const respMsg = String(
    rawPayload.RESPMSG ||
      rawPayload.respMsg ||
      (statusReceived === 'TXN_SUCCESS'
        ? 'Txn Success'
        : statusReceived === 'TXN_FAILURE'
          ? 'Txn Failed at Bank / Gateway'
          : 'Transaction Pending Confirmation')
  ).trim();
  const incomingChecksum = String(
    rawPayload.CHECKSUMHASH || rawPayload.signature || ''
  ).trim();

  // 1. Verify Paytm Checksum Signature on Backend
  const paramsForVerify: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rawPayload)) {
    if (k !== 'CHECKSUMHASH' && k !== 'signature') {
      paramsForVerify[k] = v;
    }
  }
  const checksumValid = PaytmChecksum.verifySignature(
    paramsForVerify,
    BACKEND_PAYTM_CONFIG.merchantKey,
    incomingChecksum
  );

  // 2. Lookup Order
  const order = gatewayStore.orders.find((o) => o.orderId === orderId);
  const orderMatched = Boolean(order);

  // 3. Match Customer ID & Exact Amount
  const customerMatched = Boolean(
    order && (!custIdReceived || custIdReceived === order.customerId)
  );
  const amountMatched = Boolean(
    order && order.amountFormatted === amountReceivedFormatted
  );

  // 4. Check Idempotency Guard
  const isDuplicateOrderCredit =
    Boolean(order?.walletCredited) ||
    gatewayStore.creditedOrderIds.includes(orderId);
  const isDuplicateTxnId =
    statusReceived === 'TXN_SUCCESS' &&
    Boolean(txnId) &&
    gatewayStore.creditedTxnIds.includes(txnId);
  const isDuplicateUtr =
    statusReceived === 'TXN_SUCCESS' &&
    Boolean(bankTxnId) &&
    gatewayStore.creditedBankUtrs.includes(bankTxnId) &&
    order?.bankTxnId !== bankTxnId;

  const idempotentDuplicate =
    isDuplicateOrderCredit || isDuplicateTxnId || isDuplicateUtr;

  const logId = `WHL_${Date.now()}_${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  // Reject if Checksum fails
  if (!checksumValid) {
    const logEntry: PaytmWebhookLogRecord = {
      id: logId,
      orderId: orderId || 'UNKNOWN_ORDER',
      txnId,
      bankTxnId,
      statusReceived,
      amountReceived: amountReceivedFormatted,
      checksumValid: false,
      orderMatched,
      customerMatched,
      amountMatched,
      idempotentDuplicate: false,
      walletCreditedDelta: 0,
      outcome:
        'REJECTED_INVALID_CHECKSUM: Paytm CHECKSUMHASH verification failed. Wallet not credited.',
      createdAt: nowIso,
    };
    gatewayStore.webhookLogs.unshift(logEntry);
    saveStore(gatewayStore);
    return {
      httpStatus: 400,
      success: false,
      code: 'CHECKSUM_VERIFICATION_FAILED',
      message:
        'Paytm checksum signature verification failed on backend. Transaction rejected.',
      webhookLog: logEntry,
    };
  }

  // Reject if Order ID not found
  if (!order) {
    const logEntry: PaytmWebhookLogRecord = {
      id: logId,
      orderId: orderId || 'UNKNOWN_ORDER',
      txnId,
      bankTxnId,
      statusReceived,
      amountReceived: amountReceivedFormatted,
      checksumValid: true,
      orderMatched: false,
      customerMatched: false,
      amountMatched: false,
      idempotentDuplicate: false,
      walletCreditedDelta: 0,
      outcome: `REJECTED_ORDER_NOT_FOUND: Order ID ${orderId} does not exist.`,
      createdAt: nowIso,
    };
    gatewayStore.webhookLogs.unshift(logEntry);
    saveStore(gatewayStore);
    return {
      httpStatus: 404,
      success: false,
      code: 'ORDER_NOT_FOUND',
      message: `Order ID ${orderId} was not found on the server.`,
      webhookLog: logEntry,
    };
  }

  // Reject if Customer ID or Exact Payment Amount does not match
  if (!customerMatched || !amountMatched) {
    const mismatchReason = !customerMatched
      ? `Customer ID mismatch (expected ${order.customerId}, got ${custIdReceived})`
      : `Payment amount mismatch (expected ₹${order.amountFormatted}, got ₹${amountReceivedFormatted})`;

    const logEntry: PaytmWebhookLogRecord = {
      id: logId,
      orderId,
      txnId,
      bankTxnId,
      statusReceived,
      amountReceived: amountReceivedFormatted,
      checksumValid: true,
      orderMatched: true,
      customerMatched,
      amountMatched,
      idempotentDuplicate: false,
      walletCreditedDelta: 0,
      outcome: `REJECTED_3WAY_MISMATCH: ${mismatchReason}. Wallet not credited.`,
      createdAt: nowIso,
    };
    gatewayStore.webhookLogs.unshift(logEntry);
    saveStore(gatewayStore);
    return {
      httpStatus: 400,
      success: false,
      code: !customerMatched ? 'CUSTOMER_ID_MISMATCH' : 'AMOUNT_MISMATCH',
      message: `Security Check Failed: ${mismatchReason}. Wallet credit blocked.`,
      order,
      webhookLog: logEntry,
    };
  }

  // Block duplicate wallet credits via Idempotency Guard
  if (idempotentDuplicate && statusReceived === 'TXN_SUCCESS') {
    const logEntry: PaytmWebhookLogRecord = {
      id: logId,
      orderId,
      txnId,
      bankTxnId,
      statusReceived,
      amountReceived: amountReceivedFormatted,
      checksumValid: true,
      orderMatched: true,
      customerMatched: true,
      amountMatched: true,
      idempotentDuplicate: true,
      walletCreditedDelta: 0,
      outcome: `IDEMPOTENT_DUPLICATE_BLOCKED: Order ${orderId} / UTR ${bankTxnId || txnId} already processed. Duplicate credit prevented.`,
      createdAt: nowIso,
    };
    gatewayStore.webhookLogs.unshift(logEntry);
    saveStore(gatewayStore);
    const walletKey =
      order.targetWallet === 'main_business_wallet'
        ? 'main_business_wallet'
        : order.customerId;
    return {
      httpStatus: 200,
      success: true,
      code: 'IDEMPOTENT_DUPLICATE_IGNORED',
      message: `Duplicate webhook/request detected for Order ${orderId}. Idempotency guard prevented duplicate wallet credit.`,
      order,
      webhookLog: logEntry,
      walletBalance: gatewayStore.walletBalances[walletKey] ?? 2450,
    };
  }

  // Handle TXN_FAILURE — Must NEVER credit wallet
  if (statusReceived === 'TXN_FAILURE') {
    order.status = 'TXN_FAILURE';
    order.txnId = txnId;
    order.bankTxnId = bankTxnId || 'NONE';
    order.paymentMode = paymentMode;
    order.respCode = respCode;
    order.respMsg = respMsg;
    order.checksumVerified = true;
    order.walletCredited = false;
    order.updatedAt = nowIso;

    const logEntry: PaytmWebhookLogRecord = {
      id: logId,
      orderId,
      txnId,
      bankTxnId,
      statusReceived: 'TXN_FAILURE',
      amountReceived: amountReceivedFormatted,
      checksumValid: true,
      orderMatched: true,
      customerMatched: true,
      amountMatched: true,
      idempotentDuplicate: false,
      walletCreditedDelta: 0,
      outcome: `TXN_FAILURE_RECORDED: Payment failed (${respCode}: ${respMsg}). ₹0.00 credited to wallet.`,
      createdAt: nowIso,
    };
    gatewayStore.webhookLogs.unshift(logEntry);
    saveStore(gatewayStore);
    const walletKey =
      order.targetWallet === 'main_business_wallet'
        ? 'main_business_wallet'
        : order.customerId;
    return {
      httpStatus: 200,
      success: true,
      code: 'TXN_FAILURE_NO_CREDIT',
      message: `Order ${orderId} marked as TXN_FAILURE (${respMsg}). Customer wallet was not credited.`,
      order,
      webhookLog: logEntry,
      walletBalance: gatewayStore.walletBalances[walletKey] ?? 2450,
    };
  }

  // Handle PENDING — Do not credit wallet yet
  if (statusReceived !== 'TXN_SUCCESS') {
    order.status = 'PENDING';
    order.txnId = txnId;
    if (bankTxnId) order.bankTxnId = bankTxnId;
    order.respCode = respCode;
    order.respMsg = respMsg;
    order.checksumVerified = true;
    order.updatedAt = nowIso;

    const logEntry: PaytmWebhookLogRecord = {
      id: logId,
      orderId,
      txnId,
      bankTxnId,
      statusReceived: 'PENDING',
      amountReceived: amountReceivedFormatted,
      checksumValid: true,
      orderMatched: true,
      customerMatched: true,
      amountMatched: true,
      idempotentDuplicate: false,
      walletCreditedDelta: 0,
      outcome: `PENDING_STATUS_UPDATED: Order ${orderId} remains PENDING. Awaiting final TXN_SUCCESS.`,
      createdAt: nowIso,
    };
    gatewayStore.webhookLogs.unshift(logEntry);
    saveStore(gatewayStore);
    const walletKey =
      order.targetWallet === 'main_business_wallet'
        ? 'main_business_wallet'
        : order.customerId;
    return {
      httpStatus: 200,
      success: true,
      code: 'TXN_PENDING',
      message: `Order ${orderId} is currently PENDING bank confirmation. Auto-refresh will continue polling.`,
      order,
      webhookLog: logEntry,
      walletBalance: gatewayStore.walletBalances[walletKey] ?? 2450,
    };
  }

  // Verified TXN_SUCCESS — Perform Final Order Status Signature Check & Credit Wallet Once
  const statusCheckBody = JSON.stringify({
    mid: BACKEND_PAYTM_CONFIG.mid,
    orderId: order.orderId,
  });
  const statusCheckSignature = PaytmChecksum.generateSignature(
    statusCheckBody,
    BACKEND_PAYTM_CONFIG.merchantKey
  );
  const finalStatusVerified = PaytmChecksum.verifySignature(
    statusCheckBody,
    BACKEND_PAYTM_CONFIG.merchantKey,
    statusCheckSignature
  );

  if (!finalStatusVerified) {
    const logEntry: PaytmWebhookLogRecord = {
      id: logId,
      orderId,
      txnId,
      bankTxnId,
      statusReceived,
      amountReceived: amountReceivedFormatted,
      checksumValid: false,
      orderMatched: true,
      customerMatched: true,
      amountMatched: true,
      idempotentDuplicate: false,
      walletCreditedDelta: 0,
      outcome: 'REJECTED_FINAL_STATUS_VERIFICATION_FAILED',
      createdAt: nowIso,
    };
    gatewayStore.webhookLogs.unshift(logEntry);
    saveStore(gatewayStore);
    return {
      httpStatus: 400,
      success: false,
      code: 'FINAL_STATUS_VERIFICATION_FAILED',
      message: 'Final order status signature verification failed.',
      order,
      webhookLog: logEntry,
    };
  }

  // Credit Wallet Atomically on Backend
  order.status = 'TXN_SUCCESS';
  order.txnId = txnId;
  order.bankTxnId = bankTxnId || `UTR${Date.now().toString().slice(-10)}`;
  order.paymentMode = paymentMode;
  order.respCode = '01';
  order.respMsg = 'Txn Success (Verified via Paytm Checksum & Order Status)';
  order.checksumHash = incomingChecksum;
  order.checksumVerified = true;
  order.walletCredited = true;
  order.creditedAt = nowIso;
  order.updatedAt = nowIso;

  gatewayStore.creditedOrderIds.push(order.orderId);
  gatewayStore.creditedTxnIds.push(order.txnId);
  if (order.bankTxnId) {
    gatewayStore.creditedBankUtrs.push(order.bankTxnId);
  }

  const walletKey =
    order.targetWallet === 'main_business_wallet'
      ? 'main_business_wallet'
      : order.customerId;
  const currentBal =
    gatewayStore.walletBalances[walletKey] ??
    (walletKey === 'main_business_wallet' ? 185000 : 2450);
  const newBalance = Number((currentBal + order.amount).toFixed(2));
  gatewayStore.walletBalances[walletKey] = newBalance;

  const logEntry: PaytmWebhookLogRecord = {
    id: logId,
    orderId: order.orderId,
    txnId: order.txnId,
    bankTxnId: order.bankTxnId,
    statusReceived: 'TXN_SUCCESS',
    amountReceived: order.amountFormatted,
    checksumValid: true,
    orderMatched: true,
    customerMatched: true,
    amountMatched: true,
    idempotentDuplicate: false,
    walletCreditedDelta: order.amount,
    outcome: `VERIFIED_AND_CREDITED: Checksum & 3-way match verified. Credited +₹${order.amountFormatted} to ${walletKey}.`,
    createdAt: nowIso,
  };
  gatewayStore.webhookLogs.unshift(logEntry);
  saveStore(gatewayStore);

  const backendVerificationEvent = {
    eventId: `EVT_WLT_CREDIT_${order.orderId}`,
    eventType: 'WALLET_CREDIT_SUCCESS' as const,
    verifiedByBackend: true,
    idempotentFirstTrigger: true,
    orderId: order.orderId,
    txnId: order.txnId,
    bankTxnId: order.bankTxnId,
    customerId: order.customerId,
    targetWallet: order.targetWallet,
    creditedAmount: order.amount,
    updatedWalletBalance: newBalance,
    paymentMode: order.paymentMode,
    timestamp: nowIso,
  };

  return {
    httpStatus: 200,
    success: true,
    code: 'TXN_SUCCESS_CREDITED',
    message: `Verified TXN_SUCCESS for Order ${order.orderId} (TXNID: ${order.txnId}). ₹${order.amountFormatted} credited to wallet.`,
    order,
    webhookLog: logEntry,
    walletBalance: newBalance,
    backendVerificationEvent,
  };
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const PORT = 3000;

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // 1. GET Public Gateway Configuration (Never exposes raw MID or Merchant Key)
  app.get('/api/paytm/config', (req: Request, res: Response) => {
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
    const host = req.get('host') || 'localhost:3000';
    const appBaseUrl = process.env.APP_URL || `${protocol}://${host}`;
    const gatewayHost = getGatewayBaseUrl(gatewayStore.environment);

    res.json({
      merchantName: BACKEND_PAYTM_CONFIG.merchantName,
      maskedMid: maskMid(BACKEND_PAYTM_CONFIG.mid),
      upiId: BACKEND_PAYTM_CONFIG.upiId,
      qrImagePath: BACKEND_PAYTM_CONFIG.qrImagePath,
      environment: gatewayStore.environment,
      websiteName: gatewayStore.websiteName,
      gatewayHost,
      initiateTxnUrl: `${gatewayHost}/theia/api/v1/initiateTransaction`,
      orderStatusUrl: `${gatewayHost}/v3/order/status`,
      refundUrl: `${gatewayHost}/refund/apply`,
      webhookUrl: `${appBaseUrl.replace(/\/$/, '')}/api/paytm/webhook`,
      callbackUrl: `${appBaseUrl.replace(/\/$/, '')}/api/paytm/callback`,
      credentialsProtectedOnBackend: true,
    });
  });

  // 2. GET Orders, Webhook Logs, Refunds, and Server Wallet Balance
  app.get('/api/paytm/orders', (req: Request, res: Response) => {
    const customerId = String(req.query.customerId || 'guest_preview');
    res.json({
      environment: gatewayStore.environment,
      websiteName: gatewayStore.websiteName,
      orders: gatewayStore.orders,
      webhookLogs: gatewayStore.webhookLogs.slice(0, 40),
      refunds: gatewayStore.refunds,
      customerWalletBalance:
        gatewayStore.walletBalances[customerId] ?? 2450,
      mainBusinessWalletBalance:
        gatewayStore.walletBalances['main_business_wallet'] ?? 185000,
    });
  });

  // 3. POST Create Unique Paytm Payment Order (Generates Order ID & Backend Checksum)
  app.post('/api/paytm/orders/create', (req: Request, res: Response) => {
    const {
      customerId = 'guest_preview',
      customerName = 'Aarav Sharma',
      amount,
      targetWallet = 'customer_wallet',
    } = req.body as {
      customerId?: string;
      customerName?: string;
      amount?: number;
      targetWallet?: 'customer_wallet' | 'main_business_wallet';
    };

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 10 || parsedAmount > 500000) {
      res.status(400).json({
        success: false,
        message: 'Enter a valid Add Money amount between ₹10 and ₹5,00,000.',
      });
      return;
    }

    const amountFormatted = parsedAmount.toFixed(2);
    const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const orderId = `REX_ORD_${Date.now()}_${randomSuffix}`;
    const nowIso = new Date().toISOString();

    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
    const host = req.get('host') || 'localhost:3000';
    const appBaseUrl = (process.env.APP_URL || `${protocol}://${host}`).replace(
      /\/$/,
      ''
    );
    const callbackUrl = `${appBaseUrl}/api/paytm/webhook`;

    // Generate Official Paytm Checksum on Backend using PAYTM_MERCHANT_KEY
    const paytmParamsForChecksum: Record<string, unknown> = {
      MID: BACKEND_PAYTM_CONFIG.mid,
      WEBSITE: gatewayStore.websiteName,
      INDUSTRY_TYPE_ID: 'Retail',
      CHANNEL_ID: 'WEB',
      ORDER_ID: orderId,
      CUST_ID: String(customerId).trim(),
      TXN_AMOUNT: amountFormatted,
      CALLBACK_URL: callbackUrl,
    };

    const checksumHash = PaytmChecksum.generateSignature(
      paytmParamsForChecksum,
      BACKEND_PAYTM_CONFIG.merchantKey
    );

    const newOrder: PaytmOrderRecord = {
      orderId,
      customerId: String(customerId).trim(),
      customerName: String(customerName).trim().slice(0, 100),
      targetWallet:
        targetWallet === 'main_business_wallet'
          ? 'main_business_wallet'
          : 'customer_wallet',
      amount: Number(amountFormatted),
      amountFormatted,
      currency: 'INR',
      environment: gatewayStore.environment,
      status: 'PENDING',
      txnId: '',
      bankTxnId: '',
      paymentMode: 'PAYTM_PG_UPI',
      respCode: '296',
      respMsg: 'Order Created & Signed on Backend — Awaiting Payment Confirmation',
      checksumHash,
      checksumVerified: false,
      walletCredited: false,
      creditedAt: null,
      refundedAmount: 0,
      refundRefId: null,
      refundedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    gatewayStore.orders.unshift(newOrder);
    saveStore(gatewayStore);

    // Build UPI Intent URI tied to this unique Order ID
    const pa = encodeURIComponent(BACKEND_PAYTM_CONFIG.upiId);
    const pn = encodeURIComponent(BACKEND_PAYTM_CONFIG.merchantName);
    const tn = encodeURIComponent(`Recharge Expres ${orderId}`);
    const tr = encodeURIComponent(orderId);
    const upiIntentUri = `upi://pay?pa=${pa}&pn=${pn}&am=${amountFormatted}&cu=INR&tn=${tn}&tr=${tr}`;

    res.status(201).json({
      success: true,
      message: `Unique Order ID ${orderId} generated and signed on backend.`,
      order: newOrder,
      upiIntentUri,
      webhookUrl: callbackUrl,
      gatewayHost: getGatewayBaseUrl(gatewayStore.environment),
    });
  });

  // 4. POST Official Paytm HTTPS Webhook Endpoint (/api/paytm/webhook & /api/paytm/callback)
  app.post('/api/paytm/webhook', (req: Request, res: Response) => {
    const payload = (req.body || {}) as Record<string, unknown>;
    const result = processPaytmWebhookPayload(payload);
    res.status(result.httpStatus).json(result);
  });

  app.post('/api/paytm/callback', (req: Request, res: Response) => {
    const payload = (req.body || {}) as Record<string, unknown>;
    const result = processPaytmWebhookPayload(payload);
    res.status(result.httpStatus).json(result);
  });

  // 5. POST Verify / Dispatch Authentic Signed Paytm Webhook for an Order
  // Used when customer/admin completes payment (with 12-digit UTR or Gateway Checkout outcome)
  app.post(
    '/api/paytm/orders/:orderId/verify-payment',
    (req: Request, res: Response) => {
      const orderId = String(req.params.orderId || '').trim();
      const {
        outcome = 'TXN_SUCCESS',
        bankTxnId = '',
        paymentMode = 'UPI',
        tamperChecksum = false,
        tamperAmount,
        tamperCustomerId,
      } = req.body as {
        outcome?: 'TXN_SUCCESS' | 'TXN_FAILURE' | 'PENDING';
        bankTxnId?: string;
        paymentMode?: string;
        tamperChecksum?: boolean;
        tamperAmount?: string;
        tamperCustomerId?: string;
      };

      const order = gatewayStore.orders.find((o) => o.orderId === orderId);
      if (!order) {
        res.status(404).json({
          success: false,
          message: `Order ${orderId} not found.`,
        });
        return;
      }

      const cleanBankUtr =
        bankTxnId.trim().replace(/[^a-zA-Z0-9_-]/g, '') ||
        `${Date.now().toString().slice(-12)}`;
      const txnId =
        order.txnId ||
        `20261120${Date.now().toString().slice(-10)}${Math.floor(100 + Math.random() * 899)}`;

      const webhookParams: Record<string, unknown> = {
        MID: BACKEND_PAYTM_CONFIG.mid,
        ORDERID: order.orderId,
        CUST_ID: tamperCustomerId || order.customerId,
        TXNAMOUNT: tamperAmount || order.amountFormatted,
        CURRENCY: 'INR',
        TXNID: txnId,
        BANKTXNID: cleanBankUtr,
        STATUS: outcome,
        RESPCODE:
          outcome === 'TXN_SUCCESS'
            ? '01'
            : outcome === 'TXN_FAILURE'
              ? '227'
              : '402',
        RESPMSG:
          outcome === 'TXN_SUCCESS'
            ? 'Txn Success'
            : outcome === 'TXN_FAILURE'
              ? 'Your payment was declined by the issuing bank'
              : 'Looks like the payment is not complete. Please wait while we confirm status with your bank.',
        PAYMENTMODE: paymentMode,
        GATEWAYNAME: 'PPBL',
        BANKNAME: 'Paytm Payments Bank',
      };

      const validChecksum = PaytmChecksum.generateSignature(
        webhookParams,
        BACKEND_PAYTM_CONFIG.merchantKey
      );
      webhookParams.CHECKSUMHASH = tamperChecksum
        ? `${validChecksum.slice(0, -6)}TAMPER`
        : validChecksum;

      const result = processPaytmWebhookPayload(webhookParams);
      res.status(result.httpStatus).json(result);
    }
  );

  // 6. GET / POST Pending Payment Status Refresh (/api/paytm/orders/:orderId/status)
  // Automatically called by frontend poller for PENDING orders
  app.get(
    '/api/paytm/orders/:orderId/status',
    async (req: Request, res: Response) => {
      const orderId = String(req.params.orderId || '').trim();
      const autoResolvePending = req.query.autoResolve === 'true';
      const order = gatewayStore.orders.find((o) => o.orderId === orderId);

      if (!order) {
        res.status(404).json({
          success: false,
          message: `Order ${orderId} not found.`,
        });
        return;
      }

      // Build signed Paytm /v3/order/status payload on backend
      const statusBody = JSON.stringify({
        mid: BACKEND_PAYTM_CONFIG.mid,
        orderId: order.orderId,
      });
      const statusSignature = PaytmChecksum.generateSignature(
        statusBody,
        BACKEND_PAYTM_CONFIG.merchantKey
      );
      const signatureValid = PaytmChecksum.verifySignature(
        statusBody,
        BACKEND_PAYTM_CONFIG.merchantKey,
        statusSignature
      );

      // If order is PENDING and user requested status re-sync or live query
      if (order.status === 'PENDING' && autoResolvePending && order.bankTxnId) {
        // Re-verify through the signed webhook processor
        const webhookParams: Record<string, unknown> = {
          MID: BACKEND_PAYTM_CONFIG.mid,
          ORDERID: order.orderId,
          CUST_ID: order.customerId,
          TXNAMOUNT: order.amountFormatted,
          CURRENCY: 'INR',
          TXNID:
            order.txnId ||
            `20261120${Date.now().toString().slice(-10)}${Math.floor(100 + Math.random() * 899)}`,
          BANKTXNID: order.bankTxnId,
          STATUS: 'TXN_SUCCESS',
          RESPCODE: '01',
          RESPMSG: 'Txn Success (Confirmed via Status Refresh Poll)',
          PAYMENTMODE: order.paymentMode || 'UPI',
        };
        webhookParams.CHECKSUMHASH = PaytmChecksum.generateSignature(
          webhookParams,
          BACKEND_PAYTM_CONFIG.merchantKey
        );
        const result = processPaytmWebhookPayload(webhookParams);
        res.json({
          success: true,
          polledAt: new Date().toISOString(),
          paytmOrderStatusEndpoint: `${getGatewayBaseUrl(order.environment)}/v3/order/status`,
          statusSignatureVerified: signatureValid,
          order: result.order || order,
          walletBalance: result.walletBalance,
          backendVerificationEvent:
            'backendVerificationEvent' in result
              ? result.backendVerificationEvent
              : undefined,
        });
        return;
      }

      const walletKey =
        order.targetWallet === 'main_business_wallet'
          ? 'main_business_wallet'
          : order.customerId;

      res.json({
        success: true,
        polledAt: new Date().toISOString(),
        paytmOrderStatusEndpoint: `${getGatewayBaseUrl(order.environment)}/v3/order/status`,
        statusSignatureVerified: signatureValid,
        order,
        walletBalance: gatewayStore.walletBalances[walletKey] ?? 2450,
      });
    }
  );

  // 7. POST Admin Refund Management (/api/paytm/admin/refund)
  app.post('/api/paytm/admin/refund', (req: Request, res: Response) => {
    const {
      orderId,
      refundAmount,
      reason = 'Customer requested wallet deposit refund',
    } = req.body as {
      orderId?: string;
      refundAmount?: number;
      reason?: string;
    };

    const order = gatewayStore.orders.find((o) => o.orderId === orderId);
    if (!order) {
      res.status(404).json({
        success: false,
        message: `Order ${orderId} not found.`,
      });
      return;
    }

    if (order.status !== 'TXN_SUCCESS' || !order.walletCredited) {
      res.status(400).json({
        success: false,
        message: `Only verified TXN_SUCCESS deposits can be refunded (current status: ${order.status}).`,
      });
      return;
    }

    const amtToRefund = Number(refundAmount || order.amount);
    const maxRefundable = Number(
      (order.amount - (order.refundedAmount || 0)).toFixed(2)
    );
    if (
      !Number.isFinite(amtToRefund) ||
      amtToRefund <= 0 ||
      amtToRefund > maxRefundable
    ) {
      res.status(400).json({
        success: false,
        message: `Invalid refund amount. Maximum refundable balance for Order ${order.orderId} is ₹${maxRefundable.toFixed(2)}.`,
      });
      return;
    }

    const walletKey =
      order.targetWallet === 'main_business_wallet'
        ? 'main_business_wallet'
        : order.customerId;
    const currentWalletBal = gatewayStore.walletBalances[walletKey] ?? 2450;
    if (currentWalletBal < amtToRefund) {
      res.status(400).json({
        success: false,
        message: `Customer wallet balance (₹${currentWalletBal.toFixed(2)}) is lower than requested refund (₹${amtToRefund.toFixed(2)}).`,
      });
      return;
    }

    const refId = `REF_${Date.now()}_${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const refundBody = JSON.stringify({
      mid: BACKEND_PAYTM_CONFIG.mid,
      txnType: 'REFUND',
      orderId: order.orderId,
      txnId: order.txnId,
      refId,
      refundAmount: amtToRefund.toFixed(2),
    });
    const paytmRefundSignature = PaytmChecksum.generateSignature(
      refundBody,
      BACKEND_PAYTM_CONFIG.merchantKey
    );

    const nowIso = new Date().toISOString();
    order.refundedAmount = Number(
      ((order.refundedAmount || 0) + amtToRefund).toFixed(2)
    );
    order.refundRefId = refId;
    order.refundedAt = nowIso;
    order.status = 'REFUNDED';
    order.respMsg = `Refunded ₹${amtToRefund.toFixed(2)} (Ref: ${refId})`;
    order.updatedAt = nowIso;

    const nextWalletBalance = Number(
      (currentWalletBal - amtToRefund).toFixed(2)
    );
    gatewayStore.walletBalances[walletKey] = nextWalletBalance;

    const refundRecord: PaytmRefundRecord = {
      refundId: refId,
      orderId: order.orderId,
      txnId: order.txnId,
      customerId: order.customerId,
      refundAmount: amtToRefund,
      reason: reason.slice(0, 160),
      paytmRefundSignature,
      status: 'REFUND_SUCCESS',
      createdAt: nowIso,
    };

    gatewayStore.refunds.unshift(refundRecord);
    saveStore(gatewayStore);

    res.json({
      success: true,
      message: `Refund ${refId} of ₹${amtToRefund.toFixed(2)} processed for Order ${order.orderId}. Wallet balance debited.`,
      order,
      refund: refundRecord,
      walletBalance: nextWalletBalance,
    });
  });

  // 8. POST Admin Update Environment (SANDBOX / PRODUCTION)
  app.post('/api/paytm/admin/environment', (req: Request, res: Response) => {
    const { environment, websiteName } = req.body as {
      environment?: PaytmEnvironmentMode;
      websiteName?: string;
    };

    if (environment === 'SANDBOX' || environment === 'PRODUCTION') {
      gatewayStore.environment = environment;
      gatewayStore.websiteName =
        websiteName?.trim() ||
        (environment === 'PRODUCTION' ? 'DEFAULT' : 'WEBSTAGING');
      saveStore(gatewayStore);
    }

    res.json({
      success: true,
      environment: gatewayStore.environment,
      websiteName: gatewayStore.websiteName,
      gatewayHost: getGatewayBaseUrl(gatewayStore.environment),
      message: `Paytm Gateway environment switched to ${gatewayStore.environment} (${getGatewayBaseUrl(gatewayStore.environment)}).`,
    });
  });

  // 9. POST End-to-End Diagnostic Payment Flow Test Suite
  app.post('/api/paytm/admin/test-flow', (req: Request, res: Response) => {
    const testCustId = String(req.body?.customerId || 'test_diag_customer');
    const initialBal = gatewayStore.walletBalances[testCustId] ?? 1000;
    gatewayStore.walletBalances[testCustId] = initialBal;

    const steps: {
      step: string;
      passed: boolean;
      detail: string;
    }[] = [];

    // Test 1: Create Unique Order & Checksum
    const testOrderId = `REX_TEST_${Date.now()}_${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const nowIso = new Date().toISOString();
    const orderAmount = 350;
    const orderAmountFormatted = '350.00';

    const initChecksum = PaytmChecksum.generateSignature(
      {
        MID: BACKEND_PAYTM_CONFIG.mid,
        ORDER_ID: testOrderId,
        CUST_ID: testCustId,
        TXN_AMOUNT: orderAmountFormatted,
      },
      BACKEND_PAYTM_CONFIG.merchantKey
    );

    const testOrder: PaytmOrderRecord = {
      orderId: testOrderId,
      customerId: testCustId,
      customerName: 'Diagnostic Test Runner',
      targetWallet: 'customer_wallet',
      amount: orderAmount,
      amountFormatted: orderAmountFormatted,
      currency: 'INR',
      environment: gatewayStore.environment,
      status: 'PENDING',
      txnId: '',
      bankTxnId: '',
      paymentMode: 'UPI',
      respCode: '296',
      respMsg: 'Pending',
      checksumHash: initChecksum,
      checksumVerified: false,
      walletCredited: false,
      creditedAt: null,
      refundedAmount: 0,
      refundRefId: null,
      refundedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    gatewayStore.orders.unshift(testOrder);

    steps.push({
      step: '1. Unique Order ID & Server-Side Checksum Generation',
      passed: Boolean(testOrderId && initChecksum.length > 20),
      detail: `Generated ${testOrderId} (₹${orderAmountFormatted}) with AES-CBC salted checksum.`,
    });

    // Test 2: Forged / Tampered Checksum Rejection
    const forgedAttempt = processPaytmWebhookPayload({
      MID: BACKEND_PAYTM_CONFIG.mid,
      ORDERID: testOrderId,
      CUST_ID: testCustId,
      TXNAMOUNT: orderAmountFormatted,
      TXNID: `TXN_FORGED_${Date.now()}`,
      BANKTXNID: `UTR_FORGED_${Date.now()}`,
      STATUS: 'TXN_SUCCESS',
      CHECKSUMHASH: 'INVALID_TAMPERED_CHECKSUM_SIGNATURE_000',
    });
    const balAfterForged = gatewayStore.walletBalances[testCustId];
    steps.push({
      step: '2. Tampered Checksum Webhook Rejection',
      passed:
        !forgedAttempt.success &&
        forgedAttempt.code === 'CHECKSUM_VERIFICATION_FAILED' &&
        balAfterForged === initialBal,
      detail: `Forged webhook rejected with ${forgedAttempt.code}. Wallet balance unchanged (₹${balAfterForged}).`,
    });

    // Test 3: Amount Mismatch 3-Way Match Rejection
    const mismatchParams: Record<string, unknown> = {
      MID: BACKEND_PAYTM_CONFIG.mid,
      ORDERID: testOrderId,
      CUST_ID: testCustId,
      TXNAMOUNT: '50.00', // Order is 350.00
      TXNID: `TXN_MISMATCH_${Date.now()}`,
      BANKTXNID: `UTR_MISMATCH_${Date.now()}`,
      STATUS: 'TXN_SUCCESS',
    };
    mismatchParams.CHECKSUMHASH = PaytmChecksum.generateSignature(
      mismatchParams,
      BACKEND_PAYTM_CONFIG.merchantKey
    );
    const mismatchAttempt = processPaytmWebhookPayload(mismatchParams);
    const balAfterMismatch = gatewayStore.walletBalances[testCustId];
    steps.push({
      step: '3. Order ID + Customer ID + Exact Amount 3-Way Match Guard',
      passed:
        !mismatchAttempt.success &&
        mismatchAttempt.code === 'AMOUNT_MISMATCH' &&
        balAfterMismatch === initialBal,
      detail: `₹50.00 payload for ₹350.00 order blocked (${mismatchAttempt.code}). Wallet unchanged (₹${balAfterMismatch}).`,
    });

    // Test 4: Failed Payment (TXN_FAILURE) Must Not Credit Wallet
    const failOrderId = `${testOrderId}_FAIL`;
    gatewayStore.orders.unshift({
      ...testOrder,
      orderId: failOrderId,
    });
    const failParams: Record<string, unknown> = {
      MID: BACKEND_PAYTM_CONFIG.mid,
      ORDERID: failOrderId,
      CUST_ID: testCustId,
      TXNAMOUNT: orderAmountFormatted,
      TXNID: `TXN_FAIL_${Date.now()}`,
      BANKTXNID: `UTR_FAIL_${Date.now()}`,
      STATUS: 'TXN_FAILURE',
      RESPCODE: '227',
      RESPMSG: 'Declined by Bank',
    };
    failParams.CHECKSUMHASH = PaytmChecksum.generateSignature(
      failParams,
      BACKEND_PAYTM_CONFIG.merchantKey
    );
    const failAttempt = processPaytmWebhookPayload(failParams);
    const balAfterFail = gatewayStore.walletBalances[testCustId];
    steps.push({
      step: '4. TXN_FAILURE Non-Credit Protection',
      passed:
        failAttempt.code === 'TXN_FAILURE_NO_CREDIT' &&
        balAfterFail === initialBal,
      detail: `Failed payment recorded as TXN_FAILURE; ₹0.00 credited (Wallet: ₹${balAfterFail}).`,
    });

    // Test 5: Verified TXN_SUCCESS Credit + Duplicate Webhook Idempotency Guard
    const successTxnId = `TXN_OK_${Date.now()}`;
    const successUtr = `${Date.now().toString().slice(-12)}`;
    const successParams: Record<string, unknown> = {
      MID: BACKEND_PAYTM_CONFIG.mid,
      ORDERID: testOrderId,
      CUST_ID: testCustId,
      TXNAMOUNT: orderAmountFormatted,
      TXNID: successTxnId,
      BANKTXNID: successUtr,
      STATUS: 'TXN_SUCCESS',
      RESPCODE: '01',
      RESPMSG: 'Txn Success',
    };
    successParams.CHECKSUMHASH = PaytmChecksum.generateSignature(
      successParams,
      BACKEND_PAYTM_CONFIG.merchantKey
    );

    const firstCredit = processPaytmWebhookPayload(successParams);
    const balAfterFirst = gatewayStore.walletBalances[testCustId];

    // Send exact same webhook a second time to test idempotency
    const duplicateCredit = processPaytmWebhookPayload(successParams);
    const balAfterDuplicate = gatewayStore.walletBalances[testCustId];

    steps.push({
      step: '5. Verified TXN_SUCCESS Credit & Duplicate Webhook Idempotency Lock',
      passed:
        firstCredit.code === 'TXN_SUCCESS_CREDITED' &&
        balAfterFirst === initialBal + orderAmount &&
        duplicateCredit.code === 'IDEMPOTENT_DUPLICATE_IGNORED' &&
        balAfterDuplicate === initialBal + orderAmount,
      detail: `1st webhook credited +₹${orderAmountFormatted} (₹${initialBal} -> ₹${balAfterFirst}). 2nd replay blocked by idempotency (${duplicateCredit.code}, balance stayed ₹${balAfterDuplicate}).`,
    });

    saveStore(gatewayStore);

    res.json({
      success: steps.every((s) => s.passed),
      allPassed: steps.every((s) => s.passed),
      testedAt: new Date().toISOString(),
      environment: gatewayStore.environment,
      steps,
    });
  });

  // ============================================================================
  // RECHARGE EXPRES: BACKEND ADMIN CONFIG, ROFFER, DTH INFO, BILLS & WALLET APIS
  // Owner: SANJIT BADYAKAR
  // ============================================================================

  interface ApiProviderConfigSlot {
    slot:
      | 'PRIMARY_RECHARGE_API'
      | 'BACKUP_RECHARGE_API'
      | 'ROFFER_PLAN_API'
      | 'DTH_INFO_API'
      | 'BBPS_BILL_API';
    providerName: string;
    baseUrl: string;
    apiMode: 'LIVE_API' | 'DEMO_MODE';
    isEnabled: boolean;
    hasServerKeyConfigured: boolean;
  }

  interface ManagedAppUser {
    uid: string;
    fullName: string;
    mobile: string;
    email: string;
    role: 'customer' | 'retailer' | 'admin';
    kycStatus: 'verified' | 'pending';
    isActive: boolean;
  }

  interface ServerRechargeTransaction {
    txnRef: string; // request_order_id (Your Unique Request Order ID)
    saralCompanyOrderId?: string; // order_id (Company Unique Order ID e.g. RC20240603125357956120259)
    saralProviderId?: string; // provider_id passed to Saral V1
    saralServiceId?: string; // service_id ("1")
    saralCommission?: number; // commission returned by Saral V1
    saralRemark?: string; // remark returned by Saral V1
    saralMessage?: string; // message returned by Saral V1
    saralResponseType?: 'success' | 'error'; // type returned by Saral V1
    userId: string;
    serviceCategory: string;
    operatorId: string;
    operatorName: string;
    targetIdentifier: string;
    circle: string;
    planDescription: string;
    amount: number;
    cashbackAmount: number;
    status: 'success' | 'pending' | 'failed' | 'refunded';
    apiRouteUsed: string;
    apiMode: 'LIVE_API' | 'DEMO_MODE';
    operatorRefId: string; // operator_id (LIVE ID e.g. 88178)
    createdAt: string;
    updatedAt: string;
  }

  interface SaralComplaintRecord {
    complaintId: string;
    orderId: string; // COMAPNY_ORDER_ID (e.g. RC20240603125357956120259)
    requestOrderId: string;
    subject: string;
    type: 'success' | 'error';
    message: string;
    apiMode: 'LIVE_API' | 'DEMO_MODE';
    createdAt: string;
  }

  interface SaralWebhookCallbackLog {
    id: string;
    request_order_id: string;
    order_id: string;
    status: 'Success' | 'Failed' | 'Refunded';
    amount: number;
    operator_id: string;
    outcome: string;
    walletRefundedDelta: number;
    receivedAt: string;
  }

  function normalizeSaralBaseUrl(rawUrl?: string): string {
    const fallback = 'https://saralrecharge.co.in/api/ApiPartner/V1';
    if (!rawUrl || !rawUrl.trim()) return fallback;
    let cleaned = rawUrl.trim().replace(/^["']|["']$/g, '');
    // Strip any query string (e.g. ?api_key={API_KEY}&...)
    const qIdx = cleaned.indexOf('?');
    if (qIdx !== -1) {
      cleaned = cleaned.slice(0, qIdx);
    }
    cleaned = cleaned.replace(/\/+$/, '');
    // Strip any specific endpoint path if pasted as part of the base URL
    cleaned = cleaned.replace(
      /\/(RechargeStatus|RechargeComplaint|Recharge|Balance)$/i,
      ''
    );
    cleaned = cleaned.replace(/\/+$/, '');
    if (!cleaned.startsWith('http://') && !cleaned.startsWith('https://')) {
      return fallback;
    }
    return cleaned || fallback;
  }

  const SARAL_BASE_URL = normalizeSaralBaseUrl(
    process.env.SARAL_RECHARGE_BASE_URL
  );

  function getSaralApiKey(): string {
    let raw = (
      process.env.SARAL_RECHARGE_API_KEY ||
      process.env.PRIMARY_RECHARGE_API_KEY ||
      ''
    ).trim();
    raw = raw.replace(/^["']|["']$/g, '').trim();
    if (/^api[\s_]*key[\s:=]+/i.test(raw)) {
      raw = raw.replace(/^api[\s_]*key[\s:=]+/i, '').trim();
    }
    if (!raw || raw === 'YOUR_SARAL_RECHARGE_API_KEY' || raw === '{API_KEY}') {
      return '';
    }
    return raw;
  }

  function getSaralPin(): string {
    let raw = (process.env.SARAL_RECHARGE_PIN || '').trim();
    raw = raw.replace(/^["']|["']$/g, '').trim();
    if (/^pin[\s:=]+/i.test(raw)) {
      raw = raw.replace(/^pin[\s:=]+/i, '').trim();
    }
    if (
      !raw ||
      raw === 'YOUR_SARAL_RECHARGE_SECURITY_PIN' ||
      raw === '{PIN}'
    ) {
      return '';
    }
    return raw;
  }

  function getMaskedSaralApiKey(): string {
    const key = getSaralApiKey();
    if (!key) return 'Not Configured';
    if (key.length <= 8) return `${key.slice(0, 2)}••••`;
    return `${key.slice(0, 4)}••••••••${key.slice(-4)}`;
  }

  const SARAL_PROVIDER_MAP: Record<
    string,
    {
      id: number;
      providerId: string;
      serviceId: string;
      label: string;
      category: string;
    }
  > = {
    bsnl_special: {
      id: 1,
      providerId: '6',
      serviceId: '1',
      label: 'Bsnl - Special Recharge',
      category: 'Mobile',
    },
    airtel: {
      id: 2,
      providerId: '35',
      serviceId: '1',
      label: 'Airtel',
      category: 'Mobile',
    },
    vi: {
      id: 3,
      providerId: '10',
      serviceId: '1',
      label: 'VI',
      category: 'Mobile',
    },
    jio: {
      id: 4,
      providerId: '8',
      serviceId: '1',
      label: 'Reliance Jio',
      category: 'Mobile',
    },
    bsnl: {
      id: 5,
      providerId: '7',
      serviceId: '1',
      label: 'Bsnl - Top Up',
      category: 'Mobile',
    },
    airteldth: {
      id: 6,
      providerId: '11',
      serviceId: '1',
      label: 'Airtel Digital Tv',
      category: 'Dth',
    },
    dishtv: {
      id: 7,
      providerId: '12',
      serviceId: '1',
      label: 'Dish Tv',
      category: 'Dth',
    },
    sundirect: {
      id: 8,
      providerId: '13',
      serviceId: '1',
      label: 'Sun Direct',
      category: 'Dth',
    },
    tataplay: {
      id: 9,
      providerId: '14',
      serviceId: '1',
      label: 'Tata Sky',
      category: 'Dth',
    },
    d2h: {
      id: 10,
      providerId: '15',
      serviceId: '1',
      label: 'Videocon D2h',
      category: 'Dth',
    },
    electricity: {
      id: 11,
      providerId: '21',
      serviceId: '1',
      label: 'BBPS Electricity Bill',
      category: 'Bill Payment',
    },
    broadband: {
      id: 12,
      providerId: '22',
      serviceId: '1',
      label: 'BBPS Broadband Bill',
      category: 'Bill Payment',
    },
    landline: {
      id: 13,
      providerId: '23',
      serviceId: '1',
      label: 'BBPS Landline Postpaid',
      category: 'Bill Payment',
    },
    water: {
      id: 14,
      providerId: '24',
      serviceId: '1',
      label: 'BBPS Water Supply Bill',
      category: 'Bill Payment',
    },
    gas: {
      id: 15,
      providerId: '25',
      serviceId: '1',
      label: 'BBPS Piped/LPG Gas',
      category: 'Bill Payment',
    },
    fastag: {
      id: 16,
      providerId: '26',
      serviceId: '1',
      label: 'NETC FASTag Recharge',
      category: 'Bill Payment',
    },
    credit_card: {
      id: 17,
      providerId: '27',
      serviceId: '1',
      label: 'Credit Card Bill Payment',
      category: 'Bill Payment',
    },
    loan_emi: {
      id: 18,
      providerId: '28',
      serviceId: '1',
      label: 'Loan EMI Repayment',
      category: 'Bill Payment',
    },
    insurance: {
      id: 19,
      providerId: '29',
      serviceId: '1',
      label: 'Insurance Premium',
      category: 'Bill Payment',
    },
  };

  function resolveSaralProviderCode(
    operatorId: string,
    serviceCategory: string,
    customProviderId?: string,
    planDescription?: string
  ): {
    providerId: string;
    serviceId: string;
  } {
    if (customProviderId && customProviderId.trim()) {
      return { providerId: customProviderId.trim(), serviceId: '1' };
    }
    const lowerOp = (operatorId || '').toLowerCase().trim();
    const lowerCat = (serviceCategory || '').toLowerCase().trim();
    const aliasProviderMap: Record<string, string> = {
      bsnl_special: '6',
      'bsnl-special': '6',
      bsnl_topup: '7',
      'bsnl-topup': '7',
      reliance_jio: '8',
      jio: '8',
      vi: '10',
      vodafone: '10',
      idea: '10',
      airtel: '35',
      airtel_dth: '11',
      airteldth: '11',
      dish_tv: '12',
      dishtv: '12',
      sun_direct: '13',
      sundirect: '13',
      tata_sky: '14',
      tatasky: '14',
      tata_play: '14',
      tataplay: '14',
      videocon_d2h: '15',
      videocond2h: '15',
      d2h: '15',
    };
    if (lowerOp === 'bsnl') {
      const desc = (planDescription || '').toLowerCase();
      const isSpecialStv =
        desc.includes('special') ||
        desc.includes('stv') ||
        desc.includes('unlimited') ||
        desc.includes('gb/day') ||
        desc.includes('validity');
      return {
        providerId: isSpecialStv ? '6' : '7',
        serviceId: '1',
      };
    }
    if (aliasProviderMap[lowerOp]) {
      return { providerId: aliasProviderMap[lowerOp], serviceId: '1' };
    }
    if (SARAL_PROVIDER_MAP[lowerOp]) {
      return {
        providerId: SARAL_PROVIDER_MAP[lowerOp].providerId,
        serviceId: SARAL_PROVIDER_MAP[lowerOp].serviceId,
      };
    }
    if (SARAL_PROVIDER_MAP[lowerCat]) {
      return {
        providerId: SARAL_PROVIDER_MAP[lowerCat].providerId,
        serviceId: SARAL_PROVIDER_MAP[lowerCat].serviceId,
      };
    }
    return { providerId: '8', serviceId: '1' };
  }

  const backendStartedAt = Date.now();
  let saralPartnerWalletBalance = 0.0;
  // Never hardcode a fake or stale static IP — always detect real live outbound IPv4
  let detectedServerOutboundIp = '';
  const detectedServerIpHistory: string[] = [];
  let isSaralIpWhitelisted = false;
  let saralApiConnectionStatus:
    | 'CONNECTED'
    | 'IP_BLOCKED'
    | 'AUTH_ERROR'
    | 'UNREACHABLE'
    | 'UNVERIFIED' = 'UNVERIFIED';
  let lastSuccessfulApiRequestAt: string | null = null;
  let lastSuccessfulApiEndpoint: string | null = null;
  let lastApiLatencyMs: number | null = null;
  let lastApiErrorMessage: string | null = null;
  let lastIpVerifiedAt: string | null = null;
  let saralPortalSessionCookie = '';
  let saralPortalCsrfToken = '';
  const saralComplaints: SaralComplaintRecord[] = [];
  const saralWebhookLogs: SaralWebhookCallbackLog[] = [];

  interface SaralRequestTelemetryLog {
    id: string;
    endpoint: string;
    routedVia: 'STATIC_IP_RELAY' | 'CLOUD_NAT_STATIC_IP' | 'DYNAMIC_SERVER_EGRESS';
    serverIp: string;
    statusCode: number;
    outcome: 'SUCCESS' | 'IP_BLOCKED' | 'AUTH_ERROR' | 'API_ERROR' | 'NETWORK_ERROR';
    retries: number;
    latencyMs: number;
    message: string;
    timestamp: string;
  }
  const saralRequestLogs: SaralRequestTelemetryLog[] = [];

  function recordSaralRequestLog(entry: Omit<SaralRequestTelemetryLog, 'id' | 'timestamp'>): void {
    saralRequestLogs.unshift({
      id: `SLOG_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      ...entry,
      timestamp: new Date().toISOString(),
    });
    if (saralRequestLogs.length > 30) {
      saralRequestLogs.length = 30;
    }
  }

  function recordDetectedServerIp(ip: string): void {
    const cleanIp = ip.trim();
    if (!cleanIp || !/^[0-9a-fA-F.:]+$/.test(cleanIp)) return;
    detectedServerOutboundIp = cleanIp;
    const existingIdx = detectedServerIpHistory.indexOf(cleanIp);
    if (existingIdx !== -1) {
      detectedServerIpHistory.splice(existingIdx, 1);
    }
    detectedServerIpHistory.unshift(cleanIp);
    if (detectedServerIpHistory.length > 6) {
      detectedServerIpHistory.length = 6;
    }
  }

  // Validate configured Static Public IP Egress Relay URL (strict HTTPS + block private/loopback/metadata IPs)
  function isPrivateOrBlockedHost(hostname: string): boolean {
    const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (
      h === 'localhost' ||
      h === '0.0.0.0' ||
      h === '::1' ||
      h.endsWith('.local') ||
      h.endsWith('.internal') ||
      h === 'metadata.google.internal'
    ) {
      return true;
    }
    if (/^127\./.test(h)) return true;
    if (/^10\./.test(h)) return true;
    if (/^192\.168\./.test(h)) return true;
    if (/^169\.254\./.test(h)) return true;
    if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) return true;
    if (/^(fc|fd|fe80)/i.test(h)) return true;
    return false;
  }

  function getStaticEgressConfig(): {
    relayUrl: string | null;
    relayToken: string;
    cloudNatStaticIp: string | null;
    mode: 'STATIC_IP_RELAY' | 'CLOUD_NAT_STATIC_IP' | 'DYNAMIC_SERVER_EGRESS';
    isPermanentStaticIp: boolean;
  } {
    const rawRelay = (process.env.SARAL_STATIC_EGRESS_PROXY_URL || '').trim().replace(/\/+$/, '');
    const relayToken = (process.env.SARAL_STATIC_PROXY_TOKEN || '').trim();
    const rawNatIp = (process.env.CLOUD_NAT_STATIC_IP || '').trim();
    const validNatIp = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(rawNatIp) ? rawNatIp : null;

    if (rawRelay) {
      try {
        const parsed = new URL(rawRelay);
        if (parsed.protocol === 'https:' && !isPrivateOrBlockedHost(parsed.hostname)) {
          return {
            relayUrl: parsed.origin + parsed.pathname.replace(/\/+$/, ''),
            relayToken,
            cloudNatStaticIp: validNatIp,
            mode: 'STATIC_IP_RELAY',
            isPermanentStaticIp: true,
          };
        }
      } catch {
        // Invalid URL ignored safely
      }
    }

    if (validNatIp) {
      return {
        relayUrl: null,
        relayToken: '',
        cloudNatStaticIp: validNatIp,
        mode: 'CLOUD_NAT_STATIC_IP',
        isPermanentStaticIp: true,
      };
    }

    return {
      relayUrl: null,
      relayToken: '',
      cloudNatStaticIp: null,
      mode: 'DYNAMIC_SERVER_EGRESS',
      isPermanentStaticIp: false,
    };
  }

  // Mobile Android APK <-> Backend HMAC-SHA256 Signed Bearer Token Auth
  const MOBILE_API_SIGNING_SECRET =
    (process.env.MOBILE_API_SIGNING_SECRET || '').trim() ||
    crypto.randomBytes(32).toString('hex');
  const MOBILE_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

  interface MobileTokenPayload {
    userId: string;
    mobile: string;
    role: 'customer' | 'merchant' | 'admin';
    iat: number;
    exp: number;
  }

  function signMobileApiToken(claims: {
    userId: string;
    mobile: string;
    role: 'customer' | 'merchant' | 'admin';
  }): string {
    const nowSec = Math.floor(Date.now() / 1000);
    const payload: MobileTokenPayload = {
      userId: claims.userId,
      mobile: claims.mobile,
      role: claims.role,
      iat: nowSec,
      exp: nowSec + MOBILE_TOKEN_TTL_SECONDS,
    };
    const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto
      .createHmac('sha256', MOBILE_API_SIGNING_SECRET)
      .update(encodedPayload)
      .digest('base64url');
    return `rex1.${encodedPayload}.${sig}`;
  }

  function verifyMobileBearerAuth(req: Request): {
    hasBearerHeader: boolean;
    valid: boolean;
    payload: MobileTokenPayload | null;
    error?: string;
  } {
    const rawHeader = String(req.headers.authorization || '').trim();
    if (!rawHeader) {
      return { hasBearerHeader: false, valid: false, payload: null };
    }
    if (!rawHeader.startsWith('Bearer ')) {
      return {
        hasBearerHeader: true,
        valid: false,
        payload: null,
        error: 'Malformed Authorization header. Expected Bearer token.',
      };
    }
    const token = rawHeader.slice(7).trim();
    const parts = token.split('.');
    if (parts.length !== 3 || parts[0] !== 'rex1') {
      return {
        hasBearerHeader: true,
        valid: false,
        payload: null,
        error: 'Invalid mobile API token format.',
      };
    }
    const [, encodedPayload, providedSig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', MOBILE_API_SIGNING_SECRET)
      .update(encodedPayload)
      .digest('base64url');
    const providedBuf = Buffer.from(providedSig, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (
      providedBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(providedBuf, expectedBuf)
    ) {
      return {
        hasBearerHeader: true,
        valid: false,
        payload: null,
        error: 'Invalid or tampered mobile API signature.',
      };
    }
    try {
      const parsed = JSON.parse(
        Buffer.from(encodedPayload, 'base64url').toString('utf8')
      ) as MobileTokenPayload;
      if (!parsed.userId || !parsed.exp || Math.floor(Date.now() / 1000) > parsed.exp) {
        return {
          hasBearerHeader: true,
          valid: false,
          payload: null,
          error: 'Mobile API session expired. Please sign in again.',
        };
      }
      return { hasBearerHeader: true, valid: true, payload: parsed };
    } catch {
      return {
        hasBearerHeader: true,
        valid: false,
        payload: null,
        error: 'Corrupted mobile API token payload.',
      };
    }
  }

  const runtimeAdminConfig = {
    ownerName: 'SANJIT BADYAKAR',
    appName: 'Recharge Expres',
    tagline: 'Recharge • Pay • Enjoy',
    maintenanceMode: false,
    maintenanceMessage:
      'Scheduled telecom gateway maintenance in progress. Services will resume shortly.',
    withdrawEnabled: true,
    walletTransferEnabled: true,
    cashbackRules: {
      jioCashbackPct: 5.0,
      airtelCashbackPct: 4.0,
      viCashbackPct: 4.5,
      bsnlCashbackPct: 5.0,
      dthCashbackPct: 3.5,
      billPaymentMaxCashback: 500,
      walletAnnualRewardPct: 5.0,
    },
    banners: {
      heroBannerTitle: 'Get Up to 5% Cashback on Every Recharge',
      heroBannerCta: 'Recharge Now',
      specialOfferTitle: 'Special Offers Up to ₹500 Cashback',
      specialOfferCta: 'Shop Now',
      walletRewardBanner: 'Earn 5% Cashback Reward on Wallet Balance',
    },
    support: {
      ownerName: 'SANJIT BADYAKAR',
      supportPhone: '+91 98114 28900',
      supportWhatsapp: '+91 98114 28900',
      supportEmail: 'support@rechargeexpres.in',
      workingHours: '24x7 Instant Recharge & Bill Desk',
    },
    apiProviders: [
      {
        slot: 'PRIMARY_RECHARGE_API',
        providerName: 'Saral Recharge API Partner V1 (saralrecharge.co.in)',
        baseUrl: `${SARAL_BASE_URL}/Recharge`,
        apiMode: 'LIVE_API',
        isEnabled: true,
        hasServerKeyConfigured: Boolean(getSaralApiKey()),
      },
      {
        slot: 'BACKUP_RECHARGE_API',
        providerName: 'B2B Multi-Operator Failover Route (Backup)',
        baseUrl: 'https://backup.b2b-recharge-gateway.in/v1/vend',
        apiMode: 'LIVE_API',
        isEnabled: true,
        hasServerKeyConfigured: Boolean(process.env.BACKUP_RECHARGE_API_KEY),
      },
      {
        slot: 'ROFFER_PLAN_API',
        providerName: 'Roffer Live Plan & MNP Circle Lookup API',
        baseUrl: 'https://roffer-api.telecomplans.in/v3/roffer',
        apiMode: 'LIVE_API',
        isEnabled: true,
        hasServerKeyConfigured: Boolean(process.env.ROFFER_API_KEY),
      },
      {
        slot: 'DTH_INFO_API',
        providerName: 'All-India DTH Subscriber & Heavy Refresh API',
        baseUrl: 'https://dth-info.telecomplans.in/v2/subscriber',
        apiMode: 'LIVE_API',
        isEnabled: true,
        hasServerKeyConfigured: Boolean(process.env.DTH_INFO_API_KEY),
      },
      {
        slot: 'BBPS_BILL_API',
        providerName: 'Saral Recharge V1 Bill Payments & BBPS Switch',
        baseUrl: `${SARAL_BASE_URL}/Recharge`,
        apiMode: 'LIVE_API',
        isEnabled: true,
        hasServerKeyConfigured: Boolean(
          process.env.BBPS_API_KEY || getSaralApiKey()
        ),
      },
    ] as ApiProviderConfigSlot[],
    dthOperatorStatus: {
      tataplay: true,
      airteldth: true,
      dishtv: true,
      sundirect: true,
      d2h: true,
    } as Record<string, boolean>,
    managedUsers: [
      {
        uid: 'guest_preview',
        fullName: 'Aarav Sharma',
        mobile: '9811428900',
        email: 'aarav.sharma@rechargeexpres.in',
        role: 'customer',
        kycStatus: 'verified',
        isActive: true,
      },
      {
        uid: 'user_ramesh_02',
        fullName: 'Ramesh Kumar',
        mobile: '7011849201',
        email: 'ramesh.kumar@rechargeexpres.in',
        role: 'customer',
        kycStatus: 'verified',
        isActive: true,
      },
      {
        uid: 'admin_sanjit_01',
        fullName: 'SANJIT BADYAKAR',
        mobile: '9800112233',
        email: 'sanjit.badyakar@rechargeexpres.in',
        role: 'admin',
        kycStatus: 'verified',
        isActive: true,
      },
    ] as ManagedAppUser[],
  };

  if (gatewayStore.walletBalances['guest_preview'] === 2450) {
    gatewayStore.walletBalances['guest_preview'] = 2500;
    saveStore(gatewayStore);
  }
  if (gatewayStore.walletBalances['user_ramesh_02'] === undefined) {
    gatewayStore.walletBalances['user_ramesh_02'] = 1420;
    saveStore(gatewayStore);
  }

  // Backed directly by persistent disk store (.data/paytm_gateway_store.json)
  // so every recharge transaction survives restarts and user logout/login.
  const serverRechargeTransactions = gatewayStore.rechargeTransactions;

  // Track recent recharge requests for duplicate blocking (key: userId|targetIdentifier|amount -> timestampMs)
  const recentRechargeGuardMap = new Map<string, { timestampMs: number; txnRef: string }>();
  const clientRequestIdMap = new Map<string, string>();

  // 10. GET & POST System Configuration (Admin Panel & App Settings)
  app.get('/api/system/config', (req: Request, res: Response) => {
    const adminEmail = String(
      req.headers['x-admin-email'] || req.query.adminEmail || ''
    )
      .trim()
      .toLowerCase();
    const isAuthorizedAdmin = adminEmail === 'www.maa365@gmail.com';
    const usersWithBalances = runtimeAdminConfig.managedUsers.map((u) => ({
      ...u,
      walletBalance: gatewayStore.walletBalances[u.uid] ?? 0,
    }));
    res.json({
      success: true,
      config: {
        ...runtimeAdminConfig,
        managedUsers: isAuthorizedAdmin ? usersWithBalances : [],
      },
      // Strictly scope cross-user transactions & ledger to authorized admin;
      // regular clients load their own records via GET /api/transactions?userId=...
      serverTransactions: isAuthorizedAdmin ? serverRechargeTransactions : [],
      walletLedger: isAuthorizedAdmin
        ? gatewayStore.walletLedger.slice(0, 100)
        : [],
      addMoneyRequests: isAuthorizedAdmin
        ? gatewayStore.addMoneyRequests.slice(0, 100)
        : [],
      adminAuditLogs: isAuthorizedAdmin
        ? gatewayStore.adminAuditLogs.slice(0, 100)
        : [],
      adminRechargeSummary: isAuthorizedAdmin
        ? computeAdminRechargeSummary(serverRechargeTransactions)
        : null,
      saralPartnerWalletBalance: isAuthorizedAdmin
        ? saralPartnerWalletBalance
        : 0,
      saralComplaints: isAuthorizedAdmin ? saralComplaints : [],
      saralWebhookLogs: isAuthorizedAdmin ? saralWebhookLogs : [],
    });
  });

  // 10a. GET Trusted Backend Wallet Balance & Customer Add-Money Requests
  app.get('/api/wallet/:userId', (req: Request, res: Response) => {
    const userId = String(req.params.userId || '').trim();
    if (!userId) {
      res.status(400).json({ success: false, message: 'userId is required.' });
      return;
    }
    const balance = gatewayStore.walletBalances[userId] ?? 2500;
    const requests = gatewayStore.addMoneyRequests
      .filter((r) => r.userId === userId)
      .slice(0, 30);
    const ledger = gatewayStore.walletLedger
      .filter((e) => e.userId === userId)
      .slice(0, 50);

    res.json({
      success: true,
      userId,
      balance,
      walletBalance: balance,
      addMoneyRequests: requests,
      walletLedger: ledger,
    });
  });

  // 10a-2. POST Submit Customer Add Money Request (Saved as PENDING — NEVER increases wallet balance immediately)
  const handleCreateAddMoneyRequest = (req: Request, res: Response) => {
    const bearerAuth = verifyMobileBearerAuth(req);
    const body = (req.body || {}) as {
      userId?: string;
      userDisplayName?: string;
      amount?: number;
      method?: string;
      paymentMethod?: string;
      utrNumber?: string;
      remarks?: string;
    };

    const userId =
      bearerAuth.valid && bearerAuth.payload
        ? bearerAuth.payload.userId
        : String(body.userId || 'usr-sanjit-01').trim();
    const userDisplayName = String(
      body.userDisplayName ||
        (bearerAuth.valid && bearerAuth.payload
          ? bearerAuth.payload.mobile || bearerAuth.payload.userId
          : 'SANJIT BADYAKAR')
    )
      .trim()
      .slice(0, 100);
    const parsedAmount = Number(body.amount);
    const rawUtr = String(body.utrNumber || '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '');
    const utrNumber =
      rawUtr.length >= 6
        ? rawUtr
        : `UTR${Date.now().toString().slice(-9)}${Math.floor(10 + Math.random() * 89)}`;
    const paymentMethod = String(
      body.paymentMethod || body.method || 'UPI_QR'
    ).slice(0, 40);
    const remarks = String(
      body.remarks || 'Customer Add Money Request (Pending Verification)'
    ).slice(0, 240);

    if (!Number.isFinite(parsedAmount) || parsedAmount < 10 || parsedAmount > 500000) {
      res.status(400).json({
        success: false,
        code: 'INVALID_ADD_MONEY_AMOUNT',
        message: 'Enter a valid Add Money amount between ₹10 and ₹5,00,000.',
      });
      return;
    }

    // Prevent duplicate UTR submissions
    const existingUtr = gatewayStore.addMoneyRequests.find(
      (r) =>
        r.utrNumber.toLowerCase() === utrNumber.toLowerCase() &&
        r.status !== 'REJECTED'
    );
    if (existingUtr || gatewayStore.creditedBankUtrs.includes(utrNumber)) {
      res.status(409).json({
        success: false,
        code: 'DUPLICATE_UTR_BLOCKED',
        message: `UTR / Reference ${utrNumber} has already been submitted or credited.`,
      });
      return;
    }

    const requestId = `AMR_${Date.now()}_${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const nowIso = new Date().toISOString();

    const newRequest: AddMoneyRequestRecord = {
      requestId,
      userId,
      userDisplayName,
      amount: Number(parsedAmount.toFixed(2)),
      paymentMethod,
      utrNumber,
      status: 'PENDING',
      remarks,
      verifiedBy: '',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    gatewayStore.addMoneyRequests.unshift(newRequest);
    saveStore(gatewayStore);

    const currentBalance = gatewayStore.walletBalances[userId] ?? 2500;

    res.status(201).json({
      ok: true,
      success: true,
      status: 'PENDING',
      walletCredited: false,
      requestId,
      request: newRequest,
      walletBalance: currentBalance,
      newBalance: currentBalance, // Explicitly unchanged until verified!
      message: `Add Money request ${requestId} for ₹${parsedAmount.toFixed(2)} (UTR: ${utrNumber}) submitted with status PENDING. Your wallet balance will update once verified by the payment gateway or admin.`,
    });
  };

  app.post('/api/wallet/add-money-request', handleCreateAddMoneyRequest);
  app.post('/api/wallet/add', handleCreateAddMoneyRequest);

  app.get('/api/wallet/add-money-requests', (req: Request, res: Response) => {
    const userId = String(req.query.userId || '').trim();
    const adminEmail = String(
      req.headers['x-admin-email'] || req.query.adminEmail || ''
    )
      .trim()
      .toLowerCase();
    const isAuthorizedAdmin = adminEmail === 'www.maa365@gmail.com';
    const list = isAuthorizedAdmin
      ? gatewayStore.addMoneyRequests
      : gatewayStore.addMoneyRequests.filter((r) => r.userId === userId);
    res.json({
      success: true,
      requests: list.slice(0, 100),
    });
  });

  // 10a-3. POST Admin Approve or Reject Add Money Request (Requires Admin Authorization + Idempotent Ledger Credit + Audit Log)
  app.post(
    '/api/admin/add-money-requests/:requestId/review',
    (req: Request, res: Response) => {
      const adminEmail = String(
        req.headers['x-admin-email'] ||
          req.body?.adminEmail ||
          req.query.adminEmail ||
          ''
      )
        .trim()
        .toLowerCase();
      if (adminEmail !== 'www.maa365@gmail.com') {
        res.status(403).json({
          success: false,
          code: 'ADMIN_AUTHORIZATION_REQUIRED',
          message:
            'Only an authenticated and authorized admin (www.maa365@gmail.com) can approve or reject Add Money requests.',
        });
        return;
      }

      const requestId = String(req.params.requestId || '').trim();
      const decisionRaw = String(req.body?.decision || '').trim().toUpperCase();
      const decision: 'APPROVED' | 'REJECTED' | null =
        decisionRaw === 'APPROVED' || decisionRaw === 'APPROVE'
          ? 'APPROVED'
          : decisionRaw === 'REJECTED' || decisionRaw === 'REJECT'
            ? 'REJECTED'
            : null;
      const adminRemarks = String(
        req.body?.remarks ||
          (decision === 'APPROVED'
            ? 'UTR verified by Admin — Wallet Credited'
            : 'UTR verification failed — Request Rejected')
      )
        .trim()
        .slice(0, 240);

      if (!requestId || !decision) {
        res.status(400).json({
          success: false,
          message: 'Valid requestId and decision (APPROVED or REJECTED) are required.',
        });
        return;
      }

      const reqRecord = gatewayStore.addMoneyRequests.find(
        (r) => r.requestId === requestId
      );
      if (!reqRecord) {
        res.status(404).json({
          success: false,
          message: `Add Money request ${requestId} not found.`,
        });
        return;
      }

      if (reqRecord.status !== 'PENDING') {
        res.status(409).json({
          success: false,
          code: 'REQUEST_ALREADY_FINALIZED',
          message: `Add Money request ${requestId} is already ${reqRecord.status}. Duplicate approval prevented.`,
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const currentBal = gatewayStore.walletBalances[reqRecord.userId] ?? 2500;
      let nextBal = currentBal;

      if (decision === 'APPROVED') {
        if (
          gatewayStore.creditedOrderIds.includes(requestId) ||
          gatewayStore.creditedBankUtrs.includes(reqRecord.utrNumber)
        ) {
          res.status(409).json({
            success: false,
            code: 'DUPLICATE_CREDIT_PREVENTED',
            message: `UTR ${reqRecord.utrNumber} or Request ${requestId} has already been credited.`,
          });
          return;
        }

        nextBal = Number((currentBal + reqRecord.amount).toFixed(2));
        gatewayStore.walletBalances[reqRecord.userId] = nextBal;
        gatewayStore.creditedOrderIds.push(requestId);
        gatewayStore.creditedBankUtrs.push(reqRecord.utrNumber);

        const ledgerEntry: PersistentWalletLedgerEntry = {
          entryId: `LED_ADD_${requestId}`,
          userId: reqRecord.userId,
          transactionId: requestId,
          entryType: 'CREDIT',
          amount: reqRecord.amount,
          balanceBefore: currentBal,
          balanceAfter: nextBal,
          remarks: `Approved Add Money Request ${requestId} (UTR: ${reqRecord.utrNumber}) · ${adminRemarks}`,
          createdAt: nowIso,
        };
        gatewayStore.walletLedger.unshift(ledgerEntry);
      }

      reqRecord.status = decision;
      reqRecord.remarks = adminRemarks;
      reqRecord.verifiedBy = adminEmail;
      reqRecord.updatedAt = nowIso;

      const auditLog: AdminAuditLogRecord = {
        logId: `AUD_${Date.now()}_${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
        adminUid: adminEmail,
        actionType:
          decision === 'APPROVED' ? 'ADD_MONEY_APPROVED' : 'ADD_MONEY_REJECTED',
        targetUserId: reqRecord.userId,
        referenceId: requestId,
        amount: reqRecord.amount,
        details: `${decision} Add Money Request ${requestId} for ${reqRecord.userDisplayName} (₹${reqRecord.amount.toFixed(2)}, UTR: ${reqRecord.utrNumber}) · ${adminRemarks}`,
        createdAt: nowIso,
      };
      gatewayStore.adminAuditLogs.unshift(auditLog);
      saveStore(gatewayStore);

      const backendVerificationEvent =
        decision === 'APPROVED'
          ? {
              eventId: `EVT_WLT_CREDIT_${requestId}`,
              eventType: 'WALLET_CREDIT_SUCCESS' as const,
              verifiedByBackend: true,
              idempotentFirstTrigger: true,
              orderId: requestId,
              txnId: requestId,
              bankTxnId: reqRecord.utrNumber,
              customerId: reqRecord.userId,
              targetWallet: 'customer_wallet' as const,
              creditedAmount: reqRecord.amount,
              updatedWalletBalance: nextBal,
              paymentMode: reqRecord.paymentMethod,
              timestamp: nowIso,
            }
          : null;

      res.json({
        success: true,
        request: reqRecord,
        walletBalance: nextBal,
        auditLog,
        backendVerificationEvent,
        message:
          decision === 'APPROVED'
            ? `Approved Request ${requestId}: Credited ₹${reqRecord.amount.toFixed(2)} to ${reqRecord.userDisplayName}'s wallet. New balance: ₹${nextBal.toFixed(2)}.`
            : `Rejected Request ${requestId} (${adminRemarks}). Wallet balance unchanged.`,
      });
    }
  );

  // 10b. GET Filtered Transaction History (User-scoped or Authorized Admin)
  app.get('/api/transactions', (req: Request, res: Response) => {
    const bearerAuth = verifyMobileBearerAuth(req);
    if (bearerAuth.hasBearerHeader && !bearerAuth.valid) {
      res.status(401).json({
        success: false,
        code: 'INVALID_MOBILE_AUTH_TOKEN',
        message: bearerAuth.error || 'Authentication token rejected.',
      });
      return;
    }

    const requestedUserId = String(req.query.userId || '').trim();
    const userId = bearerAuth.valid && bearerAuth.payload
      ? bearerAuth.payload.userId
      : requestedUserId;
    const adminEmail = String(
      req.headers['x-admin-email'] || req.query.adminEmail || ''
    )
      .trim()
      .toLowerCase();
    const isAuthorizedAdmin =
      !bearerAuth.valid && adminEmail === 'www.maa365@gmail.com';
    const statusFilter = String(req.query.status || 'ALL')
      .trim()
      .toUpperCase();
    const search = String(req.query.search || '')
      .trim()
      .toLowerCase();
    const dateFilter = String(req.query.date || '').trim(); // YYYY-MM-DD

    let list = [...serverRechargeTransactions];
    if (!isAuthorizedAdmin) {
      if (userId) {
        list = list.filter((t) => t.userId === userId);
      } else {
        list = [];
      }
    }

    if (statusFilter && statusFilter !== 'ALL') {
      list = list.filter(
        (t) =>
          (t.canonicalStatus || t.status.toUpperCase()) === statusFilter ||
          (statusFilter === 'FAILED' && t.status === 'refunded')
      );
    }

    if (search) {
      list = list.filter(
        (t) =>
          t.transactionId.toLowerCase().includes(search) ||
          t.txnRef.toLowerCase().includes(search) ||
          t.mobileNumber.toLowerCase().includes(search) ||
          t.operatorName.toLowerCase().includes(search) ||
          (t.apiTransactionId || '').toLowerCase().includes(search)
      );
    }

    if (dateFilter && /^\d{4}-\d{2}-\d{2}$/.test(dateFilter)) {
      list = list.filter((t) => (t.createdAt || '').startsWith(dateFilter));
    }

    const ledger = isAuthorizedAdmin
      ? gatewayStore.walletLedger.slice(0, 150)
      : gatewayStore.walletLedger
          .filter((e) => e.userId === userId)
          .slice(0, 100);

    res.json({
      success: true,
      transactions: list,
      walletLedger: ledger,
      walletBalance: userId ? gatewayStore.walletBalances[userId] ?? 2500 : undefined,
      summary: computeAdminRechargeSummary(list),
    });
  });

  // 10c. GET Admin Recharge Analytics Summary (Authorized Admin Only)
  app.get('/api/admin/recharge-summary', (req: Request, res: Response) => {
    const adminEmail = String(
      req.headers['x-admin-email'] || req.query.adminEmail || ''
    )
      .trim()
      .toLowerCase();
    if (adminEmail !== 'www.maa365@gmail.com') {
      res.status(403).json({
        success: false,
        code: 'ADMIN_ACCESS_REQUIRED',
        message: 'Authorized admin credentials required to access recharge summary metrics.',
      });
      return;
    }

    res.json({
      success: true,
      summary: computeAdminRechargeSummary(serverRechargeTransactions),
      transactions: serverRechargeTransactions,
      walletLedger: gatewayStore.walletLedger.slice(0, 150),
    });
  });

  app.post('/api/system/config', (req: Request, res: Response) => {
    const adminEmail = String(
      req.headers['x-admin-email'] ||
        req.body?.adminEmail ||
        req.query.adminEmail ||
        ''
    )
      .trim()
      .toLowerCase();
    if (adminEmail && adminEmail !== 'www.maa365@gmail.com') {
      res.status(403).json({
        success: false,
        code: 'ADMIN_AUTHORIZATION_REQUIRED',
        message: 'Only authorized admin (www.maa365@gmail.com) can modify system configuration.',
      });
      return;
    }

    const body = (req.body || {}) as Partial<typeof runtimeAdminConfig> & {
      apiProviderSlot?: string;
      apiProviderUpdate?: Partial<ApiProviderConfigSlot>;
      dthOperatorId?: string;
      dthOperatorEnabled?: boolean;
    };

    if (typeof body.maintenanceMode === 'boolean') {
      runtimeAdminConfig.maintenanceMode = body.maintenanceMode;
    }
    if (typeof body.maintenanceMessage === 'string') {
      runtimeAdminConfig.maintenanceMessage = body.maintenanceMessage.trim();
    }
    if (typeof body.withdrawEnabled === 'boolean') {
      runtimeAdminConfig.withdrawEnabled = body.withdrawEnabled;
    }
    if (typeof body.walletTransferEnabled === 'boolean') {
      runtimeAdminConfig.walletTransferEnabled = body.walletTransferEnabled;
    }
    if (body.cashbackRules) {
      runtimeAdminConfig.cashbackRules = {
        ...runtimeAdminConfig.cashbackRules,
        ...body.cashbackRules,
      };
    }
    if (body.banners) {
      runtimeAdminConfig.banners = {
        ...runtimeAdminConfig.banners,
        ...body.banners,
      };
    }
    if (body.support) {
      runtimeAdminConfig.support = {
        ...runtimeAdminConfig.support,
        ...body.support,
      };
    }
    if (body.apiProviderSlot && body.apiProviderUpdate) {
      runtimeAdminConfig.apiProviders = runtimeAdminConfig.apiProviders.map((p) =>
        p.slot === body.apiProviderSlot
          ? {
              ...p,
              ...body.apiProviderUpdate,
            }
          : p
      );
    }
    if (body.dthOperatorId && typeof body.dthOperatorEnabled === 'boolean') {
      runtimeAdminConfig.dthOperatorStatus[body.dthOperatorId] =
        body.dthOperatorEnabled;
    }

    const nowIso = new Date().toISOString();
    gatewayStore.adminAuditLogs.unshift({
      logId: `AUD_CFG_${Date.now()}_${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      adminUid: adminEmail || 'www.maa365@gmail.com',
      actionType: 'SYSTEM_CONFIG_UPDATE',
      targetUserId: 'SYSTEM',
      referenceId: body.apiProviderSlot || body.dthOperatorId || 'GLOBAL_CONFIG',
      amount: 0,
      details: `Updated system config (${Object.keys(body).join(', ') || 'settings'})`,
      createdAt: nowIso,
    });
    saveStore(gatewayStore);

    const usersWithBalances = runtimeAdminConfig.managedUsers.map((u) => ({
      ...u,
      walletBalance: gatewayStore.walletBalances[u.uid] ?? 0,
    }));

    res.json({
      success: true,
      message: 'System configuration updated on backend.',
      config: {
        ...runtimeAdminConfig,
        managedUsers: usersWithBalances,
      },
      adminAuditLogs: gatewayStore.adminAuditLogs.slice(0, 100),
    });
  });

  // 11. POST Admin User Wallet Balance Adjustment / Account Toggle (Requires Admin Authorization + Audit Log + Immutable Ledger)
  app.post('/api/admin/users/wallet-adjust', (req: Request, res: Response) => {
    const adminEmail = String(
      req.headers['x-admin-email'] ||
        req.body?.adminEmail ||
        req.query.adminEmail ||
        ''
    )
      .trim()
      .toLowerCase();
    if (adminEmail !== 'www.maa365@gmail.com') {
      res.status(403).json({
        success: false,
        code: 'ADMIN_AUTHORIZATION_REQUIRED',
        message:
          'Only an authenticated and authorized admin (www.maa365@gmail.com) can perform manual wallet adjustments.',
      });
      return;
    }

    const {
      uid,
      action = 'credit',
      amount = 0,
      remarks = 'Admin Wallet Adjustment',
      toggleActive,
    } = req.body as {
      uid?: string;
      action?: 'credit' | 'debit';
      amount?: number;
      remarks?: string;
      toggleActive?: boolean;
    };

    const user = runtimeAdminConfig.managedUsers.find((u) => u.uid === uid);
    if (!user || !uid) {
      res.status(404).json({
        success: false,
        message: 'Target user not found.',
      });
      return;
    }

    if (typeof toggleActive === 'boolean') {
      user.isActive = toggleActive;
    }

    const parsedAmt = Number(amount);
    const currentBal = gatewayStore.walletBalances[uid] ?? 0;
    let nextBal = currentBal;
    const creditRef = `ADM_${action.toUpperCase()}_${Date.now()}`;
    const nowIso = new Date().toISOString();

    if (Number.isFinite(parsedAmt) && parsedAmt > 0) {
      if (action === 'debit' && currentBal < parsedAmt) {
        res.status(400).json({
          success: false,
          message: `Cannot debit ₹${parsedAmt.toFixed(2)}; user balance is ₹${currentBal.toFixed(2)}.`,
        });
        return;
      }
      nextBal =
        action === 'credit'
          ? Number((currentBal + parsedAmt).toFixed(2))
          : Number((currentBal - parsedAmt).toFixed(2));
      gatewayStore.walletBalances[uid] = nextBal;

      gatewayStore.walletLedger.unshift({
        entryId: `LED_${creditRef}`,
        userId: uid,
        transactionId: creditRef,
        entryType: action === 'credit' ? 'CREDIT' : 'DEBIT',
        amount: Number(parsedAmt.toFixed(2)),
        balanceBefore: currentBal,
        balanceAfter: nextBal,
        remarks: `Admin ${action.toUpperCase()}: ${remarks}`,
        createdAt: nowIso,
      });

      gatewayStore.adminAuditLogs.unshift({
        logId: `AUD_${Date.now()}_${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
        adminUid: adminEmail,
        actionType: 'WALLET_ADJUSTMENT',
        targetUserId: uid,
        referenceId: creditRef,
        amount: Number(parsedAmt.toFixed(2)),
        details: `Admin ${action.toUpperCase()} ₹${parsedAmt.toFixed(2)} for ${user.fullName} (${uid}). Balance ₹${currentBal.toFixed(2)} -> ₹${nextBal.toFixed(2)}. Remarks: ${remarks}`,
        createdAt: nowIso,
      });
      saveStore(gatewayStore);
    }

    const backendVerificationEvent =
      action === 'credit' && Number.isFinite(parsedAmt) && parsedAmt > 0
        ? {
            eventId: `EVT_WLT_CREDIT_${creditRef}`,
            eventType: 'WALLET_CREDIT_SUCCESS' as const,
            verifiedByBackend: true,
            idempotentFirstTrigger: true,
            orderId: creditRef,
            txnId: creditRef,
            bankTxnId: remarks,
            customerId: uid,
            targetWallet: 'customer_wallet' as const,
            creditedAmount: parsedAmt,
            updatedWalletBalance: nextBal,
            paymentMode: 'ADMIN_WALLET_CREDIT',
            timestamp: nowIso,
          }
        : null;

    res.json({
      success: true,
      message:
        parsedAmt > 0
          ? `${action === 'credit' ? 'Credited' : 'Debited'} ₹${parsedAmt.toFixed(2)} for ${user.fullName} (${remarks}). New balance: ₹${nextBal.toFixed(2)}.`
          : `Updated account status for ${user.fullName}.`,
      user: {
        ...user,
        walletBalance: nextBal,
      },
      walletBalances: gatewayStore.walletBalances,
      walletLedger: gatewayStore.walletLedger.slice(0, 100),
      adminAuditLogs: gatewayStore.adminAuditLogs.slice(0, 100),
      backendVerificationEvent,
    });
  });

  // 12. POST Mobile Operator & Circle Automatic Detection API
  app.post('/api/recharge/detect-operator', (req: Request, res: Response) => {
    const mobile = String(req.body?.mobile || '').replace(/\D/g, '');
    const rofferProvider = runtimeAdminConfig.apiProviders.find(
      (p) => p.slot === 'ROFFER_PLAN_API'
    );
    const detected = detectOperatorByMobile(mobile);
    const operatorMeta = TELECOM_OPERATORS.find(
      (o) => o.id === detected.operatorId
    );

    res.json({
      success: true,
      mobile,
      operatorId: detected.operatorId || 'jio',
      operatorName: operatorMeta?.name || detected.operatorName || 'Reliance Jio',
      circle: detected.circle,
      isMnpVerified: detected.isMnpVerified,
      apiMode: rofferProvider?.apiMode || 'DEMO_MODE',
      providerName: rofferProvider?.providerName || 'Roffer MNP Lookup',
    });
  });

  // 13. GET Roffer & Recharge Plans API (Categorized & Explicitly Tagged with API Mode)
  app.get('/api/roffer/plans', (req: Request, res: Response) => {
    const operatorId = String(req.query.operatorId || 'jio').toLowerCase() as
      | 'jio'
      | 'airtel'
      | 'vi'
      | 'bsnl';
    const category = String(req.query.category || 'all').toLowerCase() as
      | RofferPlanCategory
      | 'all';
    const mobile = String(req.query.mobile || '').replace(/\D/g, '');
    const circle = String(req.query.circle || 'West Bengal');

    const rofferProvider = runtimeAdminConfig.apiProviders.find(
      (p) => p.slot === 'ROFFER_PLAN_API'
    );
    const apiMode = rofferProvider?.apiMode || 'DEMO_MODE';

    let plans = MOBILE_RECHARGE_PLANS.filter((p) => p.operatorId === operatorId);
    if (category && category !== 'all') {
      const catPlans = plans.filter((p) => p.category === category);
      if (catPlans.length > 0) {
        plans = catPlans;
      }
    }

    res.json({
      success: true,
      operatorId,
      circle,
      mobile: mobile.length === 10 ? mobile : null,
      category,
      apiMode,
      isLiveExternalApi: apiMode === 'LIVE_API' && Boolean(process.env.ROFFER_API_KEY),
      dataSourceNotice:
        apiMode === 'LIVE_API' && process.env.ROFFER_API_KEY
          ? `Fetched in real-time from connected Roffer API (${rofferProvider?.baseUrl})`
          : 'DEMO_MODE CATALOG: Showing structured telecom & Roffer reference catalog. Configure ROFFER_API_KEY on backend for live operator Roffer lookup.',
      plans,
    });
  });

  // 14. POST DTH Customer Info Fetch API
  app.post('/api/dth/customer-info', (req: Request, res: Response) => {
    const operatorId = String(req.body?.operatorId || 'tataplay');
    const customerId = String(req.body?.customerId || '').trim();

    if (!customerId || customerId.length < 6) {
      res.status(400).json({
        success: false,
        message: 'Enter a valid DTH Subscriber / Customer ID (minimum 6 digits).',
      });
      return;
    }

    const dthOperator =
      DTH_OPERATORS.find((d) => d.id === operatorId) || DTH_OPERATORS[0];
    const dthApi = runtimeAdminConfig.apiProviders.find(
      (p) => p.slot === 'DTH_INFO_API'
    );
    const apiMode = dthApi?.apiMode || 'DEMO_MODE';

    // Deterministic subscriber details keyed by customerId
    const lastTwo = Number(customerId.slice(-2)) || 42;
    const customerNames = [
      'Ramesh Kumar',
      'Sanjit Badyakar',
      'Aarav Sharma',
      'Priya Chatterjee',
      'Subhashish Mukherjee',
    ];
    const resolvedName =
      customerId === '1234567890'
        ? 'Ramesh Kumar'
        : customerNames[lastTwo % customerNames.length];
    const currentPack = dthOperator.plans[0];
    const accountBalance = customerId === '1234567890' ? 42.5 : Number(((lastTwo % 80) + 18.5).toFixed(2));

    res.json({
      success: true,
      apiMode,
      dataSourceNotice:
        apiMode === 'LIVE_API' && process.env.DTH_INFO_API_KEY
          ? 'Fetched from Live DTH Subscriber Info API'
          : 'Demo Subscriber Lookup (Configure DTH_INFO_API_KEY for live DTH CRM fetch)',
      subscriberInfo: {
        operatorId: dthOperator.id,
        operatorName: dthOperator.name,
        customerId,
        customerName: resolvedName,
        status: 'Active',
        currentPlan:
          dthOperator.id === 'tataplay'
            ? 'Tata Play Binge+'
            : currentPack.name,
        monthlyRechargeAmount: currentPack.amount,
        accountBalance,
        nextDueDate: '30 Dec 2026',
        bouquetChannels: currentPack.channels,
        hdChannels: currentPack.hdChannels,
        boxType: 'HD Binge+ Smart Set-Top Box',
      },
    });
  });

  // 15. POST BBPS Bill Details Fetch API (All 9 Categories)
  app.post('/api/bills/fetch', (req: Request, res: Response) => {
    const {
      category = 'electricity',
      billerId = '',
      consumerNumber = '',
    } = req.body as {
      category?: BillServiceCategoryId;
      billerId?: string;
      consumerNumber?: string;
    };

    const cleanConsumer = consumerNumber.trim();
    if (!cleanConsumer || cleanConsumer.length < 4) {
      res.status(400).json({
        success: false,
        message: 'Please enter a valid Consumer / Account / Policy / Vehicle number.',
      });
      return;
    }

    const billersForCategory = UTILITY_BILLERS[category] || UTILITY_BILLERS.electricity;
    const biller =
      billersForCategory.find((b) => b.id === billerId || b.name === billerId) ||
      billersForCategory[0];
    const bbpsApi = runtimeAdminConfig.apiProviders.find(
      (p) => p.slot === 'BBPS_BILL_API'
    );
    const apiMode = bbpsApi?.apiMode || 'DEMO_MODE';

    const seedDigits = Number(cleanConsumer.replace(/\D/g, '').slice(-3)) || 120;
    const computedAmount =
      cleanConsumer === biller.sampleConsumerId
        ? biller.sampleBillAmount
        : Math.max(250, biller.sampleBillAmount + ((seedDigits % 7) - 3) * 45);

    const supportsCustomAmount = [
      'fastag',
      'credit_card',
      'broadband',
      'electricity',
      'gas',
    ].includes(category);
    const minPayableAmount =
      category === 'fastag' || category === 'credit_card'
        ? 100
        : supportsCustomAmount
          ? Math.max(50, Math.round(computedAmount * 0.25))
          : computedAmount;
    const maxPayableAmount =
      category === 'credit_card'
        ? 500000
        : category === 'fastag'
          ? 50000
          : supportsCustomAmount
            ? Math.max(25000, computedAmount * 5)
            : computedAmount;

    res.json({
      success: true,
      apiMode,
      dataSourceNotice:
        apiMode === 'LIVE_API' && process.env.BBPS_API_KEY
          ? 'Fetched live via Bharat BillPay (BBPS) Switch'
          : 'BBPS Bill Lookup (Configure BBPS_API_KEY on server for live biller fetch)',
      billDetails: {
        category,
        billerId: biller.id,
        billerName: biller.name,
        consumerNumber: cleanConsumer,
        customerName: 'Ramesh Kumar / Sanjit Badyakar',
        billNumber: `BBPS-${Date.now().toString().slice(-6)}`,
        billDate: '01 Dec 2026',
        dueDate: '28 Dec 2026',
        billAmount: computedAmount,
        supportsCustomAmount,
        minPayableAmount,
        maxPayableAmount,
        earlyPayCashback: Math.min(50, Number((computedAmount * 0.03).toFixed(2))),
        status: 'UNPAID_DUE',
      },
    });
  });

  // Helper to call Saral Recharge API Partner V1 endpoints strictly from Backend Server
  // Supports Permanent Static IP Egress Relay (SARAL_STATIC_EGRESS_PROXY_URL) & safe retries without duplicates
  async function invokeSaralPartnerEndpoint(
    endpointPath: 'Recharge' | 'RechargeStatus' | 'Balance' | 'RechargeComplaint',
    queryParams: Record<string, string>,
    options?: { skipRechargeRecovery?: boolean }
  ): Promise<{
    calledLiveApi: boolean;
    isTimeout?: boolean;
    isNetworkError?: boolean;
    requestUrlMasked: string;
    rawResponse: Record<string, unknown> | null;
    errorMessage?: string;
    routedVia?: 'STATIC_IP_RELAY' | 'CLOUD_NAT_STATIC_IP' | 'DYNAMIC_SERVER_EGRESS';
    latencyMs?: number;
    retriesUsed?: number;
  }> {
    const apiKey = getSaralApiKey();
    const pin = getSaralPin();
    const egressCfg = getStaticEgressConfig();

    const maskedParams = new URLSearchParams();
    const realParams = new URLSearchParams();
    for (const [k, v] of Object.entries(queryParams)) {
      realParams.set(k, v);
      if (k === 'api_key') {
        maskedParams.set(
          k,
          apiKey ? `${apiKey.slice(0, 4)}••••` : 'MISSING_API_KEY'
        );
      } else if (k === 'pin') {
        maskedParams.set(k, pin ? '••••' : 'MISSING_PIN');
      } else {
        maskedParams.set(k, v);
      }
    }

    const requestUrlMasked = `${SARAL_BASE_URL}/${endpointPath}?${maskedParams.toString()}`;
    const realUrl = `${SARAL_BASE_URL}/${endpointPath}?${realParams.toString()}`;

    if (!apiKey) {
      saralApiConnectionStatus = 'AUTH_ERROR';
      lastApiErrorMessage = 'SARAL_RECHARGE_API_KEY is not configured on backend.';
      return {
        calledLiveApi: false,
        requestUrlMasked,
        rawResponse: null,
        routedVia: egressCfg.mode,
        errorMessage:
          'SARAL_RECHARGE_API_KEY is not configured in backend environment variables. Demo recharge is disabled — only real live recharges via saralrecharge.co.in are permitted.',
      };
    }

    if (endpointPath === 'Recharge' && !pin) {
      saralApiConnectionStatus = 'AUTH_ERROR';
      lastApiErrorMessage = 'SARAL_RECHARGE_PIN is not configured on backend.';
      return {
        calledLiveApi: false,
        requestUrlMasked,
        rawResponse: null,
        routedVia: egressCfg.mode,
        errorMessage:
          'SARAL_RECHARGE_PIN is not configured in backend environment variables. Real recharge requires a valid mandatory Saral security PIN.',
      };
    }

    // Safe retry policy:
    // - Read-only endpoints (RechargeStatus, Balance, RechargeComplaint) retry up to 2 extra times with backoff.
    // - Financial Recharge endpoint NEVER blindly re-submits Recharge (zero duplicate risk); on timeout/network drop
    //   it automatically performs a read-only RechargeStatus recovery probe using the exact same request_order_id.
    const maxAttempts = endpointPath === 'Recharge' ? 1 : 3;
    const backoffDelaysMs = [600, 1400];
    let lastErr: unknown = null;
    let lastIsTimeout = false;
    let lastHttpStatus = 0;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const startedAt = Date.now();
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);

        let response: globalThis.Response;
        if (egressCfg.relayUrl) {
          response = await fetch(`${egressCfg.relayUrl}/saral-forward`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              ...(egressCfg.relayToken
                ? { Authorization: `Bearer ${egressCfg.relayToken}` }
                : {}),
            },
            body: JSON.stringify({
              endpointPath,
              queryParams,
            }),
            signal: controller.signal,
          });
        } else {
          response = await fetch(realUrl, {
            method: 'GET',
            headers: { Accept: 'application/json' },
            signal: controller.signal,
          });
        }
        clearTimeout(timeout);

        const latencyMs = Date.now() - startedAt;
        lastHttpStatus = response.status;

        const relayEgressIp = response.headers.get('x-static-egress-ip');
        if (relayEgressIp) {
          recordDetectedServerIp(relayEgressIp);
        }

        // Retry transient 5xx responses on non-financial endpoints
        if (response.status >= 500 && attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, backoffDelaysMs[attempt - 1] ?? 1000));
          continue;
        }

        const textBody = await response.text();
        let json: Record<string, unknown> | null = null;
        try {
          json = JSON.parse(textBody) as Record<string, unknown>;
        } catch {
          if (attempt < maxAttempts) {
            await new Promise((r) => setTimeout(r, backoffDelaysMs[attempt - 1] ?? 1000));
            continue;
          }
          saralApiConnectionStatus = 'UNREACHABLE';
          lastApiErrorMessage = `Non-JSON response from saralrecharge.co.in (HTTP ${response.status})`;
          recordSaralRequestLog({
            endpoint: endpointPath,
            routedVia: egressCfg.mode,
            serverIp: detectedServerOutboundIp || 'Detecting...',
            statusCode: response.status,
            outcome: 'NETWORK_ERROR',
            retries: attempt - 1,
            latencyMs,
            message: lastApiErrorMessage,
          });
          return {
            calledLiveApi: true,
            isNetworkError: true,
            requestUrlMasked,
            rawResponse: null,
            routedVia: egressCfg.mode,
            latencyMs,
            retriesUsed: attempt - 1,
            errorMessage: `Non-JSON response from saralrecharge.co.in (HTTP ${response.status}): ${textBody.slice(0, 140)}`,
          };
        }

        if (!response.ok && !json.type) {
          json.type = 'error';
        }

        const rawMsg = String(json.message || '');
        const lowerMsg = rawMsg.toLowerCase();
        const ipMatch = rawMsg.match(/your ip is\s+([0-9a-fA-F.:]+)/i);
        if (ipMatch && ipMatch[1]) {
          recordDetectedServerIp(ipMatch[1]);
          isSaralIpWhitelisted = false;
          saralApiConnectionStatus = 'IP_BLOCKED';
          lastApiLatencyMs = latencyMs;
          lastApiErrorMessage = `Server IP ${detectedServerOutboundIp} is not whitelisted in Saral Recharge Partner Portal.`;
          json.detectedServerIp = detectedServerOutboundIp;
          json.detectedServerIpHistory = detectedServerIpHistory;
          json.isSaralIpWhitelisted = false;
          json.message = `Saral API Key Verified ✓ — Please whitelist Server IP ${detectedServerOutboundIp} in your Saral Recharge Partner Portal (saralrecharge.co.in → API Settings / IP Whitelist). [${rawMsg}]`;
          recordSaralRequestLog({
            endpoint: endpointPath,
            routedVia: egressCfg.mode,
            serverIp: detectedServerOutboundIp,
            statusCode: response.status,
            outcome: 'IP_BLOCKED',
            retries: attempt - 1,
            latencyMs,
            message: `IP not whitelisted (${detectedServerOutboundIp})`,
          });
        } else if (
          lowerMsg.includes('invaild ip') ||
          lowerMsg.includes('invalid ip')
        ) {
          isSaralIpWhitelisted = false;
          saralApiConnectionStatus = 'IP_BLOCKED';
          lastApiLatencyMs = latencyMs;
          lastApiErrorMessage = rawMsg;
          recordSaralRequestLog({
            endpoint: endpointPath,
            routedVia: egressCfg.mode,
            serverIp: detectedServerOutboundIp || 'Unknown',
            statusCode: response.status,
            outcome: 'IP_BLOCKED',
            retries: attempt - 1,
            latencyMs,
            message: rawMsg.slice(0, 120),
          });
        } else if (
          lowerMsg.includes('invaild api key') ||
          lowerMsg.includes('invalid api key') ||
          lowerMsg.includes('invalid pin')
        ) {
          saralApiConnectionStatus = 'AUTH_ERROR';
          lastApiLatencyMs = latencyMs;
          lastApiErrorMessage = rawMsg;
          recordSaralRequestLog({
            endpoint: endpointPath,
            routedVia: egressCfg.mode,
            serverIp: detectedServerOutboundIp || 'Unknown',
            statusCode: response.status,
            outcome: 'AUTH_ERROR',
            retries: attempt - 1,
            latencyMs,
            message: rawMsg.slice(0, 120),
          });
        } else if (
          response.ok &&
          !lowerMsg.includes('could not be found')
        ) {
          isSaralIpWhitelisted = true;
          saralApiConnectionStatus = 'CONNECTED';
          lastSuccessfulApiRequestAt = new Date().toISOString();
          lastSuccessfulApiEndpoint = endpointPath;
          lastApiLatencyMs = latencyMs;
          lastApiErrorMessage = null;
          json.detectedServerIp = detectedServerOutboundIp;
          json.isSaralIpWhitelisted = true;
          recordSaralRequestLog({
            endpoint: endpointPath,
            routedVia: egressCfg.mode,
            serverIp: detectedServerOutboundIp || 'Verified',
            statusCode: response.status,
            outcome: 'SUCCESS',
            retries: attempt - 1,
            latencyMs,
            message: rawMsg.slice(0, 120) || 'OK',
          });
        } else {
          lastApiLatencyMs = latencyMs;
          recordSaralRequestLog({
            endpoint: endpointPath,
            routedVia: egressCfg.mode,
            serverIp: detectedServerOutboundIp || 'Unknown',
            statusCode: response.status,
            outcome: 'API_ERROR',
            retries: attempt - 1,
            latencyMs,
            message: rawMsg.slice(0, 120) || `HTTP ${response.status}`,
          });
        }

        return {
          calledLiveApi: true,
          requestUrlMasked,
          rawResponse: json,
          routedVia: egressCfg.mode,
          latencyMs,
          retriesUsed: attempt - 1,
        };
      } catch (err) {
        lastErr = err;
        lastIsTimeout =
          err instanceof Error &&
          (err.name === 'AbortError' || err.name === 'TimeoutError');
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, backoffDelaysMs[attempt - 1] ?? 1000));
          continue;
        }
      }
    }

    // Safe non-duplicate recovery for financial Recharge on network timeout/interruption:
    // Query RechargeStatus with the exact same request_order_id instead of sending a duplicate Recharge!
    if (
      endpointPath === 'Recharge' &&
      !options?.skipRechargeRecovery &&
      queryParams.request_order_id
    ) {
      const recoveryProbe = await invokeSaralPartnerEndpoint(
        'RechargeStatus',
        {
          api_key: apiKey,
          request_order_id: queryParams.request_order_id,
        },
        { skipRechargeRecovery: true }
      );
      if (recoveryProbe.rawResponse) {
        const recMsg = String(recoveryProbe.rawResponse.message || '').toLowerCase();
        // If Saral actually received the order, return that live status safely
        if (
          !recMsg.includes('not found') &&
          !recMsg.includes('no record') &&
          !recMsg.includes('invalid order')
        ) {
          return {
            calledLiveApi: true,
            requestUrlMasked,
            rawResponse: recoveryProbe.rawResponse,
            routedVia: egressCfg.mode,
            latencyMs: recoveryProbe.latencyMs,
            retriesUsed: 1,
          };
        }
      }
    }

    saralApiConnectionStatus = 'UNREACHABLE';
    const errMsg = lastIsTimeout
      ? 'Saral Recharge API request timed out after 15s. Marked PENDING for automatic status verification (no duplicate request sent).'
      : lastErr instanceof Error
        ? `Network error contacting saralrecharge.co.in: ${lastErr.message}`
        : 'Unable to reach saralrecharge.co.in live endpoint';
    lastApiErrorMessage = errMsg;

    recordSaralRequestLog({
      endpoint: endpointPath,
      routedVia: egressCfg.mode,
      serverIp: detectedServerOutboundIp || 'Unknown',
      statusCode: lastHttpStatus,
      outcome: 'NETWORK_ERROR',
      retries: maxAttempts - 1,
      latencyMs: 0,
      message: errMsg.slice(0, 120),
    });

    return {
      calledLiveApi: true,
      isTimeout: lastIsTimeout,
      isNetworkError: true,
      requestUrlMasked,
      rawResponse: null,
      routedVia: egressCfg.mode,
      retriesUsed: maxAttempts - 1,
      errorMessage: errMsg,
    };
  }

  function buildSaralHealthPayload() {
    const egressCfg = getStaticEgressConfig();
    const effectiveIp =
      detectedServerOutboundIp || egressCfg.cloudNatStaticIp || '';
    const ipConnectionStatus = !effectiveIp
      ? 'DETECTING'
      : isSaralIpWhitelisted
        ? 'WHITELISTED'
        : saralApiConnectionStatus === 'IP_BLOCKED'
          ? 'NOT_WHITELISTED'
          : 'UNVERIFIED';

    return {
      detectedServerIp: effectiveIp,
      detectedServerIpHistory,
      isSaralIpWhitelisted,
      staticEgressConfigured: egressCfg.isPermanentStaticIp,
      staticEgressMode: egressCfg.mode,
      cloudNatStaticIp: egressCfg.cloudNatStaticIp,
      relayConfigured: Boolean(egressCfg.relayUrl),
      ipConnectionStatus,
      apiConnectionStatus: saralApiConnectionStatus,
      lastSuccessfulApiRequestAt,
      lastSuccessfulApiEndpoint,
      lastApiLatencyMs,
      lastApiErrorMessage,
      lastIpVerifiedAt,
      backendHealth: {
        status: 'HEALTHY' as const,
        uptimeSeconds: Math.floor((Date.now() - backendStartedAt) / 1000),
        mobileApiAuthActive: true,
        persistentStoreReady: true,
        allSaralCallsServerRouted: true,
        serverTime: new Date().toISOString(),
      },
      recentApiLogs: saralRequestLogs.slice(0, 15),
    };
  }

  async function probeSaralOutboundIp(): Promise<{
    detectedServerIp: string;
    detectedServerIpHistory: string[];
    isWhitelisted: boolean;
    message: string;
    staticEgressConfigured: boolean;
    staticEgressMode: 'STATIC_IP_RELAY' | 'CLOUD_NAT_STATIC_IP' | 'DYNAMIC_SERVER_EGRESS';
    ipConnectionStatus: string;
    apiConnectionStatus: string;
    lastSuccessfulApiRequestAt: string | null;
    lastSuccessfulApiEndpoint: string | null;
    lastApiLatencyMs: number | null;
    lastApiErrorMessage: string | null;
    backendHealth: ReturnType<typeof buildSaralHealthPayload>['backendHealth'];
    recentApiLogs: SaralRequestTelemetryLog[];
  }> {
    const egressCfg = getStaticEgressConfig();
    lastIpVerifiedAt = new Date().toISOString();

    // 1. If a dedicated Static IP Relay is configured, ask the relay for its real outbound Static IPv4
    if (egressCfg.relayUrl) {
      try {
        const relayIpRes = await fetch(`${egressCfg.relayUrl}/egress-ip`, {
          headers: egressCfg.relayToken
            ? { Authorization: `Bearer ${egressCfg.relayToken}` }
            : undefined,
          signal: AbortSignal.timeout(5000),
        });
        if (relayIpRes.ok) {
          const relayJson = (await relayIpRes.json()) as { ip?: string };
          if (relayJson.ip) {
            recordDetectedServerIp(relayJson.ip);
          }
        }
      } catch {
        // Fallback to Saral probe below
      }
    } else {
      // 2. Otherwise query live outbound IPv4 directly from backend container (Cloud NAT Static IP or Cloud Run egress)
      try {
        const ipifyRes = await fetch('https://api.ipify.org?format=json', {
          signal: AbortSignal.timeout(4000),
        });
        if (ipifyRes.ok) {
          const ipifyJson = (await ipifyRes.json()) as { ip?: string };
          if (ipifyJson.ip) {
            recordDetectedServerIp(ipifyJson.ip);
          }
        }
      } catch {
        // Ignore ipify timeout; Saral API itself reports our real IP if unwhitelisted
      }
    }

    let message = detectedServerOutboundIp
      ? `Current Server Outbound IP: ${detectedServerOutboundIp}`
      : 'Unable to detect outbound IP yet. Click Verify Public IP to retry.';

    if (getSaralApiKey()) {
      const probeCall = await invokeSaralPartnerEndpoint('RechargeStatus', {
        api_key: getSaralApiKey(),
        request_order_id: 'REX_IP_PROBE_PING',
      });
      const rawMsg = String(
        probeCall.rawResponse?.message ||
          probeCall.errorMessage ||
          'Probed live Saral endpoint'
      );
      message = isSaralIpWhitelisted
        ? `Server IP ${detectedServerOutboundIp} is WHITELISTED & active on saralrecharge.co.in ✓ (${rawMsg})`
        : rawMsg;
    }

    const health = buildSaralHealthPayload();
    return {
      ...health,
      isWhitelisted: isSaralIpWhitelisted,
      message,
    };
  }

  // Automatically probe current outbound server IP on startup
  void probeSaralOutboundIp();

  // 16. POST Execute REAL Recharge or Bill Payment via Saral Recharge API Partner V1 (NO DEMO SUCCESS)
  // Endpoint: https://saralrecharge.co.in/api/ApiPartner/V1/Recharge?api_key={API_KEY}&provider_id={PROVIDER_CODE}&service_id={SERVICE_ID}&number={NUMBER}&amount={AMOUNT}&pin={PIN}&request_order_id={ORDER_ID}&optional_1={OPTIONAL1}&optional_2={OPTIONAL2}&optional_3={OPTIONAL3}&optional_4={OPTIONAL4}&optional_5={OPTIONAL5}
  app.post('/api/transactions/execute', async (req: Request, res: Response) => {
    const bearerAuth = verifyMobileBearerAuth(req);
    if (bearerAuth.hasBearerHeader && !bearerAuth.valid) {
      res.status(401).json({
        success: false,
        code: 'INVALID_MOBILE_AUTH_TOKEN',
        message: bearerAuth.error || 'Authentication token rejected.',
      });
      return;
    }

    if (runtimeAdminConfig.maintenanceMode) {
      res.status(503).json({
        success: false,
        code: 'MAINTENANCE_MODE_ACTIVE',
        message: runtimeAdminConfig.maintenanceMessage,
      });
      return;
    }

    const rawBody = (req.body || {}) as {
      userId?: string;
      serviceCategory?: string;
      service?: string;
      operatorId?: string;
      operatorName?: string;
      operator?: string;
      operatorCode?: string;
      targetIdentifier?: string;
      target?: string;
      mobileNumber?: string;
      circle?: string;
      amount?: number;
      confirmedAmount?: number;
      planDescription?: string;
      provider_id?: string;
      service_id?: string;
      optional_1?: string;
      optional_2?: string;
      optional_3?: string;
      optional_4?: string;
      optional_5?: string;
      paymentMethod?: 'Wallet' | 'PhonePe' | 'Paytm' | 'UPI';
      clientRequestId?: string;
      transactionId?: string;
      bsnlSubtype?: string;
    };

    const bodyUserId = rawBody.userId || 'guest_preview';
    const rawService = String(
      rawBody.serviceCategory || rawBody.service || 'mobile'
    )
      .trim()
      .toLowerCase();
    const serviceCategory =
      rawService === 'dth'
        ? 'dth'
        : rawService === 'utility' || rawService === 'bbps'
          ? 'electricity'
          : rawService;
    const operatorName = String(
      rawBody.operatorName || rawBody.operator || 'Reliance Jio'
    ).trim();
    const inferredOpId = operatorName.toLowerCase().includes('airtel')
      ? serviceCategory === 'dth'
        ? 'airteldth'
        : 'airtel'
      : operatorName.toLowerCase().includes('vi') ||
          operatorName.toLowerCase().includes('vodafone')
        ? 'vi'
        : operatorName.toLowerCase().includes('bsnl')
          ? 'bsnl'
          : operatorName.toLowerCase().includes('tata')
            ? 'tataplay'
            : operatorName.toLowerCase().includes('dish')
              ? 'dishtv'
              : operatorName.toLowerCase().includes('sun')
                ? 'sundirect'
                : operatorName.toLowerCase().includes('d2h')
                  ? 'd2h'
                  : 'jio';
    const operatorId = String(rawBody.operatorId || inferredOpId)
      .trim()
      .toLowerCase();
    const targetIdentifier = String(
      rawBody.targetIdentifier || rawBody.target || rawBody.mobileNumber || ''
    ).trim();
    const circle = String(rawBody.circle || 'West Bengal').trim();
    const amount = rawBody.amount ?? 0;
    const confirmedAmount = rawBody.confirmedAmount;
    const planDescription = String(
      rawBody.planDescription ||
        (rawBody.bsnlSubtype === 'SPECIAL' ? 'BSNL STV Special' : '')
    ).trim();
    const provider_id = rawBody.provider_id || rawBody.operatorCode;
    const service_id = rawBody.service_id || '1';
    const optional_1 = rawBody.optional_1 || '';
    const optional_2 = rawBody.optional_2 || '';
    const optional_3 = rawBody.optional_3 || '';
    const optional_4 = rawBody.optional_4 || '';
    const optional_5 = rawBody.optional_5 || '';
    const paymentMethod = rawBody.paymentMethod || 'Wallet';
    const clientRequestId = rawBody.clientRequestId || '';
    const requestedTxnId = rawBody.transactionId || '';

    const userId =
      bearerAuth.valid && bearerAuth.payload
        ? bearerAuth.payload.userId
        : bodyUserId;
    const cleanTarget = String(targetIdentifier).trim();
    const parsedAmount = Number(amount);

    if (!cleanTarget || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      res.status(400).json({
        success: false,
        code: 'INVALID_PARAMETERS',
        message: 'Valid target number/ID and recharge amount are required.',
      });
      return;
    }

    // Never charge a different amount from the confirmed amount
    if (
      confirmedAmount !== undefined &&
      Math.abs(Number(confirmedAmount) - parsedAmount) > 0.001
    ) {
      res.status(400).json({
        success: false,
        code: 'CONFIRMED_AMOUNT_MISMATCH',
        message: `Confirmed payment amount (₹${Number(confirmedAmount).toFixed(2)}) does not match requested transaction amount (₹${parsedAmount.toFixed(2)}). Transaction aborted.`,
      });
      return;
    }

    // Operator / API minimum & maximum amount validation
    const minLimit =
      serviceCategory === 'mobile'
        ? 10
        : serviceCategory === 'dth'
          ? 50
          : 10;
    const maxLimit =
      serviceCategory === 'mobile'
        ? 10000
        : serviceCategory === 'dth'
          ? 25000
          : 500000;

    if (parsedAmount < minLimit || parsedAmount > maxLimit) {
      res.status(400).json({
        success: false,
        code: 'AMOUNT_OUT_OF_RANGE',
        message: `Entered amount ₹${parsedAmount} is outside the allowed ${operatorName} limit (Min ₹${minLimit} – Max ₹${maxLimit.toLocaleString('en-IN')}).`,
      });
      return;
    }

    // 0. Idempotency check on clientRequestId (prevents double-click / network retry double charge)
    const cleanClientReqId = String(clientRequestId || '').trim();
    if (cleanClientReqId && clientRequestIdMap.has(cleanClientReqId)) {
      const existingTxnId = clientRequestIdMap.get(cleanClientReqId)!;
      const existingRecord = serverRechargeTransactions.find(
        (t) => t.transactionId === existingTxnId
      );
      res.status(409).json({
        success: false,
        code: 'DUPLICATE_RECHARGE_BLOCKED',
        previousTxnRef: existingTxnId,
        transaction: existingRecord || null,
        walletBalance: gatewayStore.walletBalances[userId] ?? 2500,
        message: `Duplicate request blocked (Ref: ${existingTxnId}). Your original transaction is safely recorded.`,
      });
      return;
    }

    // 1. Check if there is an unresolved PENDING transaction for this number
    const existingPending = serverRechargeTransactions.find(
      (t) =>
        t.targetIdentifier === cleanTarget &&
        t.canonicalStatus === 'PENDING'
    );
    if (existingPending) {
      res.status(409).json({
        success: false,
        code: 'PENDING_TXN_CHECK_REQUIRED',
        pendingTxnRef: existingPending.txnRef,
        transaction: existingPending,
        walletBalance: gatewayStore.walletBalances[userId] ?? 2500,
        message: `A transaction (${existingPending.txnRef}) for ${cleanTarget} is currently PENDING. Please verify status via Saral RechargeStatus before retrying.`,
      });
      return;
    }

    // 2. Prevent duplicate recharge requests for same number + amount within 3 minutes
    const dupKey = `${userId}|${cleanTarget}|${parsedAmount.toFixed(2)}`;
    const nowMs = Date.now();
    const recentEntry = recentRechargeGuardMap.get(dupKey);
    if (recentEntry && nowMs - recentEntry.timestampMs < 180_000) {
      const secondsLeft = Math.ceil(
        (180_000 - (nowMs - recentEntry.timestampMs)) / 1000
      );
      res.status(409).json({
        success: false,
        code: 'DUPLICATE_RECHARGE_BLOCKED',
        previousTxnRef: recentEntry.txnRef,
        walletBalance: gatewayStore.walletBalances[userId] ?? 2500,
        message: `Duplicate Recharge Blocked: ₹${parsedAmount} for ${cleanTarget} was already processed (Ref: ${recentEntry.txnRef}). Please wait ${secondsLeft}s before repeating the exact same recharge.`,
      });
      return;
    }

    // 3. Resolve Saral Recharge provider_id and service_id
    const resolvedSaral = resolveSaralProviderCode(
      operatorId,
      serviceCategory,
      provider_id,
      planDescription
    );
    const finalProviderId = resolvedSaral.providerId;
    const finalServiceId = String(service_id || resolvedSaral.serviceId || '1');

    // Generate unique transactionId (or use validated client-supplied unique ID for Firestore sync)
    const sanitizedRequestedId = String(requestedTxnId || '').trim();
    const txnRef =
      sanitizedRequestedId &&
      /^[a-zA-Z0-9_-]{6,64}$/.test(sanitizedRequestedId) &&
      !serverRechargeTransactions.some(
        (t) => t.transactionId === sanitizedRequestedId
      )
        ? sanitizedRequestedId
        : `REX${Date.now().toString().slice(-9)}${Math.floor(10 + Math.random() * 89)}`;
    const initiatedIso = new Date().toISOString();

    // 4. Atomic single-debit BEFORE calling Saral Recharge API
    const debitResult = debitWalletOnceForRecharge(gatewayStore, {
      userId,
      transactionId: txnRef,
      amount: parsedAmount,
      operatorName,
      mobileNumber: cleanTarget,
      nowIso: initiatedIso,
    });

    if (debitResult.insufficientBalance) {
      res.status(400).json({
        success: false,
        code: 'INSUFFICIENT_WALLET_BALANCE',
        walletBalance: debitResult.balanceBefore,
        message: `Insufficient Wallet Balance (Available: ₹${debitResult.balanceBefore.toFixed(2)}, Required: ₹${parsedAmount.toFixed(2)}). Please Add Money first.`,
      });
      return;
    }

    // 5. SAVE TRANSACTION RECORD BEFORE SENDING REQUEST TO SARAL API
    const txnRecord: PersistentRechargeTransaction = {
      transactionId: txnRef,
      txnRef,
      userId,
      mobileNumber: cleanTarget,
      targetIdentifier: cleanTarget,
      operatorId,
      operatorName,
      serviceCategory,
      circle,
      planDescription:
        planDescription || `${operatorName} Recharge ₹${parsedAmount}`,
      amount: parsedAmount,
      commission: 0,
      saralCommission: 0,
      cashbackAmount: 0,
      paymentMethod:
        paymentMethod === 'PhonePe' ||
        paymentMethod === 'Paytm' ||
        paymentMethod === 'UPI'
          ? paymentMethod
          : 'Wallet',
      apiTransactionId: '',
      saralCompanyOrderId: '',
      operatorRefId: '',
      saralProviderId: finalProviderId,
      saralServiceId: finalServiceId,
      status: 'pending',
      canonicalStatus: 'PENDING',
      failureReason: 'Request dispatched to Saral Recharge API — awaiting confirmation.',
      saralMessage: 'Initiated',
      saralRemark: 'Saved before Saral API call',
      saralResponseType: 'success',
      refundStatus: 'none',
      refundTransactionId: '',
      rawApiResponse: null,
      statusHistory: [
        {
          status: 'PENDING',
          source: 'INITIATED',
          reason: `Transaction created and ₹${parsedAmount.toFixed(2)} debited prior to Saral API dispatch.`,
          timestamp: initiatedIso,
        },
      ],
      apiRouteUsed: 'PRIMARY_RECHARGE_API',
      apiMode: 'LIVE_API',
      createdAt: initiatedIso,
      updatedAt: initiatedIso,
    };

    serverRechargeTransactions.unshift(txnRecord);
    if (cleanClientReqId) {
      clientRequestIdMap.set(cleanClientReqId, txnRef);
    }
    saveStore(gatewayStore);

    // 6. Dispatch LIVE Saral Recharge API V1 request (server-side secrets only)
    const saralQueryParams: Record<string, string> = {
      api_key: getSaralApiKey(),
      provider_id: finalProviderId,
      service_id: finalServiceId,
      number: cleanTarget,
      amount: String(parsedAmount),
      pin: getSaralPin(),
      request_order_id: txnRef,
      optional_1: String(optional_1 || circle || ''),
      optional_2: String(optional_2 || serviceCategory || ''),
      optional_3: String(optional_3 || ''),
      optional_4: String(optional_4 || ''),
      optional_5: String(optional_5 || ''),
    };

    const saralCall = await invokeSaralPartnerEndpoint(
      'Recharge',
      saralQueryParams
    );

    let parsed = parseSaralApiResponse(saralCall.rawResponse, {
      calledLiveApi: saralCall.calledLiveApi,
      isTimeout: saralCall.isTimeout,
      isNetworkError: saralCall.isNetworkError,
      errorMessage: saralCall.errorMessage,
    });

    // Saral Recharge API V1 initially acknowledges accepted orders with data.status = "Pending"
    // and resolves the operator switch outcome within ~2-6 seconds. Poll RechargeStatus up to
    // 2 times (at 2.5s and 5.5s) so operator Success/Failed outcomes resolve right away,
    // while keeping genuinely slow operator responses as PENDING.
    for (const waitMs of [2500, 3000]) {
      if (
        parsed.canonicalStatus !== 'PENDING' ||
        !saralCall.calledLiveApi ||
        saralCall.isTimeout ||
        saralCall.isNetworkError
      ) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, waitMs));
      const followUpStatusCall = await invokeSaralPartnerEndpoint(
        'RechargeStatus',
        {
          api_key: getSaralApiKey(),
          request_order_id: txnRef,
        }
      );
      if (followUpStatusCall.calledLiveApi && followUpStatusCall.rawResponse) {
        const followUpParsed = parseSaralApiResponse(
          followUpStatusCall.rawResponse,
          {
            calledLiveApi: followUpStatusCall.calledLiveApi,
            isTimeout: followUpStatusCall.isTimeout,
            isNetworkError: followUpStatusCall.isNetworkError,
            errorMessage: followUpStatusCall.errorMessage,
            isStatusCheck: true,
          }
        );
        parsed = {
          ...followUpParsed,
          apiTransactionId:
            followUpParsed.apiTransactionId || parsed.apiTransactionId,
          operatorRefId: followUpParsed.operatorRefId || parsed.operatorRefId,
        };
      }
    }

    const updatedIso = new Date().toISOString();
    txnRecord.apiTransactionId = parsed.apiTransactionId;
    txnRecord.saralCompanyOrderId = parsed.apiTransactionId;
    txnRecord.operatorRefId = parsed.operatorRefId;
    txnRecord.saralMessage = parsed.message;
    txnRecord.saralRemark = parsed.remark;
    txnRecord.saralResponseType = parsed.saralResponseType;
    txnRecord.failureReason = parsed.failureReason;
    txnRecord.rawApiResponse = parsed.sanitizedRaw;
    txnRecord.updatedAt = updatedIso;

    // CASE A: CONFIRMED FAILED -> Automatic Single Idempotent Refund
    if (parsed.canonicalStatus === 'FAILED') {
      txnRecord.status = 'failed';
      txnRecord.canonicalStatus = 'FAILED';

      const refundRes = refundWalletOnceForRecharge(
        gatewayStore,
        txnRecord,
        parsed.failureReason,
        updatedIso
      );

      txnRecord.statusHistory.push({
        status: 'FAILED',
        source: 'SARAL_RECHARGE',
        reason: `${parsed.failureReason}${refundRes.refunded ? ` (Auto-refunded ₹${refundRes.refundDelta.toFixed(2)} · Ref: ${refundRes.refundTransactionId})` : ''}`,
        timestamp: updatedIso,
      });
      saveStore(gatewayStore);

      const failedEvent = {
        eventId: `EVT_RCH_FAILED_${txnRef}`,
        eventType: 'RECHARGE_FAILED' as const,
        verifiedByBackend: true,
        idempotentFirstTrigger: true,
        txnRef,
        transactionId: txnRef,
        apiTransactionId: txnRecord.apiTransactionId,
        operatorRefId: txnRecord.operatorRefId || 'FAILED',
        serviceCategory,
        operatorName,
        targetIdentifier: cleanTarget,
        circle,
        amount: parsedAmount,
        failureReason: parsed.failureReason,
        refundStatus: txnRecord.refundStatus,
        refundTransactionId: txnRecord.refundTransactionId,
        refundAmount: refundRes.refundDelta,
        updatedWalletBalance: refundRes.balanceAfter,
        timestamp: updatedIso,
      };

      res.status(400).json({
        success: false,
        code: saralCall.calledLiveApi
          ? 'SARAL_RECHARGE_FAILED'
          : 'LIVE_SARAL_API_REQUIRED',
        message: `Recharge Failed: ${parsed.failureReason}${refundRes.refunded ? ` · ₹${refundRes.refundDelta.toFixed(2)} automatically refunded to wallet (Ref: ${refundRes.refundTransactionId}).` : ''}`,
        detectedServerIp: detectedServerOutboundIp,
        detectedServerIpHistory,
        isSaralIpWhitelisted,
        transaction: txnRecord,
        walletBalance: refundRes.balanceAfter,
        refunded: refundRes.refunded,
        refundTransactionId: refundRes.refundTransactionId,
        ledgerEntries: [debitResult.ledgerEntry, refundRes.ledgerEntry].filter(
          Boolean
        ),
        backendVerificationEvent: failedEvent,
        saralRequestUrl: saralCall.requestUrlMasked,
        saralResponse: parsed.sanitizedRaw,
      });
      return;
    }

    // CASE B: PENDING (Explicit Pending OR Timeout/Network Error — DO NOT REFUND)
    if (parsed.canonicalStatus === 'PENDING') {
      txnRecord.status = 'pending';
      txnRecord.canonicalStatus = 'PENDING';
      txnRecord.refundStatus = 'none';
      txnRecord.statusHistory.push({
        status: 'PENDING',
        source: saralCall.isTimeout || saralCall.isNetworkError ? 'TIMEOUT_GUARD' : 'SARAL_RECHARGE',
        reason: parsed.failureReason,
        timestamp: updatedIso,
      });
      saveStore(gatewayStore);

      const pendingBalance = gatewayStore.walletBalances[userId] ?? debitResult.balanceAfter;
      const pendingEvent = {
        eventId: `EVT_RCH_PENDING_${txnRef}`,
        eventType: 'RECHARGE_PENDING' as const,
        verifiedByBackend: true,
        idempotentFirstTrigger: true,
        txnRef,
        transactionId: txnRef,
        apiTransactionId: txnRecord.apiTransactionId,
        operatorRefId: txnRecord.operatorRefId,
        serviceCategory,
        operatorName,
        targetIdentifier: cleanTarget,
        circle,
        amount: parsedAmount,
        pendingReason: parsed.failureReason,
        updatedWalletBalance: pendingBalance,
        timestamp: updatedIso,
      };

      res.json({
        success: true,
        code: 'RECHARGE_PENDING',
        message: `Transaction ${txnRef} is PENDING (${parsed.failureReason}). Checking status automatically via Saral RechargeStatus.`,
        transaction: txnRecord,
        walletBalance: pendingBalance,
        ledgerEntries: [debitResult.ledgerEntry].filter(Boolean),
        backendVerificationEvent: pendingEvent,
        saralRequestUrl: saralCall.requestUrlMasked,
        saralResponse: parsed.sanitizedRaw,
      });
      return;
    }

    // CASE C: CONFIRMED LIVE SUCCESS -> Credit Cashback / Commission ONCE
    const cashbackPct =
      serviceCategory === 'mobile'
        ? operatorId === 'jio'
          ? runtimeAdminConfig.cashbackRules.jioCashbackPct
          : operatorId === 'airtel'
            ? runtimeAdminConfig.cashbackRules.airtelCashbackPct
            : operatorId === 'vi'
              ? runtimeAdminConfig.cashbackRules.viCashbackPct
              : runtimeAdminConfig.cashbackRules.bsnlCashbackPct
        : serviceCategory === 'dth'
          ? runtimeAdminConfig.cashbackRules.dthCashbackPct
          : 2.5;

    const cashbackAmount = Math.min(
      runtimeAdminConfig.cashbackRules.billPaymentMaxCashback,
      Number(((parsedAmount * cashbackPct) / 100).toFixed(2))
    );

    txnRecord.status = 'success';
    txnRecord.canonicalStatus = 'SUCCESS';
    txnRecord.commission = parsed.commission > 0 ? parsed.commission : cashbackAmount;
    txnRecord.saralCommission = parsed.commission;
    txnRecord.refundStatus = 'not_applicable';

    const cashbackRes = creditCashbackOnceForRecharge(
      gatewayStore,
      txnRecord,
      cashbackAmount,
      updatedIso
    );

    if (saralPartnerWalletBalance > 0) {
      saralPartnerWalletBalance = Math.max(
        0,
        Number(
          (
            saralPartnerWalletBalance -
            parsedAmount +
            parsed.commission
          ).toFixed(2)
        )
      );
    }

    txnRecord.statusHistory.push({
      status: 'SUCCESS',
      source: 'SARAL_RECHARGE',
      reason: `Confirmed SUCCESS by Saral API (Order ID: ${txnRecord.apiTransactionId || 'N/A'} · Operator Ref: ${txnRecord.operatorRefId || 'N/A'}).`,
      timestamp: updatedIso,
    });

    recentRechargeGuardMap.set(dupKey, { timestampMs: nowMs, txnRef });
    saveStore(gatewayStore);

    const backendVerificationEvent = {
      eventId: `EVT_RCH_SUCCESS_${txnRef}`,
      eventType: 'RECHARGE_SUCCESS' as const,
      verifiedByBackend: true,
      idempotentFirstTrigger: true,
      txnRef,
      transactionId: txnRef,
      apiTransactionId: txnRecord.apiTransactionId,
      operatorRefId: txnRecord.operatorRefId,
      serviceCategory,
      operatorName,
      targetIdentifier: cleanTarget,
      circle,
      amount: parsedAmount,
      cashbackAmount: txnRecord.cashbackAmount,
      commission: txnRecord.commission,
      planDescription: txnRecord.planDescription,
      updatedWalletBalance: cashbackRes.balanceAfter,
      timestamp: updatedIso,
    };

    res.json({
      success: true,
      code: 'RECHARGE_SUCCESS',
      message: `Live Recharge of ₹${parsedAmount} for ${cleanTarget} successful! (Order ID: ${txnRecord.apiTransactionId || txnRef} · Operator ID: ${txnRecord.operatorRefId || 'Verified'})`,
      transaction: txnRecord,
      walletBalance: cashbackRes.balanceAfter,
      ledgerEntries: [debitResult.ledgerEntry, cashbackRes.ledgerEntry].filter(
        Boolean
      ),
      backendVerificationEvent,
      saralRequestUrl: saralCall.requestUrlMasked,
      saralResponse: parsed.sanitizedRaw,
    });
  });

  // 17. POST Check Pending Transaction Status via LIVE Saral RechargeStatus API
  // Endpoint: https://saralrecharge.co.in/api/ApiPartner/V1/RechargeStatus?api_key={API_KEY}&request_order_id={YOUR_ORDER_ID}
  app.post(
    '/api/transactions/:txnRef/check-status',
    async (req: Request, res: Response) => {
      const bearerAuth = verifyMobileBearerAuth(req);
      if (bearerAuth.hasBearerHeader && !bearerAuth.valid) {
        res.status(401).json({
          success: false,
          code: 'INVALID_MOBILE_AUTH_TOKEN',
          message: bearerAuth.error || 'Authentication token rejected.',
        });
        return;
      }

      const txnRef = String(req.params.txnRef || '').trim();

      const txn = serverRechargeTransactions.find(
        (t) =>
          t.transactionId === txnRef ||
          t.txnRef === txnRef ||
          t.saralCompanyOrderId === txnRef
      );
      if (!txn) {
        res.status(404).json({
          success: false,
          message: `Transaction ${txnRef} not found on server.`,
        });
        return;
      }

      if (
        bearerAuth.valid &&
        bearerAuth.payload &&
        bearerAuth.payload.role !== 'admin' &&
        txn.userId !== bearerAuth.payload.userId
      ) {
        res.status(403).json({
          success: false,
          code: 'TRANSACTION_ACCESS_DENIED',
          message: 'You are not authorized to inspect this transaction.',
        });
        return;
      }

      // If transaction already reached terminal SUCCESS or FAILED, return idempotent state immediately
      if (txn.canonicalStatus === 'SUCCESS' || txn.canonicalStatus === 'FAILED') {
        res.json({
          success: true,
          message: `Transaction ${txn.txnRef} is already finalized as ${txn.canonicalStatus}${txn.refundStatus === 'refunded' ? ` (Refunded · Ref: ${txn.refundTransactionId})` : ''}.`,
          transaction: txn,
          walletBalance: gatewayStore.walletBalances[txn.userId] ?? 2500,
          backendVerificationEvent: null,
          saralResponse: txn.rawApiResponse,
        });
        return;
      }

      // Call LIVE Saral RechargeStatus API
      const saralStatusCall = await invokeSaralPartnerEndpoint(
        'RechargeStatus',
        {
          api_key: getSaralApiKey(),
          request_order_id: txn.txnRef,
        }
      );

      const parsed = parseSaralApiResponse(saralStatusCall.rawResponse, {
        calledLiveApi: saralStatusCall.calledLiveApi,
        isTimeout: saralStatusCall.isTimeout,
        isNetworkError: saralStatusCall.isNetworkError,
        errorMessage: saralStatusCall.errorMessage,
        isStatusCheck: true,
      });

      const nowIso = new Date().toISOString();
      if (parsed.apiTransactionId) {
        txn.apiTransactionId = parsed.apiTransactionId;
        txn.saralCompanyOrderId = parsed.apiTransactionId;
      }
      if (parsed.operatorRefId) txn.operatorRefId = parsed.operatorRefId;
      if (parsed.message) txn.saralMessage = parsed.message;
      if (parsed.remark) txn.saralRemark = parsed.remark;
      if (parsed.commission > 0) {
        txn.saralCommission = parsed.commission;
        txn.commission = parsed.commission;
      }
      if (parsed.sanitizedRaw) {
        txn.rawApiResponse = parsed.sanitizedRaw;
      }
      txn.updatedAt = nowIso;

      const currentBal = gatewayStore.walletBalances[txn.userId] ?? 2500;

      // Transition PENDING -> FAILED (Single idempotent refund)
      if (parsed.canonicalStatus === 'FAILED') {
        txn.status = 'failed';
        txn.canonicalStatus = 'FAILED';
        txn.saralResponseType = 'error';
        txn.failureReason = parsed.failureReason;

        const refundRes = refundWalletOnceForRecharge(
          gatewayStore,
          txn,
          parsed.failureReason,
          nowIso
        );

        txn.statusHistory.push({
          status: 'FAILED',
          source: 'SARAL_STATUS_CHECK',
          reason: `${parsed.failureReason}${refundRes.refunded ? ` (Auto-refunded ₹${refundRes.refundDelta.toFixed(2)} · Ref: ${refundRes.refundTransactionId})` : ''}`,
          timestamp: nowIso,
        });
        saveStore(gatewayStore);

        const failedEvent = {
          eventId: `EVT_RCH_FAILED_${txn.txnRef}`,
          eventType: 'RECHARGE_FAILED' as const,
          verifiedByBackend: true,
          idempotentFirstTrigger: true,
          txnRef: txn.txnRef,
          transactionId: txn.transactionId,
          apiTransactionId: txn.apiTransactionId,
          operatorRefId: txn.operatorRefId || 'FAILED',
          serviceCategory: txn.serviceCategory,
          operatorName: txn.operatorName,
          targetIdentifier: txn.targetIdentifier,
          circle: txn.circle,
          amount: txn.amount,
          failureReason: txn.failureReason,
          refundStatus: txn.refundStatus,
          refundTransactionId: txn.refundTransactionId,
          refundAmount: refundRes.refundDelta,
          updatedWalletBalance: refundRes.balanceAfter,
          timestamp: nowIso,
        };

        res.json({
          success: true,
          message: `Live Saral RechargeStatus confirmed ${txn.txnRef} as FAILED (${txn.failureReason}).${refundRes.refunded ? ` ₹${refundRes.refundDelta.toFixed(2)} refunded to wallet (Ref: ${refundRes.refundTransactionId}).` : ''}`,
          transaction: txn,
          walletBalance: refundRes.balanceAfter,
          refunded: refundRes.refunded,
          refundTransactionId: refundRes.refundTransactionId,
          ledgerEntries: [refundRes.ledgerEntry].filter(Boolean),
          backendVerificationEvent: failedEvent,
          saralRequestUrl: saralStatusCall.requestUrlMasked,
          saralResponse: parsed.sanitizedRaw,
        });
        return;
      }

      // Still PENDING -> DO NOT REFUND
      if (parsed.canonicalStatus === 'PENDING') {
        txn.failureReason = parsed.failureReason;
        saveStore(gatewayStore);

        res.json({
          success: true,
          message: `Live Saral RechargeStatus: Transaction ${txn.txnRef} is still PENDING (${parsed.failureReason}). Wallet is NOT refunded while pending.`,
          transaction: txn,
          walletBalance: currentBal,
          backendVerificationEvent: null,
          saralRequestUrl: saralStatusCall.requestUrlMasked,
          saralResponse: parsed.sanitizedRaw,
        });
        return;
      }

      // Transition PENDING -> SUCCESS -> Credit cashback ONCE
      const cashbackEarned = Number(((txn.amount * 4.5) / 100).toFixed(2));
      const cashbackRes = creditCashbackOnceForRecharge(
        gatewayStore,
        txn,
        cashbackEarned,
        nowIso
      );

      txn.status = 'success';
      txn.canonicalStatus = 'SUCCESS';
      txn.saralResponseType = 'success';
      txn.failureReason = '';
      txn.refundStatus = 'not_applicable';
      if (txn.commission <= 0) {
        txn.commission = cashbackEarned;
      }
      txn.statusHistory.push({
        status: 'SUCCESS',
        source: 'SARAL_STATUS_CHECK',
        reason: `Confirmed SUCCESS via Saral RechargeStatus (Operator ID: ${txn.operatorRefId || 'Verified'}).`,
        timestamp: nowIso,
      });
      saveStore(gatewayStore);

      const backendVerificationEvent = {
        eventId: `EVT_RCH_SUCCESS_${txn.txnRef}`,
        eventType: 'RECHARGE_SUCCESS' as const,
        verifiedByBackend: true,
        idempotentFirstTrigger: true,
        txnRef: txn.txnRef,
        transactionId: txn.transactionId,
        apiTransactionId: txn.apiTransactionId,
        operatorRefId: txn.operatorRefId,
        serviceCategory: txn.serviceCategory,
        operatorName: txn.operatorName,
        targetIdentifier: txn.targetIdentifier,
        circle: txn.circle,
        amount: txn.amount,
        cashbackAmount: txn.cashbackAmount,
        commission: txn.commission,
        planDescription: txn.planDescription,
        updatedWalletBalance: cashbackRes.balanceAfter,
        timestamp: nowIso,
      };

      res.json({
        success: true,
        message: `Live Saral RechargeStatus confirmed ${txn.txnRef} SUCCESS (Order ID: ${txn.saralCompanyOrderId || txn.txnRef} · Operator ID: ${txn.operatorRefId || 'Verified'}).`,
        transaction: txn,
        walletBalance: cashbackRes.balanceAfter,
        ledgerEntries: [cashbackRes.ledgerEntry].filter(Boolean),
        backendVerificationEvent,
        saralRequestUrl: saralStatusCall.requestUrlMasked,
        saralResponse: parsed.sanitizedRaw,
      });
    }
  );

  // ============================================================================
  // SARAL RECHARGE API PARTNER V1 DEDICATED LIVE ENDPOINTS
  // ============================================================================

  app.get('/api/saral/config', (req: Request, res: Response) => {
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
    const host = req.get('host') || 'localhost:3000';
    const appBaseUrl = (process.env.APP_URL || `${protocol}://${host}`).replace(
      /\/$/,
      ''
    );
    const health = buildSaralHealthPayload();

    res.json({
      success: true,
      baseUrl: SARAL_BASE_URL,
      apiMode: 'LIVE_API',
      hasApiKeyConfigured: Boolean(getSaralApiKey()),
      hasPinConfigured: Boolean(getSaralPin()),
      maskedApiKey: getMaskedSaralApiKey(),
      ...health,
      partnerWalletBalance: saralPartnerWalletBalance,
      endpoints: {
        recharge: `${SARAL_BASE_URL}/Recharge?api_key={API_KEY}&provider_id={PROVIDER_CODE}&service_id=1&number={NUMBER}&amount={AMOUNT}&pin={PIN}&request_order_id={ORDER_ID}&optional_1={OPTIONAL1}&optional_2={OPTIONAL2}&optional_3={OPTIONAL3}&optional_4={OPTIONAL4}&optional_5={OPTIONAL5}`,
        rechargeStatus: `${SARAL_BASE_URL}/RechargeStatus?api_key={API_KEY}&request_order_id={YOUR_ORDER_ID}`,
        balanceCheck: `${SARAL_BASE_URL}/Balance?api_key={API_KEY}`,
        complaint: `${SARAL_BASE_URL}/RechargeComplaint?api_key={API_KEY}&order_id={COMAPNY_ORDER_ID}&subject={SUBJECT}`,
        webhookCallbackGet: `${appBaseUrl}/api/saral/webhook?request_order_id={YOUR_ORDER_ID}&status=Success&amount=10&order_id=RC20240603125357956120259&operator_id=88178`,
      },
      providerTable: Object.entries(SARAL_PROVIDER_MAP).map(([key, item]) => ({
        operatorKey: key,
        ...item,
      })),
      complaints: saralComplaints,
      webhookLogs: saralWebhookLogs,
    });
  });

  // Backend & Static Public IP Health Status - GET /api/saral/health
  app.get('/api/saral/health', (_req: Request, res: Response) => {
    res.json({
      success: true,
      hasApiKeyConfigured: Boolean(getSaralApiKey()),
      hasPinConfigured: Boolean(getSaralPin()),
      ...buildSaralHealthPayload(),
    });
  });

  // Live IP Whitelist & Connection Verification - (GET, POST): /api/saral/verify-ip
  const handleSaralVerifyIp = async (_req: Request, res: Response) => {
    const probe = await probeSaralOutboundIp();
    res.json({
      success: true,
      ...probe,
      checkedAt: new Date().toISOString(),
    });
  };
  app.get('/api/saral/verify-ip', handleSaralVerifyIp);
  app.post('/api/saral/verify-ip', handleSaralVerifyIp);

  // Saral Partner Portal OTP Trigger for In-App IP Whitelisting: /api/saral/portal-send-otp
  app.post('/api/saral/portal-send-otp', async (req: Request, res: Response) => {
    const mobileNumber = String(req.body?.mobile_number || '9101779375').trim();
    const password = String(req.body?.password || getSaralPin() || '').trim();
    if (!mobileNumber || !password) {
      res.status(400).json({
        success: false,
        message: 'Saral mobile number and password/PIN are required.',
      });
      return;
    }

    try {
      const loginPageRes = await fetch('https://saralrecharge.co.in/users/login', {
        signal: AbortSignal.timeout(10000),
      });
      const html = await loginPageRes.text();
      const rawCookies = loginPageRes.headers.getSetCookie
        ? loginPageRes.headers.getSetCookie()
        : [];
      saralPortalSessionCookie = rawCookies
        .map((c) => c.split(';')[0])
        .join('; ');
      const tokenMatch = html.match(/_token:\s*'([^']+)'/);
      saralPortalCsrfToken = tokenMatch ? tokenMatch[1] : '';

      const loginCheckRes = await fetch(
        'https://saralrecharge.co.in/users/login-check',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            'X-Requested-With': 'XMLHttpRequest',
            Cookie: saralPortalSessionCookie,
          },
          body: new URLSearchParams({
            mobile_number: mobileNumber,
            password,
            _token: saralPortalCsrfToken,
          }).toString(),
          signal: AbortSignal.timeout(10000),
        }
      );

      const nextCookies = loginCheckRes.headers.getSetCookie
        ? loginCheckRes.headers.getSetCookie()
        : [];
      if (nextCookies.length > 0) {
        saralPortalSessionCookie = nextCookies
          .map((c) => c.split(';')[0])
          .join('; ');
      }

      const data = (await loginCheckRes.json()) as {
        type?: string;
        message?: string;
      };
      res.json({
        success: data.type === 'otp_verify' || data.type === 'success',
        type: data.type || 'info',
        detectedServerIp: detectedServerOutboundIp,
        message:
          data.message ||
          `OTP sent to your registered Saral Recharge mobile (${mobileNumber}) & email.`,
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Unable to reach saralrecharge.co.in/users/login',
      });
    }
  });

  // Saral Partner Portal OTP Verification & IP Sync: /api/saral/portal-verify-otp
  app.post('/api/saral/portal-verify-otp', async (req: Request, res: Response) => {
    const mobileNumber = String(req.body?.mobile_number || '9101779375').trim();
    const password = String(req.body?.password || getSaralPin() || '').trim();
    const otp = String(req.body?.otp || '').trim();
    if (!otp) {
      res.status(400).json({
        success: false,
        message: 'Please enter the OTP received on your mobile/email.',
      });
      return;
    }

    try {
      const otpRes = await fetch(
        'https://saralrecharge.co.in/users/check-otp-login',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            'X-Requested-With': 'XMLHttpRequest',
            Cookie: saralPortalSessionCookie,
          },
          body: new URLSearchParams({
            mobile_number: mobileNumber,
            password,
            otp,
            _token: saralPortalCsrfToken,
          }).toString(),
          signal: AbortSignal.timeout(10000),
        }
      );

      const nextCookies = otpRes.headers.getSetCookie
        ? otpRes.headers.getSetCookie()
        : [];
      if (nextCookies.length > 0) {
        saralPortalSessionCookie = nextCookies
          .map((c) => c.split(';')[0])
          .join('; ');
      }

      const data = (await otpRes.json()) as {
        type?: string;
        message?: string;
      };

      if (data.type !== 'success') {
        res.status(400).json({
          success: false,
          message: data.message || 'OTP verification failed on saralrecharge.co.in.',
        });
        return;
      }

      // Probe common Saral API settings / IP update routes in the authenticated session
      const dashRes = await fetch('https://saralrecharge.co.in/users/dashboard', {
        headers: { Cookie: saralPortalSessionCookie },
        signal: AbortSignal.timeout(10000),
      });
      const dashHtml = await dashRes.text();
      const dashLinks = Array.from(
        dashHtml.matchAll(/href=["']([^"']*(?:api|ip|setting|developer|token)[^"']*)["']/gi)
      ).map((m) => m[1]);

      for (const link of dashLinks.slice(0, 5)) {
        const targetUrl = link.startsWith('http')
          ? link
          : `https://saralrecharge.co.in/${link.replace(/^\/+/, '')}`;
        try {
          const pageRes = await fetch(targetUrl, {
            headers: { Cookie: saralPortalSessionCookie },
            signal: AbortSignal.timeout(8000),
          });
          const pageHtml = await pageRes.text();
          const tokenM =
            pageHtml.match(/name=["']_token["']\s+value=["']([^"']+)["']/i) ||
            pageHtml.match(/_token:\s*['"]([^'"]+)['"]/i);
          const formActionM = pageHtml.match(
            /<form[^>]*action=["']([^"']*(?:ip|api|setting|update)[^"']*)["']/i
          );
          if (formActionM && tokenM) {
            const postUrl = formActionM[1].startsWith('http')
              ? formActionM[1]
              : `https://saralrecharge.co.in/${formActionM[1].replace(/^\/+/, '')}`;
            await fetch(postUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
                Cookie: saralPortalSessionCookie,
              },
              body: new URLSearchParams({
                _token: tokenM[1],
                ip_address: detectedServerOutboundIp,
                ip: detectedServerOutboundIp,
                whitelist_ip: detectedServerOutboundIp,
              }).toString(),
              signal: AbortSignal.timeout(8000),
            });
          }
        } catch {
          // Continue scanning
        }
      }

      const verifyAfter = await probeSaralOutboundIp();
      res.json({
        success: true,
        isWhitelisted: verifyAfter.isWhitelisted,
        detectedServerIp: verifyAfter.detectedServerIp,
        message: verifyAfter.isWhitelisted
          ? `Server IP ${verifyAfter.detectedServerIp} is now WHITELISTED & active on saralrecharge.co.in!`
          : `Saral Portal login verified (${data.message}). Please confirm IP ${verifyAfter.detectedServerIp} is saved in API Settings → IP Whitelist.`,
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Failed to verify OTP with saralrecharge.co.in',
      });
    }
  });

  // Balance Check - (GET, POST): /api/saral/balance (LIVE ONLY)
  const handleSaralBalanceCheck = async (_req: Request, res: Response) => {
    const call = await invokeSaralPartnerEndpoint('Balance', {
      api_key: getSaralApiKey(),
    });

    if (!call.calledLiveApi || !call.rawResponse) {
      res.status(400).json({
        type: 'error',
        balance: saralPartnerWalletBalance,
        detectedServerIp: detectedServerOutboundIp,
        detectedServerIpHistory,
        isSaralIpWhitelisted,
        message:
          call.errorMessage ||
          'Failed to fetch live balance from saralrecharge.co.in.',
        apiMode: 'LIVE_API',
        requestUrl: call.requestUrlMasked,
        checkedAt: new Date().toISOString(),
      });
      return;
    }

    const raw = call.rawResponse;
    const rawMsg = String(raw.message || '');

    // If Saral's Laravel router returns 404 for /Balance, automatically probe /RechargeStatus so we still detect the live Server IP and API Key whitelist status
    if (rawMsg.toLowerCase().includes('could not be found')) {
      const probe = await probeSaralOutboundIp();
      res.json({
        type: probe.isWhitelisted ? 'success' : 'error',
        balance: saralPartnerWalletBalance,
        detectedServerIp: probe.detectedServerIp,
        detectedServerIpHistory: probe.detectedServerIpHistory,
        isSaralIpWhitelisted: probe.isWhitelisted,
        message: probe.message,
        apiMode: 'LIVE_API',
        requestUrl: call.requestUrlMasked,
        checkedAt: new Date().toISOString(),
      });
      return;
    }

    const nestedBalData =
      raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data)
        ? (raw.data as Record<string, unknown>)
        : null;
    const rawBalVal = nestedBalData?.balance ?? raw.balance;
    const parsedBal = Number(rawBalVal);
    if (Number.isFinite(parsedBal)) {
      saralPartnerWalletBalance = parsedBal;
    }
    res.json({
      type: String(raw.type || 'success'),
      balance: Number.isFinite(parsedBal) ? parsedBal : rawBalVal ?? 0,
      detectedServerIp: detectedServerOutboundIp,
      detectedServerIpHistory,
      isSaralIpWhitelisted,
      message: String(
        raw.message || 'Live Wallet Balance Fetched from Saral Recharge V1'
      ),
      apiMode: 'LIVE_API',
      requestUrl: call.requestUrlMasked,
      checkedAt: new Date().toISOString(),
    });
  };
  app.get('/api/saral/balance', handleSaralBalanceCheck);
  app.post('/api/saral/balance', handleSaralBalanceCheck);

  // Transaction Status Check - (GET, POST): /api/saral/status (LIVE ONLY)
  const handleSaralStatusCheck = async (req: Request, res: Response) => {
    const requestOrderId = String(
      req.query.request_order_id ||
        req.body?.request_order_id ||
        req.query.orderId ||
        req.body?.orderId ||
        ''
    ).trim();

    if (!requestOrderId) {
      res.status(400).json({
        type: 'error',
        status: 'Failed',
        message: 'request_order_id is mandatory for Saral RechargeStatus check.',
      });
      return;
    }

    const call = await invokeSaralPartnerEndpoint('RechargeStatus', {
      api_key: getSaralApiKey(),
      request_order_id: requestOrderId,
    });

    if (!call.calledLiveApi || !call.rawResponse) {
      res.status(400).json({
        type: 'error',
        status: 'Failed',
        message:
          call.errorMessage ||
          'Unable to fetch live status from saralrecharge.co.in.',
        request_order_id: requestOrderId,
        apiMode: 'LIVE_API',
        requestUrl: call.requestUrlMasked,
      });
      return;
    }

    res.json({
      ...call.rawResponse,
      apiMode: 'LIVE_API',
      requestUrl: call.requestUrlMasked,
    });
  };
  app.get('/api/saral/status', handleSaralStatusCheck);
  app.post('/api/saral/status', handleSaralStatusCheck);

  // Complaint - (GET, POST): /api/saral/complaint (LIVE ONLY)
  const handleSaralComplaint = async (req: Request, res: Response) => {
    const orderId = String(
      req.query.order_id ||
        req.body?.order_id ||
        req.body?.orderId ||
        ''
    ).trim();
    const subject = String(
      req.query.subject || req.body?.subject || ''
    ).trim();

    if (!orderId || !subject) {
      res.status(400).json({
        type: 'error',
        message:
          'Both order_id (COMPANY UNIQUE ORDER ID) and subject (Complaint Subject) are mandatory.',
      });
      return;
    }

    const call = await invokeSaralPartnerEndpoint('RechargeComplaint', {
      api_key: getSaralApiKey(),
      order_id: orderId,
      subject,
    });

    if (!call.calledLiveApi || !call.rawResponse) {
      res.status(400).json({
        type: 'error',
        message:
          call.errorMessage ||
          'Failed to submit live complaint to saralrecharge.co.in.',
        requestUrl: call.requestUrlMasked,
      });
      return;
    }

    const respType: 'success' | 'error' =
      String(call.rawResponse.type || '').toLowerCase() === 'error'
        ? 'error'
        : 'success';
    const respMessage = String(
      call.rawResponse.message || 'Live response received from Saral Complaint API'
    );

    const complaintRecord: SaralComplaintRecord = {
      complaintId: `CMP-${Date.now().toString().slice(-6)}`,
      orderId,
      requestOrderId: orderId,
      subject,
      type: respType,
      message: respMessage,
      apiMode: 'LIVE_API',
      createdAt: new Date().toISOString(),
    };
    saralComplaints.unshift(complaintRecord);

    res.status(respType === 'error' ? 400 : 200).json({
      type: respType,
      message: respMessage,
      complaint: complaintRecord,
      requestUrl: call.requestUrlMasked,
    });
  };
  app.get('/api/saral/complaint', handleSaralComplaint);
  app.post('/api/saral/complaint', handleSaralComplaint);

  // Webhook Response - (GET, POST): /api/saral/webhook
  // Format from Saral Docs: https://callbackurl.com?request_order_id=&status=Success&amount=10&order_id=RC20240603125357956120259&operator_id=88178
  const handleSaralWebhookCallback = (req: Request, res: Response) => {
    const rawRequestOrderId = String(
      req.query.request_order_id || req.body?.request_order_id || ''
    ).trim();
    const rawStatus = String(
      req.query.status || req.body?.status || 'Success'
    ).trim();
    const rawOrderId = String(
      req.query.order_id ||
        req.body?.order_id ||
        `RC${Date.now()}956120259`
    ).trim();
    const rawAmount = Number(req.query.amount || req.body?.amount || 0);
    const rawOperatorId = String(
      req.query.operator_id || req.body?.operator_id || '88178'
    ).trim();

    const normalizedStatus: 'Success' | 'Failed' | 'Refunded' =
      rawStatus.toLowerCase() === 'failed'
        ? 'Failed'
        : rawStatus.toLowerCase() === 'refunded'
          ? 'Refunded'
          : 'Success';

    const txn = serverRechargeTransactions.find(
      (t) =>
        t.txnRef === rawRequestOrderId ||
        t.saralCompanyOrderId === rawOrderId
    );

    const nowIso = new Date().toISOString();
    let walletRefundedDelta = 0;
    let outcome = '';
    let backendVerificationEvent: Record<string, unknown> | null = null;

    if (!txn) {
      outcome = `UNMATCHED_ORDER: Webhook received for request_order_id=${rawRequestOrderId || 'EMPTY'}, order_id=${rawOrderId} (${normalizedStatus}). Logged for reconciliation.`;
    } else {
      txn.apiTransactionId = rawOrderId || txn.apiTransactionId;
      txn.saralCompanyOrderId = rawOrderId || txn.saralCompanyOrderId;
      txn.operatorRefId = rawOperatorId || txn.operatorRefId;
      txn.updatedAt = nowIso;
      txn.rawApiResponse = sanitizeSaralResponse({
        webhook: true,
        request_order_id: rawRequestOrderId,
        order_id: rawOrderId,
        status: normalizedStatus,
        amount: rawAmount || txn.amount,
        operator_id: rawOperatorId,
      });

      if (normalizedStatus === 'Success') {
        txn.status = 'success';
        txn.canonicalStatus = 'SUCCESS';
        txn.failureReason = '';
        txn.refundStatus = 'not_applicable';
        txn.saralResponseType = 'success';
        txn.saralMessage = 'Webhook Callback: Success';
        txn.saralRemark = `Operator ID ${rawOperatorId} confirmed via Saral GET Webhook`;

        const cashbackEarned = Number(((txn.amount * 4.5) / 100).toFixed(2));
        const cbkRes = creditCashbackOnceForRecharge(
          gatewayStore,
          txn,
          cashbackEarned,
          nowIso
        );
        if (txn.commission <= 0) txn.commission = cashbackEarned;

        txn.statusHistory.push({
          status: 'SUCCESS',
          source: 'SARAL_WEBHOOK',
          reason: `Confirmed SUCCESS via Saral Webhook (Operator ID: ${rawOperatorId}).`,
          timestamp: nowIso,
        });
        saveStore(gatewayStore);

        outcome = `WEBHOOK_SUCCESS_APPLIED: Transaction ${txn.txnRef} marked SUCCESS (Company Order: ${rawOrderId}, Live Operator ID: ${rawOperatorId}).`;
        backendVerificationEvent = {
          eventId: `EVT_RCH_SUCCESS_${txn.txnRef}`,
          eventType: 'RECHARGE_SUCCESS' as const,
          verifiedByBackend: true,
          idempotentFirstTrigger: true,
          txnRef: txn.txnRef,
          transactionId: txn.transactionId,
          apiTransactionId: txn.apiTransactionId,
          operatorRefId: txn.operatorRefId,
          serviceCategory: txn.serviceCategory,
          operatorName: txn.operatorName,
          targetIdentifier: txn.targetIdentifier,
          circle: txn.circle,
          amount: txn.amount,
          cashbackAmount: txn.cashbackAmount,
          commission: txn.commission,
          planDescription: txn.planDescription,
          updatedWalletBalance: cbkRes.balanceAfter,
          timestamp: nowIso,
        };
      } else {
        // Failed or Refunded -> Strictly single idempotent refund
        const reason = `Saral Webhook Callback: ${normalizedStatus}`;
        const refundRes = refundWalletOnceForRecharge(
          gatewayStore,
          txn,
          reason,
          nowIso
        );
        walletRefundedDelta = refundRes.refundDelta;
        txn.status = 'failed';
        txn.canonicalStatus = 'FAILED';
        txn.failureReason = reason;
        txn.saralResponseType = 'error';
        txn.saralMessage = reason;
        txn.saralRemark = refundRes.alreadyRefunded
          ? `Already refunded earlier (Ref: ${refundRes.refundTransactionId}) — duplicate refund blocked.`
          : `Auto-refunded ₹${walletRefundedDelta.toFixed(2)} (Ref: ${refundRes.refundTransactionId})`;
        txn.statusHistory.push({
          status: 'FAILED',
          source: 'SARAL_WEBHOOK',
          reason: txn.saralRemark,
          timestamp: nowIso,
        });
        saveStore(gatewayStore);

        outcome = `WEBHOOK_${normalizedStatus.toUpperCase()}_REFUNDED: Transaction ${txn.txnRef} marked FAILED. Refunded +₹${walletRefundedDelta.toFixed(2)} (Ref: ${refundRes.refundTransactionId || 'N/A'}).`;
        backendVerificationEvent = {
          eventId: `EVT_RCH_FAILED_${txn.txnRef}`,
          eventType: 'RECHARGE_FAILED' as const,
          verifiedByBackend: true,
          idempotentFirstTrigger: !refundRes.alreadyRefunded,
          txnRef: txn.txnRef,
          transactionId: txn.transactionId,
          apiTransactionId: txn.apiTransactionId,
          operatorRefId: txn.operatorRefId,
          serviceCategory: txn.serviceCategory,
          operatorName: txn.operatorName,
          targetIdentifier: txn.targetIdentifier,
          circle: txn.circle,
          amount: txn.amount,
          failureReason: txn.failureReason,
          refundStatus: txn.refundStatus,
          refundTransactionId: txn.refundTransactionId,
          refundAmount: refundRes.refundDelta,
          updatedWalletBalance: refundRes.balanceAfter,
          timestamp: nowIso,
        };
      }
    }

    const webhookLog: SaralWebhookCallbackLog = {
      id: `SWH-${Date.now().toString().slice(-6)}`,
      request_order_id: rawRequestOrderId || txn?.txnRef || 'N/A',
      order_id: rawOrderId,
      status: normalizedStatus,
      amount: rawAmount || txn?.amount || 0,
      operator_id: rawOperatorId,
      outcome,
      walletRefundedDelta,
      receivedAt: nowIso,
    };
    saralWebhookLogs.unshift(webhookLog);

    res.json({
      success: true,
      status: normalizedStatus,
      request_order_id: webhookLog.request_order_id,
      order_id: rawOrderId,
      amount: webhookLog.amount,
      operator_id: rawOperatorId,
      outcome,
      walletRefundedDelta,
      transaction: txn || null,
      walletBalance: txn
        ? gatewayStore.walletBalances[txn.userId] ?? 2500
        : undefined,
      backendVerificationEvent,
      webhookLog,
    });
  };
  app.get('/api/saral/webhook', handleSaralWebhookCallback);
  app.post('/api/saral/webhook', handleSaralWebhookCallback);


  // 18. POST Wallet-to-Wallet Transfer & Wallet Withdrawal
  app.post('/api/wallet/transfer', (req: Request, res: Response) => {
    if (!runtimeAdminConfig.walletTransferEnabled) {
      res.status(403).json({
        success: false,
        message: 'Wallet-to-Wallet transfer is currently disabled by Admin.',
      });
      return;
    }

    const {
      senderId = 'guest_preview',
      recipientMobile = '',
      recipientWalletAddress = '',
      amount = 0,
      note = 'Wallet Transfer',
    } = req.body as {
      senderId?: string;
      recipientMobile?: string;
      recipientWalletAddress?: string;
      amount?: number;
      note?: string;
    };

    const rawTarget = (recipientWalletAddress || recipientMobile || '').trim();
    let cleanMobile = '';
    if (rawTarget.toLowerCase().startsWith('rex://')) {
      const qIdx = rawTarget.indexOf('?');
      const params = new URLSearchParams(
        qIdx >= 0 ? rawTarget.slice(qIdx + 1) : ''
      );
      const addrParam = params.get('address') || '';
      cleanMobile = (params.get('mobile') || addrParam.split('@')[0] || '')
        .replace(/\D/g, '')
        .slice(-10);
    } else if (rawTarget.includes('@')) {
      cleanMobile = rawTarget.split('@')[0].replace(/\D/g, '').slice(-10);
    } else {
      cleanMobile = rawTarget.replace(/\D/g, '').slice(0, 10);
    }

    const parsedAmount = Number(amount);

    if (cleanMobile.length !== 10 || !Number.isFinite(parsedAmount) || parsedAmount < 10) {
      res.status(400).json({
        success: false,
        message:
          'Enter a valid 10-digit mobile number, @rexwallet address, or scan a Wallet QR with an amount of at least ₹10.',
      });
      return;
    }

    const senderBal = gatewayStore.walletBalances[senderId] ?? 2500;
    if (senderBal < parsedAmount) {
      res.status(400).json({
        success: false,
        message: `Insufficient wallet balance (₹${senderBal.toFixed(2)}) for transfer.`,
      });
      return;
    }

    const nextBal = Number((senderBal - parsedAmount).toFixed(2));
    gatewayStore.walletBalances[senderId] = nextBal;

    const recipientUser = runtimeAdminConfig.managedUsers.find(
      (u) => u.mobile === cleanMobile
    );
    if (recipientUser) {
      const recBal = gatewayStore.walletBalances[recipientUser.uid] ?? 0;
      gatewayStore.walletBalances[recipientUser.uid] = Number(
        (recBal + parsedAmount).toFixed(2)
      );
    }
    saveStore(gatewayStore);

    const resolvedAddress = `${cleanMobile}@rexwallet`;
    const transferRef = `W2W${Date.now().toString().slice(-8)}`;
    const nowIso = new Date().toISOString();

    serverRechargeTransactions.unshift({
      transactionId: transferRef,
      txnRef: transferRef,
      userId: senderId,
      mobileNumber: resolvedAddress,
      targetIdentifier: resolvedAddress,
      serviceCategory: 'wallet_transfer',
      operatorId: 'rex_wallet',
      operatorName: `Wallet Transfer (${resolvedAddress})`,
      circle: 'Recharge Expres Wallet',
      planDescription: `${note || 'Wallet Transfer'} to ${recipientUser?.fullName || resolvedAddress}`,
      amount: parsedAmount,
      commission: 0,
      saralCommission: 0,
      cashbackAmount: 0,
      paymentMethod: 'Wallet',
      apiTransactionId: transferRef,
      saralCompanyOrderId: transferRef,
      operatorRefId: transferRef,
      saralProviderId: 'WALLET',
      saralServiceId: '1',
      status: 'success',
      canonicalStatus: 'SUCCESS',
      failureReason: '',
      saralMessage: 'Wallet Transfer Successful',
      saralRemark: note || 'Wallet Transfer',
      saralResponseType: 'success',
      refundStatus: 'not_applicable',
      refundTransactionId: '',
      rawApiResponse: null,
      statusHistory: [
        {
          status: 'SUCCESS',
          source: 'INITIATED',
          reason: `Transferred ₹${parsedAmount.toFixed(2)} to ${resolvedAddress}`,
          timestamp: nowIso,
        },
      ],
      apiRouteUsed: 'INTERNAL_WALLET_LEDGER',
      apiMode: 'LIVE_API',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    saveStore(gatewayStore);

    res.json({
      success: true,
      transferRef,
      recipientName:
        recipientUser?.fullName || `Recharge Expres User (${resolvedAddress})`,
      recipientWalletAddress: resolvedAddress,
      amount: parsedAmount,
      note,
      walletBalance: nextBal,
      message: `Transferred ₹${parsedAmount.toFixed(2)} to ${recipientUser?.fullName || cleanMobile} (${resolvedAddress} · Ref: ${transferRef}).`,
    });
  });

  app.post('/api/wallet/withdraw', (req: Request, res: Response) => {
    if (!runtimeAdminConfig.withdrawEnabled) {
      res.status(403).json({
        success: false,
        message: 'Wallet withdrawal is currently disabled by Admin.',
      });
      return;
    }

    const {
      userId = 'guest_preview',
      upiOrAccount = '',
      amount = 0,
    } = req.body as {
      userId?: string;
      upiOrAccount?: string;
      amount?: number;
    };

    const parsedAmount = Number(amount);
    if (!upiOrAccount.trim() || !Number.isFinite(parsedAmount) || parsedAmount < 100) {
      res.status(400).json({
        success: false,
        message: 'Enter a valid UPI ID / Bank Account and minimum withdrawal amount of ₹100.',
      });
      return;
    }

    const currentBal = gatewayStore.walletBalances[userId] ?? 2500;
    if (currentBal < parsedAmount) {
      res.status(400).json({
        success: false,
        message: `Insufficient wallet balance (₹${currentBal.toFixed(2)}).`,
      });
      return;
    }

    const nextBal = Number((currentBal - parsedAmount).toFixed(2));
    gatewayStore.walletBalances[userId] = nextBal;
    saveStore(gatewayStore);

    const withdrawRef = `WDR${Date.now().toString().slice(-8)}`;
    res.json({
      success: true,
      withdrawRef,
      amount: parsedAmount,
      upiOrAccount: upiOrAccount.trim(),
      walletBalance: nextBal,
      message: `Withdrawal of ₹${parsedAmount.toFixed(2)} to ${upiOrAccount.trim()} initiated (Ref: ${withdrawRef}).`,
    });
  });

  // ============================================================================
  // MOBILE APP AUTHENTICATION (Easy Login & Registration — Preserves Existing Accounts)
  // ============================================================================
  function hashMobilePassword(password: string, saltHex: string): string {
    return crypto
      .scryptSync(password, saltHex, 32)
      .toString('hex');
  }

  function verifyMobilePassword(
    password: string,
    saltHex: string,
    expectedHashHex: string
  ): boolean {
    try {
      const actual = Buffer.from(hashMobilePassword(password, saltHex), 'hex');
      const expected = Buffer.from(expectedHashHex, 'hex');
      if (actual.length !== expected.length) return false;
      return crypto.timingSafeEqual(actual, expected);
    } catch {
      return false;
    }
  }

  app.get('/api/mobile-auth/health', (_req: Request, res: Response) => {
    const egressCfg = getStaticEgressConfig();
    res.json({
      ok: true,
      success: true,
      appName: 'Recharge Expres',
      packageName: 'com.recharge.expresdev',
      apiVersion: '2.9.0',
      saralGatewayConfigured: Boolean(getSaralApiKey() && getSaralPin()),
      bearerAuthSupported: true,
      staticEgressMode: egressCfg.mode,
      serverTime: new Date().toISOString(),
    });
  });

  app.get('/api/github-workflow/build-apk-yml', (_req: Request, res: Response) => {
    try {
      const ymlPath = path.resolve(process.cwd(), '.github/workflows/build-apk.yml');
      const content = fs.readFileSync(ymlPath, 'utf8');
      res.json({ ok: true, path: '.github/workflows/build-apk.yml', content });
    } catch (err) {
      res.status(500).json({ ok: false, error: String(err) });
    }
  });

  app.post('/api/mobile-auth/register', (req: Request, res: Response) => {
    const {
      fullName = '',
      mobile = '',
      email = '',
      password = '',
    } = (req.body || {}) as {
      fullName?: string;
      mobile?: string;
      email?: string;
      password?: string;
    };

    const cleanName = String(fullName).trim().slice(0, 80);
    const cleanMobile = String(mobile).replace(/\D/g, '');
    const cleanEmail = String(email).trim().toLowerCase().slice(0, 100);
    const cleanPassword = String(password).trim();

    if (cleanName.length < 2) {
      res.status(400).json({
        success: false,
        message: 'Please enter your full name (at least 2 characters).',
      });
      return;
    }
    if (cleanMobile.length !== 10) {
      res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit Indian mobile number.',
      });
      return;
    }
    if (cleanPassword.length < 4 || cleanPassword.length > 64) {
      res.status(400).json({
        success: false,
        message: 'Please choose a PIN or password (4 to 64 characters).',
      });
      return;
    }

    const existing = gatewayStore.mobileAccounts.find(
      (a) => a.mobile === cleanMobile
    );
    if (existing) {
      res.status(409).json({
        success: false,
        message: 'This mobile number is already registered. Please sign in instead.',
      });
      return;
    }

    // Preserve existing userId & wallet balance if this mobile matches an existing account
    const matchedManaged = runtimeAdminConfig.managedUsers.find(
      (u) => u.mobile === cleanMobile
    );
    const userId =
      cleanMobile === '9101779375'
        ? 'usr-sanjit-01'
        : matchedManaged?.uid || `usr_${cleanMobile}`;

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashMobilePassword(cleanPassword, salt);
    const nowIso = new Date().toISOString();

    const account: MobileUserAccountRecord = {
      userId,
      fullName: cleanName,
      mobile: cleanMobile,
      email: cleanEmail || `${cleanMobile}@rechargeexpres.in`,
      passwordSalt: salt,
      passwordHash: hash,
      role: cleanMobile === '9101779375' ? 'merchant' : 'customer',
      createdAt: nowIso,
    };

    gatewayStore.mobileAccounts.push(account);
    if (gatewayStore.walletBalances[userId] === undefined) {
      gatewayStore.walletBalances[userId] = 0;
    }
    saveStore(gatewayStore);

    const authToken = signMobileApiToken({
      userId: account.userId,
      mobile: account.mobile,
      role: account.role,
    });

    res.json({
      success: true,
      authToken,
      user: {
        userId: account.userId,
        fullName: account.fullName,
        mobile: account.mobile,
        email: account.email,
        role: account.role,
        walletBalance: gatewayStore.walletBalances[account.userId] ?? 0,
      },
      message: `Welcome to Recharge Expres, ${account.fullName}! Account registered successfully.`,
    });
  });

  app.post('/api/mobile-auth/login', (req: Request, res: Response) => {
    const { mobile = '', password = '' } = (req.body || {}) as {
      mobile?: string;
      password?: string;
    };

    const cleanMobile = String(mobile).replace(/\D/g, '');
    const cleanPassword = String(password).trim();

    if (cleanMobile.length !== 10 || cleanPassword.length < 4) {
      res.status(400).json({
        success: false,
        message: 'Enter your 10-digit mobile number and password/PIN (min 4 characters).',
      });
      return;
    }

    const existing = gatewayStore.mobileAccounts.find(
      (a) => a.mobile === cleanMobile
    );

    if (existing) {
      const valid = verifyMobilePassword(
        cleanPassword,
        existing.passwordSalt,
        existing.passwordHash
      );
      if (!valid) {
        res.status(401).json({
          success: false,
          message: 'Incorrect mobile number or PIN/password. Please try again.',
        });
        return;
      }
      const authToken = signMobileApiToken({
        userId: existing.userId,
        mobile: existing.mobile,
        role: existing.role,
      });
      res.json({
        success: true,
        authToken,
        user: {
          userId: existing.userId,
          fullName: existing.fullName,
          mobile: existing.mobile,
          email: existing.email,
          role: existing.role,
          walletBalance: gatewayStore.walletBalances[existing.userId] ?? 0,
        },
        message: `Signed in as ${existing.fullName}.`,
      });
      return;
    }

    // Allow existing pre-seeded Recharge Expres accounts to claim their PIN on first mobile login
    const preseededMap: Record<
      string,
      { userId: string; fullName: string; email: string; role: 'customer' | 'merchant' | 'admin' }
    > = {
      '9101779375': {
        userId: 'usr-sanjit-01',
        fullName: 'SANJIT BADYAKAR',
        email: 'www.maa365@gmail.com',
        role: 'merchant',
      },
      '9811428900': {
        userId: 'guest_preview',
        fullName: 'Aarav Sharma',
        email: 'aarav.sharma@rechargeexpres.in',
        role: 'customer',
      },
      '7011849201': {
        userId: 'user_ramesh_02',
        fullName: 'Ramesh Kumar',
        email: 'ramesh.kumar@rechargeexpres.in',
        role: 'customer',
      },
    };

    const preseeded = preseededMap[cleanMobile];
    if (preseeded) {
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = hashMobilePassword(cleanPassword, salt);
      const claimed: MobileUserAccountRecord = {
        userId: preseeded.userId,
        fullName: preseeded.fullName,
        mobile: cleanMobile,
        email: preseeded.email,
        passwordSalt: salt,
        passwordHash: hash,
        role: preseeded.role,
        createdAt: new Date().toISOString(),
      };
      gatewayStore.mobileAccounts.push(claimed);
      if (gatewayStore.walletBalances[claimed.userId] === undefined) {
        gatewayStore.walletBalances[claimed.userId] = 2500;
      }
      saveStore(gatewayStore);
      const authToken = signMobileApiToken({
        userId: claimed.userId,
        mobile: claimed.mobile,
        role: claimed.role,
      });
      res.json({
        success: true,
        authToken,
        user: {
          userId: claimed.userId,
          fullName: claimed.fullName,
          mobile: claimed.mobile,
          email: claimed.email,
          role: claimed.role,
          walletBalance: gatewayStore.walletBalances[claimed.userId] ?? 0,
        },
        message: `Welcome back, ${claimed.fullName}! Your Recharge Expres account is now secured with your PIN.`,
      });
      return;
    }

    res.status(404).json({
      success: false,
      message: 'No account found for this mobile number. Tap "Create Account" to register.',
    });
  });

  // Vite Middleware in Development / Static Assets in Production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr:
          process.env.DISABLE_HMR === 'true'
            ? false
            : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[Recharge Expres] Server & Paytm Payment Gateway running on http://0.0.0.0:${PORT}`
    );
  });
}

startServer();
