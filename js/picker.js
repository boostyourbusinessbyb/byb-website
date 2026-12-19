// Headline animation + background. Defaults below; ?pick in the link shows a chooser.
(function () {
  var root = document.documentElement;
  var DEF_ANIM = "1", DEF_BG = "glow";
  var q = new URLSearchParams(location.search);
  function get(k, d) { if (!q.has("pick")) return q.get(k) || d; try { return q.get(k) || localStorage.getItem("byb-" + k) || d; } catch (e) { return q.get(k) || d; } }
  root.dataset.anim = get("anim", DEF_ANIM);
  root.dataset.bg = get("bg", DEF_BG);
  function replay() {
    var h = document.querySelector(".hero-txt"); if (!h) return;
    var c = h.cloneNode(true); h.parentNode.replaceChild(c, h);
  }
  if (!q.has("pick")) return;
  var anims = [["1","Slide up"],["2","Blur in"],["3","Line wipe"],["4","Shine"],["5","Drop in"],["6","Fade + line"]];
  var bgs = [["warp","5 Warp"],["hyper","5.1 Light speed"],["warp2","5.2 Blue"],["warp3","5.3 Glow"],["warp4","5.4 Trails"],["warp5","5.5 Steer"],["spiral","W2 Spiral"],["galaxy","W3 Galaxy"],["layers","W4 Star layers"],["wormhole","W5 Wormhole"],["morph","A 3D shape"],["liquid","B Liquid"],["tunnel","C Tunnel"],["glow","1 Soft glow"],["circuit","2 Circuit"],["waves","3 Waves"],["particles","4 Particles"],["warp","5 Warp"],["beams","6 Beams"],["mesh","7 Mesh"],["network","8 Network"],["none","9 Pure black"]];
  var box = document.createElement("div"); box.className = "picker";
  function row(label, list, key) {
    var r = document.createElement("div"); r.className = "row";
    var b = document.createElement("b"); b.textContent = label; r.appendChild(b);
    list.forEach(function (it) {
      var bt = document.createElement("button"); bt.type = "button"; bt.textContent = it[1];
      if (root.dataset[key] === it[0]) bt.className = "on";
      bt.onclick = function () {
        root.dataset[key] = it[0]; try { localStorage.setItem("byb-" + key, it[0]); } catch (e) {}
        r.querySelectorAll("button").forEach(function (x) { x.className = ""; }); bt.className = "on";
        if (key === "anim") { window.scrollTo(0, 0); replay(); }
      };
      r.appendChild(bt);
    });
    box.appendChild(r);
  }
  row("Headline", anims, "anim");
  row("Background", bgs, "bg");
  document.body.appendChild(box);
})();
