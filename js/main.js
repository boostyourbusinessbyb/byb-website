(function () {
  "use strict";
  var C = window.BYB_CONFIG || {};
  var T = window.BYB_I18N || {};
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
    var l = lang() === "ar" ? "en" : "ar"; store("byb-lang", l); applyLang(l);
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
        "Authorization": "Bearer " + C.SUPABASE_ANON_KEY,
        "Prefer": "return=minimal"
      },
      body: JSON.stringify({ name: name, phone: phone, need: need || null, language: lang() })
    }).then(function (r) { done(r.ok); }).catch(function () { done(false); });
  });

  /* ---------- Start ---------- */
  var y = document.getElementById("yr"); if (y) y.textContent = new Date().getFullYear();
  applyLang(lang());
})();
