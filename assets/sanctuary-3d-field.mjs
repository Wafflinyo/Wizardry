import * as T from 'three';
// These axes enclose the projected eight-slot layout, including the slot radii.
export const FIELD_RX=8.6,FIELD_RZ=8.6,FIELD_Z=4.7;
export function insideField(x,z,center,pad=0){return ((x-center.x)/(FIELD_RX+pad))**2+((z-center.z-FIELD_Z)/(FIELD_RZ+pad))**2<=1}
export function createFieldRing(parent,center){const root=new T.Group();root.position.set(center.x,.19,center.z+FIELD_Z);parent.add(root);
 for(const [inner,outer,color,opacity] of [[.965,1,0xe5c58c,.85],[.935,.965,0xcda35f,.16],[.997,1.013,0xf8dfae,.16]]){const m=new T.Mesh(new T.RingGeometry(inner,outer,112),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));m.rotation.x=-Math.PI/2;m.scale.set(FIELD_RX,FIELD_RZ,1);m.renderOrder=4;m.userData.baseOpacity=opacity;root.add(m)}
 return root}
export function ringFade(ring,amount){if(ring)ring.traverse(n=>{if(n.isMesh)n.material.opacity=n.userData.baseOpacity*amount})}
// Only objects close enough to an encounter need individual batches. All distant
// woodland remains combined into the ordinary low-draw-call scenery batches.
export function fieldProp(parent,x,z){const g=new T.Group();g.userData.fieldProp=true;g.userData.fieldX=x;g.userData.fieldZ=z;parent.add(g);return g}
export function sceneClearer(root,grassUniforms,loot){
 let selected=[],center=null;
 function finish(){for(const item of selected){item.root.visible=item.visible;for(const m of item.meshes){m.mesh.material=m.original;for(const c of m.clones)c.dispose()}}selected=[];center=null;grassUniforms.fade.value=0}
 function begin(at,camera=null,slots=[]){finish();center=at.clone();grassUniforms.center.value.set(at.x,at.z+FIELD_Z);root.updateMatrixWorld(true);
  camera?.updateMatrixWorld(true);const targets=slots.map(v=>{const floor=v.clone().project(camera),head=v.clone().add(new T.Vector3(0,2.6,0)).project(camera);return {x:floor.x,y0:floor.y-.08,y1:head.y+.08}});const projectsOverSlot=b=>{if(!camera)return false;let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const q=new T.Vector3(x,y,z).project(camera);x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y)}return targets.some(t=>x1>=t.x-.105&&x0<=t.x+.105&&y1>=t.y0&&y0<=t.y1)};
  const candidates=[];root.traverse(n=>{if(n.userData.fieldProp)candidates.push(n)});
  for(const g of candidates){const bounds=new T.Box3().setFromObject(g);if(bounds.isEmpty())continue;const x=T.MathUtils.clamp(at.x,bounds.min.x,bounds.max.x),z=T.MathUtils.clamp(at.z+FIELD_Z,bounds.min.z,bounds.max.z);if(!insideField(x,z,at,.05)&&!projectsOverSlot(bounds))continue;
   const item={root:g,visible:g.visible,meshes:[]};g.traverse(n=>{if(!n.isMesh)return;const original=n.material,clones=(Array.isArray(original)?original:[original]).map(m=>{const c=m.clone();c.transparent=true;c.depthWrite=false;return c});item.meshes.push({mesh:n,original,clones,opacity:clones.map(m=>m.opacity)});n.material=Array.isArray(original)?clones:clones[0]});selected.push(item)
  }
 }
 function fade(amount){const alpha=1-T.MathUtils.clamp(amount,0,1);grassUniforms.fade.value=1-alpha;for(const item of selected){item.root.visible=item.visible&&alpha>.005;for(const m of item.meshes)for(let i=0;i<m.clones.length;i++)m.clones[i].opacity=m.opacity[i]*alpha}}
 function contains(x,z){return center&&insideField(x,z,center)}
 return {begin,fade,finish,contains};
}
export function fieldGrassMaterial(uniforms){const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1,flatShading:true});
 m.onBeforeCompile=s=>{s.uniforms.fieldCenter=uniforms.center;s.uniforms.fieldFade=uniforms.fade;s.vertexShader='varying vec2 vFieldGround;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFieldGround=(modelMatrix*vec4(position,1.0)).xz;');s.fragmentShader='varying vec2 vFieldGround; uniform vec2 fieldCenter; uniform float fieldFade;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nvec2 fieldP=(vFieldGround-fieldCenter)/vec2(8.6,8.6); float fieldInside=1.0-smoothstep(0.94,1.02,length(fieldP)); float fieldNoise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715)))); if(fieldNoise<fieldInside*fieldFade) discard;')};m.customProgramCacheKey=()=> 'wizardry-field-grass-v1';return m}
