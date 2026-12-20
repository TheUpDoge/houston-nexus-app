/* ============================================================
   HOUSTON NEXUS — nexus-shell.js : everything around the story
   top bar, dock, paper slips (toasts), the log, menu, people,
   in-page questions, "someone is with you" cards, scene plates.

   NXUI.hud()  .toast(text)  .ask({t,b,yes,no}) -> Promise<bool>
       .joined(id)  .left(id)  .plate(nodeId,node)  .menu()  .people()
       .hold(bool)   keep slips back during a fight or while she speaks
   ============================================================ */
(function () {
"use strict";
var root = window, doc = document, $ = function (i) { return doc.getElementById(i); };
function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function sfx(n) { try { if (root.SFX && SFX[n]) SFX[n](); } catch (e) {} }
function ico(id, c) { try { return root.NXI ? NXI(id, c) : ""; } catch (e) { return ""; } }
var SIG = { drifter: "ghostjacker", hound: "dog", liaison: "vane" };
function face(k) { return "sig-" + (SIG[k] || k) + ".webp"; }
function small(k) { return "face-" + (SIG[k] || k) + ".webp"; }

/* ---------- if a painting is missing, the drawn version steps in. The painting always wins ---------- */
var DRAWN = { "static.jpg": "sig-static.webp", "npc-mama-june.jpg": "sig-june.webp", "npc-odette.jpg": "sig-odette.webp", "npc-marlowe.jpg": "sig-marlowe.webp", "npc-liaison.jpg": "sig-vane.webp", "loc-med.jpg": "bg-storm.jpg", "loc-channel.jpg": "bg-stack.jpg",
  "org-ghost.jpg": "bg-interchange.jpg", "org-static.jpg": "bg-under.jpg", "org-neon.jpg": "bg-street.jpg", "org-bayou.jpg": "bg-houseboat.jpg", "art-rain.jpg": "bg-street.jpg", "art-bar.jpg": "bg-cantina.jpg", "art-tunnel.jpg": "bg-under.jpg", "art-eye.jpg": "sig-static.webp", "art-dove.jpg": "bg-houseboat.jpg", "art-fire.jpg": "bg-street.jpg", "art-skull.jpg": "bg-storm.jpg", "art-cred.jpg": "bg-cantina.jpg", "art-tower.jpg": "bg-dry.jpg", "art-ghost.jpg": "bg-interchange.jpg" };
function image(path) {
  if (path === "npc-pilar.jpg" || path === "npc-del.jpg") return path;
  var m = /^(npc|cls|pet)-(\w+)\.jpg$/.exec(path);
  return DRAWN[path] || (m ? face(m[2]) : path);
}
doc.addEventListener("error", function (e) {
  var i = e.target; if (!i || i.tagName !== "IMG") return; var n = (i.getAttribute("src") || "").split("?")[0], m = /^(npc|cls|pet)-(\w+)\.jpg$/.exec(n), f = DRAWN[n] || (m ? face(m[2]) : "");
  if (f && i.dataset.drawn !== "1") { i.dataset.drawn = "1"; i.src = f; } else i.style.display = "none";
}, true);

/* ---------- who they are ---------- */
var WHO = {
  pilar: { n: "Pilar", l: "Saints knot at her throat, burn scars, a laugh she keeps rationed.", on: "Pilar is with you.", off: "Pilar goes on ahead, to tell Odette.", img: "npc-pilar.jpg" },
  marrow: { n: "Marrow", l: "Fixer. Does not run. Has never needed to.", on: "Marrow is with you.", off: "Marrow goes back to her counter.", img: "npc-marrow.jpg" },
  del: { n: "Del Rocha", l: "Twenty years at Stack Seven. Two fingers short, no illusions left to lose.", on: "Del is with you.", off: "Del goes back to her mast.", img: "npc-del.jpg" },
  liaison: { n: "Ellis Vane", l: "Every sentence is a contract. This one he wrote himself.", on: "Ellis Vane is with you.", off: "Ellis Vane is gone, politely.", img: "npc-liaison.jpg" },
  voss: { n: "Voss", l: "Buys what the tower cannot take. Today he is on your side of the price.", on: "Voss is with you.", off: "Voss closes the file.", img: "npc-voss.jpg" }
};
function withYou() { var o = [], k; if (S.walk) o.push(S.walk); for (k in (S.crew || {})) if (S.crew[k] === "in" && o.indexOf(k) < 0) o.push(k); return o; }
function petName() { return S.pet && PETS[S.pet] ? PETS[S.pet].name.charAt(0) + PETS[S.pet].name.slice(1).toLowerCase() : ""; }

/* ---------- top bar ---------- */
var was = null;
function hud() {
  var t = $("topbar"); if (!t) return; var f = S.flags || {}, crew = withYou(), pc = 1; try { pc = piecesCarried(S); } catch (e) {}
  var lit = f.aria_broadcast || f.aria_shared ? 7 : f.holding_core || f.core_awake || pc > 1 || /^(ch2|ch3|ch4)/.test(S.node) ? pc : 0;
  var v = Math.max(0, S.vit), p = Math.round(100 * v / Math.max(1, S.maxvit));
  t.innerHTML = '<button type="button" class="tb-faces' + (crew.length > 2 ? " many" : "") + '" id="tbFaces" aria-label="You and who is with you"><img src="' + small(S.cls || "drifter") + '" alt="">' + (S.pet ? '<img src="' + small(S.pet) + '" alt="">' : "") + crew.slice(0, crew.length > 3 ? 2 : 3).map(function (k) { return '<img class="mate" src="' + small(k) + '" alt="">'; }).join("") + (crew.length > 3 ? "<em>+" + (crew.length - 2) + "</em>" : "") + "</button>" +
    '<div class="tb-vit' + (p <= 34 ? " low" : "") + '" role="img" aria-label="Vitality ' + v + " of " + S.maxvit + '"><b>' + v + "<small>/" + S.maxvit + '</small></b><i><u style="width:' + p + '%"></u></i></div>' +
    '<div class="tb-n crd" aria-label="Creds">' + ico("creds") + "<b>" + S.crd + "</b></div>" +
    '<div class="tb-n eye" aria-label="Attunement with Aria">' + ico("eye") + "<b>" + (S.attune || 0) + "</b></div>" +
    '<div class="tb-ticks" role="img" aria-label="' + lit + ' of seven pieces">' + [1, 2, 3, 4, 5, 6, 7].map(function (n) { return "<i" + (n <= lit ? ' class="on"' : "") + "></i>"; }).join("") + "</div>";
  $("tbFaces").onclick = function () { if (root.NexusPockets) NexusPockets.open(crew.length || S.pet ? "crew" : "gear"); };
  if (was) { if (was.v > v) pulse(".tb-vit", "ow"); else if (was.v < v) pulse(".tb-vit", "up"); if (was.c !== S.crd) pulse(".crd", was.c > S.crd ? "ow" : "up"); if (was.a < (S.attune || 0)) pulse(".eye", "up"); if (was.l < lit) { var m = t.querySelectorAll(".tb-ticks i"); if (m[lit - 1]) m[lit - 1].classList.add("new"); } }
  was = { v: v, c: S.crd, a: S.attune || 0, l: lit };
  noticeItems();
  var b = $("dkPockets"); if (b) { var n = fresh(); b.classList.toggle("new", n > 0); }
}
var inv0 = null, inv0of = null;
function noticeItems() {
  var m = {}; (S.inv || []).forEach(function (i) { m[i] = (m[i] || 0) + 1; });
  if (inv0 && inv0of === S && !NXUI.mute) Object.keys(m).forEach(function (i) { var d = root.NexusItems && NexusItems.ITEMS[i]; if (!d || m[i] <= (inv0[i] || 0)) return; if (d.kind === "piece") toast(d.name + ". She is " + ["", "one", "two", "three", "four", "five", "six"][Math.min(6, piecesCarried(S))] + " of seven.", { k: "eye" }); else toast("In your pockets: " + d.name + (m[i] - (inv0[i] || 0) > 1 ? ", " + (m[i] - (inv0[i] || 0)) : "") + "."); });
  inv0 = m; inv0of = S;
}
function pulse(q, c) { var e = $("topbar").querySelector(q); if (!e) return; e.classList.remove("ow", "up"); void e.offsetWidth; e.classList.add(c); }
function fresh() { var seen = S.seen || {}, n = 0; (S.inv || []).forEach(function (i) { if (!seen[i]) n++; }); return n; }

/* ---------- paper slips. They stay long enough to read, wait their turn, and go when you touch them ---------- */
var Q = [], up = [], held = false;
function kind(m) { if (root.ARIA && ARIA.hers(m) && !/\d|\b(REP|VIT|TEC|CRD)\b/.test(m)) return "aria"; if (/HELIX|HLX/i.test(m)) return "helix"; if (/SAINTS|STS|June/i.test(m)) return "saints"; if (/ttunement|remembers|named|👁/.test(m)) return "eye"; return ""; }
function tidy(m) { return String(m).replace(/^[\s👁🤝🌑🔥✨◈★⚙🎲💾📂▸◉]+/u, "").replace(/\+(\d+) REP SAINTS/g, "+$1 Saints rep").replace(/\+(\d+) REP HELIX/g, "+$1 Helix rep").replace(/-(\d+) REP SAINTS/g, "−$1 Saints rep").replace(/-(\d+) REP HELIX/g, "−$1 Helix rep").replace(/\+(\d+) REP\b/g, "+$1 rep").replace(/\bCRD\b/g, "creds"); }
function toast(m, o) {
  o = o || {}; if (m == null || m === "") return; var k = o.k || kind(m), txt = k === "aria" ? String(m) : tidy(m);
  try { if (root.S !== null && S) { S.log = S.log || []; S.log.push([txt, k, (N[S.node] || {}).t || ""]); if (S.log.length > 40) S.log.shift(); } } catch (e) {}
  if (Q.concat(up).some(function (x) { return x.txt === txt; })) return; Q.push({ txt: txt, k: k, o: o }); pump();
}
function pump() {
  if (held) return; var box = $("slips"); if (!box) return;
  while (Q.length && up.length < 3) (function (x) {
    up.push(x); var d = x.d = doc.createElement("button"); d.type = "button"; d.className = "slip " + x.k; d.setAttribute("role", "status"); d.innerHTML = "<span>" + esc(x.txt) + "</span>"; box.appendChild(d); if (x.k !== "aria") sfx("paper");
    var life = Math.min(12500, 5400 + 58 * x.txt.length), gone = false;
    var off = function () { if (gone) return; gone = true; clearTimeout(x.t); d.classList.add("off"); setTimeout(function () { d.remove(); up.splice(up.indexOf(x), 1); pump(); }, 240); };
    x.t = setTimeout(off, life); d.onclick = function () { sfx("uiHover"); off(); };
    d.onpointerdown = function () { clearTimeout(x.t); }; d.onpointerleave = d.onpointercancel = function () { if (!gone) x.t = setTimeout(off, 2600); };
  })(Q.shift());
}
function hold(v) { held = v; var b = $("slips"); if (b) b.classList.toggle("held", !!v); if (!v) pump(); }

/* ---------- sheets ---------- */
var openSheet = null, backTo = null;
function sheet(cls, html, o) {
  close(); o = o || {}; var w = doc.createElement("div"); w.className = "sheetwrap " + cls; w.innerHTML = '<div class="sheet" role="dialog" aria-modal="true">' + html + "</div>"; doc.body.appendChild(w); backTo = doc.activeElement;
  var s = { w: w, o: o }; openSheet = s; w.onclick = function (e) { if (e.target === w && !o.stay) { if (o.cancel) o.cancel(); close(); } }; requestAnimationFrame(function () { w.classList.add("in"); }); var b = w.querySelector("button"); if (b) b.focus({ preventScroll: true }); return w;
}
function close() { if (!openSheet) return; var w = openSheet.w; openSheet = null; w.classList.remove("in"); setTimeout(function () { w.remove(); }, 200); try { if (backTo) backTo.focus({ preventScroll: true }); } catch (e) {} }
doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && openSheet && !openSheet.o.stay) { if (openSheet.o.cancel) openSheet.o.cancel(); close(); } });
function ask(q) { return new Promise(function (res) { var w = sheet("asksheet", "<h3>" + esc(q.t) + "</h3>" + (q.b ? "<p>" + esc(q.b) + "</p>" : "") + '<div class="two"><button type="button" data-y="0">' + esc(q.no || "Stay") + '</button><button type="button" class="main" data-y="1">' + esc(q.yes || "Yes") + "</button></div>", { cancel: function () { res(false); } }); w.querySelectorAll("button").forEach(function (b) { b.onclick = function () { sfx("uiHover"); close(); res(b.dataset.y === "1"); }; }); }); }

