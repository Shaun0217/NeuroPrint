{
const BASE=document.currentScript.src.replace(/[^/]*$/,''),HEAD=64; // height of the site menu above the canvas
const $=id=>document.getElementById(id),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const V3=THREE.Vector3,mni=p=>new V3(p[0],p[2]*.87+5,-p[1]*1.05-1.4-Math.max(0,-30-p[2])*.35);  // standard brain coordinates (left, front, up) to this model
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const R=window.REGIONS,J=window.JOURNEYS,byId=Object.fromEntries(R.map(r=>[r.id,r]));
const canvas=$('gl');let gl;
try{gl=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}
catch(e){$('load').classList.add('no');$('load').querySelector('span').textContent='This browser could not start 3D graphics.';throw e}
gl.setPixelRatio(Math.min(devicePixelRatio||1,2));gl.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,10,2000),root=new THREE.Group();scene.add(root);
const CENTER=new V3(0,6,17);root.position.copy(CENTER).negate();
// one row per property, one column per brain piece (left 0-31, right 32-63): offset+opacity, color+strength
const N=64,tex=new THREE.DataTexture(new Float32Array(N*2*4),N,2,THREE.RGBAFormat,THREE.FloatType);tex.needsUpdate=true;
const U={tP:{value:tex},glass:{value:0},open:{value:0},time:{value:0},face:{value:0},mid:{value:0},dim:{value:0}};
const VS=`precision highp float;precision highp int;in float pid;in vec2 ao;uniform highp sampler2D tP;uniform float open;out vec3 vN,vP,vO;out vec4 vC;out float vA,vAl,vD;flat out float vId;
void main(){int i=int(pid+.5);vec4 a=texelFetch(tP,ivec2(i,0),0);vC=texelFetch(tP,ivec2(i,1),0);vAl=a.w;vId=pid;vD=ao.x;vO=position;vec4 m=modelViewMatrix*vec4(position+a.xyz,1.);vP=m.xyz;vN=normalMatrix*normal;vA=mix(ao.x,ao.y,open);gl_Position=projectionMatrix*m;}`;
const FS=`precision highp float;in vec3 vN,vP,vO;in vec4 vC;in float vA,vAl,vD;flat in float vId;uniform float glass,face,mid,dim;out vec4 o;
void main(){vec3 n=normalize(vN),v=normalize(-vP);float back=gl_FrontFacing?0.:1.;if(back>.5)n=-n;
 // the Middle view saws the parts that sit on the midline in half
 bool cap=false;if(mid>.5&&vId>9.5&&vId<11.5){if(vO.x>0.)discard;cap=back>.5;if(cap){n=normalize(mat3(viewMatrix)*vec3(1.,0.,0.));back=0.;}}
 vec3 base=vec3(.83,.645,.565),c=mix(base,vC.rgb,vC.a);
 if(face>.5)c=mix(vec3(.66,.53,.49),vec3(.86,.79,.72),smoothstep(.16,.30,vD)),c=mix(c,vC.rgb*.62,vC.a);  // cut faces: grey rim, white core, tinted when the region is lit
 if(cap)c=mix(vec3(.86,.79,.72),vC.rgb,vC.a*.85);
 float a=pow(clamp(vA*1.12+.02,0.,1.),.62);
 vec3 L=normalize(vec3(-.62,.68,.52)),L2=normalize(vec3(.85,.1,.25));
 float d=max(dot(n,L)*.62+.38,0.);d*=d;if(cap)d=.62;float d2=max(dot(n,L2),0.);float f=pow(1.-max(dot(n,v),0.),3.);
 vec3 sh=c*c*mix(vec3(.46,.20,.17),vec3(.5),vC.a*.6);
 vec3 col=mix(sh*.55,c,a)*(d*.98+.075*vec3(.62,.74,1.)*(n.y*.5+.8))+c*d2*.10*vec3(.6,.75,1.);
 col+=f*vec3(.42,.50,.72)*.20*a;col+=pow(max(dot(n,normalize(L+v)),0.),38.)*.13*a;
 col=mix(col,sh*.62,back*.75);
 col*=mix(1.,.30+.70*vC.a,dim);                            // something inside is lit: quiet the rest
 float ga=clamp(f*.75+.05+(1.-a)*.20,0.,.8);ga=mix(ga,max(ga,.62),vC.a);
 float al=mix(1.,ga,glass)*vAl;if(al<.004)discard;
 col=mix(col,mix(vec3(.62,.70,.84),c,vC.a),glass*.75);
 o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),al);}`;
