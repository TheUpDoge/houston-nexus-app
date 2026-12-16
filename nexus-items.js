/* ============================================================
   HOUSTON NEXUS — nexus-items.js : everything you can carry
   Registry + rules. No DOM. Works on the game state object S.

   S.inv  list of ids you carry (duplicates = a stack)
   S.eq   what is worn: {hand, coat, under, rig, charm, pet}
   Old saves are brought forward by NexusItems.migrate(S).

   TO ADD AN ITEM: add one entry below. `does` is the plain rule,
   `say` is one line of flavor. Give it an icon in nexus-pockets.js
   (or leave it and it gets the generic parcel).
   ============================================================ */
(function (root) {
"use strict";

var SLOTS = [
  { id: "hand", name: "Hand" }, { id: "coat", name: "Coat" }, { id: "under", name: "Under" },
  { id: "rig", name: "Rig" }, { id: "charm", name: "Charm" }, { id: "pet", name: "Companion" }
];
var KINDS = { gear: "Gear", supply: "Supplies", piece: "Pieces", paper: "Papers", salvage: "Salvage" };

var I = {
  /* ---------------- GEAR: worn, one per slot ---------------- */
  baton:   { kind: "gear", slot: "hand", name: "Shock baton", price: 180, flag: "weapon_baton", weapon: { dmg: [3, 5], type: "volt" },
             does: "Strike 3 to 5, electric.", say: "Fell off a hound. The hound was attached at the time." },
  knife:   { kind: "gear", slot: "hand", name: "Monofil knife", price: 260, flag: "weapon_knife", weapon: { dmg: [4, 6], type: "steel", pierce: 1 },
             does: "Strike 4 to 6, steel. Ignores armor.", say: "It does not argue." },
  hook:    { kind: "gear", slot: "hand", name: "Tuning hook", price: 210, weapon: { dmg: [3, 5], type: "hum" },
             does: "Strike 3 to 5, hum. Brings her a tick closer.", say: "Linemen used it to hear which wires were alive. It still works. That is the unsettling part." },
  plate:   { kind: "gear", slot: "coat", name: "Plate coat", price: 220, flag: "plate", soak: 2,
             does: "Every hit on you is 2 softer.", say: "Somebody sewed road signs into a good wool coat." },
  cloak:   { kind: "gear", slot: "coat", name: "Ghostweave cloak", price: 200, flag: "cloak", evade: 1, freeRun: 1,
             does: "The first hit each fight finds nobody. Running is free.", say: "Costs like a coat. Works like an apology." },
  slicker: { kind: "gear", slot: "coat", name: "Lined slicker", price: 130, voltSoak: 2,
             does: "Electric hits on you are 2 softer.", say: "Rubber lining, crab smell. You get used to one of them." },
  kevlar:  { kind: "gear", slot: "under", name: "Kevlar weave", price: 120, flag: "kevlar_bought", maxvit: 4,
             does: "+4 max VIT while worn.", say: "Pre-Collapse. Better than anything since, which is true of most things." },
  adrenal: { kind: "gear", slot: "under", name: "Adrenal shunt", price: 110, flag: "adrenal", maxvit: 2, grit: 2,
             does: "+2 max VIT. Below a third, you hit 2 harder.", say: "Clinic surplus. Do not ask which clinic." },
  hackdeck:{ kind: "gear", slot: "rig", name: "Hackdeck", price: 150, flag: "hackdeck_bought", tec: 2, battle: { one: [5, 7], type: "volt", burn: 1 },
             does: "+2 TEC while worn. In a fight you can burn it out for one enormous hit, and then it is gone.", say: "Two thumbs and a bad idea." },
  scanner: { kind: "gear", slot: "rig", name: "Pocket scanner", price: 90, sees: 1,
             does: "Shows exactly how hard each enemy is about to hit.", say: "Reads capacitors. Capacitors are terrible liars." },
  cuff:    { kind: "gear", slot: "charm", name: "Chrome ear cuff", price: 90, flag: "cuff", soft1: 1, onBuy: { rep: 1 },
             does: "+1 REP when you buy it. Worn, the first round of every fight comes in 1 softer.", say: "People hesitate when you look like you belong to somebody." },
  rosary:  { kind: "gear", slot: "charm", name: "Static rosary", price: 160, flag: "rosary", ticks: 2, onBuy: { rep_saints: 1 },
             does: "+1 Saints rep when you buy it. Worn, she starts every fight 2 ticks closer.", say: "Fiber ends for beads. June's people notice the knots." },
  knots:   { kind: "gear", slot: "charm", name: "Crew knots", price: 70, flag: "look_crew", crewHp: 2,
             does: "Whoever walks with you stands up to 2 more.", say: "Your people match. It matters more than it should." },
  chrome:  { kind: "gear", slot: "pet", name: "Pet chrome", price: 50, petHp: 4,
             does: "Your companion gets 4 more VIT.", say: "Veterinary grade. They gleam when you do." },
  bandana: { kind: "gear", slot: "pet", name: "Pet bandana", price: 50, petHit: 1,
             does: "Your companion hits 1 harder.", say: "Knotted. Theirs. It is entirely a confidence thing." },
  bell:    { kind: "gear", slot: "pet", name: "Relay bell", price: 90, petQuick: 1,
             does: "Your companion's trick comes back a round sooner.", say: "Rings at a pitch only one of you can hear." },

  /* ---------------- SUPPLIES: used up ---------------- */
  stim:    { kind: "supply", name: "Stim injector", price: 80, max: 3, battle: { heal: "full" }, heal: "full",
             does: "Full VIT, for you or anyone with you.", say: "Tastes like pennies and Tuesday." },
  kit:     { kind: "supply", name: "Trauma kit", price: 110, max: 2, battle: { lift: 0.5, heal: 6 }, heal: 6,
             does: "Gets someone who is down back up at half. Or heals 6.", say: "The instructions are in Helix. Ignore the part about consent forms." },
  boudin:  { kind: "supply", name: "Boudin link", price: 15, max: 5, battle: { heal: 4 }, heal: 4,
             does: "Heals 4.", say: "Houston medicine." },
  coffee:  { kind: "supply", name: "Jar of June's coffee", price: 20, max: 3, battle: { cleanse: 1, clean: 1 },
             does: "In a fight: shakes off everything on you, and your next hit lands clean.", say: "Strips paint. Two kinds of paint." },
  salt:    { kind: "supply", name: "Salt charge", price: 60, max: 3, battle: { all: [2, 4], type: "volt" },
             does: "In a fight: 2 to 4 electric to every enemy.", say: "A jar, a battery, bad intentions." },
  tone:    { kind: "supply", name: "Tone can", price: 60, max: 3, battle: { all: [2, 3], type: "hum" },
             does: "In a fight: 2 to 3 hum to every enemy.", say: "A soda can with a speaker coil in it, tuned to her note." },
  cell:    { kind: "supply", name: "Overdrive cell", price: 100, max: 1, flag: "overdrive_cell", once: 1, charge: 1,
             does: "+1 charge for your class ability.", say: "One per customer. Not policy. Physics." },

  /* ---------------- PIECES: hers. Cannot be sold, dropped or worn ---------------- */
  static_fragment_2: { kind: "piece", n: 2, name: "The splice", does: "Out of the drowned splice under the rice exchange.", say: "For three seconds there were two of her. Then they folded back into one." },
  static_fragment_3: { kind: "piece", n: 3, name: "The rice scale", does: "From knee-deep water under the old scale house.", say: "THREE OF SEVEN, she said, to the dark." },
  static_fragment_4: { kind: "piece", n: 4, name: "The name", does: "The piece that let Aria say her name.", say: "She had not used it since the lights failed." },
  static_fragment_5: { kind: "piece", n: 5, name: "The kind memory", does: "Drowned in Imaging B at the Medical Center.", say: "A woman's knee, and the word benign." },
  static_fragment_6: { kind: "piece", n: 6, name: "The grief", does: "Forty years in a chapel reliquary.", say: "He was afraid of it. She is not." },

  /* ---------------- PAPERS: the job. Cannot be sold ---------------- */
  marrow_photo:     { kind: "paper", name: "Marrow's photo", does: "A loose panel in the old metro tunnels.", say: "She pushed it across the formica with one finger. No questions, she said." },
  marlowe_card:     { kind: "paper", name: "Marlowe's card", does: "Plain stock. One address, one time: dawn.", say: "The only promise he could make that did not need your signature." },
  helix_sensor_pass:{ kind: "paper", name: "Helix sensor pass", does: "Opened the whole sensor net for six hours.", say: "Use it or burn it, he said. He sounded like he meant either." },
  saints_favor_1:   { kind: "paper", name: "A Saints favor", does: "June's people owe you one cooler.", say: "A hot rice ball and two words: two left." },
  quiet_key:        { kind: "paper", name: "The key to a quiet room", does: "Opens a door above a drowned laundromat, from the outside.", say: "It rides in your pocket. So does she, still." },
  plant_tag:        { kind: "paper", name: "Brass plant tag", does: "Stamped 2049. Warm as a held coin.", say: "Rusty brought it up out of the substation drain. He considers his part done." },
  kids_card:        { kind: "paper", name: "Laminated card", does: "A knot, drawn in a child's exact hand. For her.", say: "So she knows the address." },
  bike:             { kind: "paper", name: "Dustbike key", price: 250, flag: "bike", does: "+2 on every VIT check.", say: "Two wheels, one brake. Chases go smoother when you are the one leaving." },

  /* ---------------- SALVAGE: worth money, no other use ---------------- */
  cell_baton: { kind: "salvage", name: "Baton cell", sell: 25, does: "Sells for 25.", say: "Still ticking. Sell it before it stops." },
  servo:      { kind: "salvage", name: "Frame servo", sell: 45, does: "Sells for 45.", say: "A knee, technically." },
  lens:       { kind: "salvage", name: "Drone lens", sell: 35, does: "Sells for 35.", say: "It has seen you. It cannot tell anyone now." },
  badge:      { kind: "salvage", name: "Contractor badge", sell: 20, does: "Sells for 20.", say: "Smiling, in the photo. They make them smile." },
  copper:     { kind: "salvage", name: "Coil of fiber copper", sell: 30, does: "Sells for 30.", say: "People used to die for this much copper. People used to say that about everything." }
};
for (var k in I) I[k].id = k;

/* the night market's canvas, in the order she lays it out */
var SHOP = ["stim", "boudin", "coffee", "kit", "salt", "tone", "cell", "baton", "hook", "knife", "slicker", "cloak", "plate", "adrenal", "kevlar", "scanner", "hackdeck", "knots", "cuff", "rosary", "chrome", "bandana", "bell", "bike"];
var LOOKS = [
  { id: "jacket · wards black", name: "Jacket, wards black", price: 40, toast: "You wear the Wards." },
  { id: "jacket · helix white", name: "Jacket, helix white", price: 40, toast: "You wear the tower." },
  { id: "jacket · static green", name: "Jacket, static green", price: 40, toast: "You wear the signal." }
];

/* ---------- counting ---------- */
function count(S, id) { var n = 0; (S.inv || []).forEach(function (x) { if (x === id) n++; }); return n; }
function has(S, id) { return (S.inv || []).indexOf(id) >= 0; }
function worn(S, id) { var e = S.eq || {}; for (var s in e) if (e[s] === id) return true; return false; }
function add(S, id, n) { if (!I[id]) { if (S.inv.indexOf(id) < 0) S.inv.push(id); return 1; } n = n || 1; var d = I[id], room = (d.kind === "supply" || d.kind === "salvage") ? (d.max || 99) - count(S, id) : has(S, id) ? 0 : 1; n = Math.min(n, room); for (var i = 0; i < n; i++) S.inv.push(id); return n; }
function take(S, id, n) { n = n || 1; while (n-- > 0) { var i = S.inv.indexOf(id); if (i < 0) return; S.inv.splice(i, 1); } if (!has(S, id) && worn(S, id)) unequip(S, I[id].slot); }
function list(S, kind) { var seen = {}, out = []; (S.inv || []).forEach(function (id) { if (seen[id] || !I[id] || I[id].kind !== kind) return; seen[id] = 1; out.push({ item: I[id], n: count(S, id), worn: worn(S, id) }); }); if (kind === "piece") out.sort(function (a, b) { return a.item.n - b.item.n; }); return out; }

/* ---------- wearing things. Stats move when the thing goes on or off ---------- */
function lift(S, d, sign) { if (d.maxvit) { S.maxvit += sign * d.maxvit; if (sign > 0) S.vit = Math.min(S.maxvit, S.vit); else S.vit = Math.max(1, Math.min(S.vit, S.maxvit)); } if (d.tec) S.tec = Math.max(0, S.tec + sign * d.tec); }
function equip(S, id, free) { var d = I[id]; if (!d || !d.slot || !has(S, id)) return false; if (d.slot === "pet" && !S.pet) return false; S.eq = S.eq || {}; if (S.eq[d.slot] === id) return true; if (S.eq[d.slot]) unequip(S, d.slot); S.eq[d.slot] = id; if (!free) lift(S, d, 1); return true; }
function unequip(S, slot) { var id = S.eq && S.eq[slot]; if (!id) return false; S.eq[slot] = null; lift(S, I[id], -1); return true; }

/* ---------- using a supply outside a fight ---------- */
function usable(S, id) { var d = I[id]; if (!d || !has(S, id)) return ""; if (d.heal) return S.vit < S.maxvit || hurtCrew(S) ? "" : "You are already at full VIT."; if (d.charge) return ""; return "Save it for a fight."; }
function hurtCrew(S) { var h = S.hurt || {}; for (var k in h) if (h[k]) return k; return null; }
function use(S, id) { var d = I[id]; if (!d || usable(S, id)) return null; take(S, id); if (d.heal) { if (S.vit >= S.maxvit && hurtCrew(S)) { var w = hurtCrew(S); S.hurt[w] = false; return "Somebody else's ribs. They are good to walk."; } var was = S.vit; S.vit = d.heal === "full" ? S.maxvit : Math.min(S.maxvit, S.vit + d.heal); return "+" + (S.vit - was) + " VIT."; } if (d.charge) { S.ability = (S.ability || 0) + 1; return "+1 ability charge."; } return null; }

/* ---------- the night market ---------- */
function price(S, id) { var p = (I[id] && I[id].price) || 0; return S.cls === "fixer" ? Math.ceil(p * 0.75) : p; }
function sellPrice(S, id) { var d = I[id]; if (!d) return 0; if (d.sell) return d.sell; if (d.kind === "gear" || d.kind === "supply") return Math.floor((d.price || 0) * 0.4); return 0; }
function blocked(S, id) { var d = I[id]; if (!d) return "Not for sale."; if (d.once && S.flags[d.flag]) return "One per customer."; if (d.kind === "gear" && has(S, id) || id === "bike" && S.flags.bike) return "You have one."; if (d.max && count(S, id) >= d.max) return "You cannot carry more."; if (d.slot === "pet" && !S.pet) return "You walk alone."; if (S.crd < price(S, id)) return "Short " + (price(S, id) - S.crd) + " CRD."; return ""; }
function buy(S, id) { if (blocked(S, id)) return null; var d = I[id]; S.crd -= price(S, id); add(S, id); if (d.flag) S.flags[d.flag] = true; if (d.onBuy) { if (d.onBuy.rep) S.rep += d.onBuy.rep; if (d.onBuy.rep_saints) S.flags.rep_saints = (S.flags.rep_saints || 0) + d.onBuy.rep_saints; } var put = false; if (d.slot && !(S.eq || {})[d.slot]) { put = equip(S, id); if (put && d.maxvit) S.vit = Math.min(S.maxvit, S.vit + d.maxvit); } return { worn: put }; }
function sell(S, id) { var p = sellPrice(S, id); if (!p || !has(S, id)) return 0; take(S, id); S.crd += p; return p; }

/* ---------- what your gear does in a fight (read by NexusBattle.start) ---------- */
function battleGear(S) { var g = { soak: 0, voltSoak: 0, ticks: 0 }, e = S.eq || {}; for (var s in e) { var d = I[e[s]]; if (!d) continue; if (d.weapon) g.weapon = { name: d.name, dmg: d.weapon.dmg, type: d.weapon.type, pierce: d.weapon.pierce }; ["soak", "voltSoak", "ticks", "grit", "sees", "evade", "freeRun", "soft1", "crewHp", "petHp", "petHit", "petQuick"].forEach(function (k) { if (d[k]) g[k] = (g[k] || 0) + d[k]; }); } return g; }

/* ---------- saves from before Pockets ----------
   Old builds kept gear as flags with its bonus already baked into the
   stats. Put the things in your pockets, wear one per slot, and take
   back the bonus of anything that no longer fits on you. */
function migrate(S) {
  if (S.pk >= 1) return S; S.inv = S.inv || []; S.flags = S.flags || {}; S.eq = {}; S.hurt = S.hurt || {};
  var f = S.flags, own = function (id) { if (!has(S, id)) S.inv.push(id); };
  if (f.weapon_baton) own("baton"); if (f.weapon_knife) own("knife"); if (f.plate) own("plate"); if (f.cloak) own("cloak"); if (f.adrenal) own("adrenal"); if (f.cuff) own("cuff"); if (f.rosary) own("rosary"); if (f.look_crew || f.look_party) own("knots"); if (f.bike) own("bike");
  if (f.look_pet) own(/chrome/.test(f.look_pet) ? "chrome" : "bandana");
  var wear = function (id) { if (has(S, id) && !S.eq[I[id].slot]) S.eq[I[id].slot] = id; };
  ["knife", "baton", "plate", "cloak", "kevlar", "adrenal", "hackdeck", "rosary", "knots", "cuff"].forEach(wear); if (S.pet) ["chrome", "bandana"].forEach(wear);
  if (has(S, "kevlar") && has(S, "adrenal")) { S.maxvit -= 2; S.vit = Math.max(1, Math.min(S.vit, S.maxvit)); }
  if (f.quiet_rooms === "courier") own("quiet_key");
  S.pk = 1; return S;
}

root.NexusItems = { ITEMS: I, SLOTS: SLOTS, KINDS: KINDS, SHOP: SHOP, LOOKS: LOOKS, count: count, has: has, worn: worn, add: add, take: take, list: list, equip: equip, unequip: unequip, usable: usable, use: use, price: price, sellPrice: sellPrice, blocked: blocked, buy: buy, sell: sell, battleGear: battleGear, migrate: migrate };
if (typeof module !== "undefined" && module.exports) module.exports = root.NexusItems;
})(typeof window !== "undefined" ? window : globalThis);
