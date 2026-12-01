import * as T from 'three';
import {mesh,box,cyl,group,rock,lantern,roof,batchStatic} from './sanctuary-3d-props.mjs?v=0.355.135';
import {deadTree,forestGrass} from './sanctuary-3d-routes.mjs?v=0.355.174';
import {earthMaterial} from './sanctuary-3d-road.mjs?v=0.355.173';
import {fieldProp,sceneClearer,insideField} from './sanctuary-3d-field.mjs?v=0.355.192';
import {configureWizardModel} from './wizard-3d-model.mjs?v=0.355.135';
import {CORRUPT_VARIANTS,corruptWizardModel} from './wizard-3d-corrupt.mjs?v=0.355.159';
import {createShadowling} from './shadowling-3d.mjs?v=0.355.166';
import {buildShrine} from './sanctuary-3d-landmarks.mjs?v=0.355.211';
export const LOKIN_TOWN_SPAWN=[0,-35],LOKIN_TOWN_RETURN=[0,-38];
export function townWalkable(x,z){return Math.abs(x)<=30&&Math.abs(z)<=39}
const hash=(x,z,n=0)=>{const v=Math.sin(x*127.1+z*311.7+n*74.7)*43758.5453;return v-Math.floor(v)};
const plazaZ=11;
// Five homes arranged as in the town sketch: two left, three right.
// Their facades face south (+Z); the chapel faces east (+X) into the plaza.
const HOUSES=[
 [-15,-21,6.2,7.2,3.4,'cottage'],
 [15,-27,7.0,7.0,4.8,'tall'],
 [16,-8,8.6,6.0,3.6,'wide'],
 [-16,26,7.5,7.0,3.9,'timber'],
 [16,26,7.0,8.0,4.1,'stone']
];
const CHAPEL=Object.freeze({x:-18,z:plazaZ,w:12,d:10,h:6.8,yaw:Math.PI/2});
const CHAPEL_DOOR=Object.freeze({x:CHAPEL.x+CHAPEL.d/2+1.15,z:CHAPEL.z});
const doorApproaches=[...HOUSES.map(([x,z,w,d])=>({x,z:z+d/2+1.85,w:2.65,d:2.35})),{x:CHAPEL_DOOR.x+.6,z:CHAPEL_DOOR.z,w:2.65,d:3.0}];
const streets=[{ax:0,az:-39,bx:0,bz:39,r:3.8},...doorApproaches.slice(0,5).map(a=>({ax:0,az:a.z,bx:a.x,bz:a.z,r:2.3})),{ax:CHAPEL_DOOR.x,az:plazaZ,bx:-6,bz:plazaZ,r:2.65}];
function segmentDistance(x,z,s){const dx=s.bx-s.ax,dz=s.bz-s.az,t=Math.max(0,Math.min(1,((x-s.ax)*dx+(z-s.az)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-s.ax-t*dx,z-s.az-t*dz)}
export function roadAt(x,z,pad=0){return Math.hypot(x,z-plazaZ)<10.8+pad||streets.some(s=>segmentDistance(x,z,s)<s.r+pad)||doorApproaches.some(a=>Math.abs(x-a.x)<a.w+pad&&Math.abs(z-a.z)<a.d+pad)}
function footprint(x,z,w,d,yaw=0){return {x,z,w:(Math.abs(Math.cos(yaw))*w+Math.abs(Math.sin(yaw))*d)/2+.4,d:(Math.abs(Math.sin(yaw))*w+Math.abs(Math.cos(yaw))*d)/2+.4}}
const buildingFootprints=[...HOUSES.map(([x,z,w,d])=>footprint(x,z,w,d)),footprint(CHAPEL.x,CHAPEL.z,CHAPEL.w,CHAPEL.d,CHAPEL.yaw)];
const inFootprint=(x,z,c,pad=0)=>Math.abs(x-c.x)<c.w+pad&&Math.abs(z-c.z)<c.d+pad;
const STYLES={
 cottage:{wall:0x837467,roof:0x504144,pitch:1.6,window:.76,chimney:true},
 tall:{wall:0x737b7b,roof:0x3b4959,pitch:2.45,window:.83,upper:true},
 wide:{wall:0x807b6b,roof:0x615345,pitch:1.15,window:1.25,awning:true},
 timber:{wall:0x766c59,roof:0x414a43,pitch:1.95,window:.84,beams:true},
 stone:{wall:0x858681,roof:0x4b3f52,pitch:1.8,window:.68,buttress:true}
};
function ruin(p,x,z,w,d,h,yaw,seed,cathedral=false,style='cottage'){
 const design=STYLES[style]||STYLES.cottage;
 const g=group(p,x,0,z);g.rotation.y=yaw;const front=d/2,wall=cathedral?0x777775:design.wall,trim=0x3b3936;
 box(g,w+.35,.24,d+.35,0x656968,0,.12,0);box(g,w,h,d,wall,0,h/2+.24,0);
 for(let row=0;row<Math.floor(h/.55);row++)for(let i=0;i<Math.floor(w/.85);i++){if(hash(i,row,seed)<.28)continue;box(g,.78,.46,.09,[0x77736a,0x66645e,0x868077][(i+row)%3],-w/2+.45+i*.85,.49+row*.55,front+.015)}
 for(const s of [-1,1]){
  box(g,cathedral?1.2:design.window,cathedral?2.6:style==='tall'?1.65:1.25,.13,0x19222a,s*w*.30,h*.56,front+.10);
  for(let j=0;j<2;j++){const b=box(g,cathedral?1.6:1.15,.16,.12,trim,s*w*.30,h*.56+j*.4-.2,front+.20);b.rotation.z=(j?-.25:.32)}
  const beam=box(g,.20,h,.22,trim,s*(w/2-.15),h/2+.24,front+.11);beam.rotation.z=s*.025;
 }
 box(g,cathedral?2.4:1.25,cathedral?3.5:2.1,.18,0x26292a,0,cathedral?1.93:1.3,front+.12);
 // Broken boards remain beside, not across, the door opening.
  for(const s of [-1,1]){const b=box(g,cathedral?.88:.48,.17,.17,0x51463a,s*(cathedral?1.61:.88),.79+(s>0?.32:0),front+.25);b.rotation.z=s*.60}
  box(g,cathedral?3.0:1.65,.13,.72,0x656968,0,.065,front+.48);
  if(cathedral){for(const s of [-1,1])box(g,.19,3.64,.19,0x969081,s*1.31,1.96,front+.18);box(g,2.81,.20,.20,0x969081,0,3.77,front+.18)}
 roof(g,w+.65,d+.65,cathedral?3.5:design.pitch,h+.24,cathedral?0x3d4149:design.roof);
 if(!cathedral){
  if(design.chimney){box(g,.75,1.55,.75,0x66564d,-w*.27,h+.9,-.7);box(g,.94,.20,.94,0x8b7765,-w*.27,h+1.65,-.7);}
  if(design.upper){for(const sx of [-1,1]){box(g,.76,.90,.11,0x222832,sx*w*.24,h-.52,front+.12);box(g,.98,.12,.24,0x55504d,sx*w*.24,h-1.02,front+.18);}box(g,w+.12,.17,.22,0x504944,0,h*.64,front+.14);}
  if(design.awning){const aw=box(g,w*.64,.15,.76,0x51483e,0,2.72,front+.28);aw.rotation.x=-.16;for(const sx of [-1,1]){const beam=box(g,.12,.60,.12,trim,sx*w*.29,2.43,front+.28);beam.rotation.x=sx*.28;}}
  if(design.beams){for(const sx of [-1,1]){box(g,.17,h,.19,0x534239,sx*w*.34,h/2+.24,front+.15);const brace=box(g,.16,1.5,.19,0x534239,sx*w*.40,h-.80,front+.15);brace.rotation.z=sx*.64;}box(g,w+.05,.16,.18,0x534239,0,h-.25,front+.14);}
  if(design.buttress){for(const sx of [-1,1]){box(g,.46,h*.72,.42,0x696d68,sx*(w/2-.22),h*.36+.24,front+.08);box(g,.63,.21,.55,0x9a998d,sx*(w/2-.22),h*.72+.24,front+.08);}box(g,1.65,.20,.24,0x929185,0,2.45,front+.16);}
 }
 for(let i=0;i<5;i++){const r=box(g,.7+hash(i,seed)*.5,.11,.55,0x252b32,(hash(i,seed,1)-.5)*w,h+.34,front+.3);r.rotation.set(.25,0,hash(i,seed,3)*.3)}
 for(let i=0;i<8;i++){const rx=(hash(i,seed,4)-.5)*(w+1);if(Math.abs(rx)<(cathedral?1.8:1.15))continue;const r=rock(g,rx,front+.65+hash(i,seed,5)*.8,.16+hash(i,seed,6)*.32);r.rotation.y=i}
 if(cathedral){for(const s of [-1,1]){box(g,2.8,8,3.1,0x6d7073,s*w*.39,4,-d*.25);cyl(g,0,2.1,4.3,0x343943,s*w*.39,10.15,-d*.25,5)}mesh(g,new T.TorusGeometry(1.03,.16,5,18),0x969081,0,h*.76,front+.14);mesh(g,new T.CircleGeometry(.86,12),0x222837,0,h*.76,front+.16)}
 return g;
}
export function buildLokinTown(asset,storageKey='wizardry.lokin.town.test',preview=false,quest=null){
 const root=new T.Group(),scenery=group(root),actors=group(root),colliders=[],rogues=[],loot=[],lamps=[],points=[{id:'townReturn',label:'Return to the road',x:0,z:-38,r:1.6,door:true},{id:'cathedral',label:'Lokin Cathedral',x:CHAPEL_DOOR.x,z:CHAPEL_DOOR.z,r:1.8,door:true}],uniforms={center:{value:new T.Vector2()},fade:{value:0}},clearer=sceneClearer(root,uniforms,loot);
 const shrineX=-7,shrineZ=-34,activeShrine=group(root),ruinedShrine=group(root,shrineX,0,shrineZ),shrinePoints=[];const tickShrine=buildShrine(activeShrine,[],shrinePoints,shrineX,shrineZ,'lokinShrine');const shrinePoint={...shrinePoints[0]};points.push(shrinePoint);colliders.push({x:shrineX,z:shrineZ,w:1.3,d:1.3});cyl(ruinedShrine,2.27,2.36,.18,0x565b60,0,.09,0,12);cyl(ruinedShrine,1.9,2.12,.16,0x747575,0,.26,0,12);for(let i=0;i<8;i++){const a=i*Math.PI/4;const rubble=box(ruinedShrine,.52,.32,.45,0x55595b,Math.sin(a)*1.4,.35,Math.cos(a)*1.4);rubble.rotation.set(.2*i,a,.3*i)}box(ruinedShrine,.45,.9,.48,0x666a6e,-1,.65,-1.3).rotation.z=.18;box(ruinedShrine,.45,.55,.48,0x666a6e,1,.45,-1.3).rotation.z=-.3;mesh(ruinedShrine,new T.OctahedronGeometry(.29),0x34454b,.35,.34,.25).rotation.z=.8;function updateQuest(q){const repaired=!!q?.shrine;activeShrine.visible=repaired;ruinedShrine.visible=!repaired;shrinePoint.label=repaired?'Teleportation Shrine':'Repair Teleportation Shrine'}updateQuest(quest);
 const anchors=[[-7,-24],[9,-12],[-8,5],[11,21]],shadowAnchors=[[-8,-9],[10,2],[-8,25],[6,-31]];
 const land=new T.PlaneGeometry(150,170,100,110);land.rotateX(-Math.PI/2);const pos=land.getAttribute('position'),colors=[];for(let i=0;i<pos.count;i++){const c=forestGrass(pos.getX(i)-45,pos.getZ(i),1);colors.push(c.r,c.g,c.b)}land.setAttribute('color',new T.Float32BufferAttribute(colors,3));root.add(new T.Mesh(land,earthMaterial(land)));
 const paving=group(root),r=.30,dx=Math.sqrt(3)*r,dz=.45,palette=[0x777975,0x747b79,0x95958a,0x656a67,0x8a8479,0x777d7a];
 for(let row=-100;row<=100;row++)for(let col=-65;col<=65;col++){
  const x=(col+(Math.abs(row)%2)*.5)*dx,z=row*dz;if(!townWalkable(x,z)||!roadAt(x,z)||buildingFootprints.some(c=>inFootprint(x,z,c,-.12))||Math.hypot(x,z-plazaZ)<3.1||hash(col,row,1)<.065)continue;
  const sh=new T.Shape();for(let k=0;k<6;k++){const a=Math.PI/6+k*Math.PI/3,rr=r*(.91+hash(col,row,k+13)*.07);k?sh.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):sh.moveTo(Math.cos(a)*rr,Math.sin(a)*rr)}sh.closePath();const geo=new T.ExtrudeGeometry(sh,{depth:.037,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.009,bevelThickness:.008});geo.rotateX(-Math.PI/2);mesh(paving,geo,palette[Math.floor(hash(col,row,31)*palette.length)],x,.008,z);
  if(hash(col,row,4)<.19){const crack=box(paving,.025,.005,.34,0x353b3b,x,.055,z);crack.rotation.y=hash(col,row,7)*6.28}
 }
 batchStatic(paving);
 const houses=HOUSES;
 for(const [i,v] of houses.entries()){const [x,z,w,d,h,style]=v;const g=fieldProp(root,x,z);ruin(g,x,z,w,d,h,0,i+1,false,style);batchStatic(g);colliders.push(buildingFootprints[i]);if(i<2)points.push({id:i===0?'shevaHouse':'keyHouse',label:'Abandoned house',x,z:z+d/2+1.15,r:1.2,door:true})}
 const {x:cx,z:cz,w:cw,d:cd,h:ch}=CHAPEL;
  const cathedral=fieldProp(root,cx,cz);ruin(cathedral,cx,cz,cw,cd,ch,CHAPEL.yaw,90,true);batchStatic(cathedral);colliders.push(buildingFootprints.at(-1));
 const fountain=fieldProp(root,0,plazaZ);const basin=group(fountain,0,0,plazaZ);
 cyl(basin,3.25,3.55,.24,0x686f70,0,.12,0,14);cyl(basin,2.85,2.85,.15,0x3b5053,0,.25,0,14);
 for(let i=0;i<14;i++){const a=i*Math.PI*2/14,m=box(basin,1.34,.64,.40,i%3===0?0x727776:0x8a8981,Math.sin(a)*3,.54,Math.cos(a)*3);m.rotation.y=a}
 const water=new T.Mesh(new T.CircleGeometry(2.77,40),new T.MeshStandardMaterial({color:0x354c50,roughness:.31,metalness:.12}));water.rotation.x=-Math.PI/2;water.position.y=.47;basin.add(water);cyl(basin,.62,.92,1.7,0x777a77,0,.93,0,8);cyl(basin,1.28,.72,.20,0x838783,0,1.85,0,10);cyl(basin,.17,.25,.38,0x60666a,0,2.06,0,6);colliders.push({x:0,z:plazaZ,w:3.12,d:3.12});
 const clearPlace=(x,z)=>!doorApproaches.some(a=>Math.abs(x-a.x)<a.w+.4&&Math.abs(z-a.z)<a.d+.4)&&!colliders.some(c=>Math.abs(x-c.x)<c.w+1.0&&Math.abs(z-c.z)<c.d+1.0)&&![...anchors,...shadowAnchors].some(a=>Math.hypot(x-a[0],z-a[1])<2.7);
 for(let i=0;i<120;i++){const x=(hash(i,1)-.5)*76,z=(hash(i,2)-.5)*96;if(roadAt(x,z,1.7)||!clearPlace(x,z))continue;const g=fieldProp(root,x,z),s=.75+hash(i,4)*.55;deadTree(g,x,z,s,i+1200);batchStatic(g);if(townWalkable(x,z))colliders.push({x,z,w:.5*s,d:.5*s})}
 for(let i=0;i<850;i++){const x=(hash(i,5)-.5)*68,z=(hash(i,6)-.5)*83;if(!clearPlace(x,z)||Math.hypot(x,z-plazaZ)<3.6)continue;if(roadAt(x,z,1.15))continue;const twig=box(scenery,.045,.045,.18+hash(i,8)*.35,0x54483b,x,.036,z);twig.rotation.y=hash(i,9)*6.28;for(let j=0;j<3;j++){const weed=mesh(scenery,new T.ConeGeometry(.038,.16+hash(i,j,10)*.17,3),j%2?0x676647:0x77705a,x+j*.06,.09,z);weed.rotation.z=(j-1)*.25}}
 batchStatic(scenery);
 for(const [x,z] of [[6,-35],[-6,-25],[6,-14],[-6,-6],[-8,2],[11,11],[-6,24],[6,24],[-7,36],[7,36]]){if(roadAt(x,z,.9)||!clearPlace(x,z))continue;const g=fieldProp(root,x,z),l=lantern(g,x,z);lamps.push(l);const glow=l.children.find(n=>n.isMesh&&n.material?.blending===T.AdditiveBlending);if(glow){glow.position.y=.14;glow.renderOrder=2;glow.material.depthWrite=false}colliders.push({x,z,w:.43,d:.43})}
 const bases=new Set();asset.scene.traverse(n=>{if(n.isMesh)bases.add(n.geometry)});
 const readCooldown=id=>{if(preview)return 0;try{return Number(localStorage.getItem(storageKey+'.'+id))||0}catch{return 0}};
 const setCooldown=(id,ms)=>{if(preview)return;try{localStorage.setItem(storageKey+'.'+id,String(Date.now()+ms))}catch{}};
 const clear=(x,z)=>townWalkable(x,z)&&!colliders.some(c=>Math.abs(x-c.x)<c.w+.4&&Math.abs(z-c.z)<c.d+.4);
 const lineClear=(a,b)=>!colliders.some(c=>{for(let i=1;i<12;i++){const t=i/12;if(Math.abs(a.x+(b.x-a.x)*t-c.x)<c.w&&Math.abs(a.z+(b.z-a.z)*t-c.z)<c.d)return true}return false});
 function spawnCorrupt(i,anchor){
  const rig=asset.scene.clone(true),materials=new Map();rig.traverse(n=>{if(n.isMesh){const copy=m=>{if(!materials.has(m))materials.set(m,m.clone());return materials.get(m)};n.material=Array.isArray(n.material)?n.material.map(copy):copy(n.material)}});
  const look={...CORRUPT_VARIANTS[i%CORRUPT_VARIANTS.length].look},fields={};for(const [k,v] of Object.entries(look))fields[k]={value:v};for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:true};
  const cfg=configureWizardModel(T,{scene:rig},k=>fields[k]||(fields[k]={}));for(const f of Object.values(fields))f.oninput?.();corruptWizardModel(T,rig,cfg.staffNode,look.corruptStyle);
  const actor=group(actors);actor.add(rig);actor.position.set(anchor[0],0,anchor[1]);actor.rotation.y=i*1.7+Math.PI/2;
  const cone=new T.Mesh(new T.CircleGeometry(4.1,28,Math.PI/2-.55,1.10),new T.MeshBasicMaterial({color:0xbc69df,opacity:.15,transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3}));cone.rotation.x=Math.PI/2;cone.position.y=.17;cone.renderOrder=3;actor.add(cone);
  const mixer=new T.AnimationMixer(rig);let current=null,clip='';const play=name=>{if(clip===name)return;const next=mixer.clipAction(T.AnimationClip.findByName(asset.animations,name));next.reset().play();if(current)current.crossFadeTo(next,.18,false);current=next;clip=name};
  const id='corrupt'+(i+9);return {id,corrupt:true,actor,rig,cone,look,anchor:anchor.slice(),mixer,play,goal:null,wait:0,ready:readCooldown(id)};
 }
 for(let i=0;i<anchors.length;i++)rogues.push(spawnCorrupt(i,anchors[i]));
 for(let i=0;i<shadowAnchors.length;i++){
  const anchor=shadowAnchors[i],model=createShadowling(T),actor=group(actors);actor.add(model.root);actor.position.set(anchor[0],0,anchor[1]);actor.rotation.y=i*1.6;model.root.scale.setScalar(.82);
  const cone=new T.Mesh(new T.CircleGeometry(4.1,28,Math.PI/2-.55,1.10),new T.MeshBasicMaterial({color:0xbc69df,opacity:.15,transparent:true,side:T.DoubleSide,depthWrite:false}));cone.rotation.x=Math.PI/2;cone.position.y=.17;actor.add(cone);
  let kind='Idle',time=0;const id='shadowling'+i;
  rogues.push({id,corrupt:true,actor,rig:model.root,model,cone,look:{variant:'shadowling'},anchor:anchor.slice(),mixer:{update(dt){time+=dt;model.pose(kind,time)},stopAllAction(){}},play(name){if(kind!==name){kind=name;time=0}},goal:null,wait:0,ready:readCooldown(id)});
 }
 function patrol(r,dt){
  const p=r.actor.position;r.wait-=dt;
  if(!r.goal||r.wait<0){const x=r.anchor[0]+(Math.random()-.5)*9,z=r.anchor[1]+(Math.random()-.5)*9;r.goal=clear(x,z)?[x,z]:r.anchor;r.wait=3+Math.random()*4}
  const dx=r.goal[0]-p.x,dz=r.goal[1]-p.z,d=Math.hypot(dx,dz);let walking=false;
  if(d>.15){const yaw=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(yaw-r.actor.rotation.y),Math.cos(yaw-r.actor.rotation.y));r.actor.rotation.y+=delta*Math.min(1,dt*5);const distance=Math.min(d,dt*.85),x=p.x+dx/d*distance,z=p.z+dz/d*distance;if(clear(x,z)){p.x=x;p.z=z;walking=true}else r.goal=null}
  r.play(walking?'Walk':'Idle');r.mixer.update(dt);
 }
 function update(dt,player,allow,detect){
  for(const r of rogues){r.actor.visible=Date.now()>=r.ready;r.cone.visible=true;if(!r.actor.visible)continue;patrol(r,dt);
   const p=r.actor.position,px=player.x-p.x,pz=player.z-p.z,dist=Math.hypot(px,pz),dot=(px*Math.sin(r.actor.rotation.y)+pz*Math.cos(r.actor.rotation.y))/Math.max(dist,.001);
   if(allow&&dist<4.1&&(dist<.65||dot>Math.cos(.55))&&lineClear(p,player)){detect(r);return}
  }
 }
 function fieldPatrol(dt,center,joined,admit){
  for(const r of rogues){r.cone.visible=false;if(joined.has(r.id)){r.actor.visible=false;continue}r.actor.visible=Date.now()>=r.ready;if(!r.actor.visible)continue;patrol(r,dt);if(insideField(r.actor.position.x,r.actor.position.z,center)){admit(r);r.actor.visible=false}}
 }
 return {root,actors,colliders,points,rogues,loot,bounds:{x:30,z:39},walkBounds:townWalkable,spawn:LOKIN_TOWN_SPAWN.slice(),title:'Lokin · Fallen Sanctuary',tick:t=>{if(activeShrine.visible)tickShrine(t)},updateQuest,update,fieldPatrol,
  prepareBattle(center,camera,slots){clearer.begin(center,camera,slots)},fadeBattle(amount){clearer.fade(amount)},
  restoreBattle(rogue,won,joined=new Set([rogue.id])){clearer.finish();for(const l of lamps)l.visible=true;actors.visible=true;for(const r of rogues){r.cone.visible=true;if(joined.has(r.id)){r.actor.position.set(r.anchor[0],0,r.anchor[1]);r.goal=null;r.wait=0;if(won){r.ready=Date.now()+60000;setCooldown(r.id,60000)}}r.actor.visible=Date.now()>=r.ready}},
  dispose(){clearer.finish();for(const r of rogues){r.mixer.stopAllAction();r.rig.traverse(n=>{if(n.isMesh){if(!bases.has(n.geometry))n.geometry.dispose();for(const m of Array.isArray(n.material)?n.material:[n.material])m.dispose()}});r.cone.geometry.dispose();r.cone.material.dispose()}root.remove(actors)}
 };

}
