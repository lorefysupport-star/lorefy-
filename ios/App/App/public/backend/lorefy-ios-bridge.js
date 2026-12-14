/* ════════════════════════════════════════════════════════════════════════
   Lorefy — Sign in with Apple (الجسر الأصلي لتطبيق iOS)
   backend/lorefy-ios-bridge.js

   عندما يعمل التطبيق داخل غلاف Capacitor (تطبيق iOS أصلي) نستخدم
   تدفّق Apple الأصلي عبر إضافة @capacitor-community/apple-sign-in
   ثم نمرّر الرمز إلى Supabase بدلاً من فتح متصفّح OAuth.
   في الويب: يبقى المسار الأصلي عبر LorefyBackend.signInWithApple.
   ════════════════════════════════════════════════════════════════════════ */
(function (global) {
  "use strict";
  function isNative(){ return !!(global.Capacitor && global.Capacitor.isNativePlatform && global.Capacitor.isNativePlatform()); }
  if (!isNative() || global.Capacitor.getPlatform?.() === "android") return;

  function ready(cb, attempt = 0){
    if (global.LorefyBackend && global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.SignInWithApple) cb();
    else if (attempt < 50) setTimeout(function(){ ready(cb, attempt + 1); }, 200);
  }

  function publicAuthError(error){
    var message = String(error && error.message || error || "");
    var english = global.document?.documentElement?.lang === "en";
    if (/cancelled|canceled|authorization_error.*1001/i.test(message)) {
      var cancelled = new Error(english ? "Apple sign-in was cancelled." : "تم إلغاء تسجيل الدخول بواسطة Apple.");
      cancelled.code = "LOREFY_OAUTH_CANCELLED";
      return cancelled;
    }
    return new Error(english ? "Couldn't sign in with Apple. Check your connection and try again." : "تعذر تسجيل الدخول بواسطة Apple حالياً. تحقق من اتصالك وحاول مجدداً.");
  }

  function secureToken(){
    if (!global.crypto || typeof global.crypto.getRandomValues !== "function") {
      throw new Error("Secure random state is unavailable");
    }
    var bytes = new Uint8Array(24);
    global.crypto.getRandomValues(bytes);
    return Array.prototype.map.call(bytes, function(byte){ return byte.toString(16).padStart(2, "0"); }).join("");
  }

  async function sha256(value){
    if (global.LorefyNativeSHA256) return global.LorefyNativeSHA256(value);
    if (!global.crypto || !global.crypto.subtle || typeof global.TextEncoder !== "function") {
      throw new Error("Secure nonce hashing is unavailable");
    }
    var digest = await global.crypto.subtle.digest("SHA-256", new global.TextEncoder().encode(value));
    return Array.prototype.map.call(new Uint8Array(digest), function(byte){
      return byte.toString(16).padStart(2, "0");
    }).join("");
  }

  ready(function(){
    var BE  = global.LorefyBackend;
    var SIA = global.Capacitor.Plugins.SignInWithApple;
    var origOAuthSignIn = BE.signInWithOAuth;
    var inFlight = null;

    // The native plugin owns only one callback at a time. Both public entry
    // points must share it, including fast repeat taps before React re-renders.
    function signInOnce(){
      if (!inFlight) inFlight = nativeAppleSignIn().finally(function(){ inFlight = null; });
      return inFlight;
    }

    async function nativeAppleSignIn(){
      var client = BE.client, epoch = BE._communityEpoch, owner = BE.user?.id;
      function checkAccount(){
        if (global.LorefyBackend !== BE || BE.client !== client || BE._communityEpoch !== epoch || BE.user?.id !== owner) {
          throw new Error("Sign-in expired");
        }
      }
      try{
        if (!client) throw new Error("Native authentication client is not ready");
        var rawNonce = secureToken();
        var hashedNonce = await sha256(rawNonce);
        checkAccount();
        var state = secureToken();
        var sheet = SIA.authorize({
          clientId: "com.lorefy.app",            // Bundle ID
          scopes:   "email name",
          state:    state,
          nonce:    hashedNonce
        });
        var timeout;
        try {
          var result = await Promise.race([sheet, new Promise(function(_, reject){
            timeout = global.setTimeout(function(){ reject(new Error("Apple sign-in timed out")); }, 10 * 60 * 1000);
          })]);
        } finally { global.clearTimeout(timeout); }
        checkAccount();
        var resp = (result && result.response) || {};
        var idToken = resp.identityToken;
        if (!idToken) throw new Error("Apple did not return identity token");
        var r = await client.auth.signInWithIdToken({
          provider: "apple",
          token:    idToken,
          nonce:    rawNonce
        });
        checkAccount();
        if (r.error || !r.data || !r.data.session || !r.data.user) throw r.error || new Error("Apple session was not returned");
        BE.user = r.data && r.data.user;
        owner = BE.user.id;
        if (resp.authorizationCode) {
          try {
            // Keep the one-time code in Keychain across reload. Boot registers
            // it server-side without holding up the authenticated screen.
            await BE.queueAppleAuthorization(resp.authorizationCode);
          } catch (registrationError) {
            console.warn("[Lorefy] Apple authorization retention failed; keeping the authenticated session.");
          }
        } else {
          console.warn("[Lorefy] Apple did not return an authorization code; keeping the authenticated session.");
        }
        checkAccount();
        if (global.location && typeof global.location.reload === "function") {
          global.setTimeout(function () { global.location.reload(); }, 0);
        }
        return { userId: BE.user && BE.user.id, native: true };
      } catch (e){
        throw publicAuthError(e);
      }
    }

    BE.signInWithApple = signInOnce;
    BE.signInWithOAuth = async function(provider){
      if (String(provider || "").toLowerCase() !== "apple") {
        return origOAuthSignIn.call(BE, provider);
      }
      return signInOnce();
    };

    /* لاحقاً يمكن تمديد الجسر لطباعة لوغ أحداث، إخفاء شريط الحالة، إلخ. */
  });
})(typeof window !== "undefined" ? window : this);
