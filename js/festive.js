/* BYB Christmas vibes: snow, Santa hat on the logo, lights along the top.
   Turns itself off after END. In the CRM there is a small ❄ button to turn it off/on (per browser). */
(function () {
  var END = new Date("2027-01-08T00:00:00+02:00");
  if (new Date() >= END) return;
  var isCRM = /\/crm\//.test(location.pathname);
  var off = false; try { off = localStorage.getItem("byb-xmas") === "off"; } catch (e) {}

  var css = document.createElement("style");
  css.textContent =
    ".xm-hat{position:absolute;pointer-events:none;z-index:3}.xm-hat svg{display:block;width:100%;height:auto;overflow:visible}" +
    ".xm-red{filter:drop-shadow(0 0 2px #ff2d46) drop-shadow(0 0 7px rgba(255,45,70,.75))}.xm-white{filter:drop-shadow(0 0 2px #fff) drop-shadow(0 0 6px rgba(160,210,255,.8))}" +
    ".xm-hat{animation:xmGl 3s ease-in-out infinite}@keyframes xmGl{0%,100%{opacity:1}50%{opacity:.85}}" +
    ".xm-wrap{position:relative;display:inline-block;line-height:0;flex:none}" +
    ".xm-lights{position:fixed;left:0;right:0;top:0;height:14px;z-index:60;pointer-events:none;overflow:hidden}" +
    ".xm-lights:before{content:'';position:absolute;left:0;right:0;top:3px;height:1px;background:rgba(255,255,255,.18)}" +
    ".xm-lights i{position:absolute;top:3px;width:6px;height:9px;border-radius:50% 50% 50% 50%/40% 40% 60% 60%;animation:xmTw 2.4s ease-in-out infinite}" +
    "@keyframes xmTw{0%,100%{opacity:1}50%{opacity:.35}}" +
    ".xm-snow{position:fixed;inset:0;pointer-events:none;z-index:59}" +
    ".xm-tg{position:fixed;left:14px;bottom:86px;z-index:61;width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.18);background:rgba(20,24,32,.85);color:#fff;font-size:18px;cursor:pointer}" +
    "@media (min-width:761px){.xm-tg{bottom:16px;left:auto;right:16px}}" +
    ".xm-tg.off{opacity:.45}" +
    "html.xm-off .xm-hat,html.xm-off .xm-lights,html.xm-off .xm-snow{display:none}";
  document.head.appendChild(css);
  if (off) document.documentElement.classList.add("xm-off");

  var HAT = '<svg viewBox="0 0 124 92" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
    '<g class="xm-red"><path d="M22 66 C25 42 40 20 64 13 C82 9 99 17 106 34 C98 28 88 28 81 34 C89 44 95 55 97 66" fill="rgba(255,45,70,.13)" stroke="#ff4458" stroke-width="2.6"/>' +
    '<path d="M38 62 V48 L50 37" stroke="#ff7b88" stroke-width="1.5"/><circle cx="50" cy="37" r="2.2" fill="#ffd1d6" stroke="none"/>' +
    '<path d="M56 62 V42 L68 29" stroke="#ff7b88" stroke-width="1.5"/><circle cx="68" cy="29" r="2.2" fill="#ffd1d6" stroke="none"/>' +
    '<path d="M74 62 V52 L84 45" stroke="#ff7b88" stroke-width="1.5"/><circle cx="84" cy="45" r="2.2" fill="#ffd1d6" stroke="none"/></g>' +
    '<g class="xm-white"><rect x="13" y="63" width="94" height="17" rx="8.5" fill="rgba(255,255,255,.10)" stroke="#fff" stroke-width="2.6"/>' +
    '<path d="M24 71.5 h4 M36 71.5 h4 M48 71.5 h4 M60 71.5 h4 M72 71.5 h4 M84 71.5 h4 M96 71.5 h2" stroke="#fff" stroke-width="2" opacity=".7"/>' +
    '<circle cx="108" cy="40" r="7.5" fill="rgba(255,255,255,.12)" stroke="#fff" stroke-width="2.6"/></g></svg>';

  function hatOn(box, imgEl, o) {
    var h = document.createElement("span"); h.className = "xm-hat"; h.innerHTML = HAT;
    h.style.width = o.w; h.style.left = o.l; h.style.top = o.t; h.style.transform = "scaleX(-1) rotate(" + o.r + "deg)";
    box.appendChild(h);
  }
  function hats() {
    // hero head (website)
    document.querySelectorAll(".hero-head").forEach(function (b) {
      if (getComputedStyle(b).position === "static") b.style.position = "relative";
      hatOn(b, null, { w: "58%", l: "9%", t: "-12%", r: -10 });
    });
    // small logos (website header/footer, CRM sidebar + login)
    document.querySelectorAll(".brand img, #loginForm > img").forEach(function (img) {
      if (img.closest(".xm-wrap")) return;
      var w = document.createElement("span"); w.className = "xm-wrap";
      img.parentNode.insertBefore(w, img); w.appendChild(img);
      hatOn(w, img, { w: "125%", l: "-22%", t: "-40%", r: -10 });
    });
  }
  function lights() {
    var L = document.createElement("div"); L.className = "xm-lights";
    var cols = ["#ff3b3b", "#ffd23f", "#2ee66b", "#3fa9ff", "#ff8a3d"], n = Math.ceil(window.innerWidth / 26) + 2, h = "";
    for (var i = 0; i < n; i++) {
      var c = cols[i % cols.length];
      h += '<i style="left:' + (i * 26 + 8) + 'px;background:' + c + ';box-shadow:0 0 7px 2px ' + c + ';animation-delay:' + (i % 5) * 0.45 + 's"></i>';
    }
    L.innerHTML = h; document.body.appendChild(L);
  }
  function snow() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var cv = document.createElement("canvas"); cv.className = "xm-snow"; document.body.appendChild(cv);
    var ctx = cv.getContext("2d"), W, H, dpr = Math.min(2, window.devicePixelRatio || 1), F = [];
    var N = isCRM ? (window.innerWidth < 700 ? 90 : 160) : (window.innerWidth < 700 ? 32 : 55);
    function size() { W = window.innerWidth; H = window.innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); window.addEventListener("resize", size);
    for (var i = 0; i < N; i++) F.push({ x: Math.random() * W, y: Math.random() * H, r: 1.2 + Math.random() * 2.6, s: 0.3 + Math.random() * 0.8, d: Math.random() * 6.28, a: 0.35 + Math.random() * 0.5 });
    var last = 0;
    function tick(t) {
      requestAnimationFrame(tick);
      if (document.hidden || document.documentElement.classList.contains("xm-off") || t - last < 33) return; last = t;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < F.length; i++) {
        var f = F[i]; f.y += f.s; f.d += 0.01; f.x += Math.sin(f.d) * 0.35;
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
        ctx.globalAlpha = f.a; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
      }
    }
    requestAnimationFrame(tick);
  }
  function toggle() {
    if (!isCRM) return;
    var b = document.createElement("button"); b.className = "xm-tg" + (off ? " off" : ""); b.type = "button"; b.title = "Christmas on / off"; b.textContent = "\u2744";
    b.addEventListener("click", function () {
      off = !off; document.documentElement.classList.toggle("xm-off", off); b.classList.toggle("off", off);
      try { localStorage.setItem("byb-xmas", off ? "off" : "on"); } catch (e) {}
    });
    document.body.appendChild(b);
  }
  function go() { snow(); toggle(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
