// ---------- camera ----------
// View units: 1 = the free screen height. H = Ma that fit in it, S = view units per change per site (sideways magnification), ze = height of the
// camera target in view units (0 = today), ox/oy = how far the target sits from the axis of the group in focus.
const cam = { x: 0, y: 0, z: -2000, H: 7000, S: .06, ze: -.283, ox: 0, oy: 0, yaw: .7, pitch: .27, fov: .44 };
const view = { W: 1, h: 1, cx: 0, cy: 0, hp: 1, wp: 1, x0: 0, y0: 0, x1: 1, y1: 1, dpr: 1, res: 1, r: [1, 0, 0], u: [0, 0, 1], f: [0, 1, 0], d: 1, F: 1, keep: [], core: .3 };
let T = 0;             // the time plane, in Ma before present
function setView() {
  const c = cam; c.x = ex[focus] + c.ox / c.S; c.y = ey[focus] + c.oy / c.S; c.z = c.ze * c.H;
  const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), v = view;
  v.r = [-sy, cy, 0]; v.u = [-sp * cy, -sp * sy, cp]; v.f = [-cp * cy, -cp * sy, -sp]; v.d = .5 / Math.tan(c.fov / 2); v.F = v.d * v.hp; v.sx = c.S; v.sz = 1 / c.H;
}
const pr = [0, 0, 0]; // screen x, y and eye depth
function projV(a, b, c) { const v = view, r = v.r, u = v.u, f = v.f, e = a * f[0] + b * f[1] + c * f[2] + v.d, q = v.F / Math.max(e, .02); pr[0] = v.cx + (a * r[0] + b * r[1]) * q; pr[1] = v.cy - (a * u[0] + b * u[1] + c * u[2]) * q; pr[2] = e; return pr; }
const project = (x, y, z) => projV((x - cam.x) * view.sx, (y - cam.y) * view.sx, (z - cam.z) * view.sz);

