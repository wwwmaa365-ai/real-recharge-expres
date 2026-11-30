#!/usr/bin/env node
/**
 * Recharge Expres — Dedicated Static Public IPv4 Relay for Saral Recharge API Partner V1
 *
 * Deploy on a server/VM or Cloud Run + Cloud NAT attached to a Reserved Static Public IPv4.
 * Only forwards allowlisted Saral API Partner V1 paths to https://saralrecharge.co.in.
 *
 * Required Environment Variables:
 *   SARAL_STATIC_PROXY_TOKEN  — Strong shared Bearer secret (minimum 24 chars)
 *   PORT                      — Listen port (default: 8080)
 */

import http from 'node:http';
import crypto from 'node:crypto';

const PORT = Number(process.env.PORT || 8080);
const PROXY_TOKEN = (process.env.SARAL_STATIC_PROXY_TOKEN || '').trim();
const SARAL_BASE_URL = 'https://saralrecharge.co.in/api/ApiPartner/V1';
const ALLOWED_ENDPOINTS = new Set([
  'Recharge',
  'RechargeStatus',
  'Balance',
  'RechargeComplaint',
]);

if (!PROXY_TOKEN || PROXY_TOKEN.length < 16) {
  console.error(
    '[FATAL] SARAL_STATIC_PROXY_TOKEN must be set (min 16 characters) before starting the static-IP relay.'
  );
  process.exit(1);
}

let cachedPublicIp = '';
let cachedPublicIpAt = 0;

function timingSafeBearerMatch(authHeader) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const provided = authHeader.slice(7).trim();
  const providedBuf = Buffer.from(provided, 'utf8');
  const expectedBuf = Buffer.from(PROXY_TOKEN, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

async function resolveOwnPublicIp(forceRefresh = false) {
  if (!forceRefresh && cachedPublicIp && Date.now() - cachedPublicIpAt < 300_000) {
    return cachedPublicIp;
  }
  try {
    const res = await fetch('https://api.ipify.org?format=json', {
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.ip && /^[0-9a-fA-F.:]+$/.test(String(data.ip))) {
        cachedPublicIp = String(data.ip);
        cachedPublicIpAt = Date.now();
      }
    }
  } catch {
    // Keep last known IP
  }
  return cachedPublicIp;
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && urlObj.pathname === '/health') {
    const ip = await resolveOwnPublicIp(false);
    return sendJson(res, 200, {
      status: 'HEALTHY',
      service: 'recharge-expres-static-ip-relay',
      egressIp: ip || 'detecting',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  }

  if (!timingSafeBearerMatch(req.headers.authorization || '')) {
    return sendJson(res, 401, {
      success: false,
      message: 'Unauthorized relay request.',
    });
  }

  if (req.method === 'GET' && urlObj.pathname === '/egress-ip') {
    const ip = await resolveOwnPublicIp(true);
    return sendJson(
      res,
      200,
      {
        success: Boolean(ip),
        ip: ip || '',
        checkedAt: new Date().toISOString(),
      },
      ip ? { 'X-Static-Egress-Ip': ip } : {}
    );
  }

  if (req.method === 'POST' && urlObj.pathname === '/saral-forward') {
    let rawBody = '';
    for await (const chunk of req) {
      rawBody += chunk;
      if (rawBody.length > 32 * 1024) {
        return sendJson(res, 413, { success: false, message: 'Payload too large.' });
      }
    }

    let parsedBody;
    try {
      parsedBody = JSON.parse(rawBody || '{}');
    } catch {
      return sendJson(res, 400, { success: false, message: 'Invalid JSON body.' });
    }

    const endpointPath = String(parsedBody.endpointPath || '').trim();
    if (!ALLOWED_ENDPOINTS.has(endpointPath)) {
      return sendJson(res, 400, {
        success: false,
        message: 'Disallowed Saral endpoint path.',
      });
    }

    const queryParams = parsedBody.queryParams;
    if (!queryParams || typeof queryParams !== 'object' || Array.isArray(queryParams)) {
      return sendJson(res, 400, {
        success: false,
        message: 'queryParams object is required.',
      });
    }

    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(queryParams)) {
      if (typeof v === 'string' || typeof v === 'number') {
        qs.set(k, String(v));
      }
    }

    const targetUrl = `${SARAL_BASE_URL}/${endpointPath}?${qs.toString()}`;
    const ownIp = await resolveOwnPublicIp(false);

    try {
      const upstream = await fetch(targetUrl, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(15000),
      });
      const text = await upstream.text();
      res.writeHead(upstream.status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        ...(ownIp ? { 'X-Static-Egress-Ip': ownIp } : {}),
      });
      res.end(text);
    } catch (err) {
      return sendJson(
        res,
        502,
        {
          type: 'error',
          message:
            err instanceof Error
              ? `Relay failed to reach saralrecharge.co.in: ${err.message}`
              : 'Relay upstream error',
        },
        ownIp ? { 'X-Static-Egress-Ip': ownIp } : {}
      );
    }
    return;
  }

  return sendJson(res, 404, { success: false, message: 'Not found.' });
});

server.listen(PORT, '0.0.0.0', async () => {
  const ip = await resolveOwnPublicIp(true);
  console.log(
    `[Recharge Expres Static-IP Relay] Listening on :${PORT} | Outbound Public IPv4: ${ip || 'detecting...'}`
  );
});
