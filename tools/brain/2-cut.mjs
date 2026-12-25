// node 2-cut.mjs R|L|H : slice one sealed surface into solid regions
import fs from 'fs';import {require} from './load.mjs';
const THREE=await import('three');const {MeshBVH}=await import('three-mesh-bvh');
const name=process.argv[2],h=+(process.argv[3]||1),{n,t,L}=JSON.parse(fs.readFileSync(`comp-${name}.json`)),raw=fs.readFileSync(`comp-${name}.bin`),ab=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length);
const P=new Float32Array(ab,0,n*3),I=new Uint32Array(ab,n*12,t*3),F=L.map((_,r)=>new Float32Array(ab,n*12+t*12+r*n*4,n)),R=L.length;let T0=Date.now();const lap=m=>{console.log(name,m,((Date.now()-T0)/1000).toFixed(1)+'s')};
const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P.slice(),3));geo.setIndex(new THREE.BufferAttribute(I.slice(),1));const bvh=new MeshBVH(geo,{indirect:true});
const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<n*3;i++){lo[i%3]=Math.min(lo[i%3],P[i]);hi[i%3]=Math.max(hi[i%3],P[i])}
const O=lo.map(x=>x-2.37*h),N=hi.map((x,k)=>Math.ceil((x-O[k])/h)+3),X=N[0],Y=N[1],Z=N[2],M=X*Y*Z,at=(x,y,z)=>x+X*(y+Y*z);
// inside test: crossings along each axis, two votes out of three
const votes=new Uint8Array(M);for(let ax=0;ax<3;ax++){const a=(ax+1)%3,b=(ax+2)%3,cols=new Map();for(let q=0;q<t;q++){const v=[0,1,2].map(j=>I[q*3+j]*3),A=v.map(i=>(P[i+a]-O[a])/h),B=v.map(i=>(P[i+b]-O[b])/h),C=v.map(i=>(P[i+ax]-O[ax])/h);const D=(A[1]-A[0])*(B[2]-B[0])-(A[2]-A[0])*(B[1]-B[0]);if(Math.abs(D)<1e-12)continue;
  for(let i=Math.ceil(Math.min(...A));i<=Math.max(...A);i++)for(let j=Math.ceil(Math.min(...B));j<=Math.max(...B);j++){const u=((i-A[0])*(B[2]-B[0])-(A[2]-A[0])*(j-B[0]))/D,w=((A[1]-A[0])*(j-B[0])-(i-A[0])*(B[1]-B[0]))/D;if(u<0||w<0||u+w>1)continue;const k=i*4096+j;(cols.get(k)||cols.set(k,[]).get(k)).push(C[0]+u*(C[1]-C[0])+w*(C[2]-C[0]))}}
 for(const [k,c] of cols){c.sort((x,y)=>x-y);const e=[0,0,0];e[a]=k>>12;e[b]=k&4095;for(let s=0;s+1<c.length;s+=2)for(let q=Math.ceil(c[s]);q<c[s+1];q++){e[ax]=q;votes[at(...e)]++}}}
const ins=new Uint8Array(M);let vol=0;for(let i=0;i<M;i++)if(votes[i]>1){ins[i]=1;vol++}lap(`inside ${vol} cells = ${(vol*h**3/1000).toFixed(0)} ml, split votes ${votes.reduce((s,v)=>s+(v==1||v==2),0)}`);
// distance and field at the skin
const S=new Float32Array(M).fill(1e3),f=F.map(()=>new Float32Array(M)),fix=new Uint8Array(M),near=new Uint8Array(M);for(let i=0;i<M;i++)if(!ins[i])S[i]=-1e3;
const st=[1,X,X*Y];for(let z=2;z<Z-2;z++)for(let y=2;y<Y-2;y++)for(let x=2;x<X-2;x++){const i=at(x,y,z);let e=0;for(const d of st)if(ins[i]!=ins[i-d]||ins[i]!=ins[i+d])e=1;if(e){near[i]=1;for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)near[i+a+b*X+c*X*Y]=1}}
const q=new THREE.Vector3(),hit={},va=new THREE.Vector3(),vb=new THREE.Vector3(),vc=new THREE.Vector3(),bc=new THREE.Vector3();
for(let z=0;z<Z;z++)for(let y=0;y<Y;y++)for(let x=0;x<X;x++){const i=at(x,y,z);if(!near[i])continue;q.set(O[0]+x*h,O[1]+y*h,O[2]+z*h);bvh.closestPointToPoint(q,hit);S[i]=ins[i]?hit.distance:-hit.distance;if(ins[i]&&hit.distance<h*1.05){const k=hit.faceIndex*3,[a,b,c]=[I[k],I[k+1],I[k+2]];va.fromArray(P,a*3);vb.fromArray(P,b*3);vc.fromArray(P,c*3);THREE.Triangle.getBarycoord(hit.point,va,vb,vc,bc);for(let r=0;r<R;r++)f[r][i]=F[r][a]*bc.x+F[r][b]*bc.y+F[r][c]*bc.z;fix[i]=1}}
lap('skin');
// inside: each region's field relaxes smoothly from the skin inwards (Laplace), so borders continue naturally into the tissue
const free=[];for(let i=0;i<M;i++)if(ins[i]&&!fix[i])free.push(i);{ // start from nearest skin value by flood
 let fr=[];for(let i=0;i<M;i++)if(fix[i])fr.push(i);const done=fix.slice();while(fr.length){const nx=[];for(const i of fr)for(const d of st)for(const j of [i-d,i+d])if(ins[j]&&!done[j]){done[j]=1;for(let r=0;r<R;r++)f[r][j]=f[r][i];nx.push(j)}fr=nx}}
