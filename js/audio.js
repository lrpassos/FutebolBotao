/* Sons sintetizados com Web Audio API (nenhum arquivo de áudio) */
window.FB = window.FB || {};
FB.Sound = (function () {
  var ac = null, master = null, noiseBuf = null, enabled = true, lastT = {};

  try { enabled = localStorage.getItem('fb-sound') !== 'off'; } catch (e) { }

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    ac = new C();
    master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function ok(key, gap) {
    if (!ac || !enabled) return false;
    var t = ac.currentTime;
    if (lastT[key] !== undefined && t - lastT[key] < gap) return false;
    lastT[key] = t;
    return true;
  }

  function noise(dur, freq, q, gain, type, t0) {
    var t = t0 || ac.currentTime;
    var s = ac.createBufferSource(); s.buffer = noiseBuf;
    var f = ac.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    var g = ac.createGain();
    g.gain.setValueAtTime(Math.max(0.0001, gain), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }

  function tone(freq, dur, gain, type, t0, slideTo) {
    var t = t0 || ac.currentTime;
    var o = ac.createOscillator(); o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    var g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function vol(v) { return Math.min(1, Math.max(0.05, v / 900)); }

  function blow(t0, dur) {
    var o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = 2850;
    var lfo = ac.createOscillator(); lfo.frequency.value = 32;
    var lg = ac.createGain(); lg.gain.value = 160;
    lfo.connect(lg); lg.connect(o.frequency);
    var g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.22, t0 + 0.03);
    g.gain.setValueAtTime(0.22, t0 + dur - 0.05);
    g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); lfo.start(t0); o.stop(t0 + dur + 0.05); lfo.stop(t0 + dur + 0.05);
    noise(dur, 3000, 4, 0.05, 'bandpass', t0);
  }

  return {
    init: init,
    isOn: function () { return enabled; },
    audio: function () { return ac ? { ac: ac, master: master } : null; },   // usado pela bateria
    toggle: function () {
      enabled = !enabled;
      try { localStorage.setItem('fb-sound', enabled ? 'on' : 'off'); } catch (e) { }
      return enabled;
    },
    flick: function (p) { if (!ok('flick', 0.03)) return; noise(0.05, 2600, 1.5, 0.12 + 0.25 * p); },
    hit: function (v) {           // botão na bola
      if (!ok('hit', 0.03)) return;
      var a = vol(v); noise(0.06, 2300, 2, 0.55 * a); tone(1150, 0.05, 0.22 * a, 'triangle');
    },
    clack: function (v) {         // botão com botão
      if (!ok('clack', 0.03)) return;
      var a = vol(v); noise(0.07, 1300, 3, 0.6 * a); tone(540, 0.06, 0.25 * a, 'triangle');
    },
    wall: function (v) {          // tabela
      if (!ok('wall', 0.05)) return;
      var a = vol(v); noise(0.12, 380, 1, 0.7 * a, 'lowpass'); tone(160, 0.08, 0.2 * a, 'sine');
    },
    post: function (v) {          // trave
      if (!ok('post', 0.08)) return;
      var a = Math.max(0.35, vol(v));
      tone(1320, 0.55, 0.3 * a); tone(2010, 0.4, 0.18 * a); tone(3170, 0.25, 0.09 * a);
    },
    keeper: function (v) {
      if (!ok('keeper', 0.05)) return;
      var a = vol(v); noise(0.08, 900, 2, 0.6 * a); tone(330, 0.08, 0.25 * a, 'triangle');
    },
    whistle: function (kind) {
      if (!ok('whistle', 0.1)) return;
      var t = ac.currentTime + 0.01;
      if (kind === 'start') blow(t, 0.7);
      else if (kind === 'foul') { blow(t, 0.16); blow(t + 0.24, 0.35); }
      else if (kind === 'end') { blow(t, 0.3); blow(t + 0.42, 0.3); blow(t + 0.84, 1.0); }
      else blow(t, 0.25);
    },
    goal: function () {
      if (!ok('goal', 0.5)) return;
      var t = ac.currentTime;
      // torcida
      var s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      var f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.6;
      var g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.55, t + 0.35);
      g.gain.setValueAtTime(0.55, t + 1.2);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
      s.connect(f); f.connect(g); g.connect(master);
      s.start(t); s.stop(t + 3.5);
      // corneta de festa
      var notes = [523, 659, 784, 1047];
      for (var i = 0; i < notes.length; i++) tone(notes[i], 0.35, 0.07, 'sawtooth', t + 0.1 + i * 0.12);
      tone(1047, 0.8, 0.06, 'sawtooth', t + 0.6);
    },
    click: function () { if (!ok('click', 0.03)) return; tone(880, 0.05, 0.08, 'triangle'); }
  };
})();
