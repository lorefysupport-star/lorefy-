(function (root, factory) {
  var api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) {
    root.LorefyNativeRuntime = api;
    if (root.document) api.start();
  }
})(typeof window !== "undefined" ? window : globalThis, function (root) {
  "use strict";

  var INSTALLATION_KEY = "lorefy.native.installation.v1";
  var PUSH_ENABLED_KEY = "lorefy.native.push.enabled.v1";
  var ALLOWED_WEB_HOSTS = ["lorefy.app", "www.lorefy.app"];
  var ALLOWED_SCHEMES = ["com.lorefy.app:", "lorefy:"];
  var cloudNotifications = [];
  var olderNotifications=[],olderJob=null,hasOlderNotifications=false,olderError=false;
  function getInboxRows(){var seen=new Set();return cloudNotifications.concat(olderNotifications).filter(function(r){return !seen.has(r.id)&&seen.add(r.id);});}
  // Device-made update alerts (new works, new chapters) show in the bell but never reach the server.
  function allInboxRows(){var u=root.LorefyUpdates;return getInboxRows().concat(u&&u.rows?u.rows():[]);}
  var cloudUnsubscribe = null;
  var started = false;
  var pushRegistration = null;
  var pushPreferenceEpoch = 0;
  var pendingToken = '';
  var PUSH_INVITE_KEY = 'lorefy.native.push.invite.v1', INVITE_DELAY = 25000;
  var pushState = 'unsupported', inviteTimer = null, inboxSynced = false, lastAppUnread = -1;
  var connectionEpoch = 0, refreshEpoch = 0, activeAccount = '';
  var refreshJob = null;
  var shownNotifications = new Set(), bannerTimer = null;
  var INBOX_CACHE_PREFIX='lorefy.notifications.inbox.v1:';
  var pendingReads=new Set(),readJob=null,inboxState='ready';

  function inboxKey(owner) { return INBOX_CACHE_PREFIX+encodeURIComponent(owner); }
  function inboxData(value) {
    var data=value&&typeof value==='object'?value:{},safe={};
    ['postId','replyId','reviewId','commentId','parentCommentId','profileId'].forEach(function(key){if(validId(data[key]))safe[key]=data[key];});
    ['workId','actorName','actorUsername','event','reaction'].forEach(function(key){if(typeof data[key]==='string')safe[key]=data[key].slice(0,key==='workId'?200:120);});
    return safe;
  }
  function cleanInbox(rows,owner) {
    var seen=new Set();
    return (Array.isArray(rows)?rows:[]).filter(function(row){
      return row && typeof row.id==='string' && row.id.length>0 && row.id.length<=120 && !seen.has(row.id) &&
        row.actor_id!==owner && (!row.user_id || row.user_id===owner) && seen.add(row.id);
    }).slice(0,60).map(function(row){return {
      id:row.id,user_id:owner,actor_id:String(row.actor_id||''),kind:String(row.kind||'').slice(0,40),
      title:String(row.title||'').slice(0,120),body:String(row.body||'').slice(0,500),
      target_path:String(row.target_path||'').slice(0,500),data:inboxData(row.data),
      actor_avatar:/^https:\/\//.test(row.actor_avatar||'')?String(row.actor_avatar).slice(0,2000):'',
      read_at:row.read_at?String(row.read_at).slice(0,40):null,created_at:String(row.created_at||'').slice(0,40)
    };});
  }
  function saveInbox() {
    if(!activeAccount)return;
    try{root.localStorage.setItem(inboxKey(activeAccount),JSON.stringify({ownerId:activeAccount,rows:cleanInbox(cloudNotifications,activeAccount),pendingReads:Array.from(pendingReads).slice(0,200)}));}catch(_){}
  }
  function restoreInbox(owner) {
    try{
      var record=JSON.parse(root.localStorage.getItem(inboxKey(owner))||'null');
      if(!record || record.ownerId!==owner)return;
      cloudNotifications=cleanInbox(record.rows,owner);
      pendingReads=new Set((Array.isArray(record.pendingReads)?record.pendingReads:[]).filter(function(id){return typeof id==='string'&&id.length<=120;}).slice(0,200));
    }catch(_){}
  }
  async function flushReadReceipts() {
    var backend=root.LorefyBackend,epoch=connectionEpoch,owner=activeAccount;
    if(!owner || !pendingReads.size || !backend || !backend.markNotificationsRead)return;
    if(readJob && readJob.epoch===epoch)return readJob.promise;
    var ids=Array.from(pendingReads).slice(0,200),job={epoch:epoch,promise:null},sent=false;readJob=job;
    job.promise=Promise.resolve().then(function(){
      if(epoch!==connectionEpoch || owner!==activeAccount || backend!==root.LorefyBackend)return false;
      return backend.markNotificationsRead(ids);
    }).then(function(result){
      if(epoch!==connectionEpoch || owner!==activeAccount || backend!==root.LorefyBackend || result===false)return;
      ids.forEach(function(id){pendingReads.delete(id);});sent=true;saveInbox();
    }).catch(function(){ /* Retry these receipts on the next authenticated refresh. */ }).finally(function(){
      if(readJob===job)readJob=null;
      if(sent&&epoch===connectionEpoch&&owner===activeAccount&&backend===root.LorefyBackend&&pendingReads.size)return flushReadReceipts();
    });
    return job.promise;
  }
  function markInboxRead(ids) {
    if(root.LorefyUpdates)root.LorefyUpdates.markRead(ids);
    var selected=ids?new Set(ids):new Set(getInboxRows().map(function(item){return item.id;})),now=new Date().toISOString();
    var changed=false;
    getInboxRows().forEach(function(item){if(selected.has(item.id)&&!item.read_at){item.read_at=now;pendingReads.add(item.id);changed=true;}});
    if(!changed)return;
    saveInbox();renderCloudNotifications();flushReadReceipts();
  }

  function parseAppLink(rawUrl) {
    var raw = String(rawUrl || "").trim();
    if (!raw || /(?:^|[\\/])\.{1,2}(?:[\\/]|$)|%2e/i.test(raw)) return null;
    var parsed;
    var isInternalPath = raw.charAt(0) === "/" && raw.charAt(1) !== "/";
    try { parsed = new URL(raw, isInternalPath ? "https://lorefy.app" : undefined); } catch (error) { return null; }

    var protocol = parsed.protocol.toLowerCase();
    var path = parsed.pathname || "/";
    if (protocol === "https:") {
      if (ALLOWED_WEB_HOSTS.indexOf(parsed.hostname.toLowerCase()) === -1) return null;
    } else if (ALLOWED_SCHEMES.indexOf(protocol) !== -1) {
      path = "/" + [parsed.hostname, parsed.pathname].filter(Boolean).join("/").replace(/^\/+/, "");
    } else {
      return null;
    }

    path = path.replace(/\/{2,}/g, "/").replace(/\/$/, "") || "/";
    if (path === "/auth/callback") return null;

    var workMatch = path.match(/^\/work\/([A-Za-z0-9._:-]{1,200})$/);
    if (workMatch) return { route:"detail", novel:workMatch[1] };
    var reviewMatch = path.match(/^\/review\/([0-9a-f]{8}-[0-9a-f-]{27})$/i);
    if (reviewMatch) return { route:"community", review:reviewMatch[1].toLowerCase() };
    var profileMatch = path.match(/^\/profile\/([a-z0-9_]{3,24})$/i);
    if (profileMatch) return { route:"explore", search:"@" + profileMatch[1].toLowerCase() };
    if (path === "/search") {
      var query = String(parsed.searchParams.get("q") || "").trim().slice(0, 100);
      return query ? { route:"explore", search:query } : { route:"explore" };
    }
    if (path === "/notifications") return { route:"profile", notifications:"1" };
    if (path === "/community") {
      var post = parsed.searchParams.get("post");
      return validId(post) ? {route:"community",post:post} : {route:"community"};
    }
    if (path === "/library") return { route:"library" };
    if (path === "/profile") return { route:"profile" };
    if (path === "/home" || path === "/") return { route:"home" };
    return null;
  }

  function openRoute(target) {
    var route = typeof target === "string" ? parseAppLink(target) : target;
    if (!route || !root.location) return false;
    if(route.review && root.__lorefyInboxReviewReady && root.dispatchEvent && root.CustomEvent){
      root.dispatchEvent(new root.CustomEvent('lorefy:open-inbox-review',{detail:{id:route.review,commentId:route.comment}}));
      return true;
    }
    if(route.post && root.LorefyCommunity?.openThreadById){root.LorefyCommunity.openThreadById(route.post,route.reply).catch(function(){});return true;}
    if(route.route==='reader' && validId(route.profileId) && root.dispatchEvent && root.CustomEvent){
      root.dispatchEvent(new root.CustomEvent('lorefy:open-reader-profile',{detail:{id:route.profileId}}));
      return true;
    }
    var url = new URL(root.location.href);
    ["route", "novel", "id", "search", "review", "post", "reply", "comment", "notifications"].forEach(function (key) {
      url.searchParams.delete(key);
    });
    Object.keys(route).forEach(function (key) {
      if (route[key] != null && route[key] !== "") url.searchParams.set(key, route[key]);
    });
    root.location.assign(url.pathname + "?" + url.searchParams.toString());
    return true;
  }

  function installationId() {
    var current = "";
    try { current = root.localStorage.getItem(INSTALLATION_KEY) || ""; } catch (error) {}
    if (/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(current)) return current;
    current = root.crypto && root.crypto.randomUUID ? root.crypto.randomUUID() :
      "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (char) {
        var value = Math.random() * 16 | 0;
        return (char === "x" ? value : (value & 3 | 8)).toString(16);
      });
    try { root.localStorage.setItem(INSTALLATION_KEY, current); } catch (error) {}
    return current;
  }

  function isNative() {
    return !!(root.Capacitor && root.Capacitor.isNativePlatform && root.Capacitor.isNativePlatform());
  }

  function pushPlugin() {
    return root.Capacitor && root.Capacitor.Plugins && root.Capacitor.Plugins.PushNotifications;
  }

  async function registerToken(token) {
    var backend = root.LorefyBackend;
    if (!backend || typeof backend.registerPushDevice !== "function") return false;
    return backend.registerPushDevice({
      installationId:installationId(),
      token:String(token || ""),
      platform:"ios",
      environment:String(root.LOREFY_PUSH_ENVIRONMENT || "production"),
      locale:(root.document && root.document.documentElement.lang) || "ar",
      appVersion:String(root.LOREFY_BUILD_NUMBER || "13")
    });
  }

  async function requestPermissionAndRegister() {
    if (pushRegistration && pushRegistration.epoch === pushPreferenceEpoch) return pushRegistration.promise;
    var job = { epoch:++pushPreferenceEpoch, promise:null };
    pushRegistration = job;
    job.promise = registerWithPermission(job.epoch);
    try { return await job.promise; }
    finally { if (pushRegistration === job) pushRegistration = null; }
  }

  async function registerWithPermission(epoch) {
    var push = pushPlugin();
    if (!isNative() || !push) return false;
    var permission = await push.checkPermissions();
    if (epoch !== pushPreferenceEpoch) return false;
    if (!permission || permission.receive === "prompt") permission = await push.requestPermissions();
    if (epoch !== pushPreferenceEpoch) return false;
    // A refusal is iOS state, not the reader's choice here, so allowing alerts later in Settings is enough.
    if (!permission || permission.receive !== "granted") return false;
    try { root.localStorage.setItem(PUSH_ENABLED_KEY, 'true'); } catch (error) {}
    try { await push.register(); }
    catch(error) { if (epoch === pushPreferenceEpoch) root.localStorage.setItem(PUSH_ENABLED_KEY,'false'); throw error; }
    if (epoch !== pushPreferenceEpoch) {
      if (root.localStorage.getItem(PUSH_ENABLED_KEY) === 'false' && push.unregister) await push.unregister();
      return false;
    }
    return true;
  }

  async function setPushEnabled(enabled) {
    enabled = enabled === true;
    if (enabled) return requestPermissionAndRegister();
    var epoch = ++pushPreferenceEpoch;
    try { root.localStorage.setItem(PUSH_ENABLED_KEY, 'false'); } catch (error) {}
    var backend = root.LorefyBackend;
    try {
      if (backend && typeof backend.unregisterPushDevice === "function") await backend.unregisterPushDevice(installationId());
    } finally {
      var push = pushPlugin();
      if (epoch === pushPreferenceEpoch && isNative() && push && push.unregister) await push.unregister();
    }
    return false;
  }

  // 'granted' | 'denied' | 'prompt' | 'unsupported'; 'prompt' means iOS has never asked.
  async function pushStatus() {
    var push = pushPlugin();
    if (!isNative() || !push || !push.checkPermissions) return 'unsupported';
    try { var permission = await push.checkPermissions(); pushState = permission && permission.receive || 'prompt'; }
    catch (error) { pushState = 'unsupported'; }
    return pushState;
  }
  function pushEnabled() { try { return root.localStorage.getItem(PUSH_ENABLED_KEY) !== 'false'; } catch (error) { return true; } }

  // iOS shows its permission prompt once, so it is never shown cold: an explanation comes first,
  // after the reader has used the app for a while, and "Not now" waits three days (three times at most).
  function inviteDue() {
    var state = {};
    try { state = JSON.parse(root.localStorage.getItem(PUSH_INVITE_KEY) || '{}') || {}; } catch (error) {}
    return (state.count || 0) < 3 && Date.now() - (state.at || 0) > 3 * 86400000;
  }
  function noteInvite() {
    var state = {};
    try { state = JSON.parse(root.localStorage.getItem(PUSH_INVITE_KEY) || '{}') || {}; } catch (error) {}
    try { root.localStorage.setItem(PUSH_INVITE_KEY, JSON.stringify({ count:(state.count || 0) + 1, at:Date.now() })); } catch (error) {}
  }
  function scheduleInvite(epoch) {
    if (inviteTimer || !inviteDue()) return;
    inviteTimer = root.setTimeout(async function () {
      inviteTimer = null;
      var settings = root.LorefyNotificationSettings;
      if (epoch !== connectionEpoch || !settings || !inviteDue() || await pushStatus() !== 'prompt') return;
      if (root.document.hidden || root.document.querySelector('[role=dialog]')) { scheduleInvite(epoch); return; }
      var answer = await settings.invite();
      if (answer === 'busy') { scheduleInvite(epoch); return; }
      noteInvite();
      if (answer === 'accept') { try { await requestPermissionAndRegister(); } catch (error) {} }
      await pushStatus(); renderCloudNotifications();
    }, INVITE_DELAY);
  }
  async function registerIfAllowed(epoch) {
    var status = await pushStatus();
    if (epoch !== connectionEpoch) return false;
    if (status === 'granted') return requestPermissionAndRegister();
    if (status === 'prompt' && pushEnabled()) scheduleInvite(epoch);
    return false;
  }

  // iOS keeps the badge a push set until the app clears it, so it is cleared once everything is read.
  function syncAppBadge(unread) {
    if (!inboxSynced || unread === lastAppUnread) return;
    var was = lastAppUnread; lastAppUnread = unread;
    if (unread !== 0 || was === 0 || !isNative()) return;
    var push = pushPlugin();
    if (push && push.removeAllDeliveredNotifications) push.removeAllDeliveredNotifications().catch(function () {});
  }

  function validId(value) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value || '')); }

  function notificationRoute(notification) {
    var outer = notification && notification.data || {};
    var data = outer.data || outer;
    var path = notification && notification.target_path || outer.targetPath || outer.target_path || outer.url || outer.link || '';
    var route = parseAppLink(path);
    if(route && route.route==='profile' && notification.kind==='follow'){
      var profileId=data.profileId||notification.actor_id;
      if(validId(profileId))return {route:'reader',profileId:profileId};
    }
    if (route && route.route === 'community' && validId(data.postId)) route.post = data.postId;
    if(route?.post&&validId(data.replyId))route.reply=data.replyId;
    if(route?.review&&validId(data.commentId))route.comment=data.commentId;
    return route;
  }

  function notificationCopy(item) {
    if(root.LorefyNotificationCenter)return root.LorefyNotificationCenter.copy(item,root.document?.documentElement.lang);
    var data=item.data||{},en=root.document&&root.document.documentElement.lang==='en';
    var messages={
      post_like:['إعجاب جديد','New like',' أعجب بمنشورك',' liked your post'],
      post_dislike:['تفاعل جديد','New reaction',' لم يعجبه منشورك',' disliked your post'],
      post_reply:['رد جديد','New reply',' رد على منشورك',' replied to your post'],
      post_reply_reply:['رد على تعليقك','Reply to your comment',' رد على تعليقك',' replied to your comment'],
      review_like:['إعجاب جديد','New like',' أعجب بمراجعتك',' liked your review'],
      review_dislike:['تفاعل جديد','New reaction',' لم تعجبه مراجعتك',' disliked your review'],
      review_comment:['تعليق جديد','New comment',' علّق على مراجعتك',' commented on your review'],
      review_reply:['رد على تعليقك','Reply to your comment',' رد على تعليقك',' replied to your comment'],
      follow:['متابع جديد','New follower',' بدأ بمتابعتك',' started following you']
    };
    var message=messages[data.event];
    if(!message)return {title:String(item.title||(en?'New notification':'إشعار جديد')),body:String(item.body||'')};
    return {title:message[en?1:0],body:(data.actorName||(en?'A Lorefy reader':'قارئ Lorefy'))+message[en?3:2]};
  }


  function setupAndroidSystemBars(SystemBars) {
    if (!SystemBars?.setStyle) return;
    function applyStyle(dark) {
      SystemBars.setStyle({ style:dark ? "DARK" : "LIGHT" }).catch(function () {});
    }
    root.addEventListener("lorefy:theme", function (event) { applyStyle(event.detail.dark); });
    var scheme = root.document.documentElement.style.colorScheme;
    if (scheme) applyStyle(scheme === "dark");
  }

  function setupAndroidBack(App) {
    var doc = root.document;
    function visible(element) {
      return element.getClientRects().length && !element.closest('[hidden],[inert],[aria-hidden="true"],.is-closing');
    }
    function find(container, selector) {
      return Array.from(container.querySelectorAll(selector)).find(visible);
    }
    App.addListener("backButton", function (event) {
      var dialogs = Array.from(doc.querySelectorAll('[aria-modal="true"],dialog[open],.lf-settings-sheet,[role="menu"]'));
      var dialog = dialogs.reverse().find(visible);
      if (dialog) {
        var close = find(dialog, 'button:not(:disabled):is(.lf-ns-done,.lf-settings-head > button,[aria-label="Close"],[aria-label="إغلاق"],[aria-label="Cancel"],[aria-label="إلغاء"],[aria-label="Back"],[aria-label="رجوع"])');
        if (close) close.click();
        else {
          var target = dialog.contains(doc.activeElement) ? doc.activeElement : dialog;
          target.dispatchEvent(new root.KeyboardEvent("keydown", { key:"Escape", bubbles:true, cancelable:true }));
        }
        return;
      }
      var back = find(doc, 'button.lf-navigation-back,button.lf-reader-back,button.lf-explore-search-cancel,.lf-explore-icon:is([aria-label="Back to types"],[aria-label="العودة إلى الأنواع"])');
      if (back) return back.click();
      if (event && event.canGoBack) return root.history.back();
      var mainTab = find(doc, '.lf-home-switch[data-active="community"] > button[aria-selected="false"]');
      if (mainTab) return mainTab.click();
      var home = find(doc, '.lf-bottom-nav button[data-lorefy-tab="home"]');
      if (home && home.getAttribute("aria-current") !== "page") return home.click();
      App.minimizeApp().catch(function () {});
    });
  }

  function setupNativeListeners() {
    if (!isNative()) return;
    var plugins = root.Capacitor && root.Capacitor.Plugins;
    var App = plugins && plugins.App;
    var Push = plugins && plugins.PushNotifications;
    var android = root.Capacitor.getPlatform?.() === "android";
    if (android) setupAndroidSystemBars(plugins?.SystemBars);
    if (App) {
      App.addListener("appStateChange", function (event) {
        if (event && event.isActive) {
          refreshCloudNotifications(true, true);
          // Back from iPhone Settings with alerts newly allowed: register without asking again.
          var before = pushState;
          pushStatus().then(function (status) {
            if (status === 'granted' && before !== 'granted' && activeAccount && pushEnabled()) requestPermissionAndRegister().catch(function () {});
            renderCloudNotifications();
          });
        }
      });
      if (android) setupAndroidBack(App);
      var androidLaunchKey = android ? "lorefy.android.launch-link.v1" : "";
      function handleAppUrl(event, fromLaunch) {
        var route = parseAppLink(event && event.url);
        if (!route) return;
        if (androidLaunchKey) {
          // Android keeps the original intent when the WebView navigates to a new page.
          try {
            if (fromLaunch && root.sessionStorage.getItem(androidLaunchKey)) return;
            root.sessionStorage.setItem(androidLaunchKey, "1");
          } catch (_) {}
        }
        openRoute(route);
      }
      App.addListener("appUrlOpen", function (event) {
        handleAppUrl(event, false);
      });
      if (App.getLaunchUrl) App.getLaunchUrl().then(function (event) {
        handleAppUrl(event, true);
      }).catch(function () {});
    }
    if (!Push) return;
    Push.addListener("registration", function (token) {
      pendingToken = String(token && token.value || '');
      if (root.localStorage.getItem(PUSH_ENABLED_KEY) === 'false') return;
      registerToken(pendingToken).then(function (saved) { /* Retain the token for rebinding after an account change. */ }).catch(function () {
        root.dispatchEvent(new CustomEvent("lorefy:native-notification-error", { detail:{ code:"registration_failed" } }));
      });
    });
    Push.addListener("registrationError", function () {
      root.dispatchEvent(new CustomEvent("lorefy:native-notification-error", { detail:{ code:"native_registration_failed" } }));
    });
    Push.addListener("pushNotificationReceived", function (notification) {
      // Fetch the authenticated inbox rather than displaying an unscoped push payload.
      refreshCloudNotifications(true);
    });
    Push.addListener("pushNotificationActionPerformed", function (action) {
      var route = notificationRoute(action && action.notification);
      if (route) openRoute(route);
    });
    try {
      if (root.localStorage.getItem(PUSH_ENABLED_KEY) === "true") requestPermissionAndRegister().catch(function () {});
    } catch (error) {}
  }

  function formatNotificationTime(value) {
    var time = new Date(value).getTime();
    var minutes = Math.max(0, Math.floor((Date.now() - time) / 60000));
    var en = root.document && root.document.documentElement.lang === 'en';
    if (!Number.isFinite(time) || minutes < 1) return en ? 'Now' : 'الآن';
    if (minutes < 60) return en ? minutes + 'm ago' : 'منذ ' + minutes + ' د';
    if (minutes < 1440) return en ? Math.floor(minutes / 60) + 'h ago' : 'منذ ' + Math.floor(minutes / 60) + ' س';
    return en ? Math.floor(minutes / 1440) + 'd ago' : 'منذ ' + Math.floor(minutes / 1440) + ' ي';
  }

  function injectStyles() {
    if (!root.document || root.document.getElementById("lf-native-runtime-styles")) return;
    var style = root.document.createElement("style");
    style.id = "lf-native-runtime-styles";
    style.textContent = ".lf-cloud-notifications{direction:rtl}.lf-cloud-notification{position:relative;display:flex;box-sizing:border-box;width:100%;min-height:76px;gap:12px;padding:16px 18px;border:0;border-bottom:1px solid var(--ui-line,rgba(128,128,128,.16));background:transparent;color:var(--ui-ink,inherit);text-align:start;font-family:inherit;cursor:pointer}.lf-cloud-notifications[dir=ltr]{direction:ltr}.lf-cloud-notifications[dir=ltr] .lf-cloud-notification{text-align:left}.lf-cloud-notification.is-unread{background:var(--ui-selected,rgba(8,124,131,.09))}.lf-cloud-notification-dot{width:9px;height:9px;margin-top:8px;border-radius:50%;background:var(--ui-action,#087c83);flex:0 0 9px}.lf-cloud-notification-copy{min-width:0;flex:1}.lf-cloud-notification-copy strong,.lf-cloud-notification-copy span{display:block;overflow-wrap:anywhere}.lf-cloud-notification-copy strong{font-size:15px;font-weight:600;line-height:1.5}.lf-cloud-notification-copy span{font-size:14px;line-height:1.65;color:var(--ui-secondary,inherit);opacity:1}.lf-cloud-notification-copy time{display:block;margin-top:6px;font-size:12px;color:var(--ui-muted,inherit);opacity:1}.lf-cloud-unread-badge{position:absolute!important;top:-3px!important;right:-3px!important;display:grid!important;place-items:center;width:17px!important;height:17px!important;border-radius:50%!important;background:#ef4056!important;color:#fff!important;font:800 9px/1 system-ui!important}.lf-notifications-page>p[data-lf-core-empty=hidden]{display:none!important}";
    style.textContent += '.lf-notification-banner{position:fixed;top:calc(env(safe-area-inset-top,0px) + 12px);left:12px;right:12px;max-width:460px;margin:auto;z-index:2147483000;display:flex;align-items:center;gap:8px;padding:8px;border:1px solid var(--ui-line,#dbe5e7);border-radius:16px;background:var(--ui-surface,#fff);color:var(--ui-ink,#172d30);box-shadow:0 6px 24px rgba(0,0,0,.16)}.lf-notification-banner button{font:inherit;color:inherit;border:0;background:transparent;cursor:pointer}.lf-notification-banner-open{flex:1;min-width:0;min-height:48px;padding:6px 10px;text-align:start}.lf-notification-banner-open strong,.lf-notification-banner-open span{display:block;overflow-wrap:anywhere}.lf-notification-banner-open strong{font-size:14px}.lf-notification-banner-open span{font-size:13px;line-height:1.5;margin-top:3px}.lf-notification-banner-close{width:44px;min-height:44px;font-size:24px!important}';
    root.document.head.appendChild(style);
    style.textContent += '.lf-push-card{display:flex;align-items:center;gap:12px;box-sizing:border-box;width:calc(100% - 32px);margin:8px 16px;padding:14px 16px;border:0;border-radius:16px;background:var(--ui-selected,rgba(8,124,131,.09));color:var(--ui-ink,inherit);font:inherit;text-align:start;cursor:pointer}.lf-push-card>span:first-child{flex:1;min-width:0;display:grid;gap:2px}.lf-push-card strong{font-size:15px;font-weight:600}.lf-push-card small{font-size:13px;line-height:1.45;color:var(--ui-muted,inherit)}.lf-push-card-action{flex:0 0 auto;padding:8px 14px;border-radius:999px;background:var(--ui-action,#087c83);color:var(--ui-on-action,#fff);font-size:14px;font-weight:600}.lf-push-card:focus-visible{outline:2px solid var(--ui-action,#087c83);outline-offset:2px}';
    style.textContent += '.lf-inbox-status{padding:14px 18px;color:var(--ui-secondary,#697582);font:inherit;text-align:start}.lf-inbox-status p{margin:0 0 8px;font-size:14px;line-height:1.65}.lf-inbox-status button{min-height:44px;padding:8px 16px;border:1px solid var(--ui-line,#cbd5dc);border-radius:22px;background:var(--ui-surface,#fff);color:var(--ui-action,#087c83);font:inherit;cursor:pointer}.lf-inbox-status button[hidden]{display:none}.lf-cloud-notification:focus-visible,.lf-inbox-status button:focus-visible{outline:2px solid var(--ui-action,#087c83);outline-offset:-3px}';
  }

  function updateBellBadges() {
    if (!root.document) return;
    var unread = allInboxRows().filter(function (item) { return !item.read_at; }).length;
    syncAppBadge(unread);
    Array.prototype.forEach.call(root.document.querySelectorAll('button[aria-label="الإشعارات"],button[aria-label="Notifications"]'), function (button) {
      var badge = button.querySelector(".lf-cloud-unread-badge");
      if (!unread) { if (badge) badge.remove(); return; }
      if (!badge) {
        badge = root.document.createElement("i");
        badge.className = "lf-cloud-unread-badge";
        button.appendChild(badge);
      }
      var value = String(Math.min(unread, 99));
      if (badge.textContent !== value) badge.textContent = value;
    });
  }

  function syncInboxActions(page) {
    var action=page.querySelector('[data-inbox-mark-all]');
    if(!action)return;
    var available=action.getAttribute('data-local-unread')==='true'||allInboxRows().some(function(item){return !item.read_at;});
    var disabled=String(!available);
    if(action.getAttribute('aria-disabled')!==disabled)action.setAttribute('aria-disabled',disabled);
  }

  function renderCloudNotifications() {
    if (!root.document) return;
    updateBellBadges();
    var page = root.document.querySelector(".lf-notifications-page");
    if (!page) return;
    syncInboxActions(page);
    renderInboxStatus(page);
    if(root.LorefyNotificationCenter){
      root.LorefyNotificationCenter.render({page:page,rows:allInboxRows(),language:root.document.documentElement.lang,
        loading:!!refreshJob,status:inboxState,loadingOlder:!!olderJob,hasOlder:hasOlderNotifications,olderError:olderError,time:formatNotificationTime,
        refresh:function(){return refreshCloudNotifications(false,true);},older:loadOlderNotifications,
        open:function(item){markInboxRead(item.groupIds||[item.id]);var route=notificationRoute(item);if(route)openRoute(route);}});
      renderPushCard(page); // after the center builds its toolbar, so the card sits under it
      return;
    }
    renderPushCard(page);
    var previous = page.querySelector(".lf-cloud-notifications");
    var signature=JSON.stringify([root.document.documentElement.lang,cloudNotifications]);
    Array.prototype.forEach.call(page.children, function (child) {
      if (child.tagName === "P" && /لا إشعارات|No notifications/i.test(child.textContent || "")) {
        if (cloudNotifications.length || inboxState!=='ready') child.setAttribute("data-lf-core-empty", "hidden");
        else child.removeAttribute("data-lf-core-empty");
      }
    });
    if(previous && previous._lfInboxSignature===signature)return;
    if(previous)previous.remove();
    if (!cloudNotifications.length) return;
    var section = root.document.createElement("section");
    section.className = "lf-cloud-notifications";
    section._lfInboxSignature=signature;
    section.setAttribute("aria-label", root.document.documentElement.lang === "en" ? "Notifications" : "الإشعارات الجديدة");
    section.dir = root.document.documentElement.lang === "en" ? "ltr" : "rtl";
    cloudNotifications.forEach(function (item) {
      var content=notificationCopy(item);
      var button = root.document.createElement("button");
      button.type = "button";
      button.className = "lf-cloud-notification" + (item.read_at ? "" : " is-unread");
      var dot = root.document.createElement("span");
      dot.className = "lf-cloud-notification-dot";
      dot.hidden = !!item.read_at;
      var copy = root.document.createElement("span");
      copy.className = "lf-cloud-notification-copy";
      var title = root.document.createElement("strong");
      title.textContent = content.title;
      var body = root.document.createElement("span");
      body.textContent = content.body;
      var time = root.document.createElement("time");
      time.textContent = formatNotificationTime(item.created_at);
      copy.appendChild(title); copy.appendChild(body); copy.appendChild(time);
      button.appendChild(dot); button.appendChild(copy);
      button.addEventListener("click", function () {
        markInboxRead([item.id]);
        var route = notificationRoute(item); if (route) openRoute(route);
      });
      section.appendChild(button);
    });
    var header = page.querySelector(".lf-inbox-status") || page.querySelector("header");
    if (header && header.insertAdjacentElement) header.insertAdjacentElement("afterend", section); else page.prepend(section);
  }

  // While lock-screen alerts are off on the phone, the inbox says so and offers the way back.
  function renderPushCard(page) {
    var card=page.querySelector('.lf-push-card'),en=root.document.documentElement.lang==='en';
    var off=isNative()&&(pushState==='prompt'||pushState==='denied'||(pushState==='granted'&&!pushEnabled()));
    if(!off||!root.LorefyNotificationSettings){if(card)card.remove();return;}
    if(!card){
      card=root.document.createElement('button');card.type='button';card.className='lf-push-card';
      card.addEventListener('click',function(){root.LorefyNotificationSettings.open().then(function(){return pushStatus();}).then(renderCloudNotifications);});
      var header=page.querySelector('.lf-inbox-toolbar')||page.querySelector('header');if(header)header.insertAdjacentElement('afterend',card);else page.prepend(card);
    }
    var copy=en?['Lock screen alerts are off','Turn them on to know the moment someone responds.','Turn on']:['الإشعارات خارج التطبيق متوقفة','فعّلها لتعرف فور ما يتفاعل أحد معك.','تفعيل'];
    var signature=copy.join('|');if(card._lfCopy===signature)return;card._lfCopy=signature;
    card.textContent='';
    var text=root.document.createElement('span'),title=root.document.createElement('strong'),body=root.document.createElement('small'),action=root.document.createElement('span');
    title.textContent=copy[0];body.textContent=copy[1];action.className='lf-push-card-action';action.textContent=copy[2];
    text.appendChild(title);text.appendChild(body);card.appendChild(text);card.appendChild(action);
  }

  function renderInboxStatus(page) {
    var previous=page.querySelector('.lf-inbox-status'),en=root.document.documentElement.lang==='en';
    if(inboxState==='ready'){if(previous)previous.remove();return;}
    if(!previous){
      previous=root.document.createElement('div');previous.className='lf-inbox-status';
      var message=root.document.createElement('p');message.setAttribute('role','status');previous.appendChild(message);
      var retry=root.document.createElement('button');retry.type='button';retry.addEventListener('click',function(){refreshCloudNotifications();});previous.appendChild(retry);
      var header=page.querySelector('header');if(header)header.insertAdjacentElement('afterend',previous);else page.prepend(previous);
    }
    var text=inboxState==='loading'?(en?'Updating notifications...':'جارٍ تحديث الإشعارات...'):
      cloudNotifications.length?(en?'Offline. Showing saved notifications.':'تعذر الاتصال. نعرض إشعاراتك المحفوظة.'):(en?'Could not load notifications.':'تعذر تحميل الإشعارات.');
    if(previous.children[0].textContent!==text)previous.children[0].textContent=text;
    previous.children[1].hidden=inboxState==='loading';
    var label=en?'Retry':'إعادة المحاولة';if(previous.children[1].textContent!==label)previous.children[1].textContent=label;
  }

  function dismissBanner() {
    if (bannerTimer) root.clearTimeout(bannerTimer);
    var banner = root.document && root.document.querySelector('.lf-notification-banner');
    if (banner) banner.remove();
  }

  function announceNotification(item) {
    if (!item || !item.id || item.read_at || shownNotifications.has(item.id)) return;
    shownNotifications.add(item.id);
    if (shownNotifications.size > 200) shownNotifications.delete(shownNotifications.values().next().value);
    if (!root.document || root.document.hidden) return;
    dismissBanner();
    var en = root.document.documentElement.lang === 'en';
    var banner = root.document.createElement('section');
    banner.className = 'lf-notification-banner'; banner.dir = en ? 'ltr' : 'rtl';
    banner.setAttribute('role','status'); banner.setAttribute('aria-live','polite');
    var open = root.document.createElement('button'); open.type = 'button'; open.className = 'lf-notification-banner-open';
    var content=notificationCopy(item);
    var title = root.document.createElement('strong'); title.textContent = content.title;
    var body = root.document.createElement('span'); body.textContent = content.body;
    open.appendChild(title); open.appendChild(body);
    open.addEventListener('click',function(){
      markInboxRead([item.id]);dismissBanner();
      var route=notificationRoute(item); if(route)openRoute(route);
    });
    var close=root.document.createElement('button'); close.type='button'; close.className='lf-notification-banner-close';
    close.textContent='×'; close.setAttribute('aria-label',en?'Dismiss notification':'إغلاق الإشعار');
    close.addEventListener('click',dismissBanner);
    banner.appendChild(open);banner.appendChild(close);root.document.body.appendChild(banner);
    bannerTimer=root.setTimeout(dismissBanner,7000);
  }

  async function refreshCloudNotifications(announce, catchUp) {
    var backend=root.LorefyBackend, epoch=connectionEpoch, owner=activeAccount;
    if (!backend || typeof backend.listNotifications !== 'function' || !activeAccount) return [];
    if(refreshJob && refreshJob.epoch===epoch && refreshJob.backend===backend){
      refreshJob.announce=refreshJob.announce||!!announce;
      refreshJob.catchUp=refreshJob.catchUp||!!catchUp;
      return refreshJob.promise;
    }
    var request=++refreshEpoch,job={epoch:epoch,backend:backend,announce:!!announce,catchUp:false};
    var current=function(){return epoch===connectionEpoch && request===refreshEpoch && owner===activeAccount && backend===root.LorefyBackend;};
    refreshJob=job;
    job.promise=(async function(){
     try {
      await flushReadReceipts();
      if(!current())return [];
      var initialIds=new Set(cloudNotifications.map(function(item){return item.id;}));
      var rows=await backend.listNotifications(60);
      if(!current())return [];
      var loadedById=new Map(getInboxRows().map(function(item){return [item.id,item];}));
      rows=cleanInbox(rows,activeAccount).map(function(row){
        var old=loadedById.get(row.id);
        if(old&&old.read_at)row.read_at=row.read_at||old.read_at;
        return row;
      });
      var existing=new Set(cloudNotifications.map(function(item){return item.id;}));
      var fresh=cloudNotifications.filter(function(item){return !initialIds.has(item.id) && !rows.some(function(row){return row.id===item.id;});});
      cloudNotifications=fresh.concat(rows).slice(0,60);
      if(!olderNotifications.length)hasOlderNotifications=rows.length===60;
      inboxState='ready';inboxSynced=true;saveInbox();
      renderCloudNotifications();
      if(job.announce) rows.filter(function(item){return !existing.has(item.id);}).reverse().forEach(announceNotification);
    } catch(error) {
      if(current()){inboxState='offline';renderCloudNotifications();}
    } finally {
      if(refreshJob===job){refreshJob=null;if(current())renderCloudNotifications();}
    }
    if(!current())return [];
    // A reconnect may happen after the server took the in-flight snapshot.
    if(job.catchUp)return refreshCloudNotifications(job.announce);
    return cloudNotifications;
    })();
    return job.promise;
  }

  async function loadOlderNotifications(){
    if(olderJob)return olderJob.promise;
    var backend=root.LorefyBackend,epoch=connectionEpoch,owner=activeAccount;
    var all=getInboxRows().sort(function(a,b){return Date.parse(b.created_at)-Date.parse(a.created_at)||b.id.localeCompare(a.id);}),last=all[all.length-1];
    if(!last||!owner||!backend?.listNotifications)return [];
    var job={promise:null};olderJob=job;olderError=false;renderCloudNotifications();
    job.promise=(async function(){try{
      var rows=await backend.listNotifications(60,{createdAt:last.created_at,id:last.id});
      if(epoch!==connectionEpoch||owner!==activeAccount||backend!==root.LorefyBackend)return [];
      var ids=new Set(getInboxRows().map(function(r){return r.id;})),chunk=cleanInbox(rows,owner).filter(function(r){return !ids.has(r.id);});
      olderNotifications=olderNotifications.concat(chunk);hasOlderNotifications=rows.length===60;return chunk;
    }catch(error){if(epoch===connectionEpoch&&owner===activeAccount)olderError=true;return [];}
    finally{if(olderJob===job){olderJob=null;renderCloudNotifications();}}})();return job.promise;
  }

  async function connectCloudNotifications() {
    var backend=root.LorefyBackend, epoch=++connectionEpoch;
    refreshEpoch++;
    refreshJob=null;
    if(cloudUnsubscribe){cloudUnsubscribe();cloudUnsubscribe=null;}
    activeAccount='';cloudNotifications=[];olderNotifications=[];olderJob=null;hasOlderNotifications=false;olderError=false;pendingReads=new Set();readJob=null;inboxState='loading';shownNotifications.clear();dismissBanner();renderCloudNotifications();
    if(!backend || !backend.getSession)return;
    var session;
    try{session=await backend.getSession();}catch(error){if(epoch===connectionEpoch){inboxState='offline';renderCloudNotifications();}return;}
    if(epoch!==connectionEpoch)return;
    if(!session || !session.userId){inboxState='ready';renderCloudNotifications();return;}
    activeAccount=session.userId;
    restoreInbox(activeAccount);renderCloudNotifications();
    // Subscribe before fetching so new inserts cannot fall into a startup gap.
    if(typeof backend.subscribeNotifications==='function') {
      try {
        var unsubscribe=await backend.subscribeNotifications(function(item, change){
          if(epoch!==connectionEpoch || backend!==root.LorefyBackend || !item || item.actor_id===activeAccount || (item.user_id && item.user_id!==activeAccount))return;
          var old=getInboxRows().find(function(row){return row.id===item.id;});
          var next=Object.assign({},item,{read_at:item.read_at || old && old.read_at || null});
          if(change && change.event==='UPDATE'){
            if(!old){refreshCloudNotifications(false,true);return;}
            cloudNotifications=cleanInbox(cloudNotifications.map(function(row){return row.id===item.id?next:row;}),activeAccount);
            olderNotifications=olderNotifications.map(function(row){return row.id===item.id?cleanInbox([next],activeAccount)[0]:row;});
            saveInbox();renderCloudNotifications();return;
          }
          cloudNotifications=cleanInbox([next].concat(cloudNotifications.filter(function(row){return row.id!==item.id;})),activeAccount);
          saveInbox();
          renderCloudNotifications();announceNotification(next);
          if(item.kind==='follow' && root.dispatchEvent && root.CustomEvent)root.dispatchEvent(new root.CustomEvent('lorefy:profile-follow-changed',{detail:item}));
        }, function(status){
          if(epoch===connectionEpoch && backend===root.LorefyBackend && status==='SUBSCRIBED')refreshCloudNotifications(true,true);
        });
        if(epoch!==connectionEpoch){unsubscribe();return;}cloudUnsubscribe=unsubscribe;
      }catch(error){}
    }
    await refreshCloudNotifications();
    if(epoch!==connectionEpoch)return;
    if(isNative()) {
      try {
        if(root.localStorage.getItem(PUSH_ENABLED_KEY)!=='false') {
          if(pendingToken)await registerToken(pendingToken);
          if(epoch===connectionEpoch)await registerIfAllowed(epoch);
        }
      }catch(error){if(root.dispatchEvent && root.CustomEvent)root.dispatchEvent(new root.CustomEvent('lorefy:native-notification-error',{detail:{code:'registration_failed'}}));}
    }
  }

  function openPendingScreen() {
    if (!root.document || !root.location) return;
    var params = new URLSearchParams(root.location.search || "");
    if (params.get("notifications") === "1") {
      var tries = 0;
      var notificationTimer = root.setInterval(function () {
        var button = root.document.querySelector('button[aria-label="الإشعارات"],button[aria-label="Notifications"]');
        if (button) { root.clearInterval(notificationTimer); button.click(); }
        else if (++tries > 40) root.clearInterval(notificationTimer);
      }, 100);
    }
    var postId = params.get("post");
    if (validId(postId)) {
      var postTries=0;
      var postTimer=root.setInterval(function(){
        if(root.LorefyCommunity && root.LorefyCommunity.openThreadById){
          root.clearInterval(postTimer);root.LorefyCommunity.openThreadById(postId,validId(params.get('reply'))?params.get('reply'):null).catch(function(){});
        }else if(++postTries>60)root.clearInterval(postTimer);
      },100);
    }
    var reviewId = params.get("review");
    if (reviewId) {
      var reviewTries = 0;
      var reviewTimer = root.setInterval(function () {
        if(root.__lorefyInboxReviewReady){
          root.clearInterval(reviewTimer);
          root.dispatchEvent(new root.CustomEvent('lorefy:open-inbox-review',{detail:{id:reviewId,commentId:validId(params.get('comment'))?params.get('comment'):null}}));
          return;
        }
        var card = root.document.querySelector('[data-review-id="' + reviewId.replace(/[^0-9a-f-]/gi, "") + '"]');
        if (card) { root.clearInterval(reviewTimer); card.click(); }
        else if (++reviewTries > 60) root.clearInterval(reviewTimer);
      }, 100);
    }
  }

  function installDocumentHooks() {
    injectStyles();
    if (root.MutationObserver) new root.MutationObserver(function () {
      if (pendingToken && activeAccount && pushEnabled()) registerToken(pendingToken).catch(function () {});
      renderCloudNotifications();
    }).observe(root.document.documentElement, { attributes:true, attributeFilter:['lang'] });
    openPendingScreen();
    root.document.addEventListener('visibilitychange',function(){if(!root.document.hidden)refreshCloudNotifications(true);});
    if(root.addEventListener)root.addEventListener('online',function(){refreshCloudNotifications(true,true);});
    root.setInterval(function(){if(!root.document.hidden && activeAccount)refreshCloudNotifications(true);},30000);
    root.document.addEventListener("click", function (event) {
      var target = event.target && event.target.closest && event.target.closest("button");
      if (!target) return;
      if (/^(الإشعارات|Notifications)$/.test(target.getAttribute('aria-label') || '')) refreshCloudNotifications();
      if (target.hasAttribute("data-inbox-mark-all") && target.getAttribute("aria-disabled") !== "true" && target.closest(".lf-notifications-page")) {
        markInboxRead(null);
      }
    }, true);
    var observedInboxPage = null;
    var observer = new MutationObserver(function () {
      var page = root.document.querySelector(".lf-notifications-page");
      // Navigation can open the inbox without a bell click. Refresh only on entry.
      if (page !== observedInboxPage) {
        observedInboxPage = page;
        if (page) refreshCloudNotifications();
      }
      if(page)syncInboxActions(page);
      var localSignature=page&&root.LorefyNotificationCenter?Array.from(page.querySelectorAll('.lf-local-notification')).map(function(n){return n.getAttribute('data-local-kind')+n.getAttribute('data-local-read');}).join('|'):'';
      if (page && ((root.LorefyNotificationCenter && !page._lfInboxCenter) || (cloudNotifications.length && !page.querySelector(".lf-cloud-notifications")) ||
          (page._lfInboxCenter && page._lfInboxCenter.localSignature!==localSignature) ||
          (inboxState !== 'ready' && !page.querySelector('.lf-inbox-status')))) renderCloudNotifications();
      else updateBellBadges();
    });
    observer.observe(root.document.body, { childList:true, subtree:true, attributes:true, attributeFilter:['data-local-unread'] });
  }

  function start() {
    if (started || !root.document) return;
    started = true;
    var ready = function () {
      installDocumentHooks();
      setupNativeListeners();
      root.addEventListener("lorefy:updates-changed", renderCloudNotifications);
      var attempts = 0;
      var backendTimer = root.setInterval(function () {
        if (root.LorefyBackend) {
          root.clearInterval(backendTimer);
          if (root.LorefyBackend.onAuth) root.LorefyBackend.onAuth(function () { connectCloudNotifications(); });
          connectCloudNotifications();
        } else if (++attempts > 50) root.clearInterval(backendTimer);
      }, 100);
    };
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", ready, { once:true });
    else ready();
  }

  return {
    parseAppLink:parseAppLink,
    openRoute:openRoute,
    requestPermissionAndRegister:requestPermissionAndRegister,
    setPushEnabled:setPushEnabled,
    pushStatus:pushStatus,
    pushEnabled:pushEnabled,
    refreshCloudNotifications:refreshCloudNotifications,
    connectCloudNotifications:connectCloudNotifications,
    notificationRoute:notificationRoute,
    getInboxRows:getInboxRows,
    loadOlderNotifications:loadOlderNotifications,
    start:start
  };
});