const FR=Int32Array.from(free),D3=X*Y;for(let r=0;r<R;r++){const g=f[r];for(let s=0;s<140;s++){const w=s<8?1:1.88;for(let c=0;c<2;c++)for(let k=0;k<FR.length;k++){const i=FR[k];if(((i%X)+((i/X|0)%Y)+(i/D3|0)&1)!=c)continue;let u=0,m=0;if(ins[i-1]){u+=g[i-1];m++}if(ins[i+1]){u+=g[i+1];m++}if(ins[i-X]){u+=g[i-X];m++}if(ins[i+X]){u+=g[i+X];m++}if(ins[i-D3]){u+=g[i-D3];m++}if(ins[i+D3]){u+=g[i+D3];m++}g[i]+=w*(u/m-g[i])}}}
lap('interior');
// walls: march tetrahedra on field_r - best other, clipped to the inside
const TET=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]],CO=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
const walls=L.map(()=>({p:[],d:[]}));const clip=(poly,k)=>{const o=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],A=a[k]>=0,B=b[k]>=0;if(A)o.push(a);if(A!=B){const u=a[k]/(a[k]-b[k]);o.push(a.map((v,j)=>v+(b[j]-v)*u))}}return o};
for(let z=1;z<Z-2;z++)for(let y=1;y<Y-2;y++)for(let x=1;x<X-2;x++){const id=CO.map(c=>at(x+c[0],y+c[1],z+c[2]));let any=0;for(const i of id)any+=ins[i];if(!any)continue;
 const v=id.map((i,c)=>{const o=[];for(let r=0;r<R;r++){if(ins[i])o.push(f[r][i]);else{let s=0,m=0;for(const j of id)if(ins[j]){s+=f[r][j];m++}o.push(s/m)}}return o});const arg=v.map(o=>o.indexOf(Math.max(...o)));if(arg.every(a=>a==arg[0]))continue;
 for(const r of new Set(arg)){const g=v.map(o=>{let m=-1e9;for(let k=0;k<R;k++)if(k!=r&&o[k]>m)m=o[k];return o[r]-m||1e-7});
  for(const T of TET){const pos=T.filter(c=>g[c]>0),neg=T.filter(c=>g[c]<=0);if(!pos.length||!neg.length)continue;const E=(a,b)=>{const u=g[a]/(g[a]-g[b]),A=CO[a],B=CO[b],w=k=>A[k]+(B[k]-A[k])*u;return [x+w(0),y+w(1),z+w(2),Math.max(-9,Math.min(9,S[id[a]]))+(Math.max(-9,Math.min(9,S[id[b]]))-Math.max(-9,Math.min(9,S[id[a]])))*u+.12]};
   let poly;if(pos.length==1)poly=neg.map(b=>E(pos[0],b));else if(neg.length==1)poly=pos.map(a=>E(a,neg[0]));else poly=[E(pos[0],neg[0]),E(pos[0],neg[1]),E(pos[1],neg[1]),E(pos[1],neg[0])];
   poly=clip(poly,3);if(poly.length<3)continue;const pc=[0,1,2].map(k=>pos.reduce((s,c)=>s+CO[c][k],0)/pos.length-neg.reduce((s,c)=>s+CO[c][k],0)/neg.length);
   for(let k=1;k+1<poly.length;k++){let [a,b,c]=[poly[0],poly[k],poly[k+1]];const e=[0,1,2].map(j=>b[j]-a[j]),g2=[0,1,2].map(j=>c[j]-a[j]),nn=[e[1]*g2[2]-e[2]*g2[1],e[2]*g2[0]-e[0]*g2[2],e[0]*g2[1]-e[1]*g2[0]];if(nn[0]*pc[0]+nn[1]*pc[1]+nn[2]*pc[2]>0)[b,c]=[c,b]; // faces point out of the region
    for(const w of [a,b,c])walls[r].p.push(O[0]+w[0]*h,O[1]+w[1]*h,O[2]+w[2]*h)}}}}
