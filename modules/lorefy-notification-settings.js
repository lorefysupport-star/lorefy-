// Notification settings sheet and the one-time invite shown before the iOS permission prompt.
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LorefyNotificationSettings = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  var KEYS = ['likes', 'comments', 'mentions', 'follows'];
  var LOCAL_KEY = 'lorefy.notifications.settings.v1';
  var ROWS = {
    likes: ['heart', 'الإعجابات', 'Likes', 'بمراجعاتك ومنشوراتك', 'On your reviews and posts'],
    comments: ['message-circle', 'التعليقات والردود', 'Comments and replies', 'مع نص التعليق', 'With what they wrote'],
    mentions: ['at-sign', 'الإشارات', 'Mentions', 'عندما يذكرك أحد بـ @', 'When someone tags you with @'],
    follows: ['user-plus', 'متابعون جدد', 'New followers', 'عندما يتابعك قارئ', 'When a reader follows you']
  };

  function english() { return root.document && root.document.documentElement.lang === 'en'; }
  function t(ar, en) { return english() ? en : ar; }
  function defaults() { return { likes: true, comments: true, mentions: true, follows: true }; }
  function clean(value) {
    var out = defaults();
    KEYS.forEach(function (key) { if (value && typeof value[key] === 'boolean') out[key] = value[key]; });
    return out;
  }
  function readLocal() { try { return clean(JSON.parse(root.localStorage.getItem(LOCAL_KEY) || '{}')); } catch (e) { return defaults(); } }
  function writeLocal(value) { try { root.localStorage.setItem(LOCAL_KEY, JSON.stringify(clean(value))); } catch (e) {} }

  async function load() {
    var backend = root.LorefyBackend;
    if (backend && backend.mode === 'live' && backend.getNotificationSettings) {
      var remote = await backend.getNotificationSettings();
      if (remote) { writeLocal(remote); return clean(remote); }
    }
    return readLocal();
  }
  async function save(patch) {
    var backend = root.LorefyBackend, next = Object.assign(readLocal(), patch);
    if (backend && backend.mode === 'live' && backend.setNotificationSettings) next = clean(await backend.setNotificationSettings(patch));
    writeLocal(next);
    return next;
  }

  function node(tag, cls, text) {
    var n = root.document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function icon(name) { var i = node('i'); i.setAttribute('data-lucide', name); i.setAttribute('aria-hidden', 'true'); return i; }
  function toggle(label, on, change) {
    var b = node('button', 'lf-ns-switch');
    b.type = 'button';
    b.setAttribute('role', 'switch');
    b.setAttribute('aria-label', label);
    b.setAttribute('aria-checked', String(!!on));
    b.addEventListener('click', function () { change(b.getAttribute('aria-checked') !== 'true'); });
    return b;
  }

  // A sheet over the app with focus kept inside it; resolves when it closes.
  function sheet(className, label, build) {
    var doc = root.document, previous = doc.activeElement;
    var overlay = node('div', 'lf-ns-overlay'), scrim = node('button', 'lf-ns-scrim'), panel = node('section', 'lf-ns-sheet ' + className);
    overlay.dir = english() ? 'ltr' : 'rtl';
    scrim.type = 'button'; scrim.tabIndex = -1; scrim.setAttribute('aria-label', t('إغلاق', 'Close'));
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', label);
    overlay.appendChild(scrim); overlay.appendChild(panel);
    return new Promise(function (resolve) {
      var done = false;
      function close(result) {
        if (done) return; done = true;
        doc.removeEventListener('keydown', keys, true);
        overlay.classList.add('is-closing');
        root.setTimeout(function () { overlay.remove(); }, 180);
        if (previous && previous.isConnected && previous.focus) previous.focus();
        resolve(result);
      }
      function keys(event) {
        if (event.key === 'Escape') { event.preventDefault(); close('dismiss'); return; }
        if (event.key !== 'Tab') return;
        var items = Array.prototype.filter.call(panel.querySelectorAll('button,[href]'), function (n) { return !n.disabled && n.getClientRects().length; });
        if (!items.length) return;
        var first = items[0], last = items[items.length - 1];
        if (event.shiftKey && doc.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      scrim.addEventListener('click', function () { close('dismiss'); });
      build(panel, close);
      doc.body.appendChild(overlay);
      doc.addEventListener('keydown', keys, true);
      try { root.lucide && root.lucide.createIcons({ root: panel }); } catch (e) {}
      // The sheet itself takes focus, so VoiceOver reads its title and no ring flashes on a button.
      panel.tabIndex = -1;
      panel.focus();
    });
  }

  function openSystemSettings() {
    // iOS opens this app's page in Settings for this address; elsewhere nothing happens.
    try { root.location.href = 'app-settings:'; } catch (e) {}
  }

  async function open() {
    if (!root.document || root.document.querySelector('.lf-ns-overlay:not(.is-closing)')) return;
    var runtime = root.LorefyNativeRuntime;
    return sheet('is-settings', t('الإشعارات', 'Notifications'), function (panel, close) {
      var head = node('header', 'lf-ns-head'), title = node('h2', null, t('الإشعارات', 'Notifications')), done = node('button', 'lf-ns-done', t('تم', 'Done'));
      done.type = 'button';
      done.addEventListener('click', function () { close('done'); });
      head.appendChild(title); head.appendChild(done); panel.appendChild(head);
      var body = node('div', 'lf-ns-body'); panel.appendChild(body);

      var push = node('div', 'lf-ns-group'), pushRow = node('div', 'lf-ns-row'), pushNote = node('div', 'lf-ns-note');
      var pushCopy = node('span', 'lf-ns-copy'), pushTitle = node('strong', null, t('الإشعارات خارج التطبيق', 'Lock screen alerts')), pushSub = node('small');
      pushCopy.appendChild(pushTitle); pushCopy.appendChild(pushSub);
      var pushIcon = node('span', 'lf-ns-icon'); pushIcon.appendChild(icon('bell'));
      var pushSwitch = toggle(t('الإشعارات خارج التطبيق', 'Lock screen alerts'), false, async function (on) {
        pushSwitch.disabled = true;
        try { if (runtime) await runtime.setPushEnabled(on); } catch (e) {}
        await renderPush();
      });
      pushRow.appendChild(pushIcon); pushRow.appendChild(pushCopy); pushRow.appendChild(pushSwitch);
      push.appendChild(pushRow); push.appendChild(pushNote);
      var showPush = root.Capacitor?.getPlatform?.() !== 'android';
      if (showPush) body.appendChild(push);

      async function renderPush() {
        var status = runtime && runtime.pushStatus ? await runtime.pushStatus() : 'unsupported';
        var on = status === 'granted' && runtime.pushEnabled();
        pushSwitch.disabled = status === 'unsupported' || status === 'denied';
        pushSwitch.hidden = status === 'unsupported';
        pushSwitch.setAttribute('aria-checked', String(on));
        pushSub.textContent = status === 'unsupported' ? t('تعمل في تطبيق iPhone', 'Available in the iPhone app')
          : status === 'denied' ? t('متوقفة من إعدادات iPhone', 'Turned off in iPhone Settings')
          : on ? t('مفعّلة', 'On') : t('متوقفة', 'Off');
        pushNote.textContent = '';
        pushNote.hidden = status !== 'denied';
        if (status === 'denied') {
          pushNote.appendChild(node('p', null, t('لتفعيلها: الإعدادات ← Lorefy ← الإشعارات، ثم شغّل «السماح بالإشعارات».', 'To turn them on: Settings › Lorefy › Notifications, then Allow Notifications.')));
          var go = node('button', 'lf-ns-link', t('فتح الإعدادات', 'Open Settings'));
          go.type = 'button'; go.addEventListener('click', openSystemSettings);
          pushNote.appendChild(go);
        }
      }

      var kinds = node('div', 'lf-ns-group'), caption = node('h3', 'lf-ns-caption', t('نبّهني عند', 'Alert me about'));
      body.appendChild(caption); body.appendChild(kinds);
      var error = node('p', 'lf-ns-error'); error.setAttribute('role', 'alert'); error.hidden = true;
      var switches = {}, cached = readLocal();
      KEYS.forEach(function (key) {
        var spec = ROWS[key], row = node('div', 'lf-ns-row'), mark = node('span', 'lf-ns-icon is-' + key), copy = node('span', 'lf-ns-copy');
        mark.appendChild(icon(spec[0]));
        copy.appendChild(node('strong', null, t(spec[1], spec[2]))); copy.appendChild(node('small', null, t(spec[3], spec[4])));
        var s = toggle(t(spec[1], spec[2]), cached[key], async function (on) {
          var patch = {}; patch[key] = on;
          s.setAttribute('aria-checked', String(on)); s.disabled = true; s.classList.add('is-saving'); error.hidden = true;
          try { await save(patch); }
          catch (e) { s.setAttribute('aria-checked', String(!on)); error.textContent = t('تعذر حفظ الاختيار. حاول مجددًا.', 'Could not save. Try again.'); error.hidden = false; }
          s.disabled = false; s.classList.remove('is-saving');
        });
        s.disabled = true; switches[key] = s;
        row.appendChild(mark); row.appendChild(copy); row.appendChild(s); kinds.appendChild(row);
      });
      body.appendChild(error);
      body.appendChild(node('p', 'lf-ns-foot', t('كل التنبيهات تبقى في صندوق الإشعارات داخل التطبيق، حتى ما تطفئه هنا.', 'Everything still appears in your in-app inbox, even what you turn off here.')));

      if (showPush) renderPush();
      // Saved values land without sliding; only a tap animates a switch.
      // Reading a size settles the saved values first, so turning motion on cannot slide them.
      function ready() { void panel.offsetWidth; panel.classList.add('is-ready'); }
      load().then(function (value) {
        KEYS.forEach(function (key) { switches[key].setAttribute('aria-checked', String(value[key])); switches[key].disabled = false; });
        ready();
      }).catch(function () {
        KEYS.forEach(function (key) { switches[key].disabled = false; });
        ready();
      });
    });
  }

  // Shown before the one-time iOS prompt, so the reader decides knowing what they will get.
  function invite() {
    if (!root.document || root.document.querySelector('.lf-ns-overlay:not(.is-closing)')) return Promise.resolve('busy');
    return sheet('is-invite', t('تفعيل الإشعارات', 'Turn on notifications'), function (panel, close) {
      var badge = node('span', 'lf-ns-hero'); badge.appendChild(icon('bell-ring'));
      panel.appendChild(badge);
      panel.appendChild(node('h2', null, t('لا يفوتك أي تفاعل', 'Never miss a reply')));
      panel.appendChild(node('p', 'lf-ns-lead', t('نخبرك فور ما يتفاعل أحد معك، حتى والتطبيق مغلق.', 'We let you know the moment someone responds, even when the app is closed.')));
      var list = node('ul', 'lf-ns-points');
      [['heart', 'من أعجبته مراجعتك أو منشورك', 'Who liked your review or post'], ['message-circle', 'الردود والتعليقات بنصها', 'Replies and comments, word for word'], ['user-plus', 'المتابعون الجدد والإشارات', 'New followers and mentions']].forEach(function (item) {
        var li = node('li'); li.appendChild(icon(item[0])); li.appendChild(node('span', null, t(item[1], item[2]))); list.appendChild(li);
      });
      panel.appendChild(list);
      var yes = node('button', 'lf-ns-primary', t('تفعيل الإشعارات', 'Turn on notifications')), later = node('button', 'lf-ns-secondary', t('ليس الآن', 'Not now'));
      yes.type = later.type = 'button';
      yes.addEventListener('click', function () { close('accept'); });
      later.addEventListener('click', function () { close('later'); });
      panel.appendChild(yes); panel.appendChild(later);
    });
  }

  return { open: open, invite: invite, load: load, save: save, clean: clean };
});
