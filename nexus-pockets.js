/* ============================================================
   HOUSTON NEXUS — nexus-pockets.js : what you carry, who you walk
   with, and the night market. Rules live in nexus-items.js.

   NexusPockets.open(tab)  gear | supply | piece | paper | salvage | crew
   NexusPockets.shop()     buy and sell
   NexusPockets.close()
   ============================================================ */
(function () {
"use strict";
var root = window, doc = document, NI = root.NexusItems, I = NI.ITEMS, esc = NXUI.esc, ico = NXUI.ico;
var el = null, tab = "gear", sel = null, mode = "carry", from = null;
function sfx(n) { try { if (root.SFX && SFX[n]) SFX[n](); } catch (e) {} }
var TABS = [["gear", "Gear"], ["supply", "Supplies"], ["piece", "Her"], ["paper", "Papers"], ["salvage", "Salvage"], ["crew", "Crew"]];
var EMPTY = {
  gear: "Nothing to wear yet. The night market under the safehouse sells, and what hounds drop still works.",
  supply: "No supplies. Boudin is 15 creds at the night market. Start there.",
  paper: "No papers. Somebody will hand you one. Somebody always does.",
  salvage: "No salvage. Things you put down in a fight leave parts behind, and the night market buys them."
};
function S_() { return S; }
function changed() { try { hud(); save(true, "auto"); } catch (e) {} }
function seen() { S.seen = S.seen || {}; (S.inv || []).forEach(function (i) { S.seen[i] = 1; }); }

/* ---------- frame ---------- */
function show(t) { mode = "carry"; tab = t || "gear"; sel = null; mount(); }
function shop() { mode = "buy"; tab = "gear"; sel = null; mount(); sfx("paper"); }
function mount() {
  if (!el) { el = doc.createElement("div"); el.id = "pockets"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); doc.body.appendChild(el); from = doc.activeElement; }
  doc.body.classList.add("inpockets"); NXUI.hold(true); paint(); seen(); el.scrollTop = 0; var x = el.querySelector(".pk-x"); if (x) x.focus({ preventScroll: true });
}
function close() { if (!el) return; el.remove(); el = null; doc.body.classList.remove("inpockets"); NXUI.hold(false); changed(); try { if (from) from.focus({ preventScroll: true }); } catch (e) {} if (mode !== "carry" && api.onleave) api.onleave(); }
doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && el && !NXUI.isOpen()) close(); });

function paint() {
  var y = el.scrollTop, shopping = mode !== "carry";
  el.className = shopping ? "market" : tab === "piece" ? "hers" : "";
  el.innerHTML = '<div class="pk"><header><h2>' + (shopping ? "Night market" : "Pockets") + '</h2><span class="pk-crd">' + ico("creds") + "<b>" + S.crd + '</b></span><button type="button" class="pk-x" aria-label="Close">' + ico("close") + "</button></header>" + (shopping ? market() : you() + tabs() + '<section class="pk-body">' + body() + "</section>") + "</div>" + slip();
  el.querySelector(".pk-x").onclick = function () { sfx("uiHover"); close(); };
  on("[data-tab]", function (b) { tab = b.dataset.tab; sel = null; sfx("uiHover"); paint(); });
  on("[data-mode]", function (b) { mode = b.dataset.mode; sel = null; sfx("uiHover"); paint(); });
  on("[data-it]", function (b) { sel = sel === b.dataset.it ? null : b.dataset.it; sfx(sel ? "paper" : "uiHover"); paint(); });
  on("[data-slot]", function (b) { var id = (S.eq || {})[b.dataset.slot]; if (id) { tab = "gear"; sel = id; sfx("paper"); paint(); } });
  on("[data-do]", function (b) { act(b.dataset.do, sel); });
  el.scrollTop = y; var sl = el.querySelector(".pk-slip"), it = el.querySelector(".pk-it.on"); if (sl && it) { var over = it.getBoundingClientRect().bottom + 10 - (el.clientHeight - sl.offsetHeight); if (over > 0) el.scrollTop += over; }
  var t = el.querySelector(".pk-tabs .on"); if (t && t.parentNode.scrollWidth > t.parentNode.clientWidth) t.parentNode.scrollLeft = t.offsetLeft - 90;
}
function on(q, f) { Array.prototype.forEach.call(el.querySelectorAll(q), function (b) { b.onclick = function () { f(b); }; }); }

