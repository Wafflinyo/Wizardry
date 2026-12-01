import * as T from 'three';
import {box,group,house,batchStatic,mesh,cyl} from './sanctuary-3d-props.mjs?v=0.355.135';
export const WORKSHOP={x:-4.45,z:-9.45,w:4.5,d:3.55,doorX:-4.45,doorZ:-6.43};
export const workshopStages=['','Foundation','Timber framing','Roof & finishing','Open'];
export function addWorkshop(root,colliders,points){
 const {x,z,w,d,doorX,doorZ}=WORKSHOP,g=group(root,x,0,z);
 const footprint={x,z,w:w/2+.35,d:d/2+.3,workshop:true};
 const point={id:'lorenzoSite',label:'Lorenzo’s Workshop',x:doorX,z:doorZ,r:1.5,door:false};
 let stage=-1,part=null;
 function update(value){
  const n=Math.max(0,Math.min(4,Math.floor(value?.stage)||0));
  point.label=n===4?'Lorenzo’s Staff & Amulet Workshop':('Lorenzo’s Workshop · '+workshopStages[n]+' ('+(value?.progress||0)+'%)');
  if(n===stage)return false;stage=n;
  if(part){part.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.userData.ownedTexture?.dispose();if(o.userData.ownedTexture)o.material.dispose();}});part.removeFromParent();}
  const old=colliders.indexOf(footprint);if(old>=0)colliders.splice(old,1);const pi=points.indexOf(point);if(pi>=0)points.splice(pi,1);
  if(!n)return true;
  colliders.push(footprint);points.push(point);point.id=n===4?'lorenzoShop':'lorenzoSite';point.door=n===4;
  part=group(g);const stone=0x85857c,wood=0x815b3d,beam=0x5e3d2c;
  if(n===4){
   house(part,0,0,w,d,2.85,0xb5a18c,0x50655c);
   // Distinct craft signage: gold amulet and a crystal-tipped staff.
   box(part,3.2,.61,.13,0x513a2c,0,2.68,d/2+.28);
   const cv=document.createElement('canvas');cv.width=640;cv.height=128;const ctx=cv.getContext('2d');ctx.fillStyle='#513a2c';ctx.fillRect(0,0,640,128);ctx.strokeStyle='#d2b482';ctx.lineWidth=7;ctx.strokeRect(6,6,628,116);ctx.font='bold 35px Georgia';ctx.textAlign='center';ctx.fillStyle='#f5dfaf';ctx.fillText('STAFFS & AMULETS',320,78);
   const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(3.06,.53),new T.MeshBasicMaterial({map:tex}));sign.position.set(0,2.68,d/2+.36);sign.userData.ownedTexture=tex;part.add(sign);
   const rod=cyl(part,.055,.07,1.05,wood,-1.9,1.3,d/2+.45,8);rod.rotation.z=-.15;mesh(part,new T.OctahedronGeometry(.19),0x74c6bc,-1.82,1.93,d/2+.45,true);
   const ring=mesh(part,new T.TorusGeometry(.23,.04,6,18),0xc7a05a,1.87,1.62,d/2+.46);mesh(part,new T.OctahedronGeometry(.12),0x8d7ac4,1.87,1.35,d/2+.46,true);
   return true;
  }
  // Physical stages share one plot; foundations, framing, then partial walls and roof.
  box(part,w+.18,.25,d+.18,stone,0,.125,0);
  for(let i=0;i<8;i++)box(part,w-.12,.08,.38,i%2?0x96734f:0x866446,0,.29,-1.48+i*.42);
  for(const side of [-1,1])for(let i=0;i<3;i++)box(part,.25,.20,1.18,wood,side*(w/2+.38),.12+i*.20,.5);
  if(n>=2){
   for(const xx of [-w/2+.12,w/2-.12])for(const zz of [-d/2+.12,d/2-.12])box(part,.23,2.85,.23,beam,xx,1.65,zz);
   for(const zz of [-d/2+.12,d/2-.12]){box(part,w,.25,.26,beam,0,3.05,zz);for(const xx of [-1.25,1.25])box(part,.18,2.85,.19,wood,xx,1.65,zz);}
   for(const xx of [-w/2+.12,w/2-.12])box(part,.25,.25,d,beam,xx,3.05,0);
   for(let i=0;i<5;i++){const xx=-2+i;for(const side of [-1,1]){const r=box(part,.16,.19,2.14,wood,xx,3.60,side*.88);r.rotation.x=side*.55;}}
  }
  if(n>=3){
   box(part,w-.25,2.7,.20,0xb4a18c,0,1.6,-d/2+.15);
   for(const side of [-1,1]){box(part,.20,2.7,d-.18,0xb4a18c,side*(w/2-.15),1.6,0);box(part,1.28,2.3,.19,0xb4a18c,side*1.53,1.43,d/2-.13);}
   const roof=box(part,w+.4,.17,2.14,0x50655c,0,3.66,-.88);roof.rotation.x=-.55;
   for(let i=0;i<5;i++)box(part,.38,.2,1.3,0x50655c,-1.5+i*.48,.42,.8);
  }
  // Small scaffold and material stacks identify this as an active construction site.
  for(const xx of [-1.95,1.95])box(part,.13,n===1?.8:3.2,.13,wood,xx,n===1?.4:1.6,d/2+.40);
  box(part,w,.12,.48,wood,0,n===1?.72:1.45,d/2+.40);
  for(let i=0;i<3;i++)box(part,1.1,.22,.60,stone,-1.6,.18+i*.21,d/2+.32);
  batchStatic(part);return true;
 }
 return {update,point};
}
