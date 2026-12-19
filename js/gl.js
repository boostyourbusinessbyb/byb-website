// Full-screen WebGL backgrounds that react to scrolling and the mouse.
// liquid: flowing blue liquid light. tunnel: fly through a glowing tunnel as you scroll.
// morph: a 3D cloud of light that changes shape from section to section.
(function () {
  var root = document.documentElement;
  var MODES = { liquid: 1, silk: 1, tunnel: 1, morph: 1, morph2: 1, morph3: 1 };
  var POINTS = { morph: 1, morph2: 1, morph3: 1 };
  var c = document.createElement("canvas"); c.id = "gl"; c.setAttribute("aria-hidden", "true");
  document.body.insertBefore(c, document.body.firstChild);
  var gl = c.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: "high-performance" });
  if (!gl) return;

  var sp = 0, spS = 0, vel = 0, velS = 0, lastY = scrollY, mx = .5, my = .5, mxS = .5, myS = .5;
  addEventListener("scroll", function () { var y = scrollY; vel += y - lastY; lastY = y; }, { passive: true });
  addEventListener("pointermove", function (e) { mx = e.clientX / innerWidth; my = 1 - e.clientY / innerHeight; }, { passive: true });

  var W, H, scale = 1;
  function size() {
    var frag = !POINTS[mode];
    scale = frag ? Math.min(window.devicePixelRatio || 1, 1) * (innerWidth > 900 ? .42 : .55) : Math.min(window.devicePixelRatio || 1, 1.5);
    W = c.width = Math.round(innerWidth * scale); H = c.height = Math.round(innerHeight * scale);
    gl.viewport(0, 0, W, H);
  }

  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); } return s; }
  function prog(vs, fs) { var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); return p; }

  var QUAD_VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var HEAD = "precision highp float;uniform vec2 R;uniform float T,S,V;uniform vec2 M;";

  var LIQUID = HEAD + [
    "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
    "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}",
    "float fbm(vec2 p){float v=0.,a=.5;mat2 r=mat2(.8,.6,-.6,.8);for(int i=0;i<4;i++){v+=a*n(p);p=r*p*2.02;a*=.5;}return v;}",
    "void main(){vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;",
    " float a=S*3.14159*1.2+T*.03;uv=mat2(cos(a),-sin(a),sin(a),cos(a))*uv;uv*=1.6-S*.6;",
    " vec2 m=(M-.5)*vec2(R.x/R.y,1.);vec2 d=uv-m;uv+=d*.25*exp(-dot(d,d)*6.);",
    " float t=T*.12+S*4.+V*.4;",
    " vec2 q=vec2(fbm(uv+t),fbm(uv+vec2(5.2,1.3)-t*.7));",
    " vec2 r=vec2(fbm(uv+3.*q+vec2(1.7,9.2)+t*.5),fbm(uv+3.*q+vec2(8.3,2.8)-t*.4));",
    " float f=fbm(uv+3.*r);",
    " vec3 col=mix(vec3(0.),vec3(.02,.06,.2),smoothstep(.1,.6,f));",
    " col=mix(col,vec3(.08,.35,.95),smoothstep(.45,.85,f)*.9);",
    " col=mix(col,vec3(.3,.62,1.),pow(smoothstep(.6,1.,length(r)),3.)*.6);",
    " col+=vec3(.15,.45,1.)*pow(max(0.,1.-abs(f-.62)*9.),4.)*.6;",
    " col*=.85+V*.25;",
    " float vg=1.-dot((gl_FragCoord.xy/R-.5)*1.3,(gl_FragCoord.xy/R-.5)*1.3);col*=clamp(vg,0.,1.);",
    " gl_FragColor=vec4(col,1.);}"
  ].join("\n");

  var TUNNEL = HEAD + [
    "void main(){vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;",
    " uv+=(M-.5)*.25;",
    " float a=atan(uv.y,uv.x),r=length(uv);",
    " float tw=S*3.14159*2.+T*.05;",
    " float z=.35/max(r,.001)+T*.35+S*14.+V*.6;",
    " float ang=a/3.14159*8.+tw;",
    " float gx=abs(fract(ang)-.5),gz=abs(fract(z)-.5);",
    " float lines=smoothstep(.45,.5,gx)+smoothstep(.43,.5,gz);",
    " float glow=exp(-(.5-gx)*22.)*.35+exp(-(.5-gz)*16.)*.4;",
    " float pulse=smoothstep(.97,1.,fract(z*.25-T*.2+floor(ang)*.37));",
    " float fade=smoothstep(.02,.45,r)*(1.-smoothstep(.9,1.6,r)*.4);",
    " vec3 col=vec3(.1,.45,1.)*(lines*.55+glow*.55)*fade;",
    " col+=vec3(.6,.85,1.)*pulse*exp(-(.5-gx)*30.)*fade*1.6;",
    " col+=vec3(.08,.3,.9)*exp(-r*4.)*.9;",
    " col*=.75+V*.35;",
    " gl_FragColor=vec4(col,1.);}"
  ].join("\n");

  var N = 7000;
  var MORPH_VS = [
    "precision highp float;attribute float id;uniform float T,S,V;uniform vec2 M,R;varying float vA;",
    "float h(float x){return fract(sin(x*12.9898)*43758.5453);}",
    "vec3 sphere(float i){float k=i/" + N + ".;float th=6.2832*i*.618034;float ph=acos(1.-2.*k);return vec3(sin(ph)*cos(th),cos(ph),sin(ph)*sin(th));}",
    "vec3 torus(float i){float u=h(i)*6.2832,v=h(i+7.1)*6.2832;return vec3((1.+.42*cos(v))*cos(u),.42*sin(v),(1.+.42*cos(v))*sin(u))*.9;}",
    "vec3 wave(float i){float x=h(i)*2.-1.,z=h(i+3.3)*2.-1.;return vec3(x*1.7,sin(x*5.+T)*.18+cos(z*4.-T*.8)*.18,z*1.7);}",
    "vec3 helix(float i){float k=h(i);float a=k*25.;float s=step(.5,h(i+9.));a+=s*3.1416;return vec3(cos(a)*.55,k*3.2-1.6,sin(a)*.55)+vec3(h(i+1.)-.5,0.,h(i+2.)-.5)*.08;}",
    "vec3 cube(float i){vec3 p=vec3(h(i),h(i+1.3),h(i+2.7))*2.-1.;float f=floor(h(i+5.)*3.);if(f<1.)p.x=sign(p.x);else if(f<2.)p.y=sign(p.y);else p.z=sign(p.z);return p*.85;}",
    "vec3 shape(float s,float i){if(s<1.)return sphere(i);if(s<2.)return torus(i);if(s<3.)return wave(i);if(s<4.)return helix(i);return cube(i);}",
    "void main(){float s=S*4.;float a=floor(s),f=smoothstep(.15,.85,fract(s));",
    " float jit=(h(id+4.)-.5)*.35;f=clamp(f+jit*f*(1.-f)*4.,0.,1.);",
    " vec3 p=mix(shape(a,id),shape(min(a+1.,4.),id),f);",
    " p+=sin(vec3(id*.1,id*.13,id*.07)+T*1.3)*.015;",
    " float ry=T*.15+S*6.2832+(M.x-.5)*1.2,rx=.35+(M.y-.5)*.8;",
    " p.xz=mat2(cos(ry),-sin(ry),sin(ry),cos(ry))*p.xz;p.yz=mat2(cos(rx),-sin(rx),sin(rx),cos(rx))*p.yz;",
    " p*=1.+V*.15;",
    " float z=p.z+3.2;vec2 sc=p.xy/z*2.4;sc.x*=R.y/R.x;sc+=vec2(.0,.02);",
    " gl_Position=vec4(sc*1.15,0.,1.);",
    " gl_PointSize=(2.2+h(id+8.)*2.2)*(3.2/z)*(R.y/900.)*1.6;",
    " vA=clamp(1.4-(z-2.2)*.55,.15,1.);}"
  ].join("\n");
  var MORPH_FS = "precision highp float;varying float vA;void main(){vec2 d=gl_PointCoord-.5;float r=length(d);if(r>.5)discard;float g=exp(-r*r*18.);gl_FragColor=vec4(mix(vec3(.15,.5,1.),vec3(.8,.93,1.),g*.7)*g*vA,1.);}";


  var SILK = HEAD + [
    "void main(){vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;",
    " float a=S*3.14159+T*.02;uv=mat2(cos(a),-sin(a),sin(a),cos(a))*uv;uv*=1.4-S*.5;",
    " vec2 m=(M-.5)*vec2(R.x/R.y,1.);vec2 d=uv-m;uv+=d*.3*exp(-dot(d,d)*5.);",
    " float t=T*.25+S*5.+V*.5;vec2 p=uv*2.2;",
    " for(int i=1;i<6;i++){float fi=float(i);p.x+=.55/fi*sin(fi*p.y+t+.3*fi)+.6;p.y+=.55/fi*cos(fi*p.x+t*.8+.5*fi)-.4;}",
    " float v=.5+.5*sin(p.x+p.y);float e=pow(1.-abs(sin(p.x*1.3-p.y*.7)),6.);",
    " vec3 col=mix(vec3(0.,.01,.05),vec3(.05,.25,.8),v*v);col+=vec3(.35,.7,1.)*e*.45;",
    " col*=.8+V*.25;vec2 q=gl_FragCoord.xy/R-.5;col*=clamp(1.-dot(q,q)*1.6,0.,1.);",
    " gl_FragColor=vec4(col,1.);}"
  ].join("\n");

  // Shape cloud that flows from shape to shape; shapes are made on the CPU (one is the BYB head from the logo)
  var MA_VS = [
    "precision highp float;attribute vec3 a0,a1,a2,a3;attribute float id;uniform float T,S,V;uniform vec2 M,R;varying float vA;",
    "float h(float x){return fract(sin(x*12.9898)*43758.5453);}",
    "void main(){float s=S*3.;float f0=clamp(1.-abs(s-0.),0.,1.),f1=clamp(1.-abs(s-1.),0.,1.),f2=clamp(1.-abs(s-2.),0.,1.),f3=clamp(1.-abs(s-3.),0.,1.);",
    " float jit=(h(id+4.)-.5)*.3;",
    " vec3 p=(a0*f0+a1*f1+a2*f2+a3*f3)/max(f0+f1+f2+f3,.001);",
    " p+=sin(vec3(id*.1,id*.13,id*.07)+T*1.3)*(.012+jit*.02);",
    " float wob=(1.-max(max(f0,f1),max(f2,f3)))*.25;p+=vec3(h(id),h(id+1.),h(id+2.)).xyz*wob-wob*.5;",
    " float ry=sin(T*.25)*.4+(M.x-.5)*1.2+(S-.333)*2.,rx=.1+(M.y-.5)*.6;",
    " p.xz=mat2(cos(ry),-sin(ry),sin(ry),cos(ry))*p.xz;p.yz=mat2(cos(rx),-sin(rx),sin(rx),cos(rx))*p.yz;",
    " p*=1.+V*.12;float z=p.z+3.2;vec2 sc=p.xy/z*2.4;sc.x*=R.y/R.x;",
    " gl_Position=vec4(sc*1.15,0.,1.);gl_PointSize=(2.+h(id+8.)*2.)*(3.2/z)*(R.y/900.)*1.6;",
    " vA=clamp(1.4-(z-2.2)*.55,.15,1.);}"
  ].join("\n");

  // A sea of light points; you glide over it as you scroll, the mouse makes ripples
  var GX = 140, GZ = 90;
  var FIELD_VS = [
    "precision highp float;attribute float id;uniform float T,S,V;uniform vec2 M,R;varying float vA;",
    "void main(){float gx=mod(id," + GX + ".),gz=floor(id/" + GX + ".);",
    " float zoff=S*40.+T*.6+V*.5;float wz=gz/" + GZ + ".*14.;float wx=(gx/" + GX + ".-.5)*16.;",
    " float zz=mod(wz-zoff,14.);",
    " float y=sin(wx*.6+zz*.5+T*1.2)*.35+sin(wx*.23-zz*.8+T*.7)*.45+cos((wx+zz)*.15+T*.3)*.4;",
    " vec2 mp=vec2((M.x-.5)*10.,(1.-M.y)*8.+1.);float dm=length(vec2(wx,zz)-mp);y+=sin(dm*2.5-T*5.)*.25*exp(-dm*.35);",
    " vec3 p=vec3(wx,y-1.35,zz+.6);",
    " float z=p.z;vec2 sc=vec2(p.x,p.y+.6)/z*1.6;sc.x*=R.y/R.x;",
    " gl_Position=vec4(sc,0.,1.);gl_PointSize=max(1.5,4.5/z*(R.y/900.)*3.);",
    " vA=(.25+.75*clamp(1.-zz/14.,0.,1.))*(.6+.4*clamp(y+.6,0.,1.));}"
  ].join("\n");

  var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
  var ids = gl.createBuffer(); var IDN = Math.max(N, 9000, GX * GZ); var arr = new Float32Array(IDN); for (var i = 0; i < IDN; i++) arr[i] = i; gl.bindBuffer(gl.ARRAY_BUFFER, ids); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);


  // CPU shapes for morph2: sphere, BYB head (from the logo image), galaxy disc, ring
  var NA = 9000, shapeBuf = null, headPts = null;
  (function () {
    var img = new Image(); img.src = "assets/img/head.webp";
    img.onload = function () {
      var cv = document.createElement("canvas"), w = 160, h = Math.round(160 * img.height / img.width); cv.width = w; cv.height = h;
      var g = cv.getContext("2d"); g.drawImage(img, 0, 0, w, h); var d = g.getImageData(0, 0, w, h).data, pts = [];
      for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) { var k = (yy * w + xx) * 4; if (d[k + 3] > 90 && d[k + 2] > 120) pts.push([(xx / w - .5) * 2.1, -(yy / h - .5) * 2.1 * h / w, d[k + 2] / 255]); }
      headPts = pts; shapeBuf = null;
    };
  })();
  function buildShapes() {
    var A = [new Float32Array(NA * 3), new Float32Array(NA * 3), new Float32Array(NA * 3), new Float32Array(NA * 3)];
    for (var i = 0; i < NA; i++) {
      var k = i / NA, th = 6.2832 * i * .618034, ph = Math.acos(1 - 2 * k);
      A[0].set([Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)], i * 3);
      if (headPts && headPts.length) { var q = headPts[Math.floor(Math.random() * headPts.length)]; A[1].set([q[0] + (Math.random() - .5) * .015, q[1] + (Math.random() - .5) * .015, (Math.random() - .5) * .25 * q[2]], i * 3); }
      else A[1].set(A[0].subarray(i * 3, i * 3 + 3), i * 3);
      var arm = i % 3, r = Math.pow(Math.random(), .7) * 1.4, a = arm * 2.094 + r * 4 + (Math.random() - .5) * .5;
      A[2].set([Math.cos(a) * r, (Math.random() - .5) * .08, Math.sin(a) * r], i * 3);
      var u = Math.random() * 6.2832, rr = 1.15 + (Math.random() - .5) * .18;
      A[3].set([Math.cos(u) * rr, (Math.random() - .5) * .12, Math.sin(u) * rr], i * 3);
    }
    shapeBuf = A.map(function (arr) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); return b; });
  }

  var P = {}, mode = null;
  function get(m) {
    if (P[m]) return P[m];
    var p = m === "morph" ? prog(MORPH_VS, MORPH_FS) : m === "morph2" ? prog(MA_VS, MORPH_FS) : m === "morph3" ? prog(FIELD_VS, MORPH_FS)
      : prog(QUAD_VS, m === "liquid" ? LIQUID : m === "silk" ? SILK : TUNNEL);
    var u = {}; ["R","T","S","V","M"].forEach(function (k) { u[k] = gl.getUniformLocation(p, k); });
    P[m] = { p: p, u: u, a: gl.getAttribLocation(p, POINTS[m] ? "id" : "p"), s: [0,1,2,3].map(function (k) { return gl.getAttribLocation(p, "a" + k); }) };
    return P[m];
  }
  addEventListener("resize", function () { if (mode) size(); });

  // Calm mode: when the visitor stops scrolling / moving the mouse (reading), the background slows right down
  var lastAct = performance.now(), calm = 1, simT = 0;
  ["scroll", "pointermove", "pointerdown", "touchmove", "wheel", "keydown"].forEach(function (ev) { addEventListener(ev, function () { lastAct = performance.now(); }, { passive: true }); });
  var t0 = performance.now(), last = 0;
  function frame(now) {
    var m = root.dataset.bg;
    if (!MODES[m]) { c.style.display = "none"; mode = null; setTimeout(function () { requestAnimationFrame(frame); }, 300); return; }
    if (m !== mode) { mode = m; c.style.display = "block"; size(); }
    var dt = last ? Math.min((now - last) / 1000, .05) : 0; last = now;
    var idle = now - lastAct > 1500;
    calm += ((idle ? .15 : 1) - calm) * (1 - Math.exp(-dt / (idle ? 1.2 : .35)));
    simT += dt * calm;
    var max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    sp = Math.min(1, Math.max(0, scrollY / max));
    spS += (sp - spS) * (1 - Math.exp(-dt / .25));
    velS += (Math.min(4, Math.abs(vel) / 40) - velS) * (1 - Math.exp(-dt / .2)); vel *= Math.exp(-dt / .1);
    mxS += (mx - mxS) * (1 - Math.exp(-dt / .3)); myS += (my - myS) * (1 - Math.exp(-dt / .3));
    var pr = get(m); gl.useProgram(pr.p);
    gl.uniform2f(pr.u.R, W, H); gl.uniform1f(pr.u.T, simT); gl.uniform1f(pr.u.S, spS); gl.uniform1f(pr.u.V, velS); gl.uniform2f(pr.u.M, mxS, myS);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (POINTS[m]) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindBuffer(gl.ARRAY_BUFFER, ids); gl.enableVertexAttribArray(pr.a); gl.vertexAttribPointer(pr.a, 1, gl.FLOAT, false, 0, 0);
      var count = N;
      if (m === "morph2") {
        if (!shapeBuf) buildShapes();
        for (var k = 0; k < 4; k++) { gl.bindBuffer(gl.ARRAY_BUFFER, shapeBuf[k]); gl.enableVertexAttribArray(pr.s[k]); gl.vertexAttribPointer(pr.s[k], 3, gl.FLOAT, false, 0, 0); }
        count = NA;
      } else if (m === "morph3") count = GX * GZ;
      gl.drawArrays(gl.POINTS, 0, count); gl.disable(gl.BLEND);
      if (m === "morph2") for (var k2 = 0; k2 < 4; k2++) gl.disableVertexAttribArray(pr.s[k2]);
    } else {
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(pr.a); gl.vertexAttribPointer(pr.a, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
