import React, { useState, useEffect, useCallback } from 'react';
import {
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Send,
  Copy,
  Webhook,
  MessageSquareWarning,
  Wallet,
  Search,
  Terminal,
  ShieldCheck,
} from 'lucide-react';

export interface SaralComplaintItem {
  complaintId: string;
  orderId: string;
  requestOrderId: string;
  subject: string;
  type: 'success' | 'error';
  message: string;
  apiMode: 'LIVE_API' | 'DEMO_MODE';
  createdAt: string;
}

export interface SaralWebhookLogItem {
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

interface SaralProviderItem {
  id?: number;
  operatorKey: string;
  providerId: string;
  serviceId: string;
  label: string;
  category: string;
}

interface SaralConfigPayload {
  baseUrl: string;
  apiMode: 'LIVE_API' | 'DEMO_MODE';
  hasApiKeyConfigured: boolean;
  hasPinConfigured: boolean;
  maskedApiKey?: string;
  detectedServerIp?: string;
  detectedServerIpHistory?: string[];
  isSaralIpWhitelisted?: boolean;
  partnerWalletBalance: number;
  endpoints: {
    recharge: string;
    rechargeStatus: string;
    balanceCheck: string;
    complaint: string;
    webhookCallbackGet: string;
  };
  providerTable: SaralProviderItem[];
  complaints: SaralComplaintItem[];
  webhookLogs: SaralWebhookLogItem[];
}

interface SaralRechargeApiConsoleProps {
  recentTransactions: {
    txnRef: string;
    saralCompanyOrderId?: string;
    operatorName: string;
    targetIdentifier: string;
    amount: number;
    status: string;
    operatorRefId?: string;
  }[];
  onTransactionUpdated?: () => Promise<void> | void;
  onTriggerRechargeCelebration?: (eventPayload: Record<string, unknown>) => void;
}

export const SaralRechargeApiConsole: React.FC<SaralRechargeApiConsoleProps> = ({
  recentTransactions,
  onTransactionUpdated,
  onTriggerRechargeCelebration,
}) => {
  const [saralConfig, setSaralConfig] = useState<SaralConfigPayload | null>(null);
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [balanceResult, setBalanceResult] = useState<{
    type: string;
    balance: number | string;
    message: string;
    requestUrl?: string;
    checkedAt?: string;
  } | null>(null);

  // Status Check State
  const [statusOrderIdInput, setStatusOrderIdInput] = useState(
    recentTransactions[0]?.txnRef || 'REX20261128001'
  );
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusResponse, setStatusResponse] = useState<Record<string, unknown> | null>(
    null
  );

  // Complaint State
  const [complaintOrderId, setComplaintOrderId] = useState(
    recentTransactions[0]?.saralCompanyOrderId || 'RC20261128081500956120259'
  );
  const [complaintSubject, setComplaintSubject] = useState(
    'Recharge successful but benefit not reflected on customer number'
  );
  const [complaintLoading, setComplaintLoading] = useState(false);
  const [complaintFeedback, setComplaintFeedback] = useState<string | null>(null);

  // Webhook Callback Tester State
  const [whRequestOrderId, setWhRequestOrderId] = useState(
    recentTransactions[0]?.txnRef || 'REX20261128001'
  );
  const [whCompanyOrderId, setWhCompanyOrderId] = useState(
    recentTransactions[0]?.saralCompanyOrderId || 'RC20240603125357956120259'
  );
  const [whStatus, setWhStatus] = useState<'Success' | 'Failed' | 'Refunded'>(
    'Success'
  );
  const [whAmount, setWhAmount] = useState(
    String(recentTransactions[0]?.amount || 299)
  );
  const [whOperatorId, setWhOperatorId] = useState('88178');
  const [whLoading, setWhLoading] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [copiedServerIp, setCopiedServerIp] = useState(false);

