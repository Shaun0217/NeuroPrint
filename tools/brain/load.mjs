import {createRequire} from 'module';const require=createRequire(import.meta.url);
export {require};
const {NodeIO}=require('@gltf-transform/core'),{ALL_EXTENSIONS}=require('@gltf-transform/extensions');
let draco;try{draco=require('draco3dgltf')}catch{}
export async function load(f){const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);if(draco)io.registerDependencies({'draco3d.decoder':await draco.createDecoderModule()});const d=await io.read(f);const out=[];
 for(const n of d.getRoot().listNodes()){const m=n.getMesh();if(!m)continue;const W=n.getWorldMatrix();for(const p of m.listPrimitives()){const P=p.getAttribute('POSITION').getArray(),N=p.getAttribute('NORMAL')?.getArray(),I=p.getIndices()?.getArray(),q=new Float32Array(P.length),nn=N&&new Float32Array(P.length);
  for(let i=0;i<P.length;i+=3)for(let r=0;r<3;r++){q[i+r]=W[r]*P[i]+W[4+r]*P[i+1]+W[8+r]*P[i+2]+W[12+r];if(N)nn[i+r]=W[r]*N[i]+W[4+r]*N[i+1]+W[8+r]*N[i+2]}
  out.push({p:q,n:nn,i:I?Uint32Array.from(I):Uint32Array.from({length:q.length/3},(_,k)=>k),name:n.getName()})}}return out}