const mat=o=>new THREE.ShaderMaterial(Object.assign({glslVersion:THREE.GLSL3,uniforms:U,vertexShader:VS,fragmentShader:FS,side:THREE.DoubleSide},o));
const solid=mat({}),hush={value:0},inner=mat({uniforms:{...U,glass:{value:0},dim:hush}}),faces=mat({uniforms:{...U,face:{value:1}}}),veil=mat({transparent:true,depthWrite:false,depthFunc:THREE.LessEqualDepth}),pre=mat({colorWrite:false});
const pickMat=mat({fragmentShader:'precision highp float;flat in float vId;in float vAl;in vec3 vO;uniform float mid;out vec4 o;void main(){if(vAl<.3||(mid>.5&&vId>9.5&&vId<11.5&&vO.x>0.))discard;o=vec4((vId+1.)/255.,0.,0.,1.);}'});
let cortex,cortexPre,deep,cuts,PARTS,cent={};

const anchor={},SPOT={prefrontal:{id:'prefrontal-cortex',at:[27,-48]},premotor:{id:'frontal-lobe',at:[62,2]},motor:{id:'motor-cortex',at:[24,-8]},soma:{id:'somatosensory-cortex',at:[62,40]},parietal:{id:'parietal-lobe',at:[34,58]},temporal:{id:'temporal-lobe',at:[-8,16]},occipital:{id:'occipital-lobe',at:[2,84]},cerebellum:{id:'cerebellum',at:[-38,56],mid:1},brainstem:{id:'brain-stem',at:[-54,18],mid:1}};
async function loadGeometry(){
 // brain.bin: three groups of triangles. Outer surface, middle parts, and the cut faces between regions (tools/brain).
 const{unpackBrain}=await import(BASE+'unpack.js'),m=await unpackBrain(BASE+'brain.bin',p=>$('load').style.setProperty('--p',p*100+'%'));
 PARTS=m.parts;const pid=Float32Array.from(m.piece),ix=m.index;m.center.forEach((c,i)=>{if(c)cent[i]=new V3(...c)});
 const g=()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',A.p);g.setAttribute('normal',A.n);g.setAttribute('ao',A.a);g.setAttribute('pid',A.i);return g};
 const A={p:new THREE.BufferAttribute(m.position,3),n:new THREE.BufferAttribute(m.normal,3,true),a:new THREE.BufferAttribute(m.ao,2,true),i:new THREE.BufferAttribute(pid,1)};
 const gc=g(),gd=g(),gf=g(),e1=m.groups[0]*3,e2=e1+m.groups[1]*3;gc.setIndex(new THREE.BufferAttribute(ix.subarray(0,e1),1));gd.setIndex(new THREE.BufferAttribute(ix.subarray(e1,e2),1));gf.setIndex(new THREE.BufferAttribute(ix.subarray(e2),1));
 // where each name sits: the outermost point of its own piece near this height and depth, so a name is always on its region
 const P=m.position;for(let i=0;i<P.length;i+=3){const p=m.piece[i/3],t=SPOT[PARTS[p%32]];if(!t)continue;const x=P[i];for(const s of t.mid?[0,32]:[p&32]){const f=Math.abs(x)-1.6*Math.hypot(P[i+1]-t.at[0],P[i+2]-t.at[1]);if(t.mid&&(x>0)!==(s>0))continue;const k=t.id+s,a=anchor[k];if(!a||f>a.f)anchor[k]={f,v:new V3(x,P[i+1],P[i+2])}}}
 cortex=new THREE.Mesh(gc,solid);cortexPre=new THREE.Mesh(gc,pre);deep=new THREE.Mesh(gd,inner);cuts=new THREE.Mesh(gf,faces);cuts.visible=false;
 deep.renderOrder=0;cortexPre.renderOrder=2;cortex.renderOrder=3;for(const x of[cortex,cortexPre,deep,cuts]){x.frustumCulled=false;root.add(x)}
}

