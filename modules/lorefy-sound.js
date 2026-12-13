/* Lorefy's own short sounds, drawn in code: no audio files, no downloads, nothing looping.
   Paper, wood and a small music box. Never the only sign of anything; off with its own switch. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LorefySound = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  var KEY = 'lorefy.ui.sounds.v1', NOTES = [523.25, 587.33, 659.25, 783.99, 880];
  var ctx = null, noise = null, idle = 0, last = {}, big = -1e4;

  function on() { try { return root.localStorage.getItem(KEY) !== 'off'; } catch (error) { return true; } }
  function setOn(value) { try { root.localStorage.setItem(KEY, value ? 'on' : 'off'); return true; } catch (error) { return false; } }

  // Fast in, natural fade out: a sound that simply stops ends with a click.
  function envelope(c, out, at, gain, length) {
    var g = c.createGain();
    g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(gain, at + .006); g.gain.exponentialRampToValueAtTime(.0001, at + length);
    g.connect(out); return g;
  }
  function tone(c, out, at, from, to, gain, length, type) {
    var o = c.createOscillator(); o.type = type || 'sine';
    o.frequency.setValueAtTime(from, at); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + length * .7);
    o.connect(envelope(c, out, at, gain, length)); o.start(at); o.stop(at + length + .02);
  }
  function paper(c, out, at, from, to, gain, length) {
    if (!noise || noise.sampleRate !== c.sampleRate) {
      noise = c.createBuffer(1, Math.ceil(c.sampleRate / 2), c.sampleRate);
      for (var data = noise.getChannelData(0), i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    var s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = noise;
    f.type = 'bandpass'; f.Q.value = .9; f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + length);
    s.connect(f); f.connect(envelope(c, out, at, gain, length)); s.start(at); s.stop(at + length + .02);
  }
  // A music-box note: the tone and a quiet octave above it that fades first.
  function chime(c, out, at, note, gain, length) { tone(c, out, at, note, note, gain, length); tone(c, out, at, note * 2, note * 2, gain * .3, length * .5); }

  var SOUNDS = {
    // One note per feather, rising with the rating.
    rate:function (c, out, at, step) { chime(c, out, at, NOTES[Math.max(1, Math.min(5, step || 1)) - 1], .1, .26); },
    // A book set down on a shelf.
    shelf:function (c, out, at) { tone(c, out, at, 190, 82, .3, .16); paper(c, out, at, 1900, 700, .1, .08); chime(c, out, at + .07, NOTES[3], .045, .3); },
    // A feather leaves the hand, and two notes answer.
    post:function (c, out, at) { paper(c, out, at, 700, 4200, .13, .3); chime(c, out, at + .13, NOTES[3], .08, .28); chime(c, out, at + .23, NOTES[3] * 1.5, .08, .42); },
    page:function (c, out, at) { paper(c, out, at, 1200, 3600, .12, .09); paper(c, out, at + .07, 3000, 1100, .09, .13); },
    like:function (c, out, at) { tone(c, out, at, 560, 900, .09, .1); },
    done:function (c, out, at) { [0, 2, 3].forEach(function (n, i) { chime(c, out, at + i * .1, NOTES[n], .085, .4); }); chime(c, out, at + .32, NOTES[0] * 2, .1, .8); },
    // Lower, never harsh: it informs, it does not punish.
    error:function (c, out, at) { tone(c, out, at, 311, 311, .1, .14, 'triangle'); tone(c, out, at + .12, 247, 247, .1, .22, 'triangle'); }
  };

  function rest() { root.clearTimeout(idle); idle = root.setTimeout(function () { if (ctx && ctx.state === 'running') ctx.suspend().catch(function () {}); }, 2000); }
  // Phones only let audio start inside a real touch, so the first one prepares it.
  function unlock() {
    if (ctx || !on()) return;
    try {
      var Audio = root.AudioContext || root.webkitAudioContext; if (!Audio) return;
      // Plays beside the reader's music and follows the iPhone silent switch.
      if (root.navigator.audioSession) root.navigator.audioSession.type = 'ambient';
      ctx = new Audio({ latencyHint:'interactive' }); ctx.resume().then(rest, function () {});
    } catch (error) { ctx = null; }
  }
  function play(kind, step) {
    if (!SOUNDS[kind] || !on() || root.document.hidden) return false;
    var now = root.performance.now(), large = kind === 'post' || kind === 'done';
    // Publishing a review can also finish the work: one moment, one melody.
    if (now - (last[kind] || -1e4) < 70 || large && now - big < 900) return false;
    unlock(); if (!ctx) return false;
    last[kind] = now; if (large) big = now;
    ctx.resume().then(function () { SOUNDS[kind](ctx, ctx.destination, ctx.currentTime + .005, step); rest(); }).catch(function () {});
    return true;
  }
  if (root.document && root.document.addEventListener) root.document.addEventListener('click', unlock, true);
  return { play:play, on:on, setOn:setOn, sounds:SOUNDS };
});
