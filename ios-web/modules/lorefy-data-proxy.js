/* Lorefy public data gateway.
   Providers with unstable browser CORS are routed through the bounded public
   gateway. Tenrai's Jikan-compatible MAL API is a direct anonymous fallback.
   The public api.jikan.moe service was discontinued on 2026-10-01. */
(function (global) {
  "use strict";

  function text(value) { return String(value || "").trim(); }
  function trimSlash(value) { return text(value).replace(/\/+$/, ""); }

  function publicBase() {
    var release = global.LOREFY_RELEASE || {};
    var explicit = trimSlash(release.catalogProxyUrl);
    if (/^https:\/\/[^/]+\/functions\/v1\/lorefy-public$/i.test(explicit)) return explicit;

    var supabase = release.supabase || global.LOREFY_SUPABASE || {};
    var url = trimSlash(supabase.url);
    return /^https:\/\//i.test(url) ? url + "/functions/v1/lorefy-public" : "";
  }

  function sameOriginBase() {
    var config = global.LOREFY_REMOTE_CATALOG || {};
    return text(config.proxyBaseUrl).replace(/^\/+|\/+$/g, "");
  }

  function catalogUrl(provider, targetUrl) {
    var parsed;
    try { parsed = new URL(targetUrl, global.location && global.location.href); } catch (_) { return targetUrl; }
    provider = text(provider).toLowerCase();
    var supported = ["anilist", "mangadex", "mangadex-covers", "openlibrary", "googlebooks", "jikan", "openlibrary-editions", "wikipedia", "wikidata", "commons", "dc-fandom", "marvel-fandom", "bookbrainz", "gcd"];
    if (supported.indexOf(provider) < 0) return targetUrl;
    // The app's WebView is also named localhost but has no local API server; only the dev preview does.
    if(global.LOREFY_REMOTE_CATALOG?.openSourcesPreview===true&&!global.Capacitor?.isNativePlatform?.()&&['localhost','127.0.0.1'].includes(global.location?.hostname)&&['openlibrary','googlebooks','wikidata','bookbrainz','gcd'].includes(provider)){
      var params=new URLSearchParams(parsed.search);
      if(provider==='bookbrainz')params.set('path',parsed.pathname);
      if(provider==='gcd'){var match=parsed.pathname.match(/\/series\/name\/([^/]+)\//);if(!match)return targetUrl;params.set('q',decodeURIComponent(match[1]));}
      return '/api/catalog/'+provider+'?'+params;
    }
    // Keep the legacy provider key for existing callers and cached identities.
    // This route carries public MAL resource IDs/queries, never account state.
    if (provider === "jikan") {
      if (parsed.origin === "https://api.jikan.moe" && parsed.pathname.indexOf("/v4/") === 0) {
        return "https://api.tenrai.org/v1" + parsed.pathname.slice(3) + parsed.search;
      }
      return targetUrl;
    }
    var route = "catalog-" + encodeURIComponent(provider);
    var publicGateway = publicBase();
    if (publicGateway) {
      if (provider === "openlibrary-editions") {
        var match = parsed.pathname.match(/\/works\/([^/]+)\/editions\.json$/i);
        if (!match) return targetUrl;
        return publicGateway + "/" + route + "?work=" + encodeURIComponent(match[1]) + (parsed.search ? "&" + parsed.search.slice(1) : "");
      }
      return publicGateway + "/" + route + parsed.search;
    }

    var localGateway = global.Capacitor?.isNativePlatform?.() ? "" : sameOriginBase();
    if (localGateway && global.location && global.location.origin && global.location.origin !== "null") {
      return "/" + localGateway + "/" + encodeURIComponent(text(provider).toLowerCase()) + parsed.search;
    }
    return targetUrl;
  }

  function mediaUrl(targetUrl) {
    var parsed;
    try { parsed = new URL(targetUrl, global.location && global.location.href); } catch (_) { return targetUrl; }
    if (!/^https:$/i.test(parsed.protocol)) return targetUrl;
    if (/\/functions\/v1\/lorefy-public\/media$/i.test(parsed.pathname)) {
      // Saved links can name an older server; serve them from the current gateway.
      var current = publicBase();
      return current && parsed.searchParams.get("url") ? current + "/media" + parsed.search : parsed.toString();
    }
    // The native HTTPS WebView has bundled files but no local API server.
    var localGateway = global.Capacitor?.isNativePlatform?.() ? "" : sameOriginBase();
    var location = global.location || {};
    if (localGateway && /^(?:http:|https:)$/.test(location.protocol || '') &&
        /^(?:127\.0\.0\.1|localhost|\[::1\])$/i.test(location.hostname || '')) {
      return "/api/media?url=" + encodeURIComponent(parsed.toString());
    }
    var publicGateway = publicBase();
    if (publicGateway) return publicGateway + "/media?url=" + encodeURIComponent(parsed.toString());
    if (localGateway) return "/api/media?url=" + encodeURIComponent(parsed.toString());
    return targetUrl;
  }

  // All AniList readers share one upstream budget. Queue only this provider's
  // JSON queries. No account requests, response bodies or cooldowns go to disk.
  var aniJobs = new Map(), aniQueue = [], aniActive = 0, nextStart = 0, resumeAt = 0, wake;
  function rateLimit(headers) {
    var now = Date.now(), after = headers?.get?.("Retry-After");
    var deadline = after && Number.isFinite(Number(after)) ? now + Number(after) * 1000 : Date.parse(after);
    var reset = Number(headers?.get?.("X-RateLimit-Reset")) * 1000;
    if (!(deadline > now)) deadline = reset > now ? reset : now + 30000;
    resumeAt = Math.max(resumeAt, deadline);
  }
  function coolingDown() {
    var seconds = String(Math.ceil((resumeAt - Date.now()) / 1000));
    return { ok: false, status: 429, headers: { get: function (name) { return name.toLowerCase() === "retry-after" ? seconds : null; } },
      json: async function () { return { errors: [{ status: 429, message: "Rate limited" }] }; } };
  }
  function finishJob(job, response, error) {
    if (aniJobs.get(job.key) === job) aniJobs.delete(job.key);
    job.readers.forEach(function (reader) {
      reader.signal?.removeEventListener("abort", reader.abort);
      if (error) reader.reject(error); else reader.resolve(response);
    });
    job.readers.clear();
  }
  async function runJob(job) {
    aniActive++;
    var timer = global.setTimeout(function () { job.controller.abort(); }, 12000);
    try {
      var response = await global.fetch(job.url, Object.assign({}, job.options, { signal: job.controller.signal }));
      if (response.status === 429 || (response.status === 503 && response.headers?.get?.("Retry-After"))) {
        rateLimit(response.headers);
        finishJob(job, coolingDown());
        return;
      }
      // Each caller consumes JSON only. Read the wire body once, including
      // GraphQL rate limits delivered inside a successful HTTP response.
      var data = response.ok ? await response.json() : null;
      if (data?.errors?.some(function (e) { return Number(e.status) === 429 || /too many requests|rate limit/i.test(e.message); })) {
        rateLimit(response.headers);
        finishJob(job, coolingDown());
      } else {
        finishJob(job, { ok: response.ok, status: response.status, headers: response.headers,
          json: async function () { if (!response.ok) throw new Error("AniList " + response.status); return data; } });
      }
    } catch (error) { finishJob(job, null, error); }
    finally { global.clearTimeout(timer); aniActive--; pump(); }
  }
  function pump() {
    if (Date.now() < resumeAt) {
      aniQueue.splice(0).forEach(function (job) { finishJob(job, coolingDown()); });
      return;
    }
    if (wake || aniActive >= 2 || !aniQueue.length) return;
    var delay = nextStart - Date.now();
    if (delay > 0) {
      wake = global.setTimeout(function () { wake = null; pump(); }, delay);
      return;
    }
    // Interactive lookups can overtake background home-rail refreshes.
    var index = aniQueue.findIndex(function (job) { return !job.background; });
    var job = aniQueue.splice(Math.max(index, 0), 1)[0];
    nextStart = Date.now() + 250;
    runJob(job);
    pump();
  }
  function fetchAniList(url, options) {
    var signal = options.signal;
    if (signal?.aborted) return Promise.reject(signal.reason);
    if (Date.now() < resumeAt) return Promise.resolve(coolingDown());
    // Never share a reader's personal import with another consumer.
    var key = /MediaListCollection/.test(options.body) ? Symbol() : url + "\n" + options.body;
    var job = aniJobs.get(key);
    if (!job) {
      job = { key: key, url: url, options: options, readers: new Set(), controller: new global.AbortController(),
        background: /query LorefyHomeRail/.test(options.body) };
      aniJobs.set(key, job);
      aniQueue.push(job);
    }
    return new Promise(function (resolve, reject) {
      var reader = { signal: signal, resolve: resolve, reject: reject };
      reader.abort = function () {
        job.readers.delete(reader);
        reject(signal.reason || Object.assign(new Error("Cancelled"), { name: "AbortError" }));
        if (job.readers.size) return;
        aniJobs.delete(key);
        var index = aniQueue.indexOf(job);
        if (index >= 0) aniQueue.splice(index, 1);
        job.controller.abort();
      };
      job.readers.add(reader);
      signal?.addEventListener("abort", reader.abort, { once: true });
      pump();
    });
  }

  global.LorefyDataProxy = Object.freeze({
    publicBase: publicBase,
    catalogUrl: catalogUrl,
    fetchAniList: fetchAniList,
    mediaUrl: mediaUrl
  });
})(typeof window !== "undefined" ? window : this);
