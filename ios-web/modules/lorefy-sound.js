/* Lorefy's short sounds: paper, a book set down, soft plucked strings. The files and their free licence are in
   assets/sounds. Nothing loops, never the only sign of anything; off with its own switch. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LorefySound = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  var KEY = 'lorefy.ui.sounds.v1', KINDS = ['rate', 'shelf', 'post', 'page', 'like', 'done', 'error'];
  // One note per feather, rising with the rating.
  var STEPS = [.75, .84, .94, 1.12, 1.26];
  var ctx = null, files = {}, idle = 0, last = {}, big = -1e4;

  function on() { try { return root.localStorage.getItem(KEY) !== 'off'; } catch (error) { return true; } }
  var revision = 0, playing = new Set();
  function silence() {
    revision++;
    playing.forEach(function (source) { try { source.stop(); } catch (_) {} });
    playing.clear();
    if (ctx) rest();
  }
  function setOn(value) { try { root.localStorage.setItem(KEY, value ? 'on' : 'off'); if (!value) silence(); return true; } catch (error) { return false; } }

  function load(kind) {
    return files[kind] || (files[kind] = root.fetch('assets/sounds/' + kind + '.wav')
      .then(function (reply) { if (!reply.ok) throw Error('Sound ' + reply.status); return reply.arrayBuffer(); })
      .then(function (bytes) { return new Promise(function (resolve, reject) { ctx.decodeAudioData(bytes, resolve, reject); }); })
      .catch(function (error) { delete files[kind]; throw error; }));
  }

  function rest() { root.clearTimeout(idle); idle = root.setTimeout(function () { if (ctx && ctx.state === 'running') ctx.suspend().catch(function () {}); }, 2000); }
  // Prepare audio on a gesture that can produce feedback. Silent navigation stays cheap.
  function unlock() {
    if (ctx || !on()) return;
    try {
      var Audio = root.AudioContext || root.webkitAudioContext; if (!Audio) return;
      // Plays beside the reader's music and follows the iPhone silent switch.
      if (root.navigator.audioSession) root.navigator.audioSession.type = 'ambient';
      ctx = new Audio({ latencyHint:'interactive' }); ctx.resume().then(rest, function () {});
      // play() loads and decodes only the requested note, shared by subsequent taps.
    } catch (error) { ctx = null; }
  }
  function play(kind, step) {
    if (KINDS.indexOf(kind) < 0 || !on() || root.document.hidden) return false;
    var ticket = revision, now = root.performance.now(), large = kind === 'post' || kind === 'done';
    // Publishing a review can also finish the work: one moment, one melody.
    if (now - (last[kind] || -1e4) < 70 || large && now - big < 900) return false;
    unlock(); if (!ctx) return false;
    last[kind] = now; if (large) big = now;
    Promise.all([load(kind), ctx.resume()]).then(function (ready) {
      // A sound that arrives after its moment only confuses.
      if (ticket !== revision || !on() || root.document.hidden || root.performance.now() - now > 400) return;
      var source = ctx.createBufferSource(); source.buffer = ready[0];
      if (kind === 'rate') source.playbackRate.value = STEPS[Math.max(1, Math.min(5, Math.round(step) || 1)) - 1];
      source.onended = function () { playing.delete(source); };
      source.connect(ctx.destination); source.start(); playing.add(source);
    }).then(rest, rest);
    return true;
  }
  if (root.document && root.document.addEventListener) root.document.addEventListener('click', function (event) {
    if (ctx || event.target?.closest?.('.lf-bottom-nav, .lf-auth, .lf-lang, [role="tablist"], input, textarea')) return;
    unlock();
  }, true);
  if (root.document && root.document.addEventListener) root.document.addEventListener('visibilitychange', function () { if (root.document.hidden) silence(); });
  return { play:play, on:on, setOn:setOn };
});
