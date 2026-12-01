import * as T from 'three';
import {box,cyl,group,house,roof,lantern,rock,batchStatic} from './sanctuary-3d-props.mjs?v=0.355.135';
import {configureWizardModel} from './wizard-3d-model.mjs?v=0.355.135';
import {CORRUPT_VARIANTS,corruptWizardModel} from './wizard-3d-corrupt.mjs?v=0.355.159';
import {createShadowling} from './shadowling-3d.mjs?v=0.355.166';
import {sceneClearer,insideField} from './sanctuary-3d-field.mjs?v=0.355.248';
export const VERTO_STORE={x:-14,z:14.4,windowX:-11.8,windowZ:13.45,merchantX:-11.8,merchantZ:11.85};
export const vertoWalkable=(x,z)=>Math.abs(x)<=30&&z>=-32&&z<=22||Math.abs(x)<=5.5&&z>22&&z<=35;
export function buildVerto(asset,storageKey){
 const root=new T.Group(),actors=group(root),colliders=[],points=[],rogues=[],loot=[],lamps=[],sea=new T.Group();root.add(sea);
 const solid=(x,z,w,d)=>colliders.push({x,z,w:w/2,d:d/2});
 const hash=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
 const water=new T.Mesh(new T.PlaneGeometry(310,235,90,66),new T.MeshStandardMaterial({color:0x315b6c,roughness:.43,metalness:.16,flatShading:true}));water.geometry.rotateX(-Math.PI/2);water.position.set(0,-.84,56);sea.add(water);
 const wave=water.geometry.attributes.position,base=Float32Array.from(wave.array),foam=[];
 const sand=box(root,74,.7,39,0x887c66,0,-.36,-17);sand.userData.fieldKeep=true;
 const shore=box(root,72,.18,5,0xab9577,0,-.48,2.0);
 // Land streets and broad waterfront plaza, individually varied stone paving.
 const paving=group(root);for(let z=-31;z<=0;z+=.92)for(let x=-29;x<=29;x+=1.08){if(Math.abs(x)>4&&Math.abs(z+14)>3.6&&Math.abs(z+3)>3.2&&Math.abs(x+19)>2.4&&Math.abs(x-18)>2.4)continue;const c=[0x777d77,0x8b8c80,0x9c9686,0x6a716d][Math.floor(hash(x,z)*4)];const m=box(paving,1.02,.075,.85,c,x,.014,z);m.rotation.y=(hash(z,x)-.5)*.05;}
 batchStatic(paving);
 // Connected boardwalks occupy the whole waterfront half, with open sea beyond.
 const dock=group(root),railings=group(root);for(let z=.35;z<=22;z+=.55){for(let x=-29.5;x<=29.5;x+=5.9){box(dock,5.82,.20,.51,[0x6c5040,0x7b5d45,0x88684b,0x735440][Math.floor(hash(x,z)*4)],x+2.8,-.10,z);}}
 for(let z=22.35;z<=35;z+=.55)for(let x=-5.4;x<5.5;x+=3.6)box(dock,3.55,.21,.51,[0x72543b,0x8d6b4c,0x806044][Math.floor(hash(x,z)*3)],x+1.75,-.105,z);
 for(let x=-29;x<=29;x+=4.2)for(const z of [1,10,21.5])cyl(dock,.23,.28,1.9,0x4f392e,x,-.77,z,7);
 for(let z=23;z<=35;z+=3.5)for(const x of [-5.25,5.25])cyl(dock,.22,.28,2.1,0x503b2c,x,-.70,z,7);
 for(const z of [22,35])for(let x=z===35?-5:-29;x<=(z===35?5:29);x+=2.5){if(z===22&&Math.abs(x)<6)continue;const pole=cyl(railings,.13,.17,1.03,0x74543d,x,.45,z,7);if(x+2.5<(z===35?5:29)&&!(z===22&&Math.abs(x+2.5)<6))box(railings,2.5,.09,.11,0x8c6c4c,x+1.25,.78,z);}
 batchStatic(dock);
 for(let i=0;i<24;i++){const z=24+hash(i,7)*30,x=-38+hash(i,8)*76;const m=box(sea,1.0+hash(i,9)*3,.012,.065,0x92b2b4,x,-.73,z);foam.push({m,x,z,phase:i*.68});}
 function cottage(x,z,w,d,wall,top){const h=house(root,x,z,w,d,2.7+hash(x,z)*.9,wall,top);if(h)h.userData.fieldProp=true;solid(x,z,w+.6,d+.6);}
 for(const [x,z,w,d] of [[-14,-25,6,6],[-24,-20,5,6],[-13,-7,6,6],[-24,-6,5,6],[13,-25,7,6],[24,-20,5,6],[13,-7,6,5],[24,-6,5,6]])cottage(x,z,w,d,0x9b8871,0x515b5e);
 for(const [x,z,w,d] of [[-24,7,6,5],[-24,16,6,6],[12,6,6,5],[24,7,6,5],[14,16,6,6],[24,16,5,5]]){cottage(x,z,w,d,0x927454,0x5b4b43);for(let i=0;i<3;i++){cyl(root,.32,.36,.74,0x725235,x-w/2-1,.37,z-1+i*.7,8);}}
 // Amulet shop has a true open window, interior counter and visible merchant.
 const store=group(root,-14,0,10);const wall=0x81654b,wood=0x4e3930;
 box(store,8,.18,7,0x674e3a,0,.09,0);box(store,8,3.4,.25,wall,0,1.7,-3.5);for(const x of [-4,4])box(store,.25,3.4,7,wall,x,1.7,0);
 box(store,3.2,3.4,.25,wall,-2.4,1.7,3.5);box(store,1.2,3.4,.25,wall,.95,1.7,3.5);box(store,1.0,3.4,.25,wall,3.5,1.7,3.5);
 box(store,1.55,.65,.26,wall,2.2,.325,3.5);box(store,1.55,.75,.26,wall,2.2,3.025,3.5);box(store,1.75,.15,.38,wood,2.2,.72,3.5);box(store,1.75,.13,.35,wood,2.2,2.61,3.5);for(const x of [1.38,3.02])box(store,.13,2.05,.36,wood,x,1.69,3.5);
 box(store,1.35,2.3,.24,0x4e3528,0,1.15,3.53);box(store,.09,.09,.16,0xd3ab63,.44,1.0,3.71);
 box(store,2.2,.95,.55,0x61442f,2.2,.48,2.63);roof(store,8.7,7.65,1.65,3.4,0x494f57);
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle='#513b30';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#cbad73';ctx.lineWidth=8;ctx.strokeRect(7,7,498,114);ctx.font='bold 51px Georgia';ctx.textAlign='center';ctx.fillStyle='#f2d38b';ctx.fillText('AMULETS',256,82);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(2.7,.65),new T.MeshBasicMaterial({map:tex}));sign.position.set(0,2.95,3.68);sign.userData.ownedTexture=tex;store.add(sign);store.userData.fieldProp=true;solid(-14,10,8.3,7.3);
 points.push({id:'amuletShop',label:'Amulet Store',x:VERTO_STORE.x,z:VERTO_STORE.z,r:1.5,door:true});points.push({id:'vertoReturn',label:'Road to Lupen',x:0,z:-31,r:1.45,door:true});
 // Fishing gear, net racks, boats and crates on the pier.
 for(const [x,z] of [[-8,6],[8,6],[-9,19],[9,19],[-4,28],[4,28],[-6,-14],[6,-14]]){const l=lantern(root,x,z);lamps.push(l);solid(x,z,.45,.45);}
 for(const [x,z] of [[-19,18],[18,19],[8,12],[-6,17],[3,30],[-4,32]]){for(let i=0;i<3;i++)box(root,.62,.55,.62,0x74573f,x+i*.62,.275,z);solid(x+.6,z,2,.65);for(let i=0;i<2;i++){const net=box(root,.07,1.65,.08,0x6c5137,x+i*.8,.825,z-.65);}for(let j=0;j<6;j++){const line=box(root,.035,1.25,.025,0xb3a484,x+.1+j*.12,.85,z-.64);line.rotation.z=.35;}}
 for(const [x,z] of [[-10,29],[11,29],[29,27],[-30,27]]){const boat=group(root,x,-.52,z);boat.rotation.y=hash(x,z)*2;const hull=box(boat,1.4,.43,3.8,0x6f4b35,0,0,0);for(const sign of [-1,1]){const bow=box(boat,1.02,.40,.85,0x725039,0,0,sign*2.03);bow.rotation.y=sign*.14;box(boat,.14,.34,3.6,0x92714c,sign*.65,.23,0);}for(let i=0;i<3;i++)box(boat,1.15,.1,.28,0x9b7954,0,.30,-1+i);}
 // Reuse the native card-battle enemy rigs and patrol/visibility contracts.
 const uniforms={center:{value:new T.Vector2()},fade:{value:0}},clearer=sceneClearer(root,uniforms,loot,{fullArena:true,exclude:[actors,sea,dock,paving,sand,shore]});
 const read=id=>Number(localStorage.getItem(storageKey+'.'+id))||0;
 const clear=(x,z)=>vertoWalkable(x,z)&&!colliders.some(c=>Math.abs(x-c.x)<c.w+.45&&Math.abs(z-c.z)<c.d+.45);
 const sight=(a,b)=>{for(let i=1;i<12;i++)if(!clear(a.x+(b.x-a.x)*i/12,a.z+(b.z-a.z)*i/12))return false;return true};
 function spawnEnemy(i,anchor,shadow){let rig,model,mixer,play,look;const actor=group(actors);actor.position.set(anchor[0],0,anchor[1]);actor.rotation.y=i*1.7;const id=shadow?'shadowling'+i:'corrupt'+i;
  if(shadow){model=createShadowling(T);rig=model.root;rig.scale.setScalar(.9);let kind='Idle',time=0;mixer={update(dt){time+=dt;model.pose(kind,time)},stopAllAction(){}};play=k=>{if(k!==kind){kind=k;time=0}};look={variant:'shadowling',level:7};}
  else{rig=asset.scene.clone(true);rig.traverse(n=>{if(n.isMesh)n.material=Array.isArray(n.material)?n.material.map(m=>m.clone()):n.material.clone()});look={...CORRUPT_VARIANTS[i%CORRUPT_VARIANTS.length].look,level:7};const fields=Object.fromEntries(Object.entries(look).map(([k,value])=>[k,{value}]));for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:true};const cfg=configureWizardModel(T,{scene:rig},k=>fields[k]||(fields[k]={}));for(const f of Object.values(fields))f.oninput?.();corruptWizardModel(T,rig,cfg.staffNode,look.corruptStyle);mixer=new T.AnimationMixer(rig);let current=null,kind='';play=k=>{if(kind===k)return;const clip=T.AnimationClip.findByName(asset.animations,k)||T.AnimationClip.findByName(asset.animations,'Idle');const next=mixer.clipAction(clip).reset().play();if(current)current.crossFadeTo(next,.18,false);current=next;kind=k};}
  actor.add(rig);const cone=new T.Mesh(new T.CircleGeometry(4.1,28,Math.PI/2-.55,1.1),new T.MeshBasicMaterial({color:0xbc69df,opacity:.15,transparent:true,side:T.DoubleSide,depthWrite:false}));cone.rotation.x=Math.PI/2;cone.position.y=.17;actor.add(cone);play('Idle');rogues.push({id,actor,rig,model,mixer,play,look,anchor,cone,corrupt:true,ready:read(id),wait:0,goal:null});}
 [[-5,-23],[6,-22],[-19,-14],[19,-14],[-5,-5],[5,8],[-5,17],[19,11],[-20,12]].forEach((a,i)=>spawnEnemy(i,a,false));[[-8,-13],[8,-13],[-2,14],[2,27]].forEach((a,i)=>spawnEnemy(i,a,true));
 function patrol(r,dt){const p=r.actor.position;r.wait-=dt;if(!r.goal||r.wait<0){const x=r.anchor[0]+(Math.random()-.5)*7,z=r.anchor[1]+(Math.random()-.5)*7;r.goal=clear(x,z)?[x,z]:r.anchor;r.wait=3+Math.random()*4;}const dx=r.goal[0]-p.x,dz=r.goal[1]-p.z,d=Math.hypot(dx,dz);let moving=false;if(d>.12){const step=Math.min(d,dt*.9),x=p.x+dx/d*step,z=p.z+dz/d*step;if(clear(x,z)){p.x=x;p.z=z;r.actor.rotation.y=Math.atan2(dx,dz);moving=true;}else r.goal=null;}r.play(moving?'Walk':'Idle');r.mixer.update(dt);}
 function update(dt,p,allow,detect){for(const r of rogues){r.actor.visible=Date.now()>=r.ready;r.cone.visible=true;if(!r.actor.visible)continue;patrol(r,dt);const dx=p.x-r.actor.position.x,dz=p.z-r.actor.position.z,d=Math.hypot(dx,dz);if(allow&&d<4.1&&(d<.7||(dx*Math.sin(r.actor.rotation.y)+dz*Math.cos(r.actor.rotation.y))/Math.max(.01,d)>.85)&&sight(r.actor.position,p)){detect(r);return;}}}
 function restore(keys,won){clearer.finish();actors.visible=true;for(const r of rogues){if(keys.has(r.id)){r.actor.position.set(r.anchor[0],0,r.anchor[1]);r.goal=null;if(won){r.ready=Date.now()+60000;localStorage.setItem(storageKey+'.'+r.id,String(r.ready));}}r.actor.visible=Date.now()>=r.ready;r.cone.visible=true;}}
 let lastWave=0;return {root,actors,colliders,points,rogues,loot,bounds:{x:30,z:35},walkBounds:vertoWalkable,spawn:[0,-28],title:'Verto Pico · Fallen Harbor',tick(t){if(t-lastWave>.1){lastWave=t;for(let i=0;i<wave.count;i++)wave.setY(i,base[i*3+1]+Math.sin(base[i*3]*.16+t*.9+base[i*3+2]*.23)*.10);wave.needsUpdate=true;}for(const {m,x,z,phase} of foam){m.position.x=x+Math.sin(t*.4+phase)*.8;m.position.z=z+Math.sin(t*.7+phase)*.35;}},update,fieldPatrol(dt,c,joined,admit){for(const r of rogues){r.cone.visible=false;r.actor.visible=!joined.has(r.id)&&Date.now()>=r.ready;if(!r.actor.visible)continue;patrol(r,dt);if(insideField(r.actor.position.x,r.actor.position.z,c)&&admit(r))r.actor.visible=false;}},prepareBattle(c,camera,slots){clearer.begin(c,camera,slots)},fadeBattle(v){clearer.fade(v)},restoreBattle(r,won,joined){restore(joined||new Set([r.id]),won)},beginSpectate(c){clearer.begin(c);clearer.fade(1)},endSpectate(keys,won){restore(keys,won)},dispose(){clearer.finish();for(const r of rogues)r.mixer.stopAllAction();}};
}