/* state that eases toward its target every frame */
const st=Array.from({length:N},()=>({off:new V3,o:1,c:new THREE.Color('#fff'),k:0,tc:new THREE.Color('#fff'),tk:0,to:1}));
let glass=0,tGlass=0,apart=0,tApart=0,mode='explore',sel=null,showNames=false,split=0,tSplit=0;
const DEEP=['cingulate','insula','accumbens','amygdala','caudate','hippocampus','pallidum','putamen','thalamus'],INNER=['callosum','accumbens','amygdala','caudate','hippocampus','pallidum','putamen','thalamus'];
function light(parts,color,sideFn){st.forEach((s,i)=>{const p=PARTS[i%32],on=p&&parts&&parts.includes(p)&&(!sideFn||sideFn(i));s.tk=on?.92:0;if(on)s.tc.set(color)})}
function paintAll(){st.forEach((s,i)=>{const p=PARTS[i%32],r=p&&[...R].reverse().find(r=>r.id!=='frontal-lobe'&&r.parts.includes(p));s.tk=r&&p!=='soma'?.88:0;if(r)s.tc.set(r.color);if(p==='soma'){s.tk=.88;s.tc.set(byId['somatosensory-cortex'].color)}if(p==='premotor'){s.tk=.88;s.tc.set(byId['frontal-lobe'].color)}})}
// pulled apart: spread flat across the side view, like an assembly drawing (same distances as the homepage film)
const AWAY={prefrontal:[2,-38],premotor:[22,-20],motor:[31,-3],soma:[31,16],parietal:[19,34],occipital:[-8,52],temporal:[-31,-4],cerebellum:[-46,40],brainstem:[-68,-4],callosum:[-2,0]};
const plain=()=>showNames||tApart>=.01?paintAll():light(null);
const dirOf=i=>{const p=PARTS[i%32],c=cent[i];if(!c)return null;const d=new V3().copy(c).sub(CENTER);
 if(AWAY[p])return new V3(['cerebellum','brainstem','callosum'].includes(p)?0:Math.sign(c.x)*30,...AWAY[p]);if(p==='wall')return new V3(0,0,0);
 if(INNER.includes(p))return new V3(Math.sign(c.x)*16,d.y*.5,d.z*.6);
 if(p==='cingulate')return new V3(Math.sign(c.x)*20,14,0);if(p==='insula')return new V3(Math.sign(c.x)*34,0,0);
 return new V3(Math.sign(c.x)*(26+Math.abs(d.x)*.75),d.y*.95,d.z*.70)};

/* camera */
const view={yaw:-.95,pitch:.16,dist:430,tyaw:-.95,tpitch:.16,tdist:430,vy:0};
const VIEWS={left:[-Math.PI/2,.06],right:[Math.PI/2,.06],front:[0,.05],top:[-.001,1.45],back:[Math.PI,.08],middle:[Math.PI/2,.05]};
function look(y,p){view.tyaw=y+Math.round((view.yaw-y)/(2*Math.PI))*2*Math.PI;view.tpitch=p;view.vy=0;idle=0}
function setView(k){tSplit=k==='middle'?1:0;look(...VIEWS[k]);if(k==='middle'){tApart=0;$('apart').value=0}}
let idle=0,W=0,H=0;
function size(){W=innerWidth;H=innerHeight-HEAD;gl.setSize(W,H,false);cam.aspect=W/H;const wide=W>760;
 const card=wide&&!$('card').hidden?Math.min(350,W*.38)+20:0,low=!wide&&!$('card').hidden?H*.49:0;
 const ask=$('ask').hidden?0:wide?-46:-52;cam.setViewOffset(W,H,card/2,low/2-(wide?0:10)+ask,W,H);cam.updateProjectionMatrix()}
addEventListener('resize',size);
const fit=()=>{const wide=W>760,w=wide?W-($('card').hidden?0:Math.min(350,W*.38)+20):W,h=wide?H-($('ask').hidden?120:300):H*($('card').hidden?.62:.385);const t=Math.tan(15*Math.PI/180);return Math.max(200/(2*t)*(H/Math.min(h,H))*.86,205/(2*t)*(H/w)*.92)};

/* pointer: drag, pinch, tap */
const ptr=new Map();let moved=0,pinch=0;
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===1)moved=0;idle=0});
canvas.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p){hoverAt=[e.clientX,e.clientY-HEAD];return}
 const dx=e.clientX-p[0],dy=e.clientY-p[1];ptr.set(e.pointerId,[e.clientX,e.clientY]);idle=0;
 if(ptr.size===1){moved+=Math.abs(dx)+Math.abs(dy);if(moved>5){view.tyaw-=dx*.0075;view.vy=-dx*.0075;view.tpitch=clamp(view.tpitch+dy*.006,-1.45,1.45)}}
 else{moved=99;const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom*=pinch/d;pinch=d;zoom=clamp(zoom,.45,1.7)}});