// ---------- WebGL ----------
const glc = $('#gl'), gl = glc.getContext('webgl2', { antialias: true, alpha: false, depth: true, powerPreference: 'high-performance' });
const INK = [11 / 255, 17 / 255, 19 / 255];
const HEAD = '#version 300 es\nprecision highp float;precision highp int;\n';
const TUBE_V = HEAD + `
layout(location=0) in vec2 q; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec4 c;
uniform vec3 R,U,F,core; uniform vec4 S,C; uniform float halo,push;
out vec2 v; flat out vec4 s; flat out vec2 iz; flat out vec2 zz; flat out vec4 col; out float eye; flat out vec2 rad2;
void main(){
  vec3 A=vec3(dot(R,a.xyz),dot(U,a.xyz),dot(F,a.xyz)+S.x),B=vec3(dot(R,b.xyz),dot(U,b.xyz),dot(F,b.xyz)+S.x);
  float n=S.x*.12; vec2 z=vec2(a.z,b.z); vec4 h=vec4(a.xy-core.xy,b.xy-core.xy);
  if((A.z<n&&B.z<n)||c.a<.012){gl_Position=vec4(2.,2.,2.,1.);return;}
  if(A.z<n){float t=(n-A.z)/(B.z-A.z);A=mix(A,B,t);z.x=mix(z.x,z.y,t);h.xy=mix(h.xy,h.zw,t);}
  else if(B.z<n){float t=(n-B.z)/(A.z-B.z);B=mix(B,A,t);z.y=mix(z.y,z.x,t);h.zw=mix(h.zw,h.xy,t);}
  vec2 p=A.xy*S.y/A.z,r=B.xy*S.y/B.z; float ra=a.w*clamp(S.x/A.z,.3,2.2),rb=b.w*clamp(S.x/B.z,.3,2.2),m=max(ra,rb)+halo+1.;
  vec2 d=r-p; float L=length(d); d=L>1e-3?d/L:vec2(1.,0.); vec2 o=mix(p-d*m,r+d*m,q.x)+vec2(-d.y,d.x)*q.y*m;
  v=vec2(dot(o-p,d),q.y*m); s=vec4(L,ra,rb,dot(vec2(-d.y,d.x),vec2(-.5,.86))); iz=vec2(1./A.z,1./B.z); zz=z; col=c; rad2=vec2(length(h.xy),length(h.zw))/core.z;
  float t=clamp(L>1e-3?v.x/L:0.,0.,1.),e=1./mix(iz.x,iz.y,t); eye=e; float N=n*.8,X=S.x+7.; e=min(e+push,X);
  gl_Position=vec4((o+C.xy)/C.zw,(X+N-2.*X*N/e)/(X-N),1.);
}`;
const TUBE_F = HEAD + `
in vec2 v; flat in vec4 s; flat in vec2 iz; flat in vec2 zz; flat in vec4 col; in float eye; flat in vec2 rad2; out vec4 o;
uniform vec3 ink,acc; uniform float halo,d0,plane,hpx,mode,ghost,fogk; uniform vec2 tt; uniform sampler2D tex;
void main(){
  float t=s.x>1e-3?clamp(v.x/s.x,0.,1.):0.,r=mix(s.y,s.z,t),w=t*iz.y/mix(iz.x,iz.y,t),z=mix(zz.x,zz.y,w),D=length(vec2(v.x-clamp(v.x,0.,s.x),v.y));
  float side=1.-smoothstep(1.06,1.3,mix(rad2.x,rad2.y,w)),near=smoothstep(d0*.2,d0*.5,eye),later=smoothstep(-.7,.7,(z-plane)*hpx),on=side*near*min(1.,col.a*1.6)*mix(1.,ghost,later);
  if(halo>0.){float a=(1.-smoothstep(r+halo-1.,r+halo+.4,D))*on*min(1.,r*1.3)*(1.-later*.7);if(a<.13)discard;o=vec4(ink,a);return;}
  float cov=(1.-smoothstep(max(r-.6,0.),r+.6,D))*min(1.,r*1.5)*on;if(cov<.06)discard;
  bool ball=s.x<=1e-3; float x=clamp((ball?D:abs(v.y))/max(r,.5),0.,1.),n=sqrt(1.-x*x),k=.54+.46*n+(ball?0.:.2*(v.y/max(r,.5))*s.w);
  vec3 c=mode>.5?texture(tex,vec2((tt.x-z)/(tt.x-tt.y),.75)).rgb*1.06:col.rgb;
  c=c*k+vec3(.16)*pow(n,10.)*smoothstep(1.2,3.,r);
  float glow=exp(-abs(z-plane)*hpx/8.)*(1.-later);
  c=mix(c,mix(ink,vec3(.42,.48,.49),.5),later*.8); c=mix(c,mix(acc,vec3(1.),.5),glow*.5);
  float fog=smoothstep(-.15,1.15,(eye-d0)*fogk)*.62; c=mix(c,ink*1.6,max(fog,1.-min(1.,col.a*1.02)));
  o=vec4(c,cov);
}`;
const WALL_V = HEAD + `out vec2 p; void main(){ p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,1.,1.); }`;
// the backdrop: a glass drill core around the tree; its rock layers lie at their true height, so they meet the time ruler at the edge
const WALL_F = HEAD + `in vec2 p; out vec4 o; uniform vec3 R,U,F,ink,acc,core; uniform vec4 S,C; uniform float plane,hpx,top; uniform vec2 tt; uniform sampler2D tex;
vec4 rock(float z){ return texture(tex,vec2((tt.x-z)/(tt.x-tt.y),.25)); }
void main(){
  vec2 q=(p*C.zw-C.xy)/S.y; vec3 d=normalize(R*q.x+U*q.y+F),c=-F*S.x; vec2 g=c.xy-core.xy; float A=dot(d.xy,d.xy),B=dot(g,d.xy),G=dot(g,g)-core.z*core.z,h=B*B-A*G;
  vec3 col=ink; float miss=sqrt(max(0.,-h/max(A,1e-6)))/core.z; col+=vec3(.012,.02,.021)*exp(-miss*2.2);
  if(h>0.&&A>1e-5){ float w=sqrt(h),s1=(-B-w)/A,s2=(-B+w)/A,rim=1.-w/(sqrt(A)*core.z); vec3 b=c+d*s2,f=c+d*s1; float side=smoothstep(.02,.3,A);
    float up=smoothstep(top+.004,top-.004,b.z),uf=smoothstep(top+.004,top-.004,f.z),far=1.-smoothstep(4.,8.,s2);
    vec4 k=rock(b.z); vec3 wall=k.rgb*(.62+.75*pow(rim,1.5))+(k.a-.5)*vec3(.10,.11,.105); col=mix(col,wall,up*far*mix(.8,1.,side));
    if(s1>0.){ vec4 j=rock(f.z); col+=uf*side*(j.rgb*pow(rim,3.)*1.5+(j.a-.5)*vec3(.05)); }
    col+=vec3(.10,.115,.115)*pow(rim,7.)*max(up,uf)*side;
    float rb=abs(b.z-plane)*hpx/max(.6,s2*.45),rf=abs(f.z-plane)*hpx/max(.6,s1*.45); col+=acc*(exp(-rb*1.1)*.3*far+(s1>0.?exp(-rf*1.1)*.16*side:0.));
  }
  float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); o=vec4(col+(n-.5)/200.,1.);
}`;
const PLANE_V = HEAD + `layout(location=0) in vec2 q; uniform vec3 R,U,F,core; uniform vec4 S,C; uniform float plane; out vec2 l;
void main(){ l=(q*vec2(2.,1.)-vec2(1.,0.))*1.02; vec3 w=vec3(l*core.z+core.xy,plane),A=vec3(dot(R,w),dot(U,w),dot(F,w)+S.x); float n=S.x*.096,X=S.x+7.,z=A.z; gl_Position=vec4((A.xy*S.y+C.xy*z)/C.zw,((X+n)*z-2.*X*n)/(X-n),z); }`;
const PLANE_F = HEAD + `in vec2 l; out vec4 o; uniform vec3 acc; uniform float ring,flat_;
void main(){ float r=length(l); if(r>1.01)discard; float x=r/ring,w=fwidth(x)*1.2+1e-5,line=(1.-min(1.,abs(fract(x+.5)-.5)/w))*step(.5,x)*(1.-smoothstep(.3,.8,w)),rim=1.-min(1.,abs(r-1.)/(fwidth(r)*1.5));
  o=vec4(mix(acc,vec3(1.),.3),clamp(.05+.05*(1.-r)+mix(.2,.3,flat_)*line+.42*rim,0.,1.)); }`;