/* ---------- you, dressed ---------- */
function you() {
  var e = S.eq || {}, f = S.flags || {}, look = [f.look_self, f.look_glow, f.look_party].filter(Boolean);
  return '<section class="pk-you"><figure><img src="' + NXUI.face(S.cls || "drifter") + '" alt=""><figcaption>' + esc(S.clsName ? S.clsName.charAt(0) + S.clsName.slice(1).toLowerCase() : "Drifter") + "</figcaption></figure><ul>" +
    NI.SLOTS.map(function (s) { if (s.id === "pet" && !S.pet) return ""; var d = e[s.id] && I[e[s.id]]; return '<li><button type="button" data-slot="' + s.id + '"' + (d ? "" : " disabled") + "><small>" + (s.id === "pet" ? esc(NXUI.petName()) : s.name) + "</small>" + (d ? ico(d.id) + "<b>" + esc(d.name) + "</b>" : "<b class=\"no\">" + (s.id === "hand" ? "Bare hands" : "Nothing") + "</b>") + "</button></li>"; }).join("") +
    '</ul><dl><div><dt>VIT</dt><dd>' + S.vit + "/" + S.maxvit + "</dd></div><div><dt>TEC</dt><dd>" + (S.tec || 0) + "</dd></div><div><dt>Rep</dt><dd>" + (S.rep || 0) + "</dd></div><div><dt>Saints</dt><dd>" + (f.rep_saints || 0) + "</dd></div><div><dt>Helix</dt><dd>" + (f.rep_helix || 0) + "</dd></div></dl>" + (look.length ? '<p class="pk-look">Wearing: ' + look.map(esc).join(", ") + "</p>" : "") + "</section>";
}
function tabs() { return '<nav class="pk-tabs">' + TABS.map(function (t) { var n = t[0] === "crew" ? NXUI.withYou().length + (S.pet ? 1 : 0) : t[0] === "piece" ? piecesCarried(S) : NI.list(S, t[0]).length; return '<button type="button" data-tab="' + t[0] + '"' + (t[0] === tab ? ' class="on" aria-current="true"' : "") + ">" + t[1] + (n ? " <i>" + n + "</i>" : "") + "</button>"; }).join("") + "</nav>"; }
function body() {
  if (tab === "crew") return crew(); if (tab === "piece") return hers();
  var l = NI.list(S, tab); if (!l.length) return '<p class="pk-none">' + EMPTY[tab] + "</p>";
  return '<div class="pk-grid">' + l.map(function (x) { return tile(x.item, (x.n > 1 ? "×" + x.n : "") + (x.worn ? '<u>worn</u>' : "")); }).join("") + "</div>";
}
function tile(d, foot, dim) { return '<button type="button" class="pk-it' + (sel === d.id ? " on" : "") + (dim ? " dim" : "") + '" data-it="' + d.id + '">' + ico(d.id) + "<b>" + esc(d.name) + "</b><small>" + (foot || "") + "</small></button>"; }

