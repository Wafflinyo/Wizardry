import * as T from 'three';
import {box,cyl,group,potion,bookshelf,mesh,batchStatic} from './sanctuary-3d-props.mjs?v=0.355.134';
const wood=0x604433,brass=0xc3a36c,stone=0x81908b,ink=0x35434a;
function book(p,x,y,z,c=0x526785){box(p,.43,.085,.32,c,x,y+.045,z);box(p,.39,.052,.29,0xe2d2b1,x,y+.05,z+.025)}
function openBook(p,x,y,z){for(const s of [-1,1]){const b=box(p,.30,.055,.42,0xe8d9b8,x+s*.15,y+.04,z);b.rotation.z=s*.10;for(let i=0;i<4;i++)box(p,.21,.008,.014,0x927d5c,x+s*.15,y+.081,z-.13+i*.08)}box(p,.62,.035,.45,0x77513b,x,y+.012,z)}
function scroll(p,x,y,z){const m=cyl(p,.06,.06,.36,0xe2cda6,x,y+.06,z,8);m.rotation.z=Math.PI/2;box(p,.055,.125,.125,0x9b5151,x,y+.06,z)}
function table(p,x,z,w,d,h=.94,rot=0){const g=group(p,x,0,z);g.rotation.y=rot;for(const a of [-1,1])for(const b of [-1,1]){box(g,.15,h-.12,.15,wood,a*(w/2-.15),(h-.12)/2,b*(d/2-.15));box(g,.20,.11,.20,0x78583e,a*(w/2-.15),.10,b*(d/2-.15))}for(const b of [-1,1])box(g,w-.17,.19,.10,0x79583c,0,h-.20,b*(d/2-.12));box(g,w+.14,.12,d+.12,0xb18a5c,0,h-.06,0);for(let i=1;i<Math.ceil(w/.32);i++)box(g,.012,.008,d,0x8b6948,-w/2+i*w/Math.ceil(w/.32),h+.003,0);return g}
function rug(p,x,z,w,d,c){box(p,w,.028,d,0x493b38,x,.044,z);box(p,w-.12,.029,d-.12,brass,x,.051,z);box(p,w-.25,.030,d-.25,c,x,.058,z);for(const s of [-1,1]){for(let i=0;i<7;i++){const b=box(p,.095,.014,.095,brass,x-w*.32+i*w*.106,.078,z+s*(d/2-.30));b.rotation.y=Math.PI/4}}}
function crate(p,x,z,w=.72){const g=group(p,x,0,z);box(g,w,.57,w,0x8a6848,0,.285,0);for(const s of [-1,1]){box(g,w+.03,.10,.06,wood,0,.12,s*w/2);box(g,w+.03,.10,.06,wood,0,.48,s*w/2);const b=box(g,.10,.59,.055,0x634733,0,.30,s*(w/2+.02));b.rotation.z=.78*s}return g}
function candle(p,x,y,z){cyl(p,.11,.14,.045,brass,x,y+.023,z,8);cyl(p,.065,.07,.21,0xe9d6ad,x,y+.13,z,8);const m=mesh(p,new T.OctahedronGeometry(.063),0xffbd65,x,y+.29,z,true);m.scale.set(.65,1.5,.65);return m}
function sconce(p,x,y,z,rot=0){const g=group(p,x,y,z);g.rotation.y=rot;box(g,.19,.37,.09,wood,0,0,0);box(g,.075,.075,.27,brass,0,-.10,.12);candle(g,0,-.08,.24)}
function window(p,x,y,z,rot,c){const g=group(p,x,y,z);g.rotation.y=rot;box(g,1.22,1.48,.15,wood);box(g,1.01,1.26,.05,c,0,0,.10,true);box(g,.08,1.29,.10,wood,0,0,.14);box(g,1.06,.08,.10,wood,0,0,.14);box(g,1.43,.13,.36,brass,0,-.81,.13)}
function shell(w,d,h,style,hole=null){
 const root=new T.Group(),decor=group(root),colliders=[],points=[],lights=[];
 const shop=style==='shop',basement=style==='basement';
 const solid=basement?0x766f63:shop?0xb59b7e:0x9baaa4;
 const floorColors=basement?[0x777a70,0x88897d,0x656d65,0x929084]:shop?[0x99744e,0x886643,0xa17f57,0x806143]:[0x87918a,0x9aa096,0x767f79,0xa7ab9f];
 // Tile or plank sections stop precisely at the basement stair opening.
 const nx=shop?Math.ceil(w/.48):Math.ceil(w/.65),nz=shop?Math.ceil(d/1.45):Math.ceil(d/.65),dx=w/nx,dz=d/nz;
 function floorRect(x0,x1,z0,z1,c){if(x1-x0<.035||z1-z0<.035)return;box(decor,x1-x0-.015,.20,z1-z0-.015,c,(x0+x1)/2,-.073,(z0+z1)/2)}
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
  const x0=-w/2+i*dx,x1=x0+dx,z0=-d/2+j*dz,z1=z0+dz,c=floorColors[(i*7+j*3+i*j)%4];
  if(!hole||x1<=hole.x0||x0>=hole.x1||z1<=hole.z0||z0>=hole.z1)floorRect(x0,x1,z0,z1,c);
  else{floorRect(x0,Math.min(x1,hole.x0),z0,z1,c);floorRect(Math.max(x0,hole.x1),x1,z0,z1,c);const a=Math.max(x0,hole.x0),b=Math.min(x1,hole.x1);floorRect(a,b,z0,Math.min(z1,hole.z0),c);floorRect(a,b,Math.max(z0,hole.z1),z1,c)}
 }
 // Open front and roof; full rear wall and lower side walls keep the player visible.
 box(decor,w,h,.23,solid,0,h/2,-d/2);
 for(const s of [-1,1])box(decor,.23,h*.70,d,solid,s*w/2,h*.35,0);
 function face(width,z,rot,height){const g=group(decor,Math.sin(rot)*z,0,Math.cos(rot)*z);g.rotation.y=rot;
  for(const yy of [.18,.95,height-.12])box(g,width-.05,.15,.15,shop?wood:0x6b7871,0,yy,.15);
  for(let i=0;i<Math.ceil(width/1.4);i++){const x=-width/2+.42+i*1.4;if(x>width/2-.3)continue;box(g,.18,height-.26,.21,shop?wood:0xb4b2a0,x,height/2,.16);if(shop){for(const s of [-1,1]){const b=box(g,.13,.74,.11,wood,x+s*.24,height-.47,.17);b.rotation.z=s*.66}}}
  for(let row=0;row<(basement?Math.floor(height/.36):2);row++)for(let i=0;i<Math.ceil(width/.58);i++){const x=-width/2+.30+i*.58+row%2*.21;if(x>width/2-.22)continue;box(g,.53,.30,.10,(basement?[0x8c8474,0x797668,0x999181]:shop?[0x8f7155,0x9c795b,0x81644c]:[0x919b92,0xa3aa9c,0x788781])[(i+row)%3],x,.31+row*.35,.145)}
  return g;
 }
 const rear=face(w,d/2,0,h);rear.position.z=-d/2; // front-facing wall detail at the back
 for(const s of [-1,1])face(d,w/2,-s*Math.PI/2,h*.70).position.x=s*w/2;
 // Warm/cool room-specific actual lights, independent of the outdoor lighting.
 function light(x,y,z,color,power){const l=new T.PointLight(color,power,8,2);l.position.set(x,y,z);root.add(l);lights.push(l)}
 for(const x of [-w*.32,w*.32]){sconce(decor,x,2.35,-d/2+.20);light(x,2.6,-d/2+.75,shop||basement?0xffbc77:0xc4ddff,15)}
 return {root,decor,colliders,points,w,d,light,finish(title,spawn,extra={}){batchStatic(decor);return {root,colliders,points,bounds:{x:w/2-.50,z:d/2-.43},spawn,title,tick:()=>{},...extra}}};
}
function interact(c,id,label,x,z,r=1.1,door=false){c.points.push({id,label,x,z,r,door})}
function obstacle(c,x,z,w,d){c.colliders.push({x,z,w,d})}
function exit(c){box(c.decor,1.7,.035,.58,0x8c7a64,0,.043,c.d/2-.42);interact(c,'exit','Return to Sanctuary',0,c.d/2-.85,1.25,true)}
function potionShop(){
 const c=shell(10.6,8.8,3.7,'shop'),p=c.decor;
 for(const x of [-3.65,-1.25,1.25,3.65]){const g=group(p,x,0,-3.77);box(g,2.05,2.72,.40,wood,0,1.36,0);for(let row=0;row<4;row++){box(g,2.12,.105,.67,0xb08959,0,.27+row*.66,.19);for(let j=0;j<4;j++){const b=potion(g,-.71+j*.46,.33+row*.66,.26,[0xb54a59,0x4e8dc2,0x6ca26c,0xa881bd,0xdfa754][(j+row)%5]);b.scale.setScalar(.77+(j%3)*.10)}}box(g,2.23,.16,.70,0x8a6343,0,2.78,.15);obstacle(c,x,-3.65,1.1,.47)}
 for(const x of [-3,3])window(p,x,2.65,-4.24,0,0xffcb8b);
 const counter=table(p,0,-1.95,3.8,.92,1.08);box(counter,3.65,.65,.12,0x875d3e,0,.49,.41);for(let i=0;i<5;i++)box(counter,.55,.46,.075,0xa2784c,-1.36+i*.68,.49,.49);openBook(counter,-1.23,1.08,.03);for(let i=0;i<4;i++)potion(counter,-.31+i*.44,1.08,-.06,[0xbe4653,0x4b8cc7,0x6aaf78,0xc38aba][i]);candle(counter,1.65,1.08,.16);obstacle(c,0,-1.95,1.98,.53);interact(c,'elora','Elora’s Potion Counter',0,-1.03,1.2);
 rug(p,-.1,1.1,2.8,2.55,0x875567);
 // Side crafting workbench, oriented lengthwise along the left wall.
 const work=table(p,-4.10,.82,2.78,1.12,1.01,Math.PI/2);
 openBook(work,.88,1.01,-.18);scroll(work,.8,1.01,.28);potion(work,-.37,1.01,-.22,0x6ab17b);potion(work,-.75,1.01,.12,0x9d70be);
 cyl(work,.22,.14,.16,0x56616a,-.06,1.09,.27,8);const pestle=box(work,.075,.32,.075,0x9f8d71,-.08,1.25,.27);pestle.rotation.z=.55;
 for(let i=0;i<5;i++){const leaf=mesh(work,new T.IcosahedronGeometry(.085,0),0x72985c,-.54+i*.10,1.06,.30);leaf.scale.set(1.1,.4,.65)}
 candle(work,-1.15,1.01,-.25);obstacle(c,-4.10,.82,.62,1.47);interact(c,'craft','Potion Crafting Table',-3.07,.82,1.15);
 const kettle=group(p,-4.10,-1.55);cyl(kettle,.49,.34,.65,0x343f42,0,.43,0,10);cyl(kettle,.53,.53,.10,0x697575,0,.77,0,10);cyl(kettle,.45,.45,.03,0x79bf88,0,.83,0,12);for(let i=0;i<3;i++)cyl(kettle,.055,.07,.19,ink,Math.sin(i*2.1)*.25,.10,Math.cos(i*2.1)*.25,6);obstacle(c,-4.10,-1.55,.54,.54);
 const shelf=group(p,4.50,0,.1);shelf.rotation.y=-Math.PI/2;box(shelf,2.4,2.35,.40,wood,0,1.17,0);for(let i=0;i<3;i++){box(shelf,2.5,.12,.65,0xaa8456,0,.38+i*.76,.17);for(let j=0;j<4;j++)potion(shelf,-.84+j*.53,.45+i*.76,.24,[0xcda85c,0x78a783,0x9e7cb1][j%3])}obstacle(c,4.50,.1,.44,1.25);
 for(const z of [2.0,2.8]){crate(p,4.25,z,.65);obstacle(c,4.25,z,.35,.35)}
 for(let i=0;i<3;i++)potion(p,4.02+i*.22,.59,2.0,[0xb94f54,0x548dc0,0x78a86f][i]);
 c.light(-3.45,2.4,.7,0xffbf75,12);exit(c);return c.finish('Elora’s Potions',[0,2.42]);
}
function stairsDown(p,hole){
 const {x0,x1,z0,z1}=hole,x=(x0+x1)/2,w=x1-x0,d=z1-z0;
 box(p,w+.16,.14,d+.16,0x5e6864,x,-1.70,(z0+z1)/2); // dark base under actual opening
 box(p,.15,1.75,d,0x59625f,x0,-.82,(z0+z1)/2);box(p,.15,1.75,d,0x59625f,x1,-.82,(z0+z1)/2);box(p,w,1.75,.13,0x414c50,x,-.82,z0);
 for(let i=0;i<8;i++){const top=-i*.19-.04,zz=z1-(i+.5)*d/8;box(p,w-.21,.19,d/8-.012,0x89938a,x,top-.095,zz);box(p,w-.21,.045,.07,0xb5b9a8,x,top-.018,zz+d/16-.04)}
 for(const xx of [x0-.06,x1+.06]){for(const zz of [z0+.12,z1-.1])box(p,.14,.88,.14,wood,xx,.46,zz);box(p,.15,.12,d,0xa18056,xx,.91,(z0+z1)/2)}
 box(p,w+.28,.12,.18,wood,x,.91,z0);box(p,w+.22,.12,.18,0x9b9e91,x,.07,z1+.08);
}
function library(){
 const hole={x0:3.65,x1:5.25,z0:.45,z1:3.05};
 const c=shell(13.0,10.6,4.1,'library',hole),p=c.decor;
 for(const x of [-4.65,-1.55,1.55,4.65]){bookshelf(p,x,-4.56);box(p,2.45,.15,.68,brass,x,2.86,-4.38);obstacle(c,x,-4.38,1.19,.48)}
 for(const s of [-1,1])for(const z of [-2.30]){bookshelf(p,s*5.75,z,-s*Math.PI/2);obstacle(c,s*5.75,z,.52,1.22)}
 bookshelf(p,-5.75,1.0,Math.PI/2);obstacle(c,-5.75,1,.52,1.22);
 for(const x of [-3.05,3.05])window(p,x,3.35,-5.13,0,0x9fd8ea);
 rug(p,0,-.85,5.5,4.35,0x4f6d89);
 for(const x of [-2.25,1.55]){const t=table(p,x,-.95,1.85,1.15,.91);openBook(t,-.43,.91,.06);book(t,.33,.91,.16,0x78506c);scroll(t,.54,.91,-.23);candle(t,-.72,.91,-.31);obstacle(c,x,-.95,1.0,.65);
  for(const s of [-1,1]){box(p,1.32,.13,.32,wood,x,.44,-.95+s*.91);for(const a of [-1,1])box(p,.13,.44,.13,wood,x+a*.51,.22,-.95+s*.91);obstacle(c,x,-.95+s*.91,.68,.18)}
 }
 const desk=table(p,0,-3.16,1.70,.78,1.02);openBook(desk,0,1.02,0);mesh(desk,new T.OctahedronGeometry(.16),0x92cfe7,.56,1.18,-.15,true);obstacle(c,0,-3.16,.92,.45);interact(c,'books','Library Spell Catalog',0,-2.17,1.15);
 const nook=table(p,-4.38,3.10,1.12,.88,.83);book(nook,-.23,.83,.11);potion(nook,.28,.83,-.13,0x73a8c2);obstacle(c,-4.38,3.1,.63,.50);rug(p,-4.0,3.05,2.20,2.0,0x485d78);
 stairsDown(p,hole);obstacle(c,4.45,1.75,.89,1.33);interact(c,'libraryBasement','Stairway Down to Basement',4.45,3.65,1.04,true);
 for(const x of [-4.6,4.6]){const b=box(p,.8,1.35,.05,0x466480,x,2.55,-5.12);box(p,.83,.085,.075,brass,x,1.90,-5.08);const mark=box(p,.26,.26,.07,brass,x,2.62,-5.07);mark.rotation.z=Math.PI/4}
 exit(c);return c.finish('Sanctuary Library',[0,3.24],{basementReturn:[4.45,3.85]});
}
function basement(){
 const c=shell(9.8,8.6,3.3,'basement'),p=c.decor;
 rug(p,-1.9,-.05,3.65,4.05,0x65576e);
 // Recovery bed: turned timber posts, carved headboard, mattress and layered bedding.
 const bed=group(p,-2.65,0,-1.22);
 for(const x of [-.87,.87])for(const z of [-1.43,1.43]){box(bed,.17,.75,.17,wood,x,.375,z);mesh(bed,new T.OctahedronGeometry(.12),0xa78a63,x,.78,z)}
 box(bed,1.92,.22,2.96,0x795539,0,.35,0);box(bed,1.98,.87,.16,0x805c40,0,.67,-1.43);box(bed,1.85,.13,.20,0xb08a61,0,1.11,-1.43);
 box(bed,1.78,.23,2.71,0xd8cdb6,0,.575,0);box(bed,1.80,.115,1.70,0x6588a6,0,.738,.42);box(bed,1.82,.12,.22,0xb8c5cc,0,.75,-.48);
 box(bed,1.44,.17,.55,0xf0e5d0,0,.765,-.94);box(bed,1.83,.40,.15,0x79583b,0,.48,1.42);
 obstacle(c,-2.65,-1.22,1.0,1.52);interact(c,'wakeBed','Recovery Bed',-1.31,-1.20,1.12);
 const night=table(p,-.95,-2.64,.68,.68,.69);potion(night,-.18,.69,-.10,0xb94e55);potion(night,.15,.69,-.12,0x5d93c4);candle(night,.15,.69,.19);obstacle(c,-.95,-2.64,.40,.40);
 // Dresser, folded linen, wash basin and medical supplies.
 const dresser=group(p,1.70,0,-3.45);box(dresser,2.05,1.02,.70,0x77563e,0,.51,0);box(dresser,2.18,.12,.81,0xa9855e,0,1.07,0);for(let i=0;i<3;i++){box(dresser,1.89,.25,.08,0x96704b,0,.23+i*.29,.39);box(dresser,.20,.055,.09,brass,0,.23+i*.29,.46)}for(let i=0;i<3;i++)if(i!==1)potion(dresser,-.75+i*.36,1.13,.10,[0x6f9dc9,0xc16b66,0x78a981][i]);box(dresser,.61,.16,.39,0xd8d0b9,.63,1.21,-.04);obstacle(c,1.7,-3.45,1.1,.42);
 const wash=table(p,3.54,-2.0,.85,.76,.80);cyl(wash,.29,.18,.15,0x697d82,0,.875,0,10);cyl(wash,.23,.23,.018,0x91bfc5,0,.955,0,10);obstacle(c,3.54,-2,.50,.43);
 const reading=table(p,1.40,.10,1.55,.92,.88);openBook(reading,-.23,.88,0);scroll(reading,.45,.88,.16);candle(reading,.51,.88,-.22);obstacle(c,1.4,.1,.85,.52);
 crate(p,-3.75,2.72,.78);obstacle(c,-3.75,2.72,.42,.42);box(p,.74,.12,.58,0xc4bba6,-3.75,.63,2.72);
 // A visible ascending flight, leading into the separately loaded library.
 const stairs=group(p,3.45,0,2.32);stairs.rotation.y=0;
 for(let i=0;i<7;i++){const top=.17*(i+1);box(stairs,1.42,top,.30,0x8b9185,0,top/2,.90-i*.30);box(stairs,1.47,.045,.08,0xb9baa9,0,top+.025,.99-i*.30)}
 for(const s of [-1,1]){box(stairs,.14,1.64,.15,wood,s*.78,.82,-.87);box(stairs,.14,.72,.15,wood,s*.78,.36,.90);const rail=box(stairs,.13,.12,2.14,0xa3845c,s*.78,1.10,0);rail.rotation.x=.49}
 obstacle(c,3.45,2.32,.84,1.05);interact(c,'library','Stairway Up to Library',3.45,3.80,1.05,true);
 c.light(-2,2.1,-1.8,0xffbd7e,13);return c.finish('Library Basement · Rest Area',[3.45,3.80],{wakeSpawn:[-1.31,-1.20]});
}
export function buildInterior(id){if(id==='shop')return potionShop();if(id==='library')return library();if(id==='libraryBasement')return basement();throw Error('Unknown Sanctuary interior '+id)}