const up=e=>{if(ptr.delete(e.pointerId)&&e.type==='pointerup'&&moved<=5&&ptr.size===0)tap(e.clientX,e.clientY-HEAD);pinch=0};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('pointerleave',()=>hoverAt=null);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.0011),.45,1.7);idle=0},{passive:false});
canvas.addEventListener('keydown',e=>{const k={ArrowLeft:[-.25,0],ArrowRight:[.25,0],ArrowUp:[0,.2],ArrowDown:[0,-.2]}[e.key];if(k){view.tyaw+=k[0];view.tpitch=clamp(view.tpitch+k[1],-1.45,1.45);idle=0;e.preventDefault()}});
let zoom=1,hoverAt=null,hover=null;
const pt=new THREE.WebGLRenderTarget(1,1),pc=new THREE.PerspectiveCamera(),px=new Uint8Array(4);
function pickAt(x,y){pc.copy(cam);const o=cam.view;pc.setViewOffset(W,H,o.offsetX+x,o.offsetY+y,1,1);
 const hideCortex=glass>.5,cm=cortex.material,vis=[cortex.visible,cortexPre.visible],bg=scene.background;
 cortex.visible=!hideCortex;cortexPre.visible=false;fx.visible=false;scene.background=null;scene.overrideMaterial=pickMat;
 gl.setRenderTarget(pt);gl.setClearColor(0,0);gl.clear();gl.render(scene,pc);
 let hit=(gl.readRenderTargetPixels(pt,0,0,1,1,px),px[0]);
 if(!hit&&hideCortex){cortex.visible=true;gl.clear();gl.render(scene,pc);gl.readRenderTargetPixels(pt,0,0,1,1,px);hit=px[0]}
 gl.setRenderTarget(null);scene.overrideMaterial=null;cortex.visible=vis[0];cortexPre.visible=vis[1];fx.visible=true;scene.background=bg;
 return hit?PARTS[(hit-1)%32]:null}
// the pages the printed labels open
const PAGE={'frontal-lobe':'frontal-lobe','prefrontal-cortex':'prefrontal-cortex','motor-cortex':'motor_cortex','somatosensory-cortex':'somatosensory_cortex','parietal-lobe':'parietal','temporal-lobe':'temporal','occipital-lobe':'occipital','cerebellum':'cerebellum','brain-stem':'brainstem','corpus-callosum':'corpus_callosum'};
const HOME={prefrontal:'prefrontal-cortex',premotor:'frontal-lobe',motor:'motor-cortex',soma:'somatosensory-cortex',parietal:'parietal-lobe',temporal:'temporal-lobe',occipital:'occipital-lobe',cerebellum:'cerebellum',brainstem:'brain-stem',callosum:'corpus-callosum',hippocampus:'hippocampus',amygdala:'amygdala',thalamus:'thalamus',caudate:'basal-ganglia',putamen:'basal-ganglia',pallidum:'basal-ganglia',accumbens:'basal-ganglia'};
function tap(x,y){const p=pickAt(x,y);if(mode==='explore'){const id=HOME[p];if(id)select(id);else if(!p)select(null)}else if(mode==='quiz')answerTap(p)}

/* signals: glowing pulses that travel along curves */
const fx=new THREE.Group();root.add(fx);
const tubeMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,uniforms:{h:{value:0},a:{value:1}},vertexShader:'varying vec2 u;varying vec3 n,p;void main(){u=uv;n=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);p=m.xyz;gl_Position=projectionMatrix*m;}',
 fragmentShader:'varying vec2 u;varying vec3 n,p;uniform float h,a;void main(){float f=max(dot(normalize(n),normalize(-p)),0.);float d=h-u.x;float t=d<0.?0.:exp(-d*4.5);float l=step(u.x,h)*.16;gl_FragColor=vec4(mix(vec3(1.,.72,.2),vec3(1.,1.,.85),t)*(t*1.5+l)*f*a,1.);}'});
const dotTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.25,'rgba(255,236,150,.95)');g.addColorStop(1,'rgba(255,190,40,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
let run=[];
function clearFx(){run=[];while(fx.children.length){const c=fx.children[0];c.geometry&&c.geometry.dispose();fx.remove(c)}}
function fire(paths,color){for(const p of run)p.old=1;for(const pts of paths){const c=new THREE.CatmullRomCurve3(pts.map(mni),false,'centripetal'),m=new THREE.Mesh(new THREE.TubeGeometry(c,90,1.25,8),tubeMat()),s=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex,blending:THREE.AdditiveBlending,depthTest:false,transparent:true}));
 m.renderOrder=8;s.renderOrder=9;s.scale.setScalar(15);fx.add(m,s);run.push({c,m,s,t:0,dur:.7+c.getLength()/130,old:0})}}

