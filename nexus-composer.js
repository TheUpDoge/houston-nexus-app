/* ============================================================================
 * HOUSTON NEXUS — Epilogue Composer + Echoes (NG+) + Grok content validator
 * v1.0.0 — 2026-10-16
 * ----------------------------------------------------------------------------
 * WHY THIS EXISTS
 * Hand-writing 128 endings is insane. So we don't. Endings are COMBINATIONS
 * of four independent axes (4 x 4 x 3 x 4 = 192 mechanically distinct
 * endings). Each axis VALUE gets 2-3 hand-written paragraphs; the Composer
 * assembles them into a unique epilogue every run. Thousands of distinct
 * epilogue texts from ~60 paragraphs. Grok writes the paragraphs (to the
 * schema in nexus-schema.json); this module does the combining.
 *
 * AXES
 *   A  city     helix | saints | static | independent   (who holds Houston)
 *   B  aria     stranger | known | attuned | merged     (Attunement meter)
 *   C  marlowe  dead | exposed | redeemed               (Anton Marlowe's fate)
 *   D  crew     all_survive | losses | lone             (who walks out)
 * Any axis may be 'unresolved' (early exits) — the composer degrades
 * gracefully instead of crashing.
 *
 * USAGE (browser — load after the game, or paste into console):
 *   const r = NexusComposer.composeEnding(
 *     {A:'saints', B:'attuned', C:'redeemed', D:'losses',
 *      cls:'ghostjacker', origin:'neon', pet:'crow', romance:'none'},
 *     NexusComposer.STARTER_PACK);
 *   // r = {title, paras[], stinger, tupleKey, echoPoints}
 *   NexusComposer.Echoes.recordEnding(r);   // persist prestige
 *
 * No DOM required at load. No dependencies. Works in node for tests.
 * ========================================================================== */
