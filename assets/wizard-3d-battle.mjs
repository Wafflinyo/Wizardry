import * as T from 'three';
import {createManorEnemy} from './manor-enemies.mjs?v=7';
import {FANA_LOOK,applyFanaModel} from './fana-3d.mjs?v=1';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {configureWizardModel} from './wizard-3d-model.mjs?v=0.355.135';
import {corruptVariant,corruptWizardModel} from './wizard-3d-corrupt.mjs?v=0.355.158';
import {addBattleAnimations} from './wizard-3d-motion.mjs?v=0.355.135';
import {createHalaGhoul} from './hala-ghoul-3d.mjs?v=0.355.220';
import {createShadowling} from './shadowling-3d.mjs?v=0.355.166';
import {YELVIN_LOOK,applyYelvinModel} from './yelvin-3d.mjs?v=0.355.193';
const pick=a=>a[Math.floor(Math.random()*a.length)];
export function randomWizardLook(){
 return {
  robe:pick(['#50419a','#942f35','#246b90','#387047','#686d83','#974f29','#324d69','#6d397a','#37454b']),
  trim:pick(['#e4ac3d','#b1b5c1','#a63128','#5ba69b','#d9c597','#292535','#9a723e']),
  crystal:pick(['#22c5e9','#db573a','#b77ceb','#7edb83','#f1bf58','#b0dbf5']),
  boots:pick(['#805632','#4b3a30','#34373f','#6c5142','#3f342a']),
  staffColor:pick(['#79512c','#4c392d','#9c7745','#6f6256','#3e3b48']),
  sculptColor:pick(['#b18a50','#c4c8c3','#d76b45','#6ca694','#8e6eac','#59402e']),
  skin:pick(['#f0c5a0','#c89062','#a56b47','#805238','#593c30','#a9c9df','#dca886']),
  hairColor:pick(['#4d3324','#292424','#b98245','#a54828','#d5d1c5','#736457']),
  beardColor:pick(['#4d3324','#292424','#b98245','#a54828','#d5d1c5','#736457']),
  hairStyle:pick(['None','Short','Medium','Long','CurlyMedium','CurlyLong']),
  beardStyle:pick(['None','Short','Long','Full','Goatee']),
  hatStyle:pick(['None','Pointed','Hood','Top']),
  staffSculpt:pick(['none','spiral','rings','vcut','circle','dots','xcut'])
 };
}
export async function createBattleRenderer(){
 const asset=await new GLTFLoader().loadAsync(new URL('./wizard-base-v1.gltf?v=0.355.135',import.meta.url).href);
 addBattleAnimations(T,asset.animations);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
 renderer.setClearColor(0x000000,0);renderer.setPixelRatio(1);renderer.setSize(224,224,false);
 const scene=new T.Scene();
 scene.add(new T.HemisphereLight(0xfff7ec,0x777391,1.30));
 const key=new T.DirectionalLight(0xfff3dd,2.0);key.position.set(-3,6,4);scene.add(key);
 const fill=new T.DirectionalLight(0xb9c7ff,.42);fill.position.set(4,3,-3);scene.add(fill);
 const extent=3.25,camera=new T.OrthographicCamera(-extent/2,extent/2,extent/2,-extent/2,.01,30);
 const entries=new Map(),baseGeometries=new Set();
 const modelKey=u=>String(u.peerId||u.fieldJoinKey||u.id)+'|'+u.team+'|'+JSON.stringify([u.worldLook||null,!!u.corruptWizard]);
 let activeCount=1;
 asset.scene.traverse(n=>{if(n.isMesh)baseGeometries.add(n.geometry)});
 function makeEntry(unit){
  if(['magmaGolem','lightningSpirit'].includes(unit.worldLook?.variant)){const model=createManorEnemy(T,unit.worldLook.variant),buffer=document.createElement('canvas');buffer.width=buffer.height=224;return {root:model.root,model,buffer,ctx:buffer.getContext('2d'),stamp:-Infinity,kind:null,poseKey:null,ground:0}}
  if(['halaGhoul','ghostBaby'].includes(unit.worldLook?.variant)){const model=createHalaGhoul(T,unit.worldLook.variant==='ghostBaby'),buffer=document.createElement('canvas');buffer.width=buffer.height=224;return {root:model.root,model,buffer,ctx:buffer.getContext('2d'),stamp:-Infinity,kind:null,poseKey:null,ground:0}}
  if(unit.worldLook?.variant==='shadowling'){const model=createShadowling(T),buffer=document.createElement('canvas');buffer.width=buffer.height=224;return {root:model.root,model,buffer,ctx:buffer.getContext('2d'),stamp:-Infinity,kind:null,poseKey:null,ground:0}}
  const root=asset.scene.clone(true),materials=new Map();
  root.traverse(n=>{if(n.isMesh){
   const copy=m=>{if(!materials.has(m))materials.set(m,m.clone());return materials.get(m)};
   n.material=Array.isArray(n.material)?n.material.map(copy):copy(n.material);
  }});
  const yelvin=unit.worldLook?.variant==='yelvin',corrupt=unit.corruptWizard||unit.worldLook?.variant==='corrupt',look=unit.worldLook?.variant==='fana'?FANA_LOOK:yelvin?YELVIN_LOOK:corrupt?{...corruptVariant(unit.worldLook?.corruptStyle).look,...unit.worldLook}:unit.worldLook||randomWizardLook(),fields={};
  for(const [k,v] of Object.entries(look))fields[k]={value:v};
  for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:true};
  const el=k=>fields[k]||(fields[k]={});
  const cfg=configureWizardModel(T,{scene:root},el);
  for(const field of Object.values(fields))field.oninput?.();if(unit.worldLook?.variant==='fana')applyFanaModel(T,root,cfg.staffNode);else if(yelvin)applyYelvinModel(T,root,cfg.staffNode);else if(corrupt)corruptWizardModel(T,root,cfg.staffNode,look.corruptStyle);
  const mixer=new T.AnimationMixer(root);
  const buffer=document.createElement('canvas');buffer.width=buffer.height=224;
  return {root,mixer,buffer,ctx:buffer.getContext('2d'),staff:cfg.staffNode,look,stamp:-Infinity,kind:null,clip:null,action:null,poseKey:null,ground:0};
 }
 function removeEntry(e){
  scene.remove(e.root);e.mixer?.stopAllAction();e.mixer?.uncacheRoot(e.root);
  const geometries=new Set(),materials=new Set();
  e.root.traverse(n=>{if(n.isMesh){if(!baseGeometries.has(n.geometry))geometries.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:[n.material])materials.add(m)}});
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
 }
 function sync(units){
  const live=new Set(units.filter(u=>u.model3D).map(modelKey));activeCount=Math.max(1,live.size);
  for(const [key,e] of entries)if(!live.has(key)){removeEntry(e);entries.delete(key)}
 }
 function frame(unit,pose){
  const key=modelKey(unit);let e=entries.get(key);if(!e){e=makeEntry(unit);entries.set(key,e)}
  const now=performance.now(),kind=pose.kind,idle=/idle/i.test(kind),interval=idle?(activeCount>4?125:90):45;
  if(e.model){
   const k=/defeat/i.test(kind)?'Defeat':/idle/i.test(kind)?'Idle':'Cast',t=k==='Idle'?Math.max(0,pose.time)/1000:Math.max(0,Math.min(1,pose.progress||0))*(e.model.durations[k]||3.02);
   const key=k+':'+Math.floor(t*(idle?12:24));if(e.poseKey===key||now-e.stamp<interval&&e.kind===k)return {canvas:e.buffer,ground:e.ground};
   e.model.pose(k,t);camera.left=-extent/2;camera.right=extent/2;camera.top=extent/2;camera.bottom=-extent/2;camera.updateProjectionMatrix();camera.position.set(unit.team?5:-5,3.2,3.0);camera.lookAt(0,1.1,0);camera.updateMatrixWorld(true);e.ground=(1-new T.Vector3(0,0,0).project(camera).y)*.5;
   scene.add(e.root);try{renderer.render(scene,camera);e.ctx.clearRect(0,0,224,224);e.ctx.drawImage(renderer.domElement,0,0)}finally{scene.remove(e.root)}
   e.stamp=now;e.kind=k;e.poseKey=key;return {canvas:e.buffer,ground:e.ground};
  }
  const clip=T.AnimationClip.findByName(asset.animations,kind);
  if(!clip)return null;
  const t=kind==='Idle'||kind==='BattleIdle'?((Math.max(0,pose.time)/1000)%clip.duration):Math.max(0,Math.min(clip.duration-.0001,pose.progress*clip.duration));
  const poseKey=kind+':'+Math.floor(t*(idle?12:24));
  if(e.poseKey===poseKey||now-e.stamp<interval&&e.kind===kind)return {canvas:e.buffer,ground:e.ground};
  if(e.kind!==kind){
   e.mixer.stopAllAction();e.action=e.mixer.clipAction(clip);e.action.reset();e.action.setLoop(T.LoopOnce,1);e.action.clampWhenFinished=true;e.action.play();e.kind=kind;
  }
  e.action.time=t;e.mixer.update(0);
  if(e.staff)e.staff.visible=true;
  const extentFor=e.look?.variant==='yelvin'?4.05:extent;camera.left=-extentFor/2;camera.right=extentFor/2;camera.top=extentFor/2;camera.bottom=-extentFor/2;camera.updateProjectionMatrix();
  camera.position.set(unit.team?5:-5,3.2,3.0);camera.lookAt(0,1.1,0);camera.updateMatrixWorld(true);
  const p=new T.Vector3(0,0,0).project(camera);e.ground=(1-p.y)*.5;
  scene.add(e.root);try{renderer.render(scene,camera);e.ctx.clearRect(0,0,224,224);e.ctx.drawImage(renderer.domElement,0,0)}finally{scene.remove(e.root)}
  e.stamp=now;e.poseKey=poseKey;
  return {canvas:e.buffer,ground:e.ground};
 }
 return {sync,frame};
}
