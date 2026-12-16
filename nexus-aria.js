/* ============================================================
   HOUSTON NEXUS — nexus-aria.js : how she speaks, and how the page reads

   ARIA.speak(host, lines, {id,big,keep,still,onstart}) -> Promise (letters all down, or skipped)
   ARIA.finish()     land every remaining letter now (the voice keeps talking)
   ARIA.hush()       stop her voice and let the room come back
   ARIA.quiet(bool)  the room goes quiet / comes back
   ARIA.whole()      how much of her there is, 0..1000, drives the cuts in her letters
   PROSE.play(el, text, {node,instant,done})   types a scene; her lines land inside it
   PROSE.skip() .stop() .busy()

   She does not raise her voice. The room gets quieter.
   ============================================================ */
(function () {
"use strict";
var root = window, doc = document;
var ADV = {" ":210,"!":160,"'":134,",":164,"-":238,".":164,"0":378,"1":220,"2":352,"3":352,"4":368,"5":352,"6":364,"7":338,"8":364,"9":364,":":164,";":164,"?":328,"A":386,"B":364,"C":354,"D":368,"E":308,"F":302,"G":368,"H":372,"I":152,"J":318,"K":372,"L":302,"M":496,"N":382,"O":378,"P":352,"Q":378,"R":370,"S":350,"T":338,"U":372,"V":378,"W":538,"X":378,"Y":374,"Z":338,"—":428,"’":134}, TRACK = 85;
var now = function () { return performance.now(); }, rnd = Math.random;
function still() { try { return !!(root.OPTS && OPTS.reduce) || matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }
function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function sfx(n, a) { try { if (root.SFX && SFX[n]) SFX[n](a); } catch (e) {} }

/* ---------- which words are hers ---------- */
var SYSTEM = /^(ENDING|GAME OVER|ATTUNEMENT COMPLETE|CHAPTER)/;
var NOT_HER_NODES = { ch4_a_wrongquote: 1 };           // a painted tower and a billboard, quoting her badly
var INLINE = /\b[A-Z][A-Z'’]*(?![a-z])(?:[ ,.]+[A-Z][A-Z'’]*(?![a-z])){2,}[.—]?|\bCLOSER\b|\bSTILL HERE\b|\bTHEN STAY\b/g;
function hers(l) { l = l.trim(); if (!l) return false; if (l.slice(0, 2) === "> ") return true; if (SYSTEM.test(l) || /[a-z]/.test(l)) return false; return /[A-Z]{2,}/.test(l); }
function split(text) {
  var out = [], p = [], h = null, gap = false;
  var flushP = function () { var t = p.join("\n").replace(/^\n+|\n+$/g, ""); if (t) out.push({ k: "p", t: t }); p = []; };
  text.split("\n").forEach(function (l) {
    if (hers(l)) { if (!h) { flushP(); h = { k: "her", lines: [] }; out.push(h); } if (gap && h.lines.length) h.lines.push(""); h.lines.push(l.trim().replace(/^> /, "")); gap = false; }
    else if (h && !l.trim()) gap = true;
    else { if (h) { h = null; gap = false; } p.push(l); }
  });
  flushP(); return out;
}
function key(lines) { var s = lines.filter(Boolean).join(" ").replace(/[^A-Z0-9]+/g, " ").trim(), h = 5381; for (var i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }

/* ---------- how whole she is ---------- */
var STEP = [0, 0, 150, 330, 520, 700, 860, 1000];
function want() { var v = 0; try { var f = S.flags || {}; v = f.aria_broadcast || f.aria_shared || f.seventh_open ? 1000 : STEP[Math.min(7, piecesCarried(S))] || 0; if (S.node === "static_end" || S.node === "merge_end") v = 1000; } catch (e) {} return v; }
function whole(n) {
  var v = n != null ? n : want(); if (n != null) { shown = n; set(n); return n; }
  if (shown < 0 || v < shown || still()) { shown = v; set(v); } return v;
}
var shown = -1;
function set(v) { doc.documentElement.style.setProperty("--whol", Math.round(v)); }
function mend() { var to = want(), from = shown; if (to <= from) return; shown = to; sfx("heard"); var t0 = now(); (function f() { var k = Math.min(1, (now() - t0) / 1700), e = k * k * (3 - 2 * k); set(from + (to - from) * e); if (k < 1) requestAnimationFrame(f); })(); }

/* ---------- the room ---------- */
var quietT = 0;
function quiet(on) { clearTimeout(quietT); doc.body.classList.toggle("hush", !!on); try { if (on) { MUSIC.duck(.13, 1.2); HUM.on(); } else { MUSIC.duck(1, 2.2); HUM.off(); } } catch (e) {} }

/* ---------- setting her type: shorter lines stand taller ---------- */
function width(w, sz) { var x = 0; for (var i = 0; i < w.length; i++) x += (ADV[w[i]] || 340) + TRACK; return x * sz / 1000; }
function rows(line, sz, W) { var r = 1, x = 0, sp = (ADV[" "] + TRACK) * sz / 1000; line.split(" ").forEach(function (w) { var ww = width(w, sz); if (ww > W) r = 99; if (x && x + sp + ww > W) { r++; x = ww; } else x += (x ? sp : 0) + ww; }); return r; }
function size(line, W, n, big) {
  var top = big ? 78 : n > 260 ? 46 : n > 150 ? 54 : 74, low = n > 260 ? 27 : n > 150 ? 30 : 34;
  for (var s = top; s > low; s -= 2) { var r = rows(line, s, W); if (r === 1 || (r === 2 && s <= (n > 150 ? 38 : 50)) || (r === 3 && s <= (n > 150 ? 30 : 40))) return s; }
  return low;
}
function room(host) { var p = 0; try { var c = getComputedStyle(host); p = (parseFloat(c.paddingLeft) || 0) + (parseFloat(c.paddingRight) || 0); } catch (e) {} return Math.max(220, Math.min(620, (host.clientWidth || 320) - p)) - 4; }
function build(host, lines, o) {
  var W = room(host), n = lines.join("").length, h = "";
  lines.forEach(function (l) {
    if (!l) { h += '<div class="hgap"></div>'; return; }
    h += '<div class="hl" aria-hidden="true" style="font-size:' + size(l, W, n, o.big) + 'px">' + l.split(" ").map(function (w) { return '<span class="hw">' + w.split("").map(function (c) { return '<i' + (rnd() < .45 ? ' class="v"' : "") + ">" + esc(c) + "</i>"; }).join("") + "</span>"; }).join(" ") + "</div>";
  });
  var d = doc.createElement("div"); d.className = "her" + (o.big ? " big" : ""); d.innerHTML = '<p class="sr">' + esc(lines.filter(Boolean).join(" ")) + "</p>" + h; return d;
}

/* in a fight she has one fixed space. Every row has to be inside it, because the last row is what she is asking for */
function fit(el, H, W, lines) {
  var L = el.querySelectorAll(".hl"), k = 0, z = L[L.length - 1], px = function (x) { return parseFloat(x.style.fontSize); }; if (H < 60 || !z) return;
  while (el.offsetHeight > H && k++ < 24) Array.prototype.forEach.call(L, function (x) { x.style.fontSize = Math.max(20, px(x) * .955) + "px"; });
  for (var s = px(z) + 2, last = lines[lines.length - 1]; L.length > 1 && s <= 74 && rows(last, s, W) === 1; s += 2) { var was = z.style.fontSize; z.style.fontSize = s + "px"; if (el.offsetHeight > H) { z.style.fontSize = was; break; } }
}

/* ---------- her voice ---------- */
var warm = {};
function clip(lines) { if (!root.ARIA_VOICE || (root.OPTS && (OPTS.voice === false || OPTS.sound === false))) return null; return root.ARIA_VOICE[key(lines)] || null; }
function preload(lines) { var c = clip(lines); if (!c || warm[c.f]) return; try { var a = new Audio(); a.preload = "auto"; a.src = (root.ARIA_VOICE_DIR || "vo/") + c.f; warm[c.f] = a; } catch (e) {} }

/* ---------- arrival ---------- */
var cur = null;
function schedule(el, lines, c, w) {          // [ms, what, node]
  var ev = [], t = 0, loose = 1 - w / 1000, total = lines.join("").length, pace = Math.max(.42, Math.min(1, 150 / Math.max(1, total))), hl = el.querySelectorAll(".hl"), k = 0;
  lines.forEach(function (l) {
    if (!l) { t += 620 * pace; return; }
    var L = hl[k], words = L.querySelectorAll(".hw"), at = t, span = 0;
    if (c && c.t && c.t[k] != null) { at = Math.max(t, c.t[k] * 1000 - 60); var nx = c.t[k + 1] != null ? c.t[k + 1] : c.d; span = Math.max(260, (nx - c.t[k]) * 1000 * .74); }
    var step = span ? span / Math.max(4, l.length) : 82 * pace, x = at;
    Array.prototype.forEach.call(words, function (wd, wi) {
      var ls = wd.children;
      for (var i = 0; i < ls.length; i++) { var ch = ls[i].textContent, late = rnd() < .07 * loose ? 180 + 420 * rnd() : 0; x += step * (.55 + .9 * rnd() * (.4 + .6 * loose)); ev.push([x + late, "l", ls[i]]); if (!span) x += /[.?!]/.test(ch) ? 300 * pace : /[,;:—]/.test(ch) ? 190 * pace : 0; }
      ev.push([x + 20, wi === words.length - 1 ? "e" : "w", L]); x += step * .9;
    });
    t = x + (span ? 60 : 380 * pace); k++;
  });
  ev.sort(function (a, b) { return a[0] - b[0]; }); return ev;
}
function speak(host, lines, o) {
  o = o || {}; hush(true); lines = lines.map(function (l) { return String(l).toUpperCase(); }); var w = whole(), el = build(host, lines, o), c = o.mute ? null : clip(lines);
  if (o.into) { o.into.replaceWith(el); } else { host.innerHTML = ""; host.appendChild(el); } if (o.big) fit(el, host.clientHeight - 22, room(host), lines);
  var run = { el: el, o: o, ev: null, i: 0, done: false, hold: /—$/.test(lines[lines.length - 1] || "") }; cur = run; quiet(true); if (o.onstart) o.onstart(el);
  return new Promise(function (res) {
    run.end = function () { if (run.done) return; run.done = true; el.classList.add("set"); if (!run.hold) settle(run); life(run); setTimeout(mend, 350); res(); };
    run.land = function () { el.querySelectorAll("i:not(.on)").forEach(function (x) { x.className += " on now"; }); run.end(); };
    var begin = function () {
      if (run.done) return;
      if (still()) { var L = el.querySelectorAll(".hl"), k = 0; (function nx() { if (run.done) return; if (k >= L.length) { run.end(); return; } L[k].querySelectorAll("i").forEach(function (x) { x.className += " on now"; }); L[k].classList.add("fade"); k++; setTimeout(nx, 480); })(); return; }
      run.ev = schedule(el, lines, run.voiced ? c : null, w); var t0 = now();
      (function tick() {
        if (run.done) return; var t = now() - t0;
        while (run.i < run.ev.length && run.ev[run.i][0] <= t) { var e = run.ev[run.i++]; if (e[1] === "l") e[2].classList.add("on"); else if (e[1] === "w") { if (!run.voiced) sfx("land", .7); } else { if (!run.voiced) sfx("land", 1.2); try { if (navigator.vibrate && !(root.OPTS && OPTS.rumble === false)) navigator.vibrate(9); } catch (x) {} } }
        if (run.i >= run.ev.length) { setTimeout(run.end, 220); return; } requestAnimationFrame(tick);
      })();
    };
    var lead = o.lead == null ? 420 : o.lead;
    setTimeout(function () {
      if (run.done) return; if (!c || !root.VOICE) { begin(); return; }
      var gone = false, go = function (v) { if (gone) return; gone = true; run.voiced = v; begin(); };
      VOICE.onend = function () { run.spoken = true; settle(run); }; VOICE.play((root.ARIA_VOICE_DIR || "vo/") + c.f).then(function () { go(true); }, function () { go(false); }); setTimeout(function () { go(false); }, 1100);
    }, lead);
  });
}
function settle(run) { if (run !== cur || !run.done || run.o.keep) return; if (root.VOICE && VOICE.speaking()) return; clearTimeout(quietT); quietT = setTimeout(function () { if (run === cur && !run.hold) quiet(false); }, 900); }
function hush(soft) { if (cur && !cur.done) cur.land(); try { VOICE.stop(); } catch (e) {} clearTimeout(quietT); if (!soft && doc.body.classList.contains("hush")) quiet(false); cur = null; }
/* after she has spoken: now and then a letter fails, like a tube */
function life(run) {
  if (still()) return; var ls = run.el.querySelectorAll("i"), n = 0, loose = 1 - whole() / 1000;
  (function fail() { if (!run.el.isConnected || ++n > 26) return; setTimeout(function () { if (!run.el.isConnected) return; var k = 1 + Math.floor(rnd() * 3 * loose); while (k--) (function (x) { if (!x) return; x.classList.add("out"); setTimeout(function () { x.classList.remove("out"); }, 60 + 130 * rnd()); })(ls[Math.floor(rnd() * ls.length)]); fail(); }, 900 + 2600 * rnd() + 2400 * (1 - loose)); })();
}
/* her letters have to be ready before her first word, or the first line is measured and shown in somebody else's */
try { doc.fonts.load('40px "Aria Static"', "ARIA"); } catch (e) {}
root.ARIA = { speak: speak, finish: function () { if (cur && !cur.done) cur.land(); }, hush: function () { hush(false); }, quiet: quiet, whole: whole, split: split, key: key, hers: hers, preload: preload, release: function () { if (cur) cur.hold = false; quiet(false); }, speaking: function () { return !!(cur && !cur.done); } };

/* ============================================================ the page */
var NAMES = "(Helix|Marrow|Voss|Marlowe|Del|Pilar|Odette|June)", WORLD = "(Saints|Static|static|Aria|Wards|midnight|Midnight|creds?|Creds?)";
function tokens(t, node) {                      // [text, class]
  var re = new RegExp("(\\*[^*\\n]+\\*)|(" + INLINE.source + ")|\\b" + NAMES + "\\b|\\b" + WORLD + "\\b", "g"), out = [], at = 0, m;
  while ((m = re.exec(t))) { var s = m[0], c = m[1] ? "em" : m[2] ? (NOT_HER_NODES[node] || s.replace(/[^A-Z]/g, "").length < 6 ? "sign" : "herin") : m[3] ? "hlb" : "hlg"; if (m.index > at) out.push([t.slice(at, m.index), ""]); out.push([c === "em" ? s.slice(1, -1) : s, c]); at = m.index + s.length; }
  if (at < t.length) out.push([t.slice(at), ""]); return out;
}
function para(t, node) {
  if (SYSTEM.test(t.trim())) return '<p class="endline"><span class="c">' + esc(t.trim()) + "</span></p>";
  var h = ""; tokens(t, node).forEach(function (k) {
    var c = k[1], bits = k[0].match(/\n|[^\n ]{1,3}|[^\n ]* ?| /g) || [], b = ""; // three letters at a time, spaces travel with the word
    k[0].split(/(\n)/).forEach(function (ln) { if (ln === "\n") { b += "<br>"; return; } ln.replace(/\S+\s*|\s+/g, function (w) { for (var i = 0; i < w.length; i += 3) b += '<span class="c">' + esc(w.slice(i, i + 3)) + "</span>"; return ""; }); });
    h += c ? "<span class=\"" + c + "\">" + b + "</span>" : b;
  }); return "<p>" + h + "</p>";
}
var P = null, io = null;
function stop() { if (P) { P.dead = true; P.el.onclick = null; P = null; } if (io) { io.disconnect(); io = null; } below(false); hush(false); }
function below(on) { var b = doc.getElementById("herbelow"); if (b) b.classList.toggle("on", !!on); }
function play(el, text, o) {
  stop(); o = o || {}; whole(); var segs = split(text), run = P = { el: el, segs: segs, i: -1, o: o, dead: false };
  el.innerHTML = segs.map(function (s, i) { return s.k === "p" ? '<div class="np" data-i="' + i + '">' + s.t.split(/\n{2,}/).map(function (t) { return para(t, o.node); }).join("") + "</div>" : '<div class="her wait" data-i="' + i + '"></div>'; }).join("");
  segs.forEach(function (s) { if (s.k === "her") { preload(s.lines); var h = el.querySelector('[data-i="' + segs.indexOf(s) + '"]'); var g = build(el, s.lines.map(function (l) { return l.toUpperCase(); }), {}); g.classList.add("wait"); g.dataset.i = segs.indexOf(s); h.replaceWith(g); } });
  if (o.instant) { el.querySelectorAll(".c").forEach(function (c) { c.classList.add("on"); }); el.querySelectorAll(".her").forEach(function (h) { h.classList.remove("wait"); h.classList.add("set"); h.querySelectorAll("i").forEach(function (x) { x.className += " on now"; }); life({ el: h }); }); P = null; if (o.done) o.done(); return; }
  el.onclick = skip; next(run);
}
/* her letters wait until you are looking: two rows of her, clear of the bar at the bottom.
   Measured by hand, because inside another site's page browsers ignore an IntersectionObserver's margins */
function watch(host, go) {
  var dead = false, q = 0, t = setInterval(soon, 500);
  function look() {
    q = 0; if (dead) return;
    var r = host.getBoundingClientRect(), d = doc.getElementById("dock"), h = root.innerHeight - (d ? d.offsetHeight : 0), need = Math.min(r.height, 120), e = doc.documentElement;
    if ((r.top + need <= h && r.bottom > 40) || (r.top + need > h && root.innerHeight + root.pageYOffset >= e.scrollHeight - 4)) go(); else below(r.top + need > h);
  }
  function soon() { if (!q && !dead) q = requestAnimationFrame(look); }
  root.addEventListener("scroll", soon, { passive: true }); root.addEventListener("resize", soon); soon();
  return { disconnect: function () { dead = true; clearInterval(t); root.removeEventListener("scroll", soon, { passive: true }); root.removeEventListener("resize", soon); } };
}
function next(run) {
  if (run.dead) return; run.i++; run.cs = null; var s = run.segs[run.i]; if (!s) { run.el.onclick = null; P = null; below(false); if (run.o.done) run.o.done(); return; }
  var host = run.el.querySelector('[data-i="' + run.i + '"]');
  if (s.k === "p") return type(run, host);
  var go = function () { if (run.dead || run.saying) return; run.saying = true; below(false); run.el.querySelectorAll(".np.live").forEach(function (x) { x.classList.remove("live"); }); if (io) { io.disconnect(); io = null; } speak(run.el, s.lines, { into: host, lead: run.hurry ? 60 : 460 }).then(function () { run.saying = false; run.hurry = false; if (!run.dead) setTimeout(function () { next(run); }, run.segs[run.i + 1] ? 420 : 160); }); };
  run.go = go;
  if (run.hurry) return go();
  io = watch(host, go);
}
function type(run, host) {
  run.el.querySelectorAll(".np.live").forEach(function (x) { x.classList.remove("live"); }); host.classList.add("live"); var cs = run.cs = host.querySelectorAll(".c"), n = cs.length, i = 0, total = 0, cost = [], k;
  if ((root.OPTS && !OPTS.type) || still()) { for (k = 0; k < n; k++) cs[k].classList.add("on"); return next(run); }
  for (k = 0; k < n; k++) { var t = cs[k].textContent, z = t.trim().slice(-1), c = t.length * 15 + (/[.!?]/.test(z) ? 120 : /[,;:—]/.test(z) ? 55 : 0) + (cs[k].parentNode.className === "herin" ? 170 : 0); if (k === n - 1 || (cs[k + 1] && cs[k].closest("p") !== cs[k + 1].closest("p"))) c += 150; total += c; cost.push(total); }
  var scale = Math.min(1, 15000 / total), t0 = now(); run.fast = function () { for (; i < n; i++) cs[i].classList.add("on"); };
  (function tick() { if (run.dead || run.cs !== cs) return; var e = (now() - t0) / scale; while (i < n && (i ? cost[i - 1] : 0) <= e) cs[i++].classList.add("on"); if (i >= n) { run.fast = null; setTimeout(function () { if (run.cs === cs) next(run); }, 180); return; } requestAnimationFrame(tick); })();
}
/* a tap finishes what is on the way. If she is next, she still gets to speak; tap again and she is simply there */
function skip(ev) {
  var run = P; if (!run || run.dead) return; if (ev && ev.target && ev.target.closest && ev.target.closest("a,button")) return;
  if (run.saying) { run.hurry = true; ARIA.finish(); return; }
  if (run.fast) { run.fast(); run.fast = null; run.cs = null; next(run); return; }
  if (run.go) { run.hurry = true; run.go(); }
}
root.PROSE = { play: play, skip: skip, stop: stop, busy: function () { return !!P; }, html: function (t, node) { return t.split(/\n{2,}/).map(function (x) { return para(x, node).replace(/class="c"/g, 'class="c on"'); }).join(""); } };
})();