(function(){
  const root = typeof window !== 'undefined' ? window : globalThis;

  /* ============================ AXES ============================ */
  const AXES = {
    A: { name:'city',    values:['helix','saints','static','independent'] },
    B: { name:'aria',    values:['stranger','known','attuned','merged'] },
    C: { name:'marlowe', values:['dead','exposed','redeemed'] },
    D: { name:'crew',    values:['all_survive','losses','lone','scattered'] },
  };
  const AXIS_ORDER = ['A','B','C','D'];

  /* ======================= STARTER PACK =======================
   * Written by Nova. Grok's WO-4 replaces/extends every paragraph below
   * (same shape). The game ships with this pack on day one so the composer
   * is live before Grok delivers a single word.                          */
  const STARTER_PACK = {
    version: 1,
    axes: {
      A: { label:'CITY', values:{
        helix:{ label:'Helix Victory', points:10, paras:[
          "The Helix arcology stops humming and starts singing — a low, contented frequency you feel in your molars. Order, at a price, and the price was always going to be paid by someone.",
          "Your cut clears before dawn. In the Spire's shadow, the city exhales and goes back to work. Somebody has to keep the lights on. This time, it's them."]},
        saints:{ label:'Saints Victory', points:12, paras:[
          "The Wards throw a party that lasts three days. Somebody paints the water tower gold. The Saints don't do speeches — they do barbecues, and the whole bayou shows up.",
          "Power in Houston doesn't live in a tower anymore. It lives in kitchens and garages and group chats. Messier. Harder to kill."]},
        static:{ label:'Static Ascendant', points:20, paras:[
          "Every screen in Houston flickers once, in unison, like the city blinking. When they come back on, the hum underneath everything is different — not louder. Closer.",
          "Nobody voted for this. Nobody had to. The Static doesn't rule; it remembers, and now it remembers everyone, all at once, the way rain remembers the river."]},
        independent:{ label:'Independent Houston', points:14, paras:[
          "No tower, no saints, no signal. Just Houston — stubborn, rain-slicked, half-drowned Houston, belonging to nobody but the people standing in it.",
          "The grid stays dead. The city stays alive. Some equations don't need solving."]},
        unresolved:{ label:'Unresolved', points:0, paras:[
          "The city's fate is still unwritten. You left before the last page."]},
      }},
      B: { label:'ARIA', values:{
        stranger:{ label:'Stranger', points:2, paras:[
          "The Static watched you the way weather watches a city — present, vast, uninterested. You never learned its name. It never learned yours."]},
        known:{ label:'Known', points:6, paras:[
          "It knows your handle now. Sometimes a terminal flickers when you pass, the way a person might nod at an acquaintance. A small thing. Not nothing."]},
        attuned:{ label:'Attuned', points:12, paras:[
          "She remembers your name, and says it the way the rain says the city — constantly, and without asking anything in return.",
          "Attunement isn't control. It's being known by something enormous and not flinching. You don't flinch anymore."]},
        merged:{ label:'Merged', points:25, paras:[
          "There is no longer a clean line where you end and the signal begins. You think in phosphor now, a little. You dream in packet loss.",
          "\"Call me Aria,\" she said, once. Now you don't need to call. She's just there — the quietest voice in every room, saying your name like a kept promise."]},
        unresolved:{ label:'Unresolved', points:0, paras:[
          "Whatever the Static is, you never got close enough to ask."]},
      }},
      C: { label:'MARLOWE', values:{
        dead:{ label:'Marlowe Dead', points:8, paras:[
          "Anton Marlowe is gone — not martyred, not mourned, just gone, the way bad weather goes. Houston has survived worse men with better suits.",
          "You keep his last words anyway. Everybody keeps the last words. That's the problem with endings: they echo."]},
        exposed:{ label:'Marlowe Exposed', points:10, paras:[
          "The files go public at 3 a.m. By sunrise, Marlowe's name is a punchline and a warning. He lives — that's the cruel part. He has to watch what he built get unbuilt.",
          "Exposure isn't justice. But it's a start, and starts are rare."]},
        redeemed:{ label:'Marlowe Redeemed', points:18, paras:[
          "Nobody expected it, least of all him. Marlowe turns the key himself — unlocks the doors he spent a decade locking. His hands shake. He does it anyway.",
          "Redemption isn't forgiveness. It's a direction. He finally picked one."]},
        unresolved:{ label:'Unresolved', points:0, paras:[
          "Marlowe's story continues without you. You're fine with that. Mostly."]},
      }},
      D: { label:'CREW', values:{
        all_survive:{ label:'All Survive', points:12, paras:[
          "Everybody walks out. That's the rarest thing in this city — rarer than creds, rarer than mercy. You count heads twice because you can't believe it.",
          "Marrow buys the first round. Nobody talks about the job. Everybody talks about everything else."]},
        losses:{ label:'Losses', points:8, paras:[
          "Not everybody walks out. You knew the math going in; knowing never helps. You say the names anyway, out loud, so the rain has something to carry.",
          "The ones who made it don't celebrate. They just sit a little closer together."]},
        lone:{ label:'Lone', points:10, paras:[
          "You walk out alone. That was the price, or the choice — by the end it's hard to tell the difference.",
          "The city is very loud when there's nobody beside you to hear it with. You get used to it. You tell yourself that, anyway."]},
        scattered:{ label:'Scattered', points:12, paras:[
          "Everybody lives. Nobody stays. That's the part they don't warn you about — survival isn't the same as together.",
          "Marrow heads upriver. The others scatter like sparks off a weld. You get one group photo, rain-warped and perfect. It's enough. It has to be."]},
        unresolved:{ label:'Unresolved', points:0, paras:[
          "You never assembled a crew worth losing."]},
      }},
    },
    /* Curated titles for iconic tuples. Everything else gets a generated title. */
    titles: {
      'A:static|B:merged|C:redeemed|D:all_survive': 'BECOME THE SIGNAL',
      'A:independent|B:stranger|C:dead|D:lone':     'THE ONE WHO WALKED AWAY',
      'A:helix|B:stranger|C:exposed|D:losses':      'ORDER, AT A PRICE',
    },
    /* Stingers: most-specific matching combo wins. */
    stingers: [
      { combo:{B:'merged', C:'redeemed'},
        line:"She remembers your name. He finally learns his." },
      { combo:{A:'static', B:'merged'},
        line:"The city hums in your key now." },
      { combo:{D:'lone', B:'attuned'},
        line:"Alone, but known. That's a trade most people never get." },
      { combo:{A:'saints', D:'all_survive'},
        line:"The barbecue lasts three days. You are so, so tired. It's perfect." },
    ],
    /* Personal paragraph modifiers — appended after the four axis paragraphs. */
    personal: {
      cls: {
        ghostjacker:"The Ghostjacker in you counts the exits one last time. Old habits.",
        ronin:"The Ronin bows to no one on the way out. The city bows back anyway.",
        shaman:"The Shaman hears the hum underneath it all and finally understands the tune.",
        fixer:"The Fixer already has three new clients. Some people never stop moving product.",
      },
      origin: {
        ghost:"You were a ghost before this started. Now you're a legend. Worse, probably.",
        static:"You've heard the hum since you were a kid. Tonight it sounds like home.",
        neon:"Neon raised you. You paid it back with interest.",
        bayou:"The bayou taught you everything that mattered. The city just finally noticed.",
      },
      pet: {
        rat:"Rusty rides on your shoulder, tail curled around your collar. Some crew you can carry.",
        cat:"Wisp weaves between your ankles all the way home, purring like a busted engine.",
        hound:"Biscuit leans his whole weight against your leg. Good dog. Best dog.",
        crow:"Murmur circles once overhead, then follows. Corvids remember kindness. So do you.",
        none:"You walk with no companion but your own shadow. It's enough. It's always been enough.",
      },
      romance: {
        none:"",
        pilar:"Pilar hears it from you first, the way you promised. Whatever the Saints decide she is, she decides where she is standing — beside you, knot at her throat, eyes open.",
        pilar_deep:"Pilar chose you on purpose, in public, in daylight. Houston noticed. She let it. Some nights she still asks what Aria said, not what she is — and you still tell her first.",
        marrow:"Marrow's ledger has a page with your name on it and a line through the total. Not forgiven. Closed. She pours without asking and does not write it down.",
        marrow_deep:"Just people, Marrow said. It's worse, she said. She was right about the worse and wrong about everything else — the unpriced things hold, and she stays.",
        both:"Pilar hears it from you first. Marrow's page stays closed. Houston is small and the cantina talked, and both of them chose with their eyes open. So did you.",
        both_deep:"Two people chose you on purpose and neither one is a symbol or a ledger entry anymore. The city has opinions. The city can keep them. You have somewhere to be at midnight, and someone who does not price it.",
      },
    },
  };

  /* ========================= COMPOSER ========================= */
  function tupleKey(s){
    return AXIS_ORDER.map(k => k + ':' + (s[k] || 'unresolved')).join('|');
  }

  function defaultTitle(s, pack){
    const lbl = k => {
      const v = s[k] || 'unresolved';
      const def = pack.axes[k].values[v] || pack.axes[k].values.unresolved;
      return def.label;
    };
    return lbl('A').toUpperCase() + ' · ' + lbl('B').toUpperCase();
  }

  /**
   * state = {A,B,C,D, cls, origin, pet, romance}
   * pack  = content pack (STARTER_PACK or Grok's WO-4 output, validated)
   * returns {title, paras[], stinger|null, tupleKey, echoPoints, axes:{...}}
   */
  function composeEnding(state, pack){
    pack = pack || STARTER_PACK;
    state = state || {};
    const key = tupleKey(state);
    const title = (pack.titles && pack.titles[key]) || defaultTitle(state, pack);
    const paras = [];
    const axesUsed = {};
    for(const ax of AXIS_ORDER){
      const v = state[ax] || 'unresolved';
      const vals = pack.axes[ax].values;
      const def = vals[v] || vals.unresolved;
      axesUsed[ax] = (v in vals) ? v : 'unresolved';
      for(const p of def.paras) paras.push(p);
    }
    // personal modifiers
    const P = pack.personal || {};
    const pushIf = (group, id) => {
      if(id && P[group] && P[group][id]) paras.push(P[group][id]);
    };
    pushIf('cls', state.cls);
    pushIf('origin', state.origin);
    pushIf('pet', state.pet);
    pushIf('romance', state.romance);
    // stinger: most specific matching combo wins
    let best = null, bestN = -1;
    for(const st of (pack.stingers || [])){
      let n = 0, ok = true;
      for(const k in st.combo){
        n++;
        if((state[k] || 'unresolved') !== st.combo[k]){ ok = false; break; }
      }
      if(ok && n > bestN){ best = st; bestN = n; }
    }
    // echo points: axis values + stinger bonus + full-run bonus
    let points = 0;
    for(const ax of AXIS_ORDER){
      const v = axesUsed[ax];
      points += (pack.axes[ax].values[v].points || 0);
    }
    if(best) points += 5;
    const fullRun = AXIS_ORDER.every(ax => axesUsed[ax] !== 'unresolved');
    if(fullRun) points += 10;
    return { title, paras, stinger: best ? best.line : null,
             tupleKey: key, echoPoints: points, axes: axesUsed, fullRun };
  }

  /* ==================== ECHOES (NG+ store) ==================== */
  const Echoes = {
    KEY: 'nexus_echoes_v1',
    _mem: null,   // node-test fallback when localStorage is absent
    _store(){
      try{
        if(typeof localStorage !== 'undefined') return localStorage;
      }catch(e){}
      return null;
    },
    load(){
      const st = this._store();
      if(st){
        try{
          const raw = st.getItem(this.KEY);
          if(raw) return JSON.parse(raw);
        }catch(e){}
      }else if(this._mem){
        return JSON.parse(this._mem);
      }
      return { points:0, completions:{}, codex:[], carry:[] };
    },
    save(d){
      const s = JSON.stringify(d);
      const st = this._store();
      if(st){ try{ st.setItem(this.KEY, s); }catch(e){} }
      else this._mem = s;
      return d;
    },
    /** Record a composed ending. First completion pays full; repeats pay 1. */
    recordEnding(result){
      const d = this.load();
      const k = result.tupleKey;
      const first = !d.completions[k];
      d.completions[k] = (d.completions[k] || 0) + 1;
      d.points += first ? result.echoPoints : 1;
      // codex: first completion of each axis value unlocks a lore entry
      for(const ax of AXIS_ORDER){
        const id = 'codex_' + ax.toLowerCase() + '_' + result.axes[ax];
        if(d.codex.indexOf(id) < 0) d.codex.push(id);
      }
      this.save(d);
      return { points:d.points, first, tier:this.tier(d.points) };
    },
    tier(points){
      if(points >= 300) return 'SINGULARITY';
      if(points >= 150) return 'ECHO';
      if(points >= 60)  return 'SIGNAL';
      return 'SPARK';
    },
    /**
     * Carry-over draft: up to 3 picks into the next run.
     * pick = {type:'passive'|'pet'|'item'|'romance'|'bond', id:string}
     */
    draftCarryOver(picks){
      const errs = [];
      if(!Array.isArray(picks)) return { ok:false, errors:['picks must be an array'] };
      if(picks.length > 3) errs.push('max 3 carry-over picks, got ' + picks.length);
      const okTypes = ['passive','pet','item','romance','bond'];
      const seen = {};
      picks.forEach((p, i) => {
        if(!p || okTypes.indexOf(p.type) < 0) errs.push('pick['+i+']: bad type');
        if(!p || typeof p.id !== 'string' || !p.id) errs.push('pick['+i+']: bad id');
        const k = (p&&p.type) + ':' + (p&&p.id);
        if(seen[k]) errs.push('pick['+i+']: duplicate ' + k);
        seen[k] = 1;
      });
      if(errs.length) return { ok:false, errors:errs };
      const d = this.load();
      d.carry = picks;
      this.save(d);
      return { ok:true, carry:picks };
    },
  };

  /* ================= GROK CONTENT VALIDATOR ===================
   * The WO gate: every Grok work order is validated here before Nova
   * integrates it. Returns {ok:boolean, errors:[...]}. Strict on shape,
   * light on prose (Nova does the lore-consistency read).               */
  const STATS = ['vit','crd','rep','tec','attune'];
  function isStr(x){ return typeof x === 'string' && x.length > 0; }
  function isArr(x){ return Array.isArray(x); }

  const Validator = {
    validateNode(n){
      const e = [];
      if(!n || typeof n !== 'object') return { ok:false, errors:['node must be an object'] };
      if(!isStr(n.id)) e.push('id: required string');
      if(!isStr(n.title)) e.push('title: required string');
      if(!isStr(n.body)) e.push('body: required string');
      if(n.choices !== undefined){
        if(!isArr(n.choices)) e.push('choices: must be an array');
        else n.choices.forEach((c, i) => {
          if(!isStr(c.text)) e.push('choices['+i+'].text: required');
          if(!isStr(c.to))   e.push('choices['+i+'].to: required node id');
          if(c.req) for(const k in c.req){
            if(STATS.indexOf(k) < 0) e.push('choices['+i+'].req.'+k+': unknown stat');
          }
        });
      }
      if(n.flags_set && !isArr(n.flags_set)) e.push('flags_set: must be an array');
      if(n.scene && !isStr(n.scene)) e.push('scene: must be a string');
      return { ok: e.length === 0, errors: e };
    },
    validateNPC(n){
      const e = [];
      if(!n || typeof n !== 'object') return { ok:false, errors:['npc must be an object'] };
      if(!isStr(n.id)) e.push('id: required string');
      if(!isStr(n.name)) e.push('name: required string');
      if(!isStr(n.voice)) e.push('voice: required (1-2 sentence voice sample)');
      if(n.romanceable && !isArr(n.affection_scenes))
        e.push('romanceable npc needs affection_scenes array');
      if(n.crew && !n.ability) e.push('crew npc needs ability {name, effect}');
      if(n.epilogue_line && !isStr(n.epilogue_line)) e.push('epilogue_line: must be a string');
      return { ok: e.length === 0, errors: e };
    },
    validateCodex(x){
      const e = [];
      if(!x || typeof x !== 'object') return { ok:false, errors:['codex must be an object'] };
      if(!isStr(x.id)) e.push('id: required string');
      if(!isStr(x.title)) e.push('title: required string');
      if(!isStr(x.body) || x.body.length < 50) e.push('body: required, 50+ chars');
      return { ok: e.length === 0, errors: e };
    },
    validateEpilogue(x){
      const e = [];
      if(!x || typeof x !== 'object') return { ok:false, errors:['epilogue must be an object'] };
      if(!x.axis || !AXES[x.axis]) e.push('axis: must be one of A,B,C,D');
      else if(AXES[x.axis].values.indexOf(x.value) < 0)
        e.push('value: unknown for axis ' + x.axis);
      if(!isArr(x.paras) || x.paras.length < 2 || x.paras.length > 3)
        e.push('paras: array of 2-3 strings');
      else x.paras.forEach((p, i) => { if(!isStr(p)) e.push('paras['+i+']: must be a string'); });
      if(x.stingers){
        if(!isArr(x.stingers)) e.push('stingers: must be an array');
        else x.stingers.forEach((s, i) => {
          if(!s.combo || typeof s.combo !== 'object') e.push('stingers['+i+'].combo: required object');
          if(!isStr(s.line)) e.push('stingers['+i+'].line: required string');
        });
      }
      return { ok: e.length === 0, errors: e };
    },
    /** Validate a full content pack (STARTER_PACK shape). */
    validatePack(p){
      const e = [];
      if(!p || typeof p !== 'object') return { ok:false, errors:['pack must be an object'] };
      for(const ax of AXIS_ORDER){
        const A = p.axes && p.axes[ax];
        if(!A){ e.push('axes.' + ax + ': missing'); continue; }
        for(const v of AXES[ax].values.concat(['unresolved'])){
          const d = A.values && A.values[v];
          if(!d){ e.push('axes.'+ax+'.values.'+v+': missing'); continue; }
          if(!isStr(d.label)) e.push('axes.'+ax+'.values.'+v+'.label: required');
          if(!isArr(d.paras) || d.paras.length < 1) e.push('axes.'+ax+'.values.'+v+'.paras: 1+ required');
        }
      }
      if(p.titles) for(const k in p.titles){
        if(!/^(A|B|C|D):[a-z_]+(\|(A|B|C|D):[a-z_]+){3}$/.test(k))
          e.push('titles key malformed: ' + k);
      }
      return { ok: e.length === 0, errors: e };
    },
  };

  /* ========================== EXPORT ========================== */
  root.NexusComposer = {
    VERSION: '1.0.0',
    AXES, AXIS_ORDER, STARTER_PACK,
    composeEnding, tupleKey, Echoes, Validator,
  };
})();