/* ---------- hers: no paper here, only light ---------- */
function hers() {
  var n = piecesCarried(S), f = S.flags || {}, have = NI.list(S, "piece"), holding = f.holding_core || f.core_awake || /^(ch2|ch3|ch4)/.test(S.node) || n > 1;
  if (!holding) return '<p class="pk-none">Something in your jacket is warm. You have not asked it why.</p>';
  var all = [{ n: 1, name: "The core", does: "Her memory and her mouth, torn out when the grid died." }].concat(have.map(function (x) { return x.item; })), out = "";
  for (var i = 1; i <= 7; i++) { var d = all.filter(function (x) { return x.n === i; })[0]; if (i === 7 && (f.aria_broadcast || f.aria_shared || f.reached_seventh)) d = { name: "The seventh", does: "Not a piece. A mouth, at the top of Stack Seven." };
    out += "<li" + (d ? ' class="lit"' : "") + "><i></i><div>" + (d ? "<b>" + esc(d.name) + "</b><p>" + esc(d.does) + "</p>" + (d.say ? "<p>" + esc(d.say) + "</p>" : "") : "<b>" + (i === 7 ? "The seventh" : "Still out there") + "</b>") + "</div></li>"; }
  return '<div class="pk-her her"><div class="hl" style="font-size:44px">' + ["", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX"][n].split("").map(function (c) { return '<i class="on now">' + c + "</i>"; }).join("") + " <i class=\"on now\">O</i><i class=\"on now\">F</i> " + "SEVEN".split("").map(function (c) { return '<i class="on now">' + c + "</i>"; }).join("") + '</div></div><ol class="pk-seven">' + out + "</ol>" + '<p class="pk-none">Her letters close as you carry more of her.</p>';
}

/* ---------- crew ---------- */
function crew() {
  var l = NXUI.withYou(), h = "", hurt = S.hurt || {};
  if (S.pet) { var pk = NexusBattle.PET_KIT[S.pet]; h += mate(NXUI.face(S.pet), pk.name, hurt.pet ? "Limping. Rest, or a stim." : "Never more than three steps away.", pk.skills, null); }
  l.forEach(function (k) { var w = NXUI.WHO[k], c = NexusBattle.CREW_KIT[k], a = (S.aff || {})[k]; h += mate(NXUI.face(k), w.n, hurt[k] ? "Hurt. Starts the next fight at half unless you rest." : w.l, c.skills, a); });
  if (!l.length) h += '<p class="pk-none">' + (S.pet ? "Nobody else walks with you yet. " : "You walk alone. ") + "People in this city pick a side in person. Go where they are.</p>";
  return h;
}
function mate(img, name, line, sk, aff) { return '<article class="pk-mate"><img src="' + img + '" alt=""><div><h3>' + esc(name) + (aff != null ? '<span class="knots" role="img" aria-label="Closeness ' + aff + ' of 5">' + [1, 2, 3, 4, 5].map(function (i) { return "<i" + (i <= aff ? ' class="on"' : "") + "></i>"; }).join("") + "</span>" : "") + "</h3><p>" + esc(line) + "</p><ul>" + sk.map(function (s) { var d = NexusBattle.SK[s]; return "<li><b>" + esc(d.name) + "</b> " + esc(d.blurb) + "</li>"; }).join("") + "</ul></div></article>"; }

/* ---------- the slip: paper, because somebody wrote it down for you ---------- */
function slip() {
  if (!sel) return ""; var look = /^look:/.test(sel) && NI.LOOKS[+sel.slice(5)], d = look ? { id: "coat", name: look.name, does: "How you look. Nothing more.", say: "", price: look.price } : I[sel]; if (!d || (d.kind === "piece")) return "";
  var b = "", n = look ? 0 : NI.count(S, sel), worn = !look && NI.worn(S, sel), vs = "";
  if (mode === "buy") { var why = look ? (S.flags.look_self === look.id ? "You have it on." : S.crd < lookPrice(look) ? "Short " + (lookPrice(look) - S.crd) + " creds." : "") : NI.blocked(S, sel), p = look ? lookPrice(look) : NI.price(S, sel); b = '<button type="button" class="main" data-do="buy"' + (why ? " disabled" : "") + ">" + (why ? esc(why) : "Buy for " + p + " creds") + "</button>"; }
  else if (mode === "sell") b = '<button type="button" class="main" data-do="sell">Sell one for ' + NI.sellPrice(S, sel) + " creds</button>";
  else if (d.kind === "gear") b = worn ? '<button type="button" data-do="off">Take it off</button>' : '<button type="button" class="main" data-do="wear"' + (d.slot === "pet" && !S.pet ? " disabled" : "") + ">" + (d.slot === "pet" ? "Put it on " + esc(NXUI.petName() || "nobody") : d.slot === "hand" ? "Carry it" : "Wear it") + "</button>";
  else if (d.kind === "supply") { var u = NI.usable(S, sel); b = '<button type="button" class="main" data-do="use"' + (u ? " disabled" : "") + ">" + (u ? esc(u) : "Use one") + "</button>"; }
  if (d.slot && !worn) { var cur = (S.eq || {})[d.slot]; if (cur && cur !== sel) vs = '<p class="vs">In its place now: ' + esc(I[cur].name) + ". " + esc(I[cur].does) + "</p>"; }
  return '<aside class="pk-slip" role="status"><h3>' + esc(d.name) + (n > 1 ? " <small>×" + n + "</small>" : "") + '</h3><p class="does">' + esc(d.does) + "</p>" + vs + (d.say ? '<p class="say">' + esc(d.say) + "</p>" : "") + (b ? "<div>" + b + "</div>" : "") + "</aside>";
}
function lookPrice(l) { return S.cls === "fixer" ? Math.ceil(l.price * .75) : l.price; }

/* ---------- market ---------- */
function market() {
  var out = '<nav class="pk-tabs two"><button type="button" data-mode="buy"' + (mode === "buy" ? ' class="on"' : "") + '>Buy</button><button type="button" data-mode="sell"' + (mode === "sell" ? ' class="on"' : "") + ">Sell</button></nav>";
  if (mode === "sell") { var l = []; Object.keys(NI.KINDS).forEach(function (k) { NI.list(S, k).forEach(function (x) { if (NI.sellPrice(S, x.item.id)) l.push(x); }); }); l.sort(function (a, b) { return (b.item.kind === "salvage") - (a.item.kind === "salvage"); }); return out + (l.length ? '<div class="pk-grid">' + l.map(function (x) { return tile(x.item, NI.sellPrice(S, x.item.id) + " creds" + (x.n > 1 ? ", ×" + x.n : "") + (x.worn ? "<u>worn</u>" : "")); }).join("") + "</div>" : '<p class="pk-none">Nothing in your pockets she would pay for.</p>'); }
  var G = [["To use", "supply"], ["To wear", "gear"]];
  G.forEach(function (g) { out += "<h3>" + g[0] + '</h3><div class="pk-grid">' + NI.SHOP.filter(function (id) { return I[id].kind === g[1] || (g[1] === "gear" && id === "bike"); }).map(function (id) { var w = NI.blocked(S, id); return tile(I[id], /have one|per customer|carry more/i.test(w || "") ? "have it" : NI.price(S, id) + " creds", !!w); }).join("") + "</div>"; });
  out += '<h3>To be seen in</h3><div class="pk-grid">' + NI.LOOKS.map(function (l, i) { return '<button type="button" class="pk-it' + (sel === "look:" + i ? " on" : "") + (S.flags.look_self === l.id ? " dim" : "") + '" data-it="look:' + i + '">' + ico("plate") + "<b>" + esc(l.name) + "</b><small>" + (S.flags.look_self === l.id ? "on you" : lookPrice(l) + " creds") + "</small></button>"; }).join("") + "</div>";
  return out;
}
function act(a, id) {
  var r; NXUI.mute = true;
  if (a === "wear") { NI.equip(S, id); sfx("equip"); } else if (a === "off") { NI.unequip(S, I[id].slot); sfx("equip"); }
  else if (a === "use") { r = NI.use(S, id); if (r) { sfx(id === "boudin" ? "bowl" : "stim"); NXUI.toast(r); } if (!NI.has(S, id)) sel = null; }
  else if (a === "sell") { r = NI.sell(S, id); if (r) sfx("cashRegister"); if (!NI.has(S, id)) sel = null; }
  else if (a === "buy") { if (/^look:/.test(id)) { var l = NI.LOOKS[+id.slice(5)]; S.crd -= lookPrice(l); S.flags.look_self = l.id; sfx("cashRegister"); NXUI.toast(l.toast); } else { r = NI.buy(S, id); if (r) sfx("cashRegister"); if (id === "bike") NXUI.toast("A bike that mostly works."); } }
  changed(); NXUI.mute = false; seen(); paint();
}
var api = root.NexusPockets = { open: show, shop: shop, close: close, isOpen: function () { return !!el; }, onleave: null };
})();
