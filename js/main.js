(function () {
  "use strict";
  var C = window.BYB_CONFIG || {};
  var T = window.BYB_I18N || {};
  var root = document.documentElement;
  var reduce = false; // animations always on (brand choice)

  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lang() { return root.lang === "en" ? "en" : "ar"; }
  function t(key) { var L = T[lang()] || {}; return L[key] != null ? L[key] : (T.ar[key] || ""); }

  /* ---------- Links (WhatsApp, phone, Instagram) ---------- */
  function waUrl(text) {
    return "https://wa.me/" + (C.WHATSAPP_NUMBER || "") + "?text=" + encodeURIComponent(text || t("wa.msg"));
  }
  function setLinks() {
    document.querySelectorAll(".js-wa").forEach(function (a) { a.href = waUrl(); });
    document.querySelectorAll(".js-tel").forEach(function (a) { a.href = "tel:" + (C.PHONE_NUMBER || ""); });
    document.querySelectorAll(".js-ig").forEach(function (a) {
      if (C.INSTAGRAM_URL) { a.href = C.INSTAGRAM_URL; a.hidden = false; } else { a.hidden = true; }
    });
  }

  /* ---------- Language ---------- */
  function applyLang(l) {
    root.lang = l; root.dir = l === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach(function (el) { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) { el.placeholder = t(el.dataset.i18nPh); });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
    document.title = t("meta.title");
    var d = document.querySelector('meta[name="description"]'); if (d) d.content = t("meta.desc");
    renderFaq(); renderVideos(); setLinks();
  }
  document.getElementById("langBtn").addEventListener("click", function () {
    var l = lang() === "ar" ? "en" : "ar"; store("byb-lang", l); applyLang(l); splitWords(); document.querySelectorAll(".words").forEach(function (h) { h.classList.add("in"); });
  });

  /* ---------- Theme ---------- */
  document.getElementById("themeBtn").addEventListener("click", function () {
    var th = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = th; store("byb-theme", th);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = th === "light" ? "#F5F5F7" : "#000000";
  });

  /* ---------- Nav background on scroll ---------- */
  var nav = document.querySelector(".nav");
  function onScroll() { nav.classList.toggle("solid", window.scrollY > 20); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- FAQ ---------- */
  var faqTab = "web";
  function renderFaq() {
    var box = document.getElementById("faqList"); if (!box) return;
    box.innerHTML = "";
    for (var i = 1; i <= 5; i++) {
      var q = document.createElement("div"); q.className = "q" + (i === 1 ? " open" : "");
      var id = "faq-" + faqTab + "-" + i;
      var b = document.createElement("button"); b.type = "button";
      b.setAttribute("aria-expanded", i === 1 ? "true" : "false"); b.setAttribute("aria-controls", id);
      var s = document.createElement("span"); s.textContent = t("faq." + faqTab + "." + i + ".q");
      var pm = document.createElement("span"); pm.className = "pm"; pm.setAttribute("aria-hidden", "true");
      b.appendChild(s); b.appendChild(pm);
      var a = document.createElement("div"); a.className = "a"; a.id = id;
      var inner = document.createElement("div"); var p = document.createElement("p");
      p.textContent = t("faq." + faqTab + "." + i + ".a"); inner.appendChild(p); a.appendChild(inner);
      q.appendChild(b); q.appendChild(a); box.appendChild(q);
      b.addEventListener("click", function () {
        var item = this.parentNode, open = !item.classList.contains("open");
        item.classList.toggle("open", open); this.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }
  }
  document.querySelectorAll(".tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      faqTab = tab.dataset.tab;
      document.querySelectorAll(".tab").forEach(function (x) {
        var on = x === tab; x.classList.toggle("on", on); x.setAttribute("aria-selected", on ? "true" : "false");
      });
      renderFaq();
    });
  });

  /* ---------- Testimonial videos (click to play, lazy) ---------- */
  function renderVideos() {
    var box = document.getElementById("vids"); if (!box) return;
    box.innerHTML = "";
    var list = (C.VIDEOS && C.VIDEOS.length) ? C.VIDEOS : [null, null, null];
    list.forEach(function (v) {
      var card = document.createElement("div"); card.className = "vid";
      var play = '<span class="play"><svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M6 3l11 7-11 7z"/></svg></span>';
      if (!v) {
        card.innerHTML = play; var c = document.createElement("span"); c.className = "cap"; c.textContent = t("vid.soon"); card.appendChild(c);
      } else {
        var cap = lang() === "en" ? (v.name_en || "") : (v.name_ar || "");
        if (v.poster) { var img = document.createElement("img"); img.src = v.poster; img.alt = cap; img.loading = "lazy"; card.appendChild(img); }
        card.insertAdjacentHTML("beforeend", play);
        var cc = document.createElement("span"); cc.className = "cap"; cc.textContent = cap; card.appendChild(cc);
        card.style.cursor = "pointer";
        card.addEventListener("click", function once() {
          card.removeEventListener("click", once);
          var vid = document.createElement("video");
          vid.src = v.src; if (v.poster) vid.poster = v.poster;
          vid.controls = true; vid.playsInline = true; vid.preload = "none";
          card.innerHTML = ""; card.appendChild(vid); vid.play().catch(function () {});
        });
      }
      box.appendChild(card);
    });
  }

  /* ---------- Counters ---------- */
  function runCounter(el) {
    var target = (C.STATS || {})[el.dataset.key] || 0, pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
    if (reduce) { el.textContent = pre + target + suf; return; }
    var start = null, dur = 1400;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1), v = Math.round(target * (1 - Math.pow(1 - p, 3)));
      el.textContent = pre + v + suf; if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- Scroll reveal ---------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in"); io.unobserve(e.target);
      });
    }, { threshold: 0.15 });
    document.querySelectorAll(".reveal").forEach(function (el, i) { el.style.transitionDelay = (i % 3) * 80 + "ms"; io.observe(el); });
    var co = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { runCounter(e.target); co.unobserve(e.target); } });
    }, { threshold: 0.6 });
    document.querySelectorAll(".count").forEach(function (el) { co.observe(el); });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
    document.querySelectorAll(".count").forEach(runCounter);
  }

  /* ---------- 3D tilt (mouse and touch) ---------- */
  if (!reduce) {
    document.querySelectorAll(".tilt").forEach(function (el) {
      function move(x, y) {
        var r = el.getBoundingClientRect(), px = (x - r.left) / r.width - .5, py = (y - r.top) / r.height - .5;
        el.style.transform = "perspective(900px) rotateX(" + (-py * 6) + "deg) rotateY(" + (px * 8) + "deg)";
      }
      el.addEventListener("pointermove", function (e) { move(e.clientX, e.clientY); });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  }

  /* ---------- Contact form: save in Supabase (goes to the CRM) ---------- */
  var form = document.getElementById("form"), msg = document.getElementById("formMsg");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = new FormData(form);
    if (f.get("company")) return; // spam bot
    var name = String(f.get("name") || "").trim().slice(0, 100);
    var phone = String(f.get("phone") || "").trim().slice(0, 30);
    var need = String(f.get("need") || "").trim().slice(0, 1000);
    msg.className = "msg";
    if (name.length < 2 || !/^[+0-9\s-]{5,30}$/.test(phone)) { msg.textContent = t("ct.invalid"); msg.classList.add("err"); return; }
    var btn = form.querySelector("button[type=submit]");
    btn.disabled = true; btn.textContent = t("ct.sending");

    function done(ok) {
      btn.disabled = false; btn.textContent = t("ct.send");
      msg.textContent = ok ? t("ct.ok") : t("ct.err"); msg.classList.add(ok ? "ok" : "err");
      if (ok) form.reset();
    }

    if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY) { done(false); return; }
    fetch(C.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/contact_submissions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": C.SUPABASE_ANON_KEY,
        "Prefer": "return=minimal"
      },
      body: JSON.stringify({ name: name, phone: phone, need: need || null, language: lang(), source: leadSource() })
    }).then(function (r) { done(r.ok); }).catch(function () { done(false); });
  });


  /* ---------- Network background ---------- */
  (function () {
    var c = document.getElementById("net"); if (!c) return;
    var x = c.getContext("2d"), W, H, pts = [], dpr = Math.min(window.devicePixelRatio || 1, 2);
    function size() {
      W = c.width = innerWidth * dpr; H = c.height = innerHeight * dpr;
      var n = Math.round(Math.min(90, innerWidth * innerHeight / 14000));
      pts = []; for (var i = 0; i < n; i++) pts.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .35 * dpr, vy: (Math.random() - .5) * .35 * dpr });
    }
    var mx = -1e9, my = -1e9;
    addEventListener("pointermove", function (e) { mx = e.clientX * dpr; my = e.clientY * dpr; }, { passive: true });
    function frame() {
      if (document.documentElement.dataset.bg !== "network") { x.clearRect(0, 0, W, H); setTimeout(function(){requestAnimationFrame(frame);}, 400); return; }
      x.clearRect(0, 0, W, H);
      var L = 140 * dpr;
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i]; p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
        var dm = Math.hypot(p.x - mx, p.y - my); if (dm < 160 * dpr) { p.x += (p.x - mx) / dm * .8; p.y += (p.y - my) / dm * .8; }
        for (var j = i + 1; j < pts.length; j++) {
          var q = pts[j], d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < L) { x.strokeStyle = "rgba(45,140,255," + (1 - d / L) * .5 + ")"; x.lineWidth = dpr; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.stroke(); }
        }
        x.fillStyle = "rgba(124,196,255,.9)"; x.beginPath(); x.arc(p.x, p.y, 1.6 * dpr, 0, 6.3); x.fill();
      }
      requestAnimationFrame(frame);
    }
    addEventListener("resize", size); size(); requestAnimationFrame(frame);
  })();

  /* ---------- Scroll progress + head parallax ---------- */
  var prog = document.getElementById("progress"), head = document.querySelector(".hero-head");
  addEventListener("scroll", function () {
    var h = document.documentElement.scrollHeight - innerHeight;
    var sp = h > 0 ? scrollY / h : 0;
    document.documentElement.style.setProperty("--sp", sp.toFixed(4));
    if (prog) prog.style.width = (sp * 100) + "%";
    if (head) head.style.translate = "0 " + Math.min(scrollY * .25, 200) + "px";
    if (head) head.style.opacity = Math.max(0, 1 - scrollY / 700);
  }, { passive: true });

  /* ---------- Card glow follows pointer ---------- */
  document.querySelectorAll(".card").forEach(function (el) {
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty("--mx", (e.clientX - r.left) + "px"); el.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });

  /* ---------- Background spotlight follows the pointer ---------- */
  addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    root.style.setProperty("--px", e.clientX + "px"); root.style.setProperty("--py", e.clientY + "px");
  }, { passive: true });

  /* ---------- Logo-loop strip ---------- */
  (function () {
    var root = document.querySelector(".loop"); if (!root) return;
    var track = root.querySelector(".ll-track"), list = track.querySelector(".ll-list");
    var SPEED = 70, HOVER = 14, P = 0, off = 0, vel = 0, last = 0, hovered = false, inside = false, px = 0;
    var mag = 0, drag = null, glide = false, sVel = 0, sY = scrollY, sT = 0, items = [], suppress = 0;
    function build() {
      while (track.children.length > 1) track.removeChild(track.lastChild);
      var first = list.cloneNode(true); first.setAttribute("aria-hidden", "true"); track.appendChild(first);
      P = first.offsetLeft - list.offsetLeft; if (P <= 0) return;
      var n = Math.ceil(root.offsetWidth / P) + 2;
      for (var i = 1; i < n; i++) { var c = list.cloneNode(true); c.setAttribute("aria-hidden", "true"); track.appendChild(c); }
      items = [].slice.call(track.querySelectorAll(".ll-item")).map(function (el) {
        return { el: el, c: el.firstElementChild, x: el.offsetLeft + el.offsetWidth / 2 };
      });
    }
    function frame(now) {
      var dt = last ? Math.min((now - last) / 1000, .1) : 0; last = now;
      var target = hovered ? HOVER : SPEED;
      sVel *= Math.exp(-dt / .18); target += Math.max(-3000, Math.min(3000, sVel * .35));
      if (!(drag && drag.active)) {
        var tau = glide ? .8 : .25;
        vel += (target - vel) * (1 - Math.exp(-dt / tau));
        if (glide && Math.abs(vel - target) < 2) glide = false;
        off += vel * dt;
      }
      if (P) off = ((off % P) + P) % P;
      track.style.transform = "translate3d(" + (-off).toFixed(2) + "px,0,0)";
      mag += ((inside ? 1 : 0) - mag) * (1 - Math.exp(-dt / (inside ? .12 : .25)));
      var best = null, bd = 1e9;
      for (var i = 0; i < items.length; i++) {
        var it = items[i], x = it.x - off, d = x - px, sc = 1;
        if (mag > .002) sc = 1 + .35 * mag * Math.exp(-(d * d) / (130 * 130));
        it.c.style.transform = sc > 1.0005 ? "scale(" + sc.toFixed(4) + ")" : "";
        var dc = Math.abs(inside ? d : x - root.offsetWidth / 2);
        if (dc < bd) { bd = dc; best = it; }
      }
      items.forEach(function (it) { it.el.classList.toggle("on", it === best); });
      requestAnimationFrame(frame);
    }
    function lx(e) { return e.clientX - root.getBoundingClientRect().left; }
    root.addEventListener("pointerenter", function (e) { hovered = true; if (e.pointerType !== "touch") { inside = true; px = lx(e); } });
    root.addEventListener("pointerleave", function () { hovered = false; inside = false; });
    root.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, active: false, o: off, s: [] };
    });
    root.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "touch") { inside = true; px = lx(e); }
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.active) {
        if (Math.abs(dx) < 6) return;
        if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
        drag.active = true; drag.a = dx; drag.o = off; vel = 0; glide = false;
        try { root.setPointerCapture(e.pointerId); } catch (er) {}
        root.classList.add("dragging");
      }
      off = drag.o - (dx - drag.a);
      var t = performance.now(); drag.s.push([t, dx]); while (drag.s.length > 2 && t - drag.s[0][0] > 100) drag.s.shift();
    });
    function end(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag; drag = null; if (!d.active) return;
      root.classList.remove("dragging"); suppress = performance.now() + 400;
      var s = d.s, t = performance.now(), v = 0;
      if (s.length > 1 && t - s[s.length - 1][0] < 80) v = Math.max(-4000, Math.min(4000, -(s[s.length - 1][1] - s[0][1]) / (s[s.length - 1][0] - s[0][0]) * 1000));
      vel = v; glide = Math.abs(v) > 30;
    }
    root.addEventListener("pointerup", end); root.addEventListener("pointercancel", end);
    root.addEventListener("click", function (e) { if (performance.now() < suppress) { e.preventDefault(); e.stopPropagation(); } }, true);
    addEventListener("scroll", function () {
      var t = performance.now(), y = scrollY;
      if (sT && t > sT) sVel += (Math.max(-6000, Math.min(6000, (y - sY) / (t - sT) * 1000)) - sVel) * .5;
      sY = y; sT = t;
    }, { passive: true });
    build();
    if ("ResizeObserver" in window) { var ro = new ResizeObserver(function () { build(); }); ro.observe(list); ro.observe(root); }
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { if (es[0].isIntersecting) root.classList.add("in"); }, { threshold: .1 }).observe(root);
    else root.classList.add("in");
    requestAnimationFrame(frame);
  })();

  /* ---------- Where did the visitor come from? (saved for the CRM) ---------- */
  function detectSource() {
    var q = new URLSearchParams(location.search), u = (q.get("utm_source") || q.get("src") || "").toLowerCase(), r = "";
    try { r = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : ""; } catch (e) {}
    var t = u || r;
    if (q.get("fbclid") || /facebook|^fb|\.fb\./.test(t)) return "facebook";
    if (/instagram|^ig/.test(t)) return "instagram";
    if (q.get("gclid") || /google/.test(t)) return "google";
    if (q.get("ttclid") || /tiktok/.test(t)) return "tiktok";
    if (/whatsapp|wa\.me/.test(t)) return "whatsapp";
    return "direct";
  }
  try { if (!sessionStorage.getItem("byb-src") || location.search) sessionStorage.setItem("byb-src", detectSource()); } catch (e) {}
  function leadSource() { try { return sessionStorage.getItem("byb-src") || detectSource(); } catch (e) { return detectSource(); } }

  /* ---------- Visitor count (no personal data). Skipped on Shady's own devices (set by the CRM) ---------- */
  (function () {
    try {
      if (localStorage.getItem("byb-notrack") === "1") return;
      if (sessionStorage.getItem("byb-visit")) return;
      sessionStorage.setItem("byb-visit", "1");
      var vid = localStorage.getItem("byb-vid");
      if (!vid) { vid = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem("byb-vid", vid); }
    } catch (e) { return; }
    var C = window.BYB_CONFIG || {}; if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY) return;
    var mob = matchMedia("(max-width: 820px)").matches || /Mobi|Android|iPhone/i.test(navigator.userAgent);
    fetch(C.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/site_visits", {
      method: "POST", keepalive: true,
      headers: { "Content-Type": "application/json", "apikey": C.SUPABASE_ANON_KEY, "Prefer": "return=minimal" },
      body: JSON.stringify({ source: leadSource(), device: mob ? "mobile" : "desktop", visitor: vid, lang: lang() })
    }).catch(function () {});
  })();

  /* ---------- Logo = back to top; in-page links scroll smoothly and keep the address clean ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = a.getAttribute("href");
      if (!id || id.charAt(0) !== "#" || id === "#") return;
      e.preventDefault();
      if (id === "#top") scrollTo({ top: 0, behavior: "smooth" });
      else { var t = document.querySelector(id); if (t) t.scrollIntoView({ behavior: "smooth" }); }
      if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    });
  });
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);

  /* ---------- Hero design picker (?hero=1..4) ---------- */
  (function () { var q = new URLSearchParams(location.search), h = q.get("hero"), d = q.get("design"); if (h) root.setAttribute("data-hero", h); if (d) root.setAttribute("data-design", d); })();

  /* ---------- Border glow: edge lights up toward the pointer ---------- */
  document.querySelectorAll(".card, .tabs, .form label").forEach(function (el) {
    el.classList.add("bglow");
    var sp = document.createElement("span"); sp.className = "edge-light"; sp.setAttribute("aria-hidden", "true"); el.appendChild(sp);
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect(), cx = r.width / 2, cy = r.height / 2;
      var dx = e.clientX - r.left - cx, dy = e.clientY - r.top - cy;
      var kx = dx ? cx / Math.abs(dx) : Infinity, ky = dy ? cy / Math.abs(dy) : Infinity;
      var edge = Math.min(Math.max(1 / Math.min(kx, ky), 0), 1);
      var ang = (dx || dy) ? Math.atan2(dy, dx) * 180 / Math.PI + 90 : 0; if (ang < 0) ang += 360;
      el.style.setProperty("--edge-proximity", (edge * 100).toFixed(2));
      el.style.setProperty("--cursor-angle", ang.toFixed(2) + "deg");
    });
  });

  /* ---------- Headline typing ---------- */
  var typed = false;
  function typeHero() {
    var parts = document.querySelectorAll(".hero .type"); if (!parts.length) return;
    var texts = [].map.call(parts, function (p) { return p.textContent; });
    parts.forEach(function (p) { p.textContent = ""; });
    var i = 0, k = 0;
    (function step() {
      if (i >= parts.length) return;
      parts[i].textContent = texts[i].slice(0, ++k);
      if (k >= texts[i].length) { i++; k = 0; setTimeout(step, 220); } else setTimeout(step, 70);
    })();
  }

  /* ---------- Headings word by word ---------- */
  function splitWords() {
    document.querySelectorAll(".words [data-i18n]").forEach(function (el) {
      var words = el.textContent.split(" ");
      el.innerHTML = "";
      words.forEach(function (w, n) {
        var s = document.createElement("span"); s.className = "w"; s.textContent = w;
        s.style.transitionDelay = (n * 90) + "ms"; el.appendChild(s);
        if (n < words.length - 1) el.appendChild(document.createTextNode(" "));
      });
    });
  }

  /* ---------- Mobile: light up the card in view ---------- */
  if ("IntersectionObserver" in window && matchMedia("(hover: none)").matches) {
    var lo = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("lit", e.isIntersecting); }); }, { rootMargin: "-40% 0px -40% 0px" });
    document.querySelectorAll(".card").forEach(function (c) { lo.observe(c); });
  }

  /* ---------- Start ---------- */
  var y = document.getElementById("yr"); if (y) y.textContent = "2024 – " + new Date().getFullYear();

  /* service details popup */
  (function () {
    var m = document.getElementById("svcModal"); if (!m) return;
    function open(k) {
      m.querySelectorAll(".svc-panel").forEach(function (p) { p.hidden = p.dataset.panel !== k; p.classList.remove("play"); if (!p.hidden) { void p.offsetWidth; p.classList.add("play"); } });
      m.querySelector(".svc-box").classList.add("wide"); m.querySelectorAll(".svc-cta").forEach(function (b) { b.href = waUrl(t("wa.svcmsg").replace("{s}", t("svc." + k + ".t"))); }); m.hidden = false; document.documentElement.style.overflow = "hidden"; document.documentElement.classList.add("svc-open");
      requestAnimationFrame(function () { m.classList.add("on"); });
    }
    function close() { m.classList.remove("on"); document.documentElement.style.overflow = ""; document.documentElement.classList.remove("svc-open"); setTimeout(function () { m.hidden = true; }, 200); }
    document.querySelectorAll(".svc-card").forEach(function (c) {
      c.addEventListener("click", function () { open(c.dataset.svc); });
      c.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(c.dataset.svc); } });
    });
    m.querySelectorAll("[data-close]").forEach(function (el) { el.addEventListener("click", close); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !m.hidden) close(); });
  })();

  /* testimonial video: plays with sound while on screen, stops when you scroll past */
  (function () {
    var v = document.getElementById("tvid"), b = document.getElementById("tsnd"); if (!v || !b) return;
    var card = v.closest(".tcard"), wantSound = true, inView = false;
    function show() { card.classList.toggle("sound", !v.muted); card.classList.toggle("muted-by-user", !wantSound); }
    function start() {
      v.muted = !wantSound;
      var p = v.play();
      if (p && p.catch) p.catch(function () { v.muted = true; show(); var q = v.play(); if (q && q.catch) q.catch(function () {}); });
      show();
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) {
        inView = e.isIntersecting;
        if (inView) start(); else { v.pause(); v.muted = true; show(); }
      }); }, { threshold: 0.5 }).observe(v);
    }
    function toggle() {
      if (v.muted) { wantSound = true; v.muted = false; } else { wantSound = false; v.muted = true; }
      var p = v.play(); if (p && p.catch) p.catch(function () {});
      show();
    }
    b.addEventListener("click", function (e) { e.stopPropagation(); toggle(); });
    var pp = document.getElementById("tpp"), sk = document.getElementById("tseek"), tm = document.getElementById("ttime"), seeking = false;
    function fmt(t) { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ":" + ("0" + (t % 60)).slice(-2); }
    function ppShow() { card.classList.toggle("paused", v.paused); }
    v.addEventListener("play", ppShow); v.addEventListener("pause", ppShow);
    v.addEventListener("timeupdate", function () { if (!seeking && v.duration) sk.value = Math.round(v.currentTime / v.duration * 1000); tm.textContent = fmt(v.currentTime) + " / " + fmt(v.duration); });
    v.addEventListener("loadedmetadata", function () { tm.textContent = "0:00 / " + fmt(v.duration); });
    sk.addEventListener("input", function () { seeking = true; if (v.duration) { v.currentTime = sk.value / 1000 * v.duration; tm.textContent = fmt(v.currentTime) + " / " + fmt(v.duration); } });
    sk.addEventListener("change", function () { seeking = false; });
    ["click", "pointerdown"].forEach(function (ev) { sk.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    pp.addEventListener("click", function (e) { e.stopPropagation(); if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); });
    v.addEventListener("click", function () { if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); });
    ["pointerdown", "keydown", "touchstart"].forEach(function (ev) {
      window.addEventListener(ev, function once() { if (inView && wantSound && v.muted) start(); }, { passive: true });
    });
  })();
  applyLang(lang());
  splitWords();
})();