lap('walls');
// weld walls, drop crumbs, relax, depth below the skin
const out={};walls.forEach((w,r)=>{const m=new Map(),p=[],ix=[];for(let i=0;i<w.p.length;i+=3){const k=Math.round(w.p[i]*40)+','+Math.round(w.p[i+1]*40)+','+Math.round(w.p[i+2]*40);let v=m.get(k);if(v===undefined){v=p.length/3;m.set(k,v);p.push(w.p[i],w.p[i+1],w.p[i+2])}ix.push(v)}
 let J=[];for(let i=0;i<ix.length;i+=3)if(ix[i]!=ix[i+1]&&ix[i+1]!=ix[i+2]&&ix[i]!=ix[i+2])J.push(ix[i],ix[i+1],ix[i+2]);const pa=Int32Array.from({length:p.length/3},(_,i)=>i),fi=x=>{while(pa[x]!=x)x=pa[x]=pa[pa[x]];return x};for(let i=0;i<J.length;i+=3){pa[fi(J[i])]=fi(J[i+1]);pa[fi(J[i+1])]=fi(J[i+2])}const c=new Map();for(let i=0;i<J.length;i+=3){const q=fi(J[i]);c.set(q,(c.get(q)||0)+1)}J=J.filter((v,i)=>c.get(fi(J[i-i%3]))>160);
 const ed=new Map();for(let i=0;i<J.length;i+=3)for(let j=0;j<3;j++){const a=J[i+j],b=J[i+(j+1)%3],k=a<b?a*1e7+b:b*1e7+a;ed.set(k,(ed.get(k)||0)+1)}const rim=new Uint8Array(p.length/3),nb=Array.from({length:p.length/3},()=>[]);for(const [k,e] of ed){const a=Math.floor(k/1e7),b=k%1e7;nb[a].push(b);nb[b].push(a);if(e==1)rim[a]=rim[b]=1}
 let P2=Float32Array.from(p);for(let s=0;s<14;s++){const o=P2.slice();for(let i=0;i<nb.length;i++)if(!rim[i]&&nb[i].length)for(let k=0;k<3;k++){let a=0;for(const j of nb[i])a+=P2[j*3+k];o[i*3+k]=P2[i*3+k]*.45+.55*a/nb[i].length}P2=o}
 const dep=new Float32Array(P2.length/3);const used=new Set(J);for(const i of used){q.fromArray(P2,i*3);dep[i]=bvh.closestPointToPoint(q,hit).distance}
 out[L[r]]={p:Array.from(P2,x=>+x.toFixed(3)),i:J,d:Array.from(dep,x=>+x.toFixed(2))};console.log(name,'region',L[r],'wall tris',J.length/3,'bits kept',[...c.values()].filter(x=>x>160).length,'of',c.size,'rim',rim.reduce((a,b)=>a+b,0))});
// skin: cut every triangle exactly along the borders
const skin=L.map(()=>[]);for(let q=0;q<t;q++){const v=[0,1,2].map(j=>I[q*3+j]);const ls=new Set();const w=v.map(i=>F.map(g=>g[i]));for(const o of w)ls.add(o.indexOf(Math.max(...o)));if(ls.size==1){skin[[...ls][0]].push(...v.flatMap(i=>[P[i*3],P[i*3+1],P[i*3+2]]));continue}
 for(let r=0;r<R;r++){let poly=v.map((i,j)=>[P[i*3],P[i*3+1],P[i*3+2],...w[j]]);if(!poly.some(o=>o[3+r]>0))continue;for(let k=0;k<R&&poly.length>2;k++)if(k!=r){poly=poly.map(o=>[...o.slice(0,3+R),o[3+r]-o[3+k]+(r<k?1e-9:0)]);poly=clip(poly,3+R)}for(let k=1;k+1<poly.length;k++)for(const o of [poly[0],poly[k],poly[k+1]])skin[r].push(o[0],o[1],o[2])}}
skin.forEach((s,r)=>{out[L[r]].skin=s.map(x=>+x.toFixed(3));console.log(name,'region',L[r],'skin tris',s.length/9)});
fs.writeFileSync(`cut-${name}.json`,JSON.stringify(out));lap('done');