/* ---------- somebody joins ---------- */
function skillsOf(k) { try { var c = NexusBattle.CREW_KIT[k]; return c.skills.map(function (s) { var d = NexusBattle.SK[s]; return { i: d.heal || d.liftTo ? "heal" : d.type || "guard", n: d.name, t: d.card || d.blurb || "" }; }); } catch (e) { return []; } }
function joined(k, line) { return new Promise(function (res) { var w = WHO[k]; if (!w) { res(); return; } sfx("join"); hud(); var sk = skillsOf(k), done = false, fin = function () { if (done) return; done = true; res(); };
  var el = sheet("joinsheet", '<img src="' + image(w.img) + '" alt=""><h3>' + esc(w.on) + "</h3><p>" + esc(line || w.l) + '</p><ul>' + sk.map(function (s) { return "<li>" + ico(s.i) + "<b>" + esc(s.n) + "</b><span>" + esc(s.t) + "</span></li>"; }).join("") + '</ul><button type="button" class="main">Walk on</button>', { cancel: fin }); el.querySelector(".main").onclick = function () { sfx("uiHover"); close(); fin(); }; }); }
function left(k) { var w = WHO[k]; hud(); if (w) toast(w.off); }

/* ---------- menu, log, people ---------- */
function menu() {
  var r = function (i, t, s) { return '<button type="button" class="mrow" data-m="' + i + '"><b>' + t + "</b><small>" + s + "</small></button>"; };
  var w = sheet("menusheet", "<h3>Menu</h3>" + r("save", "Save", "Your own bookmark. The game also keeps your place by itself.") + r("load", "Load my save", "Back to the last time you pressed Save.") + r("log", "What just happened", "Every slip you were handed lately.") + r("opt", "Options", "Sound, her voice, typing, effects.") + r("help", "How to play", "Stats, fights, Aria.") + r("quit", "Leave this run", "Back to the title. Your place is kept."));
  w.querySelectorAll(".mrow").forEach(function (b) { b.onclick = function () { sfx("uiHover"); var m = b.dataset.m; close(); ({ save: function () { save(); }, load: function () { if (load(true)) { enterGame(); go(S.node, true); toast("Back to your save."); } else toast("No save yet."); }, log: log, opt: function () { syncOpts(); $("optmodal").hidden = false; }, help: function () { $("helpmodal").hidden = false; }, quit: function () { ask({ t: "Leave this run?", b: "Your place is kept. Continue brings you back here.", yes: "Leave", no: "Stay" }).then(function (y) { if (y) { save(true, "auto"); PROSE.stop(); backToTitle(); } }); } })[m](); }; });
}
function log() { var l = (S.log || []).slice().reverse(); sheet("logsheet", "<h3>What just happened</h3>" + (l.length ? "<ol>" + l.map(function (x) { return '<li class="' + x[1] + '"><span>' + esc(x[0]) + "</span><small>" + esc(x[2]) + "</small></li>"; }).join("") + "</ol>" : "<p>Nothing yet. The city is only clearing its throat.</p>") + '<button type="button" class="main">Back</button>').querySelector(".main").onclick = function () { close(); }; }

