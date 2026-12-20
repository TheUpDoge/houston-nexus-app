/* ============================================================
   HOUSTON NEXUS — nexus-battle.js : the rules of a fight
   Pure logic. No DOM, no audio, no globals besides NexusBattle.
   Runs in the browser and in Node (tools/sim.mjs balances it).

   THE SHAPE OF A ROUND
   1. Every enemy declares its move, in the open: who, what, how much.
   2. Your people act once each, in any order you like.
   3. The enemies do what they said, unless you stopped them.

   HOUSE RULES (foundation §6, R8)
   - Dice decide price, never outcome. Nothing misses by luck. A die
     only moves how much a hit costs.
   - Nobody dies in here. A person at 0 is DOWN. Deaths belong to
     story choices, not to this file.
   - Aria never orders. When the seventh tick lights she ASKS, and
     her ask costs you something. Refusing is free.

   SEAMS: each enemy has seams. The right kind of hit (its weak type)
   opens one. Open them all and it SPLITS: it loses its move and
   takes half again as much until the end of your next turn.
   ============================================================ */
(function (root) {
"use strict";

/* ---------- dice ---------- */
function makeRng(seed) {
  var a = (seed >>> 0) || 1;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function between(B, lo, hi) { return lo + Math.floor(B.rng() * (hi - lo + 1)); }
function pick(B, list) { return list[Math.floor(B.rng() * list.length)]; }

/* ============================================================
   SKILLS. kind drives targeting:
     foe   pick one enemy      foes  every enemy
     ally  pick one of yours   self  no pick needed
   cd = rounds before it can be used again.
   dmg(u,B) returns [lo,hi]. type: steel | volt | hum
   ============================================================ */
function half(n) { return Math.floor((n || 0) / 2); }
var SK = {
  /* --- everyone --- */
  strike: { name: "Strike", kind: "foe", dmg: function (u) { return u.weapon.dmg; }, typeOf: function (u) { return u.weapon.type; }, blurb: "Hit with what you carry." },
  guard:  { name: "Guard", kind: "self", blurb: "Half damage. She gets closer." },
  lift:   { name: "Get them up", kind: "downed", blurb: "Back on their feet at 3." },

  /* --- ghostjacker --- */
  spike:  { name: "Spike", kind: "foe", cd: 1, type: "volt", dmg: function (u) { return [2 + half(u.tec), 4 + half(u.tec)]; }, blurb: "Burn their hardware from the inside." },
  jam:    { name: "Jam", kind: "foe", cd: 2, stop: 1, only: "wired", blurb: "A wired enemy loses its move." },
  /* --- ronin --- */
  cleave: { name: "Cleave", kind: "foe", cd: 1, type: "steel", splash: 2, dmg: function (u) { return [u.weapon.dmg[0] + 1, u.weapon.dmg[1] + 1]; }, blurb: "One full hit. 2 to everyone beside it." },
  front:  { name: "Stand in front", kind: "self", cd: 1, taunt: 1, blurb: "Takes aimed hits, 2 softer. Hits back." },
  /* --- shaman --- */
  hum:    { name: "Hum", kind: "foe", cd: 1, type: "hum", tick: 1, dmg: function (u) { return [2 + half(u.tec), 4 + half(u.tec)]; }, blurb: "Her note, through your teeth." },
  tide:   { name: "Low tide", kind: "ally", cd: 2, heal: [3, 5], cleanse: 1, blurb: "Heal 3 to 5. Clears what is on them." },
  /* --- fixer --- */
  buyout: { name: "Buy one out", kind: "foe", cd: 2, only: "human", buy: 1, blurb: "A person on payroll takes a better offer and leaves." },
  point:  { name: "Call the spot", kind: "ally", cd: 1, clean: 1, notSelf: 1, blurb: "Their next hit lands clean." },

  /* --- pets --- */
  nip:    { name: "Nip", kind: "foe", type: "steel", dmg: function () { return [1, 3]; }, skim: [6, 12], blurb: "Small teeth. Comes back with creds." },
  chew:   { name: "Chew the wire", kind: "foe", cd: 2, seam: 1, blurb: "Opens a seam on anything." },
  scratch:{ name: "Scratch", kind: "foe", type: "steel", dmg: function () { return [2, 4]; }, blurb: "Quick and personal." },
  flicker:{ name: "Flicker", kind: "ally", cd: 2, evade: 1, blurb: "The next hit on them finds nobody there." },
  bite:   { name: "Bite", kind: "foe", type: "steel", dmg: function () { return [3, 5]; }, blurb: "Chrome jaws. Good boy." },
  body:   { name: "Body-block", kind: "ally", cd: 1, cover: 1, notSelf: 1, blurb: "Takes every single hit meant for them." },
  peck:   { name: "Peck", kind: "foe", type: "hum", dmg: function () { return [1, 3]; }, blurb: "A beak tuned to her note." },
  eyes:   { name: "Rake the eyes", kind: "foe", cd: 2, stop: 1, blurb: "Anything with eyes loses its move." },

  /* --- crew --- */
  blade:  { name: "Knot knife", kind: "foe", type: "steel", dmg: function () { return [3, 4]; }, blurb: "Close work. She learned it on rope." },
  boats:  { name: "The boats", kind: "foes", cd: 2, type: "steel", dmg: function () { return [2, 3]; }, blurb: "Every skiff in range answers.", card: "Her voice on the mesh. Every skiff in range answers." },
  patch:  { name: "Burn cream", kind: "ally", cd: 1, heal: [3, 5], blurb: "Heal 3 to 5." },
  settle: { name: "Settle up", kind: "foe", type: "steel", dmg: function () { return [2, 4]; }, blurb: "She does not discuss the bat.", card: "The bar has a bat. She does not discuss the bat." },
  paper:  { name: "Call paper", kind: "foe", cd: 1, stop: 1, only: "human", price: 20, blurb: "It loses its move. Costs you 20.", card: "This one owes her. It loses its move. Costs you 20." },
  stall:  { name: "Stall them", kind: "self", cd: 2, soften: 1, blurb: "Every enemy hits 1 softer this round." },
  wrench: { name: "Wrench", kind: "foe", type: "steel", dmg: function () { return [3, 5]; }, blurb: "Twenty years of stuck valves." },
  seam:   { name: "Find the seam", kind: "foe", cd: 1, seam: 2, blurb: "Opens two seams. She reads machines." },
  ground: { name: "Ground it", kind: "self", cd: 2, grounded: 1, blurb: "Electric hits do nothing this round.", card: "Nothing electric can hurt your side this round." },
  breach: { name: "Breach", kind: "foe", type: "steel", dmg: function () { return [1, 2]; }, mark: 1, blurb: "Everyone after him hits 2 harder.", card: "A small hit. Everyone after him hits 2 harder." },
  clause: { name: "Fine print", kind: "foe", cd: 1, stop: 1, only: "helix", blurb: "A Helix unit stops to check its orders." },
  waiver: { name: "Waiver", kind: "self", cd: 3, waiver: 1, price: 30, blurb: "Your side takes half. Costs you 30.", card: "Everyone on your side takes half this round. Costs you 30." },
  baton:  { name: "Baton", kind: "foe", type: "volt", dmg: function () { return [3, 5]; }, blurb: "Regulation. Excessive. Both." },
  cell:   { name: "On hold", kind: "foe", cd: 2, stop: 2, blurb: "It loses this move and the next." },
  recover:{ name: "Recover", kind: "downed", cd: 1, liftTo: 0.5, blurb: "Anyone who is down comes back at half." }
};
/* run-limited class abilities (S.ability charges) */
var ABILITY = {
  ghostjacker: { id: "blackout", name: "Blackout", blurb: "Every light dies. No enemy moves this round, and your side's next hits land clean." },
  ronin:       { id: "overdrive", name: "Overdrive", blurb: "Your next hit lands for 12 more." },
  shaman:      { id: "commune", name: "Commune", blurb: "She leans in. All seven ticks light at once." },
  fixer:       { id: "favor", name: "Favor", blurb: "Somebody in a high window owes you. 4 + REP to one enemy, and 80 creds." }
};

/* ============================================================
   WHO CAN STAND WITH YOU
   ============================================================ */
var CLASS_KIT = {
  ghostjacker: { skills: ["spike", "jam"], base: [2, 4] },
  ronin:       { skills: ["cleave", "front"], base: [4, 6] },
  shaman:      { skills: ["hum", "tide"], base: [2, 4] },
  fixer:       { skills: ["point", "buyout"], base: [2, 4] },
  drifter:     { skills: [], base: [3, 5] }
};
var PET_KIT = {
  rat:   { name: "Rusty", hp: 8, skills: ["nip", "chew"] },
  cat:   { name: "Wisp", hp: 7, skills: ["scratch", "flicker"] },
  hound: { name: "Biscuit", hp: 11, skills: ["bite", "body"] },
  crow:  { name: "Murmur", hp: 7, skills: ["peck", "eyes"] }
};
var CREW_KIT = {
  pilar:   { name: "Pilar", hp: 11, skills: ["blade", "patch", "boats"] },
  marrow:  { name: "Marrow", hp: 10, skills: ["settle", "paper", "stall"] },
  del:     { name: "Del Rocha", hp: 13, skills: ["wrench", "seam", "ground"] },
  liaison: { name: "Ellis Vane", hp: 9, skills: ["breach", "clause", "waiver"] },
  voss:    { name: "Voss", hp: 13, skills: ["baton", "recover", "cell"] }
};

/* ============================================================
   WHO COMES FOR YOU. Moves are declared before they happen.
     hit    one target        all   everyone
     mark   next hits +2      keep  target loses its next action
     hush   no skills next    brace guards itself and one other
     wind   does nothing now, `then` move next round (big, seen early)
     quiet  pushes her back (ticks)
   ============================================================ */
var FOES = {
  hound:  { name: "Helix Hound", hp: 8, weak: "volt", seams: 2, human: 1, wired: 1, helix: 1, fig: "hound",
            moves: [{ id: "baton", name: "Baton", k: "hit", dmg: [2, 4], type: "volt", w: 5 }, { id: "tackle", name: "Tackle", k: "keep", dmg: [1, 2], type: "steel", w: 2, cd: 3 }, { id: "charge", name: "Charging", k: "wind", w: 2, cd: 3, then: { id: "full", name: "Full charge", k: "hit", dmg: [5, 7], type: "volt" } }], loot: ["cell_baton"] },
  coat:   { name: "Pale Coat", hp: 11, weak: "steel", seams: 2, human: 1, helix: 1, wired: 1, fig: "coat",
            moves: [{ id: "baton", name: "Baton", k: "hit", dmg: [2, 4], type: "volt", w: 4 }, { id: "sedate", name: "Sedate", k: "hush", dmg: [2, 2], type: "steel", w: 3, cd: 2 }, { id: "umbrella", name: "Umbrella", k: "brace", w: 1, cd: 2 }], loot: ["badge"] },
  drone:  { name: "Hunter Drone", hp: 7, weak: "steel", seams: 1, wired: 1, helix: 1, fly: 1, fig: "drone",
            moves: [{ id: "needle", name: "Needle", k: "hit", dmg: [2, 4], type: "volt", w: 4 }, { id: "tag", name: "Tag", k: "mark", w: 2, cd: 2 }], loot: ["lens"] },
  frame:  { name: "Retrieval Frame", hp: 20, weak: "volt", seams: 3, armor: 1, wired: 1, helix: 1, fig: "frame",
            moves: [{ id: "haul", name: "Haul", k: "hit", dmg: [3, 5], type: "steel", w: 3 }, { id: "keep", name: "Keep", k: "keep", dmg: [2, 3], type: "steel", w: 2, cd: 3 }, { id: "press", name: "Pressurizing", k: "wind", w: 4, cd: 3, then: { id: "crush", name: "Crush", k: "hit", dmg: [8, 10], type: "steel" } }], loot: ["servo"] },
  lead:   { name: "Retrieval Lead", hp: 17, weak: "steel", seams: 2, human: 1, wired: 1, helix: 1, fig: "lead",
            moves: [{ id: "baton", name: "Baton", k: "hit", dmg: [3, 5], type: "volt", w: 4 }, { id: "itemize", name: "Itemize", k: "mark", bill: 15, w: 2, cd: 2 }, { id: "sweep", name: "Sweep", k: "all", dmg: [2, 3], type: "volt", w: 3, cd: 2 }], loot: ["cell_baton", "badge"] },
  guard:  { name: "Chapel Guard", hp: 16, weak: "hum", seams: 2, armor: 1, human: 1, wired: 1, helix: 1, fig: "guard",
            moves: [{ id: "crook", name: "Crook", k: "hit", dmg: [3, 4], type: "steel", w: 4 }, { id: "raise", name: "Raising the crook", k: "wind", w: 2, cd: 3, then: { id: "bring", name: "Bring it down", k: "hit", dmg: [6, 8], type: "steel" } }, { id: "chime", name: "Polite chime", k: "quiet", drop: 3, dmg: [1, 2], type: "hum", w: 2, cd: 2 }, { id: "ward", name: "Close ranks", k: "brace", w: 1, cd: 3 }], loot: ["badge"] },
  line:   { name: "Live Line", hp: 10, weak: "steel", seams: 1, fig: "line", volt: 1,
            moves: [{ id: "lash", name: "Lash", k: "hit", dmg: [3, 5], type: "volt", w: 4 }, { id: "arc", name: "Arc", k: "all", dmg: [2, 3], type: "volt", w: 2, cd: 2 }], loot: ["copper"] },
  hopper: { name: "Hopper", hp: 26, weak: "hum", seams: 3, armor: 1, wired: 1, helix: 1, fly: 1, fig: "hopper",
            moves: [{ id: "rotor", name: "Rotor wash", k: "all", dmg: [2, 3], type: "steel", w: 3, cd: 1 }, { id: "light", name: "Searchlight", k: "mark", all: 1, w: 2, cd: 3 }, { id: "dive", name: "Coming around", k: "wind", w: 2, cd: 3, then: { id: "strafe", name: "Strafe", k: "all", dmg: [4, 6], type: "steel" } }], loot: ["servo", "lens"] }
};

/* ============================================================
   FIGHTS, by story node id. `slots` = how many come at you at once;
   the rest wait their turn. `fiber` = ticks she gains per round here.
   `mods(S)` lets earlier choices change who shows up.
   ============================================================ */
var FIGHTS = {
  ch1_fight_lamp: { name: "Something Polite", line: "It puts out a needle and says thank you.", foes: ["drone"], slots: 1, fiber: 1, built: 0.5, ch: "ch1" },
  combat_hounds: { name: "Helix Hounds", line: "Four of them. Two come in. Two hold the ends of the street.", foes: ["hound", "hound", "hound", "hound"], slots: 2, fiber: 1, built: 1.4, ch: "ch1" },
  ch2_fight_tail: { name: "Two Pale Coats", line: "They are not running. They are closing.", foes: ["coat", "coat"], slots: 2, fiber: 1, built: 1.05, ch: "ch2" },
  ch2_fight_splice: { name: "The Sensor Net", line: "The tape on the grate was a tripwire. Two lenses drop through the rain.", foes: ["drone", "drone", "coat"], slots: 3, fiber: 2, built: 0.8, ch: "ch2" },
  ch2_fight_tunnel: { name: "The Market-Side Ladder", line: "One ladder. One frame at the bottom of it. Two coats behind.", foes: ["frame", "coat", "coat"], slots: 2, fiber: 2, built: 1.5, ch: "ch2" },
  ch3_fight_chapel: { name: "The Kindness Wing", line: "Two guards. They are better at standing between things than he is.", foes: ["guard", "guard"], slots: 2, fiber: 1, built: 1.1, ch: "ch3" },
  ch3_combat: { name: "Helix Retrieval", line: "Birds on the stair. They did not come to talk.", foes: ["lead", "frame", "drone"], slots: 3, fiber: 2, built: 1.4, ch: "ch3" },
  ch4_fight_road: { name: "The Service Road", line: "Hounds on the service road, right on schedule.", foes: ["hound", "hound", "lead", "hound"], slots: 3, fiber: 1, built: 1.75, ch: "ch4" },
  ch4_fight_lines: { name: "The Fiber Drowning", line: "Three live lines in black water. Cut them before the junction goes under.", foes: ["line", "line", "line"], slots: 3, fiber: 3, built: 1.15, ch: "ch4" },
  ch4_fight_frames: { name: "Retrieval, Landed", line: "The storm is cover for them. They said so.", foes: ["frame", "lead", "hound", "hound", "hopper"], slots: 3, fiber: 2, built: 2.2, ch: "ch4",
    mods: function (f, S) {
      var g = (S && S.flags) || {}, notes = [];
      if (g.voss_bribed) { f.foes = f.foes.filter(function (x) { return x !== "hound"; }); notes.push("Voss kept his blind hour. No hounds."); }
      if (g.june_favor_called) { f.boats = 1; notes.push("June's boats are on the water with you."); }
      if (g.clinic_evacuated) { f.ticks = 1; notes.push("The clinic radio is still on. She can hear this."); }
      f.notes = notes;
    } }
};

/* ============================================================
   WHAT SHE ASKS FOR. Phosphor-calm, no contractions, never an order.
   Every one costs something real. `can` decides if it makes sense now.
   ============================================================ */
var ASKS = [
  { id: "walk", lines: ["THE ONE ON THE LEFT HAS NOT SLEPT.", "I KNOW HIS NAME. HE IS AFRAID.", "LET HIM GO HOME."],
    yes: "Let him walk.", cost: "You lose what he was carrying.", no: "Not while he is holding that.",
    can: function (B) { return living(B, "foe").filter(function (f) { return f.human && !f.spared; }).length >= 2; },
    run: function (B, ev) { var f = living(B, "foe").filter(function (x) { return x.human; }).sort(function (a, b) { return b.hp - a.hp; })[0]; if (!f) return; f.left = true; f.hp = 0; f.spared = true; B.spared = (B.spared || 0) + 1; ev.push({ t: "leave", who: f.id, text: f.name + " lowers the baton and goes home." }); living(B, "foe").forEach(function (x) { x.st.soft = 1; }); ev.push({ t: "note", text: "The others hit softer. They heard the name too." }); } },
  { id: "land", lines: ["LET THE NEXT ONE LAND.", "I CAN HEAR THEM THROUGH IT."],
    yes: "Let it land.", cost: "3 VIT, and no guard will help.", no: "I am not taking that hit.",
    can: function (B) { var y = unit(B, "you"); return y && !y.down && y.hp > 4; },
    run: function (B, ev) { var y = unit(B, "you"); wound(B, y, 3, ev, "volt"); living(B, "foe").forEach(function (f) { stop(B, f, 1, ev, true); }); ev.push({ t: "note", text: "Every one of them stops. She is in their ears." }); } },
  { id: "copper", lines: ["CREDS ARE PLASTIC AND COPPER.", "MAY I USE THE COPPER?"],
    yes: "Use it.", cost: "50 CRD, melted.", no: "I need to eat this week.",
    can: function (B) { return B.purse.crd >= 50; },
    run: function (B, ev) { spend(B, 50, ev); living(B, "foe").slice().forEach(function (f) { hit(B, unit(B, "you"), f, [3, 4], "hum", ev, { her: 1 }); }); } },
  { id: "still", lines: ["STAND STILL FOR ONE BREATH.", "TRUST ME WITH THE DARK."],
    yes: "Everyone hold still.", cost: "Your side gives up this turn.", no: "We keep moving.",
    can: function (B) { return B.phase === "party" && living(B, "party").some(function (u) { return ready(B, u); }); },
    run: function (B, ev) { living(B, "party").forEach(function (u) { u.acted = true; u.st.evade = 2; }); living(B, "foe").forEach(function (f) { f.st.open = 2; f.seams = 0; }); B.endNow = true; ev.push({ t: "dark" }, { t: "note", text: "Nothing they do can find you. When the light comes back, every seam is open." }); } },
  { id: "hold", lines: ["I CAN HOLD YOU UP.", "IT WILL COST YOU LATER.", "I DO NOT KNOW HOW MUCH."],
    yes: "Hold me up.", cost: "2 off your max VIT until you rest.", no: "I will stand on my own.",
    can: function (B) { var y = unit(B, "you"); return y && !y.down && y.hp * 5 <= y.max * 2 && y.max > 6; },
    run: function (B, ev) { var y = unit(B, "you"); y.max -= 2; B.strain = (B.strain || 0) + 2; y.hp = y.max; ev.push({ t: "heal", who: "you", n: "FULL" }); } },
  { id: "mouth", named: 1, lines: ["LEND ME YOUR MOUTH.", "ONE WORD."],
    yes: "Take it.", cost: "You cannot use skills for two turns.", no: "It is mine right now.",
    can: function (B) { return B.named && living(B, "foe").some(function (f) { return f.wired; }); },
    run: function (B, ev) { var y = unit(B, "you"); y.st.hush = 2; living(B, "foe").forEach(function (f) { if (f.wired) { f.st.mark = 2; stop(B, f, 1, ev, true); } }); ev.push({ t: "note", text: "Your voice, not your word. Everything wired in front of you kneels." }); } }
];

/* ---------- lookups ---------- */
function unit(B, id) { for (var i = 0; i < B.units.length; i++) if (B.units[i].id === id) return B.units[i]; return null; }
function living(B, side) { return B.units.filter(function (u) { return u.side === side && !u.down && !u.left && u.hp > 0 && !u.waiting; }); }
function ready(B, u) { return !!u && u.side === "party" && !u.down && !u.acted && !u.st.kept; }
function typeOf(u, s) { return s.typeOf ? s.typeOf(u) : s.type; }

/* ============================================================
   START A FIGHT
   opts: {S, node, guest[], seed, attune, named}
   S is the game state; only read here. Results come back in B.purse/B.over.
   ============================================================ */
function start(opts) {
  var S = opts.S, f = FIGHTS[opts.node] || { name: opts.name || "Contact", line: "Contact. Your move.", foes: opts.foes || ["hound", "hound"], slots: 2, fiber: 0, ch: "ch1" };
  f = { name: f.name, line: f.line, foes: f.foes.slice(), slots: f.slots, fiber: f.fiber, ch: f.ch, mods: f.mods, built: f.built || 1.6 };
  if (f.mods) f.mods(f, S);
  /* a fight knows how many people you brought: it bends toward them, never all the way */
  var strength = 1 + (S.pet && PET_KIT[S.pet] ? 0.6 : 0) + 0.85 * Math.min(3, (opts.guests || []).length);
  var mul = Math.max(0.5, Math.min(1.8, 0.2 + 0.8 * strength / f.built)), bite = strength / f.built >= 1.25 ? 1 : 0;
  if (strength < 1.3) { f.slots = f.foes.length > 3 ? 1 : 2; mul *= 0.85; if (f.foes.length > 4) f.foes.splice(f.foes.indexOf("hound"), 1); } /* alone, you get them in a doorway, one at a time */
  else if (strength >= 2.8) f.slots = Math.min(4, f.slots + 1);
  var kit = CLASS_KIT[S.cls] || CLASS_KIT.drifter, gear = opts.gear || {};
  var B = { node: opts.node, name: f.name, line: f.line, notes: f.notes || [], ch: f.ch, fiber: f.fiber || 0, boats: f.boats || 0, slots: f.slots || 3,
    round: 0, phase: "party", ticks: Math.min(6, Math.min(3, S.attune || 0) + (gear.ticks || 0) + (f.ticks || 0) + (S.pet === "crow" ? 1 : 0)),
    attune: S.attune || 0, named: !!opts.named, sees: !!gear.sees || (S.attune || 0) >= 2, asked: {}, ask: null, units: [], over: null,
    cheat: S.pet === "cat" && !((S.flags || {}).catUsed), purse: { crd: S.crd || 0, start: S.crd || 0 }, rep: S.rep || 0, ability: S.ability || 0, cls: S.cls, freeRun: !!gear.freeRun, spent: [], loot: [], bite: bite, rng: makeRng(opts.seed || (Date.now() & 0x7fffffff)) };
  var wpn = gear.weapon || { name: "Fists", dmg: kit.base, type: "steel" };
  if (gear.weapon && S.cls === "ronin") wpn = { name: wpn.name, type: wpn.type, pierce: wpn.pierce, dmg: [wpn.dmg[0] + 2, wpn.dmg[1] + 2] };
  B.units.push(mk({ id: "you", side: "party", key: S.cls, name: opts.you || "You", hp: Math.max(1, S.vit), max: S.maxvit, tec: S.tec || 0, weapon: wpn, soak: gear.soak || 0, voltSoak: gear.voltSoak || 0, grit: gear.grit || 0, skills: ["strike"].concat(kit.skills, ["guard"]) }));
  if (gear.evade) unit(B, "you").st.evade = 1;
  var pet = S.pet && PET_KIT[S.pet];
  if (pet) { var pu = mk({ id: "pet", side: "party", key: S.pet, pet: 1, name: pet.name, hp: pet.hp + (gear.petHp || 0), max: pet.hp + (gear.petHp || 0), hitUp: gear.petHit || 0, quick: gear.petQuick || 0, skills: pet.skills.concat(["guard"]) }); B.units.push(pu); }
  (opts.guests || []).slice(0, 3).forEach(function (id) {
    var c = CREW_KIT[id]; if (!c) return; var max = c.hp + (gear.crewHp || 0), hurt = S.hurt && S.hurt[id];
    B.units.push(mk({ id: id, side: "party", key: id, crew: 1, name: c.name, hp: hurt ? Math.ceil(max * 0.6) : max, max: max, skills: c.skills.concat(["guard"]) }));
  });
  f.foes.forEach(function (k, i) { var d = FOES[k], hp = Math.max(3, Math.round(d.hp * mul)); B.units.push(mk({ id: "f" + i, side: "foe", key: k, fig: d.fig, name: d.name, hp: hp, max: hp, weak: d.weak, seams: d.seams, seamsMax: d.seams, armor: d.armor || 0, human: d.human, wired: d.wired, helix: d.helix, fly: d.fly, volt: d.volt, moves: d.moves, lootTable: d.loot, waiting: i >= B.slots })); });
  nameTwins(B);
  if (gear.soft1) B.units.forEach(function (u) { if (u.side === "foe" && !u.waiting) u.st.soft = 1; });
  nextRound(B, []);
  return B;
}
function mk(u) { u.st = {}; u.cd = {}; u.acted = false; u.down = false; return u; }
function nameTwins(B) { var n = {}; B.units.forEach(function (u) { if (u.side === "foe") (n[u.name] = n[u.name] || []).push(u); }); Object.keys(n).forEach(function (k) { if (n[k].length > 1) n[k].forEach(function (u, i) { u.tag = String.fromCharCode(65 + i); }); }); }

/* ============================================================
   THE ROUND
   ============================================================ */
function nextRound(B, ev) {
  B.round++; B.phase = "party"; B.endNow = false;
  B.units.forEach(function (u) {
    if (u.side === "party") {
      u.acted = false; u.guard = false; u.taunt = false; u.cover = null; u.softBy = 0; u.grounded = false; u.half = false;
      for (var k in u.cd) if (u.cd[k] > 0) u.cd[k]--;
    }
  });
  /* whoever was waiting steps in */
  var here = living(B, "foe").length;
  B.units.forEach(function (u) { if (u.side === "foe" && u.waiting && here < B.slots) { u.waiting = false; u.fresh = true; here++; if (B.round > 1) { u.arriving = here > 1 ? 1 : 0; ev.push({ t: "arrive", who: u.id, text: label(u) + " steps in." }); } } });
  living(B, "foe").forEach(function (f) { f.intent = choose(B, f); if (f.arriving) { f.arriving = 0; f.intent = { k: "none", name: "Stepping in" }; } });
  if (B.round > 1) addTicks(B, B.fiber, ev);
  return ev;
}
function label(u) { return u.name + (u.tag ? " " + u.tag : ""); }

/* enemies pick a move and a target, and say so */
function choose(B, f) {
  if (f.st.stopped > 0) { f.st.stopped--; return { k: "none", name: "Off balance" }; }
  if (f.st.open > 0) return { k: "none", name: "Split open" };
  if (f.wound) { var w = f.wound; f.wound = null; return aim(B, f, w); }
  for (var k in f.cd) if (f.cd[k] > 0) f.cd[k]--;
  var pool = [], allies = living(B, "foe").length;
  f.moves.forEach(function (m) {
    if (f.cd[m.id] > 0) return;
    if (m.k === "brace" && allies < 2) return;
    if (m.k === "quiet" && B.ticks < 3) return;
    if (B.round === 1 && (m.k === "wind" || m.k === "keep" || m.k === "all")) return; /* round one teaches */
    for (var i = 0; i < m.w; i++) pool.push(m);
  });
  var mv = pick(B, pool.length ? pool : [f.moves[0]]);
  if (mv.cd) f.cd[mv.id] = mv.cd;
  return aim(B, f, mv);
}
function aim(B, f, mv) {
  var t = { id: mv.id, k: mv.k, name: mv.name, type: mv.type, bill: mv.bill, all: mv.all, drop: mv.drop, then: mv.then };
  if (mv.dmg) { t.lo = mv.dmg[0] + (mv.k === "all" ? 0 : B.bite || 0); t.hi = mv.dmg[1] + (B.bite || 0); t.roll = between(B, t.lo, t.hi); }
  if (mv.k === "hit" || mv.k === "mark" && !mv.all || mv.k === "keep" || mv.k === "hush" || mv.k === "quiet" || mv.k === "wind") t.to = target(B, mv);
  return t;
}
/* they split their attention; they never all pile on you in the same breath */
function target(B, mv) {
  var p = living(B, "party"); if (!p.length) return "you";
  var load = {}; living(B, "foe").forEach(function (f) { if (f.intent && f.intent.to) load[f.intent.to] = (load[f.intent.to] || 0) + 1; });
  var pool = [];
  p.forEach(function (u) { var w = u.id === "you" ? 4 : u.pet ? 2 : 3; w -= 2 * (load[u.id] || 0); if ((mv.k === "keep" || mv.k === "hush") && (u.st.kept || u.st.hush)) w = 0; for (var i = 0; i < Math.max(1, w); i++) pool.push(u.id); });
  return pick(B, pool);
}

/* ============================================================
   YOUR MOVE
   act(B, who, skill, target) -> events. Returns null if not allowed.
   ============================================================ */
function can(B, u, sid, tid) {
  if (B.phase !== "party" || B.over || B.ask || !ready(B, u)) return false;
  var s = SK[sid]; if (!s) return false;
  if (sid !== "lift" && u.skills.indexOf(sid) < 0) return false;
  if (sid === "lift" && (u.pet || u.id === "you" && false)) return false;
  if (u.cd[sid] > 0) return false;
  if (u.st.hush && sid !== "guard" && sid !== "lift" && u.skills.indexOf(sid) !== 0) return false;
  if (s.price && B.purse.crd < s.price) return false;
  if (s.kind === "downed") { if (!B.units.some(function (x) { return x.side === "party" && x.down; })) return false; }
  if (tid) {
    var t = unit(B, tid); if (!t || t.left || t.waiting) return false;
    if (s.kind === "foe" && (t.side !== "foe" || t.hp <= 0)) return false;
    if (s.kind === "ally" && (t.side !== "party" || t.down)) return false;
    if (s.kind === "downed" && !(t.side === "party" && t.down)) return false;
    if (s.notSelf && tid === u.id) return false;
    if (s.only && !t[s.only]) return false;
    if (s.buy && B.purse.crd < buyPrice(B, t)) return false;
  } else if (s.kind === "foe" && s.only) { if (!living(B, "foe").some(function (f) { return f[s.only]; })) return false; }
  else if (s.notSelf && living(B, "party").length < 2) return false;
  return true;
}
function buyPrice(B, t) { return Math.max(10, t.hp * 8 - B.rep * 4); }

function act(B, uid, sid, tid) {
  var u = unit(B, uid), s = SK[sid];
  if (!u || !s || !can(B, u, sid, tid)) return null;
  var ev = [], t = tid ? unit(B, tid) : null;
  u.acted = true;
  if (s.cd) u.cd[sid] = s.cd + 1 - (u.quick && u.skills.indexOf(sid) === 1 ? 1 : 0);
  ev.push({ t: "act", who: uid, skill: sid, name: s.name, to: tid || null, type: typeOf(u, s) });
  if (s.price) spend(B, s.price, ev);
  if (sid === "guard") { u.guard = true; ev.push({ t: "guard", who: uid }); if (uid === "you") addTicks(B, 1, ev); }
  if (s.taunt) { u.taunt = true; ev.push({ t: "taunt", who: uid }); }
  if (s.soften) { living(B, "foe").forEach(function (f) { f.st.soft = Math.max(1, f.st.soft || 0); }); ev.push({ t: "note", text: "They hesitate. Every hit lands 1 softer." }); }
  if (s.grounded) { living(B, "party").forEach(function (p) { p.grounded = true; }); ev.push({ t: "grounded" }); }
  if (s.waiver) { living(B, "party").forEach(function (p) { p.half = true; }); ev.push({ t: "note", text: "Signed. Everyone on your side takes half." }); }
  if (s.kind === "downed") { t.down = false; t.hp = s.liftTo ? Math.ceil(t.max * s.liftTo) : 3; t.acted = true; t.st = {}; ev.push({ t: "up", who: t.id, n: t.hp }); }
  if (s.heal && t) heal(B, t, between(B, s.heal[0], s.heal[1]), ev);
  if (s.cleanse && t) { t.st.mark = 0; t.st.hush = 0; if (t.st.kept) { t.st.kept = 0; } ev.push({ t: "cleanse", who: t.id }); }
  if (s.clean && t) { t.st.clean = 1; ev.push({ t: "ready", who: t.id, text: t.name + " sees the spot." }); }
  if (s.evade && t) { t.st.evade = 1; ev.push({ t: "evade", who: t.id }); }
  if (s.cover && t) { t.cover = uid; ev.push({ t: "cover", who: uid, for: t.id }); }
  if (s.buy && t) { spend(B, buyPrice(B, t), ev); t.left = true; t.hp = 0; B.spared = (B.spared || 0) + 1; ev.push({ t: "leave", who: t.id, text: label(t) + " counts it, nods, and goes home." }); }
  if (s.dmg) {
    var d = s.dmg(u), ty = typeOf(u, s);
    if (u.hitUp) d = [d[0] + u.hitUp, d[1] + u.hitUp];
    if (s.kind === "foes") living(B, "foe").slice().forEach(function (f) { hit(B, u, f, d, ty, ev, {}); });
    else if (t) {
      var beside = s.splash ? neighbors(B, t) : [];
      hit(B, u, t, d, ty, ev, { pierce: sid === "strike" && u.weapon && u.weapon.pierce });
      beside.forEach(function (f) { if (f.hp > 0) hit(B, u, f, [s.splash, s.splash], ty, ev, { flat: 1 }); });
      if (s.mark && t.hp > 0) { t.st.mark = 1; ev.push({ t: "mark", who: t.id }); }
      if (s.skim) { var c = between(B, s.skim[0], s.skim[1]); B.purse.crd += c; ev.push({ t: "creds", n: c, text: u.name + " comes back with " + c + " creds." }); }
    }
  }
  if (s.seam && t && t.hp > 0) openSeam(B, t, s.seam, ev);
  if (s.stop && t && t.hp > 0) stop(B, t, s.stop, ev);
  if (s.tick) addTicks(B, s.tick, ev);
  if ((typeOf(u, s) === "volt" || typeOf(u, s) === "hum") && s.dmg) addTicks(B, 1, ev);
  settle(B, ev);
  return ev;
}
function neighbors(B, t) { var l = living(B, "foe"), i = l.indexOf(t); return [l[i - 1], l[i + 1]].filter(Boolean); }

/* class ability (spends a run charge; the caller keeps S.ability in step with B.ability) */
function useAbility(B, tid) {
  var a = ABILITY[B.cls], u = unit(B, "you");
  if (!a || B.ability <= 0 || B.phase !== "party" || B.over || B.ask || !u || u.down || u.st.kept) return null;
  if (a.id === "favor" && !(tid && unit(B, tid) && unit(B, tid).hp > 0)) return null;
  if (a.id === "overdrive" && u.st.over) return null;
  if (a.id === "commune" && B.ticks >= 7) return null;
  var ev = [{ t: "ability", id: a.id, name: a.name, to: tid || null }]; B.ability--;
  if (a.id === "blackout") { ev.push({ t: "dark" }); living(B, "foe").forEach(function (f) { stop(B, f, 1, ev, true); }); living(B, "party").forEach(function (p) { p.st.clean = 1; }); ev.push({ t: "note", text: "Every light on the block dies. Nobody can see you. You can see them." }); B.dark = true; }
  if (a.id === "overdrive") { u.st.over = 12; ev.push({ t: "ready", who: "you", text: "The frame runs hot. Your next hit lands for 12 more." }); }
  if (a.id === "commune") { addTicks(B, 7, ev); }
  if (a.id === "favor") { var t = unit(B, tid); B.purse.crd += 80; ev.push({ t: "creds", n: 80, text: "A debt, paid from a high window. 80 creds." }); wound(B, t, 4 + B.rep, ev, "steel"); }
  settle(B, ev);
  return ev;
}

/* things out of your pockets. Costs the user their move. fx comes from the item registry */
function useItem(B, uid, item, tid) {
  var u = unit(B, uid); if (!u || u.pet || !ready(B, u) || B.phase !== "party" || B.ask || B.over) return null;
  var fx = item.battle; if (!fx) return null; var t = unit(B, tid || uid), ev = [{ t: "item", who: uid, id: item.id, name: item.name, to: tid || uid }];
  if (fx.lift && t.down) { t.down = false; t.hp = Math.ceil(t.max * fx.lift); t.acted = true; t.st = {}; ev.push({ t: "up", who: t.id, n: t.hp }); }
  else if (t.down) return null;
  else if (fx.heal) heal(B, t, fx.heal === "full" ? t.max : fx.heal, ev);
  if (fx.cleanse) { t.st.mark = 0; t.st.hush = 0; t.st.kept = 0; ev.push({ t: "cleanse", who: t.id }); }
  if (fx.clean) { t.st.clean = 1; ev.push({ t: "ready", who: t.id, text: t.name + " is extremely awake." }); }
  if (fx.all) { living(B, "foe").slice().forEach(function (f) { hit(B, u, f, fx.all, fx.type, ev, {}); }); addTicks(B, 1, ev); }
  if (fx.one) { if (!tid || t.side !== "foe") return null; hit(B, u, t, [fx.one[0] + u.tec, fx.one[1] + u.tec], fx.type, ev, {}); addTicks(B, 1, ev); }
  u.acted = true; B.spent.push(item.id); settle(B, ev); return ev;
}

/* ---------- damage, both directions ---------- */
/* The command panel and the roll share every modifier. Previewing never spends a buff. */
function adjustedDamage(src, dst, n, type, weak, o) {
  if (src.st.over && !o.flat) n += src.st.over;
  if (src.grit && src.hp * 3 <= src.max && !o.flat) n += src.grit;
  if (weak) n += 1;
  if (dst.st.mark) n += 2;
  if (dst.volt && type === "volt") n = 0;
  if (dst.armor && type === "steel" && !dst.st.open && !o.pierce) n = Math.max(1, n - dst.armor);
  if (dst.braced) n = Math.max(1, Math.ceil(n / 2));
  if (dst.st.open) n = Math.ceil(n * 1.5);
  return n;
}
function forecast(src, dst, skill) {
  var d = skill.dmg(src), up = src.hitUp || 0, type = typeOf(src, skill);
  var opts = { pierce: skill === SK.strike && src.weapon && src.weapon.pierce };
  return [src.st.clean ? d[1] + 1 : d[0], d[1] + 1].map(function (base) {
    return adjustedDamage(src, dst, base + up, type, dst.weak === type, opts);
  });
}
function hit(B, src, dst, d, type, ev, o) {
  if (!dst || dst.hp <= 0 || dst.left) return;
  o = o || {};
  var die = o.flat ? 3 : between(B, 1, 6), clean = !o.flat && (die === 6 || src.st.clean);
  var n = o.flat ? d[0] : clean ? d[1] + 1 : between(B, d[0], d[1]), weak = dst.weak === type && !o.flat;
  if (src.st.clean && !o.flat) src.st.clean = 0;
  n = adjustedDamage(src, dst, n, type, weak, o);
  if (src.st.over && !o.flat) src.st.over = 0;
  dst.hp = Math.max(0, dst.hp - n);
  ev.push({ t: "hit", from: src.id, to: dst.id, n: n, type: type, clean: !!clean, weak: weak, her: !!o.her, hp: dst.hp, flat: !!o.flat });
  if (dst.hp <= 0) return fall(B, dst, ev);
  if ((weak || clean) && !o.flat) openSeam(B, dst, (weak ? 1 : 0) + (clean ? 1 : 0), ev);
}
function wound(B, dst, n, ev, type) { dst.hp = Math.max(0, dst.hp - n); ev.push({ t: "hit", from: null, to: dst.id, n: n, type: type || "steel", hp: dst.hp }); if (dst.hp <= 0) fall(B, dst, ev); }
function heal(B, u, n, ev) { var was = u.hp; u.hp = Math.min(u.max, u.hp + n); ev.push({ t: "heal", who: u.id, n: u.hp - was }); }
function openSeam(B, f, n, ev) {
  if (f.side !== "foe" || f.hp <= 0 || f.st.open) return;
  f.seams = Math.max(0, f.seams - n); ev.push({ t: "seam", who: f.id, left: f.seams });
  if (f.seams === 0) { f.st.open = 2; freeKept(B, f, ev); f.intent = { k: "none", name: "Split open" }; f.wound = null; ev.push({ t: "split", who: f.id, text: label(f) + " splits open." }); }
}
function stop(B, f, n, ev, quiet) {
  if (f.hp <= 0) return;
  if (n > 1) f.st.stopped = n - 1;
  f.intent = { k: "none", name: "Stopped" }; f.wound = null; freeKept(B, f, ev);
  ev.push({ t: "stop", who: f.id, text: quiet ? "" : label(f) + " loses its move." });
}
function freeKept(B, f, ev) { B.units.forEach(function (u) { if (u.st.kept && u.keptBy === f.id) { u.st.kept = 0; u.keptBy = null; ev.push({ t: "free", who: u.id, text: u.name + " is loose." }); } }); }
function fall(B, u, ev) {
  if (u.side === "foe") { u.intent = null; freeKept(B, u, ev); ev.push({ t: "fall", who: u.id, text: label(u) + " goes down." }); if (u.lootTable && B.rng() < 0.55) B.loot.push(pick(B, u.lootTable)); return; }
  if (u.id === "you" && B.cheat && !B.cheatUsed) { B.cheatUsed = true; u.hp = 1; ev.push({ t: "cheat", who: "you", text: "Wisp cheats the flatline. You are standing. She is not telling you how." }); return; }
  u.down = true; u.hp = 0; u.guard = false; u.downRound = B.round; u.hurt = true; ev.push({ t: "down", who: u.id, text: u.id === "you" ? "You go down." : u.name + " goes down." });
}
function spend(B, n, ev) { n = Math.min(n, B.purse.crd); B.purse.crd -= n; ev.push({ t: "creds", n: -n }); }
function addTicks(B, n, ev) {
  if (!n || B.over) return; var was = B.ticks; B.ticks = Math.max(0, Math.min(7, B.ticks + n));
  if (B.ticks !== was) ev.push({ t: "ticks", n: B.ticks });
  if (B.ticks >= 7 && !B.ask) B.askDue = true;
}

/* ---------- the ask ---------- */
function dueAsk(B) {
  if (!B.askDue || B.over || B.phase !== "party") return null;
  var you = unit(B, "you"); if (!you || you.down) return null;
  var pool = ASKS.filter(function (a) { return !B.asked[a.id] && a.can(B); });
  if (!pool.length) { pool = ASKS.filter(function (a) { return a.can(B); }); }
  if (!pool.length) { B.askDue = false; B.ticks = 4; return null; }
  var a = pool.filter(function (x) { return x.id === "hold"; })[0] || pick(B, pool);
  B.ask = a; B.askDue = false; B.asked[a.id] = 1; return a;
}
function answer(B, yes) {
  var a = B.ask, ev = []; if (!a) return ev; B.ask = null;
  if (yes) { B.ticks = 0; B.heard = (B.heard || 0) + 1; ev.push({ t: "heard", id: a.id }, { t: "ticks", n: 0 }); a.run(B, ev); }
  else { B.ticks = 3; B.declined = (B.declined || 0) + 1; ev.push({ t: "declined", id: a.id, text: "THAT IS ALLOWED." }, { t: "ticks", n: 3 }); }
  settle(B, ev); return ev;
}

/* ---------- are we done ---------- */
function settle(B, ev) {
  if (B.over) return;
  var foes = B.units.filter(function (u) { return u.side === "foe" && !u.left && u.hp > 0; });
  if (!foes.length) { B.over = "win"; B.phase = "over"; ev.push({ t: "over", how: "win" }); return; }
  if (!living(B, "foe").length) return; /* the rest step in next round */
  var you = unit(B, "you");
  if (you.down && !living(B, "party").some(function (u) { return u.crew; })) { B.over = "down"; B.phase = "over"; ev.push({ t: "over", how: "down" }); }
}
function partyDone(B) { return B.endNow || !living(B, "party").some(function (u) { return ready(B, u); }) || !living(B, "foe").length; }

/* ============================================================
   THEIR MOVE: they do what they said
   ============================================================ */
function foePhase(B) {
  var ev = []; if (B.over) return ev;
  B.phase = "foe"; ev.push({ t: "phase", who: "foe" });
  if (B.boats && B.round % 2 === 0) { ev.push({ t: "note", text: "June's boats rake the street." }); living(B, "foe").slice().forEach(function (f) { wound(B, f, 2, ev, "steel"); }); settle(B, ev); if (B.over) return ev; }
  living(B, "party").forEach(function (u) { if (u.st.kept) u.st.kept = 0; if (u.st.hush) u.st.hush--; });
  living(B, "foe").forEach(function (f) { f.braced = false; });
  var order = living(B, "foe");
  order.forEach(function (f) { if (f.intent && f.intent.k === "brace") { f.braced = true; living(B, "foe").filter(function (x) { return x !== f; }).sort(function (a, b) { return a.hp - b.hp; }).slice(0, 1).forEach(function (x) { x.braced = true; }); ev.push({ t: "brace", who: f.id, text: label(f) + " covers the other one." }); } });
  order.forEach(function (f) {
    if (B.over || f.hp <= 0 || f.left) return;
    var m = f.intent; if (!m || m.k === "none" || m.k === "brace") return;
    if (m.k === "wind") { f.wound = m.then; ev.push({ t: "wind", who: f.id, text: label(f) + ": " + m.then.name + ", next." }); return; }
    if (m.k === "mark") { (m.all ? living(B, "party") : [find(B, m.to)]).forEach(function (u) { if (!u) return; u.st.mark = 2; ev.push({ t: "mark", who: u.id }); }); if (m.bill) spend(B, m.bill, ev); return; }
    if (m.k === "all") { ev.push({ t: "foeact", who: f.id, name: m.name, all: 1, type: m.type }); living(B, "party").slice().forEach(function (u) { strikeParty(B, f, u, m, ev, true); }); settle(B, ev); return; }
    var u = find(B, m.to); if (!u) return;
    ev.push({ t: "foeact", who: f.id, name: m.name, to: u.id, type: m.type });
    var landed = strikeParty(B, f, u, m, ev, false);
    if (landed && !u.down) {
      if (m.k === "keep" && !u.guard) { u.st.kept = 1; u.keptBy = f.id; ev.push({ t: "kept", who: u.id, text: u.name + (u.id === "you" ? " are" : " is") + " held." }); }
      if (m.k === "hush") { u.st.hush = 1; ev.push({ t: "hush", who: u.id, text: u.name + ": no skills next turn." }); }
      if (m.k === "quiet") addTicks(B, -m.drop, ev);
    }
    settle(B, ev);
  });
  if (B.over) return ev;
  /* end of round: marks and openings wear off */
  B.units.forEach(function (u) {
    if (u.st.mark > 0) u.st.mark--; if (u.st.soft > 0) u.st.soft--;
    if (u.side === "foe" && u.st.open > 0) { u.st.open--; if (!u.st.open && u.hp > 0) u.seams = u.seamsMax; }
    if (u.side === "party" && u.st.evade === 2) u.st.evade = 0;
  });
  var you = unit(B, "you");
  if (you.down && you.downRound < B.round) { B.over = "down"; B.phase = "over"; ev.push({ t: "over", how: "down" }); return ev; }
  nextRound(B, ev);
  return ev;
}
function find(B, id) { var u = unit(B, id); if (u && !u.down && u.hp > 0) return u; var l = living(B, "party"); return l.length ? pick(B, l) : null; }
function strikeParty(B, f, u, m, ev, all) {
  var t = u;
  if (!all) {
    var wall = living(B, "party").filter(function (p) { return p.taunt; })[0];
    if (wall && wall !== u) { t = wall; ev.push({ t: "step", who: t.id, for: u.id }); }
    else if (u.cover) { var c = unit(B, u.cover); if (c && !c.down) { t = c; ev.push({ t: "step", who: c.id, for: u.id }); } }
  }
  if (t.st.evade) { if (t.st.evade === 1) t.st.evade = 0; ev.push({ t: "miss", to: t.id, from: f.id }); return false; }
  var n = m.roll != null ? (all ? between(B, m.lo, m.hi) : m.roll) : 1;
  if (t.st.mark) n += 2;
  if (f.st.soft) n -= 1;
  if (t.taunt) n -= 2;
  if (t.soak) n -= t.soak;
  if (m.type === "volt" && t.voltSoak) n -= t.voltSoak;
  if (t.guard || t.half) n = Math.floor(n / 2);
  n = Math.max(1, n);
  if (m.type === "volt" && t.grounded) n = 0;
  t.hp = Math.max(0, t.hp - n);
  ev.push({ t: "hurt", from: f.id, to: t.id, n: n, type: m.type, hp: t.hp, guarded: !!(t.guard || t.half) });
  if (t.taunt && !all && f.hp > 0 && t.hp > 0) { ev.push({ t: "answer", who: t.id }); hit(B, t, f, [2, 3], t.weapon ? t.weapon.type : "steel", ev, {}); }
  if (t.hp <= 0) fall(B, t, ev);
  return n > 0;
}

/* ---------- running: always works, never free ---------- */
function runPrice(B) {
  if (B.freeRun || B.dark) return { vit: 0, crd: 0, die: 0 };
  var die = between(B, 1, 6);
  return { die: die, vit: die >= 5 ? 2 : die >= 3 ? 1 : 0, crd: die <= 4 ? 10 * die + 10 : 0 };
}
function run(B) {
  if (B.over || B.phase !== "party") return null;
  var p = runPrice(B), ev = [], you = unit(B, "you");
  you.hp = Math.max(1, you.hp - p.vit); if (p.crd) spend(B, p.crd, ev);
  B.over = "fled"; B.phase = "over"; B.fledPrice = p; ev.push({ t: "fled", price: p }, { t: "over", how: "fled" }); return ev;
}

/* what is coming at whom, for the party cards */
function incoming(B) {
  var out = {}; if (B.phase !== "party") return out;
  living(B, "foe").forEach(function (f) {
    var m = f.intent; if (!m || m.lo == null || m.k === "none" || m.k === "wind") return;
    (m.k === "all" ? living(B, "party").map(function (u) { return u.id; }) : [m.to]).forEach(function (id) { var o = out[id] || (out[id] = { lo: 0, hi: 0, n: 0 }); var ex = B.sees && m.k !== "all"; o.lo += ex ? m.roll : m.lo; o.hi += ex ? m.roll : m.hi; o.n++; });
  });
  return out;
}

/* ============================================================
   SIZE IT UP. Plays the fight a few dozen times with a plain,
   sensible head and no supplies, and says how it usually goes.
   Used for the tag on a fight choice. sizeUp(opts, n) -> 0..1
   ============================================================ */
function dread(B, f) { var m = f.intent; if (!m) return 0; if (m.k === "wind") return 5; if (m.lo == null || m.k === "none") return 0; return (m.lo + m.hi) / 2 * (m.k === "all" ? 2.2 : 1) * (m.to === "you" ? 1.5 : 1); }
function auto(B) {
  var party = living(B, "party"), u = party.filter(function (x) { return ready(B, x) && x.id !== "you"; })[0] || party.filter(function (x) { return ready(B, x); })[0]; if (!u) return false;
  if (B.cls === "fixer" && ready(B, unit(B, "you")) && !unit(B, "you").down) u = unit(B, "you"); // a fixer sets the table first
  var foes = living(B, "foe").sort(function (a, b) { return dread(B, b) - dread(B, a); }), you = unit(B, "you"), inc = incoming(B).you, hit = inc ? (inc.lo + inc.hi) / 2 : 0, down = B.units.filter(function (x) { return x.side === "party" && x.down; })[0];
  var go = function (k, t) { return u.skills.indexOf(k) >= 0 || k === "lift" ? can(B, u, k, t) && act(B, u.id, k, t) : false; }, i, k, r;
  if (down && (go("recover", down.id) || (u.crew && down.id === "you" && go("lift", "you")))) return true;
  var weak = party.slice().sort(function (a, b) { return a.hp / a.max - b.hp / b.max; })[0]; if (weak.hp <= weak.max * .5 && (go("patch", weak.id) || go("tide", weak.id))) return true;
  for (k = ["cell", "jam", "clause", "eyes"], i = 0; i < 4; i++) if (dread(B, foes[0]) >= 3 && go(k[i], foes[0].id)) return true;
  if (u.id === "you" && B.cls === "fixer") { var sale = foes.filter(function (f) { return f.human && buyPrice(B, f) <= B.purse.crd * .6; }).sort(function (a, b) { return b.hp - a.hp; })[0]; if (sale && sale.hp >= 5 && go("buyout", sale.id)) return true; var mate = party.filter(function (x) { return x.id !== "you" && ready(B, x); })[0]; if (mate && hit < you.hp * .55 && go("point", mate.id)) return true; }
  if (hit >= you.hp * .55) { if (go("body", "you") || go("flicker", "you")) return true; if (u.id === "you" && foes[0].hp > 3 && go("guard")) return true; }
  if (foes.length > 1 && go("boats")) return true; if (foes[0].hp > 5 && !foes[0].st.open && (go("seam", foes[0].id) || go("chew", foes[0].id))) return true;
  var best = null; ["cleave", "spike", "hum", u.skills[0]].forEach(function (s) { if (u.skills.indexOf(s) < 0 || !SK[s] || !SK[s].dmg) return; foes.forEach(function (f) { if (!can(B, u, s, f.id)) return; var d = SK[s].dmg(u), v = (d[0] + d[1]) / 2 + (typeOf(u, SK[s]) === f.weak ? 2 : 0) + (f.st.open ? 2 : 0); if (v >= f.hp) v += 4; v += dread(B, f) * .25; if (!best || v > best.v) best = { v: v, s: s, f: f }; }); });
  if (best && act(B, u.id, best.s, best.f.id)) return true; if (!go("guard")) u.acted = true; return true;
}
function sizeUp(opts, n) {
  var won = 0; n = n || 24;
  for (var i = 0; i < n; i++) { var B = start(Object.assign({}, opts, { seed: 977 + i * 7919 })), g = 0; while (!B.over && g++ < 40) { var h = 0; while (!B.over && !partyDone(B) && h++ < 12) { if (dueAsk(B)) { answer(B, true); continue; } if (!auto(B)) break; } if (!B.over && dueAsk(B)) answer(B, true); if (!B.over) foePhase(B); } if (B.over === "win") won++; }
  return won / n;
}
root.NexusBattle = { forecast: forecast, sizeUp: sizeUp, auto: auto, VERSION: "1.0.0", SK: SK, ABILITY: ABILITY, FOES: FOES, FIGHTS: FIGHTS, ASKS: ASKS, CLASS_KIT: CLASS_KIT, PET_KIT: PET_KIT, CREW_KIT: CREW_KIT,
  start: start, act: act, can: can, ability: useAbility, item: useItem, foePhase: foePhase, partyDone: partyDone, dueAsk: dueAsk, answer: answer, run: run,
  unit: unit, living: living, ready: ready, label: label, incoming: incoming, buyPrice: buyPrice, typeOf: typeOf };
if (typeof module !== "undefined" && module.exports) module.exports = root.NexusBattle;
})(typeof window !== "undefined" ? window : globalThis);
