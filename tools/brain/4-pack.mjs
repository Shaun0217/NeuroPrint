// move the cut brain into the site's space, add the small inner parts, write the three files the site loads
import fs from 'fs';import zlib from 'zlib';import {require} from './load.mjs';
const {MeshoptSimplifier:MS,MeshoptEncoder:ME}=await import(require.resolve('meshoptimizer'));await MS.ready;await ME.ready;
const SITE=new URL('../..',import.meta.url).pathname.replace(/\/$/,''),b=JSON.parse(fs.readFileSync('built.json')),PARTS=b.parts,LIFT=-17,SC=250;
const V={p:[],n:[],a1:[],a2:[],id:[]};const n0=b.id.length;
for(let i=0;i<n0;i++){V.p.push(b.p[i*3],b.p[i*3+1]+LIFT,b.p[i*3+2]);V.n.push(b.n[i*3],b.n[i*3+1],b.n[i*3+2]);
 if(b.wall[i]){V.a1.push(Math.min(1,b.dep[i]/12));V.a2.push(b.a2[i])}else{V.a1.push(b.a1[i]);V.a2.push(b.a2[i])}V.id.push(b.id[i])}
const skin={},wall=[];for(const k in b.ix){skin[k]=[];for(let i=0;i<b.ix[k].length;i+=3){const t=b.ix[k].slice(i,i+3);(b.wall[t[0]]?wall:skin[k]).push(...t)}}
// inner parts from the averaged scan, squeezed to this brain's proportions
const inner=[];{const m=JSON.parse(fs.readFileSync(new URL('inner-parts.json',import.meta.url))),raw=zlib.gunzipSync(Buffer.from(m.gz,'base64')),ab=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),n=m.verts,q=new Int16Array(ab,0,n*3),nn=new Int8Array(ab,n*6,n*3),a1=new Uint8Array(ab,n*9,n),a2=new Uint8Array(ab,n*10,n),id=new Uint8Array(ab,n*11,n),ix=new Uint32Array(ab.slice(n*12)),want=new Set(['cingulate','insula','accumbens','amygdala','caudate','hippocampus','pallidum','putamen','thalamus'].map(p=>PARTS.indexOf(p))),rm=new Map();
 if(m.parts.join()!==PARTS.join())throw Error('parts differ');
 for(let i=0;i<ix.length;i+=3){if(!want.has(id[ix[i]]%32))continue;for(let j=0;j<3;j++){const v=ix[i+j];if(!rm.has(v)){rm.set(v,V.id.length);V.p.push(q[v*3]/m.scale,q[v*3+1]/m.scale*.87+5,q[v*3+2]/m.scale*1.05-1.4);const w=[nn[v*3],nn[v*3+1]/.87,nn[v*3+2]/1.05],l=Math.hypot(...w)||1;V.n.push(w[0]/l,w[1]/l,w[2]/l);V.a1.push(a1[v]/255);V.a2.push(a2[v]/255);V.id.push(id[v])}inner.push(rm.get(v))}}}
const N=V.id.length,q=Int16Array.from(V.p,x=>Math.round(x*SC)),nn=Int8Array.from(V.n,x=>Math.round(x*42)*3),a1=Uint8Array.from(V.a1,x=>Math.min(255,Math.round(x*64)*4)),a2=Uint8Array.from(V.a2,x=>Math.min(255,Math.round(x*64)*4)),id=Uint8Array.from(V.id);
const pos=Float32Array.from(V.p),attr=new Float32Array(N*4);for(let i=0;i<N;i++){attr[i*4]=V.n[i*3];attr[i*4+1]=V.n[i*3+1];attr[i*4+2]=V.n[i*3+2];attr[i*4+3]=V.a1[i]}
const simp=(name,ix,keep,mm,flags=['LockBorder'],w=[.35,.35,.35,.25])=>{if(keep>=1)return Uint32Array.from(ix);const s=MS.getScale(pos,3);const [r,e]=MS.simplifyWithAttributes(Uint32Array.from(ix),pos,3,attr,4,w,null,Math.floor(ix.length*keep/3)*3,mm/s,flags);console.log('  ',name,ix.length/3,'->',r.length/3,'worst',(e*s).toFixed(2)+'mm');return r};
const order=ix=>{const map=new Map();let k=0;const loc=new Uint32Array(ix.length);for(let i=0;i<ix.length;i++){let v=map.get(ix[i]);if(v===undefined){v=k++;map.set(ix[i],v)}loc[i]=v}const inv=new Uint32Array(k);for(const[a,c]of map)inv[c]=a;const[remap,uniq]=ME.reorderMesh(loc,true,true),back=new Uint32Array(uniq);remap.forEach((v,o)=>{if(v!==0xffffffff)back[v]=inv[o]});return loc.map(v=>back[v])};
const zz=v=>(v<<1)^(v>>31);
function write(file,groups,Q,meta={}){groups=groups.map(order);const rm=new Map(),ord=[];for(const g of groups)for(const v of g)if(!rm.has(v)){rm.set(v,ord.length);ord.push(v)}const n=ord.length,S=[];
 for(let k=0;k<3;k++){const lo=new Uint8Array(n),hi=new Uint8Array(n);let p=0;for(let i=0;i<n;i++){const v=Math.round(q[ord[i]*3+k]/Q),d=zz(v-p);p=v;lo[i]=d&255;hi[i]=d>>8}S.push(lo,hi)}
 for(let k=0;k<3;k++){const o=new Uint8Array(n);let p=0;for(let i=0;i<n;i++){const v=nn[ord[i]*3+k];o[i]=(v-p)&255;p=v}S.push(o)}
 for(const a of[a1,a2,id]){const o=new Uint8Array(n);let p=0;for(let i=0;i<n;i++){o[i]=(a[ord[i]]-p)&255;p=a[ord[i]]}S.push(o)}
 const by=[];let hw=0;for(const g of groups)for(const v0 of g){const v=rm.get(v0);let d=hw-v;if(v===hw)hw++;while(d>127){by.push(d&127|128);d>>>=7}by.push(d)}S.push(Uint8Array.from(by));
 const t=groups.map(g=>g.length/3),head=JSON.stringify({scale:SC/Q,parts:PARTS,cortexTris:t[0],...meta,meshes:[{v:n,t,ib:by.length}]}),h=Buffer.alloc(4);h.writeUInt32LE(Buffer.byteLength(head));const z=zlib.gzipSync(Buffer.concat([h,Buffer.from(head),...S.map(x=>Buffer.from(x))]),{level:9});fs.writeFileSync(SITE+'/'+file,z);console.log(file,n,'points',t.join('+'),'triangles',(z.length/1024).toFixed(0)+' KB')}
const pick=f=>Object.keys(skin).filter(k=>f(k%32)).flatMap(k=>skin[k]),cortex=pick(p=>p<10),deep=pick(p=>p>=10);
const level=(c,d,w,mm)=>[simp('cortex',cortex,c,mm),simp('deep',deep,d,mm),simp('cut faces',wall,w,mm*2)];
{const[c,d,w]=level(.46,.55,.35,.35);write('brain-explorer/brain.bin',[c,Uint32Array.from([...d,...simp('inner parts',inner,.45,.6)]),w],4)}
{const[c,d,w]=level(.26,.34,.2,.6);write('film/brain.bin',[c,d,w],5)}
{const c=simp('crowd cortex',pick(p=>p<7),.05,6,['Prune'],[1,1,1,.6]),d=simp('crowd deep',pick(p=>p==10||p==11),.05,6,['Prune'],[.8,.8,.8,.4]);write('film/crowd.bin',[c,d],10)}
