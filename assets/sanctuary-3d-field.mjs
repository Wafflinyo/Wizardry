import * as T from 'three';
// These axes enclose the projected eight-slot layout, including the slot radii.
export const FIELD_CAMERA_X=24,FIELD_CAMERA_Y=42,FIELD_CAMERA_Z=60;
export const WORLD_CAMERA_YAW=Math.atan2(FIELD_CAMERA_X,FIELD_CAMERA_Z);
// Maintain the same projected slot locations at the lower viewing angle.
// Rescale the world-space depth of the boundary and clearing together.
const oldSin=33/Math.hypot(33,63),newSin=FIELD_CAMERA_Y/Math.hypot(FIELD_CAMERA_X,FIELD_CAMERA_Y,FIELD_CAMERA_Z);
const depthScale=oldSin/newSin;
export const FIELD_RX=8.6,FIELD_RZ=8.6*depthScale,FIELD_Z=4.7*depthScale;
function fieldLocal(x,z,center){const a=center.fieldYaw??WORLD_CAMERA_YAW,c=Math.cos(a),s=Math.sin(a),dx=x-center.x,dz=z-center.z;return [dx*c-dz*s,(dx*s+dz*c)/(center.fieldDepth||1)]}
export function insideField(x,z,center,pad=0){const [lx,lz]=fieldLocal(x,z,center);return (lx/(FIELD_RX+pad))**2+((lz-FIELD_Z)/(FIELD_RZ+pad))**2<=1}
function fieldOrigin(center){const a=center.fieldYaw??WORLD_CAMERA_YAW,d=FIELD_Z*(center.fieldDepth||1);return {x:center.x+Math.sin(a)*d,z:center.z+Math.cos(a)*d}}
// A ground decal, not a raised arena wall. The footprint remains exactly
// the same as insideField, while the visible mark looks weathered into soil.
export const FIELD_MARK_Y=.074;
function markNoise(i,salt=0){const v=Math.sin(i*127.1+salt*311.7)*43758.5453;return v-Math.floor(v)}
export function createFieldRing(parent,center){
 const root=new T.Group(),origin=fieldOrigin(center);root.position.set(origin.x,FIELD_MARK_Y,origin.z);root.rotation.y=center.fieldYaw??WORLD_CAMERA_YAW;root.scale.z=center.fieldDepth||1;parent.add(root);
 const n=320,vertices=[],colors=[],indices=[];
 // Feathered dark scuff, narrow ochre trace, and eroded outer shoulder.
 // Alpha is per-vertex so actual dirt texture, grass and stones show through.
 const bands=[[-.34,0x5b4830,0],[-.19,0x6a5334,.24],[-.10,0xa8834f,.42],[-.045,0xf0d7a3,.94],[.065,0xe0c089,.85],[.15,0x977247,.30],[.25,0x5b4830,0]];
 const palette=bands.map(b=>new T.Color(b[1]));
 for(let i=0;i<=n;i++){
  const k=i%n,a=k/n*Math.PI*2,cs=Math.cos(a),sn=Math.sin(a);
  const wobble=.045*Math.sin(a*19+.6)+.025*Math.sin(a*47)+.035*(markNoise(k,3)-.5);
  const wear=.72+.18*(.5+.5*Math.sin(a*13+1.7))+.10*markNoise(k,7);
  const gap=markNoise(Math.floor(k/3),9)<.15?.62:1;
  for(let j=0;j<bands.length;j++){
   const [off,,alpha]=bands[j],c=palette[j],r=off+wobble;
   vertices.push((FIELD_RX+r)*cs,0,(FIELD_RZ+r)*sn);
   const grain=.88+.12*markNoise(k,11+j);
   colors.push(c.r*grain,c.g*grain,c.b*grain,alpha*wear*(j===3||j===4?gap:1));
  }
 }
 for(let i=0;i<n;i++)for(let j=0;j<bands.length-1;j++){
  const a=i*bands.length+j,b=a+bands.length;indices.push(a,b,a+1,a+1,b,b+1);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));geo.setIndex(indices);geo.computeVertexNormals();
 const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:0,toneMapped:false,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 const mark=new T.Mesh(geo,material);mark.name='Weathered battlefield ground marking';mark.userData.baseOpacity=1;mark.renderOrder=4;root.add(mark);
 return root
}
export function ringFade(ring,amount){if(ring)ring.traverse(n=>{if(n.isMesh)n.material.opacity=n.userData.baseOpacity*amount})}
// Only objects close enough to an encounter need individual batches. All distant
// woodland remains combined into the ordinary low-draw-call scenery batches.
export function fieldProp(parent,x,z){const g=new T.Group();g.userData.fieldProp=true;g.userData.fieldX=x;g.userData.fieldZ=z;parent.add(g);return g}
export function sceneClearer(root,grassUniforms,loot){
 let selected=[],center=null;
 function finish(){for(const item of selected){item.root.visible=item.visible;for(const m of item.meshes){m.mesh.material=m.original;for(const c of m.clones)c.dispose()}}selected=[];center=null;grassUniforms.fade.value=0}
 function begin(at,camera=null,slots=[]){finish();center=at.clone();center.fieldYaw=at.fieldYaw;center.fieldDepth=at.fieldDepth;const origin=fieldOrigin(at);grassUniforms.center.value.set(origin.x,origin.z);root.updateMatrixWorld(true);
  camera?.updateMatrixWorld(true);const targets=slots.map(v=>{const floor=v.clone().project(camera),head=v.clone().add(new T.Vector3(0,2.6,0)).project(camera);return {x:floor.x,y0:floor.y-.08,y1:head.y+.08}});const projectsOverSlot=b=>{if(!camera)return false;let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const q=new T.Vector3(x,y,z).project(camera);x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y)}return targets.some(t=>x1>=t.x-.105&&x0<=t.x+.105&&y1>=t.y0&&y0<=t.y1)};
  const candidates=[];root.traverse(n=>{if(n.userData.fieldProp)candidates.push(n)});
  for(const g of candidates){const bounds=new T.Box3().setFromObject(g);if(bounds.isEmpty())continue;const x=T.MathUtils.clamp(origin.x,bounds.min.x,bounds.max.x),z=T.MathUtils.clamp(origin.z,bounds.min.z,bounds.max.z);if(!insideField(x,z,at,.05)&&!projectsOverSlot(bounds))continue;
   const item={root:g,visible:g.visible,meshes:[]};g.traverse(n=>{if(!n.isMesh)return;const original=n.material,clones=(Array.isArray(original)?original:[original]).map(m=>{const c=m.clone();c.transparent=true;c.depthWrite=false;return c});item.meshes.push({mesh:n,original,clones,opacity:clones.map(m=>m.opacity)});n.material=Array.isArray(original)?clones:clones[0]});selected.push(item)
  }
 }
 function fade(amount){const alpha=1-T.MathUtils.clamp(amount,0,1);grassUniforms.fade.value=1-alpha;for(const item of selected){item.root.visible=item.visible&&alpha>.005;for(const m of item.meshes)for(let i=0;i<m.clones.length;i++)m.clones[i].opacity=m.opacity[i]*alpha}}
 function contains(x,z){return center&&insideField(x,z,center)}
 return {begin,fade,finish,contains};
}
export function fieldGrassMaterial(uniforms){const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1,flatShading:true});
 m.onBeforeCompile=s=>{s.uniforms.fieldCenter=uniforms.center;s.uniforms.fieldFade=uniforms.fade;s.vertexShader='varying vec2 vFieldGround;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFieldGround=(modelMatrix*vec4(position,1.0)).xz;');s.fragmentShader='varying vec2 vFieldGround; uniform vec2 fieldCenter; uniform float fieldFade;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nvec2 fieldD=vFieldGround-fieldCenter; vec2 fieldP=vec2(fieldD.x*0.92847669-fieldD.y*0.37139068,fieldD.x*0.37139068+fieldD.y*0.92847669)/vec2('+FIELD_RX.toFixed(6)+','+FIELD_RZ.toFixed(6)+'); float fieldInside=1.0-smoothstep(0.86,1.02,length(fieldP)); float fieldNoise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715)))); if(fieldNoise<fieldInside*fieldFade) discard;')};m.customProgramCacheKey=()=> 'wizardry-field-grass-v2';return m}
