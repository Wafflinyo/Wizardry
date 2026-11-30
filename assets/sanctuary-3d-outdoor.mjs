import * as T from 'three';
import {mesh,box,cyl,group,rock,tree,lantern,house,board,batchStatic} from './sanctuary-3d-props.mjs?v=0.355.126';
export function buildOutdoor(){
 const root=new T.Group(),colliders=[],points=[];
 // Faceted ground with smoothly varying color rather than floating flat patches.
 const land=new T.PlaneGeometry(38,30,38,30);land.rotateX(-Math.PI/2);
 const lp=land.getAttribute('position'),colors=[];for(let i=0;i<lp.count;i++){const x=lp.getX(i),z=lp.getZ(i),v=.5+.25*Math.sin(x*.57+z*.23)+.20*Math.cos(z*.63-x*.18);const c=new T.Color(0x354e42).lerp(new T.Color(0x59795b),Math.max(0,Math.min(1,v)));colors.push(c.r,c.g,c.b)}
 land.setAttribute('color',new T.Float32BufferAttribute(colors,3));root.add(new T.Mesh(land,new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true})));
 let seed=71;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const paving=group(root),curves=[];
 function stone(x,z,sx,sz){
  const n=5+Math.floor(rand()*3),shape=new T.Shape();for(let i=0;i<n;i++){const a=i*2*Math.PI/n,r=.85+rand()*.18;const px=Math.cos(a)*sx*r,pz=Math.sin(a)*sz*r;i?shape.lineTo(px,pz):shape.moveTo(px,pz)}shape.closePath();
  const geom=new T.ExtrudeGeometry(shape,{depth:.055,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.025,bevelThickness:.016});geom.rotateX(-Math.PI/2);const m=mesh(paving,geom,[0x96988d,0x838c87,0xa9a69a,0x767f79,0xb0aa9b,0x8f9388][Math.floor(rand()*6)],x,.016,z);m.rotation.y=rand()*.38-.19;
 }
 const occupied=new Set();function placeStone(x,z,sx,sz){const k=Math.round(x/.30)+','+Math.round(z/.30);if(occupied.has(k))return;occupied.add(k);stone(x,z,sx,sz)}
 function path(pts,w){
  const curve=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(v[0],0,v[1])));curves.push({curve,w});const count=Math.ceil(curve.getLength()/.47);
  for(let i=0;i<=count;i++){const q=curve.getPointAt(i/count),t=curve.getTangentAt(i/count),nx=-t.z,nz=t.x;for(let col=-1;col<=1;col++){const offset=col*w*.30+(rand()-.5)*.15;placeStone(q.x+nx*offset+(rand()-.5)*.10,q.z+nz*offset+(rand()-.5)*.10,.27+rand()*.09,.24+rand()*.08)}}
 }
 // Curving branches, individually bevelled paving stones, grass in the joints.
 path([[0,12],[-.4,7],[.2,4],[0,1]],2.1);path([[0,1],[-3.6,1.4],[-6.2,.0],[-9,-1.15]],1.8);
 path([[0,1],[1.1,-2.6],[3,-5.1]],1.8);path([[0,1],[4.1,.9],[8,-.6],[12,-1.7]],1.75);
 path([[0,1],[3.1,3.4],[6,5.5],[8.5,7.2]],1.9);path([[0,1],[-1.8,.1],[-2.6,-1.6]],1.5);
 for(let row=-5;row<=5;row++)for(let col=-5;col<=5;col++){const x=col*.49+(row%2)*.20,z=1+row*.46;if(Math.hypot(x,z-1)<2.65)placeStone(x,z,.29,.26)}
 batchStatic(paving);
 const pathSamples=curves.flatMap(({curve,w})=>curve.getSpacedPoints(Math.ceil(curve.getLength()*3)).map(q=>[q.x,q.z,w]));
 const excluded=(x,z)=>Math.hypot(x,z-1)<2.9||Math.hypot(x-8.5,z-7.2)<4.75||Math.hypot(x-12,z+4)<2.6||Math.abs(x+9)<3&&Math.abs(z+4.5)<3||Math.abs(x-3)<4.3&&Math.abs(z+9)<3.4||pathSamples.some(([px,pz,w])=>Math.hypot(px-x,pz-z)<w*.62);
 // Batched low-poly grass tufts: blades of different lengths and shades,
 // plus small violet/cream blossoms. No per-blade draw calls.
 const grass=[],grassColors=[],flowers=[],flowerColors=[];
 function triangle(target,cs,a,b,c,color){target.push(...a,...b,...c);for(let i=0;i<3;i++)cs.push(color.r,color.g,color.b)}
 for(let i=0;i<2800;i++){const x=(rand()-.5)*35,z=(rand()-.5)*27;if(excluded(x,z))continue;const n=3+Math.floor(rand()*4),color=new T.Color([0x4b7750,0x628953,0x375f4b,0x74985c,0x517e60][Math.floor(rand()*5)]);
  for(let j=0;j<n;j++){const a=rand()*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a),h=.10+rand()*.26,w=.035+rand()*.035,bx=x+(rand()-.5)*.20,bz=z+(rand()-.5)*.20;triangle(grass,grassColors,[bx-dz*w,.014,bz+dx*w],[bx+dz*w,.014,bz-dx*w],[bx+dx*h*.30,h,bz+dz*h*.30],color)}
  if(i%17===0){const c=new T.Color(i%2?0xd7c6ed:0xf0d8a0),h=.23;for(let j=0;j<5;j++){const a=j*2*Math.PI/5,b=a+.7;triangle(flowers,flowerColors,[x,h,z],[x+Math.cos(a)*.09,h+.04,z+Math.sin(a)*.09],[x+Math.cos(b)*.09,h+.04,z+Math.sin(b)*.09],c)}}
 }
 for(const [v,c] of [[grass,grassColors],[flowers,flowerColors]]){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();root.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1,flatShading:true})))}
 function building(id,label,x,z,w,d,h,c,r,library=false){house(root,x,z,w,d,h,c,r,library);colliders.push({x,z,w:w/2+.32,d:d/2+.3});points.push({id,label,x,z:z+d/2+1.05,r:1.65,door:true})}
 building('shop','Elora’s Potions',-9,-4.5,5.1,4.6,3,0xb7a58a,0x784b73);
 building('library','Sanctuary Library',3,-9,7.6,5.7,4,0xa4b2aa,0x485c8e,true);
 const shrine=group(root,12,0,-4);cyl(shrine,2.2,2.4,.22,0x657c7e,0,.11,0,10);cyl(shrine,1.65,1.8,.24,0x879d9a,0,.35,0,10);cyl(shrine,.65,.9,.7,0x526c79,0,.82,0,6);const gem=mesh(shrine,new T.OctahedronGeometry(.65),0x58d2ea,0,1.7,0,true);
 for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.sin(a)*1.45,z=Math.cos(a)*1.45;cyl(shrine,.16,.24,.52,0x567b85,x,.66,z,5);mesh(shrine,new T.OctahedronGeometry(.18),0x87dce4,x,1.05,z,true)}
 points.push({id:'shrine',label:'Saloz’s Teleportation',x:12,z:-1.8,r:2});colliders.push({x:12,z:-4,w:.95,d:.95});
 board(root,-2.6,-2.9);points.push({id:'quests',label:'Quest Board',x:-2.6,z:-1.8,r:1.7});colliders.push({x:-2.6,z:-2.9,w:1,d:.24});
 const arena=group(root,8.5,0,7.2);cyl(arena,4.5,4.65,.14,0x77817d,0,.07,0,12);cyl(arena,3.95,4.1,.12,0x535e61,0,.14,0,12);const diamond=box(arena,1.75,.04,1.75,0xaeb4a2,0,.22,0);diamond.rotation.y=Math.PI/4;
 for(let i=0;i<12;i++){if(i===0||i===6)continue;const a=i*Math.PI/6,m=box(arena,.92,.3,.42,0x9ba09a,Math.sin(a)*4.25,.25,Math.cos(a)*4.25);m.rotation.y=a}
 for(const x of [-3.3,3.3]){box(arena,.14,2.55,.14,0x5c4435,x,1.28,-2.4);box(arena,.76,1.2,.08,0x4c698b,x,1.86,-2.4);lantern(arena,x,2.3)}
 points.push({id:'battle',label:'Battle Grounds',x:8.5,z:7.2,r:3.6});
 for(const [x,z] of [[-7,1.1],[-2,4],[3,4],[5,-4],[10,0],[-1.4,10],[-10.7,-1.1],[4.5,-5.1]]){lantern(root,x,z);colliders.push({x,z,w:.27,d:.27})}
 for(let i=0;i<28;i++){const a=i*Math.PI*2/28,x=Math.cos(a)*17.4,z=Math.sin(a)*13.4;tree(root,x,z,.8+rand()*.65);colliders.push({x,z,w:.65,d:.65});if(i%3===0)rock(root,x*.91,z*.91,.6)}
 for(const [x,z] of [[-14,-6],[-13,5],[-9,9],[-5,10],[14,8],[15,-7],[-6,-10],[8,-12]]){tree(root,x,z,.8+rand()*.4);colliders.push({x,z,w:.75,d:.75});rock(root,x+1.1,z+.4,.4)}
 for(let i=0;i<18;i++){const a=i*Math.PI*2/18;rock(root,Math.cos(a)*18.3,Math.sin(a)*14.4,1.1+rand()*.65)}
 return {root,colliders,points,bounds:{x:16.2,z:12.3},spawn:[0,9],title:'Lupen’s Sanctuary',tick:t=>{gem.rotation.y=t*.5;gem.position.y=1.7+Math.sin(t*1.7)*.1}};
}
