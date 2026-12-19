// Full-screen WebGL backgrounds that react to scrolling and the mouse.
// liquid: flowing blue liquid light. tunnel: fly through a glowing tunnel as you scroll.
// morph: a 3D cloud of light that changes shape from section to section.
(function () {
  var root = document.documentElement;
  var MODES = { liquid: 1, tunnel: 1, morph: 1 };
  var c = document.createElement("canvas"); c.id = "gl"; c.setAttribute("aria-hidden", "true");
  document.body.insertBefore(c, document.body.firstChild);
  var gl = c.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: "high-performance" });
  if (!gl) return;

  var sp = 0, spS = 0, vel = 0, velS = 0, lastY = scrollY, mx = .5, my = .5, mxS = .5, myS = .5;
  addEventListener("scroll", function () { var y = scrollY; vel += y - lastY; lastY = y; }, { passive: true });
  addEventListener("pointermove", function (e) { mx = e.clientX / innerWidth; my = 1 - e.clientY / innerHeight; }, { passive: true });

  var W, H, scale = 1;
  function size() {
    var frag = mode !== "morph";
    scale = frag ? Math.min(window.devicePixelRatio || 1, 1) * (innerWidth > 900 ? .6 : .75) : Math.min(window.devicePixelRatio || 1, 1.5);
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
    "float fbm(vec2 p){float v=0.,a=.5;mat2 r=mat2(.8,.6,-.6,.8);for(int i=0;i<5;i++){v+=a*n(p);p=r*p*2.02;a*=.5;}return v;}",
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

  var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
  var ids = gl.createBuffer(); var arr = new Float32Array(N); for (var i = 0; i < N; i++) arr[i] = i; gl.bindBuffer(gl.ARRAY_BUFFER, ids); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);

  var P = {}, mode = null;
  function get(m) {
    if (P[m]) return P[m];
    var p = m === "morph" ? prog(MORPH_VS, MORPH_FS) : prog(QUAD_VS, m === "liquid" ? LIQUID : TUNNEL);
    var u = {}; ["R","T","S","V","M"].forEach(function (k) { u[k] = gl.getUniformLocation(p, k); });
    P[m] = { p: p, u: u, a: gl.getAttribLocation(p, m === "morph" ? "id" : "p") };
    return P[m];
  }
  addEventListener("resize", function () { if (mode) size(); });

  var t0 = performance.now(), last = 0;
  function frame(now) {
    var m = root.dataset.bg;
    if (!MODES[m]) { c.style.display = "none"; mode = null; setTimeout(function () { requestAnimationFrame(frame); }, 300); return; }
    if (m !== mode) { mode = m; c.style.display = "block"; size(); }
    var dt = last ? Math.min((now - last) / 1000, .05) : 0; last = now;
    var max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    sp = Math.min(1, Math.max(0, scrollY / max));
    spS += (sp - spS) * (1 - Math.exp(-dt / .25));
    velS += (Math.min(4, Math.abs(vel) / 40) - velS) * (1 - Math.exp(-dt / .2)); vel *= Math.exp(-dt / .1);
    mxS += (mx - mxS) * (1 - Math.exp(-dt / .3)); myS += (my - myS) * (1 - Math.exp(-dt / .3));
    var pr = get(m); gl.useProgram(pr.p);
    gl.uniform2f(pr.u.R, W, H); gl.uniform1f(pr.u.T, (now - t0) / 1000); gl.uniform1f(pr.u.S, spS); gl.uniform1f(pr.u.V, velS); gl.uniform2f(pr.u.M, mxS, myS);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (m === "morph") {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindBuffer(gl.ARRAY_BUFFER, ids); gl.enableVertexAttribArray(pr.a); gl.vertexAttribPointer(pr.a, 1, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.POINTS, 0, N); gl.disable(gl.BLEND);
    } else {
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(pr.a); gl.vertexAttribPointer(pr.a, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