const SPARK_V = HEAD + `layout(location=0) in vec2 q; layout(location=1) in vec4 a; layout(location=2) in vec4 c; uniform vec3 R,U,F,core; uniform vec4 S,C; out vec2 v; flat out vec4 k;
void main(){ vec3 A=vec3(dot(R,a.xyz),dot(U,a.xyz),dot(F,a.xyz)+S.x); if(A.z<S.x*.3||length(a.xy-core.xy)>core.z*1.1){gl_Position=vec4(2.,2.,2.,1.);return;} float r=a.w*clamp(S.x/A.z,.4,1.8); v=vec2(q.x*2.-1.,q.y); float n=S.x*.096,X=S.x+7.,z=A.z-.012; gl_Position=vec4((A.xy*S.y/A.z+v*r+C.xy)/C.zw,(X+n-2.*X*n/z)/(X-n),1.); k=c; }`;
const SPARK_F = HEAD + `in vec2 v; flat in vec4 k; out vec4 o; void main(){ float r=length(v); if(r>1.)discard; float g=exp(-r*r*5.)*.75+smoothstep(.34,.22,r); o=vec4(k.rgb*g*k.a,1.); }`;
// a veil: the outline of a whole group (convex hull of its lineages) followed through time
const VEIL_V = HEAD + `layout(location=0) in vec4 a; layout(location=1) in vec4 c; uniform vec3 R,U,F,core; uniform vec4 S,C; uniform vec4 m; out vec4 k; out float rr;
void main(){ vec3 n=vec3(cos(a.w),sin(a.w),0.),w=vec3(a.xy*m.x+core.xy+n.xy*m.z,(a.z-m.w)*m.y),A=vec3(dot(R,w),dot(U,w),dot(F,w)+S.x),e=normalize(-F*S.x-w); float f=abs(dot(n,e)),N=S.x*.096,X=S.x+7.,z=A.z;
  k=vec4(c.rgb,c.a*(.3+1.1*pow(1.-f,1.7))*(1.-.45*smoothstep(-.1,1.1,(z-S.x)/core.z))); rr=length(w.xy-core.xy)/core.z; gl_Position=vec4((A.xy*S.y+C.xy*z)/C.zw,((X+N)*z-2.*X*N)/(X-N),z); }`;
