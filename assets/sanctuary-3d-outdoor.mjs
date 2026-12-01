import * as T from 'three';
import {mesh,box,cyl,group,rock,tree,lantern,house,board,batchStatic} from './sanctuary-3d-props.mjs?v=0.355.135';
import {buildShrine,buildBattleground} from './sanctuary-3d-landmarks.mjs?v=0.355.135';
import {addConnectingRoad,addEntranceScenery,roadCenter,roadWidth,earthMaterial} from './sanctuary-3d-road.mjs?v=0.355.173';
import {createShadowling} from './shadowling-3d.mjs?v=0.355.166';
import {insideField,sceneClearer} from './sanctuary-3d-field.mjs?v=0.355.192';
import {addWorkshop,WORKSHOP} from './lorenzo-workshop.mjs?v=0.355.260';
export function buildOutdoor(quest=null,workshop=null){
 const root=new T.Group(),colliders=[],points=[];
 // Faceted ground with smoothly varying color rather than floating flat patches.
 const land=new T.PlaneGeometry(104,88,104,88);land.rotateX(-Math.PI/2);
 const lp=land.getAttribute('position'),colors=[];for(let i=0;i<lp.count;i++){const x=lp.getX(i),z=lp.getZ(i),v=.5+.25*Math.sin(x*.57+z*.23)+.20*Math.cos(z*.63-x*.18);const c=new T.Color(0x354e42).lerp(new T.Color(0x59795b),Math.max(0,Math.min(1,v)));colors.push(c.r,c.g,c.b)}
 land.setAttribute('color',new T.Float32BufferAttribute(colors,3));root.add(new T.Mesh(land,earthMaterial(land)));
 let seed=71;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const paving=group(root),curves=[];
 function path(pts,w){const curve=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(v[0],0,v[1])));curves.push({curve,w})}
 path([[0,12.0],[0,11.5],[-.4,7],[.2,4],[0,1]],2.1);path([[0,1],[-3.6,1.4],[-6.2,.0],[-9,-1.15]],1.8);
 path([[0,1],[1.1,-2.6],[3,-5.1]],1.8);path([[0,1],[4.1,.9],[8,-.6],[12,-1.7]],1.75);
 path([[0,1],[-3.1,3.3],[-6.2,5.5],[-8.35,7.35]],1.65);path([[0,1],[3.1,3.4],[6,5.5],[8.5,7.2]],1.9);path([[0,1],[-1.8,.1],[-2.6,-1.6]],1.5);
 // Northern expansion: generous central avenue and cross street with room for future shops.
 path([[0,1],[-4.6,-2],[-4.6,-8],[-4.6,-13.7],[-4.6,-25.2]],2.3);
 path([[-13,-14.5],[-8,-14.5],[-4.6,-14.5],[2,-14.5],[12,-14.5]],2.1);
 path([[-4.6,-24.2],[1,-24.2],[7,-24.2],[12,-24.2]],2.0);
 path([[-10,-14.5],[WORKSHOP.doorX,WORKSHOP.doorZ]],1.65);
 const pathSamples=curves.flatMap(({curve,w})=>curve.getSpacedPoints(Math.ceil(curve.getLength()*5)).map(q=>[q.x,q.z,w]));
 // Shared staggered lattice: each irregular slab stays inside its own
 // cell, including the bevel. Junctions cannot generate duplicate faces.
 const radius=.30,spacingX=Math.sqrt(3)*radius,spacingZ=1.5*radius;
 const stoneColors=[0x96988d,0x838c87,0xa9a69a,0x767f79,0xb0aa9b,0x8f9388];
 for(let row=-64;row<=36;row++)for(let col=-34;col<=34;col++){
  const cx=(col+(Math.abs(row)%2)*.5)*spacingX,cz=row*spacingZ;
  const edge=.07*Math.sin(cx*5.9+cz*3.8);
  if(cz>=9&&Math.abs(cx)<2.6)continue;
  if(Math.hypot(cx-8.5,cz-7.2)<4.65||Math.hypot(cx-12,cz+4)<2.35)continue;
  if(Math.hypot(cx,cz-1)>2.65+edge&&!pathSamples.some(([px,pz,w])=>Math.hypot(px-cx,pz-cz)<w*.5+edge))continue;
  const shape=new T.Shape(),height=.046+rand()*.012;
  for(let i=0;i<6;i++){
   const a=Math.PI/6+i*Math.PI/3+(rand()-.5)*.06,r=radius*(.77+rand()*.12);
   const x=Math.cos(a)*r,z=Math.sin(a)*r;i?shape.lineTo(x,z):shape.moveTo(x,z);
  }shape.closePath();
  const geom=new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.009,bevelThickness:.012});geom.rotateX(-Math.PI/2);
  mesh(paving,geom,stoneColors[Math.floor(rand()*stoneColors.length)],cx,.019,cz);
 }
 batchStatic(paving);addConnectingRoad(root,0,9,39);
 const nearWorkshop=(x,z)=>Math.abs(x-WORKSHOP.x)<3.4&&Math.abs(z-WORKSHOP.z)<3.1;
 const expansion=(x,z)=>z<-12.3&&z>-28&&Math.abs(x)<15.2;
 const excluded=(x,z)=>nearWorkshop(x,z)||Math.hypot(x+10.5,z-5.2)<3.6||(z>=9&&Math.abs(x-roadCenter(z))<roadWidth(z)+.18)||Math.hypot(x,z-1)<2.9||Math.hypot(x-8.5,z-7.2)<4.75||Math.hypot(x-12,z+4)<2.6||Math.abs(x+9)<3&&Math.abs(z+4.5)<3||Math.abs(x-3)<4.3&&Math.abs(z+9)<3.4||pathSamples.some(([px,pz,w])=>Math.hypot(px-x,pz-z)<w*.62);
 // Batched low-poly grass tufts: blades of different lengths and shades,
 // plus small violet/cream blossoms. No per-blade draw calls.
 const grass=[],grassColors=[],flowers=[],flowerColors=[];
 function triangle(target,cs,a,b,c,color){target.push(...a,...b,...c);for(let i=0;i<3;i++)cs.push(color.r,color.g,color.b)}
 for(let i=0;i<4900;i++){const x=(rand()-.5)*35,z=-30+rand()*63.5;if(excluded(x,z))continue;const n=3+Math.floor(rand()*4),color=new T.Color([0x4b7750,0x628953,0x375f4b,0x74985c,0x517e60][Math.floor(rand()*5)]);
  for(let j=0;j<n;j++){const a=rand()*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a),h=.10+rand()*.26,w=.035+rand()*.035,bx=x+(rand()-.5)*.20,bz=z+(rand()-.5)*.20;triangle(grass,grassColors,[bx-dz*w,.014,bz+dx*w],[bx+dz*w,.014,bz-dx*w],[bx+dx*h*.30,h,bz+dz*h*.30],color)}
  if(i%17===0){const c=new T.Color(i%2?0xd7c6ed:0xf0d8a0),h=.23;for(let j=0;j<5;j++){const a=j*2*Math.PI/5,b=a+.7;triangle(flowers,flowerColors,[x,h,z],[x+Math.cos(a)*.09,h+.04,z+Math.sin(a)*.09],[x+Math.cos(b)*.09,h+.04,z+Math.sin(b)*.09],c)}}
 }
 for(const [v,c] of [[grass,grassColors],[flowers,flowerColors]]){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();root.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1,flatShading:true})))}
 function building(id,label,x,z,w,d,h,c,r,library=false){house(root,x,z,w,d,h,c,r,library);colliders.push({x,z,w:w/2+.45,d:d/2+.34});points.push({id,label,x,z:z+d/2+1.25,r:1.75,door:true})}
 building('shop','Elora’s Potions',-9,-4.5,5.1,4.6,3,0xb7a58a,0x784b73);
 building('library','Sanctuary Library',3,-9,7.6,5.7,4,0xa4b2aa,0x485c8e,true);
 const tailor=group(root,-10.5,0,5.2);tailor.rotation.y=Math.PI/4;house(tailor,0,0,4.2,3.5,2.8,0xb8a18f,0x5b726e);
 const signCanvas=document.createElement('canvas');signCanvas.width=512;signCanvas.height=128;const signCtx=signCanvas.getContext('2d');signCtx.fillStyle='#513b30';signCtx.fillRect(0,0,512,128);signCtx.strokeStyle='#d2b482';signCtx.lineWidth=7;signCtx.strokeRect(6,6,500,116);signCtx.font='bold 48px Georgia';signCtx.textAlign='center';signCtx.fillStyle='#f0dec0';signCtx.fillText('TAILOR',256,80);const signTex=new T.CanvasTexture(signCanvas);signTex.colorSpace=T.SRGBColorSpace;const signMesh=new T.Mesh(new T.PlaneGeometry(2.1,.52),new T.MeshBasicMaterial({map:signTex}));signMesh.position.set(0,2.65,2.04);tailor.add(signMesh);signMesh.userData.ownedTexture=signTex;
 for(let x=-1.5;x<=1.5;x+=1)for(let z=-1.25;z<=1.25;z+=.83)colliders.push({x:-10.5+(x+z)*Math.SQRT1_2,z:5.2+(z-x)*Math.SQRT1_2,w:.7,d:.7});
 points.push({id:'tailor',label:'Sheva’s Tailoring Shop',x:-8.35,z:7.35,r:1.65,door:true});
 const craft=addWorkshop(root,colliders,points);craft.update(workshop);
 const tickShrine=buildShrine(root,colliders,points);
 board(root,-2.6,-2.9);points.push({id:'quests',label:'Quest Board',x:-2.6,z:-1.8,r:1.7});colliders.push({x:-2.6,z:-2.9,w:1,d:.24});
 buildBattleground(root,colliders,points);
 const treePositions=[];
 for(let i=0;i<28;i++){const a=i*Math.PI*2/28,x=Math.cos(a)*17.4,z=Math.sin(a)*13.4;const size=.8+rand()*.65;if(nearWorkshop(x,z)||(z>9&&Math.abs(x)<10)||Math.hypot(x-8.5,z-7.2)<6.25||Math.hypot(x-12,z+4)<3.85)continue;tree(root,x,z,size);treePositions.push([x,z,size]);colliders.push({x,z,w:.65,d:.65});if(i%3===0&&Math.hypot(x*.91-8.5,z*.91-7.2)>5.15)rock(root,x*.91,z*.91,.6)}
 for(const [x,z] of [[-14,-6],[-13,5],[-9,9],[-5,10],[14,8],[15,-7],[-6,-10],[8,-12]]){const size=.8+rand()*.4;if(expansion(x,z)||nearWorkshop(x,z)||Math.hypot(x+10.5,z-5.2)<4.2||Math.hypot(x-8.5,z-7.2)<6.25||Math.hypot(x-12,z+4)<3.85)continue;tree(root,x,z,size);treePositions.push([x,z,size]);colliders.push({x,z,w:.75,d:.75});rock(root,x+1.1,z+.4,.4)}
 // Continuous natural boundary, with a rock barricade and two layered
 // woodland belts. Ground continues far past the playable area, so no
 // platform edge or empty space is visible even on landscape screens.
 const boundary=group(root),forest=group(root);
 let borderSeed=1047;const br=()=>{borderSeed=(Math.imul(borderSeed,1664525)+1013904223)>>>0;return borderSeed/4294967296};
 function boundaryRock(x,z,s){
  const r=rock(boundary,x,z,s);r.scale.set(1.13,.94,.88);r.position.y=s*.42;
  colliders.push({x,z,w:s*.94,d:s*.76});
 }
 function borderTree(x,z,s,solid){
  tree(solid?boundary:forest,x,z,s);
  if(solid){treePositions.push([x,z,s]);colliders.push({x,z,w:.48*s,d:.48*s});}
 }
 // Keep the library back wall and the arena approach intact. All gaps
 // between individual boulders are backed by the solid perimeter bounds.
 for(const sign of [-1,1]){
  for(let x=-17.8;x<=17.9;x+=1.72){
   const z=(sign<0?-30.65:13.65)+sign*.18*Math.sin(x*.8);
   if(sign===1&&Math.abs(x)<10)continue;boundaryRock(x,z,1.03+br()*.34);
   if(Math.round((x+18)/1.72)%2===0)borderTree(x+.3,z+sign*.93,1.12+br()*.48,true);
  }
  for(let z=-29.5;z<=12.8;z+=1.72){
   const x=sign*(17.55+.19*Math.sin(z*.9));
   boundaryRock(x,z,1.04+br()*.34);
   if(Math.round((z+13)/1.72)%2===0)borderTree(x+sign*.95,z+.2,1.12+br()*.48,true);
  }
 }
 // Outer forest is decorative only, never part of the navigable map.
 for(const sign of [-1,1]){
  for(let row=0;row<3;row++){
   const zz=sign<0?-33.9-row*4.0:16.9+row*4.0;
   for(let x=-27;x<=27;x+=3.8){const xx=x+(br()-.5)*1.8,z=zz+(br()-.5)*1.8,s=1.05+br()*.8;if(sign===1&&Math.abs(xx)<10)continue;borderTree(xx,z,s,false)}
   const xx=sign*(21+row*4.0);
   for(let z=-32;z<=15;z+=3.8)borderTree(xx+(br()-.5)*1.8,z+(br()-.5)*1.8,1.0+br()*.85,false);
  }
 }
 batchStatic(boundary);batchStatic(forest);
 // Place lamps on grass only: clearance from paving, canopy, buildings,
 // shrine and arena. Prefer specific path verges and the quest board.
 const lamps=[];
 function validLamp(x,z){
  return !nearWorkshop(x,z)&&Math.hypot(x,z-1)>3.45&&Math.hypot(x-8.5,z-7.2)>5.20&&Math.hypot(x-12,z+4)>2.95
   &&pathSamples.every(([px,pz,w])=>Math.hypot(px-x,pz-z)>w*.5+.65)
   &&treePositions.every(([tx,tz,s])=>Math.hypot(tx-x,tz-z)>1.34*s+.65)
   &&colliders.every(c=>Math.abs(c.x-x)>c.w+.64||Math.abs(c.z-z)>c.d+.64)
   &&lamps.every(([lx,lz])=>Math.hypot(lx-x,lz-z)>2.45);
 }
 for(const [px,pz] of [[-4.3,-2.8],[-7.2,1.6],[-2.4,5.2],[3.7,1.0],[5.2,-4.6],[10.3,1.5],[3.1,6.5],[-10.8,-.2],[-6.3,-11.5],[-6.5,-18],[-2.8,-20],[4,-16],[10,-16]]){
  let best=null,dist=Infinity;for(let dx=-6;dx<=6;dx++)for(let dz=-6;dz<=6;dz++){const x=px+dx*.2,z=pz+dz*.2,d=Math.hypot(dx,dz);if(d<dist&&validLamp(x,z)){best=[x,z];dist=d}}
  if(best){const [x,z]=best;lantern(root,x,z);lamps.push(best);colliders.push({x,z,w:.31,d:.31});}
 }
 addEntranceScenery(root,0,colliders);
 points.push({id:'footExit',label:'Road out of Lupen’s Sanctuary',x:0,z:11.3,r:1.35});
 const base={root,colliders,points,bounds:{x:16.0,z:30.0},walkBounds:(x,z)=>Math.abs(x)<=16&&z>=-29&&z<=12,spawn:[0,9],title:'Lupen’s Sanctuary',tick:tickShrine,updateWorkshop:craft.update};
 if(!quest||quest.stage<1||quest.stage>3)return base;
 const actors=group(root),rogues=[],loot=[],clearer=sceneClearer(root,{center:{value:new T.Vector2()},fade:{value:0}},loot);
 const clear=(x,z)=>Math.abs(x)<14.8&&Math.abs(z)<10.7&&!colliders.some(c=>Math.abs(x-c.x)<c.w+.55&&Math.abs(z-c.z)<c.d+.55);
 const anchors=[];for(let z=-9;z<=9;z+=2.8)for(let x=-13;x<=13;x+=3.1)if(clear(x,z)&&Math.hypot(x,z-10)>3)anchors.push([x,z]);
 for(let i=anchors.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[anchors[i],anchors[j]]=[anchors[j],anchors[i]]}
 let progress=quest;
 for(let i=0;i<Math.min(16,anchors.length);i++){
  const id='invasion'+i,anchor=anchors[i],model=createShadowling(T),actor=group(actors);actor.add(model.root);actor.position.set(anchor[0],0,anchor[1]);actor.rotation.y=rand()*6.28;model.root.scale.setScalar(.85);
  const cone=new T.Mesh(new T.CircleGeometry(3.2,28,Math.PI/2-.55,1.1),new T.MeshBasicMaterial({color:0xb960df,opacity:.16,transparent:true,side:T.DoubleSide,depthWrite:false}));cone.rotation.x=Math.PI/2;cone.position.y=.17;actor.add(cone);
  let kind='Idle',time=0;rogues.push({id,actor,rig:model.root,cone,look:{variant:'shadowling',secondary:['fire','water','earth','wind','ice','lightning','nature'][i%7]},anchor,corrupt:true,goal:null,wait:0,ready:0,mixer:{update(dt){time+=dt;model.pose(kind,time)},stopAllAction(){}},play(name){if(name!==kind){kind=name;time=0}}});
 }
 const alive=r=>progress.stage<3&&Number(r.id.slice(8))<(progress.target||4)&&!(progress.kills||[]).includes(r.id);
 function patrol(r,dt){const p=r.actor.position;r.wait-=dt;if(!r.goal||r.wait<0){const x=r.anchor[0]+(Math.random()-.5)*3,z=r.anchor[1]+(Math.random()-.5)*3;r.goal=clear(x,z)?[x,z]:r.anchor;r.wait=2+Math.random()*3}const dx=r.goal[0]-p.x,dz=r.goal[1]-p.z,d=Math.hypot(dx,dz);if(d>.12){r.actor.rotation.y=Math.atan2(dx,dz);const step=Math.min(d,dt*.75),x=p.x+dx/d*step,z=p.z+dz/d*step;if(clear(x,z)){p.x=x;p.z=z;r.play('Walk')}else{r.goal=null;r.play('Idle')}}else r.play('Idle');r.mixer.update(dt)}
 function update(dt,p,allow,detect){for(const r of rogues){r.actor.visible=alive(r);r.cone.visible=r.actor.visible;if(!r.actor.visible)continue;patrol(r,dt);const dx=p.x-r.actor.position.x,dz=p.z-r.actor.position.z,d=Math.hypot(dx,dz),dot=(dx*Math.sin(r.actor.rotation.y)+dz*Math.cos(r.actor.rotation.y))/Math.max(d,.001);if(allow&&d<3.2&&(d<.7||dot>.85)){detect(r);return}}}
 return {...base,actors,rogues,loot,title:'Lupen’s Sanctuary · Shadowling invasion',update,updateQuest(q){progress=q;for(const r of rogues)r.actor.visible=alive(r)},fieldPatrol(dt,center,joined,admit){for(const r of rogues){r.cone.visible=false;r.actor.visible=alive(r)&&!joined.has(r.id);if(!r.actor.visible)continue;patrol(r,dt);if(insideField(r.actor.position.x,r.actor.position.z,center)&&admit(r))r.actor.visible=false}},prepareBattle(center,camera,slots){clearer.begin(center,camera,slots)},fadeBattle(v){clearer.fade(v)},restoreBattle(rogue,won,joined){clearer.finish();for(const r of rogues){r.actor.visible=alive(r)&&!(won&&joined.has(r.id));r.cone.visible=r.actor.visible}},dispose(){clearer.finish()}};

}