/* explore */
const sheet=$('sheet');
function select(id,quiet){sel=id&&byId[id]?id:null;const r=byId[sel];clearFx();
 if(!r){plain();sheet.innerHTML=`<h2>Tap a part of the brain</h2><p>Drag to turn it. Pinch or scroll to zoom.</p><div class="list">${R.map(r=>`<button data-r="${r.id}" style="--c:${r.color}"><i></i>${r.name}</button>`).join('')}</div><details><summary>About this brain</summary>This is the same brain we print. The model is <a href="https://sketchfab.com/3d-models/brain-cadd2bde67404c43b2359a6a3281d84a">Brain by dgallichan</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. We cut it into regions, and the borders are close, not exact. The small parts inside, like the hippocampus, come from averaged MRI scans (ENIGMA Toolbox) and sit in roughly the right place.</details>`}
 else{light(r.parts,r.color);if(r.deep&&!tGlass)setGlass(true);if(!r.deep&&tGlass&&!quiet)setGlass(false);
 sheet.innerHTML=`<div class="dot" style="--c:${r.color}"></div><h2>${r.name}</h2><p class="job">${r.job}</p><p>${r.text}</p><h3>Did you know?</h3><p>${r.fact}</p><h3>Try it</h3><p>${r.tryit}</p><div class="row">${PAGE[r.id]?`<a class="go" href="../${PAGE[r.id]}.html">Read more</a>`:""}<button data-next="${r.id}">Next region</button><button data-all>All regions</button></div>`;
 const v={'occipital-lobe':[-2.35,.12],'cerebellum':[-2.3,-.12],'brain-stem':[-1.15,-.25],'prefrontal-cortex':[-.7,.15],'frontal-lobe':[-.95,.25],'motor-cortex':[-1.35,.5],'somatosensory-cortex':[-1.75,.5],'parietal-lobe':[-1.95,.45],'temporal-lobe':[-1.45,-.02]}[r.id]||[-1.1,.12];if(tApart>.3&&!r.deep)look(...VIEWS[Math.sin(view.yaw)>0?'right':'left']);else look(...v)}
 sheet.scrollTop=0;if(location.hash.slice(1)!==(sel||''))history.replaceState(null,'',sel?'#'+sel:location.pathname+location.search)}
sheet.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.r)select(d.r);else if('all'in d)select(null);else if(d.next)select(R[(R.findIndex(r=>r.id===d.next)+1)%R.length].id);
 else if(d.j)startJourney(+d.j);else if(d.s)step(+d.s);else if('jl'in d)journeys();else if(d.quiz)startQuiz(d.quiz)});
function setGlass(v){tGlass=v?1:0;$('inside').setAttribute('aria-pressed',!!v)}

/* signals mode */
let jr=null,js=0,jt=0,auto=true;
function journeys(){jr=null;clearFx();light(null);setGlass(true);tApart=0;$('apart').value=0;sheet.innerHTML=`<h2>Follow a signal</h2><p>Pick something you do every day and watch it move through the brain.</p><div class="list" style="grid-template-columns:1fr">${J.map((j,i)=>`<button data-j="${i}">${j.name}</button>`).join('')}</div>`}
function startJourney(i){jr=J[i];clearFx();auto=true;look(-1.05,.12);step(0)}
function step(i){js=clamp(i,0,jr.steps.length-1);const s=jr.steps[js];if(js===0)clearFx();fire(s.via);jt=0;light(null);
 sheet.innerHTML=`<div class="steps">${jr.steps.map((_,k)=>`<i class="${k<=js?'on':''}"></i>`).join('')}</div><h2>${s.title}</h2><p>${s.text}</p>${js===jr.steps.length-1?`<p class="job">${jr.line}</p>`:''}<p class="fine">Slowed way down so you can follow it. Paths are simplified.</p><div class="row">${js?`<button data-s="${js-1}">Back</button>`:''}${js<jr.steps.length-1?`<button class="go" data-s="${js+1}">Next</button>`:`<button class="go" data-s="0">Play again</button>`}<button data-jl>More signals</button></div>`}

/* quiz mode */
let q=null;
function quizHome(){q=null;$('ask').hidden=$('score').hidden=$('pick').hidden=true;$('card').hidden=false;size();light(null);clearFx();setGlass(false);
 const n=(()=>{try{return JSON.parse(localStorage.getItem('np-teams'))||[]}catch(e){return[]}})();
 sheet.innerHTML=`<h2>Quiz</h2><p>Ten questions. Tap the right part of the brain, or name the part that lights up.</p><div class="list" style="grid-template-columns:1fr"><button data-quiz="easy">Starter: 9 main regions</button><button data-quiz="hard">Expert: add the deep parts</button><button data-quiz="team">Team battle: two sides take turns</button></div><h3>Team names</h3><div class="list" style="grid-template-columns:1fr 1fr"><input type="text" id="t1" maxlength="14" aria-label="Team 1 name" value="${esc(n[0]||'Team 1')}"><input type="text" id="t2" maxlength="14" aria-label="Team 2 name" value="${esc(n[1]||'Team 2')}"></div>`}
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function startQuiz(k){const names=[$('t1').value.trim()||'Team 1',$('t2').value.trim()||'Team 2'];try{localStorage.setItem('np-teams',JSON.stringify(names))}catch(e){}
 const pool=k==='easy'?R.filter(r=>!r.deep):R,order=[...mix(pool),...mix(pool)].slice(0,10);
 q={k,names:k==='team'?names:null,pool,items:order.map((r,i)=>({r,type:['name','clue','lit'][i%3]})),i:-1,s:[0,0],miss:[],streak:0,best:0,lock:0};
 $('card').hidden=true;$('score').hidden=$('ask').hidden=false;size();tApart=0;tSplit=0;$('apart').value=0;nextQ()}
