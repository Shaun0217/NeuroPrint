/* The homepage film: draws the brain and moves it as you scroll. Plain WebGL2, no library.
   The page works without this file. index.html decides whether to load it, and every scene
   has a still image that stays up if anything here fails. Scroll is only read, never changed. */
import { unpackBrain } from '../brain-explorer/unpack.js';

const here = f => new URL(f, import.meta.url).href;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const seg = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rgb = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const FOV = 24 * Math.PI / 180, TAN = Math.tan(FOV / 2), MID = [0, 6, 17], BOTTOM = -65, TOP = 78, HINGE = -90;

/* ---------- small matrix kit (column major) ---------- */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const look = (e, c) => { const z = norm(e.map((v, i) => v - c[i])), x = norm(cross([0, 1, 0], z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };
const persp = (asp, n, f, ox, oy, tan) => new Float32Array([1 / (tan * asp), 0, 0, 0, 0, 1 / tan, 0, 0, -ox, -oy, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
const ident = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const swing = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, -s * HINGE, 0, HINGE - c * HINGE, 1]); };

/* ---------- shaders ---------- */
const LIGHT = `
uniform vec3 key,rim;uniform float expo;
vec3 finish(vec3 c){c*=expo;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 plastic(vec3 n,vec3 v,vec3 c,float a){vec3 h=normalize(key+v);float d=max(dot(n,key),0.),w=max(dot(n,key)*.6+.4,0.),f=pow(1.-max(dot(n,v),0.),4.);
 return c*(d*1.18+w*w*.10)*mix(.30,1.,a)+c*vec3(.55,.68,.85)*(.035+.05*max(n.y,0.))*a+vec3(1.,.97,.92)*pow(max(dot(n,h),0.),26.)*.16*a+vec3(.5,.62,.8)*f*(.05+.4*max(dot(n,rim),0.))*a;}`;
const VS = `#version 300 es
precision highp float;precision highp int;
layout(location=0) in vec3 pos;layout(location=1) in vec3 nor;layout(location=2) in vec2 ao;layout(location=3) in float piece;
uniform mat4 view,proj,model;uniform vec4 off[64];uniform vec4 col[64];uniform float open;
out vec3 vN,vP,vO,vM;out vec4 vC;out float vA,vW,vD;flat out float vI,vR;
void main(){int i=int(piece+.5);vC=col[i];vW=off[i].w;vI=mod(piece,32.);vR=piece>31.5?1.:-1.;vD=ao.x;vO=pos;vec4 w=model*vec4(pos+off[i].xyz,1.);vec4 m=view*w;vP=m.xyz;vM=mat3(model)*nor;vN=mat3(view)*vM;vA=mix(ao.x,ao.y,open);gl_Position=proj*m;}`;
const FS = `#version 300 es
precision highp float;
in vec3 vN,vP,vO,vM;in vec4 vC;in float vA,vW,vD;flat in float vI,vR;
uniform float glass,line,veil,side,cut,face;uniform mat4 view;uniform vec3 capN;out vec4 o;${LIGHT}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
 if((vI>9.5?vO.x:vR)*side<0.)discard;                  // opened like the print: two halves, only the middle parts are sawn through
 bool made=vO.y<line;                                   // below the printing line the brain is plastic
 if(vI>9.5&&!made&&line>-60.&&glass>.5)discard;         // the middle parts wait for the printer too
 if(veil>.5?made:(glass>.001&&vI<10.&&!made))discard;
 if(vW<.999&&(veil<.5)&&ign(gl_FragCoord.xy)>vW)discard;
 vec3 n=normalize(vN),v=normalize(-vP);bool back=!gl_FrontFacing;if(back)n=-n;
 float a=pow(clamp(vA*1.12+.02,0.,1.),.7);
 vec3 c;
 if(made){                                              // grey PLA with layer lines, like the real model
  vec3 pla=vec3(.285,.30,.305);
  if(back&&cut>0.&&vI>9.5&&vI<12.5){n=normalize(mat3(view)*capN);float k=(vO.y+vO.z)*2.6,w=clamp(1.-fwidth(k)*.5,0.,1.);n=normalize(n+.10*sin(k*3.14159)*w*vec3(.7,.7,0.));c=finish(plastic(n,v,pla*.82,1.));}
  else if(back){n=normalize(mat3(view)*vec3(0.,1.,0.));c=finish(plastic(n,v,pla*.40,.8));}
  else{float l=vO.y*1.35,w=clamp(1.-fwidth(l)*1.5,0.,1.),s=sin(l*6.28318);n=normalize(n+(mat3(view)*vec3(0,1,0))*s*.17*w);c=finish(plastic(n,v,mix(pla*(1.-.10*(s*.5+.5)*w),vC.rgb,vC.a*.9),a));}
  float e=smoothstep(.7,0.,line-vO.y)*step(-64.5,line)*step(line,78.5);c+=vec3(1.,.62,.30)*e*.35;
  o=vec4(c,1.);return;}
 // tissue
 vec3 base=vec3(.63,.43,.36),deep=vec3(.20,.075,.063),C=mix(mix(deep,base,a),vC.rgb*(.35+.65*a),vC.a);
 if(face>.5){a=pow(clamp(vA*1.1,0.,1.),.7);float w=smoothstep(.16,.30,vD);C=mix(vec3(.40,.25,.215),vec3(.66,.555,.47),w)*(.45+.55*a);C=mix(C,vC.rgb*(.30+.30*w),vC.a);}   // cut faces: grey rim, white core, tinted with the region once it has lit up
 float d=dot(n,key),f=pow(1.-max(dot(n,v),0.),3.4);vec3 h=normalize(key+v);
 vec3 wrap=smoothstep(vec3(-.34,-.20,-.16),vec3(1.12),vec3(d));wrap*=wrap*.62+.38;      // red light travels furthest through tissue
 vec3 s=C*wrap*1.62*mix(.34,1.,a)+C*vec3(.60,.62,.74)*(.045+.05*max(n.z,0.))*a;
 s+=vec3(1.,.95,.9)*(pow(max(dot(n,h),0.),110.)*.50+pow(max(dot(n,h),0.),18.)*.045)*a*smoothstep(-.1,.3,d);
 s+=vec3(.62,.70,.92)*f*(.04+.46*max(dot(n,rim),0.))*a;
 if(face<.5)s+=vC.rgb*vC.a*(.10+.35*f);
 if(back)s*=.35;
 if(face>.5||back)s=mix(s,vC.rgb*(.20+.10*max(d,0.)+.08*max(n.y,0.)),vC.a);   // a lit piece gets calm, even cut faces
 if(veil>.5){float al=clamp(f*1.05+.018+(1.-a)*.10,0.,.85);al=mix(al,.94,vC.a);vec3 g=mix(vec3(.62,.72,.9)*(.35+f),s,vC.a);o=vec4(finish(g),al*vW);if(glass<1.)o=vec4(mix(finish(s),o.rgb,glass),mix(1.,o.a,glass)*vW);return;}
 o=vec4(finish(s*(vI<10.?1.:mix(1.,.05+.95*vC.a,glass))),1.);}`;
const QVS = `#version 300 es
layout(location=0) in vec3 pos;layout(location=1) in vec2 uv;uniform mat4 view,proj,model;out vec2 u;out vec3 n,p;
void main(){u=uv;vec4 m=view*model*vec4(pos,1.);p=m.xyz;n=mat3(view)*mat3(model)*vec3(1.,0.,0.);gl_Position=proj*m;}`;
const QFS = `#version 300 es
precision highp float;in vec2 u;in vec3 n,p;uniform sampler2D tex;out vec4 o;${LIGHT}
void main(){vec3 q=pow(texture(tex,u).rgb,vec3(2.2));vec3 N=normalize(n);if(dot(N,p)>0.)N=-N;float d=max(dot(N,key),0.);o=vec4(finish((q*.85+.008)*(.42+d*.75)),1.);}`;
const TVS = `#version 300 es
layout(location=0) in vec3 pos;layout(location=1) in vec3 nor;layout(location=2) in float u;uniform mat4 view,proj;out float k;out vec3 n,p;
void main(){k=u;vec4 m=view*vec4(pos,1.);p=m.xyz;n=mat3(view)*nor;gl_Position=proj*m;}`;
const TFS = `#version 300 es
precision highp float;in float k;in vec3 n,p;uniform float head,amt;uniform vec3 tint;out vec4 o;
void main(){float d=head-k;if(d<0.)discard;float f=max(dot(normalize(n),normalize(-p)),0.),t=exp(-d*9.);o=vec4(mix(tint*.75,vec3(1.,.96,.9),t)*(.55+t*1.4)*f*amt,1.);}`;
const CVS = `#version 300 es
precision highp float;layout(location=0) in vec3 pos;layout(location=1) in vec3 nor;layout(location=2) in vec2 ao;layout(location=3) in float piece;layout(location=4) in vec4 at;
uniform mat4 view,proj;uniform float turn;out vec3 n,p,q;out float a;flat out float stand;
void main(){float c=cos(turn+at.w),s=sin(turn+at.w);mat3 r=mat3(c,0,-s,0,1,0,s,0,c);vec4 m=view*vec4(r*(pos-vec3(0,0,17))+vec3(0,0,17)+at.xyz,1.);p=m.xyz;q=pos;n=mat3(view)*(r*nor);a=ao.x;stand=step(63.5,piece);gl_Position=proj*m;}`;
const CFS = `#version 300 es
precision highp float;in vec3 n,p,q;in float a;flat in float stand;uniform float amt,near,far;uniform mat4 view;out vec4 o;${LIGHT}
void main(){if(amt<.6&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>amt*1.7)discard;   // dissolve in, so a faded model never hides the one in front
 vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;float l=q.y*(stand>.5?.7:1.35),w=clamp(1.-fwidth(l)*1.5,0.,1.);N=normalize(N+(mat3(view)*vec3(0,1,0))*sin(l*6.28318)*.15*w);
 vec3 c=stand>.5?vec3(.082,.034,.019):vec3(.285,.30,.305);float A=stand>.5?1.:pow(clamp(a*1.12+.02,0.,1.),.7);float fog=1.-smoothstep(near,far,-p.z);
 o=vec4(finish(plastic(N,normalize(-p),c,A)*fog*fog*mix(.35,1.,amt)),1.);}`;

/* ---------- the ten regions, in the order they come apart ---------- */
export const ORDER = [
  ['prefrontal', '#b76fe0'], ['premotor', '#f08fa9'], ['motor', '#f0405c'], ['soma', '#4b86f0'], ['parietal', '#8db2fb'],
  ['occipital', '#74b956'], ['temporal', '#e8b93a'], ['cerebellum', '#cf6a33'], ['brainstem', '#b37d2c'], ['callosum', '#dccfae']
].map(([part, c]) => ({ part, color: rgb(c) }));
const RAW = '#f0405c';
/* the crossing pathway from the hand area of the motor strip to the spinal cord (content.js, "Catch a ball") */
const PATH = [[-31, 60, 27], [-29, 36, 20], [-24, 17, 15], [-13, -4, 15], [-6, -20, 23], [-4, -36, 24], [2, -52, 31], [4, -66, 33], [4, -92, 36]];
/* where the labels are glued on the real print. Places read off a photo of it, artwork cut from the printed label sheet.
   Atlas order: prefrontal, somatosensory, frontal, occipital, cerebellum, parietal, temporal, brain stem.
   [atlas slot, half (-1 left, 1 right), z, y, x of the surface] in millimetres */
const LABELS = [[0, 1, -29, 52, 2.4], [1, -1, 4, 57, 2.9], [2, -1, -44, 46, 3.3], [3, -1, 77, 2, .9], [4, -1, 50, -28, .5], [5, 1, 40, 53, 0], [6, 1, 13, 19, -.9], [7, 1, 40, -42, -.6]], LW = 23, LH = 24.5;

/* ---------- scenes: u = 0..1 while a scene is pinned. w = 1 on wide screens, 0 on phones ---------- */
const base = { yaw: -1.02, pitch: .10, size: .66, ox: 0, oy: 0, la: -1.05, lh: .62, expo: 1, glass: 0, line: -200, half: 0, cx: 0, cy: 6, cz: 17, head: 0, sig: 0, labels: 0, crowd: 0, dim: 1, sway: 0, apart: -1, lit: 0, lens: 1, solo: 0 };
const SIDE = -Math.PI / 2;   // straight on to the left side
const S = [
  (u, w) => ({ ...base, size: mix(.36, .74, w), ox: mix(0, .36, w), oy: mix(-.47, -.02, w), sway: 1, la: -1.1, lh: .70 }),
  /* turn to a straight side view first. From there the left half hides the right one, so the right one can go without anyone seeing it leave */
  (u, w) => ({ ...base, yaw: mix(-1.02, SIDE, seg(u, 0, .11)) + .10 * Math.sin(seg(u, .2, 1) * 6.28318), pitch: mix(.10, .03, seg(u, 0, .11)), lens: mix(1, .4, seg(u, 0, .11)), solo: seg(u, .09, .125), size: mix(mix(.34, .212, seg(u, 0, .2)), mix(.62, .435, seg(u, .08, .4)), w), cy: mix(6, -7, seg(u, .3, .8)), cz: mix(17, 24, seg(u, .08, .6)), ox: mix(0, .27, w), oy: mix(.17, .0, w), apart: (u - .1) / .9 * 10.6 - .1, la: mix(-1.1, -1.22, seg(u, 0, .15)), lh: mix(.62, .66, seg(u, 0, .15)) }),
  (u, w) => ({ ...base, yaw: mix(-1.64, -2.75, seg(u, .06, .8)), pitch: .14 - .10 * u, size: mix(mix(.315, .29, u), mix(.72, .66, u), w), ox: mix(0, .20, w), oy: mix(mix(.17, .27, u), mix(-.02, .08, u), w), glass: 1, lit: 1, head: seg(u, .22, .95) * 1.06, sig: seg(u, .18, .26), la: -.9, dim: .9 }),
  (u, w) => { const o = seg(u, .46, .68), z = seg(u, .835, .98), pan = seg(u, .73, .86), slide = mix(0, .5, w); return { ...base,
    yaw: mix(-2.75, -1.5 * Math.PI, seg(u, .04, .52)), pitch: mix(.24, .0, seg(u, .3, .6)), glass: 1, lit: 1 - seg(u, .0, .14), line: mix(BOTTOM - 1, TOP + 2, clamp((u - .03) / .40)),
    half: o, labels: seg(u, .60, .76) * LABELS.length, cz: mix(mix(17, HINGE, o * slide * 2), 2 * HINGE + 29, pan), cy: mix(6, 52, z), cx: 0,
    size: mix(.355, mix(.66, .50, o), w) * Math.pow(mix(2.7, 3.5, w), z), ox: mix(0, mix(.24, mix(0, .16, z), o), w), oy: mix(mix(-.14, -.2, z), mix(-.06, mix(-.27, -.24, z) - .16 * Math.sin(z * Math.PI), o), w), la: mix(-1.0, -.65, o), lh: mix(.7, .62, o) }; },
  (u, w) => ({ ...base, yaw: -1.02 - 2 * Math.PI, pitch: mix(.30, .34, u), glass: 1, line: 200, crowd: 1, size: mix(mix(.150, .136, u), mix(.198, .180, u), w), ox: mix(-.06, .07, w), oy: mix(-.34, -.60, w), la: -.95, lh: .8 })
];

export async function startFilm({ canvas, scenes, crowd = 30, onFrame, onSlow, still }) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!still, failIfMajorPerformanceCaveat: !still });
  if (!gl) throw Error('no webgl2');
  const U = new WeakMap();
  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); p['log' + t] = x; }
    gl.linkProgram(p); U.set(p, {}); return p;
  };
  /* compile first (the driver works while the mesh downloads), check later */
  const P = { brain: program(VS, FS), label: program(QVS, QFS), tube: program(TVS, TFS), crowd: program(CVS, CFS) };
  const loc = (p, n) => { const m = U.get(p); return n in m ? m[n] : m[n] = gl.getUniformLocation(p, n); };
  const [brain, tex] = await Promise.all([unpackBrain(here('brain.bin')), image(here('labels.webp'))]);
  for (const k in P) if (!gl.getProgramParameter(P[k], gl.LINK_STATUS)) throw Error(k + ': ' + gl.getShaderInfoLog(P[k]['log' + gl.FRAGMENT_SHADER]) + gl.getShaderInfoLog(P[k]['log' + gl.VERTEX_SHADER]) + gl.getProgramInfoLog(P[k]));

  const buffer = (data, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, data, gl.STATIC_DRAW); return b; };
  const attr = (i, data, n, type = gl.FLOAT, norm = false) => { buffer(data); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norm, 0, 0); };
  const vaoOf = m => { const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(0, m.position, 3); attr(1, m.normal, 3, gl.BYTE, true); attr(2, m.ao, 2, gl.UNSIGNED_BYTE, true); attr(3, m.piece, 1, gl.UNSIGNED_BYTE); buffer(m.index, gl.ELEMENT_ARRAY_BUFFER); return v; };
  const vBrain = vaoOf(brain), nCortex = brain.groups[0] * 3, nDeep = brain.groups[1] * 3, nFace = brain.groups[2] * 3;

  /* labels: a flat square on the cut face, one atlas cell each */
  const vLabel = gl.createVertexArray(); gl.bindVertexArray(vLabel);
  { const p = [], t = [];
    for (const [slot, half, z, y, x] of LABELS) { const m = half < 0 ? 1 : -1, cx = (slot % 4) / 4, cy = (slot >> 2) / 2, e = .006;
      /* seen from the cut side, front of the brain is to the right on the left half and to the left on the other */
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { p.push(x, y + (.5 - b) * LH, z + m * (.5 - a) * LW); t.push(cx + (e + a * (1 - 2 * e)) / 4, cy + (e + b * (1 - 2 * e)) / 2); } }
    attr(0, new Float32Array(p), 3); attr(1, new Float32Array(t), 2); }
  const texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tex);
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  /* the signal: a thin tube along the pathway */
  const vTube = gl.createVertexArray(); gl.bindVertexArray(vTube); let nTube;
  { const cat = (i, t) => [0, 1, 2].map(k => { const [a, b, c, d] = [PATH[Math.max(0, i - 1)], PATH[i], PATH[i + 1], PATH[Math.min(PATH.length - 1, i + 2)]].map(p => p[k]); return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); });
    const pts = []; for (let i = 0; i < PATH.length - 1; i++) for (let s = 0; s < 14; s++) pts.push(cat(i, s / 14)); pts.push(PATH.at(-1));
    const p = [], n = [], k = [], ix = [], R = 8;
    pts.forEach((c, i) => { const d = norm(pts[Math.min(pts.length - 1, i + 1)].map((v, j) => v - pts[Math.max(0, i - 1)][j])), x = norm(cross(d, [0, 0, 1])), y = cross(d, x);
      for (let r = 0; r < R; r++) { const a = r / R * 6.28318, v = x.map((q, j) => q * Math.cos(a) + y[j] * Math.sin(a)); n.push(...v); p.push(...c.map((q, j) => q + v[j] * 1.5)); k.push(i / (pts.length - 1)); if (i < pts.length - 1) { const A = i * R + r, B = i * R + (r + 1) % R; ix.push(A, B, A + R, B, B + R, A + R); } } });
    attr(0, new Float32Array(p), 3); attr(1, new Float32Array(n), 3); attr(2, new Float32Array(k), 1); buffer(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER); nTube = ix.length; }

  /* where each piece goes when the brain comes apart: spread flat across the side view, like an assembly drawing. [toward you, up, back] in millimetres */
  const AWAY = { prefrontal: [0, 2, -38], premotor: [0, 22, -20], motor: [0, 31, -3], soma: [0, 31, 16], parietal: [0, 19, 34], occipital: [0, -8, 52], temporal: [0, -31, -4], cerebellum: [0, -46, 40], brainstem: [0, -68, -4], callosum: [0, -2, 0] };
  const offs = new Float32Array(256), cols = new Float32Array(256), dir = brain.center.map((c, i) => { const [x, y, z] = AWAY[brain.parts[i % 32]] || [0, 0, 0]; return [Math.sign(c[0]) * x, y, z]; });
  const INNER = ['callosum'];   // hidden in the glass brain so the signal reads

  let crowdMesh = null, wantCrowd = false;
  async function loadCrowd() {
    if (wantCrowd) return; wantCrowd = true;
    const m = await unpackBrain(here('crowd.bin')), stand = makeStand(), N = m.n, join = (A, a, b) => { const o = new A(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
    const all = { position: join(Float32Array, m.position, stand.p), normal: join(Int8Array, m.normal, stand.n), ao: join(Uint8Array, m.ao, stand.a), piece: join(Uint8Array, m.piece, stand.i), index: join(Uint32Array, m.index, stand.x.map(i => i + N)) };
    /* one per real model, in rows that widen towards the back. Slot 0 is the brain you have been watching. */
    const at = []; for (let r = 0; at.length < crowd; r++) { const n = 4 + r; for (let i = 0; i < n && at.length < crowd; i++) at.push([(i - (n - 1) / 2 + .5) * 232, r * 205]); }
    at.sort((a, b) => (Math.abs(a[0]) + a[1] * 9) - (Math.abs(b[0]) + b[1] * 9));
    const e = [Math.sin(base.yaw), -Math.cos(base.yaw)], side = [-e[1], e[0]];   // rows run across the view
    const inst = new Float32Array(at.length * 4); at.forEach(([a, b], i) => inst.set([side[0] * a - e[0] * b, 0, side[1] * a - e[1] * b, i ? ((i * 7) % 5 - 2) * .04 : 0], i * 4));
    const link = skip => { const v = vaoOf(all); buffer(inst); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, skip * 16); gl.vertexAttribDivisor(4, 1); return v; };
    crowdMesh = { brains: link(1), stands: link(0), n: m.index.length, s: stand.x.length, count: at.length }; kick();
  }

  /* ---------- size, scroll, state ---------- */
  /* on phones the first picture sits between the words and the buttons. FRAME says where the brain is in scene-1-phone.webp, so the live one can take its place */
  const FRAME = { ar: 1.2595, k: .8972, x: .5071, y: .5078 }, pic = scenes[0]?.querySelector('.still');
  let W = 0, H = 0, dpr = 1, quality = 1, boxes = [], spot = null, held = 1;
  const measure = () => { const y = scrollY; held = scenes[0]?.querySelector('.pin')?.offsetHeight || innerHeight; boxes = scenes.map(s => { const r = s.getBoundingClientRect(); return [r.top + y, r.height]; });
    spot = null; if (pic && getComputedStyle(pic).position === 'relative') { const r = pic.getBoundingClientRect(), t = scenes[0].getBoundingClientRect().top, h = Math.min(r.height, r.width / FRAME.ar); if (h > 40) spot = { h, x: r.left + r.width / 2 + (FRAME.x - .5) * h * FRAME.ar, y: r.top - t + r.height / 2 + (FRAME.y - .5) * h }; } };
  const size = () => { W = canvas.clientWidth; H = canvas.clientHeight; dpr = still ? devicePixelRatio : Math.min(devicePixelRatio || 1, W < 700 ? 2 : 1.75) * quality; const w = Math.round(W * dpr), h = Math.round(H * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } measure(); kick(); };
  /* the canvas is as tall as the screen without a browser bar, a scene only as tall as the part you can always see (seen). Scenes are laid out in that part */
  const seen = () => still ? H : Math.min(held, H), fitted = h => clamp(.47 * h / W, .72, 1.25);
  const wideness = () => { const a = W / seen(), t = clamp((a - .72) / .5); return t * t * (3 - 2 * t); };
  function where() {                                    // which scene, how far through it, how far towards the next
    if (!boxes.length) return { i: 0, u: 0, e: 0 }; const y = scrollY, vh = held; let i = 0; while (i < boxes.length - 1 && y >= boxes[i + 1][0]) i++;
    const [top, h] = boxes[i], pin = Math.max(1, h - vh);
    return { i, u: clamp((y - top) / pin), e: i < boxes.length - 1 ? clamp((y - top - pin) / Math.max(1, boxes[i + 1][0] - top - pin)) : 0 };
  }
  /* short phones and tablets held upright have less room under the words, so the brain sits lower and smaller */
  function pose(i, u, w) {
    const h = seen(), a = S[i](u, w), short = clamp((W / h - .47) / .1) * (1 - w), low = clamp((560 - h) / 120) * w, tiny = clamp((640 - h) / 70) * (1 - w);
    if (i === 0 && spot) { a.size = FRAME.k * spot.h / H * mix(fitted(H), 1, w); a.ox = 2 * spot.x / W - 1; a.oy = 1 - 2 * spot.y / H; } else if (i === 0) { a.size *= (1 - .43 * short - .16 * low) * (W / h < 1.45 ? 1 - .2 * w : 1); a.oy -= .13 * short + .10 * low; }
    if (i === 3) { a.size *= 1 - .10 * short * (1 - seg(u, .74, .97)); a.oy -= .10 * short + .14 * low; a.ox += .20 * low; }
    if (i === 1 || i === 2) { a.size *= 1 - .12 * low; a.oy -= .10 * low; a.ox += .10 * low; }
    if (i === 2) { a.size *= 1 - .2 * tiny; a.oy += .03 * tiny; }
    if (i === 4) { a.size *= 1 - .22 * low; a.oy -= .08 * low + .07 * short + .09 * tiny; }
    if (h < H && !(i === 0 && spot)) { a.size *= h / H * mix(fitted(H), 1, w) / mix(fitted(h), 1, w); a.oy = 1 - (1 - a.oy) * h / H; }
    return a;
  }
  function target(at, w) {
    const a = pose(at.i, at.i === 0 ? 0 : at.u, w); if (!at.e) return a;
    const b = pose(at.i + 1, 0, w), o = {}, t = seg(at.e, .05, .95); for (const k in a) o[k] = mix(a[k], b[k], t); o.size = a.size * Math.pow(b.size / a.size, t);
    if (at.i === 0) o.apart = -1;                        // stay whole until the next scene starts
    if (at.i === 1) { o.apart = a.apart; o.back = seg(at.e, 0, .62); o.glass = seg(at.e, .5, .95); o.lit = seg(at.e, .45, .9); const z = seg(at.e, .56, 1); o.yaw = mix(a.yaw, b.yaw, z); o.lens = mix(a.lens, b.lens, z); o.solo = 1 - seg(at.e, .57, .64); }   // close first, then turn
    if (at.i === 2) { o.head = a.head; o.sig = 1 - seg(at.e, 0, .35); }
    if (at.i === 3) { const z = seg(at.e, 0, .7); o.size = a.size * Math.pow(b.size / a.size, z); for (const k of ['cx', 'cy', 'cz', 'ox', 'oy']) o[k] = mix(a[k], b[k], seg(at.e, 0, .8)); o.line = 200; o.labels = a.labels * (1 - seg(at.e, 0, .2)); o.half = 1 - seg(at.e, .05, .42); o.crowd = seg(at.e, .22, .75); o.yaw = mix(a.yaw, b.yaw, seg(at.e, .1, .8)); }
    return o;
  }
  let cur = null, raf = 0, last = 0, time = 0, dead = false, visible = true, slow = [], frames = 0, paused = false;
  const kick = () => { if (!raf && !dead && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };

  /* keep it smooth: fewer pixels when frames are slow, and if that is not enough, stop and let the still pictures take over */
  function judge(gap) {
    slow.push(gap); const spent = slow.reduce((x, y) => x + y, 0); if (slow.length < 5 || (slow.length < 45 && spent < 1100)) return;
    const m = slow.sort((x, y) => x - y)[slow.length >> 1]; slow = []; if (m <= 27) return;
    if (quality > .55) { quality = m > 60 ? .5 : Math.max(.5, quality * .78); size(); } else if (m > 45) { stop(); onSlow?.(); }
  }
  function frame(now) {
    raf = 0; const dt = last ? Math.min(.1, (now - last) / 1000) : 1 / 60, gap = last ? now - last : 0; last = now; if (!paused) time += dt;
    const at = where(), w = wideness(), g = target(at, w); if (!cur) cur = { ...g };
    let moving = 0; const k = 1 - Math.exp(-dt * 9);     // a short glide, so a mouse wheel does not look like steps
    for (const n in g) { const d = g[n] - (cur[n] ?? g[n]); cur[n] = Math.abs(d) < 1e-4 ? g[n] : (moving++, (cur[n] ?? g[n]) + d * k); }
    if (g.back === undefined) cur.back = 0;
    if (at.i >= 2) loadCrowd();
    draw(cur); onFrame?.(at);
    if (gap && frames++ > 3) judge(Math.min(gap, 1000));
    if (moving || (!paused && (cur.sway > .01 || cur.crowd > .01))) { raf = requestAnimationFrame(frame); } else last = 0;
  }

  function draw(s, t = time) {
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 1); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const asp = W / H, yaw = s.yaw + s.sway * .55 * Math.sin(t * .16), cp = Math.cos(s.pitch), wide = wideness();
    const tan = TAN * s.lens, dist = 132 / (2 * tan * s.size) * mix(fitted(H), 1, wide), tgt = [s.cx, s.cy, s.cz], eye = [Math.sin(yaw) * cp * dist + tgt[0], Math.sin(s.pitch) * dist + tgt[1], -Math.cos(yaw) * cp * dist + tgt[2]];
    const view = look(eye, tgt), proj = persp(asp, Math.max(5, dist * .12), dist + 2600, s.ox, s.oy, tan);
    const key = norm([Math.sin(s.la) * Math.cos(s.lh), Math.sin(s.lh), Math.cos(s.la) * Math.cos(s.lh)]);
    const rim = norm([-key[0] * .9 + .1, .25, -.55]);
    const use = p => { gl.useProgram(p); gl.uniformMatrix4fv(loc(p, 'view'), false, view); gl.uniformMatrix4fv(loc(p, 'proj'), false, proj); gl.uniform3fv(loc(p, 'key'), key); gl.uniform3fv(loc(p, 'rim'), rim); gl.uniform1f(loc(p, 'expo'), s.expo); return p; };

    /* piece positions and colours */
    offs.fill(0); cols.fill(0); const back = 1 - (s.back || 0); let open = 0;
    for (let i = 0; i < brain.center.length; i++) { if (!brain.center[i]) continue; const part = brain.parts[i % 32], r = ORDER.findIndex(o => o.part === part), j = i * 4; let out = 0, k = 0, c = [0, 0, 0];
      if (r >= 0) { const q = s.apart - r, a = seg(q, -.05, .95) * back; out = a; c = ORDER[r].color; k = seg(q, -.25, .25) * mix(1, .9, seg(q, .95, 1.7)) * back; if (r === 9) k = seg(s.apart, 9, 9.6) * back; open = Math.max(open, a); }
      if (part === 'motor') { const l = s.lit * (i < 32 ? 1 : .0); if (l > k) k = l; c = ORDER[2].color; }
      if (s.show?.includes(part)) { k = 1; c = s.color; }
      const under = part === 'cerebellum' || part === 'brainstem' ? seg(s.apart - 6, -.05, .95) * back * (1 - out) : 0;   // the parts under the temporal lobe go down with it
      for (let n = 0; n < 3; n++) offs[j + n] = dir[i][n] * out + AWAY.temporal[n] * under; offs[j + 3] = INNER.includes(part) && s.half < .001 && !s.show ? 1 - s.glass : part === 'wall' || i > 31 ? 1 - s.solo : 1;
      cols.set([...c, k * .9], j); }
    const p = use(P.brain); gl.uniform4fv(loc(p, 'off'), offs); gl.uniform4fv(loc(p, 'col'), cols); gl.uniform1f(loc(p, 'open'), Math.min(1, Math.max(open * 1.3, s.half))); gl.uniform1f(loc(p, 'line'), s.line);
    const gls = s.glass > .996 ? 1 : s.glass, ang = s.half * Math.PI, U1 = (n, v) => gl.uniform1f(loc(p, n), v), turn = .22 * Math.sin(t * .2) * s.crowd, stay = [Math.cos(turn), 0, -Math.sin(turn), 0, 0, 1, 0, 0, Math.sin(turn), 0, Math.cos(turn), 0, -17 * Math.sin(turn), 0, 17 - 17 * Math.cos(turn), 1];
    gl.bindVertexArray(vBrain); const T = brain.index.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, sz = brain.index.BYTES_PER_ELEMENT;
    U1('cut', s.half > .001 ? 1 : 0); gl.disable(gl.CULL_FACE);
    const each = f => { if (s.half > .001) for (const [side, m] of [[-1, ident], [1, swing(-ang)]]) { U1('side', side); gl.uniform3f(loc(p, 'capN'), ...(side < 0 ? [1, 0, 0] : [-Math.cos(-ang), 0, Math.sin(-ang)])); gl.uniformMatrix4fv(loc(p, 'model'), false, m); f(); } else { U1('side', 0); gl.uniformMatrix4fv(loc(p, 'model'), false, stay); f(); } };
    {
      U1('glass', gls); U1('veil', 0);
      U1('face', 0); each(() => gl.drawElements(gl.TRIANGLES, nCortex + nDeep, T, 0));
      if (open > .001 && gls < .5) { U1('face', 1); each(() => gl.drawElements(gl.TRIANGLES, nFace, T, (nCortex + nDeep) * sz)); U1('face', 0); }
      if (gls > .001 && s.line < TOP) {
        gl.uniformMatrix4fv(loc(p, 'model'), false, ident); U1('side', 0); U1('veil', 1);
        gl.colorMask(false, false, false, false); gl.drawElements(gl.TRIANGLES, nCortex, T, 0); gl.colorMask(true, true, true, true);
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawElements(gl.TRIANGLES, nCortex, T, 0); gl.depthMask(true); gl.disable(gl.BLEND);
      }
    }
    if (s.sig > .01) { const q = use(P.tube); gl.uniform1f(loc(q, 'head'), s.head); gl.uniform1f(loc(q, 'amt'), s.sig); gl.uniform3fv(loc(q, 'tint'), rgb(RAW)); gl.bindVertexArray(vTube); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawElements(gl.TRIANGLES, nTube, gl.UNSIGNED_SHORT, 0); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); }
    if (s.labels > .01 && s.half > .3) {
      const q = use(P.label); gl.bindVertexArray(vLabel); gl.bindTexture(gl.TEXTURE_2D, texture);
      LABELS.forEach(([, half], i) => { const a = seg(s.labels, i, i + 1); if (a <= 0) return; const m = half < 0 ? new Float32Array(ident) : swing(-ang), lift = (1 - a) * 60; m[12] += lift; gl.uniformMatrix4fv(loc(q, 'model'), false, m); gl.drawArrays(gl.TRIANGLES, i * 6, 6); });
    }
    if (s.crowd > .3 && crowdMesh) {
      const q = use(P.crowd); gl.uniform1f(loc(q, 'amt'), seg(s.crowd, .3, 1)); gl.uniform1f(loc(q, 'turn'), turn); gl.uniform1f(loc(q, 'near'), dist * .8); gl.uniform1f(loc(q, 'far'), dist + 1500);
      gl.enable(gl.CULL_FACE); gl.bindVertexArray(crowdMesh.brains); gl.drawElementsInstanced(gl.TRIANGLES, crowdMesh.n, gl.UNSIGNED_INT, 0, crowdMesh.count - 1);
      gl.bindVertexArray(crowdMesh.stands); gl.drawElementsInstanced(gl.TRIANGLES, crowdMesh.s, gl.UNSIGNED_INT, crowdMesh.n * 4, crowdMesh.count); gl.disable(gl.CULL_FACE);
    }
  }

  const stop = () => { dead = true; cancelAnimationFrame(raf); removeEventListener('scroll', kick); removeEventListener('resize', size); };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); onSlow?.(); });
  if (still) return { async shot(i, u, w, h, e = 0, more = {}) { canvas.style.cssText = `width:${w}px;height:${h}px`; W = w; H = h; canvas.width = w * devicePixelRatio; canvas.height = h * devicePixelRatio; if (i === 4 || e) { loadCrowd(); while (!crowdMesh) await new Promise(r => setTimeout(r, 30)); } draw({ ...target({ i, u, e }, wideness()), ...more }, 0); return canvas; },
    region(show, hex, view, w, h) { canvas.style.cssText = `width:${w}px;height:${h}px`; W = w; H = h; canvas.width = w; canvas.height = h; draw({ ...base, size: .80, la: -.8, lh: .75, ...view, show, color: rgb(hex) }, 0); return canvas; } };
  addEventListener('scroll', kick, { passive: true }); addEventListener('resize', size); document.addEventListener('visibilitychange', kick);
  new IntersectionObserver(([x]) => { visible = x.isIntersecting; kick(); }).observe(canvas);
  document.fonts?.ready.then(() => { measure(); kick(); });
  size();
  return { stop, pause() { paused = !paused; kick(); return paused; }, get quality() { return quality; }, state: () => cur, where };
}

