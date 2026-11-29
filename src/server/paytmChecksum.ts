import crypto from 'node:crypto';

/**
 * Official Paytm Checksum Algorithm Implementation (Server-Side Node.js Crypto)
 * Uses Paytm's standard 16-byte IV "@@@@&&&&####$$$$", 4-byte random salt,
 * SHA-256 hash calculation, and AES-CBC encryption/decryption.
 *
 * CRITICAL SECURITY RULE:
 * This module runs ONLY on the Node.js Express backend (server.ts).
 * The Merchant Key and raw MID must never be imported or bundled into frontend code.
 */
const PAYTM_IV = Buffer.from('@@@@&&&&####$$$$', 'utf8');

function normalizeAesKey(merchantKey: string): {
  algorithm: 'aes-128-cbc' | 'aes-192-cbc' | 'aes-256-cbc';
  keyBuffer: Buffer;
} {
  const raw = Buffer.from(merchantKey || '', 'utf8');
  if (raw.length <= 16) {
    const buf16 = Buffer.alloc(16, 0);
    raw.copy(buf16, 0, 0, Math.min(raw.length, 16));
    return { algorithm: 'aes-128-cbc', keyBuffer: buf16 };
  }
  if (raw.length <= 24) {
    const buf24 = Buffer.alloc(24, 0);
    raw.copy(buf24, 0, 0, Math.min(raw.length, 24));
    return { algorithm: 'aes-192-cbc', keyBuffer: buf24 };
  }
  const buf32 = Buffer.alloc(32, 0);
  raw.copy(buf32, 0, 0, Math.min(raw.length, 32));
  return { algorithm: 'aes-256-cbc', keyBuffer: buf32 };
}

export class PaytmChecksum {
  static encrypt(input: string, merchantKey: string): string {
    const { algorithm, keyBuffer } = normalizeAesKey(merchantKey);
    const cipher = crypto.createCipheriv(algorithm, keyBuffer, PAYTM_IV);
    let encrypted = cipher.update(input, 'utf8', 'base64');
    encrypted += cipher.final('base64');
    return encrypted;
  }

  static decrypt(encryptedBase64: string, merchantKey: string): string {
    const { algorithm, keyBuffer } = normalizeAesKey(merchantKey);
    const decipher = crypto.createDecipheriv(algorithm, keyBuffer, PAYTM_IV);
    let decrypted = decipher.update(encryptedBase64, 'base64', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }

  static generateRandomSalt(length = 4): string {
    const chars =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const bytes = crypto.randomBytes(length);
    let salt = '';
    for (let i = 0; i < length; i++) {
      salt += chars[bytes[i] % chars.length];
    }
    return salt;
  }

  static getStringByParams(params: Record<string, unknown>): string {
    const sortedKeys = Object.keys(params).sort();
    const values: string[] = [];
    for (const key of sortedKeys) {
      if (key === 'CHECKSUMHASH' || key === 'signature') continue;
      const val = params[key];
      if (val === null || val === undefined || val === 'null' || val === 'NULL') {
        values.push('');
      } else {
        values.push(String(val).trim());
      }
    }
    return values.join('|');
  }

  static calculateHash(paramsString: string, salt: string): string {
    const finalString = `${paramsString}|${salt}`;
    const sha256 = crypto
      .createHash('sha256')
      .update(finalString, 'utf8')
      .digest('hex');
    return `${sha256}${salt}`;
  }

  static generateSignature(
    paramsOrBody: Record<string, unknown> | string,
    merchantKey: string
  ): string {
    const serialized =
      typeof paramsOrBody === 'string'
        ? paramsOrBody.trim()
        : PaytmChecksum.getStringByParams(paramsOrBody);
    const salt = PaytmChecksum.generateRandomSalt(4);
    const hashString = PaytmChecksum.calculateHash(serialized, salt);
    return PaytmChecksum.encrypt(hashString, merchantKey);
  }

  static verifySignature(
    paramsOrBody: Record<string, unknown> | string,
    merchantKey: string,
    checksum: string
  ): boolean {
    try {
      if (!checksum || typeof checksum !== 'string') return false;
      const serialized =
        typeof paramsOrBody === 'string'
          ? paramsOrBody.trim()
          : PaytmChecksum.getStringByParams(paramsOrBody);
      const decryptedHash = PaytmChecksum.decrypt(checksum, merchantKey);
      if (!decryptedHash || decryptedHash.length < 5) return false;
      const salt = decryptedHash.slice(-4);
      const expectedHash = PaytmChecksum.calculateHash(serialized, salt);

      const bufA = Buffer.from(decryptedHash, 'utf8');
      const bufB = Buffer.from(expectedHash, 'utf8');
      if (bufA.length !== bufB.length) return false;
      return crypto.timingSafeEqual(bufA, bufB);
    } catch {
      return false;
    }
  }
}
