import * as T from 'three';
import {mesh,box,cyl,group,rock,tree,lantern,house,board} from './sanctuary-3d-props.mjs?v=0.355.125';
export function buildOutdoor(){
 const root=new T.Group(),colliders=[],points=[];
 box(root,38,.6,30,0x38554a,0,-.3,0);
 let seed=71;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<78;i++){const m=mesh(root,new T.CircleGeometry(.8+rand()*1.8,5),[0x405c4d,0x324d43,0x496451][i%3],(rand()-.5)*36,.012,(rand()-.5)*28);m.rotation.x=-Math.PI/2;m.rotation.z=rand()*6}
 function path(a,b,w){const dx=b[0]-a[0],dz=b[1]-a[1];const m=box(root,w,.035,Math.hypot(dx,dz)+.45,0x918b75,(a[0]+b[0])/2,.025,(a[1]+b[1])/2);m.rotation.y=Math.atan2(dx,dz)}
 cyl(root,3.2,3.2,.06,0x918b75,0,.025,1,10);
 for(const [a,b,w] of [[[0,12],[0,1],2.1],[[0,1],[-9,-1],1.8],[[0,1],[3,-5],1.8],[[0,1],[12,-2],1.7],[[0,1],[8.5,7.2],2],[[0,1],[-2.6,-1.8],1.5]])path(a,b,w);
 function building(id,label,x,z,w,d,h,c,r,library=false){house(root,x,z,w,d,h,c,r,library);colliders.push({x,z,w:w/2+.32,d:d/2+.3});points.push({id,label,x,z:z+d/2+1.05,r:1.65,door:true})}
 building('shop','Elora’s Potions',-9,-4.5,5.1,4.6,3,0x9c8976,0x754b62);
 building('library','Sanctuary Library',3,-9,7.6,5.7,4,0x879695,0x46556f,true);
 const shrine=group(root,12,0,-4);cyl(shrine,2.2,2.4,.22,0x657c7e,0,.11,0,10);cyl(shrine,1.65,1.8,.24,0x879d9a,0,.35,0,10);cyl(shrine,.65,.9,.7,0x526c79,0,.82,0,6);const gem=mesh(shrine,new T.OctahedronGeometry(.65),0x58d2ea,0,1.7,0,true);
 for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.sin(a)*1.45,z=Math.cos(a)*1.45;cyl(shrine,.16,.24,.52,0x567b85,x,.66,z,5);mesh(shrine,new T.OctahedronGeometry(.18),0x87dce4,x,1.05,z,true)}
 points.push({id:'shrine',label:'Saloz’s Teleportation',x:12,z:-1.8,r:2});colliders.push({x:12,z:-4,w:.95,d:.95});
 board(root,-2.6,-2.9);points.push({id:'quests',label:'Quest Board',x:-2.6,z:-1.8,r:1.7});colliders.push({x:-2.6,z:-2.9,w:1,d:.24});
 const arena=group(root,8.5,0,7.2);cyl(arena,4.5,4.65,.14,0x77817d,0,.07,0,12);cyl(arena,3.95,4.1,.12,0x535e61,0,.14,0,12);const diamond=box(arena,1.75,.04,1.75,0xaeb4a2,0,.22,0);diamond.rotation.y=Math.PI/4;
 for(let i=0;i<12;i++){if(i===0||i===6)continue;const a=i*Math.PI/6,m=box(arena,.92,.3,.42,0x9ba09a,Math.sin(a)*4.25,.25,Math.cos(a)*4.25);m.rotation.y=a}
 for(const x of [-3.3,3.3]){box(arena,.14,2.55,.14,0x5c4435,x,1.28,-2.4);box(arena,.76,1.2,.08,0x4c698b,x,1.86,-2.4);lantern(arena,x,2.3)}
 points.push({id:'battle',label:'Battle Grounds',x:8.5,z:7.2,r:3.6});
 for(const [x,z] of [[-7,0],[-2,4],[3,4],[5,-4],[10,0],[-1,10]])lantern(root,x,z);
 for(let i=0;i<28;i++){const a=i*Math.PI*2/28,x=Math.cos(a)*17.4,z=Math.sin(a)*13.4;tree(root,x,z,.8+rand()*.65);colliders.push({x,z,w:.65,d:.65});if(i%3===0)rock(root,x*.91,z*.91,.6)}
 for(const [x,z] of [[-14,-6],[-13,5],[-9,9],[-5,10],[14,8],[15,-7],[-6,-10],[8,-12]]){tree(root,x,z,.8+rand()*.4);colliders.push({x,z,w:.75,d:.75});rock(root,x+1.1,z+.4,.4)}
 for(let i=0;i<18;i++){const a=i*Math.PI*2/18;rock(root,Math.cos(a)*18.3,Math.sin(a)*14.4,1.1+rand()*.65)}
 return {root,colliders,points,bounds:{x:16.2,z:12.3},spawn:[0,9],title:'Lupen’s Sanctuary',tick:t=>{gem.rotation.y=t*.5;gem.position.y=1.7+Math.sin(t*1.7)*.1}};
}
