import React, { useMemo, useState } from 'react';
import {
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  ChevronRight,
  X,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  FileCode2,
  CreditCard,
  IndianRupee,
  Lock,
} from 'lucide-react';

export interface UnifiedRechargeTransaction {
  id: string;
  transactionId: string;
  txnRef: string;
  userId: string;
  category: string;
  operatorName: string;
  targetIdentifier: string;
  circle: string;
  planDescription: string;
  amount: number;
  commissionAmount: number;
  cashbackAmount?: number;
  ledgerType: 'debit' | 'credit';
  paymentMethod: 'Wallet' | 'PhonePe' | 'Paytm' | 'UPI';
  status: 'success' | 'pending' | 'failed' | 'refunded';
  canonicalStatus?: 'SUCCESS' | 'FAILED' | 'PENDING';
  saralCompanyOrderId?: string;
  apiTransactionId?: string;
  operatorRefId?: string;
  saralProviderId?: string;
  failureReason?: string;
  refundStatus?: 'none' | 'refunded' | 'not_applicable';
  refundTransactionId?: string;
  rawApiResponse?: Record<string, unknown> | string | null;
  statusHistory?: {
    status: string;
    source: string;
    reason: string;
    timestamp: string;
  }[];
  apiMode?: 'LIVE_API' | 'DEMO_MODE';
  createdAtIso?: string;
  updatedAtIso?: string;
  dateLabel?: string;
}

export function getCanonicalStatus(
  t: UnifiedRechargeTransaction
): 'SUCCESS' | 'FAILED' | 'PENDING' {
  if (t.canonicalStatus) return t.canonicalStatus;
  if (t.status === 'success') return 'SUCCESS';
  if (t.status === 'pending') return 'PENDING';
  return 'FAILED';
}

