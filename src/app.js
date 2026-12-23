(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); };
  var norm = function (s) { return (s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
  function readJSON(id) { try { return JSON.parse($(id).textContent); } catch (e) { return null; } }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* theme: system by default, remembered per viewer */
  var tb = $("theme-btn"), root = document.documentElement;
  function isDark() { var t = root.dataset.theme; return t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches; }
  function label() { if (tb) tb.textContent = isDark() ? "House lights" : "Lights down"; }
  if (tb) { label(); tb.addEventListener("click", function () { var n = isDark() ? "light" : "dark"; root.dataset.theme = n; store("jingle-theme", n); label(); }); }

  /* reading progress */
  var pr = $("progress");
  if (pr) window.addEventListener("scroll", function () {
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    pr.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
  }, { passive: true });

  /* footnotes: hover or focus shows the source title */
  all("sup.fn a").forEach(function (a) {
    var li = $("src-" + a.dataset.n); if (li) a.title = li.textContent.trim();
  });

  /* chip groups + search filter helper */
  function filter(input, chipsSel, items, attrS, attrK) {
    var q = $(input), k = "", chips = all(chipsSel);
    function go() {
      var t = norm(q ? q.value.trim() : ""), n = 0;
      items.forEach(function (el) {
        var m = (!t || norm(el.dataset[attrS] || el.textContent).indexOf(t) > -1) && (!k || el.dataset[attrK] === k);
        el.classList.toggle("hide", !m); if (m) n++;
      });
      return n;
    }
    chips.forEach(function (b) { b.addEventListener("click", function () { k = b.dataset[attrK]; chips.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); after(go()); }); });
    var cnt = null, after = function (n) { if (cnt) cnt.textContent = n + " of " + items.length; };
    if (q) q.addEventListener("input", function () { after(go()); });
    return function (c) { cnt = c; after(go()); };
  }
  [["pa", "#packages"], ["ma", "#makers"], ["st", "#stations"], ["ru", "#rules"]].forEach(function (t) {
    var rows = all("#" + t[0] + "-list tr");
    if (rows.length) filter(t[0] + "-q", t[1] + " .chips button", rows, "s", "k")($(t[0] + "-cnt"));
  });
  var gl = all("#gl-list li");
  if (gl.length) filter("gl-q", "#glossary .chips button", gl, "s", "x")(null);
  var tl = all("#tl-list li");
  if (tl.length) filter(null, "#timeline .chips button", tl, "s", "era")(null);

  /* the cart machine: type call letters, punch a cart, five synthesized singers sing them. The tune was written for this page. */
  var jg = $("jg");
  if (jg) {
    var inp = $("jg-in"), tiles = [].slice.call($("jg-tiles").children), msg = $("jg-txt"), vu = $("jg-vu"), vg = vu.getContext("2d"), cs = [].slice.call(jg.querySelectorAll(".jg-c"));
    var ac = null, plate, lim, an, job = null, raf = 0, needle = 0, buf = null;
    /* vowels as formants in Hz: the resonances that make an "ee" an "ee" */
    var V = {iy: [300, 2250, 3000], ih: [400, 1950, 2550], ey: [440, 2050, 2650], eh: [560, 1820, 2550], aa: [740, 1160, 2550], ah: [640, 1220, 2500], ow: [520, 900, 2450], uw: [330, 850, 2300], l: [370, 950, 2700], m: [270, 1050, 2200], n: [280, 1600, 2500], r: [430, 1280, 1700], w: [310, 660, 2300], y: [290, 2150, 2900]};
    /* each letter: consonant, then vowel glide with rough shares of the note, then closing consonant */
    var A = {A: ["", ["ey", 3, "iy", 2]], B: ["b", ["iy", 5]], C: ["s", ["iy", 5]], D: ["d", ["iy", 5]], E: ["", ["iy", 5]], F: ["", ["eh", 5], "f"], G: ["j", ["iy", 5]], H: ["", ["ey", 3, "iy", 1.4], "ch"], I: ["", ["aa", 3, "iy", 2]], J: ["j", ["ey", 3, "iy", 2]], K: ["k", ["ey", 3, "iy", 2]], L: ["", ["eh", 3, "l", 2]], M: ["", ["eh", 3, "m", 2]], N: ["", ["eh", 3, "n", 2]], O: ["", ["ow", 3, "uw", 2]], P: ["p", ["iy", 5]], Q: ["k", ["y", 1, "uw", 4]], R: ["", ["aa", 3, "r", 2]], S: ["", ["eh", 5], "s"], T: ["t", ["iy", 5]], U: ["", ["y", 1, "uw", 4]], V: ["v", ["iy", 5]], W: ["d", ["ah", 1.6, "l", 1, "y", .5, "uw", 3]], X: ["", ["eh", 4], "ks"], Y: ["", ["w", 1, "aa", 3, "iy", 1.6]], Z: ["z", ["iy", 5]]};
    var NZ = {s: [6200, .8, .16, .13], z: [5600, .8, .1, .1], f: [4200, .5, .07, .12], v: [3000, .5, .05, .07], j: [2900, 1, .17, .07], ch: [2900, 1, .2, .13], t: [4300, .9, .2, .035], d: [3300, .9, .14, .025], k: [2000, 1.2, .2, .035], p: [1000, .8, .16, .03], b: [800, .8, .13, .02]};
    /* chords, low voice to high; the top line is the melody */
    var CH = [[53, 60, 69, 72, 76], [55, 62, 65, 72, 74], [56, 63, 67, 72, 79], [48, 60, 67, 74, 76]], END = [48, 60, 67, 76, 84];
    var hz = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
    function letters() { return inp.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4); }
    /* a plan is a list of sung notes, band hits and the total length, so the label on the cart is always the real length */
    function plan(kind) {
      var w = letters().split(""), P = {sing: [], hit: [], roll: [], bed: 0, len: 0, talk: null}, t = .06;
      function sung(step, hold, band) {
        w.forEach(function (c, i) {
          var last = i === w.length - 1, d = last ? hold : step * (c === "W" ? 1.5 : 1), ch = last ? (kind === "big" ? END : CH[3]) : CH[(4 - w.length + i) % 4];
          P.sing.push({c: c, i: i, t: t, d: d, ch: ch}); if (band) P.hit.push({t: t, ch: ch, d: last ? Math.min(.9, d) : .16, big: last}); t += d;
        });
      }
      if (kind === "shot") { sung(.3, 1.15, true); P.len = t + .5; }
      else if (kind === "dry") { sung(.62, 2.1, false); P.len = t + .7; }
      else if (kind === "big") { P.roll.push([t, .9]); t += .92; P.hit.push({t: t, ch: CH[0], d: .14}, {t: t + .32, ch: CH[1], d: .14}, {t: t + .64, ch: CH[2], d: .3}); t += 1.1; sung(.42, 2.4, true); P.hit.push({t: t + .08, ch: END, d: .12, big: true}); P.len = t + .9; }
      else { sung(.3, .75, true); P.bed = t; P.talk = [t, t + 4.2]; t += 4.26; sung(.3, 1.4, true); P.len = t + .6; }
      return P;
    }
    function labels() {
      var w = letters(); tiles.forEach(function (b, i) { b.textContent = w[i] || ""; b.className = w[i] ? "" : "e"; });
      cs.forEach(function (b) { b.querySelector(".jg-s").textContent = w ? plan(b.getAttribute("data-c")).len.toFixed(1) + " s" : "-"; });
    }
    function boot() {
      if (ac) { if (ac.state !== "running") ac.resume(); return; }
      ac = new (window.AudioContext || window.webkitAudioContext)(); var r = ac.sampleRate, i, k, n = Math.floor(r * 1.2), ir = ac.createBuffer(2, n, r), d;
      for (k = 0; k < 2; k++) { d = ir.getChannelData(k); for (i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.4) * Math.min(1, i / (r * .012)); }
      buf = ac.createBuffer(1, r * 2, r); d = buf.getChannelData(0); for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      plate = ac.createConvolver(); plate.buffer = ir; lim = ac.createDynamicsCompressor(); lim.threshold.value = -16; lim.ratio.value = 5; lim.attack.value = .004; lim.release.value = .14;
      an = ac.createAnalyser(); an.fftSize = 1024; plate.connect(lim); lim.connect(an); an.connect(ac.destination);
    }
    function play(kind) {
      try { boot(); } catch (e) { return; }
      var P = plan(kind), t0 = ac.currentTime + .05, src = [], out = ac.createGain(), wet = ac.createGain(), end = t0 + P.len;
      out.gain.value = .62; wet.gain.value = kind === "dry" ? .34 : .2; out.connect(lim); out.connect(wet); wet.connect(plate);
      function osc(type, f, t, d, to, det) { var o = ac.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.connect(to); o.start(t); o.stop(t + d); src.push(o); return o; }
      function env(t, a, peak, d, to) { var g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0, t + a, d / 4); g.connect(to); return g; }
      function hiss(t, f, q, v, d, to, type) { var n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = buf; b.type = type || "bandpass"; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.012, d / 3)); g.gain.setValueAtTime(v, t + d * .6); g.gain.linearRampToValueAtTime(0, t + d); n.connect(b); b.connect(g); g.connect(to); n.start(t, Math.random()); n.stop(t + d + .02); src.push(n); }
      /* two choirs: men on the bottom two parts, women on the top three, each through its own set of formants */
      var choir = [[0, 2, .94, -.22], [2, 5, 1.13, .22]].map(function (q) {
        var into = ac.createGain(), tilt = ac.createBiquadFilter(), sum = ac.createGain(), pan = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(), F = [];
        tilt.type = "lowpass"; tilt.frequency.value = 2900; tilt.Q.value = .3; into.connect(tilt); if (pan.pan) pan.pan.value = q[3];
        [[7, .8], [12, 1.15], [13, .95]].forEach(function (z) { var b = ac.createBiquadFilter(), g = ac.createGain(); b.type = "bandpass"; b.Q.value = z[0]; b.frequency.value = 500; g.gain.value = z[1]; tilt.connect(b); b.connect(g); g.connect(sum); F.push(b.frequency); });
        var body = ac.createGain(); body.gain.value = .1; tilt.connect(body); body.connect(sum); sum.gain.value = 4; sum.connect(pan); pan.connect(out);
        return {a: q[0], b: q[1], k: q[2], into: into, F: F};
      });
      function form(v, t, first) { choir.forEach(function (c) { V[v].forEach(function (f, i) { if (first) c.F[i].setValueAtTime(f * c.k, t); else c.F[i].setTargetAtTime(f * c.k, t, .028); }); }); }
      P.sing.forEach(function (n) {
        var L = A[n.c], on = n.t + t0, NC = NZ[L[0]], lead = NC ? NC[3] : 0, tail = L[2], cut = tail ? .13 : 0, d = n.d, long = d > .7, vEnd = on + d - (long ? .02 : .035) - (tail && !long ? .07 : 0), tot = 0, at = on + lead * .7, k;
        if (NC) hiss(on - lead * .3, NC[0], NC[1], NC[2], lead + .02, out);
        for (k = 1; k < L[1].length; k += 2) tot += L[1][k];
        /* on a held note the first vowel carries it and the glide comes at the end, the way singers do it */
        form(L[1][0], at - .001, true);
        var span = vEnd - at, quick = Math.min(span, .42), pos = at;
        for (k = 0; k < L[1].length; k += 2) {
          if (k) form(L[1][k], pos);
          pos += (L[1][k + 1] / tot) * quick;
          if (long && ((n.c === "W" || n.c === "Q" || n.c === "U") ? k === L[1].length - 2 : k === (n.c === "Y" ? 2 : 0))) pos += span - quick;
        }
        choir.forEach(function (c) {
          for (var v = c.a; v < c.b; v++) [-1, 1].forEach(function (s) {
            var g = ac.createGain(), f = hz(n.ch[v]), pk = (v === 4 ? .15 : v === 0 ? .15 : .105), st = at + v * .004 + (s > 0 ? .009 : 0);
            g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(pk, st + .03); if (long) g.gain.linearRampToValueAtTime(pk * 1.16, st + (vEnd - st) * .7); g.gain.setTargetAtTime(0, vEnd, .022); g.connect(c.into);
            var o = osc("sawtooth", f, st, vEnd - st + .16, g, s * (5 + v)); o.frequency.setValueAtTime(f * .985, st); o.frequency.setTargetAtTime(f, st, .022);
            if (long) { var lf = ac.createOscillator(), lg = ac.createGain(); lf.frequency.value = 5.1 + v * .13 + s * .1; lg.gain.setValueAtTime(0, st); lg.gain.setValueAtTime(0, st + .35); lg.gain.linearRampToValueAtTime(13, st + .8); lf.connect(lg); lg.connect(o.detune); lf.start(st); lf.stop(vEnd + .16); src.push(lf); }
          });
        });
        if (tail === "ks") { hiss(vEnd + .015, 2000, 1.2, .2, .03, out); hiss(vEnd + .05, 6200, .8, .15, .12, out); } else if (tail) hiss(vEnd - .01, NZ[tail][0], NZ[tail][1], NZ[tail][2], NZ[tail][3], out);
      });
      function kick(t, v) { var g = env(t, .003, v, .16, out), o = osc("sine", 130, t, .3, g); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + .09); }
      function snare(t, v) { hiss(t, 2400, .5, v, .11, out); var g = env(t, .002, v * .8, .08, out); osc("triangle", 190, t, .15, g); }
      function bass(m, t, d) { var g = env(t, .006, .24, d * 1.6, out); osc("triangle", hz(m), t, d * 1.7, g); }
      P.hit.forEach(function (h) {
        var t = h.t + t0, lp = ac.createBiquadFilter(), g = env(t, .012, h.big ? .05 : .042, h.d * 2.6, lp); lp.type = "lowpass"; lp.Q.value = 1.2; lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(4200, t + .04); lp.frequency.setTargetAtTime(1300, t + .05, .16); lp.connect(out);
        h.ch.slice(1).forEach(function (m, i) { osc("sawtooth", hz(m), t, h.d * 2.4 + .3, g, i % 2 ? 7 : -7); });
        bass(h.ch[0] - 12 < 36 ? h.ch[0] : h.ch[0] - 12, t, h.d + .1); kick(t, .42); snare(t, h.big ? .15 : .09); if (h.big) hiss(t, 7200, .5, .06, Math.min(1.1, h.d + .3), out, "highpass");
        [12, 19].forEach(function (up, i) { var q = env(t + i * .004, .002, .05, h.big ? 1.1 : .4, out); osc("sine", hz(h.ch[4] + up - (up > 12 ? 7 : 0)), t, h.big ? 1.3 : .5, q); });
      });
      P.roll.forEach(function (r) { for (var i = 0; i < 9; i++) snare(r[0] + t0 + i * .1, .05 + i * .013); kick(r[0] + t0, .4); kick(r[0] + t0 + .4, .4); });
      if (P.bed) for (var i = 0; i < 16; i++) { var bt = P.bed + t0 + i * .2625, cd = CH[[0, 0, 1, 1][Math.floor(i / 4)]], e = env(bt, .004, .055, .16, out); if (i % 4 === 0) kick(bt, .42); if (i % 4 === 2) snare(bt, .1); hiss(bt, 8200, .6, .035, .04, out, "highpass"); if (i % 2 === 0) bass(i % 4 ? cd[0] + 7 : cd[0], bt, .16); if (i % 4 === 1 || i % 4 === 2) cd.slice(1, 4).forEach(function (m) { osc("triangle", hz(m + 12), bt, .3, e); }); }
      job = {kind: kind, out: out, src: src, t0: t0, end: end, P: P};
      cs.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-c") === kind ? "true" : "false"); }); jg.classList.add("on"); loop();
    }
    function stop() {
      if (!job) return; var j = job, t = ac.currentTime; job = null;
      j.out.gain.cancelScheduledValues(t); j.out.gain.setValueAtTime(j.out.gain.value, t); j.out.gain.linearRampToValueAtTime(0, t + .025);
      j.src.forEach(function (o) { try { o.stop(t + .03); } catch (e) {} }); setTimeout(function () { j.out.disconnect(); }, 80);
      cs.forEach(function (b) { b.setAttribute("aria-pressed", "false"); }); jg.classList.remove("on"); say(""); tiles.forEach(function (b) { b.classList.remove("s"); });
    }
    function say(m) { if (msg.textContent !== m) msg.textContent = m; }
    function meter(v) {
      vg.clearRect(0, 0, 300, 60); for (var i = 0; i < 20; i++) { vg.fillStyle = i < v * 20 ? (i > 16 ? "#ff3b1f" : i > 12 ? "#ffd23f" : "#6fe3a1") : "rgba(238,242,255,.13)"; vg.fillRect(i * 15, 8, 11, 44); }
    }
    function loop() { if (!raf) raf = requestAnimationFrame(tick); }
    function tick() {
      raf = 0; var lv = 0;
      if (job) {
        var t = ac.currentTime, x = t - job.t0, now = -1; job.P.sing.forEach(function (n) { if (x >= n.t && x < n.t + n.d) now = n.i; });
        tiles.forEach(function (b, i) { b.classList.toggle("s", i === now); });
        var k = job.P.talk; say(k && x >= k[0] && x < k[1] ? "Talk now. " + Math.ceil(k[1] - x) : "");
        if (!buf.f) buf.f = new Float32Array(an.fftSize); an.getFloatTimeDomainData(buf.f); for (var i = 0, m = 0; i < buf.f.length; i++) m += buf.f[i] * buf.f[i]; lv = Math.min(1, Math.sqrt(m / buf.f.length) * 4.2);
        if (t > job.end) stop();
      }
      needle = lv > needle ? needle + (lv - needle) * .5 : needle * .88; meter(needle); if (job || needle > .02) loop(); else { needle = 0; meter(0); }
    }
    cs.forEach(function (b) { b.addEventListener("click", function () { var k = b.getAttribute("data-c"), same = job && job.kind === k; stop(); if (same) return; if (!letters()) { say("Type a letter first."); inp.focus(); return; } play(k); }); });
    inp.addEventListener("input", function () { stop(); var c = letters(); if (inp.value !== c) inp.value = c; labels(); say(""); });
    inp.addEventListener("focus", function () { inp.select(); });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter" && letters()) { e.preventDefault(); stop(); play("shot"); } });
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); });
    labels(); meter(0);
  }
  /* quiz */
  var qd = readJSON("quiz-data"), qz = $("quiz");
  if (qd && qz) {
    var score = 0, done = 0;
    qd.forEach(function (q, i) {
      var d = document.createElement("div"); d.className = "q";
      d.innerHTML = "<p><b>" + (i + 1) + ".</b> " + q.q.replace(/</g, "&lt;") + "</p>";
      q.options.forEach(function (o, j) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = o;
        b.addEventListener("click", function () {
          if (d.dataset.done) return; d.dataset.done = 1; done++;
          if (j === q.answer) { score++; b.classList.add("right"); } else { b.classList.add("wrong"); d.querySelectorAll("button")[q.answer].classList.add("right"); }
          var w = document.createElement("p"); w.className = "why";
          w.innerHTML = q.why.replace(/</g, "&lt;") + (q.section ? ' <a href="/' + q.section + '/">Read more</a>' : "") + (done === qd.length ? " <b>Score: " + score + " of " + qd.length + ".</b>" : "");
          d.appendChild(w);
        });
        d.appendChild(b);
      });
      qz.appendChild(d);
    });
  }
})();
