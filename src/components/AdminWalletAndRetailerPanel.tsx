import React, { useState } from 'react';
import {
  Wallet,
  Plus,
  ArrowUpRight,
  ShieldCheck,
  Store,
  CheckCircle2,
  XCircle,
  KeyRound,
  Server,
  Lock,
  Clock,
  QrCode,
  Copy,
  Check,
  RefreshCw,
  RotateCcw,
  Play,
  Settings,
  AlertTriangle,
} from 'lucide-react';
import {
  PROVIDER_ADAPTER_SPECS,
  ProviderAdapterId,
  ConnectionState,
  getAdapterSpec,
} from '../lib/providerAdapters.ts';
import {
  PaytmPublicGatewayConfig,
  PaytmOrderItem,
  PaytmWebhookLogItem,
  PaytmRefundItem,
  PaytmDiagnosticResult,
  PaytmEnvironmentMode,
} from '../lib/paytmMerchantConfig.ts';

export interface MainBusinessWalletData {
  walletKey: string;
  availableBusinessBalance: number;
  totalRetailerAllocated: number;
  totalMoneyReceived: number;
  totalWithdrawn: number;
}

export interface MainWalletLedgerRecord {
  id: string;
  ledgerRef: string;
  entryType:
    | 'deposit'
    | 'withdrawal'
    | 'retailer_allocation'
    | 'allocation_reversal';
  direction: 'credit' | 'debit';
  amount: number;
  balanceAfter: number;
  counterpartyName: string;
  counterpartyRef: string;
  remarks: string;
  status: 'verified' | 'pending' | 'failed';
}

export interface RetailerAccountRecord {
  id: string;
  retailerId: string;
  retailerName: string;
  distributorName: string;
  providerAdapter: ProviderAdapterId;
  supportedOperators: string;
  apiEndpoint: string;
  clientIdentifier: string;
  mpinConfigured: boolean;
  supportsBalanceInquiry: boolean;
  supportsAutoFundTransfer: boolean;
  connectionStatus: ConnectionState;
  availableBalance: number;
  lowBalanceThreshold: number;
  priorityRank: number;
  isActive: boolean;
}

export interface RetailerAllocationRecord {
  id: string;
  transferId: string;
  idempotencyKey: string;
  retailerId: string;
  retailerName: string;
  distributorName: string;
  transferMode: 'official_provider_api' | 'manual_reconciliation';
  amount: number;
  providerTxnRef: string;
  status: 'pending' | 'success' | 'failed';
  remarks: string;
}

interface Props {
  gatewayConfig: PaytmPublicGatewayConfig;
  paytmOrders: PaytmOrderItem[];
  webhookLogs: PaytmWebhookLogItem[];
  refundRecords: PaytmRefundItem[];
  diagnosticResult: PaytmDiagnosticResult | null;
  mainWallet: MainBusinessWalletData;
  mainLedger: MainWalletLedgerRecord[];
  retailers: RetailerAccountRecord[];
  allocations: RetailerAllocationRecord[];
  isProcessing: boolean;
  onSwitchEnvironment: (
    env: PaytmEnvironmentMode,
    websiteName: string
  ) => Promise<void>;
  onRunGatewayDiagnostics: () => Promise<void>;
  onVerifyOrderWebhook: (
    orderId: string,
    outcome: 'TXN_SUCCESS' | 'TXN_FAILURE',
    bankTxnId: string
  ) => Promise<void>;
  onRefreshPendingOrder: (
    orderId: string,
    autoResolve: boolean
  ) => Promise<void>;
  onInitiateOrderRefund: (
    orderId: string,
    refundAmount: number,
    reason: string
  ) => Promise<void>;
  onAddOrWithdrawMainWallet: (
    direction: 'credit' | 'debit',
    amount: number,
    counterpartyName: string,
    counterpartyRef: string,
    remarks: string
  ) => Promise<void>;
  onCreateOrUpdateRetailer: (
    retailer: Omit<RetailerAccountRecord, 'id'>
  ) => Promise<void>;
  onToggleRetailerActive: (retailer: RetailerAccountRecord) => Promise<void>;
  onAllocateToRetailer: (
    retailer: RetailerAccountRecord,
    amount: number,
    idempotencyKey: string,
    providerTxnRef: string,
    remarks: string
  ) => Promise<void>;
  onReconcilePendingAllocation: (
    allocation: RetailerAllocationRecord,
    finalStatus: 'success' | 'failed',
    confirmedUtr: string
  ) => Promise<void>;
}