export function formatDateTimeIN(iso?: string, fallback?: string): string {
  if (!iso) return fallback || 'Just now';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return fallback || iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function getIsoDateOnly(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

interface TransactionDetailsModalProps {
  txn: UnifiedRechargeTransaction | null;
  onClose: () => void;
  onCheckLiveStatus: (txnRef: string) => Promise<void>;
  onRaiseComplaint?: (txn: UnifiedRechargeTransaction) => Promise<void>;
  isProcessing: boolean;
}

export const TransactionDetailsModal: React.FC<TransactionDetailsModalProps> = ({
  txn,
  onClose,
  onCheckLiveStatus,
  onRaiseComplaint,
  isProcessing,
}) => {
  if (!txn) return null;
  const st = getCanonicalStatus(txn);
  const rawDisplay =
    typeof txn.rawApiResponse === 'string'
      ? txn.rawApiResponse
      : txn.rawApiResponse
        ? JSON.stringify(txn.rawApiResponse, null, 2)
        : null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 shadow-2xl overflow-hidden my-auto">
        {/* Header Banner */}
        <div
          className={`p-4 text-white flex items-center justify-between ${
            st === 'SUCCESS'
              ? 'bg-gradient-to-r from-emerald-600 to-teal-700'
              : st === 'PENDING'
                ? 'bg-gradient-to-r from-amber-500 to-orange-600'
                : 'bg-gradient-to-r from-rose-600 to-red-700'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {st === 'SUCCESS' ? (
              <CheckCircle2 className="w-6 h-6" />
            ) : st === 'PENDING' ? (
              <Clock className="w-6 h-6 animate-pulse" />
            ) : (
              <XCircle className="w-6 h-6" />
            )}
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest opacity-90">
                Transaction Details · {txn.category.toUpperCase()}
              </p>
              <h3 className="text-base font-black">
                {st} · ₹{Number(txn.amount).toFixed(2)}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5 max-h-[75vh] overflow-y-auto text-xs">
          {/* Key Identifiers */}
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3.5 space-y-2">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-bold">Transaction ID</span>
              <span className="font-mono font-black text-slate-900 dark:text-white">
                {txn.transactionId || txn.txnRef}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-bold">Mobile / Account No.</span>
              <span className="font-mono font-black text-blue-700 dark:text-blue-300">
                {txn.targetIdentifier}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-bold">Operator</span>
              <span className="font-black text-slate-900 dark:text-white">
                {txn.operatorName}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-bold">Recharge Amount</span>
              <span className="font-black text-slate-900 dark:text-white">
                ₹{Number(txn.amount).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-bold">Payment Method</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {txn.paymentMethod || 'Wallet'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-bold">Commission / Cashback</span>
              <span className="font-black text-emerald-600 dark:text-emerald-400">
                ₹{Number(txn.commissionAmount || txn.cashbackAmount || 0).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-bold">Saral API Order ID</span>
              <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                {txn.apiTransactionId || txn.saralCompanyOrderId || 'Pending'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-bold">Operator Ref ID</span>
              <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                {txn.operatorRefId || '—'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-bold">Created Date & Time</span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {formatDateTimeIN(txn.createdAtIso, txn.dateLabel)}
              </span>
            </div>
            {txn.updatedAtIso && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 font-bold">Last Updated</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {formatDateTimeIN(txn.updatedAtIso)}
                </span>
              </div>
            )}
          </div>

          {/* Failure / Pending Reason */}
          {txn.failureReason && st !== 'SUCCESS' && (
            <div
              className={`rounded-2xl p-3 border space-y-1 ${
                st === 'FAILED'
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800'
                  : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800'
              }`}
            >
              <p
                className={`text-[10px] font-black uppercase ${
                  st === 'FAILED'
                    ? 'text-rose-700 dark:text-rose-300'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {st === 'FAILED' ? 'Failure Reason' : 'Pending Status Note'}
              </p>
              <p className="font-bold text-slate-800 dark:text-slate-100">
                {txn.failureReason}
              </p>
            </div>
          )}

          {/* Refund Status Card */}
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-blue-600" />
              <div>
                <p className="text-[10px] font-black uppercase text-slate-500">
                  Refund Status
                </p>
                <p className="font-black text-slate-900 dark:text-white">
                  {txn.refundStatus === 'refunded'
                    ? `REFUNDED (₹${Number(txn.amount).toFixed(2)})`
                    : st === 'PENDING'
                      ? 'Held Securely (No refund while Pending)'
                      : 'Not Applicable'}
                </p>
              </div>
            </div>
            {txn.refundTransactionId && (
              <span className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-mono text-[10px] font-black">
                {txn.refundTransactionId}
              </span>
            )}
          </div>

          {/* Status Timeline */}
          {txn.statusHistory && txn.statusHistory.length > 0 && (
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3 space-y-2">
              <p className="text-[10px] font-black uppercase text-slate-500">
                Audit Status Timeline
              </p>
              <div className="space-y-1.5">
                {txn.statusHistory.map((step, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-2 pb-1.5 border-b last:border-b-0 border-slate-200/70 dark:border-slate-700"
                  >
                    <div>
                      <span className="font-black text-blue-700 dark:text-blue-300">
                        {step.status} ({step.source})
                      </span>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        {step.reason}
                      </p>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">
                      {formatDateTimeIN(step.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Sanitized Raw API Response */}
          {rawDisplay && (
            <div className="rounded-2xl bg-slate-950 text-emerald-300 p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase text-slate-400">
                <FileCode2 className="w-3.5 h-3.5" />
                <span>Saved Saral API Response (Secrets Excluded)</span>
              </div>
              <pre className="text-[10px] font-mono whitespace-pre-wrap break-all max-h-36 overflow-y-auto">
                {rawDisplay}
              </pre>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2 pt-1">
            {st === 'PENDING' && (
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => onCheckLiveStatus(txn.txnRef)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs flex items-center justify-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
                <span>Check Live Saral Status</span>
              </button>
            )}
            {onRaiseComplaint && txn.category !== 'wallet_transfer' && (
              <button
                type="button"
                onClick={() => onRaiseComplaint(txn)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-black text-xs"
              >
                Raise Saral Complaint
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-white font-black text-xs"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// CUSTOMER TRANSACTION HISTORY PAGE
// ============================================================================

interface TransactionHistoryPanelProps {
  transactions: UnifiedRechargeTransaction[];
  isRefreshing: boolean;
  isProcessing: boolean;
  onRefresh: () => Promise<void> | void;
  onCheckPendingStatus: (txnRef: string) => Promise<void>;
  onRaiseComplaint: (txn: UnifiedRechargeTransaction) => Promise<void>;
}

export const TransactionHistoryPanel: React.FC<TransactionHistoryPanelProps> = ({
  transactions,
  isRefreshing,
  isProcessing,
  onRefresh,
  onCheckPendingStatus,
  onRaiseComplaint,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SUCCESS' | 'FAILED' | 'PENDING'>('ALL');
  const [dateRange, setDateRange] = useState<'ALL' | 'TODAY' | 'LAST_7' | 'CUSTOM'>('ALL');
  const [customDate, setCustomDate] = useState('');
  const [selectedTxnId, setSelectedTxnId] = useState<string | null>(null);
  const [pullStartY, setPullStartY] = useState<number | null>(null);
  const [pullHint, setPullHint] = useState(false);

  const selectedTxn = useMemo(
    () =>
      selectedTxnId
        ? transactions.find(
            (t) => t.transactionId === selectedTxnId || t.txnRef === selectedTxnId || t.id === selectedTxnId
          ) || null
        : null,
    [selectedTxnId, transactions]
  );

  const counts = useMemo(() => {
    let success = 0;
    let failed = 0;
    let pending = 0;
    for (const t of transactions) {
      const st = getCanonicalStatus(t);
      if (st === 'SUCCESS') success++;
      else if (st === 'PENDING') pending++;
      else failed++;
    }
    return { all: transactions.length, success, failed, pending };
  }, [transactions]);

  const filteredTxns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const todayStr = getIsoDateOnly(new Date().toISOString());
    const sevenDaysAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;

    return transactions.filter((t) => {
      const st = getCanonicalStatus(t);
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;

      if (q) {
        const match =
          (t.transactionId || '').toLowerCase().includes(q) ||
          (t.txnRef || '').toLowerCase().includes(q) ||
          (t.targetIdentifier || '').toLowerCase().includes(q) ||
          (t.operatorName || '').toLowerCase().includes(q) ||
          (t.apiTransactionId || t.saralCompanyOrderId || '').toLowerCase().includes(q);
        if (!match) return false;
      }

      if (dateRange === 'TODAY') {
        if (getIsoDateOnly(t.createdAtIso) !== todayStr) return false;
      } else if (dateRange === 'LAST_7') {
        const ts = t.createdAtIso ? new Date(t.createdAtIso).getTime() : 0;
        if (ts < sevenDaysAgoMs) return false;
      } else if (dateRange === 'CUSTOM' && customDate) {
        if (getIsoDateOnly(t.createdAtIso) !== customDate) return false;
      }

      return true;
    });
  }, [transactions, searchQuery, statusFilter, dateRange, customDate]);

  return (
    <div
      className="p-3.5 space-y-3.5"
      onTouchStart={(e) => {
        if (window.scrollY <= 4 && e.touches.length > 0) {
          setPullStartY(e.touches[0].clientY);
        }
      }}
      onTouchMove={(e) => {
        if (pullStartY !== null && e.touches.length > 0) {
          if (e.touches[0].clientY - pullStartY > 65) {
            setPullHint(true);
          }
        }
      }}
      onTouchEnd={() => {
        if (pullHint) {
          void onRefresh();
        }
        setPullStartY(null);
        setPullHint(false);
      }}
    >
      {/* Header + Pull-to-Refresh */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-black text-slate-900 dark:text-white">
            Transaction History
          </h2>
          <p className="text-[11px] text-slate-500">
            Synced permanently with Firestore & Saral Recharge API
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onRefresh()}
          disabled={isRefreshing}
          className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-blue-200 dark:border-slate-700 text-blue-700 dark:text-blue-300 text-[11px] font-black flex items-center gap-1.5 shadow-xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>{isRefreshing ? 'Syncing...' : 'Refresh'}</span>
        </button>
      </div>

      {pullHint && (
        <div className="text-center text-[11px] font-black text-blue-700 bg-blue-50 py-1.5 rounded-xl">
          Release to refresh transaction history...
        </div>
      )}

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by mobile number, Transaction ID, or operator..."
          className="w-full pl-9 pr-8 py-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-blue-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Status Filter Bar */}
      <div className="grid grid-cols-4 gap-1.5">
        {(
          [
            { id: 'ALL', label: `All (${counts.all})`, active: 'bg-blue-700 text-white' },
            { id: 'SUCCESS', label: `Success (${counts.success})`, active: 'bg-emerald-600 text-white' },
            { id: 'PENDING', label: `Pending (${counts.pending})`, active: 'bg-amber-500 text-slate-950' },
            { id: 'FAILED', label: `Failed (${counts.failed})`, active: 'bg-rose-600 text-white' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`py-2 px-1.5 rounded-xl text-[10px] font-black transition-all ${
              statusFilter === tab.id
                ? `${tab.active} shadow-xs`
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Date-wise Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-[10px] font-black text-slate-500 mr-0.5">
          <Calendar className="w-3.5 h-3.5" />
          Date:
        </span>
        {(
          [
            { id: 'ALL', label: 'All Dates' },
            { id: 'TODAY', label: 'Today' },
            { id: 'LAST_7', label: 'Last 7 Days' },
            { id: 'CUSTOM', label: 'Pick Date' },
          ] as const
        ).map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setDateRange(d.id)}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black ${
              dateRange === d.id
                ? 'bg-indigo-700 text-white'
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {d.label}
          </button>
        ))}
        {dateRange === 'CUSTOM' && (
          <input
            type="date"
            value={customDate}
            onChange={(e) => setCustomDate(e.target.value)}
            className="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-blue-300 dark:border-slate-600 text-[11px] font-bold text-slate-800 dark:text-white"
          />
        )}
      </div>

      {/* Transaction Cards */}
      {filteredTxns.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-blue-100 dark:border-slate-700 text-center space-y-2">
          <p className="text-xs font-black text-slate-700 dark:text-slate-200">
            No matching transactions found
          </p>
          <p className="text-[11px] text-slate-500">
            {transactions.length === 0
              ? 'Your real recharges and bill payments will appear here permanently.'
              : 'Try clearing the search query, status filter, or date range.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredTxns.map((t) => {
            const st = getCanonicalStatus(t);
            return (
              <div
                key={t.id}
                onClick={() => setSelectedTxnId(t.transactionId || t.txnRef)}
                className="bg-white dark:bg-slate-800 rounded-2xl p-3.5 border border-blue-100 dark:border-slate-700 shadow-xs space-y-2 cursor-pointer hover:border-blue-400 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-blue-50 dark:bg-slate-700 text-blue-700 dark:text-blue-300">
                        {t.category.toUpperCase()}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-slate-500">
                        {t.transactionId || t.txnRef}
                      </span>
                    </div>
                    <h4 className="text-xs font-black text-slate-900 dark:text-white mt-1 truncate">
                      {t.operatorName} · {t.targetIdentifier}
                    </h4>
                    <p className="text-[10px] text-slate-500 font-semibold mt-0.5">
                      {formatDateTimeIN(t.createdAtIso, t.dateLabel)} · Paid via{' '}
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        {t.paymentMethod || 'Wallet'}
                      </span>
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-sm font-black text-slate-900 dark:text-white">
                      ₹{Number(t.amount).toFixed(2)}
                    </p>
                    {Number(t.commissionAmount || t.cashbackAmount || 0) > 0 && st === 'SUCCESS' && (
                      <p className="text-[10px] font-extrabold text-emerald-600">
                        +₹{Number(t.commissionAmount || t.cashbackAmount || 0).toFixed(2)} Comm.
                      </p>
                    )}
                    <span
                      className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        st === 'SUCCESS'
                          ? 'bg-emerald-100 text-emerald-800'
                          : st === 'PENDING'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {st}
                    </span>
                  </div>
                </div>

                {/* Failure Reason & Refund Indicator */}
                {st === 'FAILED' && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                    <span className="font-bold text-rose-700 dark:text-rose-300 truncate max-w-[65%]">
                      {t.failureReason || 'Failed at operator switch'}
                    </span>
                    {t.refundStatus === 'refunded' ? (
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-black">
                        REFUNDED · {t.refundTransactionId || 'Wallet'}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-black">
                        Refund: {t.refundStatus || 'none'}
                      </span>
                    )}
                  </div>
                )}

                {/* Pending Action Row */}
                {st === 'PENDING' && (
                  <div
                    className="pt-2 border-t border-amber-200 dark:border-slate-700 flex items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                      Pending — auto-checking Saral status
                    </span>
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => void onCheckPendingStatus(t.txnRef)}
                      className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[10px] font-black"
                    >
                      Check Live Status
                    </button>
                  </div>
                )}

                {/* Footer Tap-for-Details Row */}
                <div className="pt-1.5 border-t border-slate-100 dark:border-slate-700/70 flex items-center justify-between text-[10px]">
                  <span className="font-mono text-slate-400">
                    API Order: {t.apiTransactionId || t.saralCompanyOrderId || '—'}
                  </span>
                  <span className="font-black text-blue-700 dark:text-blue-300 inline-flex items-center gap-0.5">
                    Details <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Transaction Details Modal */}
      <TransactionDetailsModal
        txn={selectedTxn}
        onClose={() => setSelectedTxnId(null)}
        onCheckLiveStatus={onCheckPendingStatus}
        onRaiseComplaint={onRaiseComplaint}
        isProcessing={isProcessing}
      />
    </div>
  );
};

// ============================================================================
// ADMIN PANEL RECHARGE METRICS & SEARCH MONITOR (AUTHORIZED ADMIN ONLY)
// ============================================================================

interface AdminRechargeMetricsPanelProps {
  isAuthorizedAdmin: boolean;
  adminEmail: string;
  transactions: UnifiedRechargeTransaction[];
  isProcessing: boolean;
  onRefresh: () => Promise<void> | void;
  onCheckPendingStatus: (txnRef: string) => Promise<void>;
  onSignInAdmin: () => void;
}

export const AdminRechargeMetricsPanel: React.FC<
  AdminRechargeMetricsPanelProps
> = ({
  isAuthorizedAdmin,
  adminEmail,
  transactions,
  isProcessing,
  onRefresh,
  onCheckPendingStatus,
  onSignInAdmin,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SUCCESS' | 'PENDING' | 'FAILED'>('ALL');
  const [selectedTxnId, setSelectedTxnId] = useState<string | null>(null);

  const rechargeOnly = useMemo(
    () =>
      transactions.filter(
        (t) =>
          t.category !== 'wallet_transfer' &&
          t.category !== 'wallet_withdraw' &&
          t.category !== 'wallet_add'
      ),
    [transactions]
  );

  const metrics = useMemo(() => {
    let totalCount = 0;
    let successCount = 0;
    let failedCount = 0;
    let pendingCount = 0;
    let totalAmount = 0;
    let refundCount = 0;
    let totalRefundAmount = 0;

    for (const t of rechargeOnly) {
      totalCount++;
      totalAmount += Number(t.amount || 0);
      const st = getCanonicalStatus(t);
      if (st === 'SUCCESS') successCount++;
      else if (st === 'PENDING') pendingCount++;
      else failedCount++;
      if (t.refundStatus === 'refunded') {
        refundCount++;
        totalRefundAmount += Number(t.amount || 0);
      }
    }

    return {
      totalCount,
      successCount,
      failedCount,
      pendingCount,
      totalAmount,
      refundCount,
      totalRefundAmount,
    };
  }, [rechargeOnly]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rechargeOnly.filter((t) => {
      const st = getCanonicalStatus(t);
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (q) {
        return (
          (t.transactionId || t.txnRef).toLowerCase().includes(q) ||
          (t.targetIdentifier || '').toLowerCase().includes(q) ||
          (t.operatorName || '').toLowerCase().includes(q) ||
          (t.apiTransactionId || t.saralCompanyOrderId || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rechargeOnly, search, statusFilter]);

  const selectedTxn = useMemo(
    () =>
      selectedTxnId
        ? rechargeOnly.find(
            (t) => t.transactionId === selectedTxnId || t.txnRef === selectedTxnId
          ) || null
        : null,
    [selectedTxnId, rechargeOnly]
  );

  if (!isAuthorizedAdmin) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border-2 border-rose-200 dark:border-rose-900 text-center space-y-3">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="text-base font-black text-slate-900 dark:text-white">
          Restricted Admin Access
        </h3>
        <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto">
          Recharge analytics, refund ledgers, and cross-user transaction monitoring are restricted strictly to verified Admin accounts ({adminEmail || 'www.maa365@gmail.com'}).
        </p>
        <button
          type="button"
          onClick={onSignInAdmin}
          className="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-black"
        >
          Sign In with Authorized Admin Account
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-blue-200 dark:border-slate-800 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" /> Verified Admin View
          </span>
          <h3 className="text-base font-black">
            Recharge Status Analytics & Refund Monitor
          </h3>
          <p className="text-xs text-slate-500">
            Live metrics computed from permanent recharge_transactions records.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onRefresh()}
          className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black inline-flex items-center gap-1.5 self-start"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Sync Records</span>
        </button>
      </div>

      {/* 6 Required Admin KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-3 rounded-2xl bg-blue-50 dark:bg-slate-800 border border-blue-200 dark:border-slate-700">
          <p className="text-[10px] font-black uppercase text-blue-700 dark:text-blue-300">
            Total Recharges
          </p>
          <p className="text-xl font-black text-slate-900 dark:text-white mt-0.5">
            {metrics.totalCount}
          </p>
        </div>
        <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
          <p className="text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-300">
            Successful
          </p>
          <p className="text-xl font-black text-emerald-700 dark:text-emerald-300 mt-0.5">
            {metrics.successCount}
          </p>
        </div>
        <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
          <p className="text-[10px] font-black uppercase text-rose-700 dark:text-rose-300">
            Failed
          </p>
          <p className="text-xl font-black text-rose-700 dark:text-rose-300 mt-0.5">
            {metrics.failedCount}
          </p>
        </div>
        <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
          <p className="text-[10px] font-black uppercase text-amber-700 dark:text-amber-300">
            Pending
          </p>
          <p className="text-xl font-black text-amber-700 dark:text-amber-300 mt-0.5">
            {metrics.pendingCount}
          </p>
        </div>
        <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800">
          <p className="text-[10px] font-black uppercase text-indigo-700 dark:text-indigo-300 flex items-center gap-0.5">
            <IndianRupee className="w-3 h-3" /> Total Amount
          </p>
          <p className="text-lg font-black text-indigo-800 dark:text-indigo-200 mt-0.5">
            ₹{metrics.totalAmount.toFixed(2)}
          </p>
        </div>
        <div className="p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800">
          <p className="text-[10px] font-black uppercase text-purple-700 dark:text-purple-300">
            Total Refunds ({metrics.refundCount})
          </p>
          <p className="text-lg font-black text-purple-800 dark:text-purple-200 mt-0.5">
            ₹{metrics.totalRefundAmount.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Admin Search & Filter Row */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by mobile number, Transaction ID, or Saral Order ID..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {(['ALL', 'SUCCESS', 'PENDING', 'FAILED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-2 rounded-xl text-xs font-black ${
                statusFilter === st
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Transactions Table / Cards */}
      {filtered.length === 0 ? (
        <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800 text-center text-xs font-bold text-slate-500">
          No recharge transactions match your current filter.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((t) => {
            const st = getCanonicalStatus(t);
            return (
              <div
                key={t.id}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                      {t.transactionId || t.txnRef}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500">
                      {formatDateTimeIN(t.createdAtIso, t.dateLabel)}
                    </span>
                  </div>
                  <p className="text-xs font-black">
                    {t.operatorName} · {t.targetIdentifier} · ₹
                    {Number(t.amount).toFixed(2)}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Payment: {t.paymentMethod || 'Wallet'} · API Order:{' '}
                    {t.apiTransactionId || t.saralCompanyOrderId || '—'} · Refund:{' '}
                    {t.refundStatus === 'refunded'
                      ? `REFUNDED (${t.refundTransactionId})`
                      : t.refundStatus || 'none'}
                  </p>
                  {t.failureReason && st !== 'SUCCESS' && (
                    <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span>{t.failureReason}</span>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black uppercase ${
                      st === 'SUCCESS'
                        ? 'bg-emerald-100 text-emerald-800'
                        : st === 'PENDING'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {st}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedTxnId(t.transactionId || t.txnRef)}
                    className="px-3 py-1 rounded-xl bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-xs font-bold flex items-center gap-1"
                  >
                    <CreditCard className="w-3 h-3" /> Details
                  </button>
                  {st === 'PENDING' && (
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => void onCheckPendingStatus(t.txnRef)}
                      className="px-3 py-1 rounded-xl bg-blue-600 text-white text-xs font-bold"
                    >
                      Check Live Status
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TransactionDetailsModal
        txn={selectedTxn}
        onClose={() => setSelectedTxnId(null)}
        onCheckLiveStatus={onCheckPendingStatus}
        isProcessing={isProcessing}
      />
    </div>
  );
};