  const fetchSaralConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/saral/config');
      if (res.ok) {
        const data = (await res.json()) as SaralConfigPayload;
        setSaralConfig(data);
        return data;
      }
    } catch {
      // Non-fatal
    }
    return null;
  }, []);

  useEffect(() => {
    let active = true;
    fetchSaralConfig().then(async (cfg) => {
      if (active && cfg?.hasApiKeyConfigured) {
        try {
          const bRes = await fetch('/api/saral/balance');
          const bData = await bRes.json();
          if (active) setBalanceResult(bData);
        } catch {
          // Non-fatal
        }
      }
    });
    return () => {
      active = false;
    };
  }, [fetchSaralConfig]);

  const handleCheckBalance = async () => {
    setLoadingBalance(true);
    try {
      const res = await fetch('/api/saral/balance');
      const data = await res.json();
      setBalanceResult(data);
      await fetchSaralConfig();
    } catch {
      setBalanceResult({
        type: 'error',
        balance: 0,
        message: 'Could not reach /api/saral/balance endpoint.',
      });
    } finally {
      setLoadingBalance(false);
    }
  };

  const handleCheckRechargeStatus = async () => {
    if (!statusOrderIdInput.trim()) return;
    setStatusLoading(true);
    try {
      const res = await fetch(
        `/api/saral/status?request_order_id=${encodeURIComponent(
          statusOrderIdInput.trim()
        )}`
      );
      const data = await res.json();
      setStatusResponse(data);
    } catch {
      setStatusResponse({
        type: 'error',
        status: 'Failed',
        message: 'Unable to check status',
      });
    } finally {
      setStatusLoading(false);
    }
  };

  const handleSubmitComplaint = async () => {
    if (!complaintOrderId.trim() || !complaintSubject.trim()) return;
    setComplaintLoading(true);
    setComplaintFeedback(null);
    try {
      const res = await fetch('/api/saral/complaint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id: complaintOrderId.trim(),
          subject: complaintSubject.trim(),
        }),
      });
      const data = await res.json();
      setComplaintFeedback(`[${String(data.type).toUpperCase()}] ${data.message}`);
      await fetchSaralConfig();
    } catch {
      setComplaintFeedback('[ERROR] Failed to submit complaint.');
    } finally {
      setComplaintLoading(false);
    }
  };

  const handleTriggerWebhookCallback = async () => {
    setWhLoading(true);
    try {
      const params = new URLSearchParams({
        request_order_id: whRequestOrderId.trim(),
        status: whStatus,
        amount: whAmount.trim() || '10',
        order_id: whCompanyOrderId.trim() || 'RC20240603125357956120259',
        operator_id: whOperatorId.trim() || '88178',
      });
      const res = await fetch(`/api/saral/webhook?${params.toString()}`);
      const data = await res.json();
      await fetchSaralConfig();
      if (onTransactionUpdated) {
        await onTransactionUpdated();
      }
      if (
        whStatus === 'Success' &&
        data.backendVerificationEvent &&
        onTriggerRechargeCelebration
      ) {
        onTriggerRechargeCelebration(data.backendVerificationEvent);
      }
    } catch {
      // Non-fatal
    } finally {
      setWhLoading(false);
    }
  };

  const handleCopyWebhookUrl = async () => {
    const url =
      saralConfig?.endpoints.webhookCallbackGet.split('?')[0] ||
      `${window.location.origin}/api/saral/webhook`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedWebhook(true);
      setTimeout(() => setCopiedWebhook(false), 2500);
    } catch {
      // Ignore
    }
  };

  const handleCopyServerIp = async () => {
    const ip = saralConfig?.detectedServerIp || '34.34.244.131';
    try {
      await navigator.clipboard.writeText(ip);
      setCopiedServerIp(true);
      setTimeout(() => setCopiedServerIp(false), 2500);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-purple-200 dark:border-slate-800 shadow-sm space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-purple-800 via-indigo-800 to-blue-800 rounded-2xl p-4 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-400 text-slate-950">
              Official Partner Integration · V1
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-black ${
                saralConfig?.hasApiKeyConfigured
                  ? 'bg-emerald-500 text-white'
                  : 'bg-rose-500 text-white'
              }`}
            >
              {saralConfig?.hasApiKeyConfigured
                ? `LIVE_API ACTIVE (${saralConfig.maskedApiKey || 'Key Loaded'})`
                : 'LIVE_API (SET SARAL_RECHARGE_API_KEY IN SECRETS)'}
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-black ${
                saralConfig?.hasPinConfigured
                  ? 'bg-emerald-600/80 text-white'
                  : 'bg-amber-400 text-slate-950'
              }`}
            >
              {saralConfig?.hasPinConfigured
                ? 'PIN CONFIGURED'
                : 'SET SARAL_RECHARGE_PIN IN SECRETS'}
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-black ${
                saralConfig?.isSaralIpWhitelisted
                  ? 'bg-emerald-500 text-white'
                  : 'bg-amber-400 text-slate-950'
              }`}
            >
              {saralConfig?.isSaralIpWhitelisted
                ? `IP WHITELISTED ✓ (${saralConfig.detectedServerIp || '34.34.244.131'})`
                : `WHITELIST IP: ${saralConfig?.detectedServerIp || '34.34.244.131'}`}
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-black">
            Saral Recharge API Partner V1 Integration (saralrecharge.co.in)
          </h3>
          <p className="text-xs text-purple-100 font-mono break-all">
            Base Endpoint: {saralConfig?.baseUrl || 'https://saralrecharge.co.in/api/ApiPartner/V1'}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-mono bg-white/15 px-2.5 py-1 rounded-lg text-amber-200 font-bold">
              Active Server Outbound IP for Saral Whitelist:{' '}
              <b>{saralConfig?.detectedServerIp || '34.34.244.131'}</b>
            </span>
            <button
              onClick={handleCopyServerIp}
              className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black flex items-center gap-1"
            >
              <Copy className="w-3 h-3" />
              <span>
                {copiedServerIp
                  ? 'IP Copied!'
                  : `Copy IP (${saralConfig?.detectedServerIp || '34.34.244.131'})`}
              </span>
            </button>
          </div>
        </div>

        {/* Live Balance & IP Whitelist Check Widget */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/20 flex items-center justify-between gap-4 min-w-[240px]">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-purple-200 font-bold block">
              Saral Partner Wallet &amp; IP Check
            </span>
            <p className="text-xl font-black text-amber-300">
              ₹
              {Number(
                balanceResult?.balance ??
                  saralConfig?.partnerWalletBalance ??
                  0
              ).toLocaleString('en-IN', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </p>
            {balanceResult && (
              <span className="text-[10px] text-emerald-300 font-bold block max-w-[260px] leading-snug">
                type: {balanceResult.type} · {balanceResult.message}
              </span>
            )}
          </div>
          <button
            onClick={handleCheckBalance}
            disabled={loadingBalance}
            className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 shrink-0 shadow"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loadingBalance ? 'animate-spin' : ''}`}
            />
            <span>Verify Live IP</span>
          </button>
        </div>
      </div>

      {/* 5 Documented Endpoints Reference & Live Callback URL */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2.5">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-purple-600" />
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-100">
              1. Recharge & Bill Payments Request - (GET, POST)
            </h4>
          </div>
          <p className="text-[11px] font-mono text-purple-700 dark:text-purple-300 break-all bg-purple-50 dark:bg-slate-900 p-2.5 rounded-xl border border-purple-200 dark:border-slate-700">
            https://saralrecharge.co.in/api/ApiPartner/V1/Recharge?api_key=&#123;API_KEY&#125;&amp;provider_id=&#123;PROVIDER_CODE&#125;&amp;service_id=1&amp;number=&#123;NUMBER&#125;&amp;amount=&#123;AMOUNT&#125;&amp;pin=&#123;PIN&#125;&amp;request_order_id=&#123;ORDER_ID&#125;&amp;optional_1=&#123;OPTIONAL1&#125;&amp;optional_2=&#123;OPTIONAL2&#125;&amp;optional_3=&#123;OPTIONAL3&#125;&amp;optional_4=&#123;OPTIONAL4&#125;&amp;optional_5=&#123;OPTIONAL5&#125;
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10px]">
            <span className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold">
              <b>api_key:</b> MANDATORY
            </span>
            <span className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold">
              <b>pin:</b> MANDATORY
            </span>
            <span className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold">
              <b>number:</b> MANDATORY
            </span>
            <span className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold">
              <b>amount:</b> MANDATORY
            </span>
            <span className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold">
              <b>provider_id:</b> MANDATORY
            </span>
            <span className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold">
              <b>service_id:</b> pass 1
            </span>
            <span className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold col-span-2 sm:col-span-3">
              <b>Response Tags:</b> status (Success/Failed/Pending) · message · remark · commission · type (success/error) · number · amount · request_order_id · order_id · operator_id (LIVE ID)
            </span>
          </div>
        </div>

        {/* Webhook Callback Configuration Card */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Webhook className="w-4 h-4 text-blue-600" />
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-100">
                5. Webhook Response - (GET) Callback Endpoint
              </h4>
            </div>
            <button
              onClick={handleCopyWebhookUrl}
              className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black flex items-center gap-1"
            >
              <Copy className="w-3 h-3" />
              <span>{copiedWebhook ? 'Copied!' : 'Copy Callback URL'}</span>
            </button>
          </div>
          <p className="text-[11px] font-mono text-blue-700 dark:text-blue-300 break-all bg-blue-50 dark:bg-slate-900 p-2.5 rounded-xl border border-blue-200 dark:border-slate-700">
            {saralConfig?.endpoints.webhookCallbackGet ||
              `${window.location.origin}/api/saral/webhook?request_order_id=&status=Success&amount=10&order_id=RC20240603125357956120259&operator_id=88178`}
          </p>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            Automatically handles <b>status</b> (<code>Success</code> /{' '}
            <code>Failed</code> / <code>Refunded</code>),{' '}
            <b>request_order_id</b>, <b>order_id</b>, <b>amount</b>, and{' '}
            <b>operator_id</b>. Failed or Refunded callbacks automatically
            refund the customer wallet with idempotency protection.
          </p>
        </div>
      </div>

      {/* Interactive Consoles: 2. Transaction Status Check, 4. Complaint Desk, 5. Webhook Tester */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 2. Transaction Status Check - (GET, POST) */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-indigo-600" />
            <h4 className="text-xs font-black uppercase text-slate-900 dark:text-white">
              2. Transaction Status Check (RechargeStatus)
            </h4>
          </div>
          <p className="text-[10px] font-mono text-slate-500 break-all">
            GET/POST /api/ApiPartner/V1/RechargeStatus?api_key=&#123;API_KEY&#125;&amp;request_order_id=&#123;YOUR_ORDER_ID&#125;
          </p>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase text-slate-500 block">
              request_order_id (MANDATORY)
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={statusOrderIdInput}
                onChange={(e) => setStatusOrderIdInput(e.target.value)}
                placeholder="Enter request_order_id (e.g. REX20261128001)"
                className="flex-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold"
              />
              <button
                onClick={handleCheckRechargeStatus}
                disabled={statusLoading}
                className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black"
              >
                {statusLoading ? '...' : 'Check'}
              </button>
            </div>
            {recentTransactions.length > 0 && (
              <select
                value={statusOrderIdInput}
                onChange={(e) => setStatusOrderIdInput(e.target.value)}
                className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-bold"
              >
                {recentTransactions.slice(0, 8).map((t) => (
                  <option key={t.txnRef} value={t.txnRef}>
                    {t.txnRef} — {t.operatorName} (₹{t.amount} · {t.status})
                  </option>
                ))}
              </select>
            )}
          </div>
          {statusResponse && (
            <div className="p-2.5 rounded-xl bg-slate-900 text-emerald-300 font-mono text-[10px] space-y-0.5 overflow-x-auto">
              <div>status: &quot;{String(statusResponse.status || '')}&quot;</div>
              <div>type: &quot;{String(statusResponse.type || '')}&quot;</div>
              <div>
                request_order_id: &quot;
                {String(statusResponse.request_order_id || '')}&quot;
              </div>
              <div>
                order_id: &quot;{String(statusResponse.order_id || '')}&quot;
              </div>
              <div>
                operator_id (LIVE ID): &quot;
                {String(statusResponse.operator_id || '')}&quot;
              </div>
              <div>
                amount: {String(statusResponse.amount || 0)} · commission:{' '}
                {String(statusResponse.commission || 0)}
              </div>
              <div>message: &quot;{String(statusResponse.message || '')}&quot;</div>
              <div>remark: &quot;{String(statusResponse.remark || '')}&quot;</div>
            </div>
          )}
        </div>

        {/* 4. Complaint - (GET, POST) */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3">
          <div className="flex items-center gap-2">
            <MessageSquareWarning className="w-4 h-4 text-amber-600" />
            <h4 className="text-xs font-black uppercase text-slate-900 dark:text-white">
              4. Recharge Complaint (RechargeComplaint)
            </h4>
          </div>
          <p className="text-[10px] font-mono text-slate-500 break-all">
            GET/POST /api/ApiPartner/V1/RechargeComplaint?api_key=&#123;API_KEY&#125;&amp;order_id=&#123;COMAPNY_ORDER_ID&#125;&amp;subject=&#123;SUBJECT&#125;
          </p>
          <div className="space-y-2">
            <div>
              <label className="text-[10px] font-black uppercase text-slate-500 block">
                order_id (COMPANY UNIQUE ORDER ID · MANDATORY)
              </label>
              <input
                type="text"
                value={complaintOrderId}
                onChange={(e) => setComplaintOrderId(e.target.value)}
                placeholder="e.g. RC20240603125357956120259"
                className="w-full mt-0.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold"
              />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase text-slate-500 block">
                subject (Complaint Subject · MANDATORY)
              </label>
              <input
                type="text"
                value={complaintSubject}
                onChange={(e) => setComplaintSubject(e.target.value)}
                placeholder="Enter complaint subject"
                className="w-full mt-0.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold"
              />
            </div>
            <button
              onClick={handleSubmitComplaint}
              disabled={complaintLoading}
              className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {complaintLoading
                  ? 'Submitting to Saral...'
                  : 'Submit Recharge Complaint'}
              </span>
            </button>
            {complaintFeedback && (
              <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 text-emerald-800 dark:text-emerald-200 text-[11px] font-bold">
                {complaintFeedback}
              </div>
            )}
          </div>
        </div>

        {/* 5. Webhook Response - (GET) Simulator */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3">
          <div className="flex items-center gap-2">
            <Webhook className="w-4 h-4 text-emerald-600" />
            <h4 className="text-xs font-black uppercase text-slate-900 dark:text-white">
              5. Test Saral GET Webhook Callback
            </h4>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-bold text-slate-500 block">
                request_order_id
              </label>
              <input
                type="text"
                value={whRequestOrderId}
                onChange={(e) => setWhRequestOrderId(e.target.value)}
                className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-bold"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 block">
                status
              </label>
              <select
                value={whStatus}
                onChange={(e) =>
                  setWhStatus(
                    e.target.value as 'Success' | 'Failed' | 'Refunded'
                  )
                }
                className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-bold"
              >
                <option value="Success">Success</option>
                <option value="Failed">Failed (Auto-Refund)</option>
                <option value="Refunded">Refunded (Auto-Refund)</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 block">
                order_id (Company ID)
              </label>
              <input
                type="text"
                value={whCompanyOrderId}
                onChange={(e) => setWhCompanyOrderId(e.target.value)}
                className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-bold"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 block">
                operator_id (Live ID)
              </label>
              <input
                type="text"
                value={whOperatorId}
                onChange={(e) => setWhOperatorId(e.target.value)}
                className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-bold"
              />
            </div>
          </div>
          <button
            onClick={handleTriggerWebhookCallback}
            disabled={whLoading}
            className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center gap-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>
              {whLoading
                ? 'Dispatching GET Webhook...'
                : `Trigger GET /api/saral/webhook (${whStatus})`}
            </span>
          </button>
        </div>
      </div>

      {/* Provider ID (provider_id) & Service ID (pass 1) Reference + Recent Complaints & Webhook Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Official Saral Recharge Provider Code Table (ID | Provider Details | Provider Code) */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-black uppercase text-slate-800 dark:text-slate-100">
              Official Saral Recharge Provider Codes (provider_id &amp; service_id = 1)
            </h4>
            <span className="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900/50 text-purple-800 dark:text-purple-200 text-[10px] font-black">
              10 Official Providers
            </span>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 max-h-64 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 text-[11px] font-black text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700 sticky top-0">
                <tr>
                  <th className="py-2 px-3 w-12">ID</th>
                  <th className="py-2 px-3">Provider Details</th>
                  <th className="py-2 px-3 text-right">Provider Code</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {(
                  saralConfig?.providerTable || [
                    { id: 1, operatorKey: 'bsnl_special', category: 'Mobile', label: 'Bsnl - Special Recharge', providerId: '6', serviceId: '1' },
                    { id: 2, operatorKey: 'airtel', category: 'Mobile', label: 'Airtel', providerId: '35', serviceId: '1' },
                    { id: 3, operatorKey: 'vi', category: 'Mobile', label: 'VI', providerId: '10', serviceId: '1' },
                    { id: 4, operatorKey: 'jio', category: 'Mobile', label: 'Reliance Jio', providerId: '8', serviceId: '1' },
                    { id: 5, operatorKey: 'bsnl', category: 'Mobile', label: 'Bsnl - Top Up', providerId: '7', serviceId: '1' },
                    { id: 6, operatorKey: 'airteldth', category: 'Dth', label: 'Airtel Digital Tv', providerId: '11', serviceId: '1' },
                    { id: 7, operatorKey: 'dishtv', category: 'Dth', label: 'Dish Tv', providerId: '12', serviceId: '1' },
                    { id: 8, operatorKey: 'sundirect', category: 'Dth', label: 'Sun Direct', providerId: '13', serviceId: '1' },
                    { id: 9, operatorKey: 'tataplay', category: 'Dth', label: 'Tata Sky', providerId: '14', serviceId: '1' },
                    { id: 10, operatorKey: 'd2h', category: 'Dth', label: 'Videocon D2h', providerId: '15', serviceId: '1' },
                  ]
                ).map((p, idx) => (
                  <tr
                    key={p.operatorKey}
                    className="hover:bg-purple-50/40 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2 px-3 font-bold text-slate-600 dark:text-slate-400">
                      {p.id ?? idx + 1}
                    </td>
                    <td className="py-2 px-3">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                        {p.category}
                      </span>
                      <span className="font-black text-slate-900 dark:text-white">
                        {p.label}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-purple-100 dark:bg-purple-900/50 text-purple-900 dark:text-purple-200 font-mono text-xs font-black">
                        {p.providerId}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Saral Complaints & Webhook Callback Logs */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
          <h4 className="text-xs font-black uppercase text-slate-800 dark:text-slate-100">
            Recent Saral Webhook Callbacks &amp; Complaints
          </h4>
          <div className="max-h-48 overflow-y-auto space-y-2">
            {(saralConfig?.webhookLogs || []).slice(0, 4).map((log) => (
              <div
                key={log.id}
                className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px]"
              >
                <div className="flex items-center justify-between">
                  <span className="font-black text-blue-700 dark:text-blue-300">
                    GET Webhook · {log.request_order_id}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-black ${
                      log.status === 'Success'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {log.status}
                  </span>
                </div>
                <p className="text-[10px] font-mono text-slate-500">
                  order_id: {log.order_id} · operator_id: {log.operator_id} · ₹
                  {log.amount}
                </p>
                <p className="text-[10px] text-slate-600 dark:text-slate-300 mt-0.5">
                  {log.outcome}
                </p>
              </div>
            ))}
            {(saralConfig?.complaints || []).slice(0, 3).map((cmp) => (
              <div
                key={cmp.complaintId}
                className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-slate-900 border border-amber-200 dark:border-slate-700 text-[11px]"
              >
                <div className="flex items-center justify-between">
                  <span className="font-black text-amber-900 dark:text-amber-300">
                    Complaint {cmp.complaintId} · Order: {cmp.orderId}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-black">
                    type: {cmp.type}
                  </span>
                </div>
                <p className="text-[10px] font-bold text-slate-700 dark:text-slate-300">
                  Subject: {cmp.subject}
                </p>
                <p className="text-[10px] text-slate-500">{cmp.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
