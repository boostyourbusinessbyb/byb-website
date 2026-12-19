// Canvas backgrounds: circuit, waves, particles, warp, beams, mesh.
// Picked by <html data-bg="...">. Other values (glow, network, none...) are handled by CSS / main.js.
(function () {
  var root = document.documentElement;
  var MODES = { circuit: 1, waves: 1, particles: 1, warp: 1, beams: 1, mesh: 1 };
  var c = document.createElement("canvas"); c.id = "fx"; c.setAttribute("aria-hidden", "true");
  document.body.insertBefore(c, document.body.firstChild);
  var x = c.getContext("2d"), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  var mode = null, S = {}, last = 0, boost = 0, lastY = scrollY, mx = -1e4, my = -1e4;
  addEventListener("pointermove", function (e) { if (e.pointerType !== "touch") { mx = e.clientX * dpr; my = e.clientY * dpr; } }, { passive: true });
  addEventListener("scroll", function () { var y = scrollY; boost = Math.min(6, boost + Math.abs(y - lastY) / 60); lastY = y; }, { passive: true });
  function light() { return root.dataset.theme === "light"; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function size() { W = c.width = innerWidth * dpr; H = c.height = innerHeight * dpr; mode = null; }
  addEventListener("resize", size); size();

  /* ---- Circuit: glowing traces like the logo, with light pulses running along them ---- */
  function initCircuit() {
    var g = 34 * dpr, cols = Math.ceil(W / g), rows = Math.ceil(H / g), n = Math.round(Math.min(70, W * H / (9000 * dpr * dpr)));
    S.tr = [];
    var dirs = [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
    for (var i = 0; i < n; i++) {
      var cx = Math.floor(rnd(0, cols)), cy = Math.floor(rnd(0, rows)), d = Math.floor(rnd(0, 4)), pts = [[cx * g, cy * g]], len = 0, seg = [0];
      var steps = Math.floor(rnd(5, 14));
      for (var s = 0; s < steps; s++) {
        if (Math.random() < .3) d = Math.random() < .5 ? (d + 4 + (Math.random() < .5 ? 0 : 1)) % 8 : Math.floor(rnd(0, 4));
        var run = Math.floor(rnd(1, 4));
        cx += dirs[d][0] * run; cy += dirs[d][1] * run;
        var p = [cx * g, cy * g], q = pts[pts.length - 1];
        len += Math.hypot(p[0] - q[0], p[1] - q[1]); pts.push(p); seg.push(len);
      }
      S.tr.push({ p: pts, s: seg, L: len, pos: rnd(0, len), v: rnd(60, 160) * dpr, tail: rnd(50, 120) * dpr });
    }
  }
  function at(t, d) {
    var s = t.s, i = 1; while (i < s.length - 1 && s[i] < d) i++;
    var a = t.p[i - 1], b = t.p[i], k = (d - s[i - 1]) / ((s[i] - s[i - 1]) || 1);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  }
  function drawCircuit(dt) {
    var L = light();
    x.lineCap = "round"; x.lineJoin = "round";
    S.tr.forEach(function (t) {
      x.strokeStyle = L ? "rgba(45,140,255,.16)" : "rgba(45,140,255,.14)"; x.lineWidth = 1.2 * dpr;
      x.beginPath(); x.moveTo(t.p[0][0], t.p[0][1]); for (var i = 1; i < t.p.length; i++) x.lineTo(t.p[i][0], t.p[i][1]); x.stroke();
      var e = t.p[t.p.length - 1]; x.fillStyle = L ? "rgba(45,140,255,.35)" : "rgba(124,196,255,.35)";
      x.beginPath(); x.arc(e[0], e[1], 2.6 * dpr, 0, 6.3); x.fill();
      x.beginPath(); x.arc(t.p[0][0], t.p[0][1], 2 * dpr, 0, 6.3); x.fill();
      t.pos += t.v * (1 + boost) * dt; if (t.pos > t.L + t.tail) t.pos = -rnd(0, t.L);
      if (t.pos > 0) {
        var a = Math.max(0, t.pos - t.tail), b = Math.min(t.L, t.pos), n = 10;
        for (var k = 0; k < n; k++) {
          var p1 = at(t, a + (b - a) * k / n), p2 = at(t, a + (b - a) * (k + 1) / n), al = (k + 1) / n;
          x.strokeStyle = L ? "rgba(30,110,240," + al + ")" : "rgba(150,210,255," + al + ")"; x.lineWidth = (1.2 + al * 1.6) * dpr;
          x.beginPath(); x.moveTo(p1[0], p1[1]); x.lineTo(p2[0], p2[1]); x.stroke();
        }
        if (t.pos < t.L) { var h = at(t, t.pos); x.fillStyle = L ? "#2D8CFF" : "#fff"; x.shadowColor = "#2D8CFF"; x.shadowBlur = 14 * dpr; x.beginPath(); x.arc(h[0], h[1], 2.4 * dpr, 0, 6.3); x.fill(); x.shadowBlur = 0; }
      }
    });
  }

  /* ---- Waves: silky glowing lines that flow and bend around the mouse ---- */
  function initWaves() { S.t = 0; }
  function drawWaves(dt) {
    S.t += dt * (0.6 + boost * .5);
    var L = light(), n = 18, base = H * .62;
    for (var i = 0; i < n; i++) {
      var gr = x.createLinearGradient(0, 0, W, 0), a = L ? .35 : .45;
      gr.addColorStop(0, "rgba(45,140,255,0)"); gr.addColorStop(.3, "rgba(45,140,255," + a + ")");
      gr.addColorStop(.6, "rgba(124,196,255," + a + ")"); gr.addColorStop(1, "rgba(91,91,255,0)");
      x.strokeStyle = gr; x.lineWidth = (i % 4 === 0 ? 1.6 : .9) * dpr; x.beginPath();
      for (var px = 0; px <= W; px += 10 * dpr) {
        var y = base + (i - n / 2) * 9 * dpr
          + Math.sin(px * .0022 / dpr + S.t + i * .22) * 70 * dpr
          + Math.sin(px * .0057 / dpr - S.t * 1.4 + i * .5) * 22 * dpr;
        var dx = px - mx, dy = y - my, dd = dx * dx + dy * dy, R = 160 * dpr;
        if (dd < R * R * 4) y += (dy >= 0 ? 1 : -1) * 40 * dpr * Math.exp(-dd / (R * R));
        px ? x.lineTo(px, y) : x.moveTo(px, y);
      }
      x.stroke();
    }
  }

  /* ---- Particles: glowing dust rising, faster when you scroll ---- */
  function initParticles() {
    var n = Math.round(Math.min(140, W * H / (7000 * dpr * dpr))); S.p = [];
    for (var i = 0; i < n; i++) S.p.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(.6, 2.4) * dpr, v: rnd(10, 45) * dpr, w: rnd(0, 6.3), s: rnd(.5, 1.5) });
  }
  function drawParticles(dt) {
    var L = light();
    S.p.forEach(function (p) {
      p.y -= p.v * (1 + boost * 1.5) * dt; p.w += dt * p.s; p.x += Math.sin(p.w) * .3 * dpr;
      var dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy); if (d < 120 * dpr && d > 0) { p.x += dx / d * 1.5 * dpr; p.y += dy / d * 1.5 * dpr; }
      if (p.y < -10) { p.y = H + 10; p.x = rnd(0, W); }
      var tw = .55 + .45 * Math.sin(p.w * 2);
      var g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 6);
      g.addColorStop(0, L ? "rgba(45,140,255," + .5 * tw + ")" : "rgba(124,196,255," + .55 * tw + ")"); g.addColorStop(1, "rgba(45,140,255,0)");
      x.fillStyle = g; x.beginPath(); x.arc(p.x, p.y, p.r * 6, 0, 6.3); x.fill();
      x.fillStyle = L ? "rgba(30,110,240," + tw + ")" : "rgba(230,245,255," + tw + ")"; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.3); x.fill();
    });
  }

  /* ---- Warp: flying through stars, speeds up when you scroll ---- */
  function initWarp() { S.s = []; for (var i = 0; i < 260; i++) S.s.push({ x: rnd(-1, 1), y: rnd(-1, 1), z: rnd(.05, 1), pz: 0 }); }
  function drawWarp(dt) {
    var L = light(), cx = W / 2 + (mx > 0 ? (mx - W / 2) * .08 : 0), cy = H * .42 + (my > 0 ? (my - H / 2) * .08 : 0), f = Math.max(W, H) * .5;
    S.s.forEach(function (s) {
      s.pz = s.z; s.z -= dt * (.12 + boost * .35);
      if (s.z <= .02) { s.x = rnd(-1, 1); s.y = rnd(-1, 1); s.z = 1; s.pz = 1; return; }
      var X = cx + s.x / s.z * f * .5, Y = cy + s.y / s.z * f * .5, PX = cx + s.x / s.pz * f * .5, PY = cy + s.y / s.pz * f * .5;
      var a = Math.min(1, (1 - s.z) * 1.4);
      x.strokeStyle = L ? "rgba(30,110,240," + a * .7 + ")" : "rgba(170,215,255," + a + ")"; x.lineWidth = (1 - s.z) * 2.6 * dpr;
      x.beginPath(); x.moveTo(PX, PY); x.lineTo(X, Y); x.stroke();
    });
  }

  /* ---- Beams: tall light beams drifting, with sparks falling down them ---- */
  function initBeams() {
    S.b = []; for (var i = 0; i < 7; i++) S.b.push({ x: rnd(0, 1), w: rnd(60, 180) * dpr, sp: rnd(.03, .08), ph: rnd(0, 6.3), a: rnd(.08, .2), k: rnd(0, 1), kv: rnd(.15, .35) });
  }
  function drawBeams(dt) {
    var L = light();
    S.b.forEach(function (b) {
      b.ph += dt * b.sp * (1 + boost); var bx = (b.x + Math.sin(b.ph) * .12) * W;
      var g = x.createLinearGradient(bx - b.w / 2, 0, bx + b.w / 2, 0), a = b.a * (L ? .9 : 1);
      g.addColorStop(0, "rgba(45,140,255,0)"); g.addColorStop(.5, "rgba(45,140,255," + a + ")"); g.addColorStop(1, "rgba(45,140,255,0)");
      x.fillStyle = g; x.fillRect(bx - b.w / 2, 0, b.w, H);
      x.fillStyle = L ? "rgba(45,140,255," + a * 2 + ")" : "rgba(124,196,255," + a * 2.5 + ")"; x.fillRect(bx - .5 * dpr, 0, 1 * dpr, H);
      b.k += dt * b.kv * (1 + boost); if (b.k > 1.2) b.k = -.2;
      var ky = b.k * H, sg = x.createLinearGradient(0, ky - 140 * dpr, 0, ky);
      sg.addColorStop(0, "rgba(124,196,255,0)"); sg.addColorStop(1, L ? "rgba(30,110,240,.9)" : "rgba(255,255,255,.95)");
      x.fillStyle = sg; x.fillRect(bx - 1 * dpr, ky - 140 * dpr, 2 * dpr, 140 * dpr);
    });
  }

  /* ---- Mesh: big blue light shapes slowly melting into each other ---- */
  function initMesh() {
    S.m = [["45,140,255", .55], ["30,58,138", .7], ["124,196,255", .35], ["91,91,255", .4], ["45,140,255", .4]].map(function (c, i) {
      return { c: c[0], a: c[1], r: rnd(.35, .55), fx: rnd(.05, .12), fy: rnd(.04, .1), px: rnd(0, 6.3), py: rnd(0, 6.3) };
    });
    S.t = 0;
  }
  function drawMesh(dt) {
    S.t += dt * (1 + boost * .6); var L = light(), R = Math.max(W, H);
    x.globalCompositeOperation = L ? "source-over" : "lighter";
    S.m.forEach(function (m, i) {
      var cx = W * (.5 + .4 * Math.sin(S.t * m.fx * 6.3 + m.px)), cy = H * (.5 + .4 * Math.cos(S.t * m.fy * 6.3 + m.py)), r = R * m.r;
      var g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, "rgba(" + m.c + "," + m.a * (L ? .45 : .5) + ")"); g.addColorStop(1, "rgba(" + m.c + ",0)");
      x.fillStyle = g; x.fillRect(0, 0, W, H);
    });
    x.globalCompositeOperation = "source-over";
  }

  var INIT = { circuit: initCircuit, waves: initWaves, particles: initParticles, warp: initWarp, beams: initBeams, mesh: initMesh };
  var DRAW = { circuit: drawCircuit, waves: drawWaves, particles: drawParticles, warp: drawWarp, beams: drawBeams, mesh: drawMesh };
  function frame(now) {
    var dt = last ? Math.min((now - last) / 1000, .05) : 0; last = now;
    var m = root.dataset.bg;
    if (!MODES[m]) { if (mode) { x.clearRect(0, 0, W, H); mode = null; } c.style.display = "none"; requestAnimationFrame(frame); return; }
    c.style.display = "block";
    if (m !== mode) { mode = m; S = {}; INIT[m](); }
    boost *= Math.exp(-dt / .35);
    x.clearRect(0, 0, W, H);
    DRAW[m](dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