function board(){const n=q.names||['Score'];$('score').innerHTML=n.map((x,i)=>`<div class="${q.names&&q.i%2===i?'on':''}"><span>${esc(x)}</span><b>${q.s[i]}</b></div>`).join('')}
function nextQ(){q.i++;q.lock=0;light(null);$('pick').hidden=true;if(q.i>=q.items.length)return endQ();board();const{r,type}=q.items[q.i];setGlass(!!r.deep);look(type==='lit'&&!r.deep?({'occipital-lobe':-2.35,'cerebellum':-2.3}[r.id]||-1.35):-1.2,type==='lit'&&/cortex|parietal/.test(r.id)?.45:.15);
 const who=q.names?`${esc(q.names[q.i%2])}, `:'';
 $('ask').innerHTML=`<small>${who?who+'question':'Question'} ${q.i+1} of ${q.items.length}</small><p>${type==='name'?`Tap the ${r.name.toLowerCase()}`:type==='clue'?`${r.clue} Tap the part doing the work.`:'What is this part called?'}</p>`;
 if(type==='lit'){light(r.parts,r.color);const bad=mix(q.pool.filter(o=>o.id!==r.id&&!o.parts.some(p=>r.parts.includes(p)))).slice(0,3);$('pick').innerHTML=mix([r,...bad]).map(o=>`<button data-o="${o.id}">${o.name}</button>`).join('');$('pick').hidden=false}}
function mark(ok,msg){q.lock=1;const t=q.names?q.i%2:0,{r}=q.items[q.i];if(ok){q.s[t]++;q.streak++;q.best=Math.max(q.best,q.streak)}else{q.streak=0;q.miss.push(r)}board();light(r.parts,ok?'#1fd18a':r.color);if(!r.deep&&!ok){const v={'occipital-lobe':-2.35,'cerebellum':-2.3}[r.id];if(v)look(v,.05)}
 $('ask').innerHTML=`<small>${ok?(q.streak>2&&!q.names?`Right, ${q.streak} in a row`:'Right'):'Not quite'}</small><p>${msg}</p>`;setTimeout(()=>{if(q&&q.lock)nextQ()},ok?1500:3000)}
function answerTap(p){if(!q||q.lock||q.items[q.i].type==='lit'||!p)return;const{r,type}=q.items[q.i];let ok=r.parts.includes(p);
 if(type==='clue'&&!ok&&r.id==='motor-cortex'&&p==='premotor')ok=false;mark(ok,ok?`${r.name}: ${r.job.toLowerCase()}`:`This is the ${r.name.toLowerCase()}. ${r.job}.`)}
$('pick').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||q.lock)return;const r=q.items[q.i].r,ok=b.dataset.o===r.id;for(const x of $('pick').children)if(x.dataset.o===r.id)x.className='yes';if(!ok)b.className='no';mark(ok,`${r.name}: ${r.job.toLowerCase()}`)});
function endQ(){$('ask').hidden=$('score').hidden=$('pick').hidden=true;$('card').hidden=false;size();setGlass(false);paintAll();const[a,b]=q.s,miss=[...new Set(q.miss)];
 const h=q.names?(a===b?`Tie game, ${a} to ${b}`:`${esc(q.names[a>b?0:1])} wins, ${Math.max(a,b)} to ${Math.min(a,b)}`):`${a} out of ${q.items.length}`;
 sheet.innerHTML=`<h2>${h}</h2><p>${q.names?'Swap who goes first and play again.':a===10?'Perfect round.':a>=7?'Strong. One more round could be perfect.':'Look over these, then run it back.'}</p>${miss.length?`<h3>Worth another look</h3><div class="list" style="grid-template-columns:1fr">${miss.map(r=>`<button data-look="${r.id}" style="--c:${r.color}"><i></i>${r.name}</button>`).join('')}</div>`:''}<div class="row"><button class="go" id="again">Quiz menu</button></div>`;
 $('again').onclick=quizHome;sheet.querySelectorAll('[data-look]').forEach(b=>b.onclick=()=>{setMode('explore');select(b.dataset.look)})}

