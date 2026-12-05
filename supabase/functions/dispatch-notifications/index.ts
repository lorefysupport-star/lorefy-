import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const APNS_PRODUCTION_URL = "https://api.push.apple.com/3/device";
const APNS_SANDBOX_URL = "https://api.sandbox.push.apple.com/3/device";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
});

function base64Url(value: string | Uint8Array) {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function pemBytes(value: string) {
  const normalized = value.replace(/\\n/g, "\n");
  const encoded = normalized
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s+/g, "");
  return Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
}

async function secureEqual(left: string, right: string) {
  const encoder = new TextEncoder();
  const [leftHash, rightHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(left)),
    crypto.subtle.digest("SHA-256", encoder.encode(right))
  ]);
  const leftBytes = new Uint8Array(leftHash);
  const rightBytes = new Uint8Array(rightHash);
  let difference = 0;
  for (let index = 0; index < leftBytes.length; index += 1) difference |= leftBytes[index] ^ rightBytes[index];
  return difference === 0 && left.length === right.length;
}

async function createApnsJwt(teamId: string, keyId: string, privateKey: string) {
  const header = base64Url(JSON.stringify({ alg: "ES256", kid: keyId }));
  const claims = base64Url(JSON.stringify({ iss: teamId, iat: Math.floor(Date.now() / 1000) }));
  const unsigned = `${header}.${claims}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemBytes(privateKey),
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    new TextEncoder().encode(unsigned)
  );
  return `${unsigned}.${base64Url(new Uint8Array(signature))}`;
}

// Apple refuses a provider token that changes more often than every 20 minutes
// (TooManyProviderTokenUpdates) and one older than an hour, so a running instance reuses one for 50 minutes.
let providerToken: { value: string; key: string; at: number } | null = null;
async function apnsToken(teamId: string, keyId: string, privateKey: string) {
  const key = `${teamId}:${keyId}`;
  if (providerToken && providerToken.key === key && Date.now() - providerToken.at < 50 * 60_000) return providerToken.value;
  providerToken = { value: await createApnsJwt(teamId, keyId, privateKey), key, at: Date.now() };
  return providerToken.value;
}

type Lang = "ar" | "en";
type Action = { ar: string; en: string; arMany?: string; enMany?: string; category: string; quote?: "comment" | "post" };
// What follows the actor's name. "Many" forms are used when several readers did the same thing to the same item.
const ACTIONS: Record<string, Action> = {
  review_like: { ar: "أعجب بمراجعتك", en: "liked your review", arMany: "أعجبتهم مراجعتك", enMany: "liked your review", category: "likes" },
  post_like: { ar: "أعجب بمنشورك", en: "liked your post", arMany: "أعجبهم منشورك", enMany: "liked your post", category: "likes" },
  review_comment: { ar: "علّق على مراجعتك", en: "commented on your review", category: "comments", quote: "comment" },
  review_reply: { ar: "رد على تعليقك", en: "replied to your comment", category: "comments", quote: "comment" },
  post_reply: { ar: "رد على منشورك", en: "replied to your post", category: "comments", quote: "post" },
  post_reply_reply: { ar: "رد على تعليقك", en: "replied to your comment", category: "comments", quote: "post" },
  comment_mention: { ar: "أشار إليك في تعليق", en: "mentioned you in a comment", category: "mentions", quote: "comment" },
  post_mention: { ar: "أشار إليك في منشور", en: "mentioned you in a post", category: "mentions", quote: "post" },
  review_mention: { ar: "أشار إليك في مراجعته", en: "mentioned you in a review", category: "mentions" },
  follow: { ar: "بدأ بمتابعتك", en: "started following you", arMany: "بدأوا بمتابعتك", enMany: "started following you", category: "follows" }
};
// Kept in the inbox, never sent to the lock screen.
const INBOX_ONLY = new Set(["review_dislike", "post_dislike"]);

type Row = { id: string; user_id: string; kind: string; title: string; body: string; target_path: string; data: Record<string, unknown> | null; event_key: string; read_at: string | null };
const text = (value: unknown) => typeof value === "string" ? value : value == null ? "" : String(value);
const isId = (value: unknown) => /^[0-9a-f-]{36}$/i.test(text(value));

function clip(value: unknown) {
  const clean = text(value).replace(/\s+/g, " ").trim();
  return clean.length > 90 ? clean.slice(0, 89).trimEnd() + "…" : clean;
}

// The item a notification is about, used to group alerts and to count readers who did the same thing.
function subject(data: Record<string, unknown>) {
  if (isId(data.replyId)) return { key: "replyId", id: text(data.replyId) };
  if (isId(data.reviewId)) return { key: "reviewId", id: text(data.reviewId) };
  if (isId(data.postId)) return { key: "postId", id: text(data.postId) };
  return null;
}

function pushCopy(row: Row, lang: Lang, actors = 1, quote = "") {
  const data = row.data || {};
  const action = ACTIONS[text(data.event)];
  if (!action) return { title: row.title, body: row.body };
  const name = text(data.actorName) || (lang === "en" ? "A Lorefy reader" : "قارئ Lorefy");
  const others = Math.max(0, actors - 1);
  const title = !others ? name : lang === "en"
    ? `${name} and ${others} ${others === 1 ? "other" : "others"}`
    : `${name} و${others} ${others === 1 ? "آخر" : "آخرون"}`;
  let body = others && action.arMany ? (lang === "en" ? action.enMany! : action.arMany) : action[lang];
  if (quote) body += lang === "en" ? `: “${quote}”` : `: «${quote}»`;
  return { title, body };
}

type Admin = ReturnType<typeof createClient>;

async function quoteFor(admin: Admin, row: Row) {
  const data = row.data || {};
  const kind = ACTIONS[text(data.event)]?.quote;
  try {
    if (kind === "comment") {
      const id = isId(data.commentId) ? data.commentId : data.mentionSourceId;
      if (!isId(id) || !isId(data.reviewId)) return "";
      const [{ data: comment }, { data: review }] = await Promise.all([
        admin.from("review_comments").select("body,is_deleted").eq("id", text(id)).maybeSingle(),
        admin.from("reviews").select("spoiler").eq("id", text(data.reviewId)).maybeSingle()
      ]);
      // Comments under a spoiler review may discuss the spoiler, so they are never quoted.
      return comment && !comment.is_deleted && review && !review.spoiler ? clip(comment.body) : "";
    }
    if (kind === "post") {
      const id = isId(data.replyId) ? data.replyId : data.mentionSourceId;
      if (!isId(id)) return "";
      const { data: post } = await admin.from("community_posts").select("body,attachment,is_deleted").eq("id", text(id)).maybeSingle();
      return post && !post.is_deleted && post.attachment?.spoilerBody !== true ? clip(post.body) : "";
    }
  } catch { /* A missing quote never blocks the alert. */ }
  return "";
}

async function actorsFor(admin: Admin, row: Row) {
  const data = row.data || {};
  const event = text(data.event);
  if (!ACTIONS[event]?.arMany) return 1;
  try {
    let query = admin.from("notifications").select("id", { count: "exact", head: true })
      .eq("user_id", row.user_id).is("read_at", null).eq("data->>event", event)
      .gte("created_at", new Date(Date.now() - 48 * 3600_000).toISOString());
    const item = subject(data);
    if (item) query = query.eq(`data->>${item.key}`, item.id);
    const { count, error } = await query;
    return !error && typeof count === "number" && count > 1 ? Math.min(count, 999) : 1;
  } catch { return 1; }
}

type WebhookPayload = {
  type?: string;
  schema?: string;
  table?: string;
  record?: { id?: string; user_id?: string };
};

Deno.serve(async (request) => {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const webhookSecret = Deno.env.get("PUSH_WEBHOOK_SECRET") || "";
  const suppliedSecret = request.headers.get("x-lorefy-webhook-secret") || "";
  if (!webhookSecret || !suppliedSecret || !await secureEqual(webhookSecret, suppliedSecret)) {
    return json({ error: "unauthorized" }, 401);
  }

  let payload: WebhookPayload;
  try { payload = await request.json(); }
  catch { return json({ error: "invalid_json" }, 400); }
  if (payload.type !== "INSERT" || payload.schema !== "public" || payload.table !== "notifications") {
    return json({ error: "unsupported_webhook" }, 400);
  }

  const notificationId = String(payload.record?.id || "");
  const userId = String(payload.record?.user_id || "");
  if (!isId(notificationId) || !isId(userId)) {
    return json({ error: "invalid_notification" }, 400);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const teamId = Deno.env.get("APNS_TEAM_ID");
  const keyId = Deno.env.get("APNS_KEY_ID");
  const privateKey = Deno.env.get("APNS_PRIVATE_KEY");
  const topic = Deno.env.get("APNS_BUNDLE_ID") || "com.lorefy.app";
  if (!supabaseUrl || !serviceRoleKey || !teamId || !keyId || !privateKey) {
    return json({ error: "server_not_configured" }, 503);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  // Each device goes to the APNs environment it registered with; the app registers as production unless LOREFY_PUSH_ENVIRONMENT says otherwise.
  const [{ data: notification, error: notificationError }, { data: devices, error: deviceError }, { data: settings }] = await Promise.all([
    admin.from("notifications")
      .select("id,user_id,kind,title,body,target_path,data,event_key,read_at")
      .eq("id", notificationId).eq("user_id", userId).maybeSingle(),
    admin.from("push_device_tokens")
      .select("id,token,environment,locale")
      .eq("user_id", userId).eq("platform", "ios")
      .order("last_seen_at", { ascending: false }).limit(20),
    admin.from("notification_settings")
      .select("likes,comments,mentions,follows")
      .eq("user_id", userId).maybeSingle()
  ]);
  if (notificationError || deviceError) return json({ error: "notification_lookup_failed" }, 502);
  if (!notification) return json({ error: "notification_not_found" }, 404);
  const row = notification as Row;
  if (row.read_at) return json({ delivered: 0, unavailable: 0 }, 202);
  if (!devices?.length) return json({ delivered: 0, unavailable: 0 }, 202);
  const data = row.data || {};
  const event = text(data.event);
  const category = ACTIONS[event]?.category;
  if (INBOX_ONLY.has(event) || (category && settings && (settings as Record<string, unknown>)[category] === false)) {
    return json({ delivered: 0, unavailable: 0, muted: true }, 202);
  }

  const [badge, actors, quote] = await Promise.all([
    admin.from("notifications").select("id", { count: "exact", head: true })
      .eq("user_id", userId).is("read_at", null)
      .then((unread: { error: unknown; count: number | null }) => !unread.error && typeof unread.count === "number" ? Math.max(0, Math.min(9999, unread.count)) : undefined)
      .catch(() => undefined),
    actorsFor(admin, row),
    quoteFor(admin, row)
  ]);

  let authorization: string;
  try { authorization = await apnsToken(teamId, keyId, privateKey); }
  catch { return json({ error: "apns_key_invalid" }, 503); }

  const item = subject(data);
  const thread = item ? item.id : event === "follow" ? "follows" : row.kind;
  // Likes and follows on one item replace each other on the lock screen ("Sara and 3 others").
  const collapse = (ACTIONS[event]?.arMany ? `${event}:${thread}` : row.event_key).slice(0, 64);
  const invalidDeviceIds: string[] = [];
  let delivered = 0;
  let unavailable = 0;
  await Promise.all(devices.map(async (device: { id: string; token: string; environment: string; locale: string | null }) => {
    try {
      const lang: Lang = text(device.locale).toLowerCase().startsWith("en") ? "en" : "ar";
      const copy = pushCopy(row, lang, actors, quote);
      const endpoint = device.environment === "development" ? APNS_SANDBOX_URL : APNS_PRODUCTION_URL;
      const response = await fetch(`${endpoint}/${encodeURIComponent(device.token)}`, {
        method: "POST",
        // Leave room for lookup/signing within the database webhook's five-second budget.
        signal: AbortSignal.timeout(3500),
        headers: {
          "Authorization": `bearer ${authorization}`,
          "Content-Type": "application/json",
          "apns-topic": topic,
          "apns-push-type": "alert",
          "apns-priority": "10",
          "apns-collapse-id": collapse
        },
        body: JSON.stringify({
          aps: {
            alert: { title: copy.title, body: copy.body },
            ...(badge === undefined ? {} : { badge }),
            sound: "default",
            "thread-id": thread
          },
          notificationId: row.id,
          kind: row.kind,
          targetPath: row.target_path,
          data: row.data
        })
      });
      if (response.ok) { delivered += 1; return; }
      unavailable += 1;
      let reason = "";
      try { reason = String((await response.json())?.reason || ""); } catch {}
      if (["ExpiredProviderToken", "InvalidProviderToken"].includes(reason)) providerToken = null;
      if (response.status === 410 || ["BadDeviceToken", "Unregistered", "DeviceTokenNotForTopic"].includes(reason)) {
        invalidDeviceIds.push(device.id);
      }
    } catch {
      unavailable += 1;
    }
  }));

  if (invalidDeviceIds.length) {
    await admin.from("push_device_tokens").delete().in("id", invalidDeviceIds);
  }
  return json({ delivered, unavailable }, 202);
});
