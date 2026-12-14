/*! Sutra interactions 1.0.0 · MIT
 * Framework-agnostic behaviour for Sutra components. Include once; it works on markup that is
 * already on the page and on markup added later (React, Angular, plain HTML), by event delegation
 * plus a MutationObserver. Nothing runs inside [inert]. Movement stops under prefers-reduced-motion.
 *   <script src="sutra.js" defer></script>     or     import "sutra-design-system/sutra.js";
 */
(function (root) {
  "use strict";
  if (typeof document === "undefined" || (root.Sutra && root.Sutra.version)) return;
  const doc = document;
  const $ = (s, el = doc) => el.querySelector(s);
  const $$ = (s, el = doc) => Array.from(el.querySelectorAll(s));
  const RM = () => root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const live = (el) => el && el.isConnected && !el.closest("[inert]");
  const parentWith = (el, sel) => { for (let p = el.parentElement; p; p = p.parentElement) { const f = p.querySelector(sel); if (f) return f; } return null; };
  const SPIN = '<svg class="un-spin" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-opacity=".25" stroke-width="2"/><path d="M14.5 8A6.5 6.5 0 0 0 8 1.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const fmt = (v, f) => f === "currency" ? v.toLocaleString("en-US", { style: "currency", currency: "USD" }) : f === "currency0" ? v.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }) : Math.round(v).toLocaleString("en-US");

  // ---------------------------------------------------------------- announcer
  let region;
  function say(msg) {
    if (!region) { region = doc.createElement("div"); region.setAttribute("aria-live", "polite"); region.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap"; doc.body.appendChild(region); }
    region.textContent = ""; setTimeout(() => (region.textContent = msg), 30);
  }

  // ---------------------------------------------------------------- visibility-aware timers
  const seen = new WeakMap();
  const io = "IntersectionObserver" in root ? new IntersectionObserver((es) => es.forEach((e) => { seen.set(e.target, e.isIntersecting); if (e.isIntersecting && e.target.__onSeen) { const f = e.target.__onSeen; e.target.__onSeen = null; f(); } }), { threshold: 0.15 }) : null;
  const watch = (el) => io && io.observe(el);
  const onSeen = (el, fn) => { if (!io) return fn(); el.__onSeen = fn; io.observe(el); };
  function every(el, ms, fn) {
    watch(el);
    const id = setInterval(() => { if (!el.isConnected) return clearInterval(id); if (seen.get(el) === false || doc.hidden) return; fn(); }, ms);
    return id;
  }

  // ================================================================ NUMBER FLOW
  function nfBuild(el) {
    const v = parseFloat(el.dataset.value || el.textContent.replace(/[^\d.-]/g, "")) || 0;
    el.dataset.value = v; el.setAttribute("aria-label", fmt(v, el.dataset.format)); el.setAttribute("role", "img");
    nfRender(el, v, true);
  }
  function nfRender(el, v, instant) {
    const s = fmt(v, el.dataset.format);
    const cols = $$(".un-nf-col, .un-nf-sym", el);
    if (cols.length !== s.length || cols.some((c, i) => c.classList.contains("un-nf-sym") !== !/\d/.test(s[i]))) {
      el.innerHTML = [...s].map((ch) => /\d/.test(ch) ? `<span class="un-nf-col" aria-hidden="true"><span class="un-nf-reel">${"0123456789".split("").map((d) => `<span>${d}</span>`).join("")}</span></span>` : `<span class="un-nf-sym" aria-hidden="true">${ch}</span>`).join("");
      instant = instant || !el.__built; el.__built = true;
    }
    $$(".un-nf-col, .un-nf-sym", el).forEach((c, i) => {
      if (c.classList.contains("un-nf-sym")) { c.textContent = s[i]; return; }
      const reel = c.firstChild;
      if (instant) { reel.style.transition = "none"; reel.offsetHeight; }
      reel.style.transform = `translateY(${-s[i] * 10}%)`;
      if (instant) requestAnimationFrame(() => (reel.style.transition = ""));
    });
  }
  function nfSet(el, v) { if (!el.__built) nfBuild(el); el.dataset.value = v; el.setAttribute("aria-label", fmt(v, el.dataset.format)); nfRender(el, v, false); }

  // ================================================================ INITS (run once per element)
  const INITS = {
    ".un-numflow": nfBuild,
    ".un-marquee": (el) => {
      const t = $(".un-marquee-track", el); if (!t || el.children.length > 1) return;
      const c = t.cloneNode(true); c.setAttribute("aria-hidden", "true"); el.appendChild(c);
    },
    ".un-roll": (el) => {
      const text = el.textContent; el.setAttribute("aria-label", text);
      el.innerHTML = [...text].map((ch, i) => `<span class="un-roll-ch" aria-hidden="true" style="--i:${i}"><span>${ch === " " ? "&nbsp;" : ch}</span><span>${ch === " " ? "&nbsp;" : ch}</span></span>`).join("");
    },
    ".un-reveal-text": (el) => {
      el.setAttribute("aria-label", el.textContent);
      el.innerHTML = el.textContent.split(/\s+/).map((w, i) => `<span class="un-rw" aria-hidden="true" style="--i:${i}">${w}</span>`).join(" ");
      revealObserve(el);
    },
    ".un-reveal": revealObserve,
    ".un-particles": (el) => {
      const n = +el.dataset.count || 20, meteors = el.classList.contains("un-particles--meteors");
      el.setAttribute("aria-hidden", "true");
      for (let i = 0; i < n; i++) {
        const p = doc.createElement("span");
        if (meteors) { p.className = "un-meteor"; p.style.left = Math.random() * 140 + "%"; p.style.animationDuration = 3 + Math.random() * 4 + "s"; p.style.animationDelay = -Math.random() * 7 + "s"; }
        else { p.className = "un-star"; p.style.left = Math.random() * 100 + "%"; p.style.top = Math.random() * 100 + "%"; const s = Math.random() < 0.15 ? 3 : 2; p.style.width = p.style.height = s + "px"; p.style.animationDuration = 2 + Math.random() * 3 + "s"; p.style.animationDelay = -Math.random() * 5 + "s"; }
        el.appendChild(p);
      }
    },
    ".un-pillnav": (el) => { pillMove(el, false); if ("ResizeObserver" in root) new ResizeObserver(() => pillMove(el, false)).observe(el); },
    ".un-toc": (el) => {
      const body = el.parentElement.querySelector(".un-tocframe-body"); if (!body) return;
      const update = () => { const secs = $$("section[id]", body); const top = body.getBoundingClientRect().top + body.clientHeight / 3; let cur = secs[0]; secs.forEach((s) => { if (s.getBoundingClientRect().top <= top) cur = s; }); if (body.scrollTop + body.clientHeight >= body.scrollHeight - 2) cur = secs[secs.length - 1]; $$("a", el).forEach((a) => (a.getAttribute("href") === "#" + cur.id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))); tocMarker(el); };
      body.addEventListener("scroll", () => requestAnimationFrame(update), { passive: true }); tocMarker(el);
    },
    ".un-scrollframe": (el) => {
      const body = $(".un-scrollframe-body", el); if (!body) return;
      const bar = $(".un-scrollprog", el), ring = $(".un-progring", el);
      const upd = () => {
        const p = body.scrollHeight > body.clientHeight ? body.scrollTop / (body.scrollHeight - body.clientHeight) : 0;
        if (bar) bar.style.setProperty("--p", p.toFixed(3));
        if (ring) { ring.style.setProperty("--p", p.toFixed(3)); ring.classList.toggle("is-shown", p > 0.1); ring.setAttribute("aria-label", `Back to top, ${Math.round(p * 100)}% read`); }
        $$(".un-parallax", body).forEach((px) => { const r = px.getBoundingClientRect(), b = body.getBoundingClientRect(); const rel = (r.top + r.height / 2 - b.top) / b.height; px.style.setProperty("--py", clamp(rel * 100 * (+px.dataset.speed || 0.4) + 30, 0, 100) + "%"); });
      };
      body.addEventListener("scroll", () => requestAnimationFrame(upd), { passive: true }); upd();
    },
    ".un-scrollarea": (el) => {
      const view = $(".un-scrollarea-view", el), thumb = $(".un-scrollarea-thumb", el), bar = $(".un-scrollarea-bar", el); if (!view || !thumb) return;
      const upd = () => {
        const h = bar.clientHeight, ratio = view.clientHeight / view.scrollHeight;
        thumb.style.height = Math.max(24, h * ratio) + "px";
        const max = view.scrollHeight - view.clientHeight, p = max ? view.scrollTop / max : 0;
        thumb.style.transform = `translateY(${p * (h - thumb.offsetHeight)}px)`;
        view.style.setProperty("--ft", view.scrollTop > 2 ? "24px" : "0px"); view.style.setProperty("--fb", view.scrollTop < max - 2 ? "24px" : "0px");
        bar.style.display = ratio >= 1 ? "none" : "";
      };
      view.addEventListener("scroll", () => requestAnimationFrame(upd), { passive: true }); upd();
    },
    ".un-pw": (el) => pwCheck(el),
    ".un-autosize": (el) => autosize($("input", el)),
    ".un-tokencount": (el) => tokCount(el),
    ".un-bulk": (el) => bulkUpdate(el),
    ".un-rating--readonly": (el) => {
      const v = parseFloat(getComputedStyle(el).getPropertyValue("--value")) || 0;
      $$(":scope > span:not(.un-text-subtle)", el).forEach((s, i) => {
        if (v >= i + 1) s.classList.add("is-full");
        else if (v > i) { s.classList.add("is-half"); const h = s.firstElementChild.cloneNode(true); h.classList.add("un-rating-half"); s.appendChild(h); }
      });
    },
    ".un-rating[role=radiogroup]": (el) => ratingPaint(el, ratingValue(el)),
    ".un-flap": (el) => { const v = el.textContent; el.setAttribute("aria-label", v); el.innerHTML = [...v].map((c) => `<span class="un-flap-ch" aria-hidden="true">${c === " " ? "&nbsp;" : c}</span>`).join(""); },
    ".un-scramble[data-auto]": (el) => onSeen(el, () => scramble(el)),
    ".un-typewriter": typewriter,
    ".un-live": liveChart,
    ".un-feed": feed,
    ".un-preloader-replay": (btn) => { const box = btn.parentElement; onSeen(box, () => preload(box)); },
    ".un-carousel": (el) => {
      const track = $(".un-carousel-track", el); if (!track) return;
      track.addEventListener("scroll", () => requestAnimationFrame(() => carouselSync(el)), { passive: true });
    },
    ".un-compare": (el) => { const r = $(".un-compare-range", el); if (r) el.style.setProperty("--pos", r.value + "%"); },
  };
  function revealObserve(el) {
    const scroller = el.closest(".un-scrollframe-body");
    if (!("IntersectionObserver" in root) || RM()) return el.classList.add("is-in");
    const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); o.unobserve(e.target); } }), { root: scroller || null, threshold: 0.2 });
    o.observe(el);
  }
  const done = new WeakSet();
  const SEL = Object.keys(INITS);
  function hydrate(scope = doc) {
    const base = scope.nodeType === 1 ? scope : doc.documentElement;
    SEL.forEach((sel) => {
      const list = $$(sel, base); if (base.matches && base.matches(sel)) list.unshift(base);
      list.forEach((el) => { if (done.has(el)) return; if (el.closest("[inert]") && !/numflow|marquee|roll|flap|rating|particles|pillnav/.test(sel)) return; done.add(el); try { INITS[sel](el); } catch (err) { console.warn("Sutra:", sel, err); } });
    });
  }

  // ================================================================ HELPERS USED BY HANDLERS
  function pillMove(nav, animate = true) {
    const ind = $(".un-pillnav-ind", nav), cur = $("a[aria-current]", nav); if (!ind || !cur) return;
    if (!animate) ind.style.transition = "none";
    ind.style.width = cur.offsetWidth + "px"; ind.style.transform = `translateX(${cur.offsetLeft}px)`;
    if (!animate) { ind.offsetWidth; ind.style.transition = ""; }
  }
  function tocMarker(toc) { const m = $(".un-toc-marker", toc), a = $("a[aria-current]", toc); if (m && a) { m.style.transform = `translateY(${a.offsetTop}px)`; m.style.height = a.offsetHeight + "px"; } }
  function carouselSync(el) {
    const track = $(".un-carousel-track", el), slides = $$(".un-carousel-slide", el); if (!slides.length) return;
    const left = track.scrollLeft; let i = 0, best = Infinity;
    slides.forEach((s, n) => { const d = Math.abs(s.offsetLeft - track.offsetLeft - left); if (d < best) { best = d; i = n; } });
    if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 4) i = slides.length - 1;
    $$(".un-carousel-dots button", el).forEach((b, n) => (n === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
    const prev = $("[aria-label^='Previous']", el), next = $("[aria-label^='Next']", el);
    if (prev) prev.disabled = i === 0; if (next) next.disabled = i === slides.length - 1;
    el.__i = i;
  }
  function carouselGo(el, i) {
    const track = $(".un-carousel-track", el), slides = $$(".un-carousel-slide", el); if (!slides[i]) return;
    track.scrollTo({ left: slides[i].offsetLeft - track.offsetLeft, behavior: RM() ? "auto" : "smooth" });
    el.__i = i; setTimeout(() => carouselSync(el), RM() ? 0 : 400);
  }
  function pwCheck(el) {
    const input = $("input", el), v = input.value, rules = { len: v.length >= 12, num: /\d/.test(v), case: /[a-z]/.test(v) && /[A-Z]/.test(v), sym: /[^A-Za-z0-9]/.test(v) };
    $$("[data-rule]", el).forEach((li) => li.classList.toggle("is-met", rules[li.dataset.rule]));
    const n = Object.values(rules).filter(Boolean).length, lvl = !v ? 0 : Math.max(1, n), m = $(".un-strength", el);
    if (m) { m.dataset.level = lvl; $(".un-strength-label", m).textContent = ["", "Weak", "Fair", "Good", "Strong"][lvl]; }
  }
  function autosize(input) {
    if (!input) return;
    const s = doc.createElement("span"), cs = getComputedStyle(input);
    s.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font:${cs.font};letter-spacing:${cs.letterSpacing}`;
    s.textContent = input.value || input.placeholder || " "; doc.body.appendChild(s);
    input.style.width = Math.ceil(s.offsetWidth + 6) + "px"; s.remove();
  }
  function tokCount(el) {
    const ta = $("textarea", el), lim = +el.dataset.limit || 1000, n = Math.ceil(ta.value.trim().length / 4), p = n / lim;
    el.style.setProperty("--p", p.toFixed(3)); el.dataset.level = p > 1 ? "over" : p > 0.8 ? "warn" : "ok";
    $(".un-tokens-n", el).textContent = `${n} / ${lim} tokens`;
    const send = $("[aria-label^='Send']", el); if (send) { send.disabled = p > 1; send.setAttribute("aria-label", p > 1 ? "Send (prompt is over the limit)" : "Send"); }
  }
  function bulkUpdate(el) {
    const n = $$("input[type=checkbox]:checked", el).length, bar = $(".un-bulkbar", el);
    $(".un-bulk-count", el).textContent = `${n} selected`; bar.classList.toggle("is-shown", n > 0);
  }
  const ratingValue = (g) => { const c = $("[aria-checked=true]", g); return c ? $$("[role=radio]", g).indexOf(c) + 1 : 0; };
  function ratingPaint(g, v) { $$("[role=radio]", g).forEach((b, i) => b.classList.toggle("is-on", i < v)); }
  function ratingSet(g, v) {
    $$("[role=radio]", g).forEach((b, i) => { b.setAttribute("aria-checked", i + 1 === v); b.tabIndex = i + 1 === v || (!v && i === 0) ? 0 : -1; });
    ratingPaint(g, v); const out = $(".un-rating-label", g); if (out) out.textContent = v ? `${v} of 5` : "Not rated";
  }
  function knobSet(k, v) {
    v = clamp(Math.round(v), +k.getAttribute("aria-valuemin") || 0, +k.getAttribute("aria-valuemax") || 100);
    k.setAttribute("aria-valuenow", v); k.style.setProperty("--v", v); const o = $("output", k); if (o) o.textContent = v + (k.dataset.unit || "");
  }
  function slideSet(s, p, snap) {
    const thumb = $(".un-slide-thumb", s), fill = $(".un-slide-fill", s), max = s.clientWidth - thumb.offsetWidth - 8;
    s.classList.toggle("is-snap", !!snap);
    thumb.style.transform = `translateX(${p * max}px)`; fill.style.width = p * max + 48 + "px";
    s.setAttribute("aria-valuenow", Math.round(p * 100));
  }
  function slideDone(s) {
    slideSet(s, 1, true); s.classList.add("is-done"); const t = $(".un-slide-text", s); t.dataset.idle = t.dataset.idle || t.textContent; t.textContent = t.dataset.done; say(t.dataset.done);
    setTimeout(() => { if (!s.isConnected) return; s.classList.remove("is-done"); t.textContent = t.dataset.idle; slideSet(s, 0, true); }, 2600);
  }
  function sortableMove(item, dir) {
    const list = item.parentElement, sib = dir < 0 ? item.previousElementSibling : item.nextElementSibling; if (!sib) return;
    dir < 0 ? list.insertBefore(item, sib) : list.insertBefore(sib, item);
    renumber(list); item.focus();
    const items = $$(".un-sortable-item", list), pos = items.indexOf(item) + 1, name = item.textContent.trim().replace(/^\d+/, "");
    const lr = list.parentElement.querySelector(".un-sortable-live"); (lr ? (lr.textContent = `${name} moved to position ${pos} of ${items.length}`) : say(`${name} moved to position ${pos} of ${items.length}`));
  }
  const renumber = (list) => $$(".un-sortable-n", list).forEach((n, i) => (n.textContent = i + 1));

  function confetti(from, dots) {
    if (RM()) return;
    const r = from.getBoundingClientRect(), cols = [1, 2, 3, 4, 5, 6].map((i) => getComputedStyle(doc.documentElement).getPropertyValue(`--ds-chart-categorical-${i}`).trim() || ["#357DE8", "#82B536", "#F5CD47", "#E06C00", "#BF63F3", "#2898BD"][i - 1]);
    const ps = Array.from({ length: 70 }, () => {
      const el = doc.createElement("span"); el.className = "un-confetti-piece"; el.setAttribute("aria-hidden", "true");
      el.style.background = cols[(Math.random() * cols.length) | 0]; if (dots) { el.style.width = el.style.height = "7px"; el.style.borderRadius = "50%"; }
      doc.body.appendChild(el);
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6, sp = 7 + Math.random() * 9;
      return { el, x: r.left + r.width / 2, y: r.top + r.height / 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: Math.random() * 360, vr: (Math.random() - 0.5) * 24 };
    });
    const t0 = performance.now();
    (function step(t) {
      const k = (t - t0) / 1400;
      ps.forEach((p) => { p.vy += 0.35; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.el.style.transform = `translate(${p.x}px,${p.y}px) rotate(${p.rot}deg)`; p.el.style.opacity = 1 - Math.max(0, k - 0.6) / 0.4; });
      if (k < 1) requestAnimationFrame(step); else ps.forEach((p) => p.el.remove());
    })(t0);
  }
  function burst(btn) {
    if (RM()) return;
    const c = btn.classList.contains("un-like--star") ? "var(--ds-icon-warning)" : "var(--ds-icon-danger)";
    for (let i = 0; i < 8; i++) {
      const s = doc.createElement("span"); s.className = "un-burst"; s.style.background = c; btn.appendChild(s);
      const a = (i / 8) * Math.PI * 2; s.animate([{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${Math.cos(a) * 22}px,${Math.sin(a) * 22}px) scale(.2)`, opacity: 0 }], { duration: 450, easing: "cubic-bezier(.2,.8,.2,1)" }).onfinish = () => s.remove();
    }
  }
  function scramble(el) {
    if (el.__scr) return; const text = el.dataset.text || el.textContent; el.dataset.text = text; el.setAttribute("aria-label", text);
    if (RM()) return; el.__scr = 1;
    const G = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=<>"; let f = 0; const total = text.length * 2 + 8;
    (function tick() {
      const settled = Math.max(0, f - 8) / 2;
      el.innerHTML = [...text].map((ch, i) => i < settled || ch === " " ? ch : `<span class="is-glyph">${G[(Math.random() * G.length) | 0]}</span>`).join("");
      if (++f <= total) setTimeout(tick, 32); else { el.textContent = text; el.__scr = 0; }
    })();
  }
  function typewriter(el) {
    let words; try { words = JSON.parse(el.dataset.words); } catch (e) { return; }
    el.setAttribute("aria-label", words.join(", ")); if (RM()) return;
    let w = 0, i = words[0].length, phase = "hold", wait = 1400;
    const tick = () => {
      if (!el.isConnected) return;
      if (phase === "hold") { wait -= 60; if (wait <= 0) phase = "del"; return setTimeout(tick, 60); }
      if (phase === "del") { i--; if (i <= 0) { i = 0; w = (w + 1) % words.length; phase = "type"; } }
      else { i++; if (i >= words[w].length) { phase = "hold"; wait = 1400; } }
      el.textContent = words[w].slice(0, i) || "\u200b";
      setTimeout(tick, phase === "del" ? 35 : 60);
    };
    onSeen(el, () => setTimeout(tick, 60));
  }
  function stream(el, btn) {
    const words = el.dataset.text.split(" "); el.textContent = ""; el.classList.add("is-streaming"); if (btn) btn.disabled = true;
    if (RM()) { el.textContent = el.dataset.text; el.classList.remove("is-streaming"); if (btn) btn.disabled = false; return; }
    let i = 0; (function tick() { if (!el.isConnected) return; el.textContent = words.slice(0, ++i).join(" "); if (i < words.length) setTimeout(tick, 45 + Math.random() * 60); else { el.classList.remove("is-streaming"); if (btn) btn.disabled = false; } })();
  }
  function flapTo(el, val) {
    const cells = $$(".un-flap-ch", el), A = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:";
    el.setAttribute("aria-label", val); say(val);
    cells.forEach((c, i) => {
      const target = val[i] || " "; let cur = c.textContent.replace(" ", " ");
      if (RM()) { c.textContent = target === " " ? " " : target; return; }
      const step = () => { if (cur === target) return; let k = A.indexOf(cur); cur = A[(k + 1) % A.length]; c.textContent = cur === " " ? " " : cur; c.classList.remove("is-flip"); c.offsetWidth; c.classList.add("is-flip"); setTimeout(step, 30); };
      setTimeout(step, i * 25);
    });
  }
  function preload(box) {
    $$(".un-preloader", box).forEach((p) => {
      p.classList.remove("is-done");
      const c = $(".un-preloader-count", p), w = $(".un-preloader-words", p);
      if (RM()) { p.classList.add("is-done"); return; }
      if (c) { const t0 = performance.now(); (function s(t) { const k = Math.min(1, (t - t0) / 1600); c.textContent = Math.round((1 - Math.pow(1 - k, 3)) * 100); if (k < 1) requestAnimationFrame(s); else setTimeout(() => p.classList.add("is-done"), 150); })(t0); }
      else if (w) { const list = JSON.parse(w.dataset.words); let i = 0; w.textContent = list[0]; const id = setInterval(() => { i++; if (i < list.length) w.textContent = list[i]; else { clearInterval(id); p.classList.add("is-done"); } }, 420); }
      else setTimeout(() => p.classList.add("is-done"), 900);
    });
  }
  function liveChart(el) {
    const line = $(".un-live-line", el), area = $(".un-live-area", el), dot = $(".un-live-dot", el), out = $(".un-live-value", el);
    const plot = line.ownerSVGElement, H = 140, N = 60; let W = 480; const pts = Array.from({ length: N }, (_, i) => 1100 + Math.sin(i / 5) * 120 + Math.random() * 80);
    const draw = () => {
      const w = Math.round(plot.getBoundingClientRect().width); if (w > 0 && w !== W) { W = w; plot.setAttribute("viewBox", `0 0 ${W} ${H}`); }
      const lo = 900, hi = 1600, x = (i) => (i / (N - 1)) * W, y = (p) => H - ((p - lo) / (hi - lo)) * H;
      const d = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p).toFixed(1)}`).join("");
      line.setAttribute("d", d); area.setAttribute("d", `${d}L${W} ${H}L0 ${H}Z`);
      dot.setAttribute("cx", W); dot.setAttribute("cy", y(pts[N - 1]).toFixed(1)); out.textContent = Math.round(pts[N - 1]).toLocaleString("en-US");
    };
    draw(); if ("ResizeObserver" in root) new ResizeObserver(draw).observe(plot);
    el.__paused = RM();
    const pb = $(".un-live-pause", el); if (pb) livePause(pb, el.__paused);
    every(el, 1000, () => { if (el.__paused) return; const last = pts[pts.length - 1]; pts.push(clamp(last + (Math.random() - 0.48) * 90, 950, 1550)); pts.shift(); draw(); });
  }
  const LIVE_ICON = { pause: '<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="3"/>', play: '<path fill="currentColor" d="M8 5.5v13l10.5-6.5Z"/>' };
  function livePause(pb, paused) {
    const ic = pb.querySelector("svg"); if (ic) ic.innerHTML = LIVE_ICON[paused ? "play" : "pause"];
    pb.setAttribute("aria-pressed", paused); pb.lastChild.textContent = paused ? "Play" : "Pause";
  }
  function feed(el) {
    const list = $(".un-feed-list", el); if (!list || RM()) return;
    const pool = [["KI", "orange", "comment", "Kenji Ito commented on DS-222", "“Arrow keys feel right now.”"], ["", "", "deploy", "Preview deploy #413 succeeded", "sutra-web 2.4.1"], ["MC", "purple", "status", "Maya Cohen moved DS-219 to Review", ""], ["SL", "green", "comment", "Sara Lind commented on DS-221", "“Half stars read well.”"]];
    let n = 0;
    every(el, 4500, () => {
      if (n >= 6) return; const [a, c, t, h, s] = pool[n++ % pool.length];
      const li = doc.createElement("li"); li.className = "un-feed-item is-new"; li.dataset.type = t;
      li.innerHTML = `${a ? `<span class="un-avatar un-avatar--s un-avatar--${c}">${a}</span>` : `<span class="un-feed-sys"><svg class="ic" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg></span>`}<span class="un-feed-text"><b>${h}</b>${s ? `<small>${s}</small>` : ""}</span><time>now</time>`;
      const f = $(".un-chip[aria-pressed=true]", el); if (f && f.dataset.filter !== "all" && f.dataset.filter !== t) li.hidden = true;
      list.prepend(li); if (list.children.length > 7) list.lastElementChild.remove();
    });
  }
  function videoTick(v) {
    const seek = $(".un-video-seek", v), t = $(".un-video-time", v), s = +seek.value;
    t.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    seek.style.background = `linear-gradient(90deg,#fff ${(s / seek.max) * 100}%,rgba(255,255,255,.3) 0)`;
  }
  function videoPlay(v, on) {
    v.classList.toggle("is-playing", on); const b = $(".un-video-play", v); b.setAttribute("aria-label", on ? "Pause" : "Play");
    clearInterval(v.__iv); clearTimeout(v.__idle); v.classList.remove("is-idle");
    if (on) { v.__iv = setInterval(() => { const s = $(".un-video-seek", v); if (!v.isConnected) return clearInterval(v.__iv); if (+s.value >= +s.max) { s.value = 0; videoPlay(v, false); } else s.value = +s.value + 1; videoTick(v); }, 1000); videoIdle(v); }
  }
  function videoIdle(v) { clearTimeout(v.__idle); v.classList.remove("is-idle"); if (v.classList.contains("is-playing")) v.__idle = setTimeout(() => v.classList.add("is-idle"), 2000); }
  function voice(v, on) {
    const btn = $(".un-voice-btn", v); clearInterval(v.__iv);
    if (on) {
      v.dataset.state = "rec"; btn.setAttribute("aria-pressed", "true"); btn.setAttribute("aria-label", "Stop recording"); say("Recording");
      const bars = $$(".un-voice-meter i", v), t0 = Date.now(), time = $(".un-voice-time", v);
      v.__iv = setInterval(() => {
        if (!v.isConnected) return clearInterval(v.__iv);
        bars.forEach((b, i) => b.style.setProperty("--h", (RM() ? 30 : 12 + Math.abs(Math.sin(Date.now() / 180 + i * 0.7)) * 60 + Math.random() * 28) + "%"));
        const s = Math.floor((Date.now() - t0) / 1000); time.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; v.__len = time.textContent;
      }, 50);
    } else {
      v.dataset.state = "clip"; btn.setAttribute("aria-pressed", "false"); btn.setAttribute("aria-label", "Record again");
      $(".un-voice-len", v).textContent = v.__len || "0:01"; say(`Recording stopped, ${v.__len || "0:01"} clip ready`);
    }
  }
  function ptransGo(box, link) {
    if (link.hasAttribute("aria-current") || box.__busy) return;
    const page = $(".un-ptrans-page", box), names = ["Home", "Work", "About"], i = +link.dataset.page;
    const swap = () => { page.innerHTML = `<b class="un-h-l" tabindex="-1">${names[i]}</b><p class="un-text-subtle">${["Tokens are the smallest decisions in Sutra. Components only read tokens, so a theme change reaches every screen at once.", "Selected work: a design system for web and iPhone, a dashboard kit and an AI chat template.", "Sutra is built and maintained in the open. Every example is live and every token is documented."][i]}</p>`; $$("a[data-page]", box).forEach((a) => (a === link ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"))); $("b", page).focus({ preventScroll: true }); };
    if (RM()) return swap();
    box.__busy = true; box.classList.remove("is-uncovering"); box.classList.add("is-covering");
    setTimeout(() => { swap(); box.classList.remove("is-covering"); box.classList.add("is-uncovering"); setTimeout(() => { box.classList.remove("is-uncovering"); box.__busy = false; }, 650); }, 650);
  }
  function imagegen(box, btn) {
    const pct = $(".un-imagegen-pct", box); box.dataset.state = "busy"; btn.disabled = true; let p = 0;
    if (RM()) { box.dataset.state = "done"; box.style.setProperty("--p", 1); pct.textContent = "100%"; btn.disabled = false; return; }
    const id = setInterval(() => { if (!box.isConnected) return clearInterval(id); p = Math.min(1, p + 0.02 + Math.random() * 0.03); box.style.setProperty("--p", p.toFixed(3)); pct.textContent = Math.round(p * 100) + "%"; if (p >= 1) { clearInterval(id); box.dataset.state = "done"; btn.disabled = false; say("Image ready"); } }, 80);
  }
  function statusRun(btn) {
    if (btn.getAttribute("aria-busy") === "true" || btn.classList.contains("is-done")) return;
    const lab = $(".un-status-label", btn), idle = lab.textContent, ms = +btn.dataset.ms || 1500, fill = $(".un-status-fill", btn), icon = $(":scope > .ic", btn);
    btn.dataset.idle = idle; btn.style.width = btn.offsetWidth + "px";
    btn.setAttribute("aria-busy", "true"); lab.textContent = btn.dataset.busy + "…"; if (!$(".un-spin", btn)) (icon || lab).insertAdjacentHTML("beforebegin", SPIN);
    say(btn.dataset.busy); requestAnimationFrame(() => (btn.style.width = ""));
    if (fill) { const t0 = performance.now(); (function s(t) { const k = Math.min(1, (t - t0) / ms); fill.style.width = k * 100 + "%"; if (k < 1 && btn.isConnected) requestAnimationFrame(s); })(t0); }
    setTimeout(() => {
      btn.removeAttribute("aria-busy"); $(".un-spin", btn)?.remove(); btn.classList.add("is-done");
      if (icon) icon.outerHTML = '<svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-swapped="1"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
      lab.textContent = btn.dataset.done; say(btn.dataset.done);
      const pay = btn.closest(".un-paystatus"); if (pay) { const rc = $(".un-receipt", pay); rc.style.height = $(".un-receipt-paper", rc).offsetHeight + "px"; pay.classList.add("is-paid"); return; }
      setTimeout(() => { if (!btn.isConnected) return; btn.classList.remove("is-done"); lab.textContent = idle; if (fill) fill.style.width = 0; const sw = $("[data-swapped]", btn); if (sw && icon) sw.replaceWith(icon); }, 2600);
    }, ms);
  }
  function copyRun(btn) {
    const text = btn.dataset.copyText || "";
    const ok = () => { btn.classList.add("is-done"); const l = $(".un-copy-label", btn); if (l) { l.dataset.idle = l.dataset.idle || l.textContent; l.textContent = l.dataset.done || "Copied"; } say("Copied"); clearTimeout(btn.__t); btn.__t = setTimeout(() => { btn.classList.remove("is-done"); if (l) l.textContent = l.dataset.idle; }, 2000); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, ok); else ok();
  }
  function holdStart(h) {
    if (h.classList.contains("is-done")) return;
    const fill = $(".un-hold-fill", h), ms = +h.dataset.hold || 1200, t0 = performance.now();
    h.classList.add("is-holding"); cancelAnimationFrame(h.__raf);
    const s = (t) => { const k = Math.min(1, (t - t0) / ms); fill.style.transform = `scaleX(${k})`; if (k < 1) h.__raf = requestAnimationFrame(s); else holdDone(h); };
    h.__raf = requestAnimationFrame(s);
  }
  function holdEnd(h) {
    if (!h.classList.contains("is-holding") || h.classList.contains("is-done")) return;
    cancelAnimationFrame(h.__raf); h.classList.remove("is-holding"); const f = $(".un-hold-fill", h);
    f.animate([{ transform: f.style.transform }, { transform: "scaleX(0)" }], { duration: 250, easing: "ease-out" }); f.style.transform = "scaleX(0)";
  }
  function holdDone(h) {
    h.classList.add("is-done"); const l = $("[data-done]", h); l.dataset.idle = l.textContent; l.textContent = l.dataset.done; say(l.dataset.done);
    setTimeout(() => { if (!h.isConnected) return; h.classList.remove("is-done", "is-holding"); l.textContent = l.dataset.idle; $(".un-hold-fill", h).style.transform = "scaleX(0)"; }, 2600);
  }
  function megaOpen(mega, btn) {
    const stage = $(".un-mega-stage", mega);
    $$(".un-mega-bar > button", mega).forEach((b) => b.setAttribute("aria-expanded", b === btn));
    $$(".un-mega-panel", mega).forEach((p) => p.classList.toggle("is-active", btn && p.id === btn.dataset.panel));
    if (!btn) { stage.classList.remove("is-open"); stage.style.width = stage.style.height = "0px"; return; }
    const panel = $(".un-mega-panel.is-active", mega), x = btn.offsetLeft - $(".un-mega-bar", mega).offsetLeft - 80 + 8;
    const first = !stage.classList.contains("is-open");
    if (first) stage.style.transition = "opacity var(--ds-duration-short)";
    stage.style.width = panel.offsetWidth + "px"; stage.style.height = panel.offsetHeight + "px"; stage.style.transform = `translateX(${Math.max(0, x)}px)`;
    if (first) { stage.offsetWidth; stage.style.transition = ""; }
    stage.classList.add("is-open");
  }
  function menubarOpen(bar, btn, focusFirst) {
    $$(".un-menubar-menu > button", bar).forEach((b) => b.setAttribute("aria-expanded", b === btn));
    bar.__open = !!btn;
    if (btn && focusFirst) { const it = $(".un-menu-item", btn.nextElementSibling); if (it) { it.tabIndex = -1; it.focus(); } }
  }
  function xcardToggle(card, open) {
    const wrap = card.parentElement;
    const first = card.getBoundingClientRect();
    card.classList.toggle("is-open", open); wrap.classList.toggle("has-open", open); card.setAttribute("aria-expanded", open);
    if (!RM()) { const last = card.getBoundingClientRect(); card.animate([{ transform: `translate(${first.left - last.left}px,${first.top - last.top}px) scale(${first.width / last.width},${first.height / last.height})`, transformOrigin: "top left" }, { transform: "none", transformOrigin: "top left" }], { duration: 400, easing: "cubic-bezier(.16,1,.3,1)" }); }
    if (open) $(".un-xcard-close", card).focus({ preventScroll: true }); else card.focus({ preventScroll: true });
  }
  function deckNext(deck, dir) {
    const cards = $$(".un-deck-card", deck).sort((a, b) => +getComputedStyle(a).getPropertyValue("--i") - +getComputedStyle(b).getPropertyValue("--i"));
    const top = cards[0]; if (!top || deck.__busy) return; deck.__busy = true;
    top.style.transition = RM() ? "none" : "transform 380ms cubic-bezier(.4,0,1,1), opacity 380ms";
    top.style.transform = `translateX(${dir * 140}%) rotate(${dir * 18}deg)`; top.style.opacity = 0;
    say(`${top.getAttribute("aria-label")} ${dir > 0 ? "saved" : "skipped"}`);
    setTimeout(() => {
      cards.forEach((c, i) => c.style.setProperty("--i", i === 0 ? cards.length - 1 : i - 1));
      top.style.transition = "none"; top.style.transform = ""; top.style.opacity = ""; top.offsetWidth; top.style.transition = ""; deck.__busy = false;
    }, RM() ? 0 : 380);
  }
  function donutHot(d, name) {
    $$(".un-donut-seg", d).forEach((s) => s.classList.toggle("is-hot", !!name && s.dataset.name === name));
    const c = $(".un-donut-center", d), seg = name && $(`.un-donut-seg[data-name="${name}"]`, d);
    if (!c.__idle) c.__idle = c.innerHTML;
    if (seg) { const v = +seg.dataset.value, tot = $$(".un-donut-seg:not(.is-hidden)", d).reduce((s, x) => s + +x.dataset.value, 0); c.innerHTML = `<b>$${v.toLocaleString("en-US")}</b><small>${name} · ${Math.round((v / tot) * 100)}%</small>`; }
    else c.innerHTML = c.__idle;
  }
  function donutLayout(d) {
    const segs = $$(".un-donut-seg", d), vis = segs.filter((s) => !s.classList.contains("is-hidden")), tot = vis.reduce((s, x) => s + +x.dataset.value, 0);
    let a = 0; segs.forEach((s) => { const hid = s.classList.contains("is-hidden"); const p = hid || !tot ? 0 : (+s.dataset.value / tot) * 100; const len = Math.max(p - 1, 0); s.setAttribute("stroke-dasharray", `${len} ${100 - len}`); s.setAttribute("stroke-dashoffset", 25 - a); a += p; s.style.transition = RM() ? "none" : "stroke-dasharray 500ms cubic-bezier(.16,1,.3,1), stroke-dashoffset 500ms cubic-bezier(.16,1,.3,1), opacity 200ms"; });
    const c = $(".un-donut-center", d); c.__idle = `<b>$${tot.toLocaleString("en-US")}</b><small>${vis.length === segs.length ? "Total spend" : "Selected spend"}</small>`; c.innerHTML = c.__idle;
    $$(".un-donut-legend button", d).forEach((b) => { const s = segs.find((x) => x.dataset.name === b.dataset.name); $("span", b).textContent = s.classList.contains("is-hidden") || !tot ? "–" : Math.round((+s.dataset.value / tot) * 100) + "%"; });
  }
  function treegridToggle(btn) {
    const tr = btn.closest("tr"), open = tr.getAttribute("aria-expanded") !== "false", lvl = (r) => parseFloat(($(".un-tree-cell", r) || {}).style?.paddingLeft || 0);
    tr.setAttribute("aria-expanded", !open); btn.setAttribute("aria-label", open ? "Expand" : "Collapse");
    const base = lvl(tr); let r = tr.nextElementSibling;
    while (r && lvl(r) > base) { r.hidden = open; r = r.nextElementSibling; }
  }
  function tableSort(btn) {
    const th = btn.closest("th"), table = th.closest("table"), idx = [...th.parentElement.children].indexOf(th), body = table.tBodies[0];
    const dir = btn.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
    $$("th button[aria-sort]", table).forEach((b) => b.setAttribute("aria-sort", "none")); btn.setAttribute("aria-sort", dir);
    const val = (r) => { const t = (r.children[idx]?.textContent || "").trim(); const n = parseFloat(t.replace(/[^\d.-]/g, "")); return /^[\d$,.\s%-]+$/.test(t) && !isNaN(n) ? n : t.toLowerCase(); };
    const rows = [...body.rows].sort((a, b) => { const x = val(a), y = val(b); return (x > y ? 1 : x < y ? -1 : 0) * (dir === "ascending" ? 1 : -1); });
    rows.forEach((r) => body.appendChild(r));
    const svg = $("svg", btn) || $("th button svg", table); if (svg) { btn.appendChild(svg); svg.style.transform = dir === "descending" ? "rotate(180deg)" : ""; }
    say(`Sorted by ${btn.textContent.trim()}, ${dir}`);
  }
  function stepNumber(container, delta) {
    const inp = $("input", container), out = $("output", container);
    if (inp) { const min = container.dataset.min != null ? +container.dataset.min : 1, max = container.dataset.max != null ? +container.dataset.max : 500; const v = clamp((parseFloat(inp.value.replace(/,/g, "")) || 0) + delta, min, max); inp.value = v; inp.dispatchEvent(new Event("input", { bubbles: true })); return; }
    if (out) { const m = out.textContent.match(/-?\d+/); if (!m) return; const v = Math.max(0, +m[0] + delta); out.textContent = out.textContent.replace(/-?\d+/, v).replace(/\bguests?\b/, v === 1 ? "guest" : "guests"); say(out.textContent); }
  }
  function iosStep(stepper, delta) {
    const cell = stepper.closest(".ios-cell"), text = cell && $(".ios-cell-text", cell); if (!text) return;
    const m = text.textContent.match(/-?\d+/); if (!m) return; const min = stepper.dataset.min != null ? +stepper.dataset.min : /night/i.test(text.textContent) ? 1 : 0;
    const v = Math.max(min, +m[0] + delta); text.textContent = text.textContent.replace(/-?\d+/, v);
    const dec = $("[aria-label=Decrease]", stepper); if (dec) dec.disabled = v <= min; say(text.textContent);
  }
  function dismiss(el) {
    if (!el) return;
    const done = () => { el.hidden = true; el.classList.remove("is-dismissed"); };
    if (RM()) return done();
    el.classList.add("is-dismissed"); setTimeout(done, 260);
  }
  function inlineToRead(wrap, value) {
    const field = wrap.closest(".un-field") || wrap.parentElement, span = doc.createElement("span");
    span.className = "un-inline-read"; span.tabIndex = 0; span.textContent = value; wrap.replaceWith(span); span.focus();
  }
  function inlineToEdit(span) {
    const v = span.textContent, d = doc.createElement("div");
    d.innerHTML = `<div class="un-input un-input--focus"><input aria-label="${span.closest(".un-field")?.querySelector(".un-label")?.textContent || "Value"}"></div><div class="un-inline-actions"><button class="un-btn un-btn--icon un-btn--compact" aria-label="Confirm"><svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button><button class="un-btn un-btn--icon un-btn--compact" aria-label="Cancel"><svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
    const inp = $("input", d); inp.value = v; inp.defaultValue = v; span.replaceWith(d); inp.focus(); inp.select();
  }
  function addToken(input) {
    const v = input.value.trim().replace(/,$/, ""); if (!v) return;
    const bad = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), t = doc.createElement("span");
    t.className = "un-tag un-tag--rounded" + (bad ? " un-tag--invalid" : "");
    t.innerHTML = `${v.replace(/</g, "&lt;")}<button aria-label="Remove ${v.replace(/"/g, "")}"><svg class="ic" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
    input.before(t); input.value = ""; say(`${v} added`);
  }
  function cmdkFilter(input) {
    const box = input.closest(".un-cmdk"), q = input.value.toLowerCase().trim();
    const items = $$(".un-cmdk-list .un-menu-item", box);
    items.forEach((it) => { it.hidden = q && !it.textContent.toLowerCase().includes(q); });
    $$(".un-cmdk-list .un-menu-heading", box).forEach((h) => { let n = h.nextElementSibling, any = false; while (n && !n.classList.contains("un-menu-heading")) { if (n.classList.contains("un-menu-item") && !n.hidden) any = true; n = n.nextElementSibling; } h.hidden = !any; });
    cmdkActive(box, items.find((i) => !i.hidden));
  }
  function cmdkActive(box, item) {
    $$(".un-cmdk-list .un-menu-item", box).forEach((i) => { const on = i === item; i.classList.toggle("un-menu-item--active", on); i.setAttribute("aria-selected", on); });
    item && item.scrollIntoView({ block: "nearest" });
  }
  const EXTRA = /^(invite|create|add)\b/i;
  function comboFilter(input) {
    const cb = input.closest("[role=combobox]"), id = cb.getAttribute("aria-controls"), list = id ? doc.getElementById(id) : parentWith(cb, "[role=listbox]"); if (!list) return;
    const q = input.value.toLowerCase().trim();
    $$("[role=option]", list).forEach((o) => {
      if (EXTRA.test(o.textContent.trim())) { o.hidden = !q; const w = doc.createTreeWalker(o, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) n.nodeValue = n.nodeValue.replace(/“[^”]*”/, `“${input.value.trim()}”`); return; }
      o.hidden = !!q && !o.textContent.toLowerCase().includes(q);
    });
    cb.setAttribute("aria-expanded", "true"); list.hidden = false;
  }

  // ================================================================ CLICK
  doc.addEventListener("click", (e) => {
    const t = e.target; if (!(t instanceof Element) || !live(t)) return;
    let el;

    // ---- outside clicks close things the user opened
    $$(".un-dropdown > [data-sutra-open][aria-expanded=true], .un-stack > [data-sutra-open][aria-expanded=true]").forEach((b) => { if (!b.parentElement.contains(t)) { b.setAttribute("aria-expanded", "false"); b.removeAttribute("data-sutra-open"); } });
    $$(".un-fab.is-open").forEach((f) => { if (!f.contains(t)) fabSet(f, false); });
    $$(".un-menubar").forEach((b) => { if (b.__open && !b.contains(t)) menubarOpen(b, null); });
    $$(".un-mega").forEach((m) => { if (!m.contains(t) || t === m) megaOpen(m, null); });
    $$(".un-xsearch.is-open").forEach((x) => { if (!x.contains(t) && !$("input", x).value) xsearchSet(x, false); });

    // ---- stage reset buttons inside docs are not ours
    if ((el = t.closest(".un-copy"))) return copyRun(el);
    if ((el = t.closest(".un-status-btn"))) return statusRun(el);
    if ((el = t.closest(".un-burger, .un-iconswap"))) { const on = el.getAttribute("aria-pressed") !== "true"; el.setAttribute("aria-pressed", on); el.dataset.labelOff = el.dataset.labelOff || el.getAttribute("aria-label"); el.setAttribute("aria-label", on ? el.dataset.labelOn : el.dataset.labelOff); return; }
    if ((el = t.closest(".un-like"))) {
      const on = el.getAttribute("aria-pressed") !== "true", c = $(".un-like-count", el), n = +c.textContent.replace(/\D/g, "") + (on ? 1 : -1);
      el.setAttribute("aria-pressed", on); c.textContent = n; el.setAttribute("aria-label", el.getAttribute("aria-label").replace(/^\w+/, on ? (el.classList.contains("un-like--star") ? "Starred" : "Liked") : el.classList.contains("un-like--star") ? "Star" : "Like").replace(/\d[\d,]*/, n.toLocaleString("en-US")));
      if (on) burst(el); return;
    }
    if ((el = t.closest(".un-fab-main"))) return fabSet(el.closest(".un-fab"), el.getAttribute("aria-expanded") !== "true");
    if ((el = t.closest(".un-fab-item"))) { say(el.dataset.tip); return fabSet(el.closest(".un-fab"), false); }
    if ((el = t.closest(".un-bell"))) { el.dataset.count = 0; $(".un-bell-count", el).textContent = ""; el.setAttribute("aria-label", "Notifications, none unread"); return; }
    if ((el = t.closest(".un-bell-sim"))) { const b = parentWith(el, ".un-bell"); const n = +b.dataset.count + 1; b.dataset.count = n; $(".un-bell-count", b).textContent = n > 99 ? "99+" : n; b.setAttribute("aria-label", `Notifications, ${n} unread`); b.classList.remove("is-ringing"); b.offsetWidth; b.classList.add("is-ringing"); say(`${n} unread notifications`); return; }
    if ((el = t.closest(".un-bulk-clear"))) { const b = el.closest(".un-bulk"); $$("input[type=checkbox]", b).forEach((i) => (i.checked = false)); bulkUpdate(b); return; }
    if ((el = t.closest(".un-rating[role=radiogroup] [role=radio]"))) { const g = el.closest(".un-rating"), v = $$("[role=radio]", g).indexOf(el) + 1; ratingSet(g, el.getAttribute("aria-checked") === "true" ? 0 : v); return; }
    if ((el = t.closest(".un-pw-toggle"))) { const inp = $("input", el.closest(".un-input")), show = inp.type === "password"; inp.type = show ? "text" : "password"; el.setAttribute("aria-pressed", show); el.setAttribute("aria-label", show ? "Hide password" : "Show password"); return; }
    if ((el = t.closest(".un-xsearch > button"))) { const x = el.parentElement; xsearchSet(x, !x.classList.contains("is-open")); return; }
    if ((el = t.closest(".un-pillnav a"))) { e.preventDefault(); const nav = el.closest(".un-pillnav"); $$("a", nav).forEach((a) => (a === el ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"))); pillMove(nav); return; }
    if ((el = t.closest(".un-mega-bar > button"))) { const m = el.closest(".un-mega"); megaOpen(m, el.getAttribute("aria-expanded") === "true" ? null : el); return; }
    if ((el = t.closest(".un-mega-item"))) { e.preventDefault(); megaOpen(el.closest(".un-mega"), null); return; }
    if ((el = t.closest(".un-menubar-menu > button"))) { const bar = el.closest(".un-menubar"); menubarOpen(bar, el.getAttribute("aria-expanded") === "true" ? null : el); return; }
    if ((el = t.closest(".un-menubar .un-menu-item"))) { const bar = el.closest(".un-menubar"); say(el.textContent.trim()); const trig = el.closest(".un-menubar-menu").firstElementChild; menubarOpen(bar, null); trig.focus(); return; }
    if ((el = t.closest(".un-toc a"))) { e.preventDefault(); const toc = el.closest(".un-toc"), body = toc.parentElement.querySelector(".un-tocframe-body"), sec = body && body.querySelector(el.getAttribute("href")); if (sec) { body.scrollTo({ top: sec.offsetTop - body.offsetTop - 8, behavior: RM() ? "auto" : "smooth" }); } $$("a", toc).forEach((a) => (a === el ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))); tocMarker(toc); return; }
    if ((el = t.closest(".un-progring"))) { const b = el.parentElement.querySelector(".un-scrollframe-body"); b.scrollTo({ top: 0, behavior: RM() ? "auto" : "smooth" }); return; }
    if ((el = t.closest("[data-island]"))) { const seg = el.closest(".un-segmented"); segSelect(seg, el); const isl = parentWith(seg, ".un-island"); isl.dataset.state = el.dataset.island; say(el.dataset.island === "idle" ? "No live activity" : `${el.textContent} activity`); return; }
    if ((el = t.closest(".un-island"))) { if (el.dataset.state !== "idle") { el.dataset.state = "idle"; const seg = parentWith(el, ".un-segmented"); if (seg) segSelect(seg, $("[data-island=idle]", seg)); say("No live activity"); } return; }
    if ((el = t.closest(".un-xcard-close"))) { e.stopPropagation(); return xcardToggle(el.closest(".un-xcard"), false); }
    if ((el = t.closest(".un-xcard"))) { if (!el.classList.contains("is-open") && !t.closest(".un-xcard-more")) xcardToggle(el, true); return; }
    if ((el = t.closest(".un-deck-prev, .un-deck-next"))) { const deck = parentWith(el, ".un-deck"); return deckNext(deck, el.classList.contains("un-deck-next") ? 1 : -1); }
    if ((el = t.closest(".un-marquee-pause"))) { const on = el.getAttribute("aria-pressed") !== "true"; el.setAttribute("aria-pressed", on); $$(".un-marquee", el.parentElement).forEach((m) => m.classList.toggle("is-paused", on)); el.lastChild.textContent = on ? "Play motion" : "Pause motion"; return; }
    if ((el = t.closest(".un-feed .un-chip[data-filter]"))) { const f = el.closest(".un-feed"); $$(".un-chip[data-filter]", f).forEach((c) => c.setAttribute("aria-pressed", c === el)); $$(".un-feed-item", f).forEach((i) => (i.hidden = el.dataset.filter !== "all" && i.dataset.type !== el.dataset.filter)); return; }
    if ((el = t.closest(".un-flip"))) { el.setAttribute("aria-pressed", el.getAttribute("aria-pressed") !== "true"); return; }
    if ((el = t.closest(".un-video-big, .un-video-play"))) { const v = el.closest(".un-video"); videoPlay(v, !v.classList.contains("is-playing")); return; }
    if ((el = t.closest(".un-video-cc"))) { el.setAttribute("aria-pressed", el.getAttribute("aria-pressed") !== "true"); return; }
    if ((el = t.closest(".un-video-fs"))) { const v = el.closest(".un-video"); if (doc.fullscreenElement) doc.exitFullscreen(); else v.requestFullscreen && v.requestFullscreen().catch(() => {}); return; }
    if ((el = t.closest(".un-paycard-toggle"))) {
      const card = parentWith(el, ".un-paycard"), on = el.getAttribute("aria-pressed") !== "true", num = $(".un-paycard-num", card), cvc = $(".un-paycard-cvc", card);
      el.setAttribute("aria-pressed", on); el.lastChild.textContent = on ? "Hide details" : "Show details"; card.classList.add("is-swapping");
      setTimeout(() => { num.textContent = on ? num.dataset.full : num.dataset.masked; cvc.textContent = on ? cvc.dataset.full : "•••"; card.classList.remove("is-swapping"); }, 150);
      clearTimeout(card.__t); if (on) card.__t = setTimeout(() => el.getAttribute("aria-pressed") === "true" && el.click(), 10000); return;
    }
    if ((el = t.closest(".un-numflow-demo"))) { const nf = parentWith(el, ".un-numflow"); const cur = +nf.dataset.value; const nv = el.dataset.random ? Math.round(cur * (0.6 + Math.random() * 0.9)) : Math.max(0, cur + +el.dataset.delta); nfSet(nf, nv); return; }
    if ((el = t.closest("[data-billing]"))) { const seg = el.closest(".un-segmented"); segSelect(seg, el); $$(".un-numflow[data-m]", seg.parentElement).forEach((n) => nfSet(n, +n.dataset[el.dataset.billing])); return; }
    if ((el = t.closest(".un-kanban-card"))) return;
    if ((el = t.closest(".un-donut-legend button"))) { const d = el.closest(".un-donut"), on = el.getAttribute("aria-pressed") !== "true"; if (!on && $$(".un-donut-legend [aria-pressed=true]", d).length === 1) return; el.setAttribute("aria-pressed", on); $(`.un-donut-seg[data-name="${el.dataset.name}"]`, d).classList.toggle("is-hidden", !on); donutLayout(d); return; }
    if ((el = t.closest(".un-live-pause"))) { const l = el.closest(".un-live"); l.__paused = !l.__paused; livePause(el, l.__paused); return; }
    if ((el = t.closest(".un-scramble-btn"))) { $$(".un-scramble", el.parentElement).forEach(scramble); return; }
    if ((el = t.closest(".un-stream-btn"))) { return stream(parentWith(el, ".un-stream"), el); }
    if ((el = t.closest(".un-reveal-replay"))) { const tx = parentWith(el, ".un-reveal-text"); tx.classList.remove("is-in"); const b = tx.closest(".un-scrollframe-body"); b.scrollTo({ top: 0, behavior: "auto" }); setTimeout(() => b.scrollTo({ top: tx.offsetTop - 40, behavior: RM() ? "auto" : "smooth" }), 50); setTimeout(() => tx.classList.add("is-in"), 500); return; }
    if ((el = t.closest(".un-flap-next"))) { const f = parentWith(el, ".un-flap"), vals = JSON.parse(f.dataset.values); f.__i = ((f.__i || 0) + 1) % vals.length; return flapTo(f, vals[f.__i]); }
    if ((el = t.closest(".un-preloader-replay"))) return preload(el.parentElement);
    if ((el = t.closest(".un-glow-toggle"))) { const g = el.closest(".un-glow"), on = el.getAttribute("aria-pressed") !== "true"; el.setAttribute("aria-pressed", on); g.dataset.active = on; return; }
    if ((el = t.closest(".un-confetti-btn"))) { confetti(el, el.dataset.shape === "dots"); say(el.textContent.trim() + " done"); return; }
    if ((el = t.closest(".un-ptrans a[data-page]"))) { e.preventDefault(); return ptransGo(el.closest(".un-ptrans"), el); }
    if ((el = t.closest("[data-style]")) && el.closest(".un-ptrans")) { const box = el.closest(".un-ptrans"); segSelect(el.closest(".un-segmented"), el); box.dataset.style = el.dataset.style; return; }
    if ((el = t.closest(".un-imagegen-btn"))) return imagegen(parentWith(el, ".un-imagegen"), el);
    if ((el = t.closest(".un-suggest-item"))) {
      const ta = $("textarea", parentWith(el, ".un-composer").closest(".un-composer")), text = el.textContent.trim();
      if (RM()) { ta.value = text; ta.focus(); return; }
      let i = 0; ta.value = ""; const id = setInterval(() => { ta.value = text.slice(0, (i += 3)); if (i >= text.length) { clearInterval(id); ta.focus(); ta.setSelectionRange(text.length, text.length); } }, 16); return;
    }
    if ((el = t.closest(".un-suggest-shuffle"))) {
      const sets = [["Audit this screen for contrast", "Turn this table into cards on mobile", "Write empty-state copy", "Suggest a dark-mode palette"], ["Draft release notes for 2.4", "Find unused tokens", "Explain this component's a11y", "Make this form shorter"], ["Summarise open design debt", "Compare two layouts", "Write a tooltip for Export", "Name these colour tokens"]];
      const box = el.closest(".un-suggest"); box.__s = ((box.__s || 0) + 1) % sets.length;
      $$(".un-suggest-item", box).forEach((b, i) => { const svg = $("svg", b); b.textContent = sets[box.__s][i]; if (svg) b.prepend(svg); b.style.animation = "none"; b.offsetWidth; b.style.animation = ""; }); return;
    }
    if ((el = t.closest(".un-toolcall-run"))) {
      const tc = parentWith(el, ".un-toolcall"), txt = $(".un-toolcall-text", tc); tc.dataset.state = "running"; txt.textContent = "Running…"; tc.open = true; el.disabled = true;
      setTimeout(() => { tc.dataset.state = "done"; txt.textContent = `Done · ${(0.6 + Math.random() * 0.6).toFixed(1)}s`; el.disabled = false; say("search_issues finished"); }, RM() ? 300 : 1400); return;
    }
    if ((el = t.closest(".un-approval-ok, .un-approval-deny"))) { const a = el.closest(".un-approval"), ok = el.classList.contains("un-approval-ok"); a.dataset.state = ok ? "approved" : "denied"; $(".un-approval-msg", a).textContent = ok ? "Approved. The agent is merging #418." : "Denied. The agent will not merge #418."; $(".un-approval-undo", a).focus(); clearTimeout(a.__t); a.__t = setTimeout(() => { const u = $(".un-approval-undo", a); if (u) u.disabled = true; }, 5000); return; }
    if ((el = t.closest(".un-approval-undo"))) { const a = el.closest(".un-approval"); a.dataset.state = "pending"; el.disabled = false; clearTimeout(a.__t); $(".un-approval-ok", a).focus(); say("Choice undone"); return; }
    if ((el = t.closest(".un-voice-btn"))) { const v = el.closest(".un-voice"); return voice(v, v.dataset.state !== "rec"); }
    if ((el = t.closest("[data-orb]"))) { const seg = el.closest(".un-segmented"); segSelect(seg, el); const orb = parentWith(seg, ".un-orb"); orb.dataset.state = el.dataset.orb; orb.setAttribute("aria-label", `Assistant is ${el.dataset.orb}`); return; }
    if ((el = t.closest(".un-cursor-card, .un-xg-item, .un-dock-item, .un-mega-logo"))) { if (el.getAttribute("href") === "#") e.preventDefault(); return; }

    // ---- existing components
    if ((el = t.closest(".un-segmented [role=radio], .un-segmented button, .un-cp-swatches [role=radio]"))) return segSelect(el.parentElement, el);
    if ((el = t.closest(".un-toolbar [role=radio]"))) return segSelect(el.parentElement, el);
    if ((el = t.closest("[role=menuitemradio]"))) { $$("[role=menuitemradio]", el.closest(".un-menu-group, .un-menu")).forEach((m) => m.setAttribute("aria-checked", m === el)); return; }
    if ((el = t.closest("[role=menuitemcheckbox]"))) { el.setAttribute("aria-checked", el.getAttribute("aria-checked") !== "true"); return; }
    if ((el = t.closest(".un-tab"))) { const list = el.parentElement; $$(".un-tab", list).forEach((b) => { b.setAttribute("aria-selected", b === el); if (b.getAttribute("role") === "tab") b.tabIndex = b === el ? 0 : -1; }); return; }
    if ((el = t.closest(".un-pagination .un-page:not([aria-hidden])"))) {
      const nav = el.closest(".un-pagination"), nums = $$(".un-page", nav).filter((b) => /^\d+$/.test(b.textContent.trim())), cur = nums.findIndex((b) => b.getAttribute("aria-current") === "page");
      let to = /^\d+$/.test(el.textContent.trim()) ? nums.indexOf(el) : /prev/i.test(el.getAttribute("aria-label") || "") ? cur - 1 : cur + 1; to = clamp(to, 0, nums.length - 1);
      nums.forEach((b, i) => (i === to ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
      const p = $("[aria-label^=Prev]", nav), n = $("[aria-label^=Next]", nav); if (p) p.disabled = to === 0; if (n) n.disabled = to === nums.length - 1; return;
    }
    if ((el = t.closest("button.un-cal-day"))) { $$(".un-cal-day", el.closest(".un-calendar, .un-cal-grid")).forEach((d) => { const on = d === el; d.classList.toggle("un-cal-day--selected", on); on ? d.setAttribute("aria-pressed", "true") : d.removeAttribute("aria-pressed"); }); return; }
    if ((el = t.closest(".un-dropdown > button[aria-expanded]"))) { const open = el.getAttribute("aria-expanded") !== "true"; el.setAttribute("aria-expanded", open); open ? el.setAttribute("data-sutra-open", "") : el.removeAttribute("data-sutra-open"); return; }
    if ((el = t.closest(".un-stack > button[aria-expanded]")) && el.nextElementSibling?.classList.contains("un-popup")) { const open = el.getAttribute("aria-expanded") !== "true"; el.setAttribute("aria-expanded", open); open ? el.setAttribute("data-sutra-open", "") : el.removeAttribute("data-sutra-open"); return; }
    if ((el = t.closest(".un-dropdown .un-menu-item"))) { const b = el.closest(".un-dropdown").firstElementChild; if (b.hasAttribute("data-sutra-open")) { b.setAttribute("aria-expanded", "false"); b.removeAttribute("data-sutra-open"); b.focus(); } say(el.textContent.trim()); return; }
    if ((el = t.closest("[role=listbox] [role=option]"))) {
      const list = el.closest("[role=listbox]");
      if (list.classList.contains("un-cmdk-list")) { cmdkActive(list.closest(".un-cmdk"), el); return; }
      $$("[role=option]", list).forEach((o) => { const on = o === el; o.classList.toggle("un-menu-item--selected", on); on ? o.setAttribute("aria-selected", "true") : o.removeAttribute("aria-selected"); });
      const text = ($(".un-menu-text > span", el) || $(".un-menu-text", el) || el).textContent.trim();
      const cb = list.id && $(`[aria-controls="${list.id}"]`); if (cb) { const i = $("input", cb); if (i && !EXTRA.test(text)) { i.value = text.split("\n")[0]; } return; }
      const sv = parentWith(list, ".un-select-value"); if (sv) sv.textContent = text; return;
    }
    if ((el = t.closest(".un-tree-row"))) {
      const li = el.closest("[role=treeitem]");
      if (li.hasAttribute("aria-expanded")) li.setAttribute("aria-expanded", li.getAttribute("aria-expanded") !== "true");
      else { $$(".un-tree-row--selected", el.closest(".un-tree")).forEach((r) => { r.classList.remove("un-tree-row--selected"); r.closest("[role=treeitem]").removeAttribute("aria-selected"); }); el.classList.add("un-tree-row--selected"); li.setAttribute("aria-selected", "true"); }
      return;
    }
    if ((el = t.closest(".un-tree-toggle"))) return treegridToggle(el);
    if ((el = t.closest(".un-carousel-dots button"))) { const c = el.closest(".un-carousel"); return carouselGo(c, $$(".un-carousel-dots button", c).indexOf(el)); }
    if ((el = t.closest(".un-carousel [aria-label^='Previous'], .un-carousel [aria-label^='Next']"))) { const c = el.closest(".un-carousel"); carouselSync(c); return carouselGo(c, (c.__i || 0) + (/^Next/.test(el.getAttribute("aria-label")) ? 1 : -1)); }
    if ((el = t.closest(".un-navitem"))) { e.preventDefault(); $$(".un-navitem", el.closest("nav, .un-sidenav, .un-stack, div")).forEach((n) => { const on = n === el; n.classList.toggle("un-navitem--selected", on); on ? n.setAttribute("aria-current", "page") : n.removeAttribute("aria-current"); }); return; }
    if ((el = t.closest(".un-tag button[aria-label^='Remove']"))) { const tag = el.closest(".un-tag"), f = tag.parentElement.querySelector("input"); say(el.getAttribute("aria-label").replace(/^Remove/, "Removed")); tag.remove(); if (f) f.focus(); return; }
    if ((el = t.closest(".un-flag-title > button, .un-flag [aria-label=Dismiss]"))) return dismiss(el.closest(".un-flag"));
    if ((el = t.closest(".un-toast button"))) return dismiss(el.closest(".un-toast"));
    if ((el = t.closest(".un-banner [aria-label=Dismiss], .un-sectionmsg [aria-label=Dismiss], .un-inline-msg [aria-label=Dismiss]"))) return dismiss(el.closest(".un-banner, .un-sectionmsg, .un-inline-msg"));
    if ((el = t.closest(".un-modal-footer button, .un-modal-header [aria-label=Close], .un-modal [aria-label=Close]"))) return dismiss(el.closest(".un-blanket") || el.closest(".un-modal"));
    if ((el = t.closest(".un-drawer [aria-label=Close]"))) return dismiss(el.closest(".un-drawer"));
    if ((el = t.closest(".un-numfield button"))) return stepNumber(el.closest(".un-numfield"), /^(Decrease|Remove|Fewer)/.test(el.getAttribute("aria-label")) ? -1 : 1);
    if ((el = t.closest(".un-counter button"))) return stepNumber(el.closest(".un-counter"), /^(Decrease|Remove|Fewer)/.test(el.getAttribute("aria-label")) ? -1 : 1);
    if ((el = t.closest(".un-inline-read"))) return inlineToEdit(el);
    if ((el = t.closest(".un-inline-actions button"))) { const wrap = el.closest(".un-inline-actions").parentElement, inp = $("input", wrap); return inlineToRead(wrap, el.getAttribute("aria-label") === "Confirm" ? inp.value : inp.defaultValue); }
    if ((el = t.closest(".un-dropzone"))) {
      e.preventDefault(); const f = doc.createElement("input"); f.type = "file"; f.multiple = true;
      f.onchange = () => { const list = el.parentElement.querySelector(".un-filelist"); if (!list) return; [...f.files].forEach((file) => { const li = doc.createElement("li"); li.innerHTML = `<span class="un-tile un-tile--subtle un-tile--s"></span><div><b></b><small>${(file.size / 1048576).toFixed(1)} MB · Ready</small></div>`; $("b", li).textContent = file.name; list.prepend(li); }); say(`${f.files.length} file${f.files.length === 1 ? "" : "s"} added`); };
      f.click(); return;
    }
    if ((el = t.closest("th button[aria-sort], th button")) && el.closest(".un-table")) return tableSort(el);
    if ((el = t.closest(".un-chip[aria-pressed]"))) { el.setAttribute("aria-pressed", el.getAttribute("aria-pressed") !== "true"); return; }

    // ---- iOS
    if ((el = t.closest(".ios-segmented .ios-segment"))) { $$(".ios-segment", el.parentElement).forEach((b) => b.setAttribute("aria-selected", b === el)); return; }
    if ((el = t.closest(".ios-segment-pill"))) { $$(".ios-segment-pill", el.parentElement).forEach((b) => b.setAttribute("aria-pressed", b === el)); return; }
    if ((el = t.closest(".ios-stepper button"))) return iosStep(el.closest(".ios-stepper"), el.getAttribute("aria-label") === "Decrease" ? -1 : 1);
    if ((el = t.closest(".ios-tabbar .ios-tab"))) { $$(".ios-tab", el.parentElement).forEach((b) => b.setAttribute("aria-selected", b === el)); return; }
    if ((el = t.closest(".ios-pagecontrol span"))) { $$("span", el.parentElement).forEach((s) => (s === el ? s.setAttribute("aria-current", "page") : s.removeAttribute("aria-current"))); return; }
    if ((el = t.closest(".ios-cal-day"))) { $$(".ios-cal-day", el.closest(".ios-cal")).forEach((d) => d.classList.toggle("ios-cal-day--selected", d === el)); return; }
    if ((el = t.closest(".ios-chip"))) { $$(".ios-chip", el.parentElement).forEach((c) => c.classList.toggle("ios-chip--active", c === el)); return; }
    if ((el = t.closest(".ios-action, .ios-alert-btn, .ios-alert button"))) { const scr = el.closest(".ios-screen"); if (scr) { $$(".ios-dim, .ios-action-sheet, .ios-alert", scr).forEach(dismiss); } return; }
    if ((el = t.closest(".ios-swipe-actions button"))) { const row = el.closest(".ios-swipe"); if (/delete/i.test(el.textContent)) dismiss(row); else swipeSet(row, 0); return; }

    // ---- generic pressed toggles (toolbar, icon buttons)
    if ((el = t.closest("button[aria-pressed]")) && el.closest(".un-root, .ios-root, .un-toolbar")) { el.setAttribute("aria-pressed", el.getAttribute("aria-pressed") !== "true"); }
  });

  function segSelect(group, el) {
    if (!group) return;
    $$(":scope > [role=radio], :scope > button", group).forEach((b) => { const on = b === el; if (b.hasAttribute("aria-checked") || b.getAttribute("role") === "radio") b.setAttribute("aria-checked", on); else b.setAttribute("aria-pressed", on); if (b.getAttribute("role") === "radio") b.tabIndex = on ? 0 : -1; });
  }
  function fabSet(f, open) {
    f.classList.toggle("is-open", open); const m = $(".un-fab-main", f); m.setAttribute("aria-expanded", open);
    $$(".un-fab-item", f).forEach((i) => (i.tabIndex = open ? 0 : -1)); if (open) $(".un-fab-item:last-child", f)?.focus({ preventScroll: true }); else m.focus({ preventScroll: true });
  }
  function xsearchSet(x, open) {
    const inp = $("input", x), btn = $("button", x); x.classList.toggle("is-open", open); btn.setAttribute("aria-expanded", open); btn.setAttribute("aria-label", open ? "Close search" : "Open search"); inp.tabIndex = open ? 0 : -1;
    if (open) setTimeout(() => inp.focus(), 60); else { inp.value = ""; btn.focus(); }
  }
  function swipeSet(row, x) { const c = $(".ios-cell", row); c.style.transition = "transform 300ms cubic-bezier(.2,.9,.3,1)"; c.style.transform = `translateX(${x}px)`; }

  // ================================================================ INPUT
  doc.addEventListener("input", (e) => {
    const t = e.target; if (!live(t)) return; let el;
    if ((el = t.closest(".un-pw"))) return pwCheck(el);
    if (t.closest(".un-autosize")) return autosize(t);
    if ((el = t.closest(".un-tokencount"))) return tokCount(el);
    if ((el = t.closest(".un-compare")) && t.classList.contains("un-compare-range")) { el.style.setProperty("--pos", t.value + "%"); return; }
    if (t.classList.contains("un-video-seek")) return videoTick(t.closest(".un-video"));
    if (t.closest(".un-cmdk-search")) return cmdkFilter(t);
    if (t.closest("[role=combobox]")) return comboFilter(t);
    if ((el = t.closest(".un-otp")) && t.value) {
      const ins = $$("input", el), i = ins.indexOf(t), chars = t.value.replace(/\s/g, "").split("");
      chars.forEach((c, k) => { if (ins[i + k]) ins[i + k].value = c; }); const next = ins[Math.min(ins.length - 1, i + chars.length)]; next.focus(); next.select && next.select(); return;
    }
    if (t.matches(".un-composer textarea") && !t.closest(".un-tokencount")) {
      t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight, 200) + "px";
      const sug = t.closest(".un-composer").parentElement.querySelector(":scope > .un-suggest"); if (sug) sug.hidden = !!t.value.trim();
    }
  });
  doc.addEventListener("change", (e) => {
    const t = e.target; if (!live(t)) return; let el;
    if ((el = t.closest(".un-bulk"))) return bulkUpdate(el);
    if (t.type === "checkbox" && (el = t.closest(".un-table"))) {
      if (t.closest("thead")) { $$("tbody input[type=checkbox]", el).forEach((c) => { c.checked = t.checked; c.closest("tr").setAttribute("aria-selected", t.checked); }); }
      else { t.closest("tr").setAttribute("aria-selected", t.checked); const all = $("thead input[type=checkbox]", el), body = $$("tbody input[type=checkbox]", el); if (all) { const n = body.filter((c) => c.checked).length; all.checked = n === body.length; all.indeterminate = n > 0 && n < body.length; } }
    }
  });

  // ================================================================ KEYBOARD
  doc.addEventListener("keydown", (e) => {
    const t = e.target; if (!(t instanceof Element) || !live(t)) return; const k = e.key; let el;
    const rove = (items, cur, horiz = true) => { const i = items.indexOf(cur); const nx = horiz ? "ArrowRight" : "ArrowDown", pv = horiz ? "ArrowLeft" : "ArrowUp"; const j = k === nx ? (i + 1) % items.length : k === pv ? (i - 1 + items.length) % items.length : k === "Home" ? 0 : k === "End" ? items.length - 1 : -1; if (j < 0) return null; e.preventDefault(); items.forEach((x) => (x.tabIndex = -1)); items[j].tabIndex = 0; items[j].focus(); return items[j]; };

    if (k === "Escape") {
      if ((el = t.closest(".un-fab")) && el.classList.contains("is-open")) return fabSet(el, false);
      if ((el = t.closest(".un-menubar")) && el.__open) { const trig = $(".un-menubar-menu > [aria-expanded=true]", el); menubarOpen(el, null); trig && trig.focus(); return; }
      if ((el = t.closest(".un-mega"))) { const tr = $(".un-mega-bar > [aria-expanded=true]", el); megaOpen(el, null); tr && tr.focus(); return; }
      if ((el = t.closest(".un-xsearch"))) return xsearchSet(el, false);
      if ((el = t.closest(".un-xcard.is-open"))) return xcardToggle(el, false);
      if ((el = t.closest(".un-hovercard-wrap"))) return el.classList.remove("is-open");
      if ((el = t.closest(".un-dropdown"))) { const b = el.firstElementChild; if (b.getAttribute("aria-expanded") === "true") { b.setAttribute("aria-expanded", "false"); b.removeAttribute("data-sutra-open"); b.focus(); } return; }
      if ((el = t.closest(".un-input")) && el.parentElement.querySelector(":scope > .un-inline-actions")) return inlineToRead(el.parentElement, $("input", el).defaultValue);
    }
    if (k === "/" && !t.closest("input, textarea, [contenteditable]")) { const x = $$(".un-xsearch:not(.is-open)").find((x) => live(x) && x.getBoundingClientRect().top < innerHeight && x.getBoundingClientRect().bottom > 0); if (x) { e.preventDefault(); return xsearchSet(x, true); } }

    if ((el = t.closest("[role=tablist]")) && t.classList.contains("un-tab")) { const n = rove($$(".un-tab", el), t); if (n) n.click(); return; }
    if ((el = t.closest(".un-toolbar")) && t.matches("button")) { rove($$("button", el), t); return; }
    if ((el = t.closest(".un-segmented, .un-cp-swatches")) && t.getAttribute("role") === "radio") { const n = rove($$("[role=radio]", el), t); if (n) n.click(); return; }
    if ((el = t.closest(".un-rating[role=radiogroup]")) && /Arrow|Home|End/.test(k)) { e.preventDefault(); const v = clamp(ratingValue(el) + (k === "ArrowRight" || k === "ArrowUp" ? 1 : k === "ArrowLeft" || k === "ArrowDown" ? -1 : 0), 1, 5); const fin = k === "Home" ? 1 : k === "End" ? 5 : v; ratingSet(el, fin); $$("[role=radio]", el)[fin - 1].focus(); return; }
    if ((el = t.closest(".un-knob"))) { const v = +el.getAttribute("aria-valuenow"), st = e.shiftKey ? 10 : 1, m = { ArrowUp: v + st, ArrowRight: v + st, ArrowDown: v - st, ArrowLeft: v - st, PageUp: v + 10, PageDown: v - 10, Home: 0, End: 100 }; if (k in m) { e.preventDefault(); knobSet(el, m[k]); } return; }
    if ((el = t.closest(".un-slide-confirm"))) { if (el.classList.contains("is-done")) return; const v = +el.getAttribute("aria-valuenow") / 100; if (k === "End" || (k === "ArrowRight" && v >= 0.85) || k === "Enter") { e.preventDefault(); return slideDone(el); } if (k === "ArrowRight" || k === "ArrowLeft") { e.preventDefault(); slideSet(el, clamp(v + (k === "ArrowRight" ? 0.1 : -0.1), 0, 1), true); } return; }
    if ((el = t.closest(".un-hold")) && (k === " " || k === "Enter")) { e.preventDefault(); if (!e.repeat) holdStart(el); return; }
    if ((el = t.closest(".un-sortable-item")) && e.altKey && (k === "ArrowUp" || k === "ArrowDown")) { e.preventDefault(); return sortableMove(el, k === "ArrowUp" ? -1 : 1); }
    if ((el = t.closest(".un-sortable-item")) && (k === "ArrowUp" || k === "ArrowDown")) { e.preventDefault(); const sib = k === "ArrowUp" ? el.previousElementSibling : el.nextElementSibling; sib && sib.focus(); return; }
    if ((el = t.closest(".un-menubar"))) {
      const trigs = $$(".un-menubar-menu > button", el), menu = t.closest(".un-menu");
      if (!menu) { if (k === "ArrowDown" || k === "Enter" || k === " ") { e.preventDefault(); menubarOpen(el, t, true); return; } const n = rove(trigs, t); if (n && el.__open) menubarOpen(el, n); return; }
      const items = $$(".un-menu-item", menu), i = items.indexOf(t.closest(".un-menu-item"));
      if (k === "ArrowDown" || k === "ArrowUp") { e.preventDefault(); const j = (i + (k === "ArrowDown" ? 1 : -1) + items.length) % items.length; items[j].tabIndex = -1; items[j].focus(); return; }
      if (k === "ArrowRight" || k === "ArrowLeft") { e.preventDefault(); const cur = menu.previousElementSibling, j = (trigs.indexOf(cur) + (k === "ArrowRight" ? 1 : -1) + trigs.length) % trigs.length; trigs.forEach((b) => (b.tabIndex = -1)); trigs[j].tabIndex = 0; menubarOpen(el, trigs[j], true); return; }
      if (k === "Enter" || k === " ") { e.preventDefault(); t.click(); } return;
    }
    if ((el = t.closest(".un-xcard")) && !el.classList.contains("is-open") && (k === "Enter" || k === " ") && t === el) { e.preventDefault(); return xcardToggle(el, true); }
    if ((el = t.closest(".un-video")) && !t.matches("input")) { if ((k === " " && t === el) || k === "k") { e.preventDefault(); videoPlay(el, !el.classList.contains("is-playing")); } else if (k === "ArrowRight" || k === "ArrowLeft") { e.preventDefault(); const s = $(".un-video-seek", el); s.value = clamp(+s.value + (k === "ArrowRight" ? 5 : -5), 0, +s.max); videoTick(el); } videoIdle(el); return; }
    if ((el = t.closest(".un-kanban-card"))) { kanbanKey(e, el); return; }
    if ((el = t.closest(".un-cmdk"))) { const items = $$(".un-cmdk-list .un-menu-item", el).filter((i) => !i.hidden), cur = $(".un-menu-item--active", el), i = items.indexOf(cur); if (k === "ArrowDown" || k === "ArrowUp") { e.preventDefault(); cmdkActive(el, items[(i + (k === "ArrowDown" ? 1 : -1) + items.length) % items.length]); } else if (k === "Enter" && cur) { e.preventDefault(); say(cur.textContent.trim()); } return; }
    if ((el = t.closest(".un-tokeninput")) && t.matches("input")) { if (k === "Enter" || k === ",") { e.preventDefault(); addToken(t); } else if (k === "Backspace" && !t.value) { const last = t.previousElementSibling; if (last && last.classList.contains("un-tag")) { say(`${last.textContent.trim()} removed`); last.remove(); } } return; }
    if ((el = t.closest(".un-otp")) && t.matches("input")) { const ins = $$("input", el), i = ins.indexOf(t); if (k === "Backspace" && !t.value && i > 0) { e.preventDefault(); ins[i - 1].value = ""; ins[i - 1].focus(); } else if (k === "ArrowLeft" && i > 0) ins[i - 1].focus(); else if (k === "ArrowRight" && i < ins.length - 1) ins[i + 1].focus(); return; }
    if ((el = t.closest(".un-input")) && t.matches("input") && k === "Enter" && el.parentElement.querySelector(":scope > .un-inline-actions")) { e.preventDefault(); return inlineToRead(el.parentElement, t.value); }
    if (t.matches(".un-inline-read") && (k === "Enter" || k === " ")) { e.preventDefault(); return inlineToEdit(t); }
    if ((el = t.closest(".un-tree-row, [role=treeitem]")) && /Arrow/.test(k)) {
      const tree = el.closest(".un-tree"), rows = $$(".un-tree-row", tree).filter((r) => r.offsetParent), row = el.classList.contains("un-tree-row") ? el : $(".un-tree-row", el), i = rows.indexOf(row), li = row.closest("[role=treeitem]");
      e.preventDefault();
      if (k === "ArrowDown" && rows[i + 1]) rows[i + 1].focus(); else if (k === "ArrowUp" && rows[i - 1]) rows[i - 1].focus();
      else if (k === "ArrowRight" && li.getAttribute("aria-expanded") === "false") li.setAttribute("aria-expanded", "true");
      else if (k === "ArrowLeft" && li.getAttribute("aria-expanded") === "true") li.setAttribute("aria-expanded", "false");
      return;
    }
    if ((el = t.closest(".ios-slider-track")) && /Arrow/.test(k)) { e.preventDefault(); const f = $(".ios-slider-fill", el); iosSlider(el, (parseFloat(f.style.width) || 0) + (k === "ArrowRight" || k === "ArrowUp" ? 5 : -5)); return; }
  });
  doc.addEventListener("keyup", (e) => { const h = e.target instanceof Element && e.target.closest(".un-hold"); if (h && (e.key === " " || e.key === "Enter")) holdEnd(h); });

  // ================================================================ POINTER: hover effects
  const hot = {};
  function hover(kind, el, enter, leave) { if (hot[kind] && hot[kind] !== el) { leave(hot[kind]); hot[kind] = null; } if (el) { hot[kind] = el; enter(el); } }
  let mx = 0, my = 0, raf = 0, lastT = null;
  doc.addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; mx = e.clientX; my = e.clientY; lastT = e.target; if (!raf) raf = requestAnimationFrame(frame); }, { passive: true });
  doc.documentElement.addEventListener("mouseleave", () => { lastT = null; if (!raf) raf = requestAnimationFrame(frame); });
  function frame() {
    raf = 0; const t = lastT instanceof Element && live(lastT) ? lastT : null; const rm = RM();
    // magnetic
    $$(".un-magnetic").forEach((b) => {
      if (!live(b)) return; const r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = mx - cx, dy = my - cy;
      const near = t && Math.abs(dx) < r.width / 2 + 60 && Math.abs(dy) < r.height / 2 + 60 && !rm, s = +b.dataset.strength || 0.35;
      b.classList.toggle("is-pulled", !!near); b.style.transform = near ? `translate(${clamp(dx * s, -10, 10)}px,${clamp(dy * s, -10, 10)}px)` : "";
    });
    hover("dock", t && t.closest(".un-dock"), (d) => { d.classList.add("is-active"); $$(".un-dock-item", d).forEach((it) => { const r = it.getBoundingClientRect(), dist = Math.abs(mx - (r.left + r.width / 2)); it.style.setProperty("--s", rm ? 1 : (1 + 0.6 * Math.max(0, 1 - dist / 120)).toFixed(3)); }); }, (d) => { d.classList.remove("is-active"); $$(".un-dock-item", d).forEach((it) => it.style.setProperty("--s", 1)); });
    hover("spot", t && t.closest(".un-spotcard"), (c) => { const r = c.getBoundingClientRect(), x = mx - r.left, y = my - r.top; c.style.setProperty("--x", x + "px"); c.style.setProperty("--y", y + "px"); c.style.setProperty("--o", 1); if (c.classList.contains("un-spotcard--tilt") && !rm) { c.style.setProperty("--rx", ((0.5 - y / r.height) * 12).toFixed(2) + "deg"); c.style.setProperty("--ry", ((x / r.width - 0.5) * 12).toFixed(2) + "deg"); } }, (c) => { c.style.setProperty("--o", 0); c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
    hover("dots", t && t.closest(".un-dotgrid"), (g) => { const r = g.getBoundingClientRect(); g.style.setProperty("--x", mx - r.left + "px"); g.style.setProperty("--y", my - r.top + "px"); }, (g) => { g.style.setProperty("--x", "-999px"); g.style.setProperty("--y", "-999px"); });
    hover("cursor", t && !rm && t.closest(".un-cursor-area"), (a) => { const ring = $(".un-cursor-ring", a), r = a.getBoundingClientRect(), card = t.closest("[data-cursor]"); a.classList.add("is-in"); ring.style.transform = `translate(${mx - r.left}px,${my - r.top}px)`; ring.classList.toggle("is-big", !!card); $("b", ring).textContent = card ? card.dataset.cursor : ""; }, (a) => a.classList.remove("is-in"));
    hover("lens", t && t.closest(".un-lens"), (l) => { const r = l.getBoundingClientRect(); l.style.setProperty("--x", mx - r.left + "px"); l.style.setProperty("--y", my - r.top + "px"); }, () => {});
    hover("candle", t && t.closest(".un-candle"), (c) => { const box = c.closest(".un-candles"), tip = $(".un-candles-tip", box), [o, h, l, cl] = c.dataset.ohlc.split(","), r = box.getBoundingClientRect(), cr = c.getBoundingClientRect(); tip.innerHTML = `<b>${c.dataset.day}</b><br>Open ${o} · Close ${cl}<br>High ${h} · Low ${l}`; tip.style.left = clamp(cr.left - r.left + cr.width / 2 - 60, 0, r.width - 130) + "px"; tip.classList.add("is-shown"); }, (c) => { const tip = $(".un-candles-tip", c.closest(".un-candles")); tip && tip.classList.remove("is-shown"); });
    hover("donut", t && (t.closest(".un-donut-seg") || t.closest(".un-donut-legend button")), (s) => donutHot(s.closest(".un-donut"), s.dataset.name), (s) => s.isConnected && donutHot(s.closest(".un-donut"), null));
    hover("mega", t && t.closest(".un-mega-bar > button"), (b) => { const m = b.closest(".un-mega"); clearTimeout(m.__t); m.__t = setTimeout(() => megaOpen(m, b), $(".un-mega-stage.is-open", m) ? 0 : 80); }, () => {});
    const inMega = t && t.closest(".un-mega-bar, .un-mega-stage");
    $$(".un-mega").forEach((m) => {
      if (inMega && m.contains(inMega)) { clearTimeout(m.__close); m.__close = 0; return; }
      if ($(".un-mega-stage.is-open", m) && !m.contains(doc.activeElement) && !m.__close) m.__close = setTimeout(() => { m.__close = 0; megaOpen(m, null); }, 250);
    });
    hover("menubar", t && t.closest(".un-menubar-menu > button"), (b) => { const bar = b.closest(".un-menubar"); if (bar.__open && b.getAttribute("aria-expanded") !== "true") menubarOpen(bar, b); }, () => {});
    hover("hcard", t && t.closest(".un-hovercard-wrap"), (w) => { clearTimeout(w.__t); if (!w.classList.contains("is-open")) w.__t = setTimeout(() => w.classList.add("is-open"), 300); }, (w) => { clearTimeout(w.__t); w.__t = setTimeout(() => w.classList.remove("is-open"), 150); });
    hover("video", t && t.closest(".un-video"), (v) => videoIdle(v), () => {});
    if (lastT === null) Object.keys(hot).forEach((k) => hover(k, null, () => {}, () => {}));
  }
  doc.addEventListener("focusin", (e) => {
    const t = e.target; if (!(t instanceof Element) || !live(t)) return; let el;
    if ((el = t.closest(".un-hovercard-wrap"))) { clearTimeout(el.__t); el.classList.add("is-open"); }
    if ((el = t.closest(".un-dock-item"))) $$(".un-dock-item", el.parentElement).forEach((it) => it.style.setProperty("--s", it === el && !RM() ? 1.35 : 1));
    if ((el = t.closest(".un-spotcard"))) { el.style.setProperty("--x", "50%"); el.style.setProperty("--y", "50%"); }
    if ((el = t.closest(".un-scramble")) && !el.dataset.auto) scramble(el);
  });
  doc.addEventListener("focusout", (e) => {
    const t = e.target; if (!(t instanceof Element)) return; let el;
    if ((el = t.closest(".un-hovercard-wrap")) && !el.contains(e.relatedTarget)) el.classList.remove("is-open");
    if ((el = t.closest(".un-dock")) && !el.contains(e.relatedTarget)) $$(".un-dock-item", el).forEach((it) => it.style.setProperty("--s", 1));
  });
  doc.addEventListener("mouseover", (e) => { const t = e.target; if (!(t instanceof Element) || !live(t)) return; const s = t.closest(".un-scramble"); if (s && !s.dataset.auto && !(e.relatedTarget && s.contains(e.relatedTarget))) scramble(s); });
  doc.addEventListener("pointerover", (e) => {
    const t = e.target; if (!(t instanceof Element) || !live(t)) return; const g = t.closest(".un-rating[role=radiogroup]"); if (!g) return;
    const b = t.closest("[role=radio]"); ratingPaint(g, b ? $$("[role=radio]", g).indexOf(b) + 1 : ratingValue(g));
  });
  doc.addEventListener("pointerout", (e) => { const t = e.target; if (!(t instanceof Element)) return; const g = t.closest(".un-rating[role=radiogroup]"); if (g && !g.contains(e.relatedTarget)) ratingPaint(g, ratingValue(g)); });

  // ================================================================ POINTER: drags and presses
  doc.addEventListener("pointerdown", (e) => {
    const t = e.target; if (!(t instanceof Element) || !live(t) || e.button > 0) return; let el;
    if ((el = t.closest(".un-ripple")) && !RM()) {
      const r = el.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2, w = doc.createElement("span");
      w.className = "un-ripple-wave"; w.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`; el.appendChild(w); setTimeout(() => w.remove(), 600);
    }
    if ((el = t.closest(".un-hold"))) { holdStart(el); const up = () => { holdEnd(el); doc.removeEventListener("pointerup", up); doc.removeEventListener("pointercancel", up); }; doc.addEventListener("pointerup", up); doc.addEventListener("pointercancel", up); return; }
    if ((el = t.closest(".un-slide-confirm")) && !el.classList.contains("is-done")) {
      const thumb = $(".un-slide-thumb", el), r = el.getBoundingClientRect(), max = r.width - thumb.offsetWidth - 8, x0 = e.clientX - (+el.getAttribute("aria-valuenow") / 100) * max;
      e.preventDefault(); el.focus();
      return drag(e, (ev) => slideSet(el, clamp((ev.clientX - x0) / max, 0, 1)), () => { if (+el.getAttribute("aria-valuenow") >= 90) slideDone(el); else slideSet(el, 0, true); });
    }
    if ((el = t.closest(".un-knob"))) { e.preventDefault(); el.focus(); const v0 = +el.getAttribute("aria-valuenow"), y0 = e.clientY; return drag(e, (ev) => knobSet(el, v0 + (y0 - ev.clientY) * 0.6)); }
    if ((el = t.closest(".un-sortable-handle"))) {
      const item = el.closest(".un-sortable-item"), list = item.parentElement; e.preventDefault(); item.classList.add("is-dragging"); item.focus();
      let y0 = e.clientY;
      return drag(e, (ev) => {
        item.style.transform = `translateY(${ev.clientY - y0}px)`;
        const r = item.getBoundingClientRect(), mid = r.top + r.height / 2, prev = item.previousElementSibling, next = item.nextElementSibling;
        if (prev && mid < prev.getBoundingClientRect().top + prev.offsetHeight / 2) { const h = prev.offsetHeight + 4; list.insertBefore(item, prev); y0 -= h; item.style.transform = `translateY(${ev.clientY - y0}px)`; flip(prev, -h); }
        else if (next && mid > next.getBoundingClientRect().top + next.offsetHeight / 2) { const h = next.offsetHeight + 4; list.insertBefore(next, item); y0 += h; item.style.transform = `translateY(${ev.clientY - y0}px)`; flip(next, h); }
      }, () => { item.classList.remove("is-dragging"); item.style.transform = ""; renumber(list); const items = $$(".un-sortable-item", list); const lr = list.parentElement.querySelector(".un-sortable-live"); const msg = `${item.textContent.trim().replace(/^\d+/, "")} moved to position ${items.indexOf(item) + 1} of ${items.length}`; lr ? (lr.textContent = msg) : say(msg); });
    }
    if ((el = t.closest(".un-deck-card"))) {
      const deck = el.closest(".un-deck"); if (getComputedStyle(el).getPropertyValue("--i").trim() !== "0") return;
      e.preventDefault(); el.classList.add("is-dragging"); const x0 = e.clientX, y0 = e.clientY;
      return drag(e, (ev) => { const dx = ev.clientX - x0, dy = ev.clientY - y0; el.style.transform = `translate(${dx}px,${dy * 0.3}px) rotate(${dx / 18}deg)`; el.__dx = dx; }, () => { el.classList.remove("is-dragging"); if (Math.abs(el.__dx || 0) > el.offsetWidth * 0.35) deckNext(deck, Math.sign(el.__dx)); else el.style.transform = ""; el.__dx = 0; });
    }
    if ((el = t.closest(".un-kanban-card"))) return kanbanDrag(e, el);
    if ((el = t.closest(".un-scrollarea-thumb"))) {
      const sa = el.closest(".un-scrollarea"), view = $(".un-scrollarea-view", sa), bar = el.parentElement, y0 = e.clientY, s0 = view.scrollTop; e.preventDefault(); bar.classList.add("is-dragging");
      return drag(e, (ev) => { const ratio = (view.scrollHeight - view.clientHeight) / (bar.clientHeight - el.offsetHeight); view.scrollTop = s0 + (ev.clientY - y0) * ratio; }, () => bar.classList.remove("is-dragging"));
    }
    if ((el = t.closest(".ios-slider-track"))) { e.preventDefault(); const set = (ev) => { const r = el.getBoundingClientRect(); iosSlider(el, ((ev.clientX - r.left) / r.width) * 100); }; set(e); return drag(e, set); }
    if ((el = t.closest(".ios-swipe .ios-cell"))) {
      const row = el.closest(".ios-swipe"), acts = $(".ios-swipe-actions", row), w = acts.offsetWidth, m = (el.style.transform || getComputedStyle(el).transform).match(/-?\d+(\.\d+)?/g), base = m ? +(m.length > 1 ? m[4] ?? m[0] : m[0]) : 0, x0 = e.clientX;
      el.style.transition = "none";
      return drag(e, (ev) => { el.style.transform = `translateX(${clamp(base + ev.clientX - x0, -w - 30, 0)}px)`; }, () => { const cur = parseFloat((el.style.transform.match(/-?\d+(\.\d+)?/) || [0])[0]); swipeSet(row, cur < -w / 2 ? -w : 0); });
    }
  });
  function drag(e, move, end) {
    const id = e.pointerId; const mv = (ev) => { if (ev.pointerId === id) move(ev); };
    const up = (ev) => { if (ev.pointerId !== id) return; doc.removeEventListener("pointermove", mv); doc.removeEventListener("pointerup", up); doc.removeEventListener("pointercancel", up); end && end(ev); };
    doc.addEventListener("pointermove", mv); doc.addEventListener("pointerup", up); doc.addEventListener("pointercancel", up);
  }
  function flip(el, dy) { if (RM()) return; el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 200, easing: "cubic-bezier(.2,.8,.2,1)" }); }
  function iosSlider(track, pct) { pct = clamp(pct, 0, 100); $(".ios-slider-fill", track).style.width = pct + "%"; $(".ios-slider-thumb", track).style.left = pct + "%"; track.setAttribute("aria-valuenow", Math.round(pct)); }

  // ---------------------------------------------------------------- kanban
  function kanbanCounts(board) { $$(".un-kanban-col", board).forEach((c) => ($(".un-kanban-count", c).textContent = $$(".un-kanban-card", c).length)); }
  function kanbanDrag(e, card) {
    const board = card.closest(".un-kanban"), r = card.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top, x0 = e.clientX, y0 = e.clientY;
    let ph = null, moved = false;
    drag(e, (ev) => {
      if (!moved) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return; moved = true; ph = doc.createElement("div"); ph.className = "un-kanban-ph"; ph.style.height = r.height + "px"; card.before(ph); card.style.width = r.width + "px"; card.classList.add("is-dragging"); }
      card.style.left = ev.clientX - ox + "px"; card.style.top = ev.clientY - oy + "px";
      const under = doc.elementFromPoint(ev.clientX, ev.clientY), list = under && under.closest(".un-kanban-list"); if (!list || !board.contains(list)) return;
      const after = $$(".un-kanban-card:not(.is-dragging)", list).find((c) => ev.clientY < c.getBoundingClientRect().top + c.offsetHeight / 2);
      after ? list.insertBefore(ph, after) : list.appendChild(ph);
    }, () => {
      if (!moved) return; ph.replaceWith(card); card.classList.remove("is-dragging"); card.style.cssText = ""; kanbanCounts(board);
      say(`${$("span", card).textContent} moved to ${card.closest(".un-kanban-col").getAttribute("aria-label")}`);
    });
  }
  function kanbanKey(e, card) {
    const k = e.key, board = card.closest(".un-kanban");
    if (k === " " || k === "Enter") { e.preventDefault(); const on = !card.classList.contains("is-lifted"); card.classList.toggle("is-lifted", on); say(on ? `${$("span", card).textContent} picked up. Use arrow keys to move, Space to drop.` : `Dropped in ${card.closest(".un-kanban-col").getAttribute("aria-label")}`); if (!on) kanbanCounts(board); return; }
    if (!card.classList.contains("is-lifted")) { if (/Arrow(Up|Down)/.test(k)) { e.preventDefault(); const s = k === "ArrowUp" ? card.previousElementSibling : card.nextElementSibling; s && s.focus(); } return; }
    const cols = $$(".un-kanban-col", board), ci = cols.indexOf(card.closest(".un-kanban-col")), list = card.parentElement;
    if (k === "ArrowUp" && card.previousElementSibling) { e.preventDefault(); list.insertBefore(card, card.previousElementSibling); }
    else if (k === "ArrowDown" && card.nextElementSibling) { e.preventDefault(); list.insertBefore(card.nextElementSibling, card); }
    else if ((k === "ArrowRight" && ci < cols.length - 1) || (k === "ArrowLeft" && ci > 0)) { e.preventDefault(); const to = cols[ci + (k === "ArrowRight" ? 1 : -1)]; $(".un-kanban-list", to).appendChild(card); kanbanCounts(board); say(`In ${to.getAttribute("aria-label")}`); }
    else if (k === "Escape") { card.classList.remove("is-lifted"); }
    card.focus();
  }

  // ================================================================ OBSERVE + PUBLIC API
  const mo = new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) hydrate(n); });
  const start = () => { hydrate(doc); mo.observe(doc.body, { childList: true, subtree: true }); };
  doc.readyState === "loading" ? doc.addEventListener("DOMContentLoaded", start) : start();
  root.Sutra = { version: "1.0.0", hydrate, numberFlow: nfSet, confetti: (el) => confetti(el || doc.body) };
})(typeof window !== "undefined" ? window : this);
