import * as T from 'three';
import {createCyclops3D,CYCLOPS_DURATION,CYCLOPS_HIT} from './cyclops-3d-v287.mjs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {configureWizardModel} from './wizard-3d-model.mjs?v=0.355.135';
import {addBattleAnimations} from './wizard-3d-motion.mjs?v=0.355.135';
import {randomWizardLook} from './wizard-3d-battle.mjs?v=0.355.248';
const el=id=>document.getElementById(id),status=el('status'),view=el('viewport');
const registry=new Map();
function register(id,entry){registry.set(id,entry);const o=document.createElement('option');o.value=id;o.textContent=entry.name;el('spell').append(o);}
async function init(){
 const renderer=new T.WebGLRenderer({canvas:el('view'),antialias:true});renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene();scene.background=new T.Color(0x1a2631);scene.fog=new T.Fog(0x1a2631,18,40);
 const hemi=new T.HemisphereLight(0xdbe9ff,0x514a4a,1.7),sun=new T.DirectionalLight(0xffdfb1,2.1);sun.position.set(3,10,6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-9,right:9,top:8,bottom:-8});scene.add(hemi,sun);
 const floor=new T.Mesh(new T.PlaneGeometry(35,35),new T.MeshStandardMaterial({color:0x41474d,roughness:1}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 const disk=new T.Mesh(new T.CircleGeometry(6.6,64),new T.MeshStandardMaterial({color:0x5f6265,roughness:.95}));disk.rotation.x=-Math.PI/2;disk.position.y=.008;disk.receiveShadow=true;scene.add(disk);
 const ring=new T.Mesh(new T.RingGeometry(6.55,6.63,96),new T.MeshBasicMaterial({color:0xbb9d62,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.022;scene.add(ring);
 const grid=new T.GridHelper(13,13,0x7c7467,0x5a5653);grid.position.y=.018;scene.add(grid);
 const camera=new T.OrthographicCamera(-8,8,4.5,-4.5,.1,80);let az=.64,drag=null;
 view.addEventListener('pointerdown',e=>{if(el('camera').value==='orbit'){drag=e.clientX;view.setPointerCapture(e.pointerId);}});
 view.addEventListener('pointermove',e=>{if(drag!==null){az+=(e.clientX-drag)*.009;drag=e.clientX;}});
 for(const e of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(e,()=>drag=null);
 function resize(){const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);const span=Math.max(4.1,7.4*h/w);camera.left=-span*w/h;camera.right=span*w/h;camera.top=span;camera.bottom=-span;camera.updateProjectionMatrix();}
 new ResizeObserver(resize).observe(view);resize();
 const loader=new GLTFLoader();status.textContent='Loading wizards and organic Cyclops mesh…';const [asset,bodyAsset]=await Promise.all([loader.loadAsync('./assets/wizard-base-v1.gltf?v=0.355.135'),loader.loadAsync('./assets/cyclops-organic-body-v287.gltf')]);addBattleAnimations(T,asset.animations);
 function makeWizard(x,yaw,robe,crystal){
  const model=asset.scene.clone(true);model.traverse(n=>{if(n.isMesh){n.material=Array.isArray(n.material)?n.material.map(m=>m.clone()):n.material.clone();n.castShadow=true;n.receiveShadow=true;}});
  const look={...randomWizardLook(),robe,crystal,trim:'#d4b36d',hatStyle:'Pointed',hairStyle:'Short',beardStyle:'None',staffSculpt:'rings'};
  const fields=Object.fromEntries(Object.entries(look).map(([k,v])=>[k,{value:v}]));for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:true};
  configureWizardModel(T,{scene:model},k=>fields[k]||(fields[k]={}));for(const f of Object.values(fields))f.oninput?.();
  const root=new T.Group();root.add(model);root.position.x=x;root.rotation.y=yaw;scene.add(root);
  const mixer=new T.AnimationMixer(model);let current;
  function pose(name,once=false){const clip=T.AnimationClip.findByName(asset.animations,name);if(!clip)return;if(current)current.stop();current=mixer.clipAction(clip);current.reset();current.setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);current.clampWhenFinished=once;current.play();}
  pose('BattleIdle');return {root,mixer,pose};
 }
 const caster=makeWizard(-3.7,Math.PI/2,'#823d36','#ed864b'),target=makeWizard(3.7,-Math.PI/2,'#3d526d','#72b8d7');
 register('cyclops',{name:'Cyclops · Earth',duration:CYCLOPS_DURATION,impactAt:CYCLOPS_DURATION*CYCLOPS_HIT,create:()=>createCyclops3D(T,scene,{target:target.root.position.clone(),bodyAsset})});
 // Calibration only, not a live card. Future 3D cards register their own geometry and timeline here.
 register('calibration',{name:'Calibration projectile (not a game card)',duration:2.7,impactAt:1.82,create(){
  const group=new T.Group();scene.add(group);
  const core=new T.Mesh(new T.IcosahedronGeometry(.27,0),new T.MeshBasicMaterial({color:0xffc580}));group.add(core);
  const aura=new T.Mesh(new T.IcosahedronGeometry(.38,1),new T.MeshBasicMaterial({color:0xff7942,transparent:true,opacity:.23,depthWrite:false}));group.add(aura);
  const shards=Array.from({length:22},(_,i)=>{const m=new T.Mesh(new T.TetrahedronGeometry(.07+(i%3)*.025),new T.MeshBasicMaterial({color:i%3===0?0xffd694:0xea773f,transparent:true,depthWrite:false}));group.add(m);return m;});
  const impact=new T.Mesh(new T.RingGeometry(.15,.24,28),new T.MeshBasicMaterial({color:0xffaf62,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));impact.rotation.y=Math.PI/2;group.add(impact);
  const start=new T.Vector3(-2.8,1.5,0),end=new T.Vector3(3.25,1.2,0),p=new T.Vector3();
  return {tick(t){const f=T.MathUtils.clamp((t-1.1)/.72,0,1),charge=T.MathUtils.clamp(t/.8,0,1),hit=Math.max(0,t-1.82);p.copy(start).lerp(end,f);p.y+=Math.sin(f*Math.PI)*.35;core.position.copy(p);aura.position.copy(p);core.scale.setScalar(.2+.8*charge);aura.scale.setScalar(.6+.5*charge+.15*Math.sin(t*25));core.rotation.y=t*5;core.visible=aura.visible=hit===0;for(let i=0;i<shards.length;i++){const m=shards[i],a=i*2.399963,tau=t*8+i*.8,r=hit>0?hit*(1.5+(i%5)*.3):(.10+.19*charge);m.position.copy(hit>0?end:p);m.position.x+=hit>0?Math.cos(a)*r:-.08*(i%5);m.position.y+=Math.sin(a)*r;m.position.z+=Math.cos(tau)*r;m.rotation.set(tau,a,t*6);m.material.opacity=hit>0?Math.max(0,1-hit/.75):.6*charge;}impact.position.copy(end);impact.scale.setScalar(1+hit*8);impact.material.opacity=hit>0?Math.max(0,1-hit/.55):0;},dispose(){scene.remove(group);group.traverse(n=>{if(n.isMesh){n.geometry.dispose();n.material.dispose();}});}};
 }});
 let effect=null,entry=null,elapsed=0,running=false,last=performance.now(),shakeX=0,shakeY=0,castReturned=false;
 const slider=el('timeline'),time=el('time'),pause=el('pause'),skeleton=el('skeleton');
 function refresh(){slider.max=entry?.duration||registry.get(el('spell').value)?.duration||0;slider.value=elapsed;time.textContent=elapsed.toFixed(2)+' / '+Number(slider.max).toFixed(2)+' s · frame '+Math.round(elapsed*24);pause.textContent=running?'Pause':'Resume';pause.disabled=!effect;el('prevFrame').disabled=!effect;el('nextFrame').disabled=!effect;}
 function clear(){if(effect){effect.dispose();effect=null;}running=false;elapsed=0;castReturned=false;shakeX=shakeY=0;target.root.position.x=3.7;target.root.rotation.z=0;caster.pose('BattleIdle');target.pose('BattleIdle');status.textContent='Ready · choose a prototype';refresh();}
 function setFrame(t){if(!effect||!entry)return;elapsed=Math.max(0,Math.min(entry.duration,t));const frame=effect.tick(elapsed);shakeX=running?(frame?.shakeX||0):0;shakeY=running?(frame?.shakeY||0):0;if(frame?.phase)status.textContent=frame.phase;
  if(elapsed>=entry.impactAt&&el('spell').value==='cyclops'){const q=Math.min(1,Math.max(0,(elapsed-entry.impactAt)/.68)),recoil=Math.sin(Math.PI*q)*Math.exp(-q*1.7);target.root.position.x=3.7+.34*recoil;target.root.rotation.z=-.20*recoil;}else{target.root.position.x=3.7;target.root.rotation.z=0;}
  effect.setSkeleton?.(skeleton.checked);effect.setWeaponDebug?.(el('weaponDebug').checked);refresh();}
 function launch(auto=true){clear();entry=registry.get(el('spell').value);if(!entry)return;effect=entry.create();running=auto;if(auto)caster.pose('BattleCast',true);status.textContent='Casting prototype…';setFrame(0);}
 el('play').onclick=()=>launch();el('reset').onclick=clear;
 pause.onclick=()=>{if(!effect)return;if(elapsed>=entry.duration){launch();return;}running=!running;setFrame(elapsed);};
 slider.oninput=()=>{const wanted=Number(slider.value);if(!effect)launch(false);running=false;caster.pose('BattleIdle');setFrame(wanted);};
 for(const [id,dir] of [['prevFrame',-1],['nextFrame',1]])el(id).onclick=()=>{if(!effect)launch(false);running=false;setFrame(elapsed+dir/24);};
 skeleton.onchange=()=>effect?.setSkeleton?.(skeleton.checked);el('weaponDebug').onchange=()=>effect?.setWeaponDebug?.(el('weaponDebug').checked);for(const button of document.querySelectorAll('[data-seek]'))button.onclick=()=>{if(el('spell').value!=='cyclops'){el('spell').value='cyclops';el('spell').onchange();}if(!effect)launch(false);running=false;setFrame(Number(button.dataset.seek));};
 el('spell').onchange=()=>{clear();el('note').textContent=el('spell').value==='cyclops'?'Cyclops · 6 mana · 640 base Earth damage · 80% accuracy · 6.2-second 3D animation · rebuilt shoulders, defined abdomen and faster throw.':'Calibration effect only; not a game card.';};el('spell').value='cyclops';el('play').disabled=el('reset').disabled=false;el('spell').onchange();
 renderer.setAnimationLoop(now=>{const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;const step=dt*(Number(el('speed').value)||1);if(running||!effect){caster.mixer.update(step);target.mixer.update(step);}
  if(running&&effect){if(!castReturned&&elapsed>=Math.min(1.5,entry.duration*.28)){castReturned=true;caster.pose('BattleIdle');}setFrame(elapsed+step);if(elapsed>=entry.duration){running=false;shakeX=shakeY=0;caster.pose('BattleIdle');status.textContent='Finished · scrub timeline or replay';refresh();}}
  const mode=el('camera').value,a=mode==='side'?0:mode==='orbit'?az:mode==='face'?1.22:.64;camera.position.set(Math.sin(a)*16,mode==='side'?4.5:mode==='face'?5.4:10,Math.cos(a)*16);camera.lookAt(mode==='face'?-.55:0,mode==='face'?2.9:1.95,0);camera.zoom=mode==='face'?2.2:1;camera.updateProjectionMatrix();camera.position.x+=shakeX;camera.position.y+=shakeY;renderer.render(scene,camera);
 });
}
init().catch(e=>{console.error(e);status.textContent='Unable to load 3D tester: '+e.message;});
