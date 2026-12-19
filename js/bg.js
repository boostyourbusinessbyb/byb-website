// Canvas backgrounds: circuit, waves, particles, warp, beams, mesh.
// Picked by <html data-bg="...">. Other values (glow, network, none...) are handled by CSS / main.js.
(function () {
  var root = document.documentElement;
  var MODES = { circuit: 1, waves: 1, particles: 1, warp: 1, beams: 1, mesh: 1, hyper: 1, warp2: 1, warp3: 1, warp4: 1, warp5: 1, spiral: 1, galaxy: 1, nebula: 1, blackhole: 1, layers: 1, wormhole: 1 };
  var c = document.createElement("canvas"); c.id = "fx"; c.setAttribute("aria-hidden", "true");
  document.body.insertBefore(c, document.body.firstChild);
  var x = c.getContext("2d"), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  var mode = null, S = {}, last = 0, boost = 0, sdir = 1, lastY = scrollY, mx = -1e4, my = -1e4;
  addEventListener("pointermove", function (e) { if (e.pointerType !== "touch") { mx = e.clientX * dpr; my = e.clientY * dpr; } }, { passive: true });
  addEventListener("scroll", function () { var y = scrollY; boost = Math.min(6, boost + Math.abs(y - lastY) / 60); if (y !== lastY) sdir = y > lastY ? 1 : -1; lastY = y; }, { passive: true });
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


  /* ===== Warp family ===== */
  function proj(s, cx, cy, f) { return [cx + s.x / s.z * f, cy + s.y / s.z * f]; }
  function center() { return [W / 2 + (mx > 0 ? (mx - W / 2) * .12 : 0), H * .45 + (my > 0 ? (my - H / 2) * .12 : 0)]; }
  function starCol(a, L) { return L ? "rgba(30,110,240," + a * .8 + ")" : "rgba(" + Math.round(150 + 105 * a) + "," + Math.round(200 + 55 * a) + ",255," + a + ")"; }

  /* Hyperspace: dense, long streaks; scrolling jumps to light speed, scrolling up reverses */
  function initHyper() { S.s = []; for (var i = 0; i < 700; i++) S.s.push({ x: rnd(-1, 1), y: rnd(-1, 1), z: rnd(.02, 1) }); S.v = .2; }
  function drawHyper(dt) {
    var L = light(), c = center(), f = Math.max(W, H) * .45;
    S.v += ((.18 + boost * .9) * sdir - S.v) * (1 - Math.exp(-dt / .25));
    var g = x.createRadialGradient(c[0], c[1], 0, c[0], c[1], Math.max(W, H) * .5);
    g.addColorStop(0, "rgba(45,140,255," + Math.min(.35, .08 + boost * .05) + ")"); g.addColorStop(1, "rgba(45,140,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    var stretch = 1 + Math.abs(S.v) * 4;
    S.s.forEach(function (s) {
      var pz = s.z; s.z -= dt * S.v;
      if (s.z <= .02) { s.x = rnd(-1, 1); s.y = rnd(-1, 1); s.z = 1; return; }
      if (s.z > 1) { s.x = rnd(-1, 1); s.y = rnd(-1, 1); s.z = .03; return; }
      var p = proj(s, c[0], c[1], f), tz = Math.min(1.05, s.z + (pz - s.z) * stretch * 3 + .004), q = [c[0] + s.x / tz * f, c[1] + s.y / tz * f];
      var a = Math.min(1, (1 - s.z) * 1.3);
      x.strokeStyle = starCol(a, L); x.lineWidth = Math.max(.6, (1 - s.z) * 3) * dpr;
      x.beginPath(); x.moveTo(q[0], q[1]); x.lineTo(p[0], p[1]); x.stroke();
    });
  }

  /* Spiral warp: stars swirl around you while flying in; scroll spins it faster */
  function initSpiral() { S.s = []; for (var i = 0; i < 520; i++) { var a = rnd(0, 6.3), r = rnd(.1, 1); S.s.push({ a: a, r: r, z: rnd(.03, 1) }); } S.rot = 0; }
  function drawSpiral(dt) {
    var L = light(), c = center(), f = Math.max(W, H) * .42;
    S.rot += dt * (.25 + boost * .5) * sdir;
    S.s.forEach(function (s) {
      var pz = s.z; s.z -= dt * (.13 + boost * .3);
      if (s.z <= .03) { s.z = 1; s.a = rnd(0, 6.3); s.r = rnd(.1, 1); return; }
      var a1 = s.a + S.rot + (1 - s.z) * 2.2, a0 = s.a + S.rot + (1 - pz) * 2.2 - .02;
      var X = c[0] + Math.cos(a1) * s.r / s.z * f * .5, Y = c[1] + Math.sin(a1) * s.r / s.z * f * .5;
      var PX = c[0] + Math.cos(a0) * s.r / (pz + .01) * f * .5, PY = c[1] + Math.sin(a0) * s.r / (pz + .01) * f * .5;
      var al = Math.min(1, (1 - s.z) * 1.4);
      x.strokeStyle = starCol(al, L); x.lineWidth = (1 - s.z) * 2.8 * dpr;
      x.beginPath(); x.moveTo(PX, PY); x.lineTo(X, Y); x.stroke();
    });
  }

  /* Galaxy: a huge spinning galaxy of stars; scrolling spins it and flies you into the middle */
  function initGalaxy() {
    S.s = []; for (var i = 0; i < 2200; i++) { var arm = i % 3, r = Math.pow(Math.random(), .7), a = arm * 2.094 + r * 5.5 + rnd(-.35, .35) * (1.2 - r); S.s.push({ r: r, a: a, y: rnd(-.04, .04) * (1 - r), b: rnd(.3, 1) }); }
    S.rot = 0;
  }
  function drawGalaxy(dt) {
    var L = light(), c = [W / 2, H * .48], sp = Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
    S.rot += dt * (.06 + boost * .25) * sdir;
    var zoom = Math.max(W, H) * (.45 + sp * .9), tilt = .38 + sp * .5 + (my > 0 ? (my / H - .5) * .3 : 0);
    var core = x.createRadialGradient(c[0], c[1], 0, c[0], c[1], zoom * .35);
    core.addColorStop(0, L ? "rgba(45,140,255,.35)" : "rgba(180,220,255,.5)"); core.addColorStop(.3, "rgba(45,140,255,.18)"); core.addColorStop(1, "rgba(45,140,255,0)");
    x.fillStyle = core; x.fillRect(0, 0, W, H);
    S.s.forEach(function (s) {
      var a = s.a + S.rot * (1.4 - s.r), X = Math.cos(a) * s.r, Z = Math.sin(a) * s.r;
      var px = c[0] + X * zoom, py = c[1] + (Z * tilt + s.y) * zoom;
      if (px < -5 || px > W + 5 || py < -5 || py > H + 5) return;
      x.fillStyle = starCol(s.b * (1 - s.r * .5), L); x.fillRect(px, py, (1 + s.b) * dpr, (1 + s.b) * dpr);
    });
  }

  /* Layers: 3 depths of stars that move with your scroll (parallax), plus shooting stars */
  function initLayers() {
    S.l = [0, 1, 2].map(function (k) { var a = []; for (var i = 0; i < 160; i++) a.push({ x: rnd(0, W), y: rnd(0, H * 3), r: (k + 1) * .7 * dpr, tw: rnd(0, 6.3) }); return a; });
    S.sh = []; S.t = 0;
  }
  function drawLayers(dt) {
    var L = light(); S.t += dt;
    S.l.forEach(function (layer, k) {
      var off = scrollY * dpr * (.15 + k * .35);
      layer.forEach(function (s) {
        var y = ((s.y - off) % (H * 3) + H * 3) % (H * 3); if (y > H) return;
        var a = (.35 + k * .3) * (.6 + .4 * Math.sin(S.t * 2 + s.tw)), len = boost * (k + 1) * 6 * dpr;
        x.strokeStyle = starCol(a, L); x.fillStyle = starCol(a, L);
        if (len > 1) { x.lineWidth = s.r; x.beginPath(); x.moveTo(s.x, y); x.lineTo(s.x, y + len * sdir); x.stroke(); }
        else { x.beginPath(); x.arc(s.x, y, s.r, 0, 6.3); x.fill(); }
      });
    });
    if (Math.random() < dt * .8) S.sh.push({ x: rnd(W * .2, W * 1.1), y: rnd(-H * .1, H * .4), l: 0 });
    S.sh = S.sh.filter(function (s) {
      s.l += dt; var p = s.l / .9; if (p > 1) return false;
      var hx = s.x - p * W * .45, hy = s.y + p * H * .45, g = x.createLinearGradient(hx + 120 * dpr, hy - 120 * dpr, hx, hy);
      g.addColorStop(0, "rgba(124,196,255,0)"); g.addColorStop(1, L ? "rgba(30,110,240,.9)" : "rgba(255,255,255,.95)");
      x.strokeStyle = g; x.lineWidth = 2 * dpr; x.beginPath(); x.moveTo(hx + 120 * dpr, hy - 120 * dpr); x.lineTo(hx, hy); x.stroke();
      return true;
    });
  }

  /* Wormhole: rings made of stars rushing at you, the whole tunnel bends toward your mouse */
  function initWormhole() { S.r = []; for (var i = 0; i < 26; i++) S.r.push({ z: i / 26 + .02, a: rnd(0, 6.3) }); S.rot = 0; }
  function drawWormhole(dt) {
    var L = light(), f = Math.max(W, H) * .35, bx = mx > 0 ? (mx - W / 2) : 0, by = my > 0 ? (my - H / 2) : 0;
    S.rot += dt * (.2 + boost * .3) * sdir;
    S.r.forEach(function (r) {
      r.z -= dt * (.12 + boost * .3);
      if (r.z <= .02) { r.z = 1; r.a = rnd(0, 6.3); }
      var k = 1 / r.z, cx = W / 2 + bx * (1 - r.z) * .6, cy = H * .45 + by * (1 - r.z) * .6, rad = f * .5 * k, al = Math.min(1, (1 - r.z) * 1.2);
      for (var j = 0; j < 36; j++) {
        var a = r.a + S.rot + j / 36 * 6.2832, px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
        if (px < -10 || px > W + 10 || py < -10 || py > H + 10) continue;
        var sz = (1 - r.z) * 3.2 * dpr + .5;
        x.fillStyle = starCol(al, L); x.beginPath(); x.arc(px, py, sz, 0, 6.3); x.fill();
      }
    });
    var g = x.createRadialGradient(W / 2 + bx * .1, H * .45 + by * .1, 0, W / 2, H * .45, f * .6);
    g.addColorStop(0, "rgba(45,140,255,.35)"); g.addColorStop(1, "rgba(45,140,255,0)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  }


  /* ===== More "5 Warp" variations ===== */
  var WV = {
    warp2: { n: 600, col: "blue", sp: .16, steer: .12, glow: 0, trail: 0, size: 3.2 },   // denser, blue stars
    warp3: { n: 380, col: "mix", sp: .14, steer: .12, glow: 1, trail: 0, size: 2.8 },    // with a pulsing blue glow in the middle
    warp4: { n: 320, col: "mix", sp: .14, steer: .12, glow: 0, trail: 1, size: 2.6 },    // long light trails
    warp5: { n: 420, col: "mix", sp: .15, steer: .55, glow: .6, trail: 0, size: 3 }      // you steer it with the mouse
  };
  function initWarpV() { var o = WV[mode]; S.s = []; S.t = 0; for (var i = 0; i < o.n; i++) S.s.push({ x: rnd(-1, 1), y: rnd(-1, 1), z: rnd(.05, 1), h: Math.random() }); S.v = o.sp; }
  function drawWarpV(dt) {
    var o = WV[mode], L = light(); S.t += dt;
    S.v += ((o.sp + boost * .4) * sdir - S.v) * (1 - Math.exp(-dt / .3));
    var cx = W / 2 + (mx > 0 ? (mx - W / 2) * o.steer : 0), cy = H * .45 + (my > 0 ? (my - H / 2) * o.steer : 0), f = Math.max(W, H) * .25;
    if (o.glow) {
      var pr = .22 + .1 * Math.sin(S.t * 1.6) + boost * .05, g = x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * .4);
      g.addColorStop(0, "rgba(45,140,255," + Math.min(.5, pr * o.glow) + ")"); g.addColorStop(.4, "rgba(30,58,138," + pr * .5 * o.glow + ")"); g.addColorStop(1, "rgba(45,140,255,0)");
      x.fillStyle = g; x.fillRect(0, 0, W, H);
    }
    S.s.forEach(function (s) {
      s.pz = s.z; s.z -= dt * S.v;
      if (s.z <= .02) { s.x = rnd(-1, 1); s.y = rnd(-1, 1); s.z = 1; s.pz = 1; return; }
      if (s.z > 1) { s.x = rnd(-1, 1); s.y = rnd(-1, 1); s.z = .05; s.pz = .05; return; }
      var X = cx + s.x / s.z * f, Y = cy + s.y / s.z * f, PX = cx + s.x / s.pz * f, PY = cy + s.y / s.pz * f;
      var a = Math.min(1, (1 - s.z) * 1.4), c;
      if (L) c = "rgba(30,110,240," + a * .8 + ")";
      else if (o.col === "blue") c = "rgba(" + Math.round(60 + 90 * a) + "," + Math.round(150 + 70 * a) + ",255," + a + ")";
      else c = s.h < .55 ? "rgba(255,255,255," + a + ")" : "rgba(124,196,255," + a + ")";
      x.strokeStyle = c; x.lineWidth = (1 - s.z) * o.size * dpr;
      x.beginPath(); x.moveTo(PX, PY); x.lineTo(X, Y); x.stroke();
    });
  }


  /* Nebula galaxy: the galaxy wrapped in glowing blue gas clouds that turn with it */
  function initNebula() {
    initGalaxy();
    var n = document.createElement("canvas"), sz = 512; n.width = n.height = sz; var g = n.getContext("2d");
    for (var i = 0; i < 70; i++) {
      var arm = i % 3, r = Math.pow(Math.random(), .8) * .48, a = arm * 2.094 + r * 11 + rnd(-.4, .4);
      var px = sz / 2 + Math.cos(a) * r * sz, py = sz / 2 + Math.sin(a) * r * sz, rad = rnd(25, 80);
      var cols = ["45,140,255", "91,91,255", "124,196,255", "30,58,138"], cc = cols[i % 4];
      var gr = g.createRadialGradient(px, py, 0, px, py, rad); gr.addColorStop(0, "rgba(" + cc + ",.22)"); gr.addColorStop(1, "rgba(" + cc + ",0)");
      g.fillStyle = gr; g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
    S.neb = n;
  }
  function drawNebula(dt) {
    var c = [W / 2, H * .48], sp = Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
    var zoom = Math.max(W, H) * (.45 + sp * .9), tilt = .38 + sp * .5 + (my > 0 ? (my / H - .5) * .3 : 0);
    x.save(); x.translate(c[0], c[1]); x.scale(1, tilt); x.rotate(S.rot * 1.1);
    x.globalCompositeOperation = light() ? "source-over" : "lighter";
    x.drawImage(S.neb, -zoom * 1.05, -zoom * 1.05, zoom * 2.1, zoom * 2.1);
    x.restore(); x.globalCompositeOperation = "source-over";
    drawGalaxy(dt);
  }

  /* Black hole: stars spin around a dark centre and get pulled in; scrolling spins it faster */
  function initBlackhole() { S.s = []; for (var i = 0; i < 900; i++) S.s.push(newOrb(true)); }
  function newOrb(any) { return { r: any ? rnd(.12, 1.3) : rnd(1, 1.35), a: rnd(0, 6.3), b: rnd(.3, 1), h: Math.random() }; }
  function drawBlackhole(dt) {
    var L = light(), sp = Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
    var cx = W / 2 + (mx > 0 ? (mx - W / 2) * .05 : 0), cy = H * .46 + (my > 0 ? (my - H / 2) * .05 : 0), R = Math.min(W, H) * (.42 + sp * .35);
    var tilt = .32 + .18 * Math.sin(sp * 3.14);
    var hz = R * .11;
    var g = x.createRadialGradient(cx, cy, hz * .8, cx, cy, R * 1.1);
    g.addColorStop(0, "rgba(124,196,255,.45)"); g.addColorStop(.12, "rgba(45,140,255,.25)"); g.addColorStop(.5, "rgba(30,58,138,.08)"); g.addColorStop(1, "rgba(45,140,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.lineCap = "round";
    S.s.forEach(function (s, i) {
      var w = (.35 + boost * .6) * sdir / Math.pow(Math.max(s.r, .12), 1.5);
      var a0 = s.a; s.a += w * dt; s.r -= dt * (.012 + boost * .03) / Math.max(s.r, .2);
      if (s.r < .11) { S.s[i] = newOrb(false); return; }
      var x0 = cx + Math.cos(a0) * s.r * R, y0 = cy + Math.sin(a0) * s.r * R * tilt, x1 = cx + Math.cos(s.a) * s.r * R, y1 = cy + Math.sin(s.a) * s.r * R * tilt;
      var near = Math.max(0, 1 - s.r), al = Math.min(1, s.b * (.35 + near * 1.2));
      x.strokeStyle = L ? "rgba(30,110,240," + al * .8 + ")" : (s.h < .5 ? "rgba(255,255,255," + al + ")" : "rgba(124,196,255," + al + ")");
      x.lineWidth = (.8 + near * 2) * dpr; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
    });
    x.fillStyle = L ? "#0B0C0F" : "#000"; x.shadowColor = "#2D8CFF"; x.shadowBlur = 40 * dpr;
    x.beginPath(); x.ellipse(cx, cy, hz, hz, 0, 0, 6.3); x.fill(); x.shadowBlur = 0;
    x.strokeStyle = "rgba(160,215,255,.85)"; x.lineWidth = 1.5 * dpr; x.beginPath(); x.ellipse(cx, cy, hz * 1.08, hz * 1.08, 0, 0, 6.3); x.stroke();
  }

  var INIT = { circuit: initCircuit, waves: initWaves, particles: initParticles, warp: initWarp, beams: initBeams, mesh: initMesh, hyper: initHyper, warp2: initWarpV, warp3: initWarpV, warp4: initWarpV, warp5: initWarpV, spiral: initSpiral, galaxy: initGalaxy, nebula: initNebula, blackhole: initBlackhole, layers: initLayers, wormhole: initWormhole };
  var DRAW = { circuit: drawCircuit, waves: drawWaves, particles: drawParticles, warp: drawWarp, beams: drawBeams, mesh: drawMesh, hyper: drawHyper, warp2: drawWarpV, warp3: drawWarpV, warp4: drawWarpV, warp5: drawWarpV, spiral: drawSpiral, galaxy: drawGalaxy, nebula: drawNebula, blackhole: drawBlackhole, layers: drawLayers, wormhole: drawWormhole };
  var lastAct = performance.now(), calm = 1;
  ["scroll", "pointermove", "pointerdown", "touchmove", "wheel", "keydown"].forEach(function (ev) { addEventListener(ev, function () { lastAct = performance.now(); }, { passive: true }); });
  function frame(now) {
    var dt = last ? Math.min((now - last) / 1000, .05) : 0; last = now;
    var idle = now - lastAct > 1500;
    calm += ((idle ? .15 : 1) - calm) * (1 - Math.exp(-dt / (idle ? 1.2 : .35)));
    dt *= calm;
    var m = root.dataset.bg;
    if (!MODES[m]) { if (mode) { x.clearRect(0, 0, W, H); mode = null; } c.style.display = "none"; requestAnimationFrame(frame); return; }
    c.style.display = "block";
    if (m !== mode) { mode = m; S = {}; INIT[m](); }
    boost *= Math.exp(-dt / .35);
    if (m === "warp4") { x.fillStyle = light() ? "rgba(245,245,247,.22)" : "rgba(0,0,0,.18)"; x.fillRect(0, 0, W, H); } else x.clearRect(0, 0, W, H);
    DRAW[m](dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
