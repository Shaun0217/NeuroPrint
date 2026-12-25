// load the original, weld it, carry the region map over, smooth the borders
import {load} from './load.mjs';import fs from 'fs';
const HI=await load(process.argv[2]),LO=await load(new URL('../../brain_model.glb',import.meta.url).pathname);
// region codes for the web copy
const [codes,runs]=fs.readFileSync(new URL('../../brain_regions.txt',import.meta.url),'utf8').split('\n');
const lp=[],lr=[];let k=0;for(const m of LO)for(let i=0;i<m.p.length/3;i++,k++){let c=codes.charCodeAt(k);c-=c>92?36:35;lr.push(c>>3);lp.push(m.p[i*3],m.p[i*3+1],m.p[i*3+2])}
const part=[];for(const r of runs.trim().split(' ')){const n=parseInt(r.slice(1),16);for(let i=0;i<n;i++)part.push(r[0])}
console.log('codes',codes.length,'verts',k);{let ok=0,n=0;for(let i=0;i<k;i++){if(part[i]=='R'){n++;ok+=lp[i*3]>-1.5}if(part[i]=='L'){n++;ok+=lp[i*3]<3.5}}console.log('side check',ok/n)}
// weld
const map=new Map(),V=[],T=[],Nn=[];for(const m of HI){const id=new Uint32Array(m.p.length/3);for(let i=0;i<id.length;i++){const q=Math.round(m.p[i*3]*100)+','+Math.round(m.p[i*3+1]*100)+','+Math.round(m.p[i*3+2]*100);let v=map.get(q);if(v===undefined){v=V.length/3;map.set(q,v);V.push(m.p[i*3],m.p[i*3+1],m.p[i*3+2])}id[i]=v}for(const t of m.i)T.push(id[t])}
const nv=V.length/3,par=Int32Array.from({length:nv},(_,i)=>i),fi=x=>{while(par[x]!=x)x=par[x]=par[par[x]];return x};for(let t=0;t<T.length;t+=3){par[fi(T[t])]=fi(T[t+1]);par[fi(T[t+1])]=fi(T[t+2])}
const cnt=new Map();for(let t=0;t<T.length;t+=3){const r=fi(T[t]);cnt.set(r,(cnt.get(r)||0)+1)}const big=[...cnt].sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0]);
const comps=big.map(root=>{const rm=new Map(),p=[],ix=[];for(let t=0;t<T.length;t+=3)if(fi(T[t])==root)for(let j=0;j<3;j++){const v=T[t+j];if(!rm.has(v)){rm.set(v,p.length/3);p.push(V[v*3],V[v*3+1],V[v*3+2])}ix.push(rm.get(v))}return {p:Float32Array.from(p),i:Uint32Array.from(ix)}});
// names: R L H C by order (156k, 154k, 63k, 3k)
'RLHC'.split('').forEach((c,i)=>{comps[i].name=c;let x=0;for(let j=0;j<comps[i].p.length;j+=3)x+=comps[i].p[j];console.log(c,'verts',comps[i].p.length/3,'tris',comps[i].i.length/3,'mean x',(x/(comps[i].p.length/3)).toFixed(1))});
const G=3,key=(x,y,z)=>(Math.floor(x/G)+100)*1e6+(Math.floor(y/G)+100)*1e3+Math.floor(z/G)+100;
for(const c of comps){const cell=new Map();for(let i=0;i<k;i++)if(part[i]==c.name){const q=key(lp[i*3],lp[i*3+1],lp[i*3+2]);(cell.get(q)||cell.set(q,[]).get(q)).push(i)}
 const n=c.p.length/3,lab=new Uint8Array(n);let far=0;for(let i=0;i<n;i++){const [x,y,z]=[c.p[i*3],c.p[i*3+1],c.p[i*3+2]];let b=1e9,l=0;for(let a=-1;a<2;a++)for(let d=-1;d<2;d++)for(let e=-1;e<2;e++)for(const j of cell.get(key(x+a*G,y+d*G,z+e*G))||[]){const q=(lp[j*3]-x)**2+(lp[j*3+1]-y)**2+(lp[j*3+2]-z)**2;if(q<b){b=q;l=lr[j]}}far=Math.max(far,b);lab[i]=l}
 // neighbours
 const nb=Array.from({length:n},()=>new Set());for(let t=0;t<c.i.length;t+=3)for(let j=0;j<3;j++){const a=c.i[t+j],b=c.i[t+(j+1)%3];nb[a].add(b);nb[b].add(a)}
 const L=[...new Set(lab)].sort((a,b)=>a-b);let f=L.map(l=>Float32Array.from(lab,x=>x==l?1:0));
 for(let s=0;s<16;s++)f=f.map(g=>{const o=new Float32Array(n);for(let i=0;i<n;i++){let q=0;for(const j of nb[i])q+=g[j];o[i]=.4*g[i]+.6*q/nb[i].size}return o});
 // islands: any small patch joins what surrounds it
 const arg=i=>{let b=0;for(let r=1;r<L.length;r++)if(f[r][i]>f[b][i])b=r;return b};let moved=0;for(let pass=0;pass<3;pass++){const A=Uint8Array.from({length:n},(_,i)=>arg(i)),seen=new Uint8Array(n);const size=new Map();for(let i=0;i<n;i++)if(!seen[i]){const q=[i];seen[i]=1;const around={};for(let h=0;h<q.length;h++)for(const j of nb[q[h]]){if(A[j]==A[i]){if(!seen[j]){seen[j]=1;q.push(j)}}else around[A[j]]=(around[A[j]]||0)+1}
   (size.get(A[i])||size.set(A[i],[]).get(A[i])).push(q.length);if(q.length<900&&Object.keys(around).length){const to=+Object.entries(around).sort((a,b)=>b[1]-a[1])[0][0];for(const v of q){const t=f[to][v];f[to][v]=f[A[i]][v]+.01;f[A[i]][v]=t}moved+=q.length}}if(pass==2)console.log(c.name,'far',Math.sqrt(far).toFixed(2),L.map((l,r)=>l+':'+(size.get(r)||[]).join('/')).join('  '),'moved',moved)}
 fs.writeFileSync(`comp-${c.name}.bin`,Buffer.concat([Buffer.from(c.p.buffer),Buffer.from(c.i.buffer),...f.map(g=>Buffer.from(g.buffer))]));fs.writeFileSync(`comp-${c.name}.json`,JSON.stringify({n,t:c.i.length/3,L}))}
