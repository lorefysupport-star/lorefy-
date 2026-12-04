// AdMob server-side verification callback: Google calls this after a reader finishes a rewarded ad.
// Deploy with JWT verification off (Google sends no Supabase token); Google's signature is the authentication.
// Config: ADMOB_REWARDED_AD_UNITS = the rewarded ad unit id(s), comma separated.
import {createClient} from 'npm:@supabase/supabase-js@2.95.3';
import {adUnits, parseCallback, signedByGoogle} from './policy.mjs';

const keysUrl = 'https://www.gstatic.com/admob/reward/verifier-keys.json';
let keys: {at: number, byId: Map<string, string>} | null = null;
// Cached for an hour; an unknown key id refetches at most every 5 minutes, so junk ids cannot hammer Google.
async function publicKey(id: string) {
  const age = keys ? Date.now() - keys.at : Infinity;
  if (age > 36e5 || (keys && !keys.byId.has(id) && age > 3e5)) {
    const response = await fetch(keysUrl);
    if (!response.ok) throw Error('KEYS_UNAVAILABLE');
    const body = await response.json();
    keys = {at: Date.now(), byId: new Map((body.keys || []).map((k: {keyId: number, pem: string}) => [String(k.keyId), String(k.pem)]))};
  }
  return keys!.byId.get(id) || '';
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'GET') return new Response(null, {status: 405});
  let callback, pem;
  try {
    const at = req.url.indexOf('?');
    callback = parseCallback(at < 0 ? '' : req.url.slice(at + 1), adUnits(Deno.env.get('ADMOB_REWARDED_AD_UNITS')));
  } catch (_) { return new Response(null, {status: 400}); }
  // Google's key file being unreachable is temporary: 500 makes AdMob retry instead of losing the reward.
  try { pem = await publicKey(callback.keyId); } catch (_) { return new Response(null, {status: 500}); }
  if (!signedByGoogle(callback, pem)) return new Response(null, {status: 400});
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {auth: {persistSession: false, autoRefreshToken: false}});
  const {data, error} = await db.rpc('record_ad_reward', {reader: callback.userId, transaction_ref: callback.transactionId});
  // A database error answers 500 so AdMob retries; a refused reward (daily limit, unknown reader) is final.
  if (error) return new Response(null, {status: 500});
  return Response.json({credited: data === true});
});
