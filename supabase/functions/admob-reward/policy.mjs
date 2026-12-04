import {verify} from 'node:crypto';
import {Buffer} from 'node:buffer';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Ad unit ids from config, either full ("ca-app-pub-…/123") or the numeric part AdMob sends as ad_unit.
export function adUnits(value) {
  return String(value || '').split(',').map(unit => unit.trim().split('/').pop()).filter(unit => /^\d{1,20}$/.test(unit));
}

// AdMob signs the raw query up to "&signature="; signature and key_id are always the last two parameters.
// https://developers.google.com/admob/ios/ssv
export function parseCallback(query, units, now = Date.now()) {
  const cut = typeof query === 'string' && query.length <= 4000 ? query.indexOf('&signature=') : -1;
  if (cut < 1) throw Error('INVALID_CALLBACK');
  const params = new URLSearchParams(query), timestamp = Number(params.get('timestamp'));
  const signature = params.get('signature') || '', keyId = params.get('key_id') || '';
  const userId = params.get('user_id') || '', transactionId = params.get('transaction_id') || '', unit = params.get('ad_unit') || '';
  if (!/^[A-Za-z0-9_-]+={0,2}$/.test(signature) || !/^\d{1,20}$/.test(keyId) || !uuid.test(userId) ||
    !/^[A-Za-z0-9._-]{1,64}$/.test(transactionId) || !units.includes(unit) ||
    !Number.isFinite(timestamp) || Math.abs(now - timestamp) > 864e5) throw Error('INVALID_CALLBACK');
  return {message: query.slice(0, cut), signature: Buffer.from(signature, 'base64url'), keyId, userId: userId.toLowerCase(), transactionId};
}

// Google's keys are ECDSA P-256 with SHA-256; the signature is DER encoded.
export function signedByGoogle(callback, pem) {
  try { return !!pem && verify('sha256', Buffer.from(callback.message), {key: pem, dsaEncoding: 'der'}, callback.signature); }
  catch (_) { return false; }
}