const VEIL_F = HEAD + `in vec4 k; in float rr; out vec4 o; void main(){ float a=k.a*(1.-smoothstep(1.02,1.2,rr)); o=vec4(k.rgb*a,a*.55); }`;
let ctxLost = false; const PRG = {};
function program(vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(o)); }
  gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u };
}
const MAXI = N * (V - 1) + 1600, FL = 9, inst = new Float32Array(MAXI * FL), instB = new Uint8Array(inst.buffer), spark = new Float32Array((SPN + 8) * 5), sparkB = new Uint8Array(spark.buffer);
const VA = 28, VS = 13, MAXU = 26, veil = new Float32Array(MAXU * VA * VS * 5), veilB = new Uint8Array(veil.buffer); // hull corners x time slices x groups
let vaoT, vaoS, vaoQ, vaoV, bufI, bufS, bufV, texW, nInst = 0, nSpark = 0, nVeil = 0, veilDirty = true;
let introOn = false; const TW = 2048, tex = new Uint8Array(TW * 2 * 4).fill(255);
function initGL() {
  PRG.tube = program(TUBE_V, TUBE_F); PRG.wall = program(WALL_V, WALL_F); PRG.plane = program(PLANE_V, PLANE_F); PRG.spark = program(SPARK_V, SPARK_F); PRG.veil = program(VEIL_V, VEIL_F);
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const vao = () => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return v; };
  const at = (l, n, t, norm, st, off, div = 1) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, norm, st, off); gl.vertexAttribDivisor(l, div); }, buf = b => { const o = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, o); gl.bufferData(gl.ARRAY_BUFFER, b, gl.DYNAMIC_DRAW); return o; };
  vaoQ = vao(); vaoT = vao(); bufI = buf(inst.byteLength); at(1, 4, gl.FLOAT, false, FL * 4, 0); at(2, 4, gl.FLOAT, false, FL * 4, 16); at(3, 4, gl.UNSIGNED_BYTE, true, FL * 4, 32);
  vaoS = vao(); bufS = buf(spark.byteLength); at(1, 4, gl.FLOAT, false, 20, 0); at(2, 4, gl.UNSIGNED_BYTE, true, 20, 16);
  vaoV = gl.createVertexArray(); gl.bindVertexArray(vaoV); bufV = buf(veil.byteLength); at(0, 4, gl.FLOAT, false, 20, 0, 0); at(1, 4, gl.UNSIGNED_BYTE, true, 20, 16, 0);
  const ix = new Uint16Array(MAXU * (VS - 1) * VA * 6); let q = 0; for (let u = 0; u < MAXU; u++) for (let s = 0; s < VS - 1; s++) for (let a = 0; a < VA; a++) { const b = u * VS * VA + s * VA, c = (a + 1) % VA; ix.set([b + a, b + c, b + VA + a, b + c, b + VA + c, b + VA + a], q); q += 6; }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
  gl.bindVertexArray(null); texW = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texW); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TW, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); wallKey = ''; veilDirty = true;
}
// rock layers in the official ICS colours, darkened, with fine bedding that looks the same at every zoom
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const vnoise = x => { const i = Math.floor(x), f = x - i; return lerp(hash(i), hash(i + 1), smooth(f)); };
let wallT = [.8, -1.3], wallKey = '';
const deepK = () => step01(330, 190, cam.H); // from periods to epochs as you zoom in
function paintWall() {
  const key = cam.H.toPrecision(5) + '|' + cam.z.toPrecision(6); if (key === wallKey) return; wallKey = key;
  const [top, bot] = wallT, span = (top - bot) * cam.H, zt = cam.z + top * cam.H, deep = deepK(), oct = Math.log2(70 / cam.H), o0 = Math.floor(oct), of = oct - o0, px = span / TW; let ip = 0, ie = 0;
  for (let i = 0; i < TW; i++) {
    const t = -(zt - (i + .5) * px), k = i * 4, w = (TW + i) * 4;
    if (t < 0 || t > OLD) { tex.set([12, 18, 20, 128], k); tex.set(t < 0 ? [205, 210, 200, 255] : [120, 110, 120, 255], w); continue; }
    while (ip < PERIODS.length - 1 && PERIODS[ip].a <= t) ip++; while (ie < EPOCHS.length - 1 && EPOCHS[ie].a <= t) ie++;
    const p = PERIODS[ip].r, e = EPOCHS[ie].r; let n = 0; for (let j = 0; j < 3; j++) { const fr = 2 ** (o0 + j); n += vnoise(t * fr + j * 17) * (j === 0 ? 1 - of : j === 1 ? 1 : of) * .5; }
    const ln = Math.min(Math.abs(t - p.a), Math.abs(t - p.b)) < px * 1.1 ? 1 : deep > .4 && Math.min(Math.abs(t - e.a), Math.abs(t - e.b)) < px * 1.1 ? .5 : 0, m = .15 + .09 * n;
    for (let c = 0; c < 3; c++) { const v = lerp(p.c[c], e.c[c], deep); tex[k + c] = 9 + c * 3 + v * m; tex[w + c] = v; } tex[k + 3] = 128 + 127 * ln; tex[w + 3] = 255;
  }
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, TW, 2, gl.RGBA, gl.UNSIGNED_BYTE, tex);
}
const niceStep = x => { const p = 10 ** Math.floor(Math.log10(x)), m = x / p; return p * (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10); };
let accent = [237, 234, 225], ghost = 1;
function paintGL() {
  if (!gl || ctxLost) return; const v = view, s = v.res, w = Math.round(v.W * s), h = Math.round(v.h * s); if (glc.width !== w || glc.height !== h) { glc.width = w; glc.height = h; }
  gl.viewport(0, 0, w, h); gl.depthMask(true); gl.clearColor(...INK, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texW); paintWall();
  const zp = (-T - cam.z) / cam.H, ac = accent.map(c => c / 255), core = [-cam.ox, -cam.oy, v.core], d0 = v.d - cam.ox * v.f[0] - cam.oy * v.f[1];
  const val = { R: v.r, U: v.u, F: v.f, ink: INK, acc: ac, core, S: [v.d, v.F * s, 0, 0], C: [(v.cx - v.W / 2) * s, (v.h / 2 - v.cy) * s, w / 2, h / 2], plane: zp, hpx: v.hp * s, tt: wallT, d0, mode: colourBy === 'time' ? 1 : 0, ghost, fogk: 1 / Math.max(v.core, .3), top: -cam.z / cam.H, ring: scaleStep * v.sx / v.core, flat_: step01(.6, 1.2, cam.pitch), m: [v.sx, v.sz, 5 / v.hp, cam.z], halo: 0, push: 0 };
  const use = g => { gl.useProgram(g.p); for (const k in g.u) { const x = val[k], l = g.u[k]; if (k === 'tex') gl.uniform1i(l, 0); else if (typeof x === 'number') gl.uniform1f(l, x); else gl['uniform' + x.length + 'fv'](l, x); } return g.u; };
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); use(PRG.wall); gl.bindVertexArray(vaoQ); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(vaoT); gl.bindBuffer(gl.ARRAY_BUFFER, bufI); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst.subarray(0, nInst * FL));
  val.halo = 2.6 * s; val.push = .03; use(PRG.tube); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nInst); val.halo = val.push = 0; use(PRG.tube); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nInst);
  gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.BLEND); gl.depthMask(false);
  if (nVeil) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use(PRG.veil); gl.bindVertexArray(vaoV); if (veilDirty) { gl.bindBuffer(gl.ARRAY_BUFFER, bufV); gl.bufferSubData(gl.ARRAY_BUFFER, 0, veil.subarray(0, nVeil * VA * VS * 5)); veilDirty = false; } gl.drawElements(gl.TRIANGLES, nVeil * (VS - 1) * VA * 6, gl.UNSIGNED_SHORT, 0); }
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); use(PRG.plane); gl.bindVertexArray(vaoQ); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.blendFunc(gl.ONE, gl.ONE); use(PRG.spark); gl.bindVertexArray(vaoS); gl.bindBuffer(gl.ARRAY_BUFFER, bufS); gl.bufferSubData(gl.ARRAY_BUFFER, 0, spark.subarray(0, nSpark * 5)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nSpark); gl.bindVertexArray(null);
}
