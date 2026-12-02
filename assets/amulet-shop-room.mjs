import * as T from 'three';
import {box,group,batchStatic} from './sanctuary-3d-props.mjs?v=0.355.135';
// One room layout in local shop coordinates, used both inside and through the actual exterior window.
export const AMULET_ROOM={width:8,depth:7,counter:{x:0,z:-2.05,w:3.8,d:.85},merchant:{x:.65,z:-2.82},window:{x:2.2,z:3.5},door:{x:0,z:3.5},entry:[0,2.6],exit:[0,3.02],talk:[0,-1.10],doorRoute:[[2.48,-2.82],[2.48,.15],[0,.15],[0,3.02]]};
export function addAmuletFurnishings(root,colliders=[]){
 const g=group(root);g.name='AmuletShopFurnishings';
 const b=(w,h,d,x,y,z,c,block=false)=>{const m=box(g,w,h,d,c,x,y,z);if(block)colliders.push({x,z,w:w/2,d:d/2});return m;};
 const c=AMULET_ROOM.counter;
 b(c.w,1,c.d,c.x,.5,c.z,0x694935,true);
 b(c.w+.12,.10,c.d+.13,c.x,1.02,c.z,0x98734f);
 for(const x of [-1.72,1.72])b(.12,.84,.05,x,.48,c.z+c.d/2+.04,0x9c7951);
 // The same shelf contents, rug and debris appear in both views.
 for(const x of [-3.55,3.55]){
  b(.65,2.2,2.6,x,1.1,-1.25,0x604736,true);
  for(let i=0;i<4;i++)b(.75,.15,2.6,x,.38+i*.52,-1.25,0x966e4e);
  for(let i=0;i<5;i++)b(.51,.25,.38,x,.59+(i%3)*.52,-2.17+i*.45,0x59454f);
 }
 b(3.5,.035,2.5,0,.02,.85,0x393036);
 for(let i=0;i<9;i++){const debris=b(.32,.11,.28,-2.6+(i%5)*1.13,.07,1.75-Math.floor(i/5)*1.15,0x382d37);debris.rotation.y=i*.8;}
 batchStatic(g);return g;
}
export function buildAmuletRoom(){
 const root=new T.Group(),actors=new T.Group(),colliders=[],points=[{id:'amuletExit',label:'Leave',x:AMULET_ROOM.exit[0],z:AMULET_ROOM.exit[1],r:1.05,door:true},{id:'merchantTalk',label:'Lorenzo',x:AMULET_ROOM.talk[0],z:AMULET_ROOM.talk[1],r:1.7}];root.add(actors);
 box(root,8,.16,7,0x674e3a,0,-.08,0);box(root,8,3.4,.25,0x81654b,0,1.7,-3.5);box(root,.25,3.4,7,0x81654b,-4,1.7,0);
 // Cutaway front and right walls expose the same room to the normal elevated gameplay camera.
 box(root,.25,.65,7,0x81654b,4,.325,0);
 box(root,3.2,.65,.25,0x81654b,-2.4,.325,3.5);box(root,1.2,.65,.25,0x81654b,.95,.325,3.5);box(root,1.0,.65,.25,0x81654b,3.5,.325,3.5);box(root,1.55,.65,.26,0x81654b,2.2,.325,3.5);
 box(root,1.75,.15,.38,0x4e3930,2.2,.72,3.5);
 addAmuletFurnishings(root,colliders);
 const lamp=new T.PointLight(0xffd8a0,4.2,7,2);lamp.position.set(0,2.6,-.6);root.add(lamp);
 return {root,actors,colliders,points,rogues:[],loot:[],bounds:{x:3.65,z:3.18},spawn:AMULET_ROOM.entry.slice(),title:'Verto Pico · Amulet Store',tick:()=>{}};
}
