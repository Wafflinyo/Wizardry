import * as T from 'three';
import {mesh,box,cyl,group,rock,lantern,roof,batchStatic} from './sanctuary-3d-props.mjs?v=0.355.135';
import {deadTree,forestGrass} from './sanctuary-3d-routes.mjs?v=0.355.174';
import {earthMaterial} from './sanctuary-3d-road.mjs?v=0.355.173';
import {fieldProp,sceneClearer,insideField} from './sanctuary-3d-field.mjs?v=0.355.248';
import {configureWizardModel} from './wizard-3d-model.mjs?v=0.355.135';
import {CORRUPT_VARIANTS,corruptWizardModel} from './wizard-3d-corrupt.mjs?v=0.355.159';
import {createShadowling} from './shadowling-3d.mjs?v=0.355.166';
import {createHalaGhoul} from './hala-ghoul-3d.mjs?v=0.355.220';
import {YELVIN_LOOK,applyYelvinModel} from './yelvin-3d.mjs?v=0.355.193';
export const CHAPEL_ENTRY=[0,12.2],CHAPEL_STAIRS=[9,-12],MAZE_ENTRY=[-12,12],BOSS_GATE=[12,-12],BOSS_ENTRY=[0,10.5],HALA_GATE=[-7.2,-7.2],REST_GATE=[7.2,7.2];
export function mazeWalls(){
 const n=6,step=4.8,origin=-12,visited=new Set(),open=new Set(),key=(a,b)=>[a,b].sort().join(':');
 let seed=93421;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const visit=(x,z)=>{const id=z*n+x;visited.add(id);const dirs=[[1,0],[-1,0],[0,1],[0,-1]];for(let i=3;i>0;i--){const j=Math.floor(rnd()*(i+1));[dirs[i],dirs[j]]=[dirs[j],dirs[i]];}for(const [dx,dz] of dirs){const xx=x+dx,zz=z+dz,to=zz*n+xx;if(xx<0||xx>=n||zz<0||zz>=n||visited.has(to))continue;open.add(key(id,to));visit(xx,zz);}};
 visit(0,5);const walls=[];for(let z=0;z<n;z++)for(let x=0;x<n;x++){const cx=origin+x*step,cz=origin+z*step,id=z*n+x;if(x<n-1&&!open.has(key(id,id+1)))walls.push({x:cx+step/2,z:cz,w:.22,d:step/2+.22});if(z<n-1&&!open.has(key(id,id+n)))walls.push({x:cx,z:cz+step/2,w:step/2+.22,d:.22});}return walls;
}
export function buildChapel(asset,kind,storageKey,preview=false,partySize=1){
 const root=new T.Group(),actors=group(root),scenery=group(root),colliders=[],rogues=[],loot=[],points=[],lamps=[];
 const maze=kind==='chapelBasement',rest=kind==='chapelRest',hala=kind==='halaChamber',boss=kind==='chapelBoss'||hala,bounds={x:rest?4.5:maze?14.1:14,z:rest?5:maze?14.1:16},townWalkable=(x,z)=>Math.abs(x)<=bounds.x&&Math.abs(z)<=bounds.z;
 const uniforms={center:{value:new T.Vector2()},fade:{value:0}},clearer=sceneClearer(root,uniforms,loot,{fullArena:true,exclude:[actors]});
 const anchors=maze||boss||rest?[]:[[-10,3],[9,-7]],shadowAnchors=maze||hala||rest?[]:boss?[[5,-5],[-5,-5],[7,-1]].slice(0,Math.min(3,partySize)):[[-9,-7],[10,8],[0,-1]];
 const floor=group(root);floor.userData.fieldGround=true;if(boss)box(floor,42,.12,42,0x55515c,0,-.13,0);for(let z=-Math.ceil(bounds.z);z<=bounds.z;z+=1.2)for(let x=-Math.ceil(bounds.x);x<=bounds.x;x+=1.2)box(floor,1.18,.08,1.18,((Math.round(x*10)+Math.round(z*10))%3===0)?0x53545d:0x44464f,x,-.05,z);
 batchStatic(floor);
 const mazeTextures=[],mazeMaterials=[];let wallIndex=0;
 function artworkTexture(kind){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const ctx=canvas.getContext('2d');let seed=kind*1291+2468;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  if(kind!==3){
   ctx.fillStyle=['#65594f','#4c5550','#5d4c51'][kind];ctx.fillRect(0,0,512,256);
   for(let x=0;x<512;x+=32){ctx.fillStyle='#241f2466';ctx.fillRect(x,0,2,256);ctx.strokeStyle='#9d866344';ctx.lineWidth=1;for(let y=18;y<256;y+=42){ctx.beginPath();ctx.moveTo(x+16,y-10);ctx.quadraticCurveTo(x+30,y,x+16,y+10);ctx.quadraticCurveTo(x+2,y,x+16,y-10);ctx.stroke();}}
   for(let k=0;k<17;k++){let x=rand()*512,y=rand()*256;ctx.fillStyle=k%2?'#343033aa':'#77706a88';ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<7;j++)ctx.lineTo(x+(rand()-.5)*80,y+(rand()-.5)*68);ctx.fill();}
   ctx.fillStyle='#302d2f';ctx.fillRect(0,224,512,32);ctx.fillStyle='#6c6054';ctx.fillRect(0,225,512,3);
   for(let k=0;k<8;k++){let x=rand()*512,y=rand()*256;ctx.strokeStyle='#17191ce0';ctx.lineWidth=1.5+rand();ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<7;j++){x+=(rand()-.5)*25;y+=rand()*13;ctx.lineTo(x,y);}ctx.stroke();ctx.beginPath();ctx.moveTo(x-8,y-12);ctx.lineTo(x+16,y-27);ctx.stroke();}
   for(let k=0;k<1800;k++){ctx.fillStyle=rand()<.5?'#17151919':'#d2bc9420';ctx.fillRect(rand()*512,rand()*256,1+rand()*3,1+rand()*2);}
  }else{
   const g=ctx.createRadialGradient(256,100,8,256,110,215);g.addColorStop(0,'#756250');g.addColorStop(1,'#181820');ctx.fillStyle=g;ctx.fillRect(0,0,512,256);
   ctx.fillStyle='#272630';ctx.beginPath();ctx.moveTo(108,256);ctx.quadraticCurveTo(150,143,221,140);ctx.lineTo(291,140);ctx.quadraticCurveTo(380,153,405,256);ctx.fill();
   ctx.fillStyle='#918274';ctx.beginPath();ctx.ellipse(256,100,36,53,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#352e31';ctx.beginPath();ctx.moveTo(212,109);ctx.lineTo(200,53);ctx.lineTo(240,26);ctx.lineTo(294,42);ctx.lineTo(310,111);ctx.lineTo(286,65);ctx.lineTo(229,64);ctx.fill();
   ctx.fillStyle='#28242a';ctx.fillRect(234,96,11,4);ctx.fillRect(266,96,11,4);ctx.strokeStyle='#473639';ctx.beginPath();ctx.moveTo(245,129);ctx.lineTo(269,129);ctx.stroke();
   ctx.fillStyle='#9c80574d';for(let k=0;k<90;k++)ctx.fillRect(rand()*512,rand()*256,rand()*10,1);
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;mazeTextures.push(tex);return tex;
 }
 const wallMaps=maze?[0,1,2,3].map(artworkTexture):[];
 const paperMats=wallMaps.map(map=>{const m=new T.MeshStandardMaterial({map,roughness:1,side:T.DoubleSide});mazeMaterials.push(m);return m});
 const frameMat=new T.MeshStandardMaterial({color:0x332721,roughness:1}),borderMat=new T.MeshStandardMaterial({color:0x8e724a,roughness:1});mazeMaterials.push(frameMat,borderMat);
 function detailWall(g,x,z,w,d,height){
  if(!maze||height<1.5)return;const ix=wallIndex++,long=w>d,span=long?w:d;
  if(span<1.3)return;
  for(const side of [-1,1]){
   const face=new T.Mesh(new T.PlaneGeometry(span-.08,height-.18),paperMats[ix%3]);face.position.set(x+(long?0:side*(w/2+.016)),height/2,z+(long?side*(d/2+.016):0));face.rotation.y=long?(side===1?0:Math.PI):side*Math.PI/2;g.add(face);
   if(ix%4===0&&span>2.2){const frame=group(g,face.position.x+(long?0:side*.025),1.48,face.position.z+(long?side*.025:0));frame.rotation.y=face.rotation.y;
    const backing=new T.Mesh(new T.BoxGeometry(.84,.86,.055),frameMat);frame.add(backing);
    const portrait=new T.Mesh(new T.PlaneGeometry(.70,.72),paperMats[3]);portrait.position.z=.04;frame.add(portrait);
    const border=new T.Mesh(new T.BoxGeometry(.79,.045,.04),borderMat);border.position.set(0,.39,.045);frame.add(border);const bottom=border.clone();bottom.position.y=-.39;frame.add(bottom);
    for(const sign of [-1,1]){const vertical=new T.Mesh(new T.BoxGeometry(.045,.82,.04),borderMat);vertical.position.set(sign*.39,0,.045);frame.add(vertical)}
   }
  }
 }
 function wall(x,z,w,d,height=2.35){const g=fieldProp(root,x,z);box(g,w,height,d,0x61616b,x,height/2,z);box(g,w+.09,.14,d+.09,0x81808a,x,height+.04,z);for(let i=1;i<Math.ceil(height/.48);i++)box(g,w+.02,.025,d+.02,0x44444c,x,i*.48,z);batchStatic(g);detailWall(g,x,z,w,d,height);colliders.push({x,z,w:w/2,d:d/2});}
 // Near walls are low cutaways so the angled game camera never hides corridors.
 wall(-bounds.x-.22,0,.44,bounds.z*2+.6);wall(bounds.x+.22,0,.44,bounds.z*2+.6,.72);wall(0,-bounds.z-.22,bounds.x*2,.44);wall(0,bounds.z+.22,bounds.x*2,.44,.72);
 function gate(id,x,z,label,stairs=false){points.push({id,x,z,r:1.1,door:true,label});const g=group(root,x,0,z);g.userData.fieldProp=true;if(stairs){for(let i=0;i<5;i++)box(g,2.5,.13+i*.09,.42,0x76737b,0,.05+i*.045,(i-2)*.40);box(g,2.9,.08,2.3,0x27242d,0,.025,0);}else{box(g,3,.12,.85,0x8d7964,0,.06,0);for(const s of [-1,1])box(g,.32,2.4,.36,0x9b8b7c,s*1.3,1.2,0);box(g,2.95,.28,.36,0x9b8b7c,0,2.35,0);box(g,2.25,2.15,.12,0x27212f,0,1.1,-.13);}}
 if(maze){for(const c of mazeWalls())wall(c.x,c.z,c.w*2,c.d*2,2.35);gate('chapel',...MAZE_ENTRY,'Stairs up',true);gate('yelvinGate',...BOSS_GATE,'Corrupt Yelvin’s chamber');gate('halaGate',...HALA_GATE,'Locked chamber');gate('chapelRest',...REST_GATE,'Rest chamber');}
 else if(rest){gate('chapelBasement',0,4.1,'Return to maze');const bed=group(root,-1.7,0,-1.4);box(bed,1.55,.26,2.25,0x514239,0,.32,0);box(bed,1.42,.18,2.08,0x77736e,0,.53,0);box(bed,1.32,.13,.52,0x9b9990,0,.67,-.66);box(bed,1.52,.82,.12,0x493b34,0,.46,-1.12);for(const x of [-.63,.63])for(const z of [-.93,.93])box(bed,.13,.33,.13,0x493a2e,x,.16,z);colliders.push({x:-1.7,z:-1.4,w:.8,d:1.15});points.push({id:'mazeBed',label:'Rest',x:-1.7,z:-1.4,r:2.1,bed:{x:-1.7,z:-1.4,y:.75,foot:1.0}});}
 else if(boss){const platform=fieldProp(root,0,-7);platform.userData.clearForBattle=true;box(platform,19,.16,6,0x66616b,0,.08,-7);for(const x of [-10,10]){const pillar=fieldProp(root,x,-8);cyl(pillar,.35,.48,3.6,0x65606a,x,1.8,-8);mesh(pillar,new T.OctahedronGeometry(.45),0x7d419e,x,3.8,-8,true);}gate('chapelBasement',0,14,'Return to maze');}
 else{
  const stage=fieldProp(root,0,-10);box(stage,17,.32,5,0x756b68,0,.16,-10);box(stage,4,.8,1.5,0x75645b,0,.72,-11.4);box(stage,4.6,.14,1.9,0xa59b87,0,1.18,-11.4);
  for(const x of [-5,5]){cyl(stage,.14,.24,1.2,0x7d664d,x,.78,-11.3);mesh(stage,new T.ConeGeometry(.13,.3,5),0xb68c4a,x,1.48,-11.3,true);}
  box(stage,1.05,3.5,.15,0x8b7e74,0,2,-15);box(stage,2.8,.46,.18,0x8b7e74,0,2.85,-14.9);
  batchStatic(stage);colliders.push({x:0,z:-11.4,w:2.1,d:.8});
  for(const side of [-1,1])for(let i=0;i<6;i++){const x=side*5.6,z=-5+i*2.65,g=fieldProp(root,x,z);box(g,6,.16,.86,0x695044,x,.65,z);box(g,6,.60,.16,0x57433c,x,.96,z+.39);for(const k of [-1,1])box(g,.22,.65,.8,0x4d3b35,x+k*2.65,.32,z);batchStatic(g);colliders.push({x,z,w:3,d:.46});}
  for(const s of [-1,1])for(let z=-12;z<13;z+=6){const g=group(root,s*13.6,0,z);box(g,.48,2.6,.5,0x807b78,0,1.3,0);box(g,.12,1.35,.9,0x584273,-s*.28,1.65,0,true);}
  gate('chapelExit',0,14,'Chapel entrance');gate('chapelBasement',...CHAPEL_STAIRS,'Basement stairs',true);
 }
 // Stable floor visibility mask: softly darken hidden geometry instead of cutting holes through it.
 const maskSize=128,maskExtent=17,maskData=maze?new Uint8Array(maskSize*maskSize*4):null;
 const mask=maze?new T.DataTexture(maskData,maskSize,maskSize,T.RGBAFormat):null;
 let lastSightX=Infinity,lastSightZ=Infinity;
 if(maze){
  mask.minFilter=mask.magFilter=T.LinearFilter;mask.needsUpdate=true;
  const materials=new Set(),clones=new Map();root.traverse(n=>{if(!n.isMesh)return;const clone=m=>{if(!clones.has(m)){const q=m.clone();clones.set(m,q);materials.add(q);mazeMaterials.push(q)}return clones.get(m)};n.material=Array.isArray(n.material)?n.material.map(clone):clone(n.material);});
  for(const m of materials){
   const prior=m.onBeforeCompile.bind(m),cache=m.customProgramCacheKey.bind(m);
   m.onBeforeCompile=shader=>{prior(shader);shader.uniforms.mazeSight={value:mask};
    shader.vertexShader='varying vec2 mazeXZ;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nmazeXZ=(modelMatrix*vec4(transformed,1.0)).xz;');
    shader.fragmentShader='uniform sampler2D mazeSight; varying vec2 mazeXZ;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>','#include <fog_fragment>\nfloat sight=texture2D(mazeSight,(mazeXZ+vec2(17.0))/34.0).r; gl_FragColor.rgb=mix(vec3(0.015,0.012,0.022),gl_FragColor.rgb,smoothstep(0.08,0.95,sight));');
   };m.customProgramCacheKey=()=>cache()+'-maze-sight-v2';m.needsUpdate=true;
  }
 }
 function sightClear(ax,az,bx,bz){
  const dx=bx-ax,dz=bz-az;
  for(const c of colliders){
   let lo=0,hi=1;
   for(const [p,d,min,max] of [[ax,dx,c.x-c.w,c.x+c.w],[az,dz,c.z-c.d,c.z+c.d]]){
    if(Math.abs(d)<1e-8){if(p<min||p>max){lo=2;break;}continue;}
    const t1=(min-p)/d,t2=(max-p)/d;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(lo>hi)break;
   }
   if(lo<=hi&&lo<.97&&hi>0&&Math.hypot(dx,dz)*(1-lo)>.42)return false;
  }return true;
 }
 function updateSight(p){
  if(!maze||Math.hypot(p.x-lastSightX,p.z-lastSightZ)<.16)return;
  lastSightX=p.x;lastSightZ=p.z;
  for(let z=0;z<maskSize;z++)for(let x=0;x<maskSize;x++){
   const wx=(x+.5)*2*maskExtent/maskSize-maskExtent,wz=(z+.5)*2*maskExtent/maskSize-maskExtent,d=Math.hypot(wx-p.x,wz-p.z);
   const visible=d<10&&sightClear(p.x,p.z,wx,wz),i=(z*maskSize+x)*4;
   maskData[i]=maskData[i+1]=maskData[i+2]=visible?Math.round(255*Math.min(1,(10-d)/2)):0;maskData[i+3]=255;
  }mask.needsUpdate=true;
 }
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

 if(hala){const model=createHalaGhoul(T),actor=group(actors),cone=group(actor);actor.add(model.root);actor.position.set(0,0,-5);cone.visible=false;let time=0;rogues.unshift({id:'halaGhoul',actor,rig:model.root,model,cone,look:{variant:'halaGhoul'},anchor:[0,-5],mixer:{update(dt){time+=dt;model.pose('Idle',time)},stopAllAction(){}},play(){},ready:readCooldown('halaGhoul'),corrupt:true});}
  else if(boss){const rig=asset.scene.clone(true);rig.traverse(n=>{if(n.isMesh)n.material=Array.isArray(n.material)?n.material.map(m=>m.clone()):n.material.clone()});
  const look={...YELVIN_LOOK},fields={};for(const [k,v] of Object.entries(look))fields[k]={value:v};for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:true};
  const cfg=configureWizardModel(T,{scene:rig},k=>fields[k]||(fields[k]={}));for(const f of Object.values(fields))f.oninput?.();applyYelvinModel(T,rig,cfg.staffNode);
  const actor=group(actors);actor.add(rig);actor.position.set(0,0,-5);actor.rotation.y=0;rig.scale.setScalar(1.15);const cone=group(actor);cone.visible=false;
  const mixer=new T.AnimationMixer(rig);let clip='',current=null;const play=name=>{if(clip===name)return;const anim=T.AnimationClip.findByName(asset.animations,name)||T.AnimationClip.findByName(asset.animations,'Idle');const next=mixer.clipAction(anim);next.reset().play();if(current)current.crossFadeTo(next,.18,false);current=next;clip=name;};
  const y={id:'yelvin',actor,rig,cone,look,anchor:[0,-5],mixer,play,ready:readCooldown('yelvin'),corrupt:true};rogues.unshift(y);for(const r of rogues){r.cone.visible=false;r.play('Idle');}
 }
 function patrol(r,dt){
  const p=r.actor.position;r.wait-=dt;
  if(!r.goal||r.wait<0){const x=r.anchor[0]+(Math.random()-.5)*9,z=r.anchor[1]+(Math.random()-.5)*9;r.goal=clear(x,z)?[x,z]:r.anchor;r.wait=3+Math.random()*4}
  const dx=r.goal[0]-p.x,dz=r.goal[1]-p.z,d=Math.hypot(dx,dz);let walking=false;
  if(d>.15){const yaw=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(yaw-r.actor.rotation.y),Math.cos(yaw-r.actor.rotation.y));r.actor.rotation.y+=delta*Math.min(1,dt*5);const distance=Math.min(d,dt*.85),x=p.x+dx/d*distance,z=p.z+dz/d*distance;if(clear(x,z)){p.x=x;p.z=z;walking=true}else r.goal=null}
  r.play(walking?'Walk':'Idle');r.mixer.update(dt);
 }
 function update(dt,player,allow,detect){
  updateSight(player);
  if(boss){for(const r of rogues){r.actor.visible=Date.now()>=r.ready;r.cone.visible=false;r.mixer.update(dt);}return;}
  for(const r of rogues){r.actor.visible=Date.now()>=r.ready;r.cone.visible=true;if(!r.actor.visible)continue;patrol(r,dt);
   const p=r.actor.position,px=player.x-p.x,pz=player.z-p.z,dist=Math.hypot(px,pz),dot=(px*Math.sin(r.actor.rotation.y)+pz*Math.cos(r.actor.rotation.y))/Math.max(dist,.001);
   if(allow&&dist<4.1&&(dist<.65||dot>Math.cos(.55))&&lineClear(p,player)){detect(r);return}
  }
 }
 function fieldPatrol(dt,center,joined,admit){
  if(boss){for(const r of rogues)r.actor.visible=false;return;}
  for(const r of rogues){r.cone.visible=false;if(joined.has(r.id)){r.actor.visible=false;continue}r.actor.visible=Date.now()>=r.ready;if(!r.actor.visible)continue;patrol(r,dt);if(insideField(r.actor.position.x,r.actor.position.z,center)){admit(r);r.actor.visible=false}}
 }

 return {root,actors,colliders,points,rogues,loot,bounds,walkBounds:townWalkable,spawn:rest?[0,2.6]:maze?[-12,10.3]:boss?BOSS_ENTRY.slice():CHAPEL_ENTRY.slice(),title:rest?'Lokin Cathedral · Rest Chamber':maze?'Lokin Chapel · Catacombs':hala?'Lokin Cathedral · Hala’s Chamber':boss?'Lokin Chapel · Corrupt Yelvin':'Lokin Chapel · Nave',tick:()=>{},update,fieldPatrol,prepareBattle(center,camera,slots){clearer.begin(center,camera,slots)},fadeBattle(amount){clearer.fade(amount)},restoreBattle(rogue,won,joined){clearer.finish();for(const r of rogues){r.actor.position.set(r.anchor[0],0,r.anchor[1]);r.goal=null;r.wait=0;if(won&&(boss||joined?.has(r.id)||r===rogue)){r.ready=Date.now()+(boss?86400000:60000);setCooldown(r.id,boss?86400000:60000);}r.actor.visible=Date.now()>=r.ready;r.cone.visible=!boss;}},dispose(){mask?.dispose();for(const t of mazeTextures)t.dispose();for(const m of mazeMaterials)m.dispose();clearer.finish();for(const r of rogues)r.mixer.stopAllAction();}};
}
