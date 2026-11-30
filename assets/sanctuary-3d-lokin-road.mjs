import * as T from 'three';
import {group,rock,tree,lantern,batchStatic} from './sanctuary-3d-props.mjs?v=0.355.135';
import {deadTree} from './sanctuary-3d-routes.mjs?v=0.355.167';

// Route II: sketch shown upright, entry at the bottom, a gently bending
// northbound stem joining a continuous east/west road at its upper end.
export const LOKIN_SPAWN=[2.45,26.5];
export const LOKIN_RETURN=[2.6,29.3];
const stem=[[2.6,45],[2.6,29],[2.35,16],[1.65,5],[.1,-7],[-1.75,-17],[-2.4,-21]];
const cross=[[-55,-20],[-32,-20.2],[-17,-21],[-2.4,-21],[13,-21.6],[28,-20.7],[55,-20.7]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function segmentDistance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)}
function pathDistance(x,z,path){let d=Infinity;for(let i=1;i<path.length;i++)d=Math.min(d,segmentDistance(x,z,path[i-1],path[i]));return d}
const softMin=(a,b,k)=>Math.min(a,b)-Math.max(0,k-Math.abs(a-b))**2/(4*k);
export function lokinRoadDistance(x,z){
 const a=pathDistance(x,z,stem)-(2.15+.10*Math.sin(z*.27));
 const b=pathDistance(x,z,cross)-(2.75+.12*Math.sin(x*.24));
 return softMin(a,b,1.55);
}
export function lokinWalkable(x,z){return Math.abs(x)<=28.5&&z>=-27&&z<=30&&lokinRoadDistance(x,z)<8.7}
function grassColor(x,z){const n=.5+.25*Math.sin(x*.31+z*.67)+.22*Math.cos(x*.71-z*.21);return new T.Color(0x282b2f).lerp(new T.Color(0x46413d),clamp(n,0,1))}
function roadColor(x,z,d){const c=new T.Color(0x433a36).lerp(new T.Color(0x766a58),smooth(-.8,.15,d)*.75);c.multiplyScalar(.96+.04*Math.sin(x*5.2+z*2.3)+.035*Math.cos(z*3.1-x*1.6));return c.lerp(grassColor(x,z),smooth(-.19,.52,d))}
function addRoad(root){
 const step=.30,verts=[],colors=[],indices=[],cache=new Map();
 function vertex(ix,iz){const key=ix+','+iz;if(cache.has(key))return cache.get(key);const x=ix*step,z=iz*step,d=lokinRoadDistance(x,z),c=roadColor(x,z,d),i=verts.length/3;verts.push(x,.055,z);colors.push(c.r,c.g,c.b);cache.set(key,i);return i}
 // One triangulated surface, not overlapping road rectangles at the T.
 for(let iz=-112;iz<151;iz++)for(let ix=-183;ix<183;ix++){
  if(lokinRoadDistance((ix+.5)*step,(iz+.5)*step)>.72)continue;
  const a=vertex(ix,iz),b=vertex(ix,iz+1),c=vertex(ix+1,iz+1),d=vertex(ix+1,iz);indices.push(a,b,c,a,c,d);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
 root.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})));
}
export function buildLokinRoad(){
 const root=new T.Group(),scenery=group(root),actors=group(root),colliders=[],points=[{id:'lokinReturn',label:'Return to the Withered Woods',x:LOKIN_RETURN[0],z:LOKIN_RETURN[1],r:1.55,door:true}];
 let seed=84123;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const ground=new T.PlaneGeometry(126,128,126,128);ground.rotateX(-Math.PI/2);ground.translate(0,0,5);const pos=ground.getAttribute('position'),colors=[];
 for(let i=0;i<pos.count;i++){const c=grassColor(pos.getX(i),pos.getZ(i));colors.push(c.r,c.g,c.b)}
 ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));root.add(new T.Mesh(ground,new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true})));addRoad(root);
 // Sparse dead grass and scattered rocks, leaving the road shoulders clear.
 const blades=[],bladeColors=[];
 for(let i=0;i<7600;i++){const x=-54+rand()*108,z=-45+rand()*98;if(lokinRoadDistance(x,z)<.40)continue;
  const c=new T.Color(i%3===0?0x62574b:0x474842),a=rand()*Math.PI*2,h=.09+rand()*.17,w=.035+rand()*.035,dx=Math.cos(a),dz=Math.sin(a);
  blades.push(x-dz*w,.012,z+dx*w,x+dz*w,.012,z-dx*w,x+dx*h*.5,h,z+dz*h*.5);for(let j=0;j<3;j++)bladeColors.push(c.r,c.g,c.b);
 }
 const grass=new T.BufferGeometry();grass.setAttribute('position',new T.Float32BufferAttribute(blades,3));grass.setAttribute('color',new T.Float32BufferAttribute(bladeColors,3));grass.computeVertexNormals();root.add(new T.Mesh(grass,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1,flatShading:true})));
 // Keep an unbroken open corridor around the entire T, including the junction.
 const trunks=[];
 for(let i=0;i<470;i++){const x=-55+rand()*110,z=-44+rand()*97,dist=lokinRoadDistance(x,z);if(dist<2.35||Math.hypot(x+2.4,z+21)<5.5||trunks.some(t=>Math.hypot(t[0]-x,t[1]-z)<1.8))continue;
  const size=.85+rand()*.7;trunks.push([x,z]);if(rand()<.91)deadTree(scenery,x,z,size,i+600);else tree(scenery,x,z,size);
  if(lokinWalkable(x,z))colliders.push({x,z,w:.44*size,d:.44*size});
 }
 for(let i=0;i<120;i++){const x=-43+rand()*86,z=-36+rand()*82;if(lokinRoadDistance(x,z)<.85)continue;rock(scenery,x,z,.12+rand()*.31)}
 batchStatic(scenery);
 // Familiar forest lamps mark the stem and both arms of the junction.
 for(const [x,z] of [[5.9,24],[-1,15],[4.65,5],[-3.3,-5],[1.1,-14],[-13,-24.8],[12,-17.7],[-24,-17],[24,-24.2]]){
  if(lokinRoadDistance(x,z)<.35)continue;const l=lantern(root,x,z),flicker=l.userData.flicker;
  const flame=l.children.find(n=>n.isGroup&&n.position.y===2.23),glow=l.children.find(n=>n.isMesh&&n.material?.blending===T.AdditiveBlending);
  l.userData.flicker=t=>{flicker(t);const f=.48+.25*Math.sin(t*1.6+x)*Math.sin(t*2.7+z);if(flame)flame.scale.multiplyScalar(f);if(glow)glow.material.opacity*=f};
  colliders.push({x,z,w:.43,d:.43});
 }
 return {root,actors,colliders,points,rogues:[],loot:[],bounds:{x:28.5,z:30},walkBounds:lokinWalkable,spawn:LOKIN_SPAWN.slice(),title:'Road to Lokin · Route II',tick:()=>{}};
}
