/* Native OAuth return handling for Lorefy's Capacitor iOS shell. */
(function (global) {
  "use strict";

  var callbackUrl = "com.lorefy.app://auth/callback";
  var pendingKey = "lorefy.oauth.google.pending.v1";
  var pendingMaxAge = 10 * 60 * 1000;
  function isNative() {
    return !!(global.Capacitor && global.Capacitor.isNativePlatform && global.Capacitor.isNativePlatform());
  }
  if (!isNative()) return;

  function publicAuthError(error) {
    var message = String(error && error.message || error || "");
    var english = global.document?.documentElement?.lang === "en";
    if (/cancelled|canceled|user.*closed|access_denied/i.test(message)) {
      var cancelled = new Error(english ? "Google sign-in was cancelled." : "تم إلغاء تسجيل الدخول بواسطة Google.");
      cancelled.code = "LOREFY_OAUTH_CANCELLED";
      return cancelled;
    }
    return new Error(english ? "Couldn't sign in with Google. Check your connection and try again." : "تعذر تسجيل الدخول بواسطة Google حالياً. تحقق من اتصالك وحاول مجدداً.");
  }

  function ready(attempt) {
    var plugins = global.Capacitor && global.Capacitor.Plugins;
    if (global.LorefyBackend && plugins && plugins.App && plugins.Browser) return setup(plugins);
    if (attempt < 50) global.setTimeout(function () { ready(attempt + 1); }, 100);
  }

  function setup(plugins) {
    var backend = global.LorefyBackend;
    var Browser = plugins.Browser;
    var App = plugins.App;
    var originalSignIn = backend.signInWithOAuth;
    var pending = null;
    var starting = false;
    var dismissalTimer = null;
    var dismissed = null;

    function accountScope() {
      return { client: backend.client, epoch: backend._communityEpoch, user: backend.user?.id };
    }

    function isCurrent(scope) {
      return global.LorefyBackend === backend && backend.client === scope.client &&
        backend._communityEpoch === scope.epoch && backend.user?.id === scope.user;
    }

    function closeBrowser() {
      // A dismissed iOS sheet may never deliver its close completion.
      try { Promise.resolve(Browser.close()).catch(function () {}); } catch (_) {}
    }

    function readPendingMarker() {
      try {
        var value = JSON.parse(global.localStorage.getItem(pendingKey) || "null");
        var age = Date.now() - Number(value?.startedAt);
        if (!Number.isFinite(age) || age < 0 || age > pendingMaxAge || (value.provider && value.provider !== "google")) {
          global.localStorage.removeItem(pendingKey);
          return null;
        }
        return value;
      } catch (_) { return null; }
    }

    function clearPendingMarker() {
      try { global.localStorage.removeItem(pendingKey); } catch (_) {}
    }

    function finish(current) {
      global.clearTimeout(dismissalTimer);
      global.clearTimeout(current.timer);
      global.clearTimeout(current.openTimer);
      clearPendingMarker();
      pending = null;
    }

    function cancelNativeFlow(current) {
      if (!current || pending !== current || current.exchanging) return;
      // Android can report browserFinished before delivering the deep link.
      // Keep only a short in-memory handoff for this account, never a new login.
      dismissed = { scope: current.scope, until: Date.now() + 15000 };
      finish(current);
      current.reject(publicAuthError("cancelled"));
    }

    async function completeNativeSession(url) {
      var parsed;
      try { parsed = new URL(url); } catch (_) { return; }
      if (parsed.username || parsed.password || parsed.protocol + "//" + parsed.host + parsed.pathname !== callbackUrl) return;
      // getLaunchUrl and appUrlOpen can report the same return. Only the first
      // event owns the verifier until its exchange has settled.
      if (starting || pending?.exchanging) return;
      if (!pending && dismissed) {
        var late = dismissed;
        dismissed = null;
        if (Date.now() > late.until || !isCurrent(late.scope)) return;
      } else if (!pending && !readPendingMarker()) return;
      var current = pending || { resolve: function () {}, reject: function () { console.warn("[Lorefy] OAuth return failed."); } };
      pending = current;
      current.exchanging = true;
      global.clearTimeout(dismissalTimer);
      global.clearTimeout(current.openTimer);
      closeBrowser();
      try {
        var code = parsed.searchParams.get("code");
        if (parsed.searchParams.has("error")) throw new Error(parsed.searchParams.get("error"));
        if (!code) throw new Error("OAuth authorization code was not returned");
        var deadline = Date.now() + 15000;
        while (!backend.client && Date.now() < deadline) {
          await new Promise(function(resolve){ global.setTimeout(resolve, 100); });
        }
        if (!backend.client) throw new Error("Native authentication client is not ready");
        var scope = current.scope || accountScope();
        if (pending !== current || !isCurrent(scope)) throw new Error("Sign-in expired");
        var result = await scope.client.auth.exchangeCodeForSession(code);
        if (pending !== current || !isCurrent(scope)) throw new Error("Sign-in expired");
        if (result.error || !result.data || !result.data.session || !result.data.session.user) throw result.error || new Error("OAuth session was not returned");
        backend.user = result.data.session.user;
        finish(current);
        // Boot hydrates the persisted account once; do not hold up this handoff.
        current.resolve({ userId: backend.user && backend.user.id, native: true });
        // The auth gate awaits this native flow but does not navigate after a live session.
        // Reload the WebView so the persisted Supabase session mounts the app shell.
        if (global.location && typeof global.location.reload === "function") {
          global.setTimeout(function () { global.location.reload(); }, 0);
        }
      } catch (error) {
        if (pending !== current) return;
        finish(current);
        current.reject(publicAuthError(error));
      }
    }

    var callbackListenerError = null;
    var callbackListenerReady = Promise.resolve(App.addListener("appUrlOpen", function (event) {
      if (event && event.url) completeNativeSession(event.url);
    })).catch(function(error){ callbackListenerError = error; });
    if (Browser.addListener) {
      Promise.resolve(Browser.addListener("browserFinished", function () {
        // iOS can dismiss the provider before delivering appUrlOpen.
        // Keep the verifier and pending promise alive during that handoff.
        global.clearTimeout(dismissalTimer);
        var current = pending;
        if (current && !current.exchanging) dismissalTimer = global.setTimeout(function () { cancelNativeFlow(current); }, 1000);
      })).catch(function () {});
    }
    if (App.getLaunchUrl) {
      App.getLaunchUrl().then(function (event) {
        if (event && event.url) completeNativeSession(event.url);
      }).catch(function () {});
    }

    backend.signInWithOAuth = async function (provider) {
      provider = String(provider || "").toLowerCase();
      if (provider !== "google") return originalSignIn.call(backend, provider);
      if (!backend.client) throw new Error("تسجيل الدخول غير جاهز. أعد فتح التطبيق وحاول مجدداً.");
      if (!global.crypto || typeof global.crypto.getRandomValues !== "function") throw new Error("Secure OAuth randomness is unavailable");
      if (pending || starting) throw new Error("A sign-in flow is already active.");

      dismissed = null;
      starting = true;
      var scope = accountScope();
      var response;
      var authorizationUrl;
      try {
        // Never redirect before appUrlOpen is listening. If the native bridge
        // stops responding, release the disabled button so the reader can retry.
        var listenerTimer;
        try {
          await Promise.race([callbackListenerReady, new Promise(function (_, reject) {
            listenerTimer = global.setTimeout(function () { reject(new Error("Callback listener unavailable")); }, 10000);
          })]);
        } finally { global.clearTimeout(listenerTimer); }
        if (callbackListenerError) throw callbackListenerError;
        if (!isCurrent(scope)) throw new Error("Sign-in expired");
        response = await scope.client.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: callbackUrl, skipBrowserRedirect: true }
        });
        if (response.error || !response.data || !response.data.url) {
          throw response.error || new Error("Google OAuth URL is unavailable");
        }
        authorizationUrl = new URL(response.data.url);
        if (authorizationUrl.searchParams.get("code_challenge_method") === "plain") {
          // WebCrypto is absent on some custom-scheme WebViews. Upgrade the SDK's
          // stored verifier to S256 using CryptoKit before opening the provider.
          if (!global.LorefyNativeSHA256) throw new Error("Secure OAuth hashing is unavailable");
          var hex = await global.LorefyNativeSHA256(authorizationUrl.searchParams.get("code_challenge"));
          var binary = hex.match(/.{2}/g).map(function(byte){ return String.fromCharCode(parseInt(byte, 16)); }).join("");
          authorizationUrl.searchParams.set("code_challenge", global.btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""));
          authorizationUrl.searchParams.set("code_challenge_method", "s256");
        }
        if (!isCurrent(scope) || pending) throw new Error("Sign-in expired");
      } catch (error) { throw publicAuthError(error); }
      finally { starting = false; }
      try { global.localStorage.setItem(pendingKey, JSON.stringify({ provider:"google", startedAt:Date.now() })); } catch (_) {}
      var flow = { scope: scope };
      flow.promise = new Promise(function (resolve, reject) {
        flow.resolve = resolve;
        flow.reject = reject;
      });
      pending = flow;
      function expire() {
        if (pending !== flow) return;
        finish(flow);
        closeBrowser();
        flow.reject(new Error(global.document?.documentElement?.lang === "en" ? "Sign-in timed out. Please try again." : "انتهت مهلة تسجيل الدخول. حاول مجدداً."));
      }
      flow.timer = global.setTimeout(expire, pendingMaxAge);
      // Browser.open acknowledges presentation, not authentication. The deep
      // link can arrive first even if that acknowledgement is lost.
      flow.openTimer = global.setTimeout(expire, 15000);
      Promise.resolve().then(function () {
        return Browser.open({ url: authorizationUrl.toString() });
      }).then(function () {
        global.clearTimeout(flow.openTimer);
      }, function (error) {
        if (pending !== flow || flow.exchanging) return;
        finish(flow);
        flow.reject(publicAuthError(error));
      });
      return flow.promise;
    };
  }

  ready(0);
})(typeof window !== "undefined" ? window : this);
