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

  /* ---------- Contact form: save in Supabase + open WhatsApp ---------- */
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
    var waText = t("wa.form").replace("{name}", name).replace("{phone}", phone).replace("{need}", need || "-");
    var waWin = window.open("", "_blank");

    function done(ok) {
      btn.disabled = false; btn.textContent = t("ct.send");
      msg.textContent = ok ? t("ct.ok") : t("ct.err"); msg.classList.add(ok ? "ok" : "err");
      if (waWin) { waWin.location = waUrl(waText); } else { window.location.href = waUrl(waText); }
      if (ok) form.reset();
    }

    if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY) { done(true); return; }
    fetch(C.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/contact_submissions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": C.SUPABASE_ANON_KEY,
        "Prefer": "return=minimal"
      },
      body: JSON.stringify({ name: name, phone: phone, need: need || null, language: lang() })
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
  var y = document.getElementById("yr"); if (y) y.textContent = new Date().getFullYear();
  applyLang(lang());
  splitWords();
})();
