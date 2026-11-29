/**
 * Public Frontend Metadata & Type Definitions for Paytm Payment Gateway
 *
 * SECURITY RULE:
 * Raw PAYTM_MID and PAYTM_MERCHANT_KEY are stored strictly on the Node/Express
 * backend (server.ts) and never placed in frontend source code.
 */
export type PaytmEnvironmentMode = 'SANDBOX' | 'PRODUCTION';
export type PaytmOrderStatus =
  | 'PENDING'
  | 'TXN_SUCCESS'
  | 'TXN_FAILURE'
  | 'REFUNDED';

export interface PaytmPublicGatewayConfig {
  merchantName: string;
  maskedMid: string;
  upiId: string;
  qrImagePath: string;
  environment: PaytmEnvironmentMode;
  websiteName: string;
  gatewayHost: string;
  initiateTxnUrl: string;
  orderStatusUrl: string;
  refundUrl: string;
  webhookUrl: string;
  callbackUrl: string;
  credentialsProtectedOnBackend: boolean;
}

export const INITIAL_PUBLIC_PAYTM_CONFIG: PaytmPublicGatewayConfig = {
  merchantName: 'SANJIT BADYAKAR',
  maskedMid: 'YrwUXm••••••••2335',
  upiId: 'paytmqr6c05fz@ptys',
  qrImagePath: '/assets/aistudio/SANJIT_BADYAKAR_5e552307.jpg',
  environment: 'PRODUCTION',
  websiteName: 'WEBSTAGING',
  gatewayHost: 'https://securegw.paytm.in',
  initiateTxnUrl: 'https://securegw.paytm.in/theia/api/v1/initiateTransaction',
  orderStatusUrl: 'https://securegw.paytm.in/v3/order/status',
  refundUrl: 'https://securegw.paytm.in/refund/apply',
  webhookUrl: '/api/paytm/webhook',
  callbackUrl: '/api/paytm/callback',
  credentialsProtectedOnBackend: true,
};

export interface PaytmOrderItem {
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

export interface PaytmWebhookLogItem {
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

export interface PaytmRefundItem {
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

export interface PaytmDiagnosticStep {
  step: string;
  passed: boolean;
  detail: string;
}

export interface PaytmDiagnosticResult {
  success: boolean;
  allPassed: boolean;
  testedAt: string;
  environment: PaytmEnvironmentMode;
  steps: PaytmDiagnosticStep[];
}

export function buildPaytmUpiIntentUri(
  upiId: string,
  merchantName: string,
  amount: number,
  orderId: string
): string {
  const cleanAmt = Math.max(10, Number(amount) || 100).toFixed(2);
  const pa = encodeURIComponent(upiId);
  const pn = encodeURIComponent(merchantName);
  const tn = encodeURIComponent(`Recharge Expres ${orderId}`);
  const tr = encodeURIComponent(orderId);
  return `upi://pay?pa=${pa}&pn=${pn}&am=${cleanAmt}&cu=INR&tn=${tn}&tr=${tr}`;
}
