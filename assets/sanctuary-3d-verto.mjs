import * as T from 'three';
import {box,cyl,group,house,roof,lantern,rock,batchStatic} from './sanctuary-3d-props.mjs?v=0.355.135';
import {configureWizardModel} from './wizard-3d-model.mjs?v=0.355.135';
import {CORRUPT_VARIANTS,corruptWizardModel} from './wizard-3d-corrupt.mjs?v=0.355.159';
import {createShadowling} from './shadowling-3d.mjs?v=0.355.166';
import {deadTree,forestGrass} from './sanctuary-3d-routes.mjs?v=0.355.174';
import {earthMaterial} from './sanctuary-3d-road.mjs?v=0.355.173';
import {sceneClearer,insideField} from './sanctuary-3d-field.mjs?v=0.355.248';
export const VERTO_STORE={x:-14,z:14.4,windowX:-11.8,windowZ:13.45,merchantX:-11.8,merchantZ:11.85};
export const vertoWalkable=(x,z)=>Math.abs(x)<=29.45&&z>=-32&&z<=21.5||Math.abs(x)<=4.95&&z>=21.5&&z<=34.45;
export function buildVerto(asset,storageKey){
 const root=new T.Group(),actors=group(root),colliders=[],points=[],rogues=[],loot=[],lamps=[],sea=new T.Group();root.add(sea);
 const solid=(x,z,w,d)=>colliders.push({x,z,w:w/2,d:d/2});
 const hash=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
 // GPU-driven tidal waves and moving moonlit highlights, without per-frame geometry uploads.
 const tide={value:0},waterMat=new T.ShaderMaterial({uniforms:{uTime:tide},vertexShader:`
 uniform float uTime;varying vec3 vSea;
 void main(){vec4 w=modelMatrix*vec4(position,1.0);w.y+=.075*sin(w.x*.43+w.z*.52-uTime*1.1)+.042*sin(w.x*.81-w.z*.31+uTime*.84);vSea=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}
 `,fragmentShader:`
 uniform float uTime;varying vec3 vSea;
 void main(){
 vec2 p=vSea.xz;float t=uTime;
 float a=p.x*.58+p.y*.83-t*1.2,b=p.x*1.75-p.y*.44+t*.82,c=p.x*.28+p.y*2.6-t*1.65;
 float flow=sin(a)*.52+sin(b)*.28+sin(c)*.20;
 float fine=sin(p.x*4.6+p.y*2.9+t*1.55+sin(a)*1.8);
 vec3 n=normalize(vec3(-(.18*cos(a)+.12*cos(b)+.035*fine),1.,-(.25*cos(a)-.08*cos(b)+.12*cos(c))));
 vec3 v=normalize(cameraPosition-vSea),l=normalize(vec3(-.25,.78,.57)),h=normalize(v+l);
 float spec=pow(max(dot(n,h),0.),46.);
 float fresnel=pow(1.-max(dot(n,v),0.),3.);
 float shallows=1.-smoothstep(2.,16.,abs(p.y-2.));vec3 color=mix(vec3(.012,.042,.083),vec3(.025,.105,.125),shallows*.65);
 color+=vec3(.012,.033,.043)*(flow+.65);
 color+=vec3(.22,.42,.55)*spec*.75+vec3(.045,.08,.13)*fresnel;
 float ribbon=pow(max(0.,sin(a+sin(b)*.55)),12.)*smoothstep(.1,.75,sin(p.x*.24-p.y*.36+t*.43));
 color+=vec3(.04,.10,.14)*ribbon;
 float coast=exp(-abs(p.y-2.75-.36*sin(p.x*.47+t*.65)-.23*sin(t*.85)) * 2.9)*smoothstep(-.25,.5,sin(p.x*1.2+t*.65));
 color+=vec3(.12,.25,.27)*coast;
 float dist=length(cameraPosition-vSea);color=mix(color,vec3(.008,.012,.023),smoothstep(55.,125.,dist));
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const water=new T.Mesh(new T.PlaneGeometry(310,235,100,80),waterMat);water.geometry.rotateX(-Math.PI/2);water.position.set(0,-.84,56);sea.add(water);
 const sand=group(root);sand.userData.fieldGround=true;
 box(sand,74,.68,39,0x494238,0,-.38,-17);
 const earth=new T.PlaneGeometry(74,39,74,39);earth.rotateX(-Math.PI/2);earth.translate(0,-.013,-17);const ec=[],ep=earth.attributes.position;
 for(let i=0;i<ep.count;i++){const x=ep.getX(i),z=ep.getZ(i),c=forestGrass(x,z,.91).lerp(new T.Color(0x74634a),.20+.12*Math.sin(x*.4+z*.53));ec.push(c.r,c.g,c.b);}
 earth.setAttribute('color',new T.Float32BufferAttribute(ec,3));sand.add(new T.Mesh(earth,earthMaterial(earth)));
 const shore=box(root,72,.18,5,0x75664f,0,-.48,2.0);
 // Coherent road network with staggered, worn paving; bare soil between streets is withered ground.
 const street=(x,z,margin=0)=>Math.abs(x)<4.0+margin||Math.abs(z+14)<3.4+margin||Math.abs(z+3)<3.0+margin||Math.abs(x+19)<2.1+margin||Math.abs(x-18)<2.1+margin;
 const paving=group(root);for(let j=0;j<35;j++){const z=-31+j*.92;for(let i=0;i<55;i++){const x=-29+i*1.08+(j%2)*.48;if(!street(x,z))continue;const c=[0x777970,0x696e68,0x8d8779,0x62675e][Math.floor(hash(x,z)*4)];const m=box(paving,1.055,.06,.895,c,x,.017,z);m.rotation.y=(hash(z,x)-.5)*.025;}}
 batchStatic(paving);
 // Staggered, grain-textured planks over a continuous timber subdeck. No repeated grid seams or gaps to water.
 const dock=group(root),railings=group(root),pilings=group(root),supports=group(dock);
 box(supports,60,.18,22,0x42332b,0,-.135,11);
 box(supports,11,.18,13,0x42332b,0,-.135,28.5);
 const grainCanvas=document.createElement('canvas');grainCanvas.width=256;grainCanvas.height=64;const grain=grainCanvas.getContext('2d');grain.fillStyle='#e6d6bd';grain.fillRect(0,0,256,64);
 for(let i=0;i<70;i++){const z=hash(i,35)*64;grain.strokeStyle=i%3?'rgba(72,42,23,.14)':'rgba(255,240,210,.19)';grain.lineWidth=.4+hash(i,36);grain.beginPath();grain.moveTo(0,z);grain.bezierCurveTo(70,z+hash(i,37)*5-2.5,170,z+hash(i,38)*4-2,256,z+hash(i,39)*3-1.5);grain.stroke();}
 const texture=new T.CanvasTexture(grainCanvas);texture.colorSpace=T.SRGBColorSpace;const plankMat=new T.MeshStandardMaterial({color:0xffffff,map:texture,roughness:.86,flatShading:true});
 const boards=[],tones=[0x79583d,0x826045,0x6e5039,0x8a674a,0x76563e,0x805c41,0x73553f];
 function boardRows(x0,x1,z0,z1){const rows=Math.ceil((z1-z0)/.46),depth=(z1-z0)/rows;for(let row=0;row<rows;row++){const z=z0+(row+.5)*depth,off=hash(row,Math.round(z0)+41)*3.3;let x=x0-off,i=0;while(x<x1){const len=3.1+hash(row,i+Math.round(z0)*11)*2.3,lo=Math.max(x,x0),hi=Math.min(x+len,x1);if(hi-lo>.025)boards.push({x:(lo+hi)/2,z,w:hi-lo-.013,d:depth-.012,c:tones[Math.floor(hash(row,i+z0)*tones.length)]});x+=len;i++;}}}
 boardRows(-30,30,0,22);boardRows(-5.5,5.5,22,35);
 const planks=new T.InstancedMesh(new T.BoxGeometry(1,.095,1),plankMat,boards.length),matrix=new T.Matrix4(),quat=new T.Quaternion(),scale=new T.Vector3();
 boards.forEach((o,i)=>{planks.setMatrixAt(i,matrix.compose(new T.Vector3(o.x,-.0475,o.z),quat,scale.set(o.w,1,o.d)));planks.setColorAt(i,new T.Color(o.c));});planks.instanceMatrix.needsUpdate=true;planks.instanceColor.needsUpdate=true;planks.userData.ownedTexture=texture;dock.add(planks);
 // Load-bearing beams sit below the planks. Exposed pilings have substantial tops rather than floating nubs.
 for(const z of [1,10.8,21.6])box(supports,60,.28,.28,0x4e3829,0,-.35,z);
 for(const x of [-4.8,4.8])box(supports,.30,.29,13,0x4e3829,x,-.35,28.5);
 for(const z of [1,10.8,21.6])for(let x=-28;x<=28;x+=7)cyl(supports,.23,.28,1.45,0x4e382b,x,-.81,z,8);
 for(const x of [-4.8,4.8])for(const z of [25,30,34])cyl(supports,.23,.28,1.45,0x4e382b,x,-.81,z,8);
 for(const [x,z] of [[-27,3],[-8,3],[8,3],[27,3],[-27,18],[-8,18],[8,18],[27,18],[-3.9,26],[3.9,32]]){const g=group(pilings,x,0,z);g.userData.fieldProp=true;cyl(g,.22,.27,1.86,0x60432d,0,-.43,0,8);cyl(g,.27,.27,.12,0x9a744e,0,.53,0,8);for(const y of [.10,.19])cyl(g,.24,.24,.055,0xa48c65,0,y,0,8);batchStatic(g);solid(x,z,.55,.55);}
 batchStatic(supports);
 // Continuous wooden railings on water-facing edges only, with no rail across the pier entrance.
 function rail(x1,z1,x2,z2){const dx=x2-x1,dz=z2-z1,L=Math.hypot(dx,dz),n=Math.ceil(L/2.8),step=L/n;for(let i=0;i<n;i++){const x=x1+dx*i/n,z=z1+dz*i/n,g=group(railings,x,0,z);g.rotation.y=Math.atan2(dx,dz);g.userData.fieldProp=true;box(g,.18,1.12,.18,0x674930,0,.52,0);box(g,.25,.10,.25,0x9e7850,0,1.10,0);for(const y of [.43,.86])box(g,.12,.12,step+.08,0x8a6847,0,y,step/2);batchStatic(g);}box(railings,.18,1.12,.18,0x674930,x2,.52,z2);}
 rail(-29.85,.12,-29.85,21.88);rail(29.85,.12,29.85,21.88);rail(-29.85,21.88,-5.5,21.88);rail(5.5,21.88,29.85,21.88);rail(-5.38,22,-5.38,34.88);rail(5.38,22,5.38,34.88);rail(-5.38,34.88,5.38,34.88);
 function cottage(x,z,w,d,wall,top,yaw=0){const g=group(root,x,0,z);g.rotation.y=yaw;g.userData.fieldProp=true;house(g,0,0,w,d,2.7+hash(x,z)*.65,wall,top);const turned=Math.abs(Math.sin(yaw))>.5;solid(x,z,(turned?d:w)+.85,(turned?w:d)+.85);return g;}
 for(const [x,z,w,d] of [[-14,-25,6,6],[-24,-20,5,6],[-13,-7,6,6],[-24,-6,5,6],[13,-25,7,6],[24,-20,5,6],[13,-7,6,5],[24,-6,5,6]])cottage(x,z,w,d,0x9b8871,0x515b5e);
 // Three varied fishing cottages, leaving the waterfront plaza and amulet storefront open.
 for(const [x,z,w,d,yaw,wall,top] of [[-24,9,5.5,5,Math.PI/2,0x987c59,0x605041],[23,7,6,5,-Math.PI/2,0x907359,0x4f5558],[17,16,5.5,4.8,Math.PI,0xa28a66,0x63513f]]){const g=cottage(x,z,w,d,wall,top,yaw);for(let i=0;i<2;i++){const barrel=cyl(g,.28,.33,.68,0x725235,-w/2+.55,.34,d/2+.8+i*.65,8);}}
 // Amulet shop has a true open window, interior counter and visible merchant.
 const store=group(root,-14,0,10);const wall=0x81654b,wood=0x4e3930;
 box(store,8,.18,7,0x674e3a,0,.09,0);box(store,8,3.4,.25,wall,0,1.7,-3.5);for(const x of [-4,4])box(store,.25,3.4,7,wall,x,1.7,0);
 box(store,3.2,3.4,.25,wall,-2.4,1.7,3.5);box(store,1.2,3.4,.25,wall,.95,1.7,3.5);box(store,1.0,3.4,.25,wall,3.5,1.7,3.5);
 box(store,1.55,.65,.26,wall,2.2,.325,3.5);box(store,1.55,.75,.26,wall,2.2,3.025,3.5);box(store,1.75,.15,.38,wood,2.2,.72,3.5);box(store,1.75,.13,.35,wood,2.2,2.61,3.5);for(const x of [1.38,3.02])box(store,.13,2.05,.36,wood,x,1.69,3.5);
 box(store,1.35,2.3,.24,0x4e3528,0,1.15,3.53);box(store,.09,.09,.16,0xd3ab63,.44,1.0,3.71);
 box(store,2.2,.95,.55,0x61442f,2.2,.48,2.63);roof(store,8.7,7.65,1.65,3.4,0x494f57);batchStatic(store);
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle='#513b30';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#cbad73';ctx.lineWidth=8;ctx.strokeRect(7,7,498,114);ctx.font='bold 51px Georgia';ctx.textAlign='center';ctx.fillStyle='#f2d38b';ctx.fillText('AMULETS',256,82);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(2.7,.65),new T.MeshBasicMaterial({map:tex}));sign.position.set(0,2.95,3.68);sign.userData.ownedTexture=tex;store.add(sign);store.userData.fieldProp=true;solid(-14,10,8.3,7.3);
 points.push({id:'amuletShop',label:'Amulet Store',x:VERTO_STORE.x,z:VERTO_STORE.z,r:1.5,door:true});points.push({id:'vertoReturn',label:'Road to Lupen',x:0,z:-31,r:1.45,door:true});
 // Ordered lights along street shoulders, dock promenades and the pier, spaced for darkness.
 const lampPositions=[[-4.9,-26],[4.9,-18],[-4.9,-8],[4.9,-1],[-19,-15.8],[19,-15.8],[-25,-2.5],[25,-2.5],[-20,3],[0,3],[20,3],[-23,19],[-10,19],[10,19],[23,19],[-4.35,28],[4.35,33]];
 for(const [x,z] of lampPositions){if(colliders.some(c=>Math.abs(c.x-x)<c.w+.65&&Math.abs(c.z-z)<c.d+.65))continue;const l=lantern(root,x,z);l.userData.fieldProp=true;lamps.push(l);const glow=l.children.find(n=>n.isMesh&&n.material?.blending===T.AdditiveBlending);if(glow){glow.position.y=.12;glow.scale.set(1.7,1.7,1);glow.renderOrder=2;}solid(x,z,.68,.68);}
 // Batched dry grass blades on corrupted soil, with scattered bare trees and rocks from the Lokin route.
 const grassVerts=[],grassColors=[],grassMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1,flatShading:true});
 const empty=(x,z,pad)=>!street(x,z,pad)&&!colliders.some(c=>Math.abs(c.x-x)<c.w+pad&&Math.abs(c.z-z)<c.d+pad);
 for(let i=0;i<2900;i++){const x=-29+hash(i,70)*58,z=-31+hash(i,71)*29;if(!empty(x,z,.24)||hash(i,72)<.24)continue;const c=new T.Color([0x70664b,0x877653,0x514e3f,0x66634e][i%4]);for(let j=0;j<4;j++){const a=hash(i,j+80)*6.283,h=.10+hash(i,j+90)*.29,w=.025+hash(i,j+100)*.024,dx=Math.cos(a),dz=Math.sin(a);grassVerts.push(x-dz*w,.005,z+dx*w,x+dz*w,.005,z-dx*w,x+dx*h*.33,h,z+dz*h*.33);for(let k=0;k<3;k++)grassColors.push(c.r,c.g,c.b);}}
 const grassGeo=new T.BufferGeometry();grassGeo.setAttribute('position',new T.Float32BufferAttribute(grassVerts,3));grassGeo.setAttribute('color',new T.Float32BufferAttribute(grassColors,3));grassGeo.computeVertexNormals();const grass=new T.Mesh(grassGeo,grassMat);root.add(grass);
 const treeSpots=[];for(let i=0;i<300&&treeSpots.length<32;i++){const x=-29+hash(i,110)*58,z=-31+hash(i,111)*28;if(!empty(x,z,1.25)||treeSpots.some(([a,b])=>Math.hypot(a-x,b-z)<3.2)||Math.hypot(x,z+28)<5)continue;const size=.55+hash(i,112)*.58,g=deadTree(root,x,z,size,i+600);g.userData.fieldProp=true;batchStatic(g);treeSpots.push([x,z]);solid(x,z,.85*size,.85*size);}
 for(let i=0;i<56;i++){const x=-28+hash(i,120)*56,z=-30+hash(i,121)*28;if(empty(x,z,.50)){const m=rock(root,x,z,.15+hash(i,122)*.23);m.userData.fieldProp=true;}}
 // Fishing props at the edges; leave spacious unobstructed pedestrian lanes.
 for(const [x,z] of [[-26,15],[25,13],[-19,20],[18,20]]){const g=group(root,x,0,z);g.userData.fieldProp=true;for(let i=0;i<2;i++)box(g,.68,.57,.66,0x74573f,i*.72,.285,0);for(const xx of [0,1.1])box(g,.07,1.48,.08,0x6c5137,xx,.74,-.65);for(let j=0;j<8;j++){const line=box(g,.023,1.22,.025,0x9f927b,.08+j*.14,.79,-.64);line.rotation.z=.25;}batchStatic(g);solid(x+.5,z,1.9,1.45);}
 const boats=[];for(const [x,z] of [[-10,29],[11,29],[29,27],[-30,27]]){const boat=group(sea,x,-.52,z),yaw=hash(x,z)*2;boat.rotation.y=yaw;box(boat,1.4,.43,3.8,0x6f4b35,0,0,0);for(const sign of [-1,1]){const bow=box(boat,1.02,.40,.85,0x725039,0,0,sign*2.03);bow.rotation.y=sign*.14;box(boat,.14,.34,3.6,0x92714c,sign*.65,.23,0);}for(let i=0;i<3;i++)box(boat,1.15,.1,.28,0x9b7954,0,.30,-1+i);batchStatic(boat);boats.push({boat,x,z,yaw,phase:hash(x,z)*6.28});}
 // Reuse the native card-battle enemy rigs and patrol/visibility contracts.
 const uniforms={center:{value:new T.Vector2()},fade:{value:0}},clearer=sceneClearer(root,uniforms,loot,{fullArena:true,exclude:[actors,sea,dock,paving,sand,shore]});
 const read=id=>Number(localStorage.getItem(storageKey+'.'+id))||0;
 const clear=(x,z)=>vertoWalkable(x,z)&&!colliders.some(c=>Math.abs(x-c.x)<c.w+.45&&Math.abs(z-c.z)<c.d+.45);
 const sight=(a,b)=>{for(let i=1;i<12;i++)if(!clear(a.x+(b.x-a.x)*i/12,a.z+(b.z-a.z)*i/12))return false;return true};
 function spawnEnemy(i,anchor,shadow){if(!clear(...anchor)){const initial=anchor;outer:for(let r=.5;r<=6;r+=.5)for(let a=0;a<16;a++){const q=[initial[0]+r*Math.cos(a*Math.PI/8),initial[1]+r*Math.sin(a*Math.PI/8)];if(clear(...q)){anchor=q;break outer;}}}let rig,model,mixer,play,look;const actor=group(actors);actor.position.set(anchor[0],0,anchor[1]);actor.rotation.y=i*1.7;const id=shadow?'shadowling'+i:'corrupt'+i;
  if(shadow){model=createShadowling(T);rig=model.root;rig.scale.setScalar(.9);let kind='Idle',time=0;mixer={update(dt){time+=dt;model.pose(kind,time)},stopAllAction(){}};play=k=>{if(k!==kind){kind=k;time=0}};look={variant:'shadowling',level:7};}
  else{rig=asset.scene.clone(true);rig.traverse(n=>{if(n.isMesh)n.material=Array.isArray(n.material)?n.material.map(m=>m.clone()):n.material.clone()});look={...CORRUPT_VARIANTS[i%CORRUPT_VARIANTS.length].look,level:7};const fields=Object.fromEntries(Object.entries(look).map(([k,value])=>[k,{value}]));for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:true};const cfg=configureWizardModel(T,{scene:rig},k=>fields[k]||(fields[k]={}));for(const f of Object.values(fields))f.oninput?.();corruptWizardModel(T,rig,cfg.staffNode,look.corruptStyle);mixer=new T.AnimationMixer(rig);let current=null,kind='';play=k=>{if(kind===k)return;const clip=T.AnimationClip.findByName(asset.animations,k)||T.AnimationClip.findByName(asset.animations,'Idle');const next=mixer.clipAction(clip).reset().play();if(current)current.crossFadeTo(next,.18,false);current=next;kind=k};}
  actor.add(rig);const cone=new T.Mesh(new T.CircleGeometry(4.1,28,Math.PI/2-.55,1.1),new T.MeshBasicMaterial({color:0xbc69df,opacity:.15,transparent:true,side:T.DoubleSide,depthWrite:false}));cone.rotation.x=Math.PI/2;cone.position.y=.17;actor.add(cone);play('Idle');rogues.push({id,actor,rig,model,mixer,play,look,anchor,cone,corrupt:true,ready:read(id),wait:0,goal:null});}
 [[-5,-23],[6,-22],[-19,-14],[19,-14],[-5,-5],[5,8],[-5,17],[19,11],[-20,12]].forEach((a,i)=>spawnEnemy(i,a,false));[[-8,-13],[8,-13],[-2,14],[2,27]].forEach((a,i)=>spawnEnemy(i,a,true));
 function patrol(r,dt){const p=r.actor.position;r.wait-=dt;if(!r.goal||r.wait<0){const x=r.anchor[0]+(Math.random()-.5)*7,z=r.anchor[1]+(Math.random()-.5)*7;r.goal=clear(x,z)?[x,z]:r.anchor;r.wait=3+Math.random()*4;}const dx=r.goal[0]-p.x,dz=r.goal[1]-p.z,d=Math.hypot(dx,dz);let moving=false;if(d>.12){const step=Math.min(d,dt*.9),x=p.x+dx/d*step,z=p.z+dz/d*step;if(clear(x,z)){p.x=x;p.z=z;r.actor.rotation.y=Math.atan2(dx,dz);moving=true;}else r.goal=null;}r.play(moving?'Walk':'Idle');r.mixer.update(dt);}
 function update(dt,p,allow,detect){for(const r of rogues){r.actor.visible=Date.now()>=r.ready;r.cone.visible=true;if(!r.actor.visible)continue;patrol(r,dt);const dx=p.x-r.actor.position.x,dz=p.z-r.actor.position.z,d=Math.hypot(dx,dz);if(allow&&d<4.1&&(d<.7||(dx*Math.sin(r.actor.rotation.y)+dz*Math.cos(r.actor.rotation.y))/Math.max(.01,d)>.85)&&sight(r.actor.position,p)){detect(r);return;}}}
 function restore(keys,won){clearer.finish();actors.visible=true;for(const r of rogues){if(keys.has(r.id)){r.actor.position.set(r.anchor[0],0,r.anchor[1]);r.goal=null;if(won){r.ready=Date.now()+60000;localStorage.setItem(storageKey+'.'+r.id,String(r.ready));}}r.actor.visible=Date.now()>=r.ready;r.cone.visible=true;}}
 return {root,actors,colliders,points,rogues,loot,bounds:{x:30,z:35},walkBounds:vertoWalkable,spawn:[0,-28],title:'Verto Pico · Fallen Harbor',tick(t){tide.value=t;for(const {boat,x,z,yaw,phase} of boats){boat.position.set(x+.13*Math.sin(t*.6+phase),-.52+.07*Math.sin(t*1.1+phase),z+.17*Math.cos(t*.55+phase));boat.rotation.set(.025*Math.sin(t*.9+phase),yaw+.025*Math.sin(t*.4+phase),.035*Math.cos(t*1.1+phase));}},update,fieldPatrol(dt,c,joined,admit){for(const r of rogues){r.cone.visible=false;r.actor.visible=!joined.has(r.id)&&Date.now()>=r.ready;if(!r.actor.visible)continue;patrol(r,dt);if(insideField(r.actor.position.x,r.actor.position.z,c)&&admit(r))r.actor.visible=false;}},prepareBattle(c,camera,slots){clearer.begin(c,camera,slots)},fadeBattle(v){clearer.fade(v)},restoreBattle(r,won,joined){restore(joined||new Set([r.id]),won)},beginSpectate(c){clearer.begin(c);clearer.fade(1)},endSpectate(keys,won){restore(keys,won)},dispose(){clearer.finish();waterMat.dispose();plankMat.dispose();texture.dispose();grassMat.dispose();for(const r of rogues)r.mixer.stopAllAction();}};
}