/* ---------- scene plates: a place gets its own picture ---------- */
var PLATES = [
  [/^(start|chase|run|combat_hounds)$/, "street"], [/^cantina(_(bar|gossip|dance|cards_win|cards_lose|glow))?$/, "cantina"], [/^crossroads$/, "interchange"],
  [/^(deaddrop|ch2_grid_(025|029|033|039|043|056|059|060|063|064|065|067|068|069)|ch4_e_substation)$/, "under"],
  [/^ch2_grid_(017|021|022|041|055|061)$/, "houseboat"], [/^(ch2_grid_058|ch4_e_(plant|roots|ask|endangered))$/, "plant"],
  [/^ch3_(del|combat|downed|drone)$/, "stack"], [/^ch3_chapel_alarm$/, "dry"], [/^ch4_b_q2$/, "laundry"], [/^ch4_b_q[35678]$/, "quiet"], [/^ch4_e_(landfall|clinic|clinic2|rescue|loss)$/, "storm"]
];
function plate(id, n) { if (n.plate) return n.plate; if (n.img) return null; for (var i = 0; i < PLATES.length; i++) if (PLATES[i][0].test(id)) return PLATES[i][1]; return null; }

root.NXUI = { image: image, hud: hud, toast: toast, hold: hold, ask: ask, sheet: sheet, close: close, joined: joined, left: left, menu: menu, log: log, plate: plate, face: face, small: small, WHO: WHO, withYou: withYou, petName: petName, esc: esc, ico: ico, skillsOf: skillsOf, isOpen: function () { return !!openSheet; } };
})();