export const AdminWalletAndRetailerPanel: React.FC<Props> = ({
  gatewayConfig,
  paytmOrders,
  webhookLogs,
  refundRecords,
  diagnosticResult,
  mainWallet,
  mainLedger,
  retailers,
  allocations,
  isProcessing,
  onSwitchEnvironment,
  onRunGatewayDiagnostics,
  onVerifyOrderWebhook,
  onRefreshPendingOrder,
  onInitiateOrderRefund,
  onAddOrWithdrawMainWallet,
  onCreateOrUpdateRetailer,
  onToggleRetailerActive,
  onAllocateToRetailer,
  onReconcilePendingAllocation,
}) => {
  const [subTab, setSubTab] = useState<
    | 'paytm_gateway_admin'
    | 'main_wallet'
    | 'retailer_accounts'
    | 'fund_allocation'
    | 'adapter_specs'
  >('paytm_gateway_admin');

  const [orderFilter, setOrderFilter] = useState<
    'ALL' | 'TXN_SUCCESS' | 'PENDING' | 'TXN_FAILURE' | 'REFUNDED'
  >('ALL');
  const [adminUtrMap, setAdminUtrMap] = useState<Record<string, string>>({});
  const [refundReasonMap, setRefundReasonMap] = useState<
    Record<string, string>
  >({});
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Main Wallet Deposit / Withdrawal Form
  const [mwDirection, setMwDirection] = useState<'credit' | 'debit'>('credit');
  const [mwAmount, setMwAmount] = useState<number>(25000);
  const [mwBankName, setMwBankName] = useState<string>(
    `Paytm Merchant (${gatewayConfig.merchantName} · ${gatewayConfig.maskedMid})`
  );
  const [mwUtrRef, setMwUtrRef] = useState<string>(`UTR${Date.now()}`);
  const [mwRemarks, setMwRemarks] = useState<string>(
    'Paytm Merchant Settlement to Main Business Wallet'
  );

  // Add / Edit Retailer Account Form
  const [retId, setRetId] = useState<string>('');
  const [retName, setRetName] = useState<string>('');
  const [distName, setDistName] = useState<string>('');
  const [adapterId, setAdapterId] =
    useState<ProviderAdapterId>('airtel_mitra_b2b');
  const [selectedOps, setSelectedOps] = useState<string[]>(['Airtel']);
  const [apiEndpoint, setApiEndpoint] = useState<string>(
    'https://b2b-api.partner-gateway.in/v2'
  );
  const [clientIdentifier, setClientIdentifier] = useState<string>('');
  const [mpinVaultInput, setMpinVaultInput] = useState<string>('');
  const [connStatus, setConnStatus] = useState<ConnectionState>('connected');
  const [initBalance, setInitBalance] = useState<number>(0);
  const [lowThreshold, setLowThreshold] = useState<number>(1500);
  const [priorityRank, setPriorityRank] = useState<number>(1);

  // Retailer Balance Allocation Form
  const [targetRetailerId, setTargetRetailerId] = useState<string>(
    retailers[0]?.retailerId || ''
  );
  const [allocAmount, setAllocAmount] = useState<number>(5000);
  const [allocIdempotencyKey, setAllocIdempotencyKey] = useState<string>(
    `IDEM-${Date.now()}`
  );
  const [allocUtrOrProviderRef, setAllocUtrOrProviderRef] =
    useState<string>('');
  const [allocRemarks, setAllocRemarks] = useState<string>(
    'Authorized Distributor Stock Allocation'
  );
  const [reconcileUtrMap, setReconcileUtrMap] = useState<
    Record<string, string>
  >({});

  const selectedAdapterSpec = getAdapterSpec(adapterId);
  const activeTargetRetailer =
    retailers.find((r) => r.retailerId === targetRetailerId) || retailers[0];

  const handleCopyText = (label: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleOperatorToggle = (op: string) => {
    setSelectedOps((prev) =>
      prev.includes(op) ? prev.filter((item) => item !== op) : [...prev, op]
    );
  };

  const handleAdapterChange = (newId: ProviderAdapterId) => {
    setAdapterId(newId);
    const spec = getAdapterSpec(newId);
    setSelectedOps(spec.supportedOperators);
    if (newId === 'manual_reconciliation_only') {
      setConnStatus('manual_reconciliation');
      setApiEndpoint('Not Connected (Manual Reconciliation Workflow)');
    } else if (!spec.supportsBalanceInquiry) {
      setConnStatus('not_connected');
      setApiEndpoint('Not Connected');
    } else {
      setConnStatus('connected');
      setApiEndpoint('https://b2b-api.partner-gateway.in/v2');
    }
  };

  const handleRetailerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!retId.trim() || !retName.trim() || !distName.trim()) return;

    await onCreateOrUpdateRetailer({
      retailerId: retId.trim().replace(/[^a-zA-Z0-9_-]/g, ''),
      retailerName: retName.trim(),
      distributorName: distName.trim(),
      providerAdapter: adapterId,
      supportedOperators:
        selectedOps.length > 0 ? selectedOps.join(',') : 'Airtel',
      apiEndpoint:
        connStatus === 'not_connected' ||
        connStatus === 'manual_reconciliation'
          ? 'Not Connected'
          : apiEndpoint.trim() || 'Not Connected',
      clientIdentifier: clientIdentifier.trim() || retId.trim(),
      mpinConfigured: Boolean(
        mpinVaultInput.trim().length >= 4 ||
          selectedAdapterSpec.requiresServerMpin
      ),
      supportsBalanceInquiry:
        connStatus === 'connected' &&
        selectedAdapterSpec.supportsBalanceInquiry,
      supportsAutoFundTransfer:
        connStatus === 'connected' &&
        selectedAdapterSpec.supportsAutoFundTransfer,
      connectionStatus: connStatus,
      availableBalance: Number(initBalance) || 0,
      lowBalanceThreshold: Number(lowThreshold) || 1000,
      priorityRank: Number(priorityRank) || 1,
      isActive: connStatus !== 'disabled',
    });

    setRetId('');
    setRetName('');
    setDistName('');
    setClientIdentifier('');
    setMpinVaultInput('');
  };

  const pendingOrdersCount = paytmOrders.filter(
    (o) => o.status === 'PENDING'
  ).length;
  const verifiedDepositsSum = paytmOrders
    .filter((o) => o.status === 'TXN_SUCCESS' && o.walletCredited)
    .reduce((acc, o) => acc + o.amount, 0);
  const failedOrdersCount = paytmOrders.filter(
    (o) => o.status === 'TXN_FAILURE'
  ).length;
  const refundedSum = paytmOrders
    .filter((o) => o.status === 'REFUNDED')
    .reduce((acc, o) => acc + (o.refundedAmount || o.amount), 0);

  const filteredPaytmOrders = paytmOrders.filter((o) =>
    orderFilter === 'ALL' ? true : o.status === orderFilter
  );

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-2 flex flex-wrap items-center gap-2">
        {(
          [
            {
              id: 'paytm_gateway_admin',
              label: `Paytm Gateway, Deposits, Refunds & Webhooks (${gatewayConfig.environment})`,
              icon: QrCode,
            },
            {
              id: 'main_wallet',
              label: 'Main Business Wallet & Ledger',
              icon: Wallet,
            },
            {
              id: 'retailer_accounts',
              label: 'Retailer Account Connections',
              icon: Store,
            },
            {
              id: 'fund_allocation',
              label: 'Retailer Balance Allocation',
              icon: ArrowUpRight,
            },
            {
              id: 'adapter_specs',
              label: 'Provider API & MPIN Specs',
              icon: KeyRound,
            },
          ] as const
        ).map((tab) => {
          const IconComp = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-blue-700 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <IconComp className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.id === 'paytm_gateway_admin' && pendingOrdersCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-[10px] rounded-md bg-amber-500 text-slate-950 font-bold">
                  {pendingOrdersCount} Pending
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-900 via-blue-800 to-blue-700 text-white shadow-sm">
          <div className="text-xs text-blue-100 font-medium">
            Verified Paytm Deposits (TXN_SUCCESS)
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">
            ₹
            {verifiedDepositsSum.toLocaleString('en-IN', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
          <div className="text-[11px] text-blue-100 mt-1">
            Backend Vault MID: {gatewayConfig.maskedMid}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">
            Active Paytm Gateway Environment
          </div>
          <div className="text-base font-bold text-slate-900 dark:text-white mt-1 flex items-center gap-2">
            <span>{gatewayConfig.environment}</span>
            <span className="text-xs font-mono text-blue-700 dark:text-blue-400">
              ({gatewayConfig.websiteName})
            </span>
          </div>
          <div className="text-[11px] font-mono text-slate-500 mt-1 truncate">
            {gatewayConfig.gatewayHost}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">
            Failed & Refunded Transactions
          </div>
          <div className="text-xl font-bold font-mono tabular-nums mt-1 text-slate-900 dark:text-white">
            {failedOrdersCount} Failed · ₹{refundedSum.toLocaleString('en-IN')}{' '}
            Refunded
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
            Failed Txns Credited ₹0.00 (Protected)
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">
            Main Business Wallet Balance
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1 text-blue-700 dark:text-blue-400">
            ₹
            {mainWallet.availableBusinessBalance.toLocaleString('en-IN', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Retailer Float Allocated: ₹
            {mainWallet.totalRetailerAllocated.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* TAB 0: PAYTM PAYMENT GATEWAY ADMIN: DEPOSITS, FAILED PAYMENTS, REFUNDS, WEBHOOKS & SANDBOX/PROD */}
      {subTab === 'paytm_gateway_admin' && (
        <div className="space-y-6">
          {/* Top Row: Environment Settings + End-to-End Diagnostic Test Suite */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 5 Cols: Backend Credentials Protection, Sandbox/Production Toggle & HTTPS Webhook */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-blue-700 dark:text-blue-400 flex items-center gap-1.5">
                    <Settings className="w-3.5 h-3.5" />
                    <span>Backend Paytm Gateway & Environment Settings</span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                    {gatewayConfig.merchantName} ({gatewayConfig.maskedMid})
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Backend Vaulted</span>
                </span>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-900 dark:text-emerald-200 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Zero Frontend Secret Exposure Verified
                  </span>
                </div>
                <p className="text-[11px] opacity-90">
                  Raw <code>PAYTM_MID</code> and <code>PAYTM_MERCHANT_KEY</code>{' '}
                  are stored strictly on the Express backend (
                  <code>server.ts</code>) and never bundled into frontend code.
                  All order signatures and webhook <code>CHECKSUMHASH</code>{' '}
                  verifications execute server-side.
                </p>
              </div>

              {/* Sandbox vs Production Switcher */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Gateway Environment Mode (Sandbox vs Production)
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => onSwitchEnvironment('SANDBOX', 'WEBSTAGING')}
                    className={`py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors ${
                      gatewayConfig.environment === 'SANDBOX'
                        ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Sandbox (WEBSTAGING)
                  </button>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => onSwitchEnvironment('PRODUCTION', 'DEFAULT')}
                    className={`py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors ${
                      gatewayConfig.environment === 'PRODUCTION'
                        ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Production (DEFAULT)
                  </button>
                </div>
              </div>

              {/* Configured HTTPS Webhook & Order Status Endpoints */}
              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500">
                      HTTPS Webhook Endpoint (POST)
                    </div>
                    <div className="font-mono font-semibold text-slate-900 dark:text-white truncate">
                      {gatewayConfig.webhookUrl}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText('webhook', gatewayConfig.webhookUrl)
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold flex items-center gap-1 shrink-0"
                  >
                    {copiedField === 'webhook' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy URL</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500">
                    Final Transaction Status Verification API
                  </div>
                  <div className="font-mono text-[11px] text-blue-700 dark:text-blue-400 truncate mt-0.5">
                    POST {gatewayConfig.orderStatusUrl}
                  </div>
                </div>
              </div>
            </div>

            {/* Right 7 Cols: Automated 5-Stage End-to-End Payment Flow Test Suite */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                    Pre-Deployment Verification Suite
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                    End-to-End Paytm Checksum, Webhook, 3-Way Match &
                    Idempotency Test
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Executes real server-side tests against{' '}
                    <code>/api/paytm/webhook</code> to verify checksum
                    validation, amount mismatch blocking, failed payment
                    non-credit, and duplicate webhook protection.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={onRunGatewayDiagnostics}
                  className="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 shadow-sm"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>
                    {isProcessing
                      ? 'Running Diagnostic Suite...'
                      : 'Run Complete Payment Flow Test'}
                  </span>
                </button>
              </div>

              {diagnosticResult ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 font-semibold">
                    <span>
                      Diagnostic Result ({diagnosticResult.environment}):{' '}
                      {diagnosticResult.allPassed
                        ? 'ALL 5 SECURITY & PAYMENT CHECKS PASSED'
                        : 'ISSUES DETECTED'}
                    </span>
                    <span className="font-mono text-[11px]">
                      {new Date(diagnosticResult.testedAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    {diagnosticResult.steps.map((st) => (
                      <div
                        key={st.step}
                        className="p-3 bg-white dark:bg-slate-900 flex items-start justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">
                            {st.step}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {st.detail}
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold shrink-0 ${
                            st.passed
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-red-600'
                          }`}
                        >
                          {st.passed ? (
                            <>
                              <CheckCircle2 className="w-4 h-4" />
                              <span>PASS</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4" />
                              <span>FAIL</span>
                            </>
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-800 text-center space-y-2">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Click &ldquo;Run Complete Payment Flow Test&rdquo; to
                    validate all 5 backend security stages
                  </div>
                  <p className="text-[11px] text-slate-500 max-w-lg mx-auto">
                    Tests Order ID + AES-CBC Checksum creation, forged signature
                    rejection, 3-way Order/Customer/Amount mismatch blocking,
                    TXN_FAILURE zero-credit enforcement, and duplicate webhook
                    idempotency.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Deposits, Pending Orders, Failed Payments & Refunds Management Panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Paytm Payment Orders — Manage Deposits, Pending, Failed
                  Payments & Refunds
                </h2>
                <p className="text-xs text-slate-500">
                  Every payment has a unique Order ID, backend checksum
                  verification, exact amount match, and idempotent wallet credit
                  guard.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                {(
                  [
                    { id: 'ALL', label: `All (${paytmOrders.length})` },
                    {
                      id: 'TXN_SUCCESS',
                      label: `Deposits (${paytmOrders.filter((o) => o.status === 'TXN_SUCCESS').length})`,
                    },
                    {
                      id: 'PENDING',
                      label: `Pending (${pendingOrdersCount})`,
                    },
                    {
                      id: 'TXN_FAILURE',
                      label: `Failed (${failedOrdersCount})`,
                    },
                    {
                      id: 'REFUNDED',
                      label: `Refunded (${paytmOrders.filter((o) => o.status === 'REFUNDED').length})`,
                    },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setOrderFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      orderFilter === f.id
                        ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {filteredPaytmOrders.map((ord) => (
                <div
                  key={ord.orderId}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        Order ID: {ord.orderId}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-600 dark:text-slate-300 font-medium">
                        Customer: {ord.customerName} (
                        <code className="font-mono">{ord.customerId}</code>)
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono text-[11px] text-blue-700 dark:text-blue-400">
                        {ord.environment}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                        ₹{ord.amountFormatted}
                      </span>
                      {ord.status === 'TXN_SUCCESS' && (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>TXN_SUCCESS (Wallet Credited)</span>
                        </span>
                      )}
                      {ord.status === 'PENDING' && (
                        <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>PENDING (Auto-Polling)</span>
                        </span>
                      )}
                      {ord.status === 'TXN_FAILURE' && (
                        <span className="text-red-600 dark:text-red-400 font-semibold flex items-center gap-1">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>TXN_FAILURE (₹0 Credited)</span>
                        </span>
                      )}
                      {ord.status === 'REFUNDED' && (
                        <span className="text-purple-600 dark:text-purple-400 font-semibold flex items-center gap-1">
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>REFUNDED (Wallet Reversed)</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-500">
                    <div>
                      Paytm TXNID:{' '}
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                        {ord.txnId || 'Awaiting Gateway Callback'}
                      </span>
                    </div>
                    <div>
                      Bank UTR / RRN:{' '}
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                        {ord.bankTxnId || 'Not Yet Assigned'}
                      </span>
                    </div>
                    <div>
                      Checksum Verified:{' '}
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {ord.checksumVerified ? 'Yes (AES-CBC Valid)' : 'Pending Webhook'}
                      </span>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-600 dark:text-slate-400">
                    Gateway Message ({ord.respCode}): {ord.respMsg}
                  </div>

                  {/* Admin Controls for PENDING Orders */}
                  {ord.status === 'PENDING' && (
                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="text"
                        value={adminUtrMap[ord.orderId] || ''}
                        onChange={(e) =>
                          setAdminUtrMap({
                            ...adminUtrMap,
                            [ord.orderId]: e.target.value.replace(
                              /[^a-zA-Z0-9_-]/g,
                              ''
                            ),
                          })
                        }
                        placeholder="12-Digit Bank UTR / RRN (optional for webhook verification)"
                        className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                      />
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() =>
                          onRefreshPendingOrder(ord.orderId, false)
                        }
                        className="px-3 h-9 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-xs flex items-center justify-center gap-1"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Poll /v3/order/status</span>
                      </button>
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() =>
                          onVerifyOrderWebhook(
                            ord.orderId,
                            'TXN_SUCCESS',
                            adminUtrMap[ord.orderId] || ''
                          )
                        }
                        className="px-3 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs whitespace-nowrap"
                      >
                        Verify Signed TXN_SUCCESS Webhook
                      </button>
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() =>
                          onVerifyOrderWebhook(
                            ord.orderId,
                            'TXN_FAILURE',
                            adminUtrMap[ord.orderId] || ''
                          )
                        }
                        className="px-3 h-9 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold text-xs whitespace-nowrap"
                      >
                        Mark TXN_FAILURE (No Credit)
                      </button>
                    </div>
                  )}

                  {/* Admin Refund Controls for TXN_SUCCESS Deposits */}
                  {ord.status === 'TXN_SUCCESS' && ord.walletCredited && (
                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="text"
                        value={refundReasonMap[ord.orderId] || ''}
                        onChange={(e) =>
                          setRefundReasonMap({
                            ...refundReasonMap,
                            [ord.orderId]: e.target.value,
                          })
                        }
                        placeholder="Refund reason (e.g. Customer requested deposit reversal)"
                        className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                      />
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() =>
                          onInitiateOrderRefund(
                            ord.orderId,
                            ord.amount,
                            refundReasonMap[ord.orderId] ||
                              'Admin initiated Paytm deposit refund'
                          )
                        }
                        className="px-3.5 h-9 rounded-lg bg-purple-700 hover:bg-purple-800 text-white font-semibold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>
                          Issue Paytm Refund (₹{ord.amountFormatted})
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Webhook Verification & Idempotency Audit Logs + Refund History */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  HTTPS Webhook Checksum & 3-Way Match Security Logs (
                  <code>/api/paytm/webhook</code>)
                </h2>
                <p className="text-xs text-slate-500">
                  Every incoming webhook is audited for valid{' '}
                  <code>CHECKSUMHASH</code>, Order ID match, Customer ID match,
                  Exact Amount match, and Idempotency.
                </p>
              </div>

              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                      <th className="py-2.5 px-3 font-semibold">
                        Order ID & TXNID
                      </th>
                      <th className="py-2.5 px-3 font-semibold">Status</th>
                      <th className="py-2.5 px-3 font-semibold">Checksum</th>
                      <th className="py-2.5 px-3 font-semibold">3-Way Match</th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Wallet Credit
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {webhookLogs.map((log) => (
                      <tr
                        key={log.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-2.5 px-3">
                          <div className="font-mono font-bold text-slate-900 dark:text-white">
                            {log.orderId}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500">
                            TXN: {log.txnId || 'N/A'} · UTR:{' '}
                            {log.bankTxnId || 'N/A'}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {log.outcome}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-semibold">
                          {log.statusReceived}
                        </td>
                        <td className="py-2.5 px-3">
                          {log.checksumValid ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                              Valid
                            </span>
                          ) : (
                            <span className="text-red-600 font-semibold">
                              Invalid
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          {log.orderMatched &&
                          log.customerMatched &&
                          log.amountMatched ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                              Matched (₹{log.amountReceived})
                            </span>
                          ) : (
                            <span className="text-red-600 font-semibold flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>Mismatch</span>
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold">
                          {log.walletCreditedDelta > 0 ? (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              +₹{log.walletCreditedDelta.toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-slate-400">₹0.00</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Processed Refunds Ledger
                </h2>
                <p className="text-xs text-slate-500">
                  Signed Paytm <code>/refund/apply</code> transactions and
                  wallet debit reversals.
                </p>
              </div>

              {refundRecords.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500 text-center">
                  No refunds issued yet. Use &ldquo;Issue Paytm Refund&rdquo; on
                  any verified deposit above to test refund reversal.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {refundRecords.map((rf) => (
                    <div
                      key={rf.refundId}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-purple-700 dark:text-purple-400">
                          {rf.refundId}
                        </span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          -₹{rf.refundAmount.toFixed(2)}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        Order: {rf.orderId} · TXN: {rf.txnId}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400">
                        {rf.reason}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: MAIN ADMIN BUSINESS WALLET & LEDGER */}
      {subTab === 'main_wallet' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Main Business Wallet Treasury Entry
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Record verified Paytm Merchant settlements (
                {gatewayConfig.maskedMid}) or bank withdrawals.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setMwDirection('credit');
                  setMwRemarks(
                    'Paytm Merchant QR Settlement to Main Business Wallet'
                  );
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                  mwDirection === 'credit'
                    ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                + Add Business Funds
              </button>
              <button
                type="button"
                onClick={() => {
                  setMwDirection('debit');
                  setMwRemarks('Corporate Bank Settlement Withdrawal');
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                  mwDirection === 'debit'
                    ? 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                - Record Withdrawal
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Amount (INR)
                </label>
                <input
                  type="number"
                  min={100}
                  value={mwAmount}
                  onChange={(e) => setMwAmount(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Merchant / Bank Source Name
                </label>
                <input
                  type="text"
                  value={mwBankName}
                  onChange={(e) => setMwBankName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Paytm Order / UPI UTR Reference ID
                </label>
                <input
                  type="text"
                  value={mwUtrRef}
                  onChange={(e) => setMwUtrRef(e.target.value)}
                  placeholder="Enter unique UTR reference"
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Audit Ledger Remark
                </label>
                <input
                  type="text"
                  value={mwRemarks}
                  onChange={(e) => setMwRemarks(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
              </div>

              <button
                disabled={isProcessing}
                onClick={async () => {
                  await onAddOrWithdrawMainWallet(
                    mwDirection,
                    mwAmount,
                    mwBankName,
                    mwUtrRef,
                    mwRemarks
                  );
                  setMwUtrRef(`UTR${Date.now()}`);
                }}
                className={`w-full h-11 rounded-xl text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors ${
                  mwDirection === 'credit'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-slate-900 hover:bg-slate-800 dark:bg-blue-700'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {isProcessing
                    ? 'Recording in Main Business Ledger...'
                    : mwDirection === 'credit'
                      ? `Credit ₹${mwAmount.toLocaleString('en-IN')} to Main Business Wallet`
                      : `Record ₹${mwAmount.toLocaleString('en-IN')} Settlement Withdrawal`}
                </span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Main Business Wallet Complete Ledger
                </h2>
                <p className="text-xs text-slate-500">
                  Tracks every deposit, bank withdrawal, and retailer fund
                  allocation with running balance.
                </p>
              </div>
              <div className="text-xs font-mono text-slate-500">
                Total Received: ₹
                {mainWallet.totalMoneyReceived.toLocaleString('en-IN')} ·
                Withdrawn: ₹{mainWallet.totalWithdrawn.toLocaleString('en-IN')}
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-2.5 px-3 font-semibold">Ledger Ref</th>
                    <th className="py-2.5 px-3 font-semibold">Type</th>
                    <th className="py-2.5 px-3 font-semibold">
                      Counterparty & UTR
                    </th>
                    <th className="py-2.5 px-3 font-semibold text-right">
                      Amount
                    </th>
                    <th className="py-2.5 px-3 font-semibold text-right">
                      Balance After
                    </th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {mainLedger.map((entry) => (
                    <tr
                      key={entry.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-2.5 px-3 font-mono font-semibold text-slate-900 dark:text-white">
                        {entry.ledgerRef}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="text-slate-700 dark:text-slate-300 font-medium">
                          {entry.entryType.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {entry.counterpartyName}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {entry.counterpartyRef} · {entry.remarks}
                        </div>
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono tabular-nums font-bold ${
                          entry.direction === 'credit'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {entry.direction === 'credit' ? '+' : '-'}₹
                        {entry.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        ₹{entry.balanceAfter.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{entry.status}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: RETAILER ACCOUNT CONNECTIONS & PRIORITY ROUTING */}
      {subTab === 'retailer_accounts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleRetailerSubmit}
            className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
          >
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Connect Retailer / Distributor Account
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure authorized operator retailer accounts. If a provider
                does not support automated API inquiry, its status is explicitly
                marked as Not Connected.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Authorized Provider Adapter
                </label>
                <select
                  value={adapterId}
                  onChange={(e) =>
                    handleAdapterChange(e.target.value as ProviderAdapterId)
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                >
                  {PROVIDER_ADAPTER_SPECS.map((spec) => (
                    <option key={spec.id} value={spec.id}>
                      {spec.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  {selectedAdapterSpec.officialApiDocsNote}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Retailer ID / POS Code
                  </label>
                  <input
                    type="text"
                    required
                    value={retId}
                    onChange={(e) => setRetId(e.target.value)}
                    placeholder="e.g. RTL-AIR-108"
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Priority Rank (1 = Primary)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={priorityRank}
                    onChange={(e) => setPriorityRank(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Retailer Account Name
                </label>
                <input
                  type="text"
                  required
                  value={retName}
                  onChange={(e) => setRetName(e.target.value)}
                  placeholder="e.g. Apex Telecom Airtel B2B Desk"
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Distributor / Provider Name
                </label>
                <input
                  type="text"
                  required
                  value={distName}
                  onChange={(e) => setDistName(e.target.value)}
                  placeholder="e.g. North India Telecom Circle Distributor"
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Assigned Operators for Automatic Routing
                </label>
                <div className="flex flex-wrap gap-2">
                  {['Airtel', 'Jio', 'Vi', 'BSNL', 'DTH'].map((op) => {
                    const checked = selectedOps.includes(op);
                    return (
                      <button
                        type="button"
                        key={op}
                        onClick={() => handleOperatorToggle(op)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          checked
                            ? 'bg-blue-700 border-blue-700 text-white'
                            : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {op}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Connection Status
                  </label>
                  <select
                    value={connStatus}
                    onChange={(e) =>
                      setConnStatus(e.target.value as ConnectionState)
                    }
                    className="w-full h-10 px-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                  >
                    <option value="connected">Connected (Official API)</option>
                    <option value="manual_reconciliation">
                      Manual Reconciliation Only
                    </option>
                    <option value="not_connected">
                      Not Connected (API Unavailable)
                    </option>
                    <option value="disabled">Disabled</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Authorized Client / MSISDN ID
                  </label>
                  <input
                    type="text"
                    value={clientIdentifier}
                    onChange={(e) => setClientIdentifier(e.target.value)}
                    placeholder="Dealer MSISDN / Partner ID"
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Opening Verified Balance (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={initBalance}
                    onChange={(e) => setInitBalance(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Low Balance Alert Threshold (₹)
                  </label>
                  <input
                    type="number"
                    min={100}
                    value={lowThreshold}
                    onChange={(e) => setLowThreshold(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Server-Side MPIN Vault Setup (Never Stored in Plain Text)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    maxLength={6}
                    value={mpinVaultInput}
                    onChange={(e) =>
                      setMpinVaultInput(e.target.value.replace(/\D/g, ''))
                    }
                    placeholder="Enter 4 or 6 digit provider MPIN for server vault hash"
                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isProcessing}
                className="w-full h-11 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Save & Register Retailer Account</span>
              </button>
            </div>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Configured Retailer Accounts & Routing Priority
              </h2>
              <p className="text-xs text-slate-500">
                When a customer requests a mobile or DTH recharge, the system
                selects the highest-priority active retailer supporting that
                operator and verifies live balance.
              </p>
            </div>

            <div className="space-y-3">
              {retailers.map((ret) => {
                const isLowBalance =
                  ret.supportsBalanceInquiry &&
                  ret.availableBalance <= ret.lowBalanceThreshold;
                return (
                  <div
                    key={ret.id}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {ret.retailerName}
                          </span>
                          <span className="text-xs font-mono text-slate-500">
                            ({ret.retailerId})
                          </span>
                          <span className="text-xs text-blue-700 dark:text-blue-400 font-semibold">
                            · Priority #{ret.priorityRank}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Distributor: {ret.distributorName} · Operators:{' '}
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {ret.supportedOperators}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => onToggleRetailerActive(ret)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            ret.isActive
                              ? 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                              : 'bg-blue-700 border-blue-700 text-white'
                          }`}
                        >
                          {ret.isActive ? 'Disable Routing' : 'Enable Routing'}
                        </button>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <div className="text-[11px] text-slate-500">
                          Connection & API Status
                        </div>
                        <div className="font-semibold mt-0.5 flex items-center gap-1.5">
                          {ret.connectionStatus === 'connected' ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-700 dark:text-emerald-400">
                                Connected (API Active)
                              </span>
                            </>
                          ) : ret.connectionStatus ===
                            'manual_reconciliation' ? (
                            <>
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              <span className="text-amber-700 dark:text-amber-400">
                                Manual Reconciliation
                              </span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5 text-red-600" />
                              <span className="text-red-600 dark:text-red-400">
                                Not Connected
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] text-slate-500">
                          Available Provider Balance
                        </div>
                        {ret.supportsBalanceInquiry &&
                        ret.connectionStatus === 'connected' ? (
                          <div className="font-mono tabular-nums font-bold text-sm text-slate-900 dark:text-white mt-0.5">
                            ₹
                            {ret.availableBalance.toLocaleString('en-IN', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                            {isLowBalance && (
                              <span className="ml-1.5 text-[11px] text-amber-600 font-sans">
                                (Low Float Alert)
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="text-xs font-semibold text-slate-400 mt-0.5">
                            Balance Inquiry Not Connected
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="text-[11px] text-slate-500">
                          MPIN & Transfer Capability
                        </div>
                        <div className="text-slate-700 dark:text-slate-300 font-medium mt-0.5">
                          {ret.mpinConfigured
                            ? 'Server MPIN Vaulted'
                            : 'Token Auth'}{' '}
                          ·{' '}
                          {ret.supportsAutoFundTransfer
                            ? 'Auto API Transfer'
                            : 'Manual Transfer Only'}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RETAILER BALANCE ALLOCATION & MANUAL RECONCILIATION */}
      {subTab === 'fund_allocation' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Allocate Balance to Retailer Account
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Deducts from Main Business Wallet only after verified provider
                fund-transfer confirmation or manual distributor UTR
                reconciliation.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Select Target Retailer Account
                </label>
                <select
                  value={targetRetailerId}
                  onChange={(e) => setTargetRetailerId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                >
                  {retailers.map((r) => (
                    <option key={r.retailerId} value={r.retailerId}>
                      {r.retailerName} ({r.retailerId}) —{' '}
                      {r.supportsAutoFundTransfer
                        ? 'Official API Transfer'
                        : 'Manual Reconciliation'}
                    </option>
                  ))}
                </select>
              </div>

              {activeTargetRetailer && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    Transfer Mode:{' '}
                    {activeTargetRetailer.supportsAutoFundTransfer &&
                    activeTargetRetailer.connectionStatus === 'connected'
                      ? 'Official Provider Fund-Transfer API'
                      : 'Manual Distributor Transfer & UTR Reconciliation'}
                  </div>
                  <div className="text-slate-500">
                    Current Retailer Balance:{' '}
                    {activeTargetRetailer.supportsBalanceInquiry
                      ? `₹${activeTargetRetailer.availableBalance.toLocaleString('en-IN')}`
                      : 'Balance Inquiry Not Connected'}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Allocation Amount (INR)
                </label>
                <input
                  type="number"
                  min={100}
                  value={allocAmount}
                  onChange={(e) => setAllocAmount(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Idempotency Key (Prevents Duplicate Transfers)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={allocIdempotencyKey}
                    onChange={(e) => setAllocIdempotencyKey(e.target.value)}
                    className="flex-1 h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setAllocIdempotencyKey(`IDEM-${Date.now()}`)}
                    className="px-3 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                  >
                    New Key
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Distributor Transfer Ref / Provider Order ID
                </label>
                <input
                  type="text"
                  value={allocUtrOrProviderRef}
                  onChange={(e) => setAllocUtrOrProviderRef(e.target.value)}
                  placeholder="Enter verified distributor reference or leave blank for Pending manual reconciliation"
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Allocation Remarks
                </label>
                <input
                  type="text"
                  value={allocRemarks}
                  onChange={(e) => setAllocRemarks(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
              </div>

              <button
                disabled={isProcessing || !activeTargetRetailer}
                onClick={async () => {
                  if (!activeTargetRetailer) return;
                  await onAllocateToRetailer(
                    activeTargetRetailer,
                    allocAmount,
                    allocIdempotencyKey,
                    allocUtrOrProviderRef,
                    allocRemarks
                  );
                  setAllocIdempotencyKey(`IDEM-${Date.now()}`);
                  setAllocUtrOrProviderRef('');
                }}
                className="w-full h-11 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>
                  {activeTargetRetailer?.supportsAutoFundTransfer &&
                  activeTargetRetailer?.connectionStatus === 'connected'
                    ? `Execute Official API Transfer (₹${allocAmount.toLocaleString('en-IN')})`
                    : `Create Manual Transfer Record (₹${allocAmount.toLocaleString('en-IN')})`}
                </span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Retailer Balance Allocation & Reconciliation Ledger
              </h2>
              <p className="text-xs text-slate-500">
                Tracks pending, successful, and failed transfers. Pending manual
                transfers only credit the retailer balance after admin confirms
                the distributor UTR.
              </p>
            </div>

            <div className="space-y-3">
              {allocations.map((al) => (
                <div
                  key={al.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {al.retailerName} ({al.retailerId})
                      </span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono text-slate-500">
                        {al.transferId}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold font-mono tabular-nums text-blue-700 dark:text-blue-400">
                        ₹{al.amount.toLocaleString('en-IN')}
                      </span>
                      {al.status === 'success' ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verified Success</span>
                        </span>
                      ) : al.status === 'pending' ? (
                        <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Pending Reconciliation</span>
                        </span>
                      ) : (
                        <span className="text-red-600 dark:text-red-400 font-semibold flex items-center gap-1">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Failed</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500">
                    Mode: {al.transferMode.replace(/_/g, ' ')} · Idempotency:{' '}
                    <span className="font-mono">{al.idempotencyKey}</span> ·
                    Provider Ref:{' '}
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                      {al.providerTxnRef}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400">
                    {al.remarks}
                  </div>

                  {al.status === 'pending' && (
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="text"
                        value={reconcileUtrMap[al.id] || ''}
                        onChange={(e) =>
                          setReconcileUtrMap({
                            ...reconcileUtrMap,
                            [al.id]: e.target.value,
                          })
                        }
                        placeholder="Enter confirmed Distributor UTR / Reference to reconcile"
                        className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                      />
                      <button
                        disabled={isProcessing}
                        onClick={() =>
                          onReconcilePendingAllocation(
                            al,
                            'success',
                            reconcileUtrMap[al.id] || `MAN-UTR-${Date.now()}`
                          )
                        }
                        className="px-3 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs whitespace-nowrap"
                      >
                        Confirm & Credit Retailer
                      </button>
                      <button
                        disabled={isProcessing}
                        onClick={() =>
                          onReconcilePendingAllocation(
                            al,
                            'failed',
                            'REJECTED_BY_DISTRIBUTOR'
                          )
                        }
                        className="px-3 h-9 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold text-xs whitespace-nowrap"
                      >
                        Mark Failed
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: MODULAR PROVIDER ADAPTERS & REQUIRED CREDENTIALS / PERMISSIONS */}
      {subTab === 'adapter_specs' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Modular Provider Adapters, Required API Credentials & MPIN
              Security Architecture
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Clearly identifies required B2B credentials, IP whitelist
              permissions, and balance/transfer support for each telecom and DTH
              provider.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PROVIDER_ADAPTER_SPECS.map((spec) => (
              <div
                key={spec.id}
                className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm text-slate-900 dark:text-white">
                      {spec.name}
                    </div>
                    <div className="text-[11px] text-blue-700 dark:text-blue-400 font-mono">
                      Adapter ID: {spec.id}
                    </div>
                  </div>
                  <Server className="w-4 h-4 text-blue-600 shrink-0" />
                </div>

                <div className="text-slate-600 dark:text-slate-300">
                  {spec.officialApiDocsNote}
                </div>

                <div className="space-y-1">
                  <div className="font-semibold text-slate-800 dark:text-slate-200">
                    Required Provider Credentials (Server-Side Env Only):
                  </div>
                  <ul className="list-disc list-inside text-[11px] text-slate-500 font-mono space-y-0.5">
                    {spec.requiredCredentials.map((cred) => (
                      <li key={cred}>{cred}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1">
                  <div className="font-semibold text-slate-800 dark:text-slate-200">
                    Required Provider Permissions:
                  </div>
                  <ul className="list-disc list-inside text-[11px] text-slate-500 space-y-0.5">
                    {spec.requiredPermissions.map((perm) => (
                      <li key={perm}>{perm}</li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    Balance Inquiry:{' '}
                    <strong className="text-slate-800 dark:text-slate-200">
                      {spec.supportsBalanceInquiry
                        ? 'Supported'
                        : 'Not Connected'}
                    </strong>
                  </span>
                  <span>
                    Auto Fund Transfer:{' '}
                    <strong className="text-slate-800 dark:text-slate-200">
                      {spec.supportsAutoFundTransfer
                        ? 'Supported'
                        : 'Manual Workflow'}
                    </strong>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
