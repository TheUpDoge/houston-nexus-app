/* ============================================================
   nexus-fx.js — Nova Engine 2.0 Juice & FX, mashed into the DOM.
   Adapted modules: screen transitions (glitch-cut/fade), trauma
   shake, floating damage numbers, tween helper.
   The canvas sprite renderer stays home — a text game doesn't
   need it. These are the parts that make a CYOA feel alive.
   ============================================================ */
"use strict";
window.FX = {
  /* trauma shake on any element (combat hits, bad news) */
  shake(el, dur) {
    if (!el) return;
    if (window.OPTS && OPTS.reduce) return;
    el.classList.remove("shake");
    void el.offsetWidth; /* restart the animation */
    el.classList.add("shake");
    clearTimeout(el._sh);
    el._sh = setTimeout(() => el.classList.remove("shake"), dur || 340);
  },

  /* glitch-cut transition: tear the screen, run mid(), settle */
  glitch(mid) {
    const f = document.getElementById("fx");
    if (!f || (window.OPTS && OPTS.reduce)) { if (mid) mid(); return; }
    f.classList.add("on");
    setTimeout(() => {
      if (mid) mid();
      setTimeout(() => f.classList.remove("on"), 140);
    }, 170);
  },

  /* soft fade transition (title -> game, endings) */
  fade(mid) {
    const f = document.getElementById("fx");
    if (!f || (window.OPTS && OPTS.reduce)) { if (mid) mid(); return; }
    f.classList.add("fade");
    setTimeout(() => {
      if (mid) mid();
      setTimeout(() => f.classList.remove("fade"), 320);
    }, 300);
  },

  /* floating combat damage number inside a positioned host */
  dmgnum(host, txt, color) {
    if (!host) return;
    const s = document.createElement("span");
    s.className = "dmgnum";
    s.textContent = txt;
    if (color) s.style.color = color;
    if (window.OPTS && OPTS.reduce) s.style.animation = "none";
    s.style.left = (28 + Math.random() * 44) + "%";
    host.appendChild(s);
    setTimeout(() => s.remove(), 1000);
  },

  /* tiny tween helper (engine Juice kit, DOM edition) */
  tween(dur, fn, done) {
    const t0 = performance.now();
    (function step(t) {
      const k = Math.min(1, (t - t0) / dur);
      fn(k * k * (3 - 2 * k)); /* smoothstep */
      if (k < 1) requestAnimationFrame(step);
      else if (done) done();
    })(t0);
  },

  /* full-screen color flash (ability hits, big moments) */
  flash(color, dur) {
    const f = document.getElementById("flash");
    if (!f) return;
    f.style.background = color || "#fff";
    f.classList.remove("on");
    void f.offsetWidth;
    f.classList.add("on");
    clearTimeout(f._t);
    f._t = setTimeout(() => f.classList.remove("on"), dur || 160);
  },

  /* hit-stop: freeze the world for a beat on big hits */
  hitstop(ms) {
    if (window.OPTS && OPTS.reduce) return;
    const f = document.getElementById("fx");
    if (!f) return;
    f.classList.add("hitstop");
    setTimeout(() => f.classList.remove("hitstop"), ms || 90);
  }
};