/* chrome */
function setMode(m){mode=m;q=null;jr=null;clearFx();$('ask').hidden=$('score').hidden=$('pick').hidden=true;$('card').hidden=false;tSplit=0;size();for(const k of['explore','signals','quiz'])$('tab-'+k).setAttribute('aria-selected',k===m);
 $('names').hidden=m!=='explore';if(m!=='explore')names(false);if(m==='explore'){setGlass(false);select(null)}else if(m==='signals')journeys();else quizHome()}
for(const k of['explore','signals','quiz'])$('tab-'+k).onclick=()=>setMode(k);
$('inside').onclick=()=>{setGlass(!tGlass);if(sel&&!tGlass&&byId[sel].deep)select(null)};
$('apart').oninput=e=>{const was=tApart;tApart=e.target.value/100;tSplit=0;idle=0;if(was<.01&&tApart>=.01)look(...VIEWS[Math.sin(view.yaw)>0?'right':'left']);if(!sel)plain()};
$('views').onclick=e=>{const v=e.target.dataset.v;if(v)setView(v)};
const LAB=R.map(r=>{const b=document.createElement('b');b.textContent=r.name;b.style.opacity=0;$('labels').append(b);return b});
let HW=[];const widths=()=>{HW=LAB.map(b=>b.offsetWidth/2)};widths();document.fonts&&document.fonts.ready.then(widths);   // half widths, to keep names on screen
function names(v){showNames=v;$('names').setAttribute('aria-pressed',v);if(v&&!sel){paintAll();if(!tSplit&&!tGlass)look(...VIEWS[Math.sin(view.yaw)>0?'right':'left'])}else if(!v&&!sel)plain()}
$('names').onclick=()=>names(!showNames);
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(byId[h]){if(mode!=='explore')setMode('explore');select(h)}});

