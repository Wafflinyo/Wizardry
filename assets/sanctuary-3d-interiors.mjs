import * as T from 'three';
import {box,cyl,group,potion,bookshelf,lantern} from './sanctuary-3d-props.mjs?v=0.355.128';
export function buildInterior(id){
 const shop=id==='shop',root=new T.Group(),colliders=[],points=[],w=shop?9:12,d=shop?8:10;
 box(root,w,.24,d,0x6f5847,0,-.12,0);
 for(let i=0;i<Math.floor(w/.55);i++)box(root,.52,.035,d-.14,i%2?0x8e7051:0x806448,-w/2+.3+i*.55,.017,0);
 box(root,w,3.3,.24,0x9e927e,0,1.65,-d/2);for(const s of [-1,1]){box(root,.24,2.4,d,0x918575,s*w/2,1.2,0);box(root,1.2,1,.07,0x344f66,s*w*.27,2,-d/2+.15);box(root,.07,.96,.08,0xd3b582,s*w*.27,2,-d/2+.2)}
 box(root,3.8,.04,3.1,shop?0x6b4151:0x3c596f,0,.045,.65);box(root,3.6,.045,2.9,shop?0x8e5963:0x526f88,0,.055,.65);
 if(shop){
  for(const x of [-2.5,0,2.5]){const g=group(root,x,0,-d/2+.6);box(g,2.05,2.6,.42,0x634731,0,1.3,0);for(let i=0;i<3;i++){box(g,2.1,.1,.68,0xa27b50,0,.52+i*.77,.14);for(let j=0;j<4;j++)potion(g,-.72+j*.47,.58+i*.77,.34,[0xb84444,0x3f8dc5,0x69a668,0xbb83b6][(i+j)%4])}}
  box(root,3.6,.95,.9,0x745139,0,.48,-1.9);box(root,3.85,.12,1.06,0xb18a58,0,1.02,-1.9);for(let j=0;j<5;j++)potion(root,-1.4+j*.6,1.09,-1.9,[0xbe434d,0x498ec6,0x5caa76][j%3]);colliders.push({x:0,z:-1.9,w:1.95,d:.65});
  cyl(root,.52,.39,.58,0x39494a,-3,.35,-1,10);cyl(root,.47,.47,.04,0x6cad76,-3,.66,-1,10);colliders.push({x:-3,z:-1,w:.65,d:.65});points.push({id:'elora',label:'Elora’s potion counter',x:0,z:-.7,r:1.65});
 }else{
  for(const x of [-3.4,0,3.4])bookshelf(root,x,-d/2+.62);
  for(const s of [-1,1])for(const z of [-1.5,1.4]){bookshelf(root,s*(w/2-.65),z,-s*Math.PI/2);colliders.push({x:s*(w/2-.65),z,w:.65,d:1.24})}
  for(const x of [-2.5,2.5]){box(root,1.65,.82,1.15,0x86633f,x,.41,-.5);box(root,1.9,.12,1.36,0xb58d5e,x,.88,-.5);for(const s of [-1,1])box(root,.43,.07,.56,0xc6b891,x+s*.23,.97,-.5);colliders.push({x,z:-.5,w:1.05,d:.8})}
  points.push({id:'books',label:'Library spell catalog',x:0,z:-2.5,r:1.8});
 }
 colliders.push({x:0,z:-d/2+.45,w:w/2,d:.45});for(const x of [-w/2+.8,w/2-.8])lantern(root,x,-d/2+.9);
 box(root,1.8,.04,.7,0xaaa18c,0,.05,d/2-.6);points.push({id:'exit',label:'Return to Sanctuary',x:0,z:d/2-.9,r:1.4,door:true});
 return {root,colliders,points,bounds:{x:w/2-.55,z:d/2-.4},spawn:[0,d/2-2.0],title:shop?'Elora’s Potions':'Sanctuary Library',tick:()=>{}};
}
