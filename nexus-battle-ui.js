/* ============================================================
   HOUSTON NEXUS — nexus-battle-ui.js : the battle screen
   Draws what nexus-battle.js decides. Phone first: fits 360x620.
   NexusFight.open({S, node, guests, you, onDone})
     onDone({how:"win"|"down"|"fled", B, price})
   ============================================================ */
(function (root) {
"use strict";
var NB = root.NexusBattle, NI = root.NexusItems, I = root.NXI;
var $ = function (id) { return document.getElementById(id); };
var B = null, O = null, sel = null, focus = null, pend = null, busy = false, quick = 1, live = 0, taught = null;
var reduce = function () { return !!(root.OPTS && root.OPTS.reduce); };
var esc = function (t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); };
var WAIT = function (ms) { var k = ++live, t = reduce() ? Math.min(ms, 120) : ms * quick; return new Promise(function (r) { setTimeout(function () { r(k); }, t); }); };
var sfx = function (n) { try { if (root.SFX && root.SFX[n]) root.SFX[n](); } catch (e) {} };
var buzz = function (ms) { try { if (!reduce() && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
var INTENT = { hit: "hit", all: "all", mark: "mark", keep: "keep", hush: "hush", brace: "brace", wind: "wind", quiet: "quiet", none: "none" };
var SAYS = { hit: "will hit", all: "will hit everyone", mark: "will mark", keep: "will grab", hush: "will sedate", brace: "will shield the others", wind: "is winding up", quiet: "will drown her out", none: "does nothing this round" };

/* ---------- skeleton ---------- */
function build() {
  var el = $("battle");
  el.innerHTML =
    '<div class="bx-top"><b id="bxName"></b><span id="bxRound"></span><button type="button" id="bxHelp" aria-label="How fights work">?</button></div>' +
    '<div class="bx-stage" id="bxStage"><img id="bxBg" alt=""><div class="bx-veil"></div><div id="bxFoes"></div><canvas id="bxFx"></canvas><p id="bxLine" aria-live="polite"></p><div id="bxHer" aria-live="assertive"></div></div>' +
    '<div class="bx-ticks" id="bxTicks" role="img"></div>' +
    '<div class="bx-party" id="bxParty"></div>' +
    '<div class="bx-cmds" id="bxCmds"></div>';
  $("bxHelp").onclick = function () { if (!busy) teach(true); };
  $("bxStage").addEventListener("pointerdown", function (e) { if (busy && !e.target.closest("button")) quick = .35; });
}
function figure(u, pose) { return "foe-" + (u.fig || "hound") + (pose ? "2" : "") + ".webp?v=9"; }
var ONEPOSE = { drone: 1, hopper: 1 };
function faceOf(u) { return "sig-" + ({ hound: "dog", liaison: "vane", drifter: "ghostjacker" }[u.key] || u.key) + ".webp?v=9"; }

/* ---------- open ---------- */
function open(o) {
  O = o; build(); quick = 1; busy = true; pend = null; focus = null;
  B = NB.start({ S: o.S, node: o.node, guests: o.guests || [], gear: NI.battleGear(o.S), you: o.you, named: o.named, foes: o.foes, name: o.name, seed: o.seed });
  root.__B = B;
  $("bxName").textContent = B.name;
  var bg = $("bxBg"); bg.onerror = function () { bg.style.visibility = "hidden"; }; bg.src = (o.stage || "bg-street.jpg")+"?v=9";
  B.units.forEach(function (u) { if (u.side === "foe") { new Image().src = figure(u); if (!ONEPOSE[u.fig]) new Image().src = figure(u, 1); } });
  $("battle").hidden = false; document.body.classList.add("fighting");
  paint(); say(B.line);
  FXC.fit();
  var intro = [B.line].concat(B.notes);
  (async function () {
    for (var i = 1; i < intro.length; i++) { await WAIT(1500); say(intro[i]); }
    await WAIT(intro.length > 1 ? 1300 : 900); quick = 1; busy = false; next(); if (!seen()) teach();
  })();
}
function seen() { if (taught == null) { try { taught = localStorage.getItem("hn_taught") === "1"; } catch (e) { taught = false; } } return taught; }
function close() { live++; B = null; root.__B = null; $("battle").hidden = true; $("battle").innerHTML = ""; document.body.classList.remove("fighting"); FXC.stop(); }

/* ============================================================ PAINT ============================================================ */
function say(t) { var l = $("bxLine"); if (l) l.textContent = t || ""; }
function paint() { paintFoes(); paintTicks(); paintParty(); paintCmds(); $("bxRound").textContent = B.phase === "foe" ? "Their move" : "Round " + B.round; }

function intentText(f) {
  var m = f.intent; if (!m) return { i: "none", n: "", to: "" };
  var n = ""; if (m.lo != null && m.k !== "wind") n = (B.sees && m.k !== "all") ? String(m.roll) : m.lo === m.hi ? String(m.lo) : m.lo + "–" + m.hi;
  if (m.k === "wind") n = m.then.lo != null ? "" : (m.then.dmg ? m.then.dmg[0] + "–" + m.then.dmg[1] : "");
  var to = m.k === "all" || m.all ? "All" : m.to ? (NB.unit(B, m.to) || {}).name : m.k === "wind" ? "next" : "";
  if (m.k === "wind") to = "next turn"; return { i: INTENT[m.k], n: n, to: to === "You" ? "you" : to, name: m.name, type: m.type };
}
function paintFoes() {
  var box = $("bxFoes"), list = B.units.filter(function (u) { return u.side === "foe" && !u.waiting; });
  var shown = list.filter(function (u) { return u.hp > 0 && !u.left; }); box.dataset.n = shown.length;
  if (!focus || !NB.unit(B, focus) || NB.unit(B, focus).hp <= 0 || NB.unit(B, focus).left) focus = shown.length ? shown[0].id : null;
  list.forEach(function (f) {
    var el = box.querySelector('[data-u="' + f.id + '"]'), gone = f.hp <= 0 || f.left;
    if (gone) { if (el && !el.classList.contains("fall") && !el.classList.contains("leave")) el.remove(); return; }
    if (!el) {
      el = document.createElement("button"); el.type = "button"; el.className = "bx-foe in"; el.dataset.u = f.id;
      el.innerHTML = '<span class="it"></span><span class="fig"><img alt="" draggable="false"><i class="slice"></i></span><span class="nm"></span><span class="hp"><i></i><em></em></span><span class="sm"></span>';
      var im = el.querySelector("img"); im.src = figure(f); im.onerror = function () { this.style.visibility = "hidden"; }; el.querySelector(".slice").style.backgroundImage = "url(" + figure(f) + ")";
      el.onclick = function () { tapFoe(f.id); }; box.appendChild(el); setTimeout(function () { el.classList.remove("in"); }, 420);
      el.dataset.fig = f.fig; el.style.setProperty("--d", (Math.random() * -4).toFixed(2) + "s");
    }
    var many = shown.length > 2 && root.NXUI, tgt = f.intent && f.intent.to && NB.unit(B, f.intent.to);
    var it = intentText(f), big = it.i === "wind" || (f.intent && f.intent.lo >= 5);
    el.querySelector(".it").className = "it k-" + it.i + (big ? " big" : "") + (f.intent && f.intent.to === "you" ? " me" : "");
    el.querySelector(".it").innerHTML = I(it.i) + (it.n ? "<b>" + it.n + "</b>" : "") + (it.to ? (many && tgt ? '<img class="tgt" src="' + root.NXUI.small(tgt.id === "you" ? O.S.cls : tgt.key) + '" alt="">' : "<small>" + esc(it.to) + "</small>") : "");
    el.querySelector(".nm").textContent = many ? NB.label(f).replace(/^(Helix|Retrieval|Hunter|Pale|Chapel|Live) /, "") : NB.label(f);
    el.querySelector(".hp i").style.width = Math.max(0, f.hp / f.max * 100) + "%"; el.querySelector(".hp em").textContent = f.hp;
    var s = ""; for (var i = 0; i < f.seamsMax; i++) s += '<i class="' + (i < f.seams ? "" : "o") + '"></i>';
    el.querySelector(".sm").innerHTML = I(f.weak) + s;
    el.classList.toggle("on", f.id === focus && B.phase === "party"); el.classList.toggle("open", !!f.st.open); el.classList.toggle("marked", !!f.st.mark); el.classList.toggle("stopped", !!(f.intent && f.intent.k === "none")); el.classList.toggle("shield", !!f.braced);
    el.setAttribute("aria-label", NB.label(f) + ", " + f.hp + " of " + f.max + ". " + (f.intent ? f.intent.name + ": " + SAYS[f.intent.k] + (it.n ? " for " + it.n : "") + (it.to ? ", " + it.to : "") : "") + ". Weak to " + f.weak + ".");
  });
  Array.prototype.slice.call(box.children).forEach(function (el) { if (!list.some(function (u) { return u.id === el.dataset.u; })) el.remove(); });
}
function paintTicks() {
  var t = "", n = B.ticks; for (var i = 0; i < 7; i++) t += '<i class="' + (i < n ? "on" : "") + (i === 6 ? " mouth" : "") + '"></i>';
  var el = $("bxTicks"), name = B.named ? "Aria" : "The Static"; el.innerHTML = "<span>" + name + "</span>" + t; el.classList.toggle("near", n >= 5); el.setAttribute("aria-label", name + " is at " + n + " of 7 ticks. At seven, she asks you for something.");
}
function paintParty() {
  var box = $("bxParty"), inc = NB.incoming(B), units = B.units.filter(function (u) { return u.side === "party"; }); box.dataset.n = units.length;
  units.forEach(function (u) {
    var el = box.querySelector('[data-u="' + u.id + '"]');
    if (!el) { el = document.createElement("button"); el.type = "button"; el.className = "bx-card"; el.dataset.u = u.id; el.innerHTML = '<span class="pic"><img alt=""><b class="inc"></b><span class="st"></span></span><span class="hp"><i></i></span><span class="nm"></span>'; var im = el.querySelector("img"); im.src = faceOf(u); im.onerror = function () { this.style.visibility = "hidden"; }; el.onclick = function () { tapAlly(u.id); }; box.appendChild(el); }
    var c = inc[u.id], st = [];
    if (u.guard) st.push("guard"); if (u.st.evade) st.push("eye"); if (u.st.mark) st.push("mark"); if (u.st.kept) st.push("keep"); if (u.st.hush) st.push("hush"); if (u.st.clean || u.st.over) st.push("volt");
    el.querySelector(".inc").textContent = c && B.phase === "party" ? "−" + (c.lo === c.hi ? c.lo : c.lo + "–" + c.hi) : "";
    el.querySelector(".inc").classList.toggle("dire", !!(c && c.hi >= u.hp));
    el.querySelector(".st").innerHTML = st.slice(0, 3).map(function (s) { return I(s); }).join("");
    el.querySelector(".hp i").style.width = Math.max(0, u.hp / u.max * 100) + "%"; el.querySelector(".hp i").className = u.hp * 3 <= u.max ? "low" : "";
    el.querySelector(".nm").innerHTML = esc(u.id === "you" ? "You" : u.name.split(" ")[0]) + " <b>" + u.hp + "</b>";
    var target = pend && allyOk(u.id); el.className = "bx-card" + (u.id === sel && !pend ? " on" : "") + (u.down ? " down" : "") + ((u.acted || u.st.kept) && B.phase === "party" ? " done" : "") + (target ? " pick" : "") + (pend && !target ? " no" : "") + (u.cover || u.taunt ? " wall" : "");
    el.setAttribute("aria-label", u.name + ", " + u.hp + " of " + u.max + " VIT" + (u.down ? ", down" : "") + (c ? ", about to take " + c.lo + " to " + c.hi : "") + (u.acted ? ", has acted" : ""));
  });
}
function dmgText(u, s, f) {
  if (!s.dmg) return "";
  if (s.kind !== "foe" || !f) return s.dmg(u).join("–");
  var range = NB.forecast(u, f, s);
  return range[0] === range[1] ? String(range[0]) : range.join("–");
}
function cmd(o) { return '<button type="button" class="bx-cmd ' + (o.cls || "") + '" data-k="' + o.k + '"' + (o.off ? " disabled" : "") + '><span class="t">' + (o.ic ? I(o.ic) : "") + "<b>" + esc(o.t) + "</b>" + (o.n ? "<em>" + esc(o.n) + "</em>" : "") + '</span><small>' + esc(o.s || "") + "</small></button>"; }
function paintCmds() {
  var box = $("bxCmds"); if (!B || B.over) return;
  if (B.phase !== "party" || busy && !sel) { box.innerHTML = '<p class="bx-wait">' + (B.phase === "foe" ? "Their move." : "") + "</p>"; return; }
  if (pend) { box.innerHTML = '<p class="bx-wait">' + esc(pend.ask) + '</p><div class="bx-row">' + cmd({ k: "back", t: "Never mind", cls: "thin" }) + "</div>"; hook(); return; }
  var u = NB.unit(B, sel); if (!u) { box.innerHTML = ""; return; }
  var h = '<div class="bx-grid">';
  u.skills.forEach(function (id) {
    var s = NB.SK[id], cd = u.cd[id] || 0, ok = NB.can(B, u, id), ty = NB.typeOf(u, s), f = focus && NB.unit(B, focus), n = dmgText(u, s, f), sub = s.blurb;
    if (s.kind === "foe" && s.only && f && !f[s.only] && ok) sub = "Not on " + NB.label(f) + ".";
    if (s.buy && f) { sub = f.human ? "Costs " + NB.buyPrice(B, f) + " CRD. They leave." : "Machines do not take money."; if (!NB.can(B, u, id, f.id)) ok = false; }
    if (cd > 0) { sub = "Ready in " + cd + (cd === 1 ? " round" : " rounds"); ok = false; }
    if (u.st.hush && !ok && cd <= 0) sub = "Sedated: no skills this turn";
    if (id === "strike" && u.weapon) sub = u.weapon.name === "Fists" ? "Bare hands." : u.weapon.name + ".";
    if (ok && f && s.kind === "foe" && s.dmg) {
      var range = NB.forecast(u, f, s);
      if (range[0] >= f.hp) sub = "Drops target · " + sub;
      else if (!range[1]) sub = "Immune · try another attack.";
      else if (ty === f.weak) sub = "Weak spot · " + sub;
    }
    h += cmd({ k: id, t: s.name, ic: s.dmg ? ty : s.heal ? "heal" : id === "guard" ? "guard" : s.stop ? "keep" : s.evade ? "eye" : s.cover || s.taunt ? "guard" : s.seam ? "servo" : s.clean ? "mark" : s.grounded ? "volt" : "people", n: n, s: sub, off: !ok, cls: "ty-" + (ty || "x") });
  });
  var down = B.units.filter(function (x) { return x.side === "party" && x.down; })[0];
  if (down && !u.pet && u.id !== down.id && u.skills.indexOf("recover") < 0) h += cmd({ k: "lift", t: "Get " + (down.id === "you" ? "them" : down.name.split(" ")[0]) + " up", ic: "heal", s: "Back on their feet at 3.", off: !NB.can(B, u, "lift") });
  h += "</div>";
  var A = NB.ABILITY[B.cls], items = battleItems().length;
  h += '<div class="bx-row">' + (u.id === "you" && A ? cmd({ k: "ability", t: A.name, n: "×" + B.ability, cls: "thin gold", off: B.ability <= 0 || !!u.st.over || (A.id === "commune" && B.ticks >= 7) }) : "") +
    (u.pet ? "" : cmd({ k: "pockets", t: "Pockets", n: items ? "×" + items : "", cls: "thin", off: !items })) + cmd({ k: "run", t: "Run", cls: "thin" }) + "</div>";
  box.innerHTML = h; hook();
}
function hook() { Array.prototype.forEach.call($("bxCmds").querySelectorAll("[data-k]"), function (b) { b.onclick = function () { if (busy) return; sfx("uiHover"); press(b.dataset.k); }; }); }

/* ============================================================ INPUT ============================================================ */
function tapFoe(id) { if (busy || !B || B.phase !== "party") return; var u = NB.unit(B, id); if (!u || u.hp <= 0) return; focus = id; sfx("uiHover"); var m = u.intent; say(NB.label(u) + (m ? " — " + m.name + ": " + SAYS[m.k] + (m.k === "hit" || m.k === "keep" || m.k === "hush" || m.k === "mark" ? " " + (m.all ? "everyone" : (NB.unit(B, m.to) || {}).id === "you" ? "you" : (NB.unit(B, m.to) || {}).name) : "") : "") + ". Weak to " + u.weak + "."); paintFoes(); paintCmds(); }
function allyOk(id) { if (!pend) return false; var u = NB.unit(B, sel); if (pend.item) { var t = NB.unit(B, id); return pend.item.battle.lift ? true : !t.down; } return NB.can(B, u, pend.skill, id); }
function tapAlly(id) {
  if (busy || !B || B.phase !== "party") return;
  if (pend) { if (!allyOk(id)) return; var p = pend; pend = null; if (p.item) return doItem(p.item, id); return doAct(p.skill, id); }
  var u = NB.unit(B, id); if (NB.ready(B, u)) { sel = id; sfx("uiHover"); paintParty(); paintCmds(); } else say(u.down ? u.name + " is down." : u.st.kept ? u.name + (u.id === "you" ? " are" : " is") + " held. Split or stop whoever has hold." : u.name + (u.id === "you" ? " have" : " has") + " already acted.");
}
function press(k) {
  if (k === "back") { pend = null; paintParty(); paintCmds(); return; }
  if (k === "ability") return doAbility(); if (k === "run") return askRun(); if (k === "pockets") return pickItem();
  var u = NB.unit(B, sel), s = NB.SK[k]; if (!s) return;
  if (s.kind === "foe") { var f = focus; if (!NB.can(B, u, k, f)) { var alt = NB.living(B, "foe").filter(function (x) { return NB.can(B, u, k, x.id); })[0]; if (!alt) { say(s.only === "human" ? "That only works on people." : s.only ? "That only works on Helix hardware." : "Not now."); return; } f = focus = alt.id; } return doAct(k, f); }
  if (s.kind === "ally" || s.kind === "downed") { var ok = B.units.filter(function (x) { return x.side === "party" && NB.can(B, u, k, x.id); }); if (ok.length === 1) return doAct(k, ok[0].id); pend = { skill: k, ask: s.name + ": who?" }; paintParty(); paintCmds(); return; }
  doAct(k, null);
}
function battleItems() { var seen = {}; return (O.S.inv || []).filter(function (id) { var d = NI.ITEMS[id]; if (!d || !d.battle || seen[id]) return false; if (d.battle.burn && !NI.worn(O.S, id)) return false; seen[id] = 1; return true; }).map(function (id) { return NI.ITEMS[id]; }); }
function pickItem() {
  var box = $("bxCmds"), h = '<div class="bx-grid">'; battleItems().forEach(function (d) { h += cmd({ k: "it:" + d.id, t: d.battle.burn ? "Burn the deck" : d.name, n: d.battle.burn ? "" : "×" + NI.count(O.S, d.id), ic: d.id, s: d.does.replace("In a fight: ", "") }); }); h += '</div><div class="bx-row">' + cmd({ k: "back", t: "Back", cls: "thin" }) + "</div>"; box.innerHTML = h;
  Array.prototype.forEach.call(box.querySelectorAll("[data-k]"), function (b) { b.onclick = function () { if (busy) return; var k = b.dataset.k; if (k === "back") return paintCmds(); var d = NI.ITEMS[k.slice(3)]; if (d.battle.all) return doItem(d, focus); if (d.battle.one) return doItem(d, focus); pend = { item: d, ask: d.name + ": who?" }; var party = B.units.filter(function (x) { return x.side === "party"; }); if (party.length === 1) { pend = null; return doItem(d, party[0].id); } paintParty(); paintCmds(); }; });
}
function askRun() {
  var free = B.freeRun || B.dark; $("bxCmds").innerHTML = '<p class="bx-wait">' + (free ? "You can walk out. Nobody sees you go." : "You will get out. The die only decides what it costs: creds, or up to 2 VIT.") + '</p><div class="bx-row">' + cmd({ k: "go", t: "Run", cls: "thin hot" }) + cmd({ k: "back", t: "Stay", cls: "thin" }) + "</div>";
  Array.prototype.forEach.call($("bxCmds").querySelectorAll("[data-k]"), function (b) { b.onclick = function () { if (b.dataset.k === "back") return paintCmds(); var ev = NB.run(B); if (ev) resolve(ev); }; });
}
function doAct(k, t) { var ev = NB.act(B, sel, k, t); if (ev) resolve(ev); }
function doAbility() { var ev = NB.ability(B, focus); if (!ev) return; O.S.ability = B.ability; resolve(ev); }
function doItem(d, t) { var ev = NB.item(B, sel, d, t); if (!ev) return; NI.take(O.S, d.id); resolve(ev); }

/* ============================================================ FLOW ============================================================ */
async function resolve(ev) {
  busy = true; quick = 1; $("bxCmds").classList.add("off"); await play(ev); if (!B) return; $("bxCmds").classList.remove("off");
  if (B.over) return finish();
  var a = NB.dueAsk(B); if (a) return ask(a);
  if (NB.partyDone(B)) { await WAIT(260); if (!B) return; return foes(); }
  busy = false; next();
}
function next() { if (!B || B.over) return; var a = NB.dueAsk(B); if (a) { ask(a); return; } var u = NB.unit(B, sel); if (!NB.ready(B, u)) { u = B.units.filter(function (x) { return NB.ready(B, x); })[0]; sel = u ? u.id : null; } if (!u) { foes(); return; } busy = false; paint(); }
async function foes() { busy = true; quick = 1; sel = null; pend = null; B.phase === "party" && ($("bxRound").textContent = "Their move"); $("battle").classList.add("theirs"); var ev = NB.foePhase(B); $("bxCmds").innerHTML = '<p class="bx-wait">Their move.</p>'; await play(ev); if (!B) return; $("battle").classList.remove("theirs"); if (B.over) return finish(); await WAIT(200); if (!B) return; sel = "you"; busy = false; next(); }

/* ---------- Aria asks. The room goes quiet; she does not get louder ---------- */
async function ask(a) {
  busy = true; var el = $("battle"), her = $("bxHer"); paintTicks(); el.classList.add("hush"); sfx("ask"); if (root.ARIA) root.ARIA.quiet(true); say("");
  $("bxCmds").innerHTML = '<div class="bx-ask"><p class="bx-wait">…</p></div>'; await WAIT(520); if (!B) return;
  if (root.ARIA) await root.ARIA.speak(her, a.lines, { id: "ask-" + a.id, big: 1, keep: 1 }); else { her.innerHTML = a.lines.map(esc).join("<br>"); await WAIT(900); } if (!B) return;
  $("bxCmds").innerHTML = '<div class="bx-ask"><button type="button" class="yes" data-a="1"><b>' + esc(a.yes) + "</b><small>" + esc(a.cost) + '</small></button><button type="button" class="nope" data-a="0"><b>' + esc(a.no) + "</b><small>She will not ask why.</small></button></div>";
  Array.prototype.forEach.call($("bxCmds").querySelectorAll("button"), function (b) { b.onclick = async function () { if (b.dataset.done) return; b.dataset.done = 1; var yes = b.dataset.a === "1"; sfx(yes ? "heard" : "uiHover"); $("bxCmds").innerHTML = ""; var ev = NB.answer(B, yes); if (!yes && root.ARIA) { await root.ARIA.speak(her, ["THAT IS ALLOWED."], { id: "allowed", big: 1, keep: 1 }); await WAIT(500); } if (!B) return; her.innerHTML = ""; el.classList.remove("hush"); if (root.ARIA) root.ARIA.hush(); if (yes && O.onAsk) O.onAsk(a.id); resolve(ev.filter(function (e) { return e.t !== "declined"; })); }; });
}

/* ============================================================ PLAYBACK ============================================================ */
function foeEl(id) { return $("bxFoes") && $("bxFoes").querySelector('[data-u="' + id + '"]'); }
function cardEl(id) { return $("bxParty") && $("bxParty").querySelector('[data-u="' + id + '"]'); }
function at(id) { var e = foeEl(id) || cardEl(id); if (!e) return null; var r = (e.querySelector(".fig") || e).getBoundingClientRect(), s = $("bxFx").getBoundingClientRect(); return { x: r.left + r.width / 2 - s.left, y: r.top + r.height * .45 - s.top, r: r.width / 2 }; }
function kick(el, c, ms) { if (!el) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); setTimeout(function () { el.classList.remove(c); }, ms || 400); }
function pop(id, txt, cls) { var h = foeEl(id) || cardEl(id); if (!h) return; var s = document.createElement("span"); s.className = "bx-pop " + (cls || ""); s.innerHTML = txt; h.appendChild(s); setTimeout(function () { s.remove(); }, 1100); }
function hpNow(id, hp) { var u = NB.unit(B, id), e = foeEl(id) || cardEl(id); if (!e || !u) return; e.querySelector(".hp i").style.width = Math.max(0, hp / u.max * 100) + "%"; var em = e.querySelector(".hp em"); if (em) em.textContent = hp; var b = e.querySelector(".nm b"); if (b) b.textContent = hp; }
var MARKS = { steel: "steel", volt: "volt", hum: "hum" };
async function play(ev) {
  for (var i = 0; i < ev.length; i++) {
    if (!B) return; var e = ev[i], el, u;
    switch (e.t) {
      case "act": u = NB.unit(B, e.who); kick(cardEl(e.who), "go", 360); say((u.id === "you" ? "You" : u.name) + ": " + e.name + "."); if (e.to && foeEl(e.to) && e.type) FXC.shot(at(e.who), at(e.to), e.type); await WAIT(e.to && e.type ? 190 : 260); break;
      case "ability": say(e.name + "."); kick($("bxStage"), "flash", 400); sfx("crit"); if (e.to && e.id === "favor") FXC.shot({ x: at(e.to).x + 60, y: -20 }, at(e.to), "steel"); await WAIT(420); break;
      case "item": say(e.name + "."); kick(cardEl(e.who), "go", 360); sfx("stim"); await WAIT(320); break;
      case "hit": el = foeEl(e.to); if (el) { kick(el, e.clean ? "hitc" : "hit", 420); FXC.burst(at(e.to), e.type, e.clean ? 1.6 : 1); pop(e.to, (e.clean ? "<small>clean</small>" : "") + e.n, "dmg " + (e.clean ? "clean" : "") + (e.weak ? " weak" : "")); hpNow(e.to, e.hp); sfx(e.clean ? "crit" : e.type === "volt" ? "volt" : e.type === "hum" ? "humhit" : "hit"); if (e.clean) buzz(18); } else { el = cardEl(e.to); kick(el, "hurt", 420); pop(e.to, "−" + e.n, "ow"); hpNow(e.to, e.hp); sfx("hit"); } await WAIT(e.flat ? 160 : 330); break;
      case "seam": el = foeEl(e.who); if (el) { u = NB.unit(B, e.who); var pips = el.querySelectorAll(".sm i"); Array.prototype.forEach.call(pips, function (p, k) { p.className = k < e.left ? "" : "o"; }); kick(el.querySelector(".sm"), "ping", 420); sfx("seam"); } await WAIT(150); break;
      case "split": el = foeEl(e.who); if (el) { el.classList.add("open"); kick(el, "tear", 620); pop(e.who, "split", "word"); paintFoes(); } sfx("split"); buzz(30); say(e.text); await WAIT(560); break;
      case "stop": el = foeEl(e.who); if (el) { kick(el, "tear", 420); paintFoes(); } if (e.text) { say(e.text); sfx("glitch"); await WAIT(420); } else await WAIT(90); break;
      case "fall": el = foeEl(e.who); say(e.text); sfx("fall"); if (el) { el.classList.add("fall"); FXC.burst(at(e.who), "hum", 1.4); (function (x) { setTimeout(function () { x.remove(); if (B) paintFoes(); }, 620); })(el); } else paintParty(); await WAIT(430); break;
      case "leave": el = foeEl(e.who); say(e.text); sfx("repUp"); if (el) { el.classList.add("leave"); (function (x) { setTimeout(function () { x.remove(); if (B) paintFoes(); }, 900); })(el); } await WAIT(1250); break;
      case "arrive": paintFoes(); say(e.text); await WAIT(520); break;
      case "heal": pop(e.who, "+" + e.n, "up"); kick(cardEl(e.who), "mend", 500); sfx("stim"); paintParty(); await WAIT(380); break;
      case "up": pop(e.who, "up", "up"); sfx("levelup"); paintParty(); say(NB.unit(B, e.who).name + (e.who === "you" ? " are" : " is") + " back up."); await WAIT(520); break;
      case "guard": case "taunt": case "cover": case "evade": case "cleanse": case "grounded": sfx("guard"); paintParty(); await WAIT(260); break;
      case "ready": paintParty(); say(e.text); sfx("repUp"); await WAIT(420); break;
      case "mark": paintParty(); paintFoes(); pop(e.who, "marked", "word"); sfx("repDown"); await WAIT(330); break;
      case "creds": if (e.text) say(e.text); pop("you", (e.n > 0 ? "+" : "−") + Math.abs(e.n) + " CRD", "crd"); sfx("cashRegister"); await WAIT(280); break;
      case "ticks": paintTicks(); sfx(e.n >= 7 ? "tick7" : "tick"); await WAIT(110); break;
      case "note": say(e.text); await WAIT(780); break;
      case "dark": kick($("bxStage"), "dark", 900); sfx("glitch"); await WAIT(620); break;
      case "heard": await WAIT(160); break;
      case "phase": paintParty(); await WAIT(260); break;
      case "brace": paintFoes(); say(e.text); sfx("guard"); await WAIT(420); break;
      case "wind": kick(foeEl(e.who), "charge", 700); say(e.text); sfx("windup"); await WAIT(560); break;
      case "foeact": el = foeEl(e.who); u = NB.unit(B, e.who); say(NB.label(u) + ": " + e.name + "."); lunge(el, u); sfx(e.type === "volt" ? "volt" : "miss"); if (e.to) FXC.shot(at(e.who), at(e.to), e.type, 1); await WAIT(310); break;
      case "step": kick(cardEl(e.who), "go", 420); say(NB.unit(B, e.who).name + (e.who === "you" ? " step" : " steps") + " in front."); await WAIT(260); break;
      case "hurt": el = cardEl(e.to); kick(el, "hurt", 420); if (!reduce() && e.n >= 4) kick($("battle"), "jolt", 260); pop(e.to, e.n ? "−" + e.n : "0", "ow" + (e.guarded ? " soft" : "")); hpNow(e.to, e.hp); sfx(e.n ? "hit" : "guard"); buzz(e.to === "you" ? 22 : 8); await WAIT(340); break;
      case "miss": pop(e.to, "nobody there", "word"); sfx("miss"); paintParty(); await WAIT(360); break;
      case "answer": kick(cardEl(e.who), "go", 300); await WAIT(120); break;
      case "kept": case "hush": case "free": paintParty(); say(e.text); sfx(e.t === "free" ? "repUp" : "doorSlam"); await WAIT(520); break;
      case "down": paintParty(); say(e.text + (e.who === "you" && NB.living(B, "party").some(function (x) { return x.crew; }) ? " Somebody get them up." : "")); sfx("fall"); buzz(60); await WAIT(760); break;
      case "cheat": O.S.flags.catUsed = true; paintParty(); kick($("bxStage"), "flash", 400); say(e.text); sfx("levelup"); await WAIT(1200); break;
      case "fled": say(""); if (e.price.die) { sfx("dice"); pop("you", "die: " + e.price.die, "word"); await WAIT(700); } break;
    }
  }
  if (B) { paintFoes(); paintParty(); paintTicks(); }
}
function lunge(el, u) { if (!el) return; var im = el.querySelector("img"); if (!ONEPOSE[u.fig]) { im.src = figure(u, 1); setTimeout(function () { im.src = figure(u); }, 430); } kick(el, "lunge", 440); }

/* ============================================================ WHAT IT COST ============================================================ */
async function finish() {
  busy = true; var how = B.over, you = NB.unit(B, "you"), S = O.S; paintFoes(); paintParty();
  await WAIT(how === "win" ? 380 : 700); if (!B) return;
  if (how === "win") sfx("levelup"); else if (how === "down") sfx("repDown");
  /* settle the state the story reads */
  if (B.strain) { S.maxvit -= B.strain; S.flags.strain = (S.flags.strain || 0) + B.strain; }
  var rw = how === "win" ? (O.reward || {}) : {}, pet = S.pet === "rat" && how === "win" ? 30 : 0, before = B.purse.start;
  S.crd = Math.max(0, B.purse.crd + (rw.crd || 0) + pet); S.rep += rw.rep || 0; S.ability = B.ability; S.vit = Math.max(how === "down" ? 0 : 1, Math.min(S.maxvit, you.hp));
  S.hurt = S.hurt || {}; var hurt = []; B.units.forEach(function (u) { if (u.crew && u.hurt) { S.hurt[u.id] = true; hurt.push(u.name); } else if (u.crew) S.hurt[u.id] = false; });
  var got = []; if (how === "win") B.loot.forEach(function (id) { if (NI.add(S, id)) got.push(id); });
  var t = { win: B.spared && !B.units.some(function (u) { return u.side === "foe" && !u.left; }) ? "Nobody else got hurt." : ({ ch1_fight_lamp: "The tunnel is yours.", ch2_fight_splice: "The grate is yours.", ch2_fight_tunnel: "The ladder is yours.", ch3_fight_chapel: "Nobody rings the bell.", ch3_combat: "The stair is yours.", ch4_fight_lines: "The water goes quiet.", ch4_fight_frames: "The walk is yours." }[B.node] || "The street is yours."), down: "You go down.", fled: "You got out." }[how], rows = [];
  rows.push(["VIT", S.vit + " of " + S.maxvit + (S.vit === O.vit0 ? ", untouched" : S.vit < O.vit0 ? ", down " + (O.vit0 - S.vit) : ", up " + (S.vit - O.vit0))]);
  if (S.crd !== before) rows.push(["Creds", (S.crd > before ? "+" : "−") + Math.abs(S.crd - before)]);
  if (rw.rep) rows.push(["Rep", "+" + rw.rep]); if (pet) rows.push(["Rusty found", "30 more"]);
  if (hurt.length) rows.push(["Hurt", hurt.join(", ")]); if (B.strain) rows.push(["She held you up", "−" + B.strain + " max VIT until you rest"]);
  if (B.spared) rows.push(["Went home", String(B.spared)]); if (B.heard) rows.push([(B.named ? "Aria" : "The Static") + " asked", "you listened"]); else if (B.declined) rows.push([(B.named ? "Aria" : "The Static") + " asked", "you said no"]);
  if (got.length) { var c = {}; got.forEach(function (id) { c[id] = (c[id] || 0) + 1; }); rows.push(["Pocketed", Object.keys(c).map(function (id) { return NI.ITEMS[id].name + (c[id] > 1 ? " ×" + c[id] : ""); }).join(", ")]); }
  $("bxCmds").innerHTML = '<div class="bx-bill"><h3>' + esc(t) + "</h3><dl>" + rows.map(function (r) { return "<div><dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + '</dl><button type="button" id="bxDone">Continue</button></div>';
  $("bxParty").classList.add("over"); var fin = { how: how, spared: B.spared || 0, heard: B.heard || 0, price: B.fledPrice, node: B.node }; $("bxDone").onclick = function () { var cb = O.onDone; close(); cb(fin); }; $("bxDone").focus({ preventScroll: true });
}

/* ============================================================ HOW FIGHTS WORK ============================================================ */
function teach(force) {
  try { localStorage.setItem("hn_taught", "1"); } catch (e) {} taught = true;
  var steps = [["bxFoes", "They show you first", "The tag over each enemy is its next move: how much, and at whom. Nothing is hidden and nothing misses by luck."], ["bxFoes", "Open the seams", "The icon under each enemy is what hurts it most. Match it to open a seam. Open them all and it splits: no move, half again the damage."], ["bxTicks", "Seven ticks", "They light as you fight. When the seventh lights, she asks you for something. It will cost you. You can always say no."], ["bxParty bxCmds", "Everyone acts once", "Tap a face to choose who goes next, tap an enemy to aim. When everyone has moved, they do what they said."]], i = 0;
  var el = document.createElement("div"); el.className = "bx-teach"; $("battle").appendChild(el); busy = true;
  (function show() { var s = steps[i], ids = s[0].split(" "), q = $(ids[0]).getBoundingClientRect(), z = $(ids[ids.length - 1]).getBoundingClientRect(), o = el.getBoundingClientRect(), r = { left: z.left - o.left, top: q.top - o.top, bottom: z.bottom - o.top, width: z.width, height: z.bottom - q.top }; el.innerHTML = '<div class="ring"></div><div class="card"><h3>' + s[1] + "</h3><p>" + s[2] + '</p><div><button type="button" class="sk">Skip</button><button type="button" class="nx">' + (i === steps.length - 1 ? "Fight" : "Next") + "</button></div></div>"; var g = el.querySelector(".ring"); g.style.cssText = "left:" + (r.left + 4) + "px;top:" + (r.top + 2) + "px;width:" + (r.width - 8) + "px;height:" + (r.height - 4) + "px"; var c = el.querySelector(".card"); if (r.top > innerHeight * .5) c.style.top = Math.max(10, r.top - 205) + "px"; else c.style.top = Math.min(innerHeight - 215, r.bottom + 10) + "px"; el.querySelector(".nx").onclick = function () { if (++i < steps.length) show(); else end(); }; el.querySelector(".sk").onclick = end; el.querySelector(".nx").focus({ preventScroll: true }); })();
  function end() { el.remove(); busy = false; if (B && !B.over) next(); }
}

/* ============================================================ LIGHT (a small canvas, only awake while something happens) ============================================================ */
var FXC = (function () {
  var cv, cx, L = [], raf = 0, W = 0, H = 0, D = 1, COL = { steel: "235,245,255", volt: "120,225,255", hum: "150,190,255" };
  function fit() { cv = $("bxFx"); if (!cv) return; var r = cv.getBoundingClientRect(); D = Math.min(2, root.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * D; cv.height = H * D; cx = cv.getContext("2d"); }
  function wake() { if (!raf && !reduce()) raf = requestAnimationFrame(loop); if (reduce()) L = []; }
  function loop(t) { raf = 0; if (!cv || !cx || !cv.isConnected) { L = []; return; } cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, W, H); cx.globalCompositeOperation = "lighter"; L = L.filter(function (f) { if (!f.t0) f.t0 = t; var k = (t - f.t0) / f.d; if (k >= 1) return false; f.draw(k); return true; }); if (L.length) raf = requestAnimationFrame(loop); else cx.clearRect(0, 0, W, H); }
  function add(d, draw) { L.push({ d: d, draw: draw }); if (L.length > 24) L.shift(); wake(); }
  function jag(x0, y0, x1, y1, n, a) { cx.beginPath(); cx.moveTo(x0, y0); for (var i = 1; i < n; i++) { var k = i / n; cx.lineTo(x0 + (x1 - x0) * k + (Math.random() - .5) * a, y0 + (y1 - y0) * k + (Math.random() - .5) * a); } cx.lineTo(x1, y1); cx.stroke(); }
  function shot(a, b, ty, foe) {
    if (!a || !b) return; var c = foe ? "255,90,140" : COL[ty] || COL.steel;
    if (ty === "volt") add(230, function (k) { cx.strokeStyle = "rgba(" + c + "," + (1 - k) + ")"; cx.lineWidth = 2.4; jag(a.x, a.y, b.x, b.y, 9, 26); cx.lineWidth = 1; jag(a.x, a.y, b.x, b.y, 7, 44); });
    else if (ty === "hum") add(380, function (k) { for (var i = 0; i < 4; i++) { var q = k * 1.3 - i * .12; if (q < 0 || q > 1) continue; cx.strokeStyle = "rgba(" + c + "," + (1 - q) * .9 + ")"; cx.lineWidth = 1.8; cx.beginPath(); cx.ellipse(a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q, 8 + 30 * q, 4 + 12 * q, 0, 0, 7); cx.stroke(); } });
    else add(200, function (k) { var s = foe ? b : b, w = s.r || 40, dx = w * 1.25; cx.strokeStyle = "rgba(" + c + "," + (1 - k) + ")"; for (var i = -1; i <= 1; i++) { cx.lineWidth = i ? 1 : 3.2; cx.beginPath(); cx.moveTo(s.x - dx, s.y + dx * .7 + i * 7); cx.lineTo(s.x - dx + 2 * dx * Math.min(1, k * 2.2), s.y + dx * .7 - 1.4 * dx * Math.min(1, k * 2.2) + i * 7); cx.stroke(); } });
  }
  function burst(p, ty, s) { if (!p) return; var c = COL[ty] || COL.steel, R = []; for (var i = 0; i < 12 * s; i++) R.push([Math.random() * 6.283, .5 + Math.random(), Math.random()]); add(420, function (k) { var e = 1 - (1 - k) * (1 - k); R.forEach(function (r) { var d = e * 58 * r[1] * s; cx.strokeStyle = "rgba(" + c + "," + (1 - k) * .95 + ")"; cx.lineWidth = 1 + r[2]; cx.beginPath(); cx.moveTo(p.x + Math.cos(r[0]) * d * .72, p.y + Math.sin(r[0]) * d * .72); cx.lineTo(p.x + Math.cos(r[0]) * d, p.y + Math.sin(r[0]) * d); cx.stroke(); }); }); }
  return { fit: fit, shot: shot, burst: burst, stop: function () { L = []; if (raf) cancelAnimationFrame(raf); raf = 0; } };
})();
addEventListener("resize", function () { if (B) FXC.fit(); });
addEventListener("keydown", function (e) { if (!B || busy || e.metaKey || e.ctrlKey) return; var n = +e.key; if (n >= 1 && n <= 9) { var b = $("bxCmds").querySelectorAll("button:not([disabled])")[n - 1]; if (b) { b.click(); e.preventDefault(); } } if (e.key === "Escape" && pend) { pend = null; paintParty(); paintCmds(); } });

root.NexusFight = { open: function (o) { o.vit0 = o.S.vit; open(o); }, active: function () { return !!B; }, close: close, state: function () { return B; } };
})(window);