function image(src) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error(src)); i.src = src; }); }

/* the brown printed stand from the real model: a sloped slab and a short post */
function makeStand() {
  const p = [], n = [], x = [], quad = (a, b, c, d) => { const u = b.map((v, i) => v - a[i]), v = d.map((q, i) => q - a[i]), m = norm(cross(u, v)).map(q => Math.round(q * 127)), k = p.length / 3; for (const q of [a, b, c, d]) { p.push(...q); n.push(...m); } x.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const box = (w, d, y, w2, d2, y2, z) => { const A = (X, Y, Z) => [X, Y, Z + z], b = [A(-w, y, -d), A(w, y, -d), A(w, y, d), A(-w, y, d)], t = [A(-w2, y2, -d2), A(w2, y2, -d2), A(w2, y2, d2), A(-w2, y2, d2)]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(b[j], b[i], t[i], t[j]); } quad(t[3], t[2], t[1], t[0]); };
  box(44, 62, -112, 44, 62, -103, 8); box(44, 62, -103, 36, 54, -95, 8);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28318, b = (i + 1) / 16 * 6.28318, r = 11, z = -4; quad([Math.cos(b) * r, -95, Math.sin(b) * r + z], [Math.cos(a) * r, -95, Math.sin(a) * r + z], [Math.cos(a) * r, -48, Math.sin(a) * r + z], [Math.cos(b) * r, -48, Math.sin(b) * r + z]); }
  const N = p.length / 3; return { p: new Float32Array(p), n: new Int8Array(n), a: new Uint8Array(N * 2).fill(255), i: new Uint8Array(N).fill(64), x: Uint32Array.from(x) };
}