/* frame */
const tmp=new V3,tmp2=new V3;let last=0,off=[];
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000||.016);last=now;tick(dt);gl.render(scene,cam)}
function tick(dt){const e=calm?1:1-Math.exp(-dt*7),es=calm?1:1-Math.exp(-dt*5);U.time.value+=dt;idle+=dt;
 if(ptr.size===0){view.tyaw+=view.vy;view.vy*=Math.exp(-dt*5);if(idle>14&&!q&&!calm&&!sel)view.tyaw+=dt*.12}
 view.yaw+=(view.tyaw-view.yaw)*(calm?1:1-Math.exp(-dt*9));view.pitch+=(view.tpitch-view.pitch)*(calm?1:1-Math.exp(-dt*9));
 glass+=(tGlass-glass)*es;apart+=(tApart-apart)*es;split+=(tSplit-split)*es;if(Math.abs(tGlass-glass)<.004)glass=tGlass;
 const d=fit()*zoom*(1+apart*.62);view.dist+=(d-view.dist)*es;const cp=Math.cos(view.pitch);
 cam.position.set(Math.sin(view.yaw)*cp,Math.sin(view.pitch),Math.cos(view.yaw)*cp*-1).multiplyScalar(view.dist);cam.position.z*=-1;cam.position.z=-Math.cos(view.yaw)*cp*view.dist;cam.lookAt(0,-2,0);
 const D=tex.image.data;for(let i=0;i<N;i++){const s=st[i];if(!cent[i])continue;const o=off[i]||(off[i]=dirOf(i));s.k+=(s.tk-s.k)*e;s.c.lerp(s.tc,s.k<.05?1:e);
  const h=Math.sign(cent[i].x)<0&&!['cerebellum','brainstem','callosum'].includes(PARTS[i%32]);           // "middle" view hides the near half
  const gone=split*(cent[i].x>0&&i>=32?1:0);D[i*4]=o.x*apart+gone*150;D[i*4+1]=o.y*apart;D[i*4+2]=o.z*apart;D[i*4+3]=1-clamp(gone*1.6-.3,0,1);
  if(apart>.01){const w=clamp(apart*6,0,1),y=Math.sin(view.yaw);if(['wall','cingulate','insula'].includes(PARTS[i%32]))D[i*4+3]*=1-w;else if(!INNER.includes(PARTS[i%32])&&!['cerebellum','brainstem'].includes(PARTS[i%32]))D[i*4+3]*=1-w*clamp((y*Math.sign(cent[i].x)*-1-.45)*5,0,1)}   // from the side, only the near half shows
  // the small inner parts show only through glass, and these two only while they are lit
  if(DEEP.includes(PARTS[i%32]))D[i*4+3]*=i%32===7||i%32===8?Math.min(glass,s.k):glass;
  const j=(N+i)*4;D[j]=s.c.r;D[j+1]=s.c.g;D[j+2]=s.c.b;D[j+3]=s.k*(jr?.85+.15*Math.sin(U.time.value*5):1)}
 tex.needsUpdate=true;U.glass.value=glass;U.open.value=Math.max(apart*1.4>1?1:apart*1.4,split);U.mid.value=split>.5?1:0;hush.value+=((tGlass&&st.some(s=>s.tk)?1:0)-hush.value)*e;
 const g=glass>.001;cortex.material=g?veil:solid;cortexPre.visible=g;cuts.visible=glass<.5&&(apart>.002||split>.002);fx.visible=true;
 for(const p of run){p.t+=dt/p.dur;const h=Math.min(1,p.t);p.m.material.uniforms.h.value=h;p.c.getPoint(h,p.s.position);const f=p.old?0:1;p.m.material.uniforms.a.value+=((p.old?.35:1)-p.m.material.uniforms.a.value)*e;p.s.material.opacity+=(f-p.s.material.opacity)*e;p.s.scale.setScalar(13+2.5*Math.sin(U.time.value*9))}
 if(jr){jt+=dt;const live=run.filter(p=>!p.old);if(live.length&&live.every(p=>p.t>.82)){const s=jr.steps[js];if(!run.lit||run.lit!==js+jr.id){run.lit=js+jr.id;const left=!['thalamus','occipital','parietal','cerebellum'].some(x=>s.lit.includes(x));light(s.lit,'#4b86f0',left&&jr.id!=='x'?i=>i<32||(jr.id==='read'&&js===4):null)}}}
 if(hoverAt&&ptr.size===0&&mode==='explore'&&(hoverN=(hoverN+1)%6)===0){const p=pickAt(...hoverAt);hover=p&&HOME[p];canvas.style.cursor=hover?'pointer':''}
 const put=[];cam.updateMatrixWorld();for(let i=0;i<R.length;i++){const r=R[i],b=LAB[i];let o=0;if(showNames&&(!r.deep||glass>.5)&&(r.deep||glass<.5||true)){const side=Math.sin(view.yaw)<0?0:32,p0=PARTS.indexOf(r.id==='parietal-lobe'?'parietal':r.id==='frontal-lobe'?'premotor':r.parts[0]),k=cent[p0+side]?p0+side:p0;tmp.copy(!r.deep&&anchor[r.id+side]?anchor[r.id+side].v:cent[k]);const dd=D[k*4],de=D[k*4+1],df=D[k*4+2];tmp.x+=dd;tmp.y+=de;tmp.z+=df;tmp.sub(CENTER);const nrm=tmp.clone().normalize().dot(tmp2.copy(cam.position).normalize());tmp.project(cam);o=(r.deep||nrm>-.05||apart>.4)?1:0;if(o)put.push([clamp((tmp.x*.5+.5)*W,HW[i]+6,W-HW[i]-6),(-tmp.y*.5+.5)*H,i])}b.style.opacity=o}
 // names that would cover each other move down a little
 put.sort((a,b)=>a[1]-b[1]);for(let i=0;i<put.length;i++){const p=put[i];for(let j=0;j<i;j++){const q=put[j];if(Math.abs(p[0]-q[0])<HW[p[2]]+HW[q[2]]+4&&Math.abs(p[1]-q[1])<28)p[1]=Math.min(p[1]+18,q[1]+28)}LAB[p[2]].style.transform=`translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-50%)`}
}
let hoverN=0;scene.background=null;
scene.background=new THREE.Color(0x000000);
window.NP={view,tick,render:()=>gl.render(scene,cam),pickAt,setMode,select,startJourney,step,setGlass,setView,names,startQuiz:k=>{setMode('quiz');startQuiz(k)},quiz:()=>q,nextQ,answerTap,apart:v=>{tApart=v},ff:(s)=>{for(let i=0;i<s*30;i++)tick(1/30);gl.render(scene,cam)}};
loadGeometry().then(()=>{size();const h=location.hash.slice(1);setMode('explore');if(byId[h])select(h);tick(0);view.dist=fit();$('load').style.opacity=0;setTimeout(()=>$('load').hidden=true,500);NP.ready=1;if(!window.NOLOOP)requestAnimationFrame(frame)}).catch(e=>{$('load').querySelector('span').textContent=typeof DecompressionStream==='undefined'?'This browser is too old for the 3D brain. Try updating it.':'The brain did not load. Refresh to try again.'});
}
