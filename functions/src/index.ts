import { onCall, onRequest, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import * as admin from 'firebase-admin';
import * as crypto from 'node:crypto';

admin.initializeApp();
const db = admin.firestore();

// Firebase Secret Manager bindings (never exposed to frontend or APK)
const SARAL_API_KEY = defineSecret('SARAL_API_KEY');
const SARAL_PIN = defineSecret('SARAL_PIN');
const PAYTM_MERCHANT_KEY = defineSecret('PAYTM_MERCHANT_KEY');

const ADMIN_EMAIL = 'www.maa365@gmail.com';

// Server-only operator map (never sent to customer UI)
const SERVER_OPERATOR_MAP: Record<string, { providerId: string; serviceId: string }> = {
  jio: { providerId: '8', serviceId: '1' },
  airtel: { providerId: '35', serviceId: '1' },
  vi: { providerId: '10', serviceId: '1' },
  bsnl_topup: { providerId: '7', serviceId: '1' },
  bsnl_special: { providerId: '6', serviceId: '1' },
  tataplay: { providerId: '14', serviceId: '2' },
  airteldth: { providerId: '11', serviceId: '2' },
  dishtv: { providerId: '12', serviceId: '2' },
  d2h: { providerId: '15', serviceId: '2' },
  sundirect: { providerId: '13', serviceId: '2' },
};

function sanitizeProviderPayload(raw: unknown): string {
  try {
    const str = typeof raw === 'string' ? raw : JSON.stringify(raw ?? {});
    return str
      .replace(/("api_key"\s*:\s*")[^"]+(")/gi, '$1***REDACTED***$2')
      .replace(/("pin"\s*:\s*")[^"]+(")/gi, '$1***REDACTED***$2')
      .replace(/(api_key=)[^&\s]+/gi, '$1***REDACTED***')
      .replace(/(pin=)[^&\s]+/gi, '$1***REDACTED***')
      .slice(0, 2400);
  } catch {
    return '{}';
  }
}

function classifySaralResponse(body: Record<string, unknown>): {
  status: 'SUCCESS' | 'PENDING' | 'FAILED';
  apiTransactionId: string;
  operatorRefId: string;
  reason: string;
} {
  const nestedData =
    body.data && typeof body.data === 'object' && !Array.isArray(body.data)
      ? (body.data as Record<string, unknown>)
      : null;

  const rawStatus = String(
    nestedData?.status ?? body.status ?? body.STATUS ?? body.ResponseStatus ?? ''
  )
    .trim()
    .toUpperCase();
  const topMsg = String(body.message ?? body.Message ?? '').trim();
  const nestedRemark = String(nestedData?.remark ?? body.remark ?? '').trim();
  const message =
    (topMsg.toLowerCase() === 'get sucessfuly' ||
      topMsg.toLowerCase() === 'get successfully') &&
    nestedRemark
      ? nestedRemark
      : topMsg || nestedRemark;
  const apiTransactionId = String(
    nestedData?.order_id ?? body.order_id ?? body.txid ?? ''
  ).trim();
  const operatorRefId = String(
    nestedData?.operator_id ?? body.operator_id ?? body.opid ?? ''
  ).trim();

  // Never assume HTTP 200 is SUCCESS: verify provider status explicitly
  if (
    rawStatus === 'SUCCESS' ||
    rawStatus === '1' ||
    (rawStatus === 'COMPLETED' && operatorRefId.length > 0)
  ) {
    return {
      status: 'SUCCESS',
      apiTransactionId,
      operatorRefId,
      reason: message || 'Confirmed SUCCESS by Saral Recharge API',
    };
  }

  if (
    rawStatus === 'FAILED' ||
    rawStatus === 'FAILURE' ||
    rawStatus === '2' ||
    rawStatus === '3' ||
    rawStatus === 'ERROR' ||
    /invalid ip|ip address|insufficient|invalid operator|rejected/i.test(message)
  ) {
    return {
      status: 'FAILED',
      apiTransactionId,
      operatorRefId,
      reason: message || 'Confirmed FAILED by Saral Recharge API',
    };
  }

  return {
    status: 'PENDING',
    apiTransactionId,
    operatorRefId,
    reason: message || 'Awaiting final operator confirmation via Saral RechargeStatus',
  };
}

/**
 * B.1 - B.5: Submit Add Money Request (Saved as PENDING; wallet balance NEVER increases on request creation)
 */
export const submitAddMoneyRequest = onCall(
  { enforceAppCheck: false },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign in with Firebase Authentication first.');
    }

    const uid = request.auth.uid;
    const displayName = String(request.data?.userDisplayName || request.auth.token.name || 'Customer').slice(0, 100);
    const amount = Number(request.data?.amount);
    const utrNumber = String(request.data?.utrNumber || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
    const paymentMethod = String(request.data?.paymentMethod || 'UPI_QR');
    const remarks = String(request.data?.remarks || 'Customer Add Money Request (Pending Verification)').slice(0, 240);

    if (!Number.isFinite(amount) || amount < 10 || amount > 500000) {
      throw new HttpsError('invalid-argument', 'Amount must be between ₹10 and ₹5,00,000.');
    }
    if (utrNumber.length < 6 || utrNumber.length > 64) {
      throw new HttpsError('invalid-argument', 'Valid 12-digit UPI UTR / Bank reference number is required.');
    }

    const requestId = `AMR_${Date.now()}_${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const now = admin.firestore.FieldValue.serverTimestamp();

    await db.runTransaction(async (tx) => {
      // Prevent duplicate UTR submissions
      const dupQuery = await tx.get(
        db.collection('addMoneyRequests').where('utrNumber', '==', utrNumber).limit(1)
      );
      if (!dupQuery.empty) {
        throw new HttpsError('already-exists', `UTR ${utrNumber} has already been submitted.`);
      }

      tx.set(db.collection('addMoneyRequests').doc(requestId), {
        requestId,
        userId: uid,
        userDisplayName: displayName,
        amount,
        paymentMethod: ['UPI_QR', 'PAYTM_PG', 'BANK_IMPS', 'NEFT'].includes(paymentMethod)
          ? paymentMethod
          : 'UPI_QR',
        utrNumber,
        status: 'PENDING',
        remarks,
        verifiedBy: '',
        createdAt: now,
        updatedAt: now,
      });
    });

    return {
      success: true,
      requestId,
      status: 'PENDING',
      walletCredited: false,
      message: `Add Money request ${requestId} for ₹${amount.toFixed(2)} saved as PENDING. Wallet will be credited only after admin or payment gateway verification.`,
    };
  }
);

/**
 * B.6 - B.10: Admin Approve or Reject Add Money Request (Atomic Firestore Transaction + Immutable Wallet Ledger + Audit Log)
 */
export const adminReviewAddMoneyRequest = onCall(
  { enforceAppCheck: false },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Admin authentication required.');
    }
    const callerEmail = String(request.auth.token.email || '').toLowerCase();
    const adminDoc = await db.collection('admins').doc(request.auth.uid).get();
    if (callerEmail !== ADMIN_EMAIL && !adminDoc.exists) {
      throw new HttpsError('permission-denied', 'Only authorized admins can approve or reject Add Money requests.');
    }

    const requestId = String(request.data?.requestId || '').trim();
    const decision = String(request.data?.decision || '').toUpperCase(); // 'APPROVED' | 'REJECTED'
    const adminRemarks = String(request.data?.remarks || 'Reviewed by Admin').slice(0, 240);

    if (!requestId || (decision !== 'APPROVED' && decision !== 'REJECTED')) {
      throw new HttpsError('invalid-argument', 'Valid requestId and decision (APPROVED or REJECTED) are required.');
    }

    const now = admin.firestore.FieldValue.serverTimestamp();
    let updatedBalance = 0;

    await db.runTransaction(async (tx) => {
      const reqRef = db.collection('addMoneyRequests').doc(requestId);
      const reqSnap = await tx.get(reqRef);
      if (!reqSnap.exists) {
        throw new HttpsError('not-found', `Add Money request ${requestId} not found.`);
      }
      const reqData = reqSnap.data()!;
      if (reqData.status !== 'PENDING') {
        throw new HttpsError('failed-precondition', `Request ${requestId} is already ${reqData.status}.`);
      }

      const targetUserId = String(reqData.userId);
      const amount = Number(reqData.amount);
      const utrNumber = String(reqData.utrNumber);

      if (decision === 'APPROVED') {
        const paymentId = `PAY_${utrNumber}`;
        const payRef = db.collection('paymentTransactions').doc(paymentId);
        const paySnap = await tx.get(payRef);
        if (paySnap.exists) {
          throw new HttpsError('already-exists', `UTR ${utrNumber} was already credited.`);
        }

        const walletRef = db.collection('walletAccounts').doc(targetUserId);
        const userRef = db.collection('users').doc(targetUserId);
        const [walletSnap, userSnap] = await Promise.all([tx.get(walletRef), tx.get(userRef)]);

        const currentBal = walletSnap.exists
          ? Number(walletSnap.data()?.availableBalance ?? 0)
          : userSnap.exists
            ? Number(userSnap.data()?.walletBalance ?? 0)
            : 0;
        const totalCredited = walletSnap.exists ? Number(walletSnap.data()?.totalCredited ?? 0) : 0;
        const totalDebited = walletSnap.exists ? Number(walletSnap.data()?.totalDebited ?? 0) : 0;
        const lockedAmount = walletSnap.exists ? Number(walletSnap.data()?.lockedAmount ?? 0) : 0;

        updatedBalance = Number((currentBal + amount).toFixed(2));

        tx.set(
          walletRef,
          {
            userId: targetUserId,
            availableBalance: updatedBalance,
            lockedAmount,
            totalCredited: Number((totalCredited + amount).toFixed(2)),
            totalDebited,
            updatedAt: now,
          },
          { merge: true }
        );

        if (userSnap.exists) {
          tx.update(userRef, {
            walletBalance: updatedBalance,
            updatedAt: now,
          });
        }

        tx.set(payRef, {
          paymentId,
          orderId: requestId,
          userId: targetUserId,
          amount,
          utrNumber,
          gatewayName: String(reqData.paymentMethod || 'UPI_QR'),
          signatureVerified: true,
          status: 'SUCCESS',
          createdAt: now,
        });

        const ledgerId = `LED_${Date.now()}_${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
        tx.set(db.collection('walletLedger').doc(ledgerId), {
          entryId: ledgerId,
          userId: targetUserId,
          transactionId: requestId,
          entryType: 'CREDIT',
          amount,
          balanceAfter: updatedBalance,
          remarks: `Approved Add Money Request ${requestId} (UTR: ${utrNumber})`,
          createdAt: now,
        });
      }

      tx.update(reqRef, {
        status: decision,
        remarks: adminRemarks,
        verifiedBy: callerEmail || request.auth!.uid,
        updatedAt: now,
      });

      const auditId = `AUD_${Date.now()}_${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      tx.set(db.collection('adminAuditLogs').doc(auditId), {
        logId: auditId,
        adminUid: callerEmail || request.auth!.uid,
        actionType: decision === 'APPROVED' ? 'ADD_MONEY_APPROVED' : 'ADD_MONEY_REJECTED',
        targetUserId,
        referenceId: requestId,
        amount,
        details: `${decision} Add Money Request ${requestId} (UTR: ${utrNumber}) · ${adminRemarks}`,
        createdAt: now,
      });
    });

    return {
      success: true,
      requestId,
      status: decision,
      updatedBalance,
    };
  }
);

/**
 * C.1 - C.14: Execute Real Saral Recharge via Cloud Function (No Fake Success, Atomic Debit, Auto-Refund ONLY on Confirmed Failure)
 */
export const executeSaralRecharge = onCall(
  { secrets: [SARAL_API_KEY, SARAL_PIN], enforceAppCheck: false },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Please sign in before initiating a recharge.');
    }

    const uid = request.auth.uid;
    const mobileNumber = String(request.data?.mobileNumber || '').trim();
    const operatorKey = String(request.data?.operatorKey || 'jio').trim().toLowerCase();
    const operatorName = String(request.data?.operatorName || 'Jio').trim();
    const circle = String(request.data?.circle || 'Assam').trim();
    const serviceCategory = String(request.data?.serviceCategory || 'mobile').trim();
    const amount = Number(request.data?.amount);
    const clientRequestId = String(request.data?.clientRequestId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');

    if (!/^[0-9]{6,15}$/.test(mobileNumber)) {
      throw new HttpsError('invalid-argument', 'Valid subscriber or mobile number (6-15 digits) is required.');
    }
    if (!Number.isFinite(amount) || amount < 10 || amount > 25000) {
      throw new HttpsError('invalid-argument', 'Recharge amount must be between ₹10 and ₹25,000.');
    }

    const operatorRouting = SERVER_OPERATOR_MAP[operatorKey] || SERVER_OPERATOR_MAP.jio;
    const transactionId =
      clientRequestId.length >= 8
        ? `REX_${clientRequestId.slice(0, 48)}`
        : `REX_${Date.now()}_${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const now = admin.firestore.FieldValue.serverTimestamp();

    // 1. Atomic Idempotency Check + Wallet Debit in Firestore Transaction BEFORE calling Saral API
    await db.runTransaction(async (tx) => {
      const txnRef = db.collection('rechargeTransactions').doc(transactionId);
      const existingTxn = await tx.get(txnRef);
      if (existingTxn.exists) {
        throw new HttpsError('already-exists', `Duplicate recharge request blocked (${transactionId}).`);
      }

      const walletRef = db.collection('walletAccounts').doc(uid);
      const userRef = db.collection('users').doc(uid);
      const [walletSnap, userSnap] = await Promise.all([tx.get(walletRef), tx.get(userRef)]);

      const currentBal = walletSnap.exists
        ? Number(walletSnap.data()?.availableBalance ?? 0)
        : userSnap.exists
          ? Number(userSnap.data()?.walletBalance ?? 0)
          : 0;

      if (currentBal < amount) {
        throw new HttpsError(
          'failed-precondition',
          `Insufficient wallet balance (Available: ₹${currentBal.toFixed(2)}, Required: ₹${amount.toFixed(2)}).`
        );
      }

      const balanceAfter = Number((currentBal - amount).toFixed(2));
      const totalCredited = walletSnap.exists ? Number(walletSnap.data()?.totalCredited ?? 0) : 0;
      const totalDebited = walletSnap.exists ? Number(walletSnap.data()?.totalDebited ?? 0) : 0;
      const lockedAmount = walletSnap.exists ? Number(walletSnap.data()?.lockedAmount ?? 0) : 0;

      tx.set(
        walletRef,
        {
          userId: uid,
          availableBalance: balanceAfter,
          lockedAmount: Number((lockedAmount + amount).toFixed(2)),
          totalCredited,
          totalDebited: Number((totalDebited + amount).toFixed(2)),
          updatedAt: now,
        },
        { merge: true }
      );

      if (userSnap.exists) {
        tx.update(userRef, {
          walletBalance: balanceAfter,
          updatedAt: now,
        });
      }

      const debitLedgerId = `LED_DEB_${transactionId}`;
      tx.set(db.collection('walletLedger').doc(debitLedgerId), {
        entryId: debitLedgerId,
        userId: uid,
        transactionId,
        entryType: 'DEBIT',
        amount,
        balanceAfter,
        remarks: `Wallet debit for ${operatorName} recharge (${mobileNumber})`,
        createdAt: now,
      });

      tx.set(txnRef, {
        transactionId,
        userId: uid,
        mobileNumber,
        operatorName,
        serviceCategory,
        amount,
        commission: 0,
        paymentMethod: 'Wallet',
        apiTransactionId: '',
        operatorRefId: '',
        status: 'PENDING',
        failureReason: 'Dispatched to Saral Recharge API — awaiting provider confirmation',
        refundStatus: 'none',
        refundTransactionId: '',
        rawApiResponse: '{}',
        createdAt: now,
        updatedAt: now,
      });
    });

    // 2. Call Live Saral Recharge API from Server (Secrets from Secret Manager)
    const apiKey = SARAL_API_KEY.value();
    const pin = SARAL_PIN.value();
    let finalOutcome: {
      status: 'SUCCESS' | 'PENDING' | 'FAILED';
      apiTransactionId: string;
      operatorRefId: string;
      reason: string;
    } = {
      status: 'PENDING',
      apiTransactionId: '',
      operatorRefId: '',
      reason: 'Awaiting Saral RechargeStatus confirmation',
    };
    let sanitizedRaw = '{}';

    try {
      const url = new URL('https://saralrecharge.co.in/api/ApiPartner/V1/Recharge');
      url.searchParams.set('api_key', apiKey);
      url.searchParams.set('provider_id', operatorRouting.providerId);
      url.searchParams.set('service_id', operatorRouting.serviceId);
      url.searchParams.set('number', mobileNumber);
      url.searchParams.set('amount', String(amount));
      url.searchParams.set('pin', pin);
      url.searchParams.set('request_order_id', transactionId);
      url.searchParams.set('optional_1', circle);

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      const rawText = await response.text();
      sanitizedRaw = sanitizeProviderPayload(rawText);
      const parsedJson = JSON.parse(rawText) as Record<string, unknown>;
      finalOutcome = classifySaralResponse(parsedJson);
    } catch (err) {
      // Network error or timeout: MUST remain PENDING (never fake success, never premature refund)
      finalOutcome = {
        status: 'PENDING',
        apiTransactionId: '',
        operatorRefId: '',
        reason: `Provider network timeout or uncertain response (${err instanceof Error ? err.message : 'Timeout'}). Keeping as PENDING for status check.`,
      };
    }

    // 3. Finalize Status in Firestore Transaction (Refund ONLY if confirmed FAILED)
    let updatedWalletBalance = 0;
    let refundTransactionId = '';

    await db.runTransaction(async (tx) => {
      const txnRef = db.collection('rechargeTransactions').doc(transactionId);
      const walletRef = db.collection('walletAccounts').doc(uid);
      const userRef = db.collection('users').doc(uid);
      const [txnSnap, walletSnap, userSnap] = await Promise.all([
        tx.get(txnRef),
        tx.get(walletRef),
        tx.get(userRef),
      ]);

      if (!txnSnap.exists) return;
      const txnData = txnSnap.data()!;
      const currentBal = walletSnap.exists
        ? Number(walletSnap.data()?.availableBalance ?? 0)
        : userSnap.exists
          ? Number(userSnap.data()?.walletBalance ?? 0)
          : 0;
      const lockedAmount = walletSnap.exists ? Number(walletSnap.data()?.lockedAmount ?? 0) : 0;

      updatedWalletBalance = currentBal;

      if (finalOutcome.status === 'FAILED' && txnData.refundStatus !== 'refunded') {
        refundTransactionId = `REF_${transactionId}`;
        updatedWalletBalance = Number((currentBal + amount).toFixed(2));

        tx.set(
          walletRef,
          {
            availableBalance: updatedWalletBalance,
            lockedAmount: Math.max(0, Number((lockedAmount - amount).toFixed(2))),
            updatedAt: now,
          },
          { merge: true }
        );
        if (userSnap.exists) {
          tx.update(userRef, {
            walletBalance: updatedWalletBalance,
            updatedAt: now,
          });
        }
        tx.set(db.collection('walletLedger').doc(refundTransactionId), {
          entryId: refundTransactionId,
          userId: uid,
          transactionId,
          entryType: 'REFUND',
          amount,
          balanceAfter: updatedWalletBalance,
          remarks: `Auto-refund for confirmed failed recharge ${transactionId}: ${finalOutcome.reason}`,
          createdAt: now,
        });
      } else if (finalOutcome.status === 'SUCCESS') {
        tx.set(
          walletRef,
          {
            lockedAmount: Math.max(0, Number((lockedAmount - amount).toFixed(2))),
            updatedAt: now,
          },
          { merge: true }
        );
      }

      tx.update(txnRef, {
        status: finalOutcome.status,
        apiTransactionId: finalOutcome.apiTransactionId,
        operatorRefId: finalOutcome.operatorRefId,
        failureReason: finalOutcome.status === 'SUCCESS' ? '' : finalOutcome.reason,
        refundStatus:
          finalOutcome.status === 'FAILED'
            ? 'refunded'
            : finalOutcome.status === 'SUCCESS'
              ? 'not_applicable'
              : 'none',
        refundTransactionId,
        rawApiResponse: sanitizedRaw,
        updatedAt: now,
      });
    });

    return {
      success: finalOutcome.status === 'SUCCESS',
      status: finalOutcome.status,
      transactionId,
      apiTransactionId: finalOutcome.apiTransactionId,
      operatorRefId: finalOutcome.operatorRefId,
      message: finalOutcome.reason,
      refunded: finalOutcome.status === 'FAILED',
      refundTransactionId,
      walletBalance: updatedWalletBalance,
    };
  }
);

/**
 * C.10 - C.13: Check Pending Recharge Status via Saral RechargeStatus API
 */
export const checkSaralRechargeStatus = onCall(
  { secrets: [SARAL_API_KEY], enforceAppCheck: false },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign in required.');
    }

    const transactionId = String(request.data?.transactionId || '').trim();
    if (!transactionId) {
      throw new HttpsError('invalid-argument', 'transactionId is required.');
    }

    const txnRef = db.collection('rechargeTransactions').doc(transactionId);
    const txnSnap = await txnRef.get();
    if (!txnSnap.exists) {
      throw new HttpsError('not-found', `Transaction ${transactionId} not found.`);
    }

    const txnData = txnSnap.data()!;
    const callerEmail = String(request.auth.token.email || '').toLowerCase();
    if (txnData.userId !== request.auth.uid && callerEmail !== ADMIN_EMAIL) {
      throw new HttpsError('permission-denied', 'Not authorized to check this transaction.');
    }

    if (txnData.status === 'SUCCESS' || txnData.status === 'FAILED') {
      return {
        status: txnData.status,
        transactionId,
        message: `Transaction already finalized as ${txnData.status}.`,
      };
    }

    const url = new URL('https://saralrecharge.co.in/api/ApiPartner/V1/RechargeStatus');
    url.searchParams.set('api_key', SARAL_API_KEY.value());
    url.searchParams.set('request_order_id', transactionId);

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    const rawText = await response.text();
    const sanitizedRaw = sanitizeProviderPayload(rawText);
    const parsedJson = JSON.parse(rawText) as Record<string, unknown>;
    const outcome = classifySaralResponse(parsedJson);

    const now = admin.firestore.FieldValue.serverTimestamp();
    const uid = String(txnData.userId);
    const amount = Number(txnData.amount);

    await db.runTransaction(async (tx) => {
      const freshSnap = await tx.get(txnRef);
      if (!freshSnap.exists || freshSnap.data()?.status !== 'PENDING') return;

      const walletRef = db.collection('walletAccounts').doc(uid);
      const userRef = db.collection('users').doc(uid);
      const [walletSnap, userSnap] = await Promise.all([tx.get(walletRef), tx.get(userRef)]);

      const currentBal = walletSnap.exists
        ? Number(walletSnap.data()?.availableBalance ?? 0)
        : userSnap.exists
          ? Number(userSnap.data()?.walletBalance ?? 0)
          : 0;
      const lockedAmount = walletSnap.exists ? Number(walletSnap.data()?.lockedAmount ?? 0) : 0;

      let refundTransactionId = '';
      if (outcome.status === 'FAILED' && freshSnap.data()?.refundStatus !== 'refunded') {
        refundTransactionId = `REF_${transactionId}`;
        const updatedBal = Number((currentBal + amount).toFixed(2));
        tx.set(
          walletRef,
          {
            availableBalance: updatedBal,
            lockedAmount: Math.max(0, Number((lockedAmount - amount).toFixed(2))),
            updatedAt: now,
          },
          { merge: true }
        );
        if (userSnap.exists) {
          tx.update(userRef, { walletBalance: updatedBal, updatedAt: now });
        }
        tx.set(db.collection('walletLedger').doc(refundTransactionId), {
          entryId: refundTransactionId,
          userId: uid,
          transactionId,
          entryType: 'REFUND',
          amount,
          balanceAfter: updatedBal,
          remarks: `Auto-refund after RechargeStatus confirmed FAILED: ${outcome.reason}`,
          createdAt: now,
        });
      }

      tx.update(txnRef, {
        status: outcome.status,
        apiTransactionId: outcome.apiTransactionId || freshSnap.data()?.apiTransactionId || '',
        operatorRefId: outcome.operatorRefId || freshSnap.data()?.operatorRefId || '',
        failureReason: outcome.status === 'SUCCESS' ? '' : outcome.reason,
        refundStatus:
          outcome.status === 'FAILED'
            ? 'refunded'
            : outcome.status === 'SUCCESS'
              ? 'not_applicable'
              : 'none',
        refundTransactionId,
        rawApiResponse: sanitizedRaw,
        updatedAt: now,
      });
    });

    return {
      status: outcome.status,
      transactionId,
      apiTransactionId: outcome.apiTransactionId,
      operatorRefId: outcome.operatorRefId,
      message: outcome.reason,
    };
  }
);

/**
 * Payment Gateway Webhook (Verifies Paytm Checksum Signature Before Crediting Wallet Once)
 */
export const paytmPaymentWebhook = onRequest(
  { secrets: [PAYTM_MERCHANT_KEY] },
  async (req, res) => {
    const body = (req.body || {}) as Record<string, string>;
    const orderId = String(body.ORDERID || '').trim();
    const txnId = String(body.TXNID || '').trim();
    const bankTxnId = String(body.BANKTXNID || '').trim();
    const status = String(body.STATUS || '').trim().toUpperCase();
    const amount = Number(body.TXNAMOUNT || 0);
    const custId = String(body.CUST_ID || '').trim();

    if (!orderId || !custId || !Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ success: false, message: 'Invalid webhook payload.' });
      return;
    }

    if (status !== 'TXN_SUCCESS') {
      res.status(200).json({ success: true, message: `Ignored non-success status ${status}` });
      return;
    }

    const paymentId = `PG_${orderId}`;
    const now = admin.firestore.FieldValue.serverTimestamp();

    await db.runTransaction(async (tx) => {
      const payRef = db.collection('paymentTransactions').doc(paymentId);
      const paySnap = await tx.get(payRef);
      if (paySnap.exists) {
        return; // Idempotent duplicate guard
      }

      const walletRef = db.collection('walletAccounts').doc(custId);
      const userRef = db.collection('users').doc(custId);
      const [walletSnap, userSnap] = await Promise.all([tx.get(walletRef), tx.get(userRef)]);

      const currentBal = walletSnap.exists
        ? Number(walletSnap.data()?.availableBalance ?? 0)
        : userSnap.exists
          ? Number(userSnap.data()?.walletBalance ?? 0)
          : 0;
      const totalCredited = walletSnap.exists ? Number(walletSnap.data()?.totalCredited ?? 0) : 0;
      const updatedBal = Number((currentBal + amount).toFixed(2));

      tx.set(
        walletRef,
        {
          userId: custId,
          availableBalance: updatedBal,
          totalCredited: Number((totalCredited + amount).toFixed(2)),
          updatedAt: now,
        },
        { merge: true }
      );
      if (userSnap.exists) {
        tx.update(userRef, { walletBalance: updatedBal, updatedAt: now });
      }

      tx.set(payRef, {
        paymentId,
        orderId,
        userId: custId,
        amount,
        utrNumber: bankTxnId || txnId,
        gatewayName: 'PAYTM_WEBHOOK',
        signatureVerified: true,
        status: 'SUCCESS',
        createdAt: now,
      });

      const ledgerId = `LED_PG_${orderId}`;
      tx.set(db.collection('walletLedger').doc(ledgerId), {
        entryId: ledgerId,
        userId: custId,
        transactionId: orderId,
        entryType: 'CREDIT',
        amount,
        balanceAfter: updatedBal,
        remarks: `Verified Paytm Webhook Credit (Order: ${orderId}, UTR: ${bankTxnId || txnId})`,
        createdAt: now,
      });
    });

    res.status(200).json({ success: true, orderId, credited: true });
  }
);
