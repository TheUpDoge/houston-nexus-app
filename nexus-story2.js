/* HOUSTON NEXUS: companions, encounters and the road between. */
(function () {
"use strict";
var F = function () { return S.flags; };
var C = function (t, to, o) { return Object.assign({ t: t, to: to }, o || {}); };

/* ---------- walking with somebody ---------- */
window.walkWith = function (who) { S.walk = who; F()[who + "_walked"] = true; F()["met_" + who] = true; window.__joined = who; };
window.partWays = function () { var w = S.walk; S.walk = null; if (w) NXUI.left(w); };
/* rest: ribs, people, and whatever she spent holding you up */
window.restUp = function (msg) { if (F().strain) { S.maxvit += F().strain; F().strain = 0; } S.vit = S.maxvit; S.hurt = {}; toast(msg || "Rested. Full VIT, for everybody."); SFX.stim(); };
/* losing a fight after Chapter 1 costs you. It does not end you */
window.payForIt = function (crd) { S.vit = Math.max(1, Math.ceil(S.maxvit / 3)); var c = Math.min(S.crd, crd || 0); S.crd -= c; if (c) toast(c + " creds lighter."); };
function resume(id) { F().resume = id; }

/* ============================================================ CHAPTER 1 */
N.ch1_lamp = { t: "Something Polite", art: "tunnel", plate: "under", x: function () { return `You are forty steps from the stairs when the dark ahead of you gets a light in it.

One lens, one lamp, four small rotors, holding level over the rail like it has been told to wait its turn. Helix stencils its name on everything it owns. It has stenciled its name on this.

"This tunnel is being surveyed for your safety," it says, in a voice somebody was paid to record once. "Please remain where you are."

The lamp finds the warm place in your jacket and stops moving.`; },
  petLines: { rat: "Rusty is already on the cable above it, looking down, deciding which part is the good part.", cat: "Wisp watches it the way she watches moths.", hound: "Biscuit walks around in front of you and sits. Nobody asked him to.", crow: "Murmur hums one note at it from your shoulder. The lamp flinches.", none: "There is nobody down here to do this for you. That was the idea." },
  fx: function () { F().lamp_met = true; },
  c: [C("Put it in the water.", "ch1_fight_lamp", { fight: 1, cls: "go" }), C("Go under the platform until it gets bored. (-2 VIT)", "wards", { fx: function (s) { s.vit = Math.max(1, s.vit - 2); toast("The water under there is February. 2 VIT."); } }), C("Tell it the survey is finished.", "wards", { req: { tec: 4 }, fx: function () { toast("It thanks you for your patience and goes home."); } })] };
N.ch1_fight_lamp = { t: "Something Polite", x: `"Thank you for remaining where you are," it says, and puts out a needle.`,
  combat: { reward: { crd: 20 }, win: "wards", lose: "wards", flee: "wards", fx: function (s, r) { if (r.how === "down") { payForIt(0); toast("It took your picture and left. It did not even take the case."); } } } };
N.safe_pilar = { t: "Tape", img: "npc-pilar.jpg", imgcap: "a saints runner", x: `"Pilar." She says it around a strip of tape she is holding in her teeth. Saints knot at her throat, burn scars to both elbows, hands that do not hurry. She has not once looked at the case.

"When did you last eat sitting down?" she says.

You have to think about it. That turns out to be the wrong answer. She goes away and comes back with a bowl, and stands there until you sit.`,
  fx: function (s) { if (F().safe_pilar) return; F().safe_pilar = 1; F().met_pilar = true; s.vit = Math.min(s.maxvit, s.vit + 4); NexusItems.add(s, "boudin", 2); },
  c: [C("Eat all of it.", "safehouse"), C("Ask why Odette's people are being kind to you.", "safe_pilar2")] };
N.safe_pilar2 = { t: "Tape", img: "npc-pilar.jpg", imgcap: "pilar", x: `"Odette's people aren't," Pilar says. "I am."

She takes the bowl when it is empty and looks into it, like she is checking your work.`, c: [C("Back to the cots.", "safehouse")] };

/* ============================================================ CHAPTER 2: PILAR */
N.ch2_p_tail = { t: "A Hand on Your Collar", img: "npc-pilar.jpg", imgcap: "odette's runner", score: ["slab", "rain"], x: function () {
  return F().met_pilar ? `A hand closes on the back of your collar and takes you behind a pallet of rice sacks, and you know whose it is before you can see her. She smells like burn cream and coffee.

"What did I say," Pilar says, "about making me hear it from Odette."

She has half a kolache in her other hand and she is not smiling, which on her is a kind of smiling. She leans out past the tarp, looks, leans back.

"Two coats on you since the overpass. You walk like somebody counting puddles." The kolache goes into your hand. "Eat. Standing up, since that's apparently how you do it now. Then we turn around."`
  : `A hand closes on the back of your collar and takes you behind a pallet of rice sacks, so politely that it takes you a second to call it what it is.

"Don't thank me," she says. Saints knot at her throat. Burn scars to both elbows. Half a kolache in her other hand. "You've had two coats on you since the overpass. You walk like somebody counting puddles."

She leans out past the tarp, looks, leans back.

"Odette sent me to see which way you'd run. She didn't say what to do if you ran badly." She looks at you a second longer than the job needs, and puts the rest of the kolache in your hand. "When did you last eat sitting down? Never mind. Eat that standing up. Then we turn around."`; },
  fx: function () { F().pilar_found = true; },
  c: [C("Turn around with her.", "ch2_fight_tail", { fight: 1, who: "pilar", cls: "go", fx: function (s) { s.walk = "pilar"; } }),
      C("Pay the fish man to lose control of his fryer.", "ch2_p_after", { cost: { crd: 40 }, fx: function () { F().tail_how = "fryer"; } }),
      C("\"I work alone.\" Take the coats with you. (-3 VIT)", "ch2_p_alone", { fx: function (s) { s.vit = Math.max(1, s.vit - 3); } })] };
N.ch2_fight_tail = { t: "Two Pale Coats", x: `They come around the rice side by side with their umbrellas up, the way you would walk into a restaurant.

"Courier," says the one on the left. "We'd like to make this easy on the stall owners."

She wipes her fingers on a sack and takes out a knife that was made for rope.`,
  combat: { reward: { crd: 60 }, win: "ch2_p_after", lose: "ch2_p_after", flee: "ch2_p_after", fx: function (s, r) { F().tail_how = r.how === "win" && r.spared > 1 ? "spared" : r.how; if (r.how === "down") payForIt(40); } } };
N.ch2_p_after = { t: "Fresh Tape", img: "npc-pilar.jpg", imgcap: "pilar", score: ["slab", "rain"], x: function () {
  var met = F().safe_pilar || F().rom_pilar, how = {
    win: `The umbrellas are still open. She closes them, one and then the other, and leans them against the rice like somebody might come back for them.`,
    spared: `You can hear both coats for a while. Good shoes, going away fast on wet tile. "Well," she says. "Nobody told me you could just ask."`,
    down: `You come back to a fryer hissing, a tarp over you, and her kneeling on the tarp. "There you are," she says. There is new tape on your ribs and it is very tight. "They went through your jacket. They didn't go through it twice." She shows you the knife. Then, with some pride, an umbrella.`,
    fled: `You stop when she stops, four rows over, behind a stall that sells nothing but fans. She is laughing with no sound coming out. It looks like it hurts. "We left," she says, when she can, "like two people who forgot their wallet."`,
    fryer: `The fryer goes over. Forty creds of catfish and two pale coats meet in the middle of the alley, and for a while there is a lot of very polite language. She watches all of it with her chin on the tarp. "That," she says, "is the best thing I have ever seen a fish do."`
  }[F().tail_how] || "";
  return how + "\n\n" + (met ? `"Odette thinks I'm counting boats this morning," Pilar says. "I can count them from next to you."` : `"Pilar," she says, as if you had asked. "Odette's runner. Since about a minute ago, maybe also yours. Unless that's a problem."`) + `

She does not look at the green light in your jacket. Everybody looks at the green light. She looks at your hands, to see if they are shaking.`; },
  c: [C("\"Walk with me.\"", "__resume", { who: "pilar", cls: "go", fx: function () { walkWith("pilar"); } }),
      C("\"What does Odette want for this?\"", "ch2_p_odette"),
      C("\"Go home. This thing gets people followed.\"", "__resume", { fx: function (s) { s.walk = null; F().pilar_later = true; F().met_pilar = true; toast("\"I'll be at the cut,\" Pilar says. \"If you get tired of your own company.\""); } })] };
N.ch2_p_odette = { t: "Fresh Tape", img: "npc-pilar.jpg", imgcap: "pilar", score: ["slab", "rain"], x: `"Odette wants it said out loud. To everybody. Once." Pilar has plainly said this sentence many times, and says it well. Then she hears herself, and stops, and picks rice off her sleeve.

"You're about to ask what I want," she says. "Don't. Nobody's asked me before, so I haven't got anything ready. Give me until the next bend."`,
  fx: function () { F().pilar_asked = true; },
  c: [C("\"Until the next bend, then.\" Walk.", "__resume", { who: "pilar", cls: "go", fx: function () { walkWith("pilar"); } }),
      C("\"Then go and find out. Without me.\"", "__resume", { fx: function (s) { s.walk = null; F().pilar_later = true; F().met_pilar = true; toast("She nods like that was fair. It probably was."); } })] };
N.ch2_p_alone = { t: "One of the Fish", art: "rain", score: ["slab", "rain"], x: `You take the coats down three rows and over a fence. One of them has a baton and a good arm. You lose them at the fish auction by being, briefly, one of the fish.

When you look back she is still by the rice, with the other half of the kolache. She lifts it at you like a glass.`,
  fx: function () { F().pilar_later = true; F().met_pilar = true; }, c: [C("Keep moving.", "__resume")] };
N.ch2_p_again = { t: "Two Left", img: "npc-pilar.jpg", imgcap: "pilar", score: ["slab", "rain"], x: `Pilar is sitting on a pump housing with a paper sack going clear with grease. She has plainly been there a while.

"I'm not following you," she says. "You keep going where I'm sitting."

She holds out the sack without getting up. Boudin, still hot. "There's two left. One's mine."`,
  fx: function () { F().pilar_again = true; },
  c: [C("Sit down. Eat it. Then walk, the two of you.", "__resume", { who: "pilar", cls: "go", fx: function () { walkWith("pilar"); } }), C("Take the food. Leave the company.", "__resume", { fx: function (s) { NexusItems.add(s, "boudin"); toast("\"You're welcome,\" she says, to your back."); } })] };
N.ch2_p_leave = { t: "Getting There First", img: "npc-pilar.jpg", imgcap: "pilar", score: ["romance", "rain"], x: function () { return `Pilar stops where the tile ends and the street starts. She has walked next to you since the rice, and now she stands with her toes on the last row of it like it is the edge of a pool.

"It has a name," she says. "She. She has a name." She tries it without making any sound. "Odette's going to know by noon. If I don't tell her, somebody else will, and they'll tell it louder."` + (F().pilar_asked ? `

"You never did ask me again," she says. "At the bend. I'd got something ready, too."` : "") + `

She pulls the knot at her throat tight. It did not need it.

"I have to get there first. It isn't leaving. It's getting there first."`; },
  c: [C("\"Tell her what she said. Not what she is.\"", "ch3_start", { cls: "go", fx: function () { F().pilar_told_true = true; partWays(); } }),
      C("Say nothing. The tape on her elbow has come loose. Fix it.", "ch3_start", { fx: function (s) { gainAff(s, "pilar", "ch2_tape", "Pilar looks at the tape the whole way down the street."); partWays(); } }),
      C("Ask her to stay anyway.", "ch3_start", { fx: function () { F().pilar_asked_stay = true; toast("\"Don't make me say no to you,\" she says. \"I'm bad at it.\""); partWays(); } })] };
N.ch2_shop = { t: "Night Market", art: "cred", x: `The chrome vendor works the drowned market in the mornings. She has her canvas unrolled over two rice sacks and a tarp tied to somebody else's pole.

"Same rules," she says. "I don't know you, you don't know me, that's a fair price."`, c: [C("See what she has.", "", { open: "shop", cls: "go" }), C("Back to the stalls.", "__shop_back")] };
N.ch4_shop = { t: "Night Market", art: "cred", x: `Everybody else on the row is tying down. The chrome vendor has only moved the canvas up one step, and then, when the water reached it, up one more.

"Storm's good for business," she says. "Afterward is better. But you don't look like somebody who can wait for afterward."`, c: [C("See what she has.", "", { open: "shop", cls: "go" }), C("Back.", "__shop_back")] };

/* the two fights you can walk into on purpose */
N.ch2_fight_splice = { t: "Thank You for Holding", x: `You cut the tape. Nothing happens for long enough that you start to feel clever.

Then two lenses drop through the grating on strings of rain, and a man on the ladder behind them says, "Thank you for holding."`,
  combat: { reward: { crd: 80 }, win: "ch2_grid_044", lose: "ch2_down", flee: "ch2_grid_044", after: "ch2_grid_044", fx: function (s, r) { if (r.how === "win") { F().rep_saints = (F().rep_saints || 0) + 1; toast("The grate is anybody's again. +1 Saints rep."); } } } };
N.ch2_fight_tunnel = { t: "One at a Time", x: `The ladder creaks once, politely, and then the thing on it stops being polite about its weight.

One frame, all the way to the bottom. Two coats above it with their umbrellas furled, waiting their turn like people boarding a bus.`,
  combat: { reward: { crd: 120, rep: 1 }, win: "ch2_grid_063", lose: "ch2_down", flee: "ch2_grid_063", after: "ch2_grid_065" } };
N.ch2_down = { t: "What Was on Top", art: "skull", x: function () { return `You come up coughing canal.

Whoever hit you has been through your jacket and taken what was on top. The thing at the bottom, the warm thing, they left. One of them is sitting against the wall with his hand in the water, very quiet, like he picked up a pan by the wrong end.` + (S.walk === "pilar" ? `

"It didn't ask him first," Pilar says. She sounds like she is revising something.` : ""); },
  fx: function () { if (S.vit < 1) payForIt(60); }, c: [C("Get up.", "__resume")] };

/* ============================================================ CHAPTER 3 */
N.ch3_fight_chapel = { t: "The Kindness Wing", x: function () { return `The guards look at each other. They have clearly been told not to run in here.

"Please," Marlowe says. It is hard to tell which of you he means.` + (S.walk === "marrow" ? `

Marrow takes off the good coat and folds it over a pew. Under it she has brought the bat.` : ""); },
  combat: { reward: { crd: 90 }, win: "ch3_chapel_got", lose: "ch3_chapel_alarm", flee: "ch3_pet", fx: function (s, r) { if (r.how === "down") payForIt(0); if (r.how !== "fled") { F().rep_helix = (F().rep_helix || 0) - 1; F().chapel_fought = true; } } } };

/* ============================================================ CHAPTER 4 */
N.ch4_b_road = { t: "Midnight, Like He Said", art: "skull", plate: "street", score: ["storm", "wind"], x: `Voss said midnight, and Voss is a punctual man.

The service road behind the annex has one working light. Under it stand three hounds and a woman with a slate, well apart, the way people stand when they have done this before. She reads your name off the slate. Then she reads out what you are expected to cost.

It is less than you would like.`,
  fx: function () { F().road_met = true; },
  c: [C("Stand your ground. You already said you would.", "ch4_fight_road", { fight: 1, cls: "go" }), C("Pay it. Let her write you down as settled.", "ch4_b_hub", { cost: { crd: 100 }, fx: function () { toast("She gives you a receipt. Of course she does."); } }), C("Go through the fence. (-4 VIT)", "ch4_b_hub", { fx: function (s) { s.vit = Math.max(1, s.vit - 4); toast("The fence had an opinion. 4 VIT."); } })] };
N.ch4_fight_road = { t: "The Service Road", x: `"Disputed," the woman says, and writes that down.`, combat: { reward: { crd: 140, rep: 1 }, win: "ch4_b_road2", lose: "ch4_b_road2", flee: "ch4_b_road2", fx: function (s, r) { F().road_how = r.how; if (r.how === "down") payForIt(80); } } };
N.ch4_b_road2 = { t: "Settled", art: "rain", score: ["storm", "wind"], x: function () { return {
  win: `The light is still working. You sit under it until your hands stop.

In the gutter the slate goes on adding things up, very quietly, until the battery drowns.`,
  down: `They bill you for it. That is not a figure of speech. There is an invoice in your jacket when you wake up, itemized, with the baton listed by the strike.

What they came for was in the other pocket. She had gone quiet, and warm, and exactly the temperature of a courier.`,
  fled: `You go over the fence instead of through the argument. Behind you the woman with the slate makes a note, and does not hurry. You have the feeling she has a page for this.` }[F().road_how] || ""; }, c: [C("Back to the three rooms.", "ch4_b_hub", { cls: "go" })] };
N.ch4_fight_lines = { t: "Looking for Somebody", plate: "under", x: `The trunk has come off its hangers. Three lines are down in the black water, still live, and the surge is swinging them back and forth like they are looking for somebody.

Past them, the junction ticks.`,
  combat: { reward: { crd: 0 }, win: "ch4_e_clinic", lose: "ch4_e_clinic", flee: "ch4_e_clinic", fx: function (s, r) { if (r.how === "win") { F().junction_saved = true; toast("The junction stays up. Down here she can finish a sentence."); } else { F().substation_lost = true; if (r.how === "down") payForIt(0); toast("The substation goes dark under brown water."); } } } };
N.ch4_e_frames = { t: "Cover", art: "skull", plate: "storm", score: ["storm", "gale"], x: function () { return `Halfway to the plant, on the raised walk, with water on both sides, the rain stops hitting you. Something has come between you and it.

The hopper should not be flying. It is flying the way a drunk man walks, with great care, and a searchlight swings under it like a loose tooth. It sets a frame and its handler down on the walk ahead of you. ` + (F().voss_bribed ? `Nothing comes down behind. Somewhere a man is keeping his word and hating it.` : `It sets the hounds down behind.`) + `

"Courier," the handler says. She has to shout it, and you can tell she minds. "The storm clause is in effect. Everything on this walk is salvage."` + (F().june_favor_called ? `

Out on the water, low and spread wide, running lights. June's boats have been there for some time.` : ""); },
  fx: function () { F().frames_met = true; },
  c: [C("Hold the walk.", "ch4_fight_frames", { fight: 1, cls: "go" }),
      C("Voss walks out and says the stand-down code like it tastes bad. (crew: retrieval)", "ch4_e_plant", { who: "voss", showFlag: "crew_voss", fx: function () { toast("\"That code is dead now,\" Voss says. \"So am I, I expect. Keep walking.\""); } }),
      C("Ellis Vane reads her the storm clause. All of it. (crew: contract)", "ch4_e_plant", { who: "liaison", showFlag: "crew_liaison", fx: function () { toast("Clause nine. She had not read clause nine."); } }),
      C("Empty your pockets on the walk. Let them sign for it.", "ch4_e_plant", { cost: { crd: 150 }, fx: function () { toast("Salvage, received. They are very thorough. It buys you the far end of the walk."); } }),
      C("Cut the walk loose and go into the water. (-5 VIT)", "ch4_e_plant", { cls: "bad", fx: function (s) { s.vit = Math.max(1, s.vit - 5); F().rep_saints = (F().rep_saints || 0) - 1; toast("5 VIT. And that walk was how the low street gets out. -1 Saints rep."); } })] };
N.ch4_fight_frames = { t: "Retrieval, Landed", x: `The searchlight settles on you and stays there, shaking.`, combat: { reward: { crd: 200, rep: 2 }, win: "ch4_e_frames2", lose: "ch4_e_frames2", flee: "ch4_e_frames2", fx: function (s, r) { F().frames_how = r.how; if (r.how === "down") payForIt(120); } } };
N.ch4_e_frames2 = { t: "The Far End of the Walk", art: "rain", plate: "storm", score: ["storm", "gale"], x: function () { var w = NXUI.withYou(); return {
  win: `When the searchlight goes out it goes all at once, and the rain has you again, and you are glad of it.

The hopper leaves the way it came, only lower. Nobody on the walk cheers. ` + (w.length ? `Somebody puts a hand flat between your shoulder blades and leaves it there for exactly as long as it takes to check that you are breathing.` : `You stand there and count your own fingers until you get the same number twice.`),
  down: `Somebody has you by the collar. ` + (w.indexOf("pilar") >= 0 ? `You have been picked up by that hand before.` : `The collar, thank God, is holding.`) + ` You are being dragged along the walk on your heels, and behind you the handler is shouting about a signature.

They got the jacket with the creds in it. They did not get the one with the hum.`,
  fled: `You go along the outside of the rail, hand over hand, with the light swinging over you and missing, and missing. On the far side you find that you are still holding a piece of the rail.` }[F().frames_how] || ""; }, c: [C("To the plant. High ground.", "ch4_e_plant", { cls: "go" })] };

/* ============================================================
   WHERE THESE SCENES STEP IN. go(id) asks this first.
   ============================================================ */
var TAIL = /^ch2_grid_(019|020|021|022|023|024|025|026|030)$/, AGAIN = /^ch2_grid_(031|035|039|040|043|044|045|055|059)$/;
window.storyDoor = function (id, from) {
  var f = F();
  if (id === "wards" && from === "whisper" && !f.lamp_met) return "ch1_lamp";
  if (TAIL.test(id) && /^ch2_grid_0(1[5-9]|2)/.test(from) && !f.pilar_found) { resume(id); return "ch2_p_tail"; }
  if (AGAIN.test(id) && f.pilar_later && !f.pilar_again && !f.pilar_walked) { resume(id); return "ch2_p_again"; }
  if (id === "ch3_start" && from === "ch2_exit" && S.walk === "pilar") return "ch2_p_leave";
  if (S.walk === "marrow" && /^ch3_(med|chapel)$/.test(id)) { var door = id.slice(4); if (!f.marrow_door) f.marrow_door = door; else if (f.marrow_door !== door) partWays(); } // one door, she said
  if (id === "ch4_b_hub" && from === "ch4_b_h8" && f.stood_ground_voss && !f.road_met) return "ch4_b_road";
  if (id === "ch4_e_plant" && from === "ch4_e_clinic2" && !f.frames_met) return "ch4_e_frames";
  return id;
};

/* ============================================================
   EXTRA CHOICES ON SCENES THAT ALREADY EXIST
   ============================================================ */
function add(id, i, c) { if (!N[id]) return; N[id].c.splice(i < 0 ? N[id].c.length + 1 + i : i, 0, c); }
function at(id, t) { var l = (N[id] || {}).c || []; for (var i = 0; i < l.length; i++) if (l[i].t.indexOf(t) >= 0) return l[i]; return null; }
function patch(id, t, o) { var c = at(id, t); if (c) Object.assign(c, o); }
var both = function (a, b) { return function (s) { if (a) a(s); b(s); }; };

add("safehouse", 1, C("Ask the runner with the tape her name.", "safe_pilar", { who: "pilar", hideFlag: "met_pilar", cls: "go" }));
patch("safehouse", "Rest.", { fx: function () { restUp(); } });
add("cantina", -2, C("Sleep in the booth until somebody needs it.", "cantina", { cost: { crd: 10 }, when: function (s) { return s.vit < s.maxvit || NexusItems.usable && Object.keys(s.hurt || {}).some(function (k) { return s.hurt[k]; }) || F().strain; }, fx: function () { restUp("You wake up with a blanket on you and ten creds gone. Full VIT, for everybody."); } }));
add("ch2_grid_016", -1, C("The chrome vendor has her canvas out.", "ch2_shop", { fx: function () { F().shop_from = "ch2_grid_016"; } }));
add("ch2_grid_043", -1, C("Cut the sensor tape. Take whoever comes to fix it.", "ch2_fight_splice", { fight: 1, cls: "bad" }));
add("ch2_grid_064", -1, C("Hold the ladder. Make them come down one at a time.", "ch2_fight_tunnel", { fight: 1, cls: "bad" }));
add("ch2_grid_061", 0, C("Sleep first. June's deck, June's blanket, nobody's orders.", "ch2_grid_061", { when: function () { return !F().june_slept; }, fx: function () { F().june_slept = true; restUp("You wake up and somebody has put your boots by the stove. Full VIT, for everybody."); } }));
(function () { var a = at("ch3_marrow", "Med Center"), b = at("ch3_marrow", "chapel door"), w = function () { walkWith("marrow"); }; [a, b].forEach(function (c) { if (c) { c.fx = both(c.fx, w); c.who = "marrow"; } }); })();
add("ch3_chapel", 2, C("Go through the guards. Both of them.", "ch3_fight_chapel", { fight: 1, cls: "bad" }));
add("ch3_del", 1, C("Hold the stair with her. Let the birds come to you.", "ch3_combat", { fight: 1, who: "del" }));
/* chapter 4: everybody you could ask is on the first screen, with a face */
(function () {
  var hub = N.ch4_b_hub; if (!hub) return;
  var people = [
    { head: "Who would stand in a door with you", when: function () { return !F().crew_pilar_done || !F().crew_del_done || !F().crew_marrow_done; } },
    C("", "ch4_d_pilar1", { who: "pilar", hideFlag: "crew_pilar_done", when: function (s) { return F().pilar_walked || affOf(s, "pilar") >= 2 || F().ch4_b_saints_done; }, tf: function () { return F().pilar_walked ? "Pilar is on the roof over the mesh room, waving an antenna at you." : "Pilar is on the roof over the mesh room, with an antenna."; } }),
    C("", "ch4_d_del1", { who: "del", hideFlag: "crew_del_done", tf: function () { return F().met_del ? "Del Rocha sent a page out of her logbook. It says: short on hands." : "The plant engineer is asking for hands. Her name is Del Rocha."; } }),
    C("Marrow's sign is off and her light is on.", "ch4_d_marrow1", { who: "marrow", hideFlag: "crew_marrow_done" }),
    C("See who else has not left the city.", "ch4_d_hub", { showFlag: "ch4_b_helix_done", when: function () { return !F().crew_liaison_done || (F().marlowe_resolved && !F().crew_voss_done); } }),
    { head: "Before the water", when: function () { return true; } },
    C("Four hours on a cot that is not yours.", "ch4_b_hub", { when: function (s) { return (F().slept4 || 0) < 2; }, fx: function () { F().slept4 = (F().slept4 || 0) + 1; restUp(F().slept4 > 1 ? "The last good sleep before it. Full VIT, for everybody." : "Four hours. Nobody stole your shoes. Full VIT, for everybody."); } }),
    C("The chrome vendor has not packed up yet.", "ch4_shop", { fx: function () { F().shop_from = "ch4_b_hub"; } })];
  hub.c = hub.c.filter(function (c) { return c.to !== "ch4_c_file"; }).concat(people, hub.c.filter(function (c) { return c.to === "ch4_c_file"; }));
  hub.c.unshift({ head: "Three rooms", when: function () { return !F().ch4_b_done; } });
  var d = N.ch4_d_hub;
  if (d) { patch("ch4_d_hub", "Find the Liaison", { when: function () { return F().ch4_b_helix_done; }, who: "liaison" }); patch("ch4_d_hub", "Find Voss", { when: function () { return F().marlowe_resolved; }, who: "voss" }); patch("ch4_d_hub", "Find Pilar", { who: "pilar", when: function (s) { return F().pilar_walked || affOf(s, "pilar") >= 2 || F().ch4_b_saints_done; } }); patch("ch4_d_hub", "Find Del", { who: "del" });
    add("ch4_d_hub", 0, C("Marrow's light is on.", "ch4_d_marrow1", { who: "marrow", hideFlag: "crew_marrow_done" }));
    patch("ch4_d_hub", "Enough asking", { showFlag: "marlowe_resolved" }); d.c.push(C("Back to the three rooms.", "ch4_b_hub", { hideFlag: "marlowe_resolved", cls: "go" })); }
  patch("ch4_c_aftermath2", "Go find Marrow", { hideFlag: "crew_marrow_done", who: "marrow" }); patch("ch4_c_aftermath2", "Count the doors", { hideFlag: "crew_marrow_done" });
  add("ch4_c_aftermath2", -1, C("Count who is already standing in one. Then go and ask the rest.", "ch4_d_hub", { showFlag: "crew_marrow_done", cls: "go" }));
})();
add("ch4_e_substation", 1, C("Get the loose lines out of the water first.", "ch4_fight_lines", { fight: 1 }));
(function () { var c = N.ch3_combat && N.ch3_combat.combat; if (c) { c["with"] = ["del"]; c.fx = function (s, r) { if (r.how === "down") payForIt(0); }; } var h = N.combat_hounds && N.combat_hounds.combat; if (h) h.fx = function (s, r) { if (r.how === "down") payForIt(0); }; })();
/* Pilar and Del have faces now */
["cantina_romance", "cantina_pilar_after", "cantina_pilar_s2", "cantina_pilar_s2b", "cantina_pilar_s3", "ch4_d_pilar1", "ch4_d_pilar2", "ch4_b_s3"].forEach(function (i) { if (N[i] && !N[i].img) { N[i].img = "npc-pilar.jpg"; N[i].imgcap = "pilar"; } });
["ch3_del", "ch3_downed", "ch4_d_del1", "ch4_d_del2"].forEach(function (i) { if (N[i] && !N[i].img) { N[i].img = "npc-del.jpg"; N[i].imgcap = "del rocha, stack seven"; } });
["cantina_marrow", "cantina_marrow_after", "cantina_marrow_s2", "cantina_marrow_s2b", "cantina_marrow_s3"].forEach(function (i) { if (N[i] && !N[i].img) { N[i].img = "npc-marrow.jpg"; N[i].imgcap = "marrow"; } });
/* who gets the line when you send "your companion" at the far valve stays exactly as written */

/* ============================================================
   SOMEBODY IS BESIDE YOU. One line, on scenes that already exist.
   ============================================================ */
var BESIDE = {
  pilar: {
    ch2_grid_019: `Pilar takes the boudin out of your hand, bites it, and gives it back. "Her sister-in-law," she says, about the woman. "Everybody's somebody's sister-in-law. That's the whole network."`,
    ch2_grid_020: `Marrow looks past you at Pilar. Pilar looks at the one working fan. It is the loudest nothing you have heard all day.`,
    ch2_grid_021: `Pilar stands up in the skiff with both hands showing. "It's me, June." The shotgun does not move, but it stops being about you.`,
    ch2_grid_022: `Pilar reads the buoy twice with her lips. "Or worship it," she says. She has Odette's knot at her throat, and she does not say anything else until the bend.`,
    ch2_grid_023: `They ask Pilar to wait outside. She sits down on the clean floor, wet through, and says she is waiting.`,
    ch2_grid_024: `"Left," Pilar says, half a second before the box does. Then she looks at the box like it had read her mail.`,
    ch2_grid_025: `Pilar stays at the foot of the ladder. She has never been this close to it. "It writes like my grandmother," she says finally. "Everything the same size."`,
    ch2_grid_026: `Pilar looks at the crow and the crow looks at Pilar. Neither of them seems to like who the other one works for.`,
    ch2_grid_030: `Pilar has sat down between you and the way out. Nobody asked her to. Nobody asks her to move.`,
    ch2_grid_031: `June fills a second cup and puts it in front of Pilar without looking at her. "Odette's people drink coffee too," she says. It is, apparently, a peace treaty.`,
    ch2_grid_033: `Pilar has read all of it. "Odette says it's a message," she says. "Messages don't want things."`,
    ch2_grid_034: `"Alone," Pilar says, when you are far enough up the stairs. "I heard you say it. I'm only checking you can count."`,
    ch2_grid_035: `The knot on the lid is Pilar's. She scratched it there in March. She puts her thumb over it, embarrassed, like you had caught her writing her name on a wall.`,
    ch2_grid_040: `"We'd hide them," Pilar says. She is not arguing. She is just hearing it from the other side. "We'd call it freedom and we'd mean it."`,
    ch2_grid_041: `"Two left," Pilar says around her own rice ball. "June counts like a landlord."`,
    ch2_grid_043: `Pilar holds the light. Her hand is steady until the second voice comes. After that it is steady on purpose.`,
    ch2_grid_045: `Pilar stops four steps back and stays there. Every Saints kid knows that face. She was taught to spit when she saw it, and you watch her not do it.`,
    ch2_grid_048: `"They teach us it was greed," Pilar says, quietly, to you and not to him. "Nobody ever said he was counting water."`,
    ch2_grid_055: `"And?" June asks Pilar, not you. "He looked tired," Pilar says. June pours her coffee over the rail and starts a fresh pot.`,
    ch2_grid_058: `Pilar fills a jug for a boy who cannot reach the tap. When she comes back she says, "Odette never mentioned there'd be a line."`,
    ch2_grid_059: `Pilar holds the tin up off your back with her shoulder the whole time you are down there. She mentions this, later, only twice.`,
    ch2_grid_061: `Pilar is asleep on the crab traps with her boots on. June has put a blanket over her and is daring you to notice.`,
    ch2_grid_067: `Pilar says it out loud before you do. Just once, the way you would try a key.`
  },
  marrow: {
    ch3_med: `Marrow stands in the bow with her shoes in her hand. "I said one door," she tells the water.`,
    ch3_med_got: `"Benign," Marrow reads. She has to look at something else for a while.`,
    ch3_chapel: `Marrow has put on a good coat for this. One of the guards calls her ma'am.`,
    ch3_chapel_got: `Marrow has not touched anything. She has counted everything.`,
    ch3_pet: `"That was the door," Marrow says, and stops walking. She looks up at the flame for exactly as long as it takes to price it. "Come back and eat something," she says. "After. I'm not asking."`
  },
  crew: {
    ch4_e_landfall: { pilar: `Pilar has tied herself to you at the wrist without discussing it.`, marrow: `Marrow is holding the ledger over her head in its waterproof sleeve. It is working about as well as an umbrella would.`, del: `Del has her head tilted, listening to the wind the way she listens to pumps. "Running a note high," she says.`, liaison: `Ellis Vane's coat is wet. You had not known it could do that. Neither, from his face, had he.`, voss: `Voss counts everybody. He does it every two minutes, out loud, and is angry at the number even when it is right.` },
    ch4_e_endangered: { pilar: `June throws Pilar the second line without looking to see if she will catch it.`, marrow: `"What do I owe for the berth?" Marrow asks. June looks at her. "Sit down, Marrow," June says, and Marrow, possibly for the first time, sits down.`, del: `Del is home. She puts her hand flat on the nearest pump and leaves it there a second, like checking a child for fever.`, liaison: `Nobody tells Ellis Vane what to do, so he asks. It takes him two tries.`, voss: `June looks at Voss for a long time. "He can carry sandbags," she says. He carries sandbags.` },
    ch4_e_end: { pilar: `Pilar is asleep sitting up, with the antenna across her knees. Nobody wakes her.`, marrow: `Marrow opens the ledger to a clean page, looks at it, and closes it again.`, del: `Del logs the time the wind dropped. Then she logs who was there.`, liaison: `Ellis Vane has written something on the back of a Helix form. He folds it before you can read it and puts it in his own pocket.`, voss: function () { return F().crew_loss ? `Voss counts everybody, and gets to the end, and starts again.` : `Voss counts everybody. It takes him a while to believe it.`; } }
  },
  pet: {
    ch2_grid_001: { rat: `Rusty rides inside your collar with his nose out, reading the bench before you do.`, cat: `Wisp crosses the mud without leaving a print and waits for you on the one dry cypress knee.`, hound: `Biscuit walks on your left, the side the coat is on. You did not teach him that.`, crow: `Murmur lands on the overpass and does not call. That is how you know to look up.` },
    ch2_grid_020: { rat: `Rusty is under the next booth with somebody's noodle. Marrow lifts her feet for him without looking.`, cat: `Wisp is asleep on Marrow's slate. Marrow is writing around her.`, hound: `Biscuit puts his chin on the table. Marrow, who does not give anything away, gives him a dumpling.`, crow: `Murmur walks the length of the counter and takes one chopstick. Nobody has ever managed to stop this.` },
    ch2_grid_025: { rat: `Rusty goes ahead along the cable tray, stopping at every junction to put one paw on it.`, cat: `Wisp is looking at the terminal as if it had said her name.`, hound: `Biscuit lies down across the tunnel behind you, facing the footsteps.`, crow: `Murmur already knows the note. It has been humming it since the day you met.` },
    ch2_grid_043: { rat: `Rusty holds the loose end of the sheath in his teeth, very still, like a nurse.`, cat: `Wisp will not touch the water. She walks the trunk instead, and where she steps the light comes up.`, hound: `Biscuit stands in the current up to his chest so that it breaks around you.`, crow: `Murmur answers the second voice before the first one does.` },
    ch2_grid_063: { rat: `Rusty is swimming. He would like it noted.`, cat: `Wisp has found the only dry beam in the building and is supervising.`, hound: `Biscuit has your sleeve in his jaws, not hard, in case you were thinking of going under.`, crow: `Murmur's hum and the segment's hum meet in the middle of the room, and the hair on your arms stands up.` },
    ch3_med: { rat: `Rusty has found the only dry gurney and is guarding it.`, cat: `Wisp watches the drone go around, and around, and lifts one paw, and thinks better of it.`, hound: `Biscuit is already in the water. He looks back at you: well?`, crow: `Murmur lands next to the drone's shadow and walks in step with it.` },
    ch3_del: { rat: `Del looks at Rusty. Rusty looks at Del's missing fingers. "Wasn't you," she tells him.`, cat: `Wisp winds once around Del's boots. Del does not move until it is over. "Huh," she says.`, hound: `Biscuit sits for her without being told. "First thing on this deck that ever listened to me," Del says.`, crow: `Murmur lands on the gauge housing and hums. Every needle on the board leans the same way. Del writes that down.` },
    ch4_b_hub: { rat: `Rusty has moved everything he owns into your left boot. He has read the barometer too.`, cat: `Wisp sits in the window and watches the south, where nothing is happening yet.`, hound: `Biscuit has not let you out of his sight since the wind turned.`, crow: `Murmur has stopped humming. You had forgotten what it sounded like without it.` }
  }
};
/* extra paragraphs that depend on what you did */
var AFTER = {
  ch4_d_pilar1: function () { return F().pilar_told_true ? `"I told Odette what she said," Pilar says. "Word for word, like you asked. She thanked me. Then she changed it. So I changed it back."` : F().pilar_walked ? `There is tape on her elbow. It is not new tape. It is the same tape.` : ""; },
  ch3_chapel_got: function () { return F().chapel_fought ? `The guards sit against the pews with their helmets off. Marlowe has brought them water. He does not look up when you go.` : ""; }
};
window.besideLines = function (id) {
  var out = [], l; if (S.walk && BESIDE[S.walk] && (l = BESIDE[S.walk][id])) out.push(l);
  if (S.pet && BESIDE.pet[id] && (l = BESIDE.pet[id][S.pet])) out.push(l);
  if (BESIDE.crew[id]) for (var k in (S.crew || {})) if (S.crew[k] === "in" && (l = BESIDE.crew[id][k])) out.push(typeof l === "function" ? l() : l);
  if (AFTER[id] && (l = AFTER[id]())) out.push(l);
  return out.length ? "\n\n" + out.join("\n\n") : "";
};
/* she walks you through one door, then she is done */
window.afterScene = function (id) { if (id === "ch3_pet" && S.walk === "marrow") { S.walk = null; hud(); } if (/^ch3_start$/.test(id) && S.walk) S.walk = null; };
window.STORY2 = { BESIDE: BESIDE, AFTER: AFTER };
})();
