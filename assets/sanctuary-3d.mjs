import * as T from 'three';
import {buildVerto,VERTO_STORE} from './sanctuary-3d-verto.mjs?v=0.355.269';
import {AMULET_ROOM,buildAmuletRoom} from './amulet-shop-room.mjs?v=0.355.269';
import {createBossEntrance} from './boss-entrance.mjs?v=0.355.277';
import {MANOR_ZONES,buildManor} from './sanctuary-3d-manor.mjs?v=0.355.258';
import {mountWorldMap} from './world-map.mjs?v=0.355.250';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {configureWizardModel} from './wizard-3d-model.mjs?v=0.355.249';
import {addBattleAnimations} from './wizard-3d-motion.mjs?v=0.355.135';
import {randomWizardLook} from './wizard-3d-battle.mjs?v=0.355.248';
import {buildOutdoor} from './sanctuary-3d-outdoor.mjs?v=0.355.269';
import {WORKSHOP} from './lorenzo-workshop.mjs?v=0.355.269';
import {buildInterior} from './sanctuary-3d-interiors.mjs?v=0.355.226';
import {createDaiDiara,DAI_DIALOGUE} from './sanctuary-3d-dai-diara.mjs?v=0.355.135';
import {readStory,storyUI} from './sanctuary-3d-story.mjs?v=0.355.249';
import {potion,group} from './sanctuary-3d-props.mjs?v=0.355.135';
import {createElora,ELORA_GREETING} from './sanctuary-3d-elora.mjs?v=0.355.159';
import {buildForest,FIELD_SLOTS} from './sanctuary-3d-forest.mjs?v=0.355.249';
import {buildLokinRoad,LOKIN_RETURN,LOKIN_ENTRY_YAW,LOKIN_LAYOUT,rotateLokinPoint} from './sanctuary-3d-lokin-road.mjs?v=0.355.248';
import {buildLokinTown,LOKIN_TOWN_SPAWN,LOKIN_TOWN_RETURN} from './sanctuary-3d-lokin-town.mjs?v=0.355.215';
import {moveKey,routeIds,routeCrossing,doorwayCrossing,withinInteraction,manorArrivalLocks,releaseManorArrivalLocks} from './world-controls.mjs?v=0.355.269';
import {addSample,sampleMotion,fieldSlot} from './world-net-motion.mjs?v=0.355.253';
import {buildChapel,CHAPEL_STAIRS,BOSS_GATE} from './sanctuary-3d-chapel.mjs?v=0.355.248';
import {YELVIN_LOOK,applyYelvinModel} from './yelvin-3d.mjs?v=0.355.193';
const isHouse=id=>['shevaHouse','keyHouse','tailor','amuletShop','lorenzoShop'].includes(id);
const isChapel=id=>['chapel','chapelBasement','chapelBoss','halaChamber','chapelRest'].includes(id);
const isManor=id=>MANOR_ZONES.includes(id);
const isWild=id=>id==='forest'||id==='lokinRoad'||id==='lokinTown'||id==='vertoPico'||isChapel(id)||isManor(id);
// Match the combat canvas's 2x pixel ratio on normal phones; bound GPU work
// on very large desktops instead of globally downscaling the battlefield.
function fieldCameraFrame(vw,vh,zoom=0){
    const original=Math.max(.001,Math.min(vw/1000,vh/(vw<700?1080:890)))*1.12;
    const originalY=Math.max(0,Math.min(20,(vh-730*original)*.04));
    const margin=Math.min(5,vw*.009),limit=Math.max(.001,Math.min((vw-2*margin)/944,(vh-90)/560));
    const castFit=Math.min(original*1.36,limit);
    const landscape=vw>vh&&vh<=620;
    const cardHeight=landscape?Math.max(85,Math.min(145,vh*.33)):Math.max(140,Math.min(222,vh*.28));
    // Reserve the fan's height, controls, rotation allowance and a small gap.
    const handTop=vh-cardHeight-74;
    const selectLimit=Math.max(.001,(handTop-14-48)/(697-150));
    const selectFit=Math.min(original*1.18,castFit/1.065,selectLimit);
    const fit=selectFit+(castFit-selectFit)*zoom;
    const centerY=originalY+450*original;
    const selectY=Math.max(48-150*selectFit,Math.min(centerY-450*selectFit,handTop-14-697*selectFit));
    const castCenter=Math.max(78+246*castFit,Math.min(vh*.44,vh-65-246*castFit));
    const castY=castCenter-450*castFit;
    return {scale:fit,x:(vw-1000*fit)/2,y:selectY+(castY-selectY)*zoom};
  }
function fieldRenderDensity(w,h){return Math.min(devicePixelRatio||1,2,2048/Math.max(w,h),Math.sqrt(2500000/(w*h)))}
import {createFieldRing,ringFade,FIELD_MARK_Y,FIELD_CAMERA_X,FIELD_CAMERA_Y,FIELD_CAMERA_Z,WORLD_CAMERA_YAW,FIELD_Z,insideField} from './sanctuary-3d-field.mjs?v=0.355.248';
import {corruption} from './sanctuary-3d-routes.mjs?v=0.355.174';
const el=id=>document.getElementById(id),view=el('view'),fade=el('fade'),hint=el('hint'),interact=el('interact');
try{
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});const mobile=matchMedia('(pointer:coarse)').matches,worldDensity=()=>Math.min(devicePixelRatio||1,mobile?1.5:2,2048/Math.max(1,view.clientWidth,view.clientHeight),Math.sqrt(1800000/Math.max(1,view.clientWidth*view.clientHeight)));renderer.setPixelRatio(worldDensity());view.prepend(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color(0x172b38);scene.fog=new T.Fog(0x172b38,31,66);
 const ambient=new T.HemisphereLight(0xa6c9f0,0x526b55,2);scene.add(ambient);const key=new T.DirectionalLight(0xbad5ff,2.1);key.position.set(-10,16,7);scene.add(key);const fill=new T.DirectionalLight(0xffc591,.65);fill.position.set(8,4,-4);scene.add(fill);
 const camera=new T.OrthographicCamera(-10,10,10,-10,.1,100),focus=new T.Vector3();
 const battlePreview=new URLSearchParams(location.search).get('battlePreview')==='1'&&parent!==window;
 const story=battlePreview?parent.WizardryReadTownBattlePreview?.():new URLSearchParams(location.search).get('story')==='1'?readStory():null;
 let quest=story&&!battlePreview?parent.WizardryReadQuest?.():null;
 const invasion=()=>!!quest&&quest.stage>=1&&quest.stage<=3;
 const combatZone=id=>id!=='chapelRest'&&(isWild(id)||(!id&&invasion()));
 const intro=story?.phase==='intro',wakePreview=intro||new URLSearchParams(location.search).get('start')==='basement';
 let savedLocation=story&&!intro&&story.resumeLocation&&[null,'shop','library','libraryBasement','forest','lokinRoad','lokinTown','chapel','chapelBasement','chapelBoss','shevaHouse','keyHouse','tailor','vertoPico','amuletShop','lorenzoShop','halaChamber','chapelRest',...MANOR_ZONES].includes(story.resumeLocation.inside)?story.resumeLocation:null;
 // Convert older saved Route II locations into the rotated coordinate system.
 if(savedLocation?.inside==='lokinRoad'&&savedLocation.lokinLayout!==LOKIN_LAYOUT&&Number.isFinite(savedLocation.x)&&Number.isFinite(savedLocation.z)){
  const [x,z]=rotateLokinPoint(savedLocation.x,savedLocation.z);
  savedLocation={...savedLocation,x,z,yaw:Number.isFinite(savedLocation.yaw)?savedLocation.yaw+Math.PI/2:LOKIN_ENTRY_YAW,lokinLayout:LOKIN_LAYOUT};
 }
 const previewParams=new URLSearchParams(location.search),lorenzoPage=!story&&/\/lorenzo-preview-v26[789]\.html$/.test(location.pathname),lorenzoInterior=!story&&(previewParams.get('start')==='amulet'||lorenzoPage&&previewParams.get('room')==='shop');
 const lorenzoPreview=!story&&!lorenzoInterior&&(lorenzoPage&&previewParams.get('room')!=='outside'||previewParams.get('cutscene')==='lorenzo');
 const vertoPreview=!story&&(lorenzoPreview||lorenzoInterior||lorenzoPage||previewParams.get('start')==='verto');const lokinPreview=!story&&new URLSearchParams(location.search).get('start')==='lokin',townPreview=!story&&new URLSearchParams(location.search).get('start')==='town';
 const cutscenePreview=!story&&['fana','yelvin','halaGhoul'].includes(new URLSearchParams(location.search).get('cutscene'))?new URLSearchParams(location.search).get('cutscene'):null;
 let bossScene=null,previewBattle=null;
 const manorPreview=!story&&new URLSearchParams(location.search).get('start')==='manor',previewFloor=new URLSearchParams(location.search).get('floor'),manorPreviewZone=({ground:'manorGround',second:'manorSecond',third:'manorThird'})[previewFloor]||'manorApproach';
 let inside=cutscenePreview?(cutscenePreview==='fana'?'manorThird':cutscenePreview==='halaGhoul'?'halaChamber':'chapelBoss'):manorPreview?manorPreviewZone:wakePreview?'libraryBasement':savedLocation?savedLocation.inside:lorenzoInterior?'amuletShop':vertoPreview?'vertoPico':townPreview?'lokinTown':lokinPreview?'lokinRoad':story&&story.quest!=='accepted'&&!quest?.stage?'library':null,zone=inside&&!isWild(inside)&&!isHouse(inside)?buildInterior(inside):buildOutdoor(quest,workshopState()),transitioning=false,near=null;scene.add(zone.root);
 function vertoNight(){scene.background.setHex(0x101725);scene.fog.color.copy(scene.background);scene.fog.near=35;scene.fog.far=100;ambient.color.setHex(0x8ea9df);ambient.groundColor.setHex(0x544437);ambient.intensity=1.15;key.color.setHex(0xa0b8ed);key.intensity=1.05;fill.intensity=.42;}
 function roomLighting(){ambient.color.setHex(0xa6c9f0);ambient.groundColor.setHex(0x526b55);ambient.intensity=2;if(!inside&&invasion()){scene.background.setHex(0x10111d);scene.fog.color.copy(scene.background);scene.fog.near=17;scene.fog.far=45;key.color.setHex(0x918dbb);key.intensity=.8;fill.intensity=.22;return;}if(inside==='vertoPico'){vertoNight();return;}const room=inside&&(!isWild(inside)||(isManor(inside)&&inside!=='manorApproach')),warm=room&&inside!=='library';scene.background.setHex(room?0x1c2428:0x668ca0);scene.fog.color.copy(scene.background);scene.fog.near=31;scene.fog.far=66;key.color.setHex(warm?0xffe0b0:0xbad5ff);key.intensity=room?1.25:2.1;fill.intensity=room?.85:.65;}roomLighting();el('title').textContent=zone.title;
 let flickers=[];function bindFlickers(){flickers=[];zone.root.traverse(n=>{if(typeof n.userData.flicker==='function')flickers.push(n.userData.flicker)})}bindFlickers();
 let alwaysRun=false;try{alwaysRun=localStorage.getItem('wizardry.sanctuary.alwaysRun')==='true'}catch{}
 const settings=el('settings'),runOption=el('alwaysRun');runOption.checked=alwaysRun;
 const VERSION_KEY='wizardry.hud.showVersion';function applyVersionSetting(show){el('worldVersion').hidden=!show;el('showVersion').checked=show;try{localStorage.setItem(VERSION_KEY,String(show))}catch{}}let versionVisible=true;try{versionVisible=localStorage.getItem(VERSION_KEY)!=='false'}catch{}applyVersionSetting(versionVisible);el('showVersion').onchange=()=>applyVersionSetting(el('showVersion').checked);window.WizardryShowVersion=applyVersionSetting;
 el('openSettings').onclick=()=>{if(cinematic!=='rest'&&(!intro||!cinematic)){el('settingsArea').textContent=el('title').textContent;settings.showModal()}};el('closeSettings').onclick=()=>settings.close();
 el('worldFriends').hidden=!story||battlePreview;el('worldFriends').onclick=async()=>{const status=el('worldFriendsStatus');status.textContent='';try{if(typeof parent.WizardryOpenFriends!=='function')throw Error('Friends are available in the signed-in game.');await parent.WizardryOpenFriends();}catch(e){status.textContent=e.message;}};
 window.WizardrySetAlwaysRun=on=>{alwaysRun=!!on;runOption.checked=alwaysRun;try{localStorage.setItem('wizardry.sanctuary.alwaysRun',String(alwaysRun))}catch{}};runOption.onchange=()=>window.WizardrySetAlwaysRun(runOption.checked);
 const asset=await new GLTFLoader().loadAsync('./assets/wizard-base-v1.gltf?v=0.355.135');addBattleAnimations(T,asset.animations);
 const forestAsset={scene:asset.scene.clone(true),animations:asset.animations};forestAsset.scene.traverse(n=>{if(n.isMesh)n.material=Array.isArray(n.material)?n.material.map(m=>m.clone()):n.material.clone()});
 function buildAbandonedHouse(id){const root=new T.Group(),actors=new T.Group(),colliders=[],points=[{id:'houseExit',label:'Leave house',x:0,z:4.25,r:1.1,door:true}];root.add(actors);const material=c=>new T.MeshStandardMaterial({color:c,roughness:.95,flatShading:true});function b(w,h,d,x,y,z,c,block=false){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material(c));m.position.set(x,y,z);root.add(m);if(block)colliders.push({x,z,w:w/2,d:d/2});return m}b(9,.15,10,0,-.08,0,0x53504a);b(9,2.6,.22,0,1.3,-5,0x66615a);b(.22,2.6,10,-4.5,1.3,0,0x65605b);b(.22,.75,10,4.5,.375,0,0x66615a);b(3.6,.7,.22,-2.7,.35,5,0x66615a);b(3.6,.7,.22,2.7,.35,5,0x66615a);const dx=id==='shevaHouse'?-2.45:1.9,dz=-2.0;b(2.4,.13,1.15,dx,1,dz,0x493a2d,true);for(const x of [-.95,.95])for(const z of [-.42,.42])b(.13,1,.13,dx+x,.5,dz+z,0x3a312a);if(id==='keyHouse'){const key=new T.Group(),gold=new T.MeshStandardMaterial({color:0xcbb57c,metalness:.7,roughness:.35});const ring=new T.Mesh(new T.TorusGeometry(.15,.035,5,10),gold),shaft=new T.Mesh(new T.BoxGeometry(.40,.065,.065),gold),tooth=new T.Mesh(new T.BoxGeometry(.08,.065,.15),gold);ring.rotation.x=Math.PI/2;shaft.position.x=.27;tooth.position.set(.42,0,.06);key.add(ring,shaft,tooth);key.position.set(dx,1.12,dz);root.add(key);if(parent.WizardryHalaKey?.('has'))key.visible=false;else points.push({id:'halaKey',label:'Old Cathedral Key',x:dx,z:dz,r:1.8});return {root,actors,colliders,points,rogues:[],loot:[],bounds:{x:4.15,z:4.65},spawn:[0,3.5],title:'Lokin · Abandoned House',tick:()=>{key.visible=!parent.WizardryHalaKey?.('has')}}}return {root,actors,colliders,points,rogues:[],loot:[],bounds:{x:4.15,z:4.65},spawn:[0,3.5],title:'Lokin · Abandoned House',tick:()=>{}}}
 function buildLorenzoRoom(){
  const root=new T.Group(),actors=new T.Group(),colliders=[],points=[{id:'exit',label:'Leave workshop',x:0,z:4.25,r:1.15,door:true},{id:'lorenzoCraft',label:'Lorenzo · Staff & Amulet Crafter',x:0,z:-1.45,r:1.7}];root.add(actors);
  const materials=new Map(),mat=c=>{if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.8,flatShading:true}));return materials.get(c);};
  function b(w,h,d,x,y,z,c,solid=false){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);root.add(m);if(solid)colliders.push({x,z,w:w/2,d:d/2});return m;}
  b(9,.16,10,0,-.08,0,0x62483a);for(let i=0;i<19;i++)b(8.98,.035,.49,0,.008,-4.75+i*.52,[0x8d6348,0x986c4e,0x80583f][i%3]);b(9,3,.25,0,1.5,-5,0xa48d71);b(.25,3,10,-4.5,1.5,0,0x76604e);b(.25,.65,10,4.5,.325,0,0x76604e);b(3.6,.65,.25,-2.7,.325,5,0x76604e);b(3.6,.65,.25,2.7,.325,5,0x76604e);
  b(3.8,1,.85,0,.5,-2.4,0x694935,true);b(4,.12,1,0,1.04,-2.4,0x9c7450);b(3.1,.025,3,0,.035,.75,0x4f635d);
  // Left staff rack, right amulet display and a rear working bench.
  b(.74,2.5,3.5,-3.6,1.25,-1.1,0x664a35,true);b(.83,.18,3.65,-3.6,.22,-1.1,0x97724b);
  for(let i=0;i<5;i++){const z=-2.6+i*.72,rod=new T.Mesh(new T.CylinderGeometry(.05,.075,1.86,7),mat([0x79543b,0x5c3b2b,0xb18a60][i%3]));rod.position.set(-3.16,1.2,z);root.add(rod);const gem=new T.Mesh(new T.OctahedronGeometry(.16),mat([0x6596bc,0xbda36c,0x9463ab,0x74ad98,0xc16e57][i]));gem.position.set(-3.16,2.19,z);root.add(gem);}
  b(.8,1.15,3.6,3.45,.58,-1.2,0x674a36,true);b(.94,.12,3.72,3.45,1.18,-1.2,0x98734b);
  for(let i=0;i<6;i++){const z=-2.6+i*.55,ring=new T.Mesh(new T.TorusGeometry(.14,.025,6,16),mat(0xc8a15c));ring.rotation.x=-Math.PI/2;ring.position.set(3.38,1.29,z);root.add(ring);const gem=new T.Mesh(new T.OctahedronGeometry(.10),mat([0xa476ca,0x70b6aa,0xc96a55][i%3]));gem.position.set(3.38,1.35,z+.15);root.add(gem);}
  b(3.4,.88,.85,0,.44,-4.28,0x735139,true);b(3.6,.12,.98,0,.92,-4.28,0x9c7854);
  for(let i=0;i<4;i++)b(.3,.18,.34,-1.2+i*.8,1.07,-4.28,[0x4e6766,0xb6a46e,0x896c50,0x745681][i]);
  const glow=new T.PointLight(0xffc58c,1.8,8);glow.position.set(0,2.8,-2.2);root.add(glow);
  return {root,actors,colliders,points,rogues:[],loot:[],bounds:{x:4.15,z:4.65},spawn:[0,3.5],title:'Lorenzo’s Staff & Amulet Workshop',tick:()=>{},dispose(){for(const m of materials.values())m.dispose();}};
 }
 function buildSpecialRoom(id){if(id==='amuletShop')return buildAmuletRoom();if(id==='lorenzoShop')return buildLorenzoRoom();const root=new T.Group(),actors=new T.Group(),colliders=[],points=[{id:id==='tailor'?'exit':'amuletExit',label:'Leave',x:0,z:4.25,r:1.15,door:true}];root.add(actors);const tailor=id==='tailor';function b(w,h,d,x,y,z,c,block=false){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.85,flatShading:true}));m.position.set(x,y,z);root.add(m);if(block)colliders.push({x,z,w:w/2,d:d/2});return m;}b(9,.16,10,0,-.08,0,tailor?0x9a7453:0x4d4144);b(9,3,.25,0,1.5,-5,tailor?0xb3a087:0x62565a);b(.25,3,10,-4.5,1.5,0,0x76604e);b(.25,.65,10,4.5,.325,0,0x76604e);b(3.6,.65,.25,-2.7,.325,5,0x76604e);b(3.6,.65,.25,2.7,.325,5,0x76604e);b(3.8,1,.85,0,.5,-2.4,0x694935,true);for(const x of [-3.5,3.5]){b(.65,2.2,3,x,1.1,-1.7,0x604736,true);for(let i=0;i<4;i++)b(.75,.15,3,x,.38+i*.52,-1.7,0x966e4e);for(let i=0;i<5;i++)b(.55,.25,.42,x,.59+(i%3)*.52,-2.75+i*.52,tailor?[0x754c77,0x385e83,0x9d593e,0x437a62,0xc5a563][i]:0x59454f);}b(3.5,.035,3,0,.02,1,tailor?0x79465d:0x393036);if(tailor){points.push({id:'tailorSheva',label:'Sheva · Tailoring',x:0,z:-1.45,r:1.7});for(let i=0;i<4;i++){const cloth=b(.5,.10,.43,-1.3+i*.85,1.055,-2.4,[0x7c3d53,0x334f84,0x4c785e,0xe0b76c][i]);cloth.rotation.y=i*.12;}}else{const jewel=new T.Group(),gold=new T.MeshStandardMaterial({color:0xe0b865,metalness:.65,roughness:.32});const chain=new T.Mesh(new T.TorusGeometry(.19,.025,6,20),gold),stone=new T.Mesh(new T.OctahedronGeometry(.13),new T.MeshStandardMaterial({color:0x9a63c5,emissive:0x452365,emissiveIntensity:.45}));stone.position.y=-.18;jewel.add(chain,stone);jewel.position.set(0,1.36,-2.35);root.add(jewel);points.push({id:'merchantTalk',label:'Lorenzo',x:0,z:-1.45,r:1.7});for(let i=0;i<9;i++){const debris=b(.32,.11,.28,-2.6+(i%5)*1.13,.07,1.9-Math.floor(i/5)*1.15,0x382d37);debris.rotation.y=i*.8;}return {root,actors,colliders,points,rogues:[],loot:[],bounds:{x:4.15,z:4.65},spawn:[0,3.5],title:'Verto Pico · Amulet Store',tick:t=>{jewel.visible=false;jewel.rotation.y=t;}};}return {root,actors,colliders,points,rogues:[],loot:[],bounds:{x:4.15,z:4.65},spawn:[0,3.5],title:'Sheva’s Tailoring Shop',tick:()=>{}};}
 function workshopState(){if(!story){const n=Math.max(0,Math.min(4,Number(new URLSearchParams(location.search).get('workshop'))||0));return {stage:n,progress:n===4?100:Math.max(0,(n-1)*33)};}return parent.WizardryReadLorenzoWorkshop?.()||{stage:0,progress:0};}
 function makeZone(id){return id==='vertoPico'?buildVerto(forestAsset,(story?.locationKey||'wizardry.verto.test')+'.vertoPico'):['tailor','amuletShop','lorenzoShop'].includes(id)?buildSpecialRoom(id): isManor(id)?buildManor(forestAsset,id,(story?.locationKey||'wizardry.manor.test')+'.'+id):isHouse(id)?buildAbandonedHouse(id):isChapel(id)?buildChapel(forestAsset,id,(story?.locationKey||'wizardry.chapel.test')+'.'+id,battlePreview,Math.max(1,window.WizardryChapelPartySize||1)):id==='forest'?buildForest(forestAsset,story?.locationKey||'wizardry.forest.test'):id==='lokinRoad'?buildLokinRoad(forestAsset,story?.locationKey||'wizardry.lokinroad.test'):id==='lokinTown'?buildLokinTown(forestAsset,story?.locationKey||'wizardry.lokin.town.test',battlePreview,quest):id?buildInterior(id):buildOutdoor(quest,workshopState())}
 if(combatZone(inside)||isHouse(inside)||inside==='chapelRest'){scene.remove(zone.root);zone.root.traverse(n=>{if(n.isMesh)n.geometry.dispose()});zone=makeZone(inside);scene.add(zone.root);roomLighting();el('title').textContent=zone.title;bindFlickers()}
 const dai=createDaiDiara(asset);scene.add(dai.root);let daiTalking=false,daiLine=0;
 function placeDai(){
  dai.root.visible=story?(story.phase==='intro'?inside==='libraryBasement':inside==='library'):inside==='libraryBasement';daiTalking=false;
  if(dai.root.visible){const x=inside==='library'?-.05:.35,z=inside==='library'?1.38:-1.60;dai.root.position.set(x,0,z);dai.root.rotation.y=-.65;if(story?.phase!=='intro'){zone.colliders.push({x,z,w:.26,d:.26});zone.points.push({id:'dai',label:'Dai-diara',x,z,r:1.55});}}
 }placeDai();
 const elora=createElora(asset);scene.add(elora.root);
 function placeElora(){elora.root.visible=inside==='shop';if(elora.root.visible){elora.root.position.set(0,0,-2.72);elora.root.rotation.y=0;zone.colliders.push({x:0,z:-2.72,w:.27,d:.23});}}placeElora();
 function citizen(name,look,spikes=false){
  const rig=forestAsset.scene.clone(true),materials=new Map();rig.traverse(n=>{if(n.isMesh){const clone=m=>{if(!materials.has(m))materials.set(m,m.clone());return materials.get(m)};n.material=Array.isArray(n.material)?n.material.map(clone):clone(n.material)}});
  const fields={};for(const [k,v] of Object.entries({robe:'#d7b536',trim:'#7041a0',crystal:'#a997da',boots:'#514139',staffColor:'#5d4735',sculptColor:'#8f70ac',skin:'#d7a780',hairColor:'#f0eee9',beardColor:'#d7d2ca',hairStyle:'Short',beardStyle:'None',hatStyle:'None',staffSculpt:'none',...look}))fields[k]={value:v};for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:k!=='staff'};const cfg=configureWizardModel(T,{scene:rig},k=>fields[k]||(fields[k]={}));for(const f of Object.values(fields))f.oninput?.();if(cfg.staffNode)cfg.staffNode.visible=false;
  if(spikes){const head=rig.getObjectByName('Head');if(head){const mat=new T.MeshStandardMaterial({color:0xf3f1e9,roughness:.8,flatShading:true});for(let i=0;i<9;i++){const a=i*Math.PI*2/9,tip=new T.Mesh(new T.ConeGeometry(.072,.23+(i%3)*.025,5),mat);tip.position.set(Math.sin(a)*.125,.355+(.018*(i%2)),Math.cos(a)*.112);tip.rotation.z=-Math.sin(a)*.54;tip.rotation.x=Math.cos(a)*.50;head.add(tip)}const top=new T.Mesh(new T.ConeGeometry(.10,.29,5),mat);top.position.set(.015,.42,-.03);top.rotation.z=-.25;head.add(top)}}
  const root=new T.Group();root.name=name;root.add(rig);scene.add(root);const mix=new T.AnimationMixer(rig);let current=null,kind='';function play(k){if(k===kind)return;const clip=T.AnimationClip.findByName(asset.animations,k);if(!clip)return;const next=mix.clipAction(clip).reset().play();if(current)current.crossFadeTo(next,.15,false);current=next;kind=k}play('Idle');return {root,rig,play,update:dt=>mix.update(dt)};
 }
 const saloz=citizen('Saloz',{},true),sheva=citizen('Sheva',{robe:'#587685',trim:'#d0b47e',hairColor:'#805345',hairStyle:'Medium',skin:'#d6a783'});
 function marker(root){const g=new T.Group(),mat=new T.MeshBasicMaterial({color:0xffdf58});const bar=new T.Mesh(new T.BoxGeometry(.13,.40,.13),mat),dot=new T.Mesh(new T.BoxGeometry(.13,.13,.13),mat);bar.position.y=.11;dot.position.y=-.20;g.add(bar,dot);g.position.y=3.15;g.visible=false;root.add(g);return g}
 const salozMark=marker(saloz.root),daiMark=marker(dai.root);const merchant=citizen('Lorenzo',{robe:'#6c7562',trim:'#b79b64',hairColor:'#594737',hairStyle:'Short',beardColor:'#594737',beardStyle:'Short',skin:'#d1a47f'});merchant.root.visible=false;const merchantMark=marker(merchant.root);
 function placeCitizens(){zone.points=zone.points.filter(q=>q.id!=='sheva');placeMerchant();const stage=parent.WizardryReadShevaQuest?.()?.stage;saloz.root.visible=!!story&&!battlePreview&&!inside;sheva.root.visible=!!story&&!battlePreview&&(stage===2||stage===1&&inside==='shevaHouse'||stage===3&&inside==='tailor');if(saloz.root.visible){zone.points=zone.points.filter(q=>q.id!=='saloz');zone.colliders=zone.colliders.filter(c=>!c.saloz);const x=9.6,z=-3.7;saloz.root.position.set(x,0,z);saloz.root.rotation.y=.65;zone.points.push({id:'saloz',label:'Saloz',x,z,r:1.5});zone.colliders.push({x,z,w:.28,d:.28,saloz:true})}if(sheva.root.visible&&stage===1){const x=-3.1,z=-3.65;sheva.root.position.set(x,0,z);sheva.root.rotation.y=.7;sheva.rig.scale.y=1;sheva.rig.rotation.x=0;zone.points.push({id:'sheva',label:'Sheva',x,z,r:1.9});}else{sheva.rig.scale.y=1;sheva.rig.rotation.x=0;if(stage===3&&inside==='tailor'){sheva.root.position.set(0,0,-3.1);sheva.root.rotation.y=0;}}}
 function npcName(root,name){const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;const ctx=canvas.getContext('2d');ctx.font='bold 28px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeStyle='#111820';ctx.lineWidth=6;ctx.strokeText(name,128,32);ctx.fillStyle='#fff2d0';ctx.fillText(name,128,32);const texture=new T.CanvasTexture(canvas),sprite=new T.Sprite(new T.SpriteMaterial({map:texture,depthTest:false,transparent:true}));sprite.position.y=2.65;sprite.scale.set(2.1,.525,1);root.add(sprite);return sprite}
 function curlSheva(){const rig=sheva.rig;const bone=(name)=>rig.getObjectByName(name)||rig.getObjectByName(name.replace('_',''));const pelvis=bone('Pelvis'),spine=bone('Spine'),head=bone('Head');if(pelvis)pelvis.position.y-=.41;if(spine)spine.rotateX(.52);if(head)head.rotateX(.40);for(const side of [-1,1]){const hip=bone('Hip_'+side),knee=bone('Knee_'+side),ankle=bone('Ankle_'+side),shoulder=bone('Shoulder_'+side),elbow=bone('Elbow_'+side),wrist=bone('Wrist_'+side);if(hip)hip.rotateX(-1.0);if(knee)knee.rotateX(1.65);if(ankle)ankle.rotateX(-.55);if(shoulder){shoulder.rotateX(-.80);shoulder.rotateZ(-side*.22)}if(elbow)elbow.rotateX(-1.15);if(wrist)wrist.rotateX(.18)}}
 const shevaName=npcName(sheva.root,'Sheva');npcName(merchant.root,'Lorenzo');npcName(saloz.root,'Saloz');npcName(dai.root,'Dai-diara');npcName(elora.root,'Elora');
 let escortTrail=[],escortZone=undefined,escortWas=false,reunion=null,escortOwner=null;let merchantTrail=[],merchantZone=null,merchantOwner=null,merchantScene=false,merchantArrived=false;
 let previewMerchantUnlocked=lorenzoInterior||lorenzoPage&&previewParams.get('room')==='outside',previewMerchantOffered=false;
 function merchantQuest(){return vertoPreview?{stage:1,unlocked:previewMerchantUnlocked,offered:previewMerchantOffered,title:'A Merchant’s Escape',xp:320,gold:250}:parent.WizardryReadMerchantQuest?.();}
 function placeMerchant(){const q=merchantQuest();merchant.root.visible=false;merchantTrail=[];merchantZone=undefined;merchantOwner=null;if(inside==='lorenzoShop'&&workshopState().stage===4){merchant.root.visible=true;merchant.root.position.set(0,0,-3.12);merchant.root.rotation.y=0;merchant.play('Idle');return;}if(!q||battlePreview)return;if(q.stage<2&&inside==='amuletShop'){merchant.root.visible=true;merchant.root.position.set(AMULET_ROOM.merchant.x,0,AMULET_ROOM.merchant.z);merchant.root.rotation.y=0;merchant.play('Idle');}if(q.stage===2){merchant.root.visible=true;merchantArrived=false;}}
 function tickMerchant(dt){const q=merchantQuest();if(vertoPreview&&inside==='amuletShop'){merchant.root.visible=true;merchantMark.visible=false;merchant.play('Idle');merchant.update(dt);return;}if(inside==='lorenzoShop'&&workshopState().stage===4){merchant.root.visible=true;merchantMark.visible=false;merchant.play('Idle');merchant.update(dt);return;}if(!story||battlePreview||merchantScene)return;if(merchantArrived&&q?.stage===3&&sideDialog.open){merchant.root.visible=true;merchant.play('Idle');merchant.update(dt);return;}const local=q?.stage===2,remoteEntry=!local&&q?.stage!==3?Object.entries(partyPeers).filter(([id,m])=>id!==partySelf&&m.pos?.merchant===2).sort(([a],[b])=>a.localeCompare(b))[0]:null;const remote=remoteEntry&&remoteActors.get(remoteEntry[0]),follow=local?player:remote?.root;if(!follow){merchant.root.visible=!!q&&q.stage<2&&!remoteEntry&&inside==='amuletShop';merchantMark.visible=merchant.root.visible;if(merchant.root.visible){merchant.rig.position.y=0;merchant.root.position.set(AMULET_ROOM.merchant.x,0,AMULET_ROOM.merchant.z);merchant.root.rotation.y=0;merchant.play('Idle');merchant.update(dt);}return;}if(remoteEntry&&remoteEntry[1].pos.zone!==(inside||'sanctuary')){merchant.root.visible=false;merchantMark.visible=false;return;}merchant.root.visible=!encounter;merchantMark.visible=false;const p=follow.position,pos=merchant.root.position,owner=local?'local':remoteEntry[0];if(merchantOwner!==owner||merchantZone!==inside){merchantOwner=owner;merchantZone=inside;merchantTrail=[];const x=p.x-Math.sin(follow.rotation.y)*1.5,z=p.z-Math.cos(follow.rotation.y)*1.5;pos.set(walkable(x,z)?x:p.x,0,walkable(x,z)?z:p.z);}const last=merchantTrail.at(-1);if(!last||Math.hypot(p.x-last.x,p.z-last.z)>.35)merchantTrail.push({x:p.x,z:p.z});if(merchantTrail.length>100)merchantTrail.shift();while(merchantTrail.length>1&&Math.hypot(pos.x-merchantTrail[0].x,pos.z-merchantTrail[0].z)<.35)merchantTrail.shift();const dist=Math.hypot(p.x-pos.x,p.z-pos.z),goal=merchantTrail[0]||p;let moved=false;if(!encounter&&!transitioning&&!modalOpen()&&dist>1.35){const dx=goal.x-pos.x,dz=goal.z-pos.z,d=Math.hypot(dx,dz);if(d>.02){const step=Math.min(d,dt*(dist>3?4.6:1.35)),x=pos.x+dx/d*step,z=pos.z+dz/d*step;if(walkable(x,z)){pos.x=x;pos.z=z;moved=true;}else if(walkable(x,pos.z)){pos.x=x;moved=true;}else if(walkable(pos.x,z)){pos.z=z;moved=true;}pos.y=groundY(pos.x,pos.z);merchant.root.rotation.y=Math.atan2(dx,dz);}}merchant.play(moved?(dist>3?'Run':'Walk'):'Idle');merchant.update(dt);if(local&&!inside&&!encounter&&!transitioning&&!modalOpen()&&!merchantArrived&&dist<3){merchantArrived=true;merchant.root.rotation.y=Math.atan2(player.position.x-pos.x,player.position.z-pos.z);const reward=parent.WizardryMerchantAction?.('claim');if(reward){sideSay('Lorenzo','Thank you so much, here take these.');sideButton('Continue',()=>{sideSay('A Merchant’s Escape','Quest Complete · Received: '+reward.xp+' XP · '+reward.gold+' Gold · Golden Amulet · '+(reward.card||'Tier 2 card unavailable'));sideButton('Continue',()=>{sideSay('Lorenzo','I craft staffs and amulets. I’ll build a new workshop here in Lupen’s Sanctuary. Come back when it’s finished!');sideButton('Close',()=>{sideClose();merchant.root.visible=false;zone.updateWorkshop?.(workshopState());});});});syncWorldVitals();window.WizardryRefreshGold?.();}else merchantArrived=false;}}
 function merchantOffer(){const q=merchantQuest();if(!q)return;if(vertoPreview){previewMerchantOffered=true;sideSay(q.title,'Escort Lorenzo to Lupen’s Sanctuary. Rewards: '+q.xp+' XP · '+q.gold+' Gold · Golden Amulet · Tier 2 card. (Quest preview only.)');sideButton('Accept quest',()=>{sideSay('Lorenzo','Oh thank goodness!');sideButton('Close',sideClose);});sideButton('Decline',()=>{sideSay('Lorenzo',"That's too bad.");sideButton('Close',sideClose);});return;}parent.WizardryMerchantAction?.('offer');sideSay(q.title,'Escort the amulet merchant to Lupen’s Sanctuary. Rewards: '+q.xp+' XP · '+q.gold+' Gold · Golden Amulet · Tier 2 card');sideButton('Accept quest',()=>{if(parent.WizardryMerchantAction?.('accept')){sideSay('Lorenzo','Oh thank goodness!');sideButton('Close',()=>{sideClose();merchantOwner='local';merchantZone=inside;merchantTrail=AMULET_ROOM.doorRoute.map(([x,z])=>({x,z}));});}else{sideSay('Lorenzo','I am already being escorted.');sideButton('Close',sideClose);}});sideButton('Decline',()=>{parent.WizardryMerchantAction?.('decline');sideSay('Lorenzo',"That's too bad.");sideButton('Close',sideClose);});}
 function merchantTalk(){const q=merchantQuest();if(!q)return;if(q.stage===3){sideSay('Lorenzo','Thank you again.');sideButton('Close',sideClose);return;}if(q.stage===2||Object.entries(partyPeers).some(([id,m])=>id!==partySelf&&m.pos?.merchant===2)){sideSay('Lorenzo',"Let's get out of here.");sideButton('Close',sideClose);return;}const lines=q.offered?['Will you take me?']:["What are you here for? There's nothing left in this town.","...","A gold amulet? Yea we have one of those. But if you want it I want an escort to safety!","...","Lupen's Sanctuary? Take me there!"];let i=0;const next=()=>{if(i===lines.length){merchantOffer();return;}sideSay('Lorenzo',lines[i++]);sideButton('Continue',next);};next();}
 function tickEscort(dt,run,walking,now){if(reunion){tickReunion(dt);return;}const localStage=parent.WizardryReadShevaQuest?.()?.stage,owner=localStage===2?null:localStage===3?null:Object.entries(partyPeers).filter(([id,m])=>id!==partySelf&&m.pos?.sheva===2).sort(([a],[b])=>a.localeCompare(b))[0],stage=owner?2:localStage;if(stage===2&&story&&!battlePreview){const remote=owner&&remoteActors.get(owner[0]);if(owner&&(!remote||owner[1].pos.zone!==(inside||'sanctuary'))){sheva.root.visible=false;escortWas=false;escortTrail=[];return;}const currentOwner=owner?.[0]||'local';if(escortOwner!==currentOwner){escortOwner=currentOwner;escortWas=false;escortTrail=[];}sheva.root.visible=!encounter;sheva.rig.scale.y=1;sheva.rig.rotation.x=0;shevaName.position.y=2.65;const follow=remote?.root||player,p=follow.position,q=sheva.root.position;if(!escortWas||escortZone!==inside){const x=p.x-Math.sin(follow.rotation.y)*1.35,z=p.z-Math.cos(follow.rotation.y)*1.35;q.set(walkable(x,z)?x:p.x,groundY(p.x,p.z),walkable(x,z)?z:p.z);escortTrail=[];escortZone=inside;escortWas=true}const last=escortTrail.at(-1);if(!last||Math.hypot(p.x-last.x,p.z-last.z)>.32)escortTrail.push({x:p.x,z:p.z});if(escortTrail.length>80)escortTrail.shift();while(escortTrail.length>1&&Math.hypot(q.x-escortTrail[0].x,q.z-escortTrail[0].z)<.28)escortTrail.shift();const dist=Math.hypot(p.x-q.x,p.z-q.z),goal=escortTrail[0]||p;let moved=false;if(!encounter&&!transitioning&&!modalOpen()&&dist>1.25){const dx=goal.x-q.x,dz=goal.z-q.z,d=Math.hypot(dx,dz);if(d>.01){const step=Math.min(d,dt*((walking&&run)||dist>3?4.5:1.16));const nx=q.x+dx/d*step,nz=q.z+dz/d*step;if(walkable(nx,nz)){q.x=nx;q.z=nz;moved=true}else if(walkable(nx,q.z)){q.x=nx;moved=true}else if(walkable(q.x,nz)){q.z=nz;moved=true}q.y=groundY(q.x,q.z);sheva.root.rotation.y=Math.atan2(dx,dz)}}sheva.play(moved?((walking&&run)||dist>3?'Run':'Walk'):'Idle');}else{if(escortWas){escortWas=false;escortTrail=[];sheva.root.visible=stage===3&&inside==='tailor'||stage===1&&inside==='shevaHouse';if(sheva.root.visible){if(stage===3){sheva.root.position.set(0,0,-3.1);sheva.root.rotation.y=0;}else{sheva.root.position.set(-3.1,0,-3.65);sheva.rig.scale.y=1;sheva.rig.rotation.x=0;zone.points.push({id:'sheva',label:'Sheva',x:-3.1,z:-3.65,r:1.9})}}}shevaName.position.y=stage===1&&!sideDialog.open?1.65:2.65;sheva.play('Idle');if(stage===3&&inside==='tailor'){sheva.root.visible=true;sheva.root.position.set(0,0,-3.1);sheva.root.rotation.y=0;}else if(stage===3&&!inside)sheva.root.visible=false;}}
 placeCitizens();
 function startReunion(remote=false){if(inside||reunion)return;if(!remote)parent.WizardryPublishStoryScene?.('shevaReunion');sheva.root.visible=true;sheva.root.position.set(10.38,0,-3.7);sheva.root.rotation.y=-Math.PI/2;saloz.root.rotation.y=Math.PI/2;reunion={time:0,index:0,route:[[10.2,-1.6],[5,-.5],[1,2],[-4,4],[-7.7,7.5]]};escortWas=false;}
 function tickReunion(dt){if(inside){reunion=null;return;}if(sideDialog.open)return;const r=reunion;r.time+=dt;sheva.root.visible=true;if(r.time<2.1){sheva.play('Idle');saloz.play('Idle');const t=Math.min(1,r.time/.45,(2.1-r.time)/.45);sheva.root.position.x=10.38-.17*t;return;}const p=sheva.root.position,goal=r.route[r.index];if(!goal){sheva.root.visible=false;sheva.play('Idle');reunion=null;toast='Sheva’s Tailoring Shop is now open';toastUntil=performance.now()+4500;return;}const dx=goal[0]-p.x,dz=goal[1]-p.z,d=Math.hypot(dx,dz);if(d<.1){r.index++;return;}const step=Math.min(d,dt*2.4);p.x+=dx/d*step;p.z+=dz/d*step;p.y=groundY(p.x,p.z);sheva.root.rotation.y=Math.atan2(dx,dz);sheva.play('Walk');}
 function poseReunion(){if(!reunion||reunion.time>2.1||sideDialog.open)return;const t=Math.min(1,reunion.time/.45,(2.1-reunion.time)/.45);for(const actor of [sheva,saloz])for(const sign of [-1,1]){const shoulder=actor.rig.getObjectByName('Shoulder_'+sign),elbow=actor.rig.getObjectByName('Elbow_'+sign);if(shoulder){shoulder.rotateX(-1.15*t);shoulder.rotateZ(sign*.40*t);}if(elbow)elbow.rotateX(-.9*t);}}
 function updateQuestMarkers(now){const available=parent.WizardryAvailableQuests?.()||[];daiMark.visible=dai.root.visible&&inside==='library'&&available.some(q=>q.giver==='dai');salozMark.visible=saloz.root.visible&&available.some(q=>q.giver==='saloz');for(const m of [daiMark,salozMark]){m.position.y=3.15+Math.sin(now/350)*.10;m.rotation.y=now/1800}}
 const sideDialog=document.createElement('dialog');sideDialog.id='citizenQuestDialog';const sideTitle=document.createElement('h2'),sideText=document.createElement('p'),sideButtons=document.createElement('div');sideDialog.append(sideTitle,sideText,sideButtons);document.body.append(sideDialog);
 function sideSay(title,words){resetInput();sideTitle.textContent=title;sideText.textContent=words;sideButtons.replaceChildren();if(!sideDialog.open)sideDialog.showModal()}
 function sideButton(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;sideButtons.append(b)}
 function sideClose(){sideDialog.close()}

 let fanaVotePending=false,fanaVoteRetry=0,fanaVoteArmed=true;
 function fanaOpening(force=false){const npc=inside==='manorThird'?zone.root.userData.fana:null;if(npc?.defeated||parent.WizardryReadFanaQuest?.()?.defeated)return false;if(!npc||npc.introShown||transitioning||cinematic||bossScene||encounter||modalOpen())return false;if(story&&(!worldVitals||worldVitals.hp<=0))return false;
  if(!story){npc.introShown=true;void startBossIntro(npc);return true;}
  if(fanaVotePending||(!force&&!fanaVoteArmed)||performance.now()<fanaVoteRetry||['vote','active'].includes(partyBattle?.status))return false;
  fanaVotePending=true;fanaVoteArmed=false;void Promise.resolve(parent.WizardryRequestFana?.()).catch(e=>{toast=e.message;toastUntil=performance.now()+4000;}).finally(()=>{fanaVotePending=false;fanaVoteRetry=performance.now()+5000;});return true;
 }
 window.WizardryEnterFana=b=>{const npc=inside==='manorThird'?zone.root.userData.fana:null;if(!npc||(!b&&npc.defeated)||encounter||bossScene||transitioning)return false;if(b&&npc.defeated){npc.actor.rotation.y=Math.PI;npc.introShown=false;}return startBossIntro(npc,b||null);};
 function offerFanaFavor(){const q=parent.WizardryReadFanaFavor?.();if(!q)return;parent.WizardryFanaFavorAction?.('offer');sideSay(q.title,'Retrieve the amulet from the amulet store in Verto Pico and return to Fana.');sideButton('Accept quest',()=>{if(parent.WizardryFanaFavorAction?.('accept')){sideSay('Fana',"Good, I'll be waiting here until then.");sideButton('Close',sideClose);}});sideButton('Decline',()=>{parent.WizardryFanaFavorAction?.('decline');sideSay('Fana','Then quit wasting my time.');sideButton('Close',sideClose);});}
 function fanaTalk(){let q=parent.WizardryReadFanaFavor?.();if(!q&&zone.root.userData.fana?.defeated){parent.WizardryFanaFavorAction?.('defeat');q=parent.WizardryReadFanaFavor?.();}if(!q)return fanaOpening(true);if(q.complete){sideSay('Fana',"Ah. A gorgeous sight. You can tell Dai I'll be seeing her shortly.");sideButton('Close',sideClose);}else if(q.amulet){if(parent.WizardryFanaFavorAction?.('complete')){sideSay('Fana',"Ah. A gorgeous sight. You can tell Dai I'll be seeing her shortly.");sideButton('Continue',()=>{sideSay('A Favor for Fana','Quest Complete · An Unlikely Ally: Head back to Dai-diara to give her the news');sideButton('Close',sideClose);});}}else if(q.favorAccepted){sideSay('Fana',"I'll be waiting here until then.");sideButton('Close',sideClose);}else if(q.favorOffered){sideSay('Fana','Did you change your mind?');sideButton('Continue',offerFanaFavor);}else offerFanaFavor();}
 function tailorTalk(){if(parent.WizardryReadShevaQuest?.()?.stage!==3)return;sideSay('Sheva','How would you like to tailor your outfit?');const choices={};for(const [key,label,defaultKey] of [['robe','Robe color','robe'],['trim','Robe trim','trim'],['hatColor','Hat color','robe'],['hatTrim','Hat trim','trim'],['boots','Boot color','boots'],['bootTrim','Boot trim','trim']]){const row=document.createElement('label');row.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;margin:8px 0';row.textContent=label;const input=document.createElement('input');input.type='color';input.value=fields[key]?.value||fields[defaultKey]?.value||'#777777';choices[key]=input;row.append(input);sideButtons.append(row);}const row=document.createElement('label');row.textContent='Hat style ';const select=document.createElement('select');for(const [value,label] of [['None','No hat'],['Pointed','Pointed hat'],['Top','Top hat'],['Hood','Hood']]){const opt=document.createElement('option');opt.value=value;opt.textContent=label;select.append(opt)}select.value=fields.hatStyle.value;choices.hatStyle=select;row.append(select);sideButtons.append(row);sideButton('Save outfit',()=>{const values=Object.fromEntries(Object.entries(choices).map(([k,v])=>[k,v.value]));const look=parent.WizardryTailorSave?.(values);if(look){Object.assign(story.look,look);for(const [key,value] of Object.entries(values)){const f=fields[key]||(fields[key]={});f.value=value;}for(const f of Object.values(fields)){f.oninput?.();f.onchange?.();}sideClose();toast='Outfit updated';toastUntil=performance.now()+2500;}});sideButton('Cancel',sideClose);}
 function salozTalk(){const q=parent.WizardryReadShevaQuest?.();if(!q)return;if(q.stage===0){if(!(parent.WizardryAvailableQuests?.()||[]).some(offer=>offer.id==='findSheva')){sideSay('Saloz','What’s happened to the Shrine in Lokin? Sheva…');sideButton('Close',sideClose);return;}sideSay('Saloz','My Sheva… She teleported to Lokin Town a few days ago and now the shrine over there is down… I won’t make it there alive on foot will you help find her?..');sideButton('View quest',()=>{sideSay(q.title,'Find Sheva in Lokin Town. Rewards: '+q.xp+' XP · '+q.gold+' Gold · Tier 1 card · Strength Potion');sideButton('Accept quest',()=>{if(parent.WizardryShevaAction?.('accept')){sideSay('Saloz','Thank you. Please find her and let me know she is safe.');sideButton('Close',sideClose)}});sideButton('Decline',sideClose)});sideButton('Close',sideClose)}else if(q.stage===2){if(!sheva.root.visible||sheva.root.position.distanceTo(saloz.root.position)>5){sideSay('Saloz','Please bring Sheva here safely.');sideButton('Close',sideClose);return}sideSay('Saloz','Sheva! You’re safe! Thank you for bringing her home.');sideButton('Claim rewards',()=>{const r=parent.WizardryShevaAction?.('claim');if(r){placeCitizens();startReunion();sideSay('Saloz','Received: '+r.xp+' XP · '+r.gold+' Gold · '+(r.card||'No unowned Tier 1 card remains')+' · Strength Potion');sideButton('Close',sideClose)}});sideButton('Close',sideClose)}else{sideSay('Saloz',q.stage===3?'Thank you again for your help.':'Please find Sheva in Lokin Town.');sideButton('Close',sideClose)}}
 function questBoard(){const quests=parent.WizardryAvailableQuests?.()||[];sideSay('Quest Board',quests.length?'Available quests in Lupen Sanctuary':'No new quests available.');for(const q of quests){const row=document.createElement('p'),name=document.createElement('strong'),hint=document.createElement('span');name.textContent=q.title;hint.textContent=q.location;hint.style.display='block';row.append(name,hint);sideButtons.append(row)}sideButton('Close',sideClose)}
 function shevaTalk(){if(Object.entries(partyPeers).some(([id,m])=>id!==partySelf&&m.pos?.sheva===2)){sideSay('Sheva','I’m following your friend.');sideButton('Close',sideClose);return;}sheva.rig.scale.y=1;sheva.rig.rotation.x=0;sheva.play('Idle');sideSay('Sheva','You’re not corrupt… What are you doing here?');sideButton('…',()=>{sideSay('Sheva','…');sideButton('Continue',()=>{sideSay('Sheva','Saloz sent you? Oh thank you so much let’s get out of here!');sideButton('Continue',()=>{if(parent.WizardryShevaAction?.('find')){zone.points=zone.points.filter(q=>q.id!=='sheva');escortWas=true;escortZone=inside;escortTrail=[{x:-.75,z:-3.65},{x:-.75,z:-.95}]}sideClose()})})})}
 const player=new T.Group();player.add(asset.scene);scene.add(player);
 const fields={};for(const [k,v] of Object.entries(story?.look||randomWizardLook()))fields[k]={value:v};for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:true};const playerCfg=configureWizardModel(T,asset,k=>fields[k]||(fields[k]={}));for(const f of Object.values(fields))f.oninput?.();
 const mixer=new T.AnimationMixer(asset.scene);let action=null,clipName=null;
 function play(name){if(name===clipName)return;const next=mixer.clipAction(T.AnimationClip.findByName(asset.animations,name));next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();if(action)action.crossFadeTo(next,.15,false);action=next;clipName=name;}
 const shadow=new T.Mesh(new T.CircleGeometry(.36,16),new T.MeshBasicMaterial({color:0x10221b,transparent:true,opacity:.38,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.045;player.add(shadow);
 function groundY(x,z){if(isManor(inside))return zone.floorHeight?.(x,z)||0;if(inside)return 0;const r=Math.hypot(x-8.5,z-7.2),s=Math.hypot(x-12,z+4);return r<3.95?.24:r<4.45?.14:s<1.90?.40:s<2.12?.34:s<2.33?.18:0}
 function updateCamera(dt){if(bossScene||previewBattle)return;if(cinematic==='wake'||cinematic==='dialogue'){const a=cinematic==='wake'?.6:0;camera.position.set(-1.55+a,3.25,3.45);camera.lookAt(-1.55+a,1.05,-1.60);return}focus.lerp(player.position,1-Math.exp(-dt*7));if(inside==='forest'){focus.x=T.MathUtils.clamp(focus.x,-29,9);focus.z=T.MathUtils.clamp(focus.z,-20,20);const dark=corruption(focus.x);scene.background.setHex(0x172b38).lerp(new T.Color(0x11151f),dark);scene.fog.color.copy(scene.background);scene.fog.near=31-dark*2;scene.fog.far=66-dark*8;key.intensity=2.1-dark*.8;fill.intensity=.65-dark*.30;el('title').textContent=focus.x<-13?'Road to Lokin · Withered Woods':zone.title}else if(inside==='lokinTown'){focus.x=T.MathUtils.clamp(focus.x,-27,27);focus.z=T.MathUtils.clamp(focus.z,-36,36);scene.background.setHex(0x11151f);scene.fog.color.copy(scene.background);scene.fog.near=29;scene.fog.far=58;key.intensity=1.45;fill.intensity=.35;el('title').textContent=zone.title}else if(inside==='vertoPico'){focus.x=T.MathUtils.clamp(focus.x,-28,28);focus.z=T.MathUtils.clamp(focus.z,-30,34);vertoNight();}else if(inside==='lokinRoad'){focus.x=T.MathUtils.clamp(focus.x,-25,28);focus.z=T.MathUtils.clamp(focus.z,-27,27);scene.background.setHex(0x11151f);scene.fog.color.copy(scene.background);scene.fog.near=29;scene.fog.far=58;key.intensity=1.3;fill.intensity=.35;el('title').textContent=zone.title}else if(isManor(inside)){focus.x=T.MathUtils.clamp(focus.x,-zone.bounds.x+2,zone.bounds.x-2);focus.z=T.MathUtils.clamp(focus.z,-zone.bounds.z+2,zone.bounds.z-2);scene.background.setHex(inside==='manorApproach'?0x19191d:0x211921);scene.fog.color.copy(scene.background);scene.fog.near=34;scene.fog.far=68;key.intensity=1.45;fill.intensity=.45;}else if(isChapel(inside)){focus.x=T.MathUtils.clamp(focus.x,-12,12);focus.z=T.MathUtils.clamp(focus.z,-13,13);scene.background.setHex(0x171520);scene.fog.color.copy(scene.background);scene.fog.near=28;scene.fog.far=60;key.intensity=inside==='chapelBasement'?.95:1.35;fill.intensity=inside==='chapelBasement'?.24:.45;}else if(inside){focus.set(0,0,0)}else{focus.x=T.MathUtils.clamp(focus.x,-13.8,13.8);focus.z=T.MathUtils.clamp(focus.z,-27,10)}camera.position.set(focus.x+8,focus.y+14,focus.z+20);camera.lookAt(focus)}
 let arrivalLocks=new Set();
 function spawn(pos){player.position.set(pos[0],groundY(...pos),pos[1]);arrivalLocks=isManor(inside)?manorArrivalLocks(zone.points,pos[0],pos[1]):new Set();focus.copy(player.position);player.rotation.y=inside==='lokinRoad'?LOKIN_ENTRY_YAW:inside==='lokinTown'?0:Math.PI;updateCamera(1)}
 let cinematic=intro?'wake':null,cinTime=0,departIndex=0,picked=false,bedRest=null;
 const canResume=savedLocation&&Number.isFinite(savedLocation.x)&&Number.isFinite(savedLocation.z)&&walkable(savedLocation.x,savedLocation.z);
 spawn(lorenzoPreview||lorenzoPage&&!lorenzoInterior?[VERTO_STORE.x,VERTO_STORE.z+2.25]:canResume?[savedLocation.x,savedLocation.z]:wakePreview?zone.wakeSpawn:zone.spawn);
 if(canResume&&Number.isFinite(savedLocation.yaw))player.rotation.y=savedLocation.yaw;play('Idle');
 const dose=potion(scene,1.31,1.13,-3.35,0xc64c50);dose.visible=inside==='libraryBasement';dose.scale.setScalar(.8);
 if(intro){player.position.set(-2.65,.85,-.27);player.rotation.set(-Math.PI/2,0,0);shadow.visible=false;if(playerCfg.staffNode)playerCfg.staffNode.visible=false;dai.root.position.set(.48,0,1.17);el('controls').style.visibility='hidden';el('blink').style.opacity='1';dai.root.rotation.y=Math.PI;}
 function sendStory(type){return new Promise((resolve,reject)=>{const request=crypto.randomUUID();const timeout=setTimeout(()=>{window.removeEventListener('message',receive);reject(Error('Save connection timed out.'))},12000);function receive(e){if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='wizardry-story-ack'||e.data.request!==request)return;clearTimeout(timeout);window.removeEventListener('message',receive);e.data.ok?resolve():reject(Error(e.data.error||'Save failed.'))}window.addEventListener('message',receive);parent.postMessage({type,frame:story.frame,state:story,request},location.origin)})}
 let giftTime=0;const giftProps=new T.Group();giftProps.visible=false;if(dai.hand){dai.hand.add(giftProps);potion(giftProps,-.05,-.045,.08,0xc64c50).scale.setScalar(.38);potion(giftProps,.075,-.045,.08,0x548fc5).scale.setScalar(.38);}
 const uiStory=story&&!battlePreview?storyUI(story,{gift:()=>{giftTime=1.45;giftProps.visible=false},save:()=>sendStory('wizardry-story-save'),accept:()=>sendStory('wizardry-story-quest'),travel:()=>parent.postMessage({type:'wizardry-story-travel',frame:story.frame},location.origin),depart:()=>{cinematic='depart';departIndex=0;cinTime=0;daiTalking=false;player.rotation.set(0,Math.PI,0);spawn(zone.wakeSpawn);shadow.visible=true;if(playerCfg.staffNode)playerCfg.staffNode.visible=true;resize()},close:()=>{daiTalking=false;keys.clear();joy.set(0,0);knob.style.transform=''},quest:()=>parent.WizardryReadQuest?.(),turnIn:()=>parent.WizardryTurnInQuest?.(),fanaQuest:()=>parent.WizardryReadFanaQuest?.(),fanaAction:action=>parent.WizardryFanaQuestAction?.(action),fanaTurnIn:()=>parent.WizardryTurnInFanaQuest?.(),library:()=>{if(!battlePreview)parent.WizardryOpenSpellLibrary?.()},transfer:()=>{if(!battlePreview)parent.WizardryOpenCardTransfer?.()}}):null;
 if(story){if(el('previewRoomLink'))el('previewRoomLink').hidden=true;el('storyBack').hidden=false;el('normalBack').hidden=true;el('storyBack').onclick=()=>{if(story.phase==='intro'&&!confirm('Leave character creation?'))return;saveWorldLocation();parent.postMessage({type:'wizardry-story-exit',frame:story.frame,mainMenu:true},location.origin)}}
 function faceToward(target){dai.root.rotation.y=Math.atan2(target[0]-dai.root.position.x,target[1]-dai.root.position.z)}
 function walkDai(target,dt){const dx=target[0]-dai.root.position.x,dz=target[1]-dai.root.position.z,d=Math.hypot(dx,dz);if(d<.035)return true;faceToward(target);const step=Math.min(d,dt*(cinematic==='depart'?2.05:1.55));dai.root.position.x+=dx/d*step;dai.root.position.z+=dz/d*step;return false}
 function stashDose(){dose.visible=false;picked=true}
 function cinematicTick(dt){cinTime+=dt;if(cinematic==='rest'){tickBedRest();return}let walking=false,reach=0;
 if(cinematic==='wake'){
  const t=cinTime,blink=Math.max(0,...[.25,2.15,4.6,7.1].map(c=>1-Math.abs(t-c)/.36));el('blink').style.opacity=String(Math.max(blink,t<.6?1-t/.6:0));renderer.domElement.style.filter='blur('+Math.max(0,5.5*(1-t/9)+blink*2)+'px)';
  if(t<1.8)walking=!walkDai([.20,-.80],dt);
  else if(t<3.7)walking=!walkDai([1.25,-2.35],dt);
  else if(t<4.8){faceToward([1.31,-3.35]);reach=Math.sin(Math.PI*Math.min(1,(t-3.7)/1.1));if(t>4.2&&!picked)stashDose()}
  else if(t<7.6)walking=!walkDai([-1.23,-1.10],dt);
  else if(t<9){faceToward([-2.65,-1.22]);reach=Math.sin(Math.PI*Math.min(1,(t-7.6)/1.4));if(t>8.35)dose.visible=false}
  else{el('blink').style.opacity='0';renderer.domElement.style.filter='none';cinematic='dialogue';daiTalking=true;uiStory.start()}
  dai.update(dt,player.position,daiTalking,walking,true,reach,1.29);
 }else if(cinematic==='depart'){
  const route=[[-.55,1.15],[.15,3.65],[3.45,3.80],[3.45,2.8]],goal=route[departIndex];if(goal){walking=!walkDai(goal,dt);if(!walking)departIndex++}
  if(departIndex===3)dai.root.position.y=T.MathUtils.clamp((3.80-dai.root.position.z)*.85,0,.85);
  if(departIndex>=route.length){dai.root.visible=false;cinematic=null;dose.visible=false;el('controls').style.visibility='visible'}
  dai.update(dt,player.position,false,walking,true,0,1.70);
 }else if(cinematic==='dialogue')dai.update(dt,player.position,true,false,true,.15);
 }
 function resize(){if(window.WizardryFieldBackdrop)return;const w=view.clientWidth,h=view.clientHeight,v=cinematic==='wake'||cinematic==='dialogue'?Math.max(1.9,2.3*h/w):inside&&!isWild(inside)?Math.max(6.4,(zone.bounds.x+.85)*h/w,(zone.bounds.z+1.5)*.87):Math.min(17*h/w,Math.max(6.7,5.25*h/w));camera.left=-v*w/h;camera.right=v*w/h;camera.top=v;camera.bottom=-v;camera.updateProjectionMatrix();renderer.setSize(w,h,false)}
 new ResizeObserver(resize).observe(view);resize();
 const keys=new Set(),joy=new T.Vector2(),pad=el('joystick'),knob=el('knob');let pointer=null;
 const resetInput=()=>{keys.clear();joy.set(0,0);knob.style.transform=''};
 window.WizardryResetWorldInput=resetInput;
 const mapDialog=el('worldMapDialog'),worldMap=mountWorldMap(mapDialog,{onTeleport:id=>{resetInput();void switchZone(id)},onClose:resetInput});
 const modalOpen=()=>!!(uiStory?.open||el('info').open||el('daiDialog').open||settings.open||el('worldInventoryDialog')?.open||sideDialog.open||mapDialog.open);
 function openWorldMap(shrine=false){if(encounter||cinematic||transitioning||modalOpen()||parent.WizardryBossArrivalLocked?.())return;resetInput();worldMap.open({inside,shrine,vertoOpen:!!parent.WizardryReadFanaFavor?.()?.favorAccepted,position:(!inside||['forest','lokinRoad','lokinTown','manorApproach'].includes(inside))?{x:player.position.x,z:player.position.z}:undefined,repaired:!!quest?.shrine,escort:parent.WizardryReadShevaQuest?.()?.stage===2||merchantQuest()?.stage===2,story:!!story&&!battlePreview});}
 el('openWorldMap').onclick=()=>openWorldMap();

 addEventListener('keydown',e=>{
  const k=moveKey(e);
  if(k==='m'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target?.matches?.('input,textarea,select,[contenteditable=true]')){e.preventDefault();if(mapDialog.open)worldMap.close();else openWorldMap();return;}
  if(e.ctrlKey||e.metaKey||e.altKey||modalOpen()||encounter||cinematic||transitioning||e.target?.matches?.('input,textarea,select,[contenteditable=true]'))return;
  if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','e'].includes(k))e.preventDefault();
  if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift'].includes(k))keys.add(k);
  if((k==='e'||k===' ')&&!e.repeat)use();
 });
 addEventListener('keyup',e=>keys.delete(moveKey(e)));addEventListener('blur',resetInput);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)resetInput()});
 function stick(e){const r=pad.getBoundingClientRect();joy.set((e.clientX-r.left-r.width/2)/(r.width*.36),(e.clientY-r.top-r.height/2)/(r.height*.36));if(joy.length()>1)joy.normalize();knob.style.transform='translate('+joy.x*r.width*.28+'px,'+joy.y*r.height*.28+'px)'}
 pad.addEventListener('pointerdown',e=>{pointer=e.pointerId;pad.setPointerCapture(pointer);stick(e)});pad.addEventListener('pointermove',e=>{if(e.pointerId===pointer)stick(e)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(ev,e=>{if(e.pointerId===pointer){pointer=null;joy.set(0,0);knob.style.transform=''}});
 function walkable(x,z){const b=zone.bounds;return (zone.walkBounds?zone.walkBounds(x,z):Math.abs(x)<=b.x&&Math.abs(z)<=b.z)&&!zone.colliders.some(c=>Math.abs(x-c.x)<c.w+.29&&Math.abs(z-c.z)<c.d+.29)}
 let outdoorReturn=Array.isArray(savedLocation?.outdoorReturn)?savedLocation.outdoorReturn:(inside==='shop'?[-9,-.95]:wakePreview||inside==='library'?[3,-4.90]:[0,9]),libraryReturn=Array.isArray(savedLocation?.libraryReturn)?savedLocation.libraryReturn:null;
 let lastLocation='',lastLocationTime=0;
 function saveWorldLocation(){
  if(!story?.locationKey||story.phase==='intro'||cinematic||transitioning||encounter)return;
  const p=player.position,entry={inside,x:Math.round(p.x*100)/100,z:Math.round(p.z*100)/100,yaw:Math.round(player.rotation.y*1000)/1000,outdoorReturn,libraryReturn,...(inside==='lokinRoad'?{lokinLayout:LOKIN_LAYOUT}:{})};
  const value=JSON.stringify(entry);if(value===lastLocation)return;
  try{localStorage.setItem(story.locationKey,value);lastLocation=value}catch{}
 }
 addEventListener('pagehide',saveWorldLocation);document.addEventListener('visibilitychange',()=>{if(document.hidden)saveWorldLocation()});
 let encounter=null,safeUntil=performance.now()+4500,toast='',toastUntil=0;
 let partyPeers={},partyBattle=null,partySelf='',partyCode='',remoteActors=new Map(),lastWalking=false,lastRunning=false;
 const circle=createFieldRing(scene,new T.Vector3());ringFade(circle,1);circle.visible=false;
 let observed=null,joinPending=false,joinRetry=0,partyHudAt=0,partyLeader=null,partyHudKey='',partyPanelKey='';
 window.WizardryWorldPosition=()=>({zone:inside||'sanctuary',x:player.position.x,z:player.position.z,yaw:player.rotation.y,walking:lastWalking,running:lastRunning,cutscene:!!(cinematic||reunion||transitioning||modalOpen()),battle:!!encounter,hp:worldVitals?.hp,mana:worldVitals?.mana});
 window.WizardryPlayPartyScene=event=>{
  if(!event||!story||battlePreview||encounter||cinematic||reunion||bossScene||transitioning||modalOpen()||parent.WizardryBossArrivalLocked?.()||event.zone!==(inside||'sanctuary')||Math.hypot(player.position.x-event.x,player.position.z-event.z)>8)return false;
  if(event.kind==='lorenzo'&&inside==='vertoPico'){if(!merchantQuest())return false;merchantWindowScene(true);return true;}
  if(event.kind==='shevaReunion'&&!inside){startReunion(true);return true;}
  return false;
 };
 window.WizardryPartyUpdate=data=>{partyPeers=Object.fromEntries(Object.entries(data?.members||{}).map(([id,m])=>[id,m.pos?.zone==='chapelBasement'&&m.pos.x>16?{...m,pos:{...m.pos,zone:'chapelRest',x:m.pos.x-22}}:m]));window.WizardryChapelPartySize=Math.max(1,Object.keys(partyPeers).length);partyBattle=data?.encounter||null;partySelf=data?.peer||'';partyLeader=data?.leader||null;partyCode=data?.inviteCode||data?.room||'';const hudKey=JSON.stringify(Object.entries(partyPeers).map(([id,m])=>[id,m.profile?.level,m.pos?.level,m.profile?.name,m.profile?.skills,m.profile?.masteries]));if(hudKey!==partyHudKey||performance.now()-partyHudAt>350||!data){partyHudKey=hudKey;partyHudAt=performance.now();try{window.WizardryPartyHud.draw(el('worldPartyHud'),data,window.WizardryPartyPortrait,p=>parent.WizardryStoryStats?.(p))}catch(e){console.warn('Party HUD',e)}}const connected=!!partyCode,waiting=!!data?.waitingForFriends,group=connected&&!waiting,panelKey=JSON.stringify([partyCode,partySelf,partyLeader,data?.open,waiting,Object.keys(partyPeers).length]);if(panelKey===partyPanelKey)return;partyPanelKey=panelKey;el('storyPartyStatus').textContent=waiting?'Open · Friends can join from their Friends List.':group?'Party '+Object.keys(partyPeers).length+'/4 · '+partyCode:'Private · Play solo or open your party to friends.';el('partyCreate').hidden=connected;el('partyJoin').hidden=group;el('partyCode').parentElement.hidden=group;el('partyCopy').hidden=!group;el('partyLeave').hidden=!group;el('partyPrivacy').disabled=connected&&data.leader!==partySelf;el('partyPrivacy').value=data?.open?'open':'private';el('partyFind').hidden=group;if(group)el('partyFriends').replaceChildren();};
 if(story&&!battlePreview){el('storyPartyPanel').hidden=false;for(const [id,command] of [['partyCreate','create'],['partyJoin','join'],['partyLeave','leave']])el(id).onclick=async()=>{try{el('storyPartyStatus').textContent='Connecting…';await parent.WizardryStoryPartyCommand(command,el('partyCode').value.trim(),el('partyPrivacy').value==='open');}catch(e){el('storyPartyStatus').textContent=e.message}};el('partyCopy').onclick=async()=>{try{await navigator.clipboard.writeText(partyCode);el('storyPartyStatus').textContent='Party code copied.'}catch{el('storyPartyStatus').textContent=partyCode}};}
 const portraitImages=new Map(),portraitScene=new T.Scene();portraitScene.background=new T.Color(0x293c48);portraitScene.add(new T.HemisphereLight(0xe2efff,0x817264,2.4));const portraitLight=new T.DirectionalLight(0xffe6c5,2.5);portraitLight.position.set(-3,4,5);portraitScene.add(portraitLight);
 window.WizardryPartyPortrait=(id,look)=>{
  const signature=JSON.stringify(look||{}),old=portraitImages.get(id);if(old?.signature===signature)return old.url;
  const rig=forestAsset.scene.clone(true);rig.traverse(n=>{if(n.isMesh)n.material=Array.isArray(n.material)?n.material.map(m=>m.clone()):n.material.clone()});
  const fields={};for(const [k,v] of Object.entries(look?.variant==='yelvin'?YELVIN_LOOK:{...randomWizardLook(),...look}))fields[k]={value:v};for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:k!=='staff'};const cfg=configureWizardModel(T,{scene:rig},k=>fields[k]||(fields[k]={}));for(const v of Object.values(fields))v.oninput?.();if(look?.variant==='yelvin')applyYelvinModel(T,rig,cfg.staffNode);if(cfg.staffNode)cfg.staffNode.visible=false;
  portraitScene.add(rig);rig.updateMatrixWorld(true);const box=new T.Box3().setFromObject(rig),height=box.max.y-box.min.y,head=rig.getObjectByName('Head'),center=head?head.getWorldPosition(new T.Vector3()):box.getCenter(new T.Vector3());center.y+=height*.10;const span=Math.max(.2,height*.34),cam=new T.OrthographicCamera(-span,span,span,-span,.01,20);cam.position.copy(center).add(new T.Vector3(0,.12,4));cam.lookAt(center);
  const size=renderer.getSize(new T.Vector2()),ratio=renderer.getPixelRatio(),viewport=renderer.getViewport(new T.Vector4());let url='';try{renderer.setPixelRatio(1);renderer.setSize(128,128,false);renderer.setViewport(0,0,128,128);renderer.render(portraitScene,cam);url=renderer.domElement.toDataURL('image/png')}finally{renderer.setPixelRatio(ratio);renderer.setSize(size.x,size.y,false);renderer.setViewport(viewport);portraitScene.remove(rig);rig.traverse(n=>{if(n.isMesh)for(const m of Array.isArray(n.material)?n.material:[n.material])m.dispose()});}
  if(url)portraitImages.set(id,{signature,url});return url;
 };
 if(story){
 el('partyPrivacy').onchange=async()=>{const select=el('partyPrivacy'),open=select.value==='open';select.disabled=true;el('storyPartyStatus').textContent=open?'Opening party…':'Closing party…';try{await parent.WizardryStoryPartyCommand('privacy','',open)}catch(e){el('storyPartyStatus').textContent=e.message;select.value=open?'private':'open'}finally{select.disabled=!!partyCode&&partySelf!==partyLeader;}};
 el('partyFind').onclick=async()=>{const list=el('partyFriends');list.replaceChildren();try{const parties=await parent.WizardryStoryPartyCommand('discover');if(!parties.length)list.textContent='No open friend parties right now.';for(const p of parties){const b=document.createElement('button');b.textContent='Join Party · '+p.username+' · '+p.count+'/4';b.style.background='#237744';b.style.color='#fff';b.onclick=async()=>{try{await parent.WizardryStoryPartyCommand('joinfriend',p.room)}catch(e){el('storyPartyStatus').textContent=e.message}};list.append(b)}}catch(e){list.textContent=e.message}};
 }
 el('skipCinematic').onclick=()=>{if(cinematic==='wake'){cinTime=9.1;cinematicTick(0);}else if(cinematic==='depart'){departIndex=4;cinematicTick(0);resize();}};
 function updatePeers(dt){
  const zoneName=inside||'sanctuary',active=partyBattle?.status==='active',seen=new Set();
  for(const [id,peer] of Object.entries(partyPeers)){if(id===partySelf||!peer.pos||peer.pos.zone!==zoneName)continue;seen.add(id);let e=remoteActors.get(id);if(!e){const rig=forestAsset.scene.clone(true);rig.traverse(n=>{if(n.isMesh)n.material=Array.isArray(n.material)?n.material.map(m=>m.clone()):n.material.clone()});const fields={};for(const [k,v] of Object.entries({...randomWizardLook(),...peer.look}))fields[k]={value:v};for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:true};configureWizardModel(T,{scene:rig},k=>fields[k]||(fields[k]={}));for(const v of Object.values(fields))v.oninput?.();const root=group(scene);root.add(rig);root.position.set(peer.pos.x,groundY(peer.pos.x,peer.pos.z),peer.pos.z);e={root,rig,mixer:new T.AnimationMixer(rig),clip:null,action:null,track:{samples:[],interval:200},zone:zoneName};remoteActors.set(id,e)}
   const inFight=active&&partyBattle.members?.[id],watching=inFight&&!encounter&&combatZone(inside)&&(partyBattle.zone||'forest')===(inside||'sanctuary'),u=watching?partyBattle.state?.units?.find(v=>v.peerId===id):null;
   e.root.visible=!(inFight&&encounter)&&!cinematic;
   if(e.zone!==zoneName||e.wasFighting!==!!watching){e.track.samples=[];e.zone=zoneName;e.wasFighting=!!watching;e.root.position.set(peer.pos.x,groundY(peer.pos.x,peer.pos.z),peer.pos.z)}
   addSample(e.track,peer.pos,Number(peer.seen),performance.now());
   const p=sampleMotion(e.track,performance.now())||peer.pos,slot=u?fieldSlot(partyBattle.center,u.x,u.y):watching&&id===partyBattle.host?fieldSlot(partyBattle.center,FIELD_SLOTS[0][0][0],FIELD_SLOTS[0][0][1]):null;
   const target=slot||p,oldX=e.root.position.x,oldZ=e.root.position.z,dist=Math.hypot(target.x-oldX,target.z-oldZ);
   if(dist>6)e.root.position.set(target.x,groundY(target.x,target.z),target.z);
   else{const k=1-Math.exp(-dt*(watching?8:14));e.root.position.x+=(target.x-oldX)*k;e.root.position.z+=(target.z-oldZ)*k;e.root.position.y=groundY(e.root.position.x,e.root.position.z)}
   const speed=Math.hypot(e.root.position.x-oldX,e.root.position.z-oldZ)/Math.max(.001,dt),yaw=watching?Math.PI/2+WORLD_CAMERA_YAW:p.yaw;
   const delta=Math.atan2(Math.sin(yaw-e.root.rotation.y),Math.cos(yaw-e.root.rotation.y));e.root.rotation.y+=delta*Math.min(1,dt*12);
   const casting=watching&&u&&partyBattle.state?.animation?.source===u.id;
   const name=watching?(casting?'BattleCast':'BattleIdle'):speed>.15?(p.running?'Run':'Walk'):'Idle';
   if(e.clip!==name){const clip=T.AnimationClip.findByName(asset.animations,name)||T.AnimationClip.findByName(asset.animations,'Idle'),next=e.mixer.clipAction(clip);next.reset().play();if(e.action)e.action.crossFadeTo(next,.12,false);e.action=next;e.clip=name}
   if(watching&&u&&u.hp<=0)e.root.visible=false;
   if(e.root.visible){e.action?.setEffectiveTimeScale(watching?1:name==='Idle'?1:Math.max(.4,Math.min(1.75,speed/(p.running?3.85:1.02))));e.mixer.update(dt);}
  }
  for(const [id,e] of remoteActors)if(!seen.has(id)){e.root.visible=false;if(!partyPeers[id]){scene.remove(e.root);e.mixer.stopAllAction();e.rig.traverse(n=>{if(n.isMesh)for(const m of Array.isArray(n.material)?n.material:[n.material])m.dispose()});remoteActors.delete(id)}}
  circle.visible=!!(active&&combatZone(inside)&&!['yelvin','halaGhoul','fana'].includes(partyBattle.rogue)&&(partyBattle.zone||'forest')===(inside||'sanctuary')&&!encounter&&partyBattle.center);if(circle.visible)circle.position.set(partyBattle.center.x+Math.sin(WORLD_CAMERA_YAW)*FIELD_Z,FIELD_MARK_Y,partyBattle.center.z+Math.cos(WORLD_CAMERA_YAW)*FIELD_Z);
 }
  // The host's snapshot drives a lightweight 3D view for party members
 // who have not entered the arena. No local simulation of damage or turns.
 function updateObservedBattle(dt){
  if(encounter||!combatZone(inside)||inside==='chapelBoss')return;
  const b=partyBattle,active=b?.status==='active'&&b.center&&!['yelvin','halaGhoul','fana'].includes(b.rogue)&&(b.zone||'forest')===inside;
  if(!active){if(observed){const old=observed;observed=null;zone.endSpectate?.(old.keys,b?.id===old.id&&b.status==='finished'&&b.state?.winner===0)}return}
  if(observed?.id!==b.id){if(observed)zone.endSpectate?.(observed.keys,false);observed={id:b.id,keys:new Set([b.rogue])};zone.beginSpectate?.(new T.Vector3(b.center.x,0,b.center.z));}
  const enemies=b.state?.units?.filter(u=>u.team===1)||[];
  for(const u of enemies)if(u.fieldJoinKey)observed.keys.add(u.fieldJoinKey);
  for(const r of zone.rogues){
   if(!observed.keys.has(r.id))continue;
   const u=enemies.find(v=>v.fieldJoinKey===r.id),slot=u?fieldSlot(b.center,u.x,u.y):fieldSlot(b.center,FIELD_SLOTS[1][0][0],FIELD_SLOTS[1][0][1]);
   r.actor.visible=!u||u.hp>0;r.cone.visible=false;r.actor.position.x=slot.x;r.actor.position.z=slot.z;r.actor.position.y=0;r.actor.rotation.y=-Math.PI/2+WORLD_CAMERA_YAW;
   r.play(u&&b.state?.animation?.source===u.id?'BattleCast':'BattleIdle');r.mixer.update(dt);
  }
  if(!['yelvin','halaGhoul','fana'].includes(b.rogue)&&!joinPending&&performance.now()>=joinRetry&&!transitioning&&!cinematic&&!modalOpen()&&worldVitals?.hp>0&&!['ending','finished'].includes(b.state?.phase)&&insideField(player.position.x,player.position.z,b.center,.20)){
   joinPending=true;joinRetry=performance.now()+900;
   Promise.resolve(b.members?.[partySelf]?window.WizardryJoinRemoteField(b):parent.WizardryStoryPartyCommand('joinbattle')).catch(err=>{console.warn('Automatic battle join',err);joinRetry=performance.now()+1500}).finally(()=>{joinPending=false});
  }
 }
 let worldVitals=null,regenAt=performance.now()+1000,manaAt=performance.now()+20000;
 function syncWorldVitals(next=null){if(!story)return;try{worldVitals=next||parent.WizardryReadWorldVitals?.()||worldVitals}catch{}if(worldVitals){el('worldVitals').hidden=false;el('worldLevel').hidden=false;window.WizardryWorldVitals.draw(worldVitals)}}
 window.WizardryRefreshWorldVitals=syncWorldVitals;
 window.WizardryShowFieldReward=r=>{syncPersonalLoot();syncWorldVitals();toast='+'+r.xp+' XP · +'+r.gold+' Gold'+(r.levels?' · LEVEL '+r.level+'! +'+r.levels+' skill point'+(r.levels===1?'':'s'):'');if(r.drops?.length)toast+=' · Loot: '+r.drops.join(', ');toastUntil=performance.now()+(r.drops?.length?9500:4500);window.WizardryRefreshGold?.()};
 function tickWorldVitals(now){if(!story||encounter||cinematic||document.hidden){regenAt=now+1000;manaAt=now+20000;return}if(!worldVitals){syncWorldVitals();regenAt=now+1000;manaAt=now+20000;return}let changed=false;if(now>=regenAt){regenAt=now+1000;if(worldVitals.hp<worldVitals.maxHp){worldVitals=window.WizardryWorldVitals.heal(worldVitals,1000);changed=true}}if(now>=manaAt){manaAt=now+20000;if(worldVitals.mana<worldVitals.maxMana){worldVitals=window.WizardryWorldVitals.replenishMana(worldVitals);changed=true}}if(changed){try{worldVitals=parent.WizardryStoreFieldVitals?.(worldVitals)||worldVitals}catch{}window.WizardryWorldVitals.draw(worldVitals)}}
 document.addEventListener('visibilitychange',()=>{regenAt=performance.now()+1000;manaAt=performance.now()+20000;manaAt=performance.now()+20000});syncWorldVitals();
 window.WizardryLootPlacement=(angle,index)=>{
  const anchor=encounter?.center||player.position,backup=encounter?.from?.[0]||player.position;
  for(const center of [anchor,backup])for(const radius of [2.3+(index%3)*.35,1.5,3.6,.7])for(let j=0;j<12;j++){
   const t=angle+j*Math.PI/6,x=center.x+Math.cos(t)*radius,z=center.z+Math.sin(t)*radius;if(walkable(x,z))return {x,z};
  }return {x:backup.x,z:backup.z};
 };
 const rarityColor={common:0xe5e7df,uncommon:0x63d987,rare:0x5f9fff,epic:0xa66af5,legendary:0xffc34b};
 const personalLoot=new Map(),lootLabels=document.createElement('div');
 lootLabels.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:9;overflow:hidden';view.append(lootLabels);
 const lootText=new Map();
 function clearPersonalLoot(){for(const l of personalLoot.values()){scene.remove(l.g);l.g.traverse(n=>{if(n.isMesh){n.geometry.dispose();n.material.dispose()}})}personalLoot.clear();}
 function syncPersonalLoot(){
  const entries=parent.WizardryPersonalBossDrops?.(inside||'sanctuary')||[],ids=new Set(entries.map(d=>d.node));
  for(const [id,l] of personalLoot)if(!ids.has(id)){scene.remove(l.g);l.g.traverse(n=>{if(n.isMesh){n.geometry.dispose();n.material.dispose()}});personalLoot.delete(id)}
  for(const d of entries){if(personalLoot.has(d.node))continue;const g=new T.Group(),color=rarityColor[d.rarity]||0xe5e7df;g.position.set(d.x,groundY(d.x,d.z),d.z);
   const jewel=new T.Group();g.add(jewel);
   function part(geo,col,x,y,z,shine=false){const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,emissive:shine?color:0,emissiveIntensity:shine?.45:0,roughness:.75}));m.position.set(x,y,z);jewel.add(m);return m}
   if(d.kind==='card'){
    part(new T.BoxGeometry(.44,.10,.59),0xd9c7a1,0,0,0);
    part(new T.BoxGeometry(.49,.045,.63),0x49354e,0,.075,0);part(new T.BoxGeometry(.49,.045,.63),0x49354e,0,-.075,0);
    part(new T.BoxGeometry(.075,.18,.63),0x2b202f,-.215,0,0);
    for(const x of [-.19,.19])for(const z of [-.26,.26])part(new T.BoxGeometry(.065,.025,.065),0xc7a76d,x,.105,z);
    const seal=part(new T.TorusGeometry(.105,.012,6,16),color,.025,.109,0,true);seal.rotation.x=-Math.PI/2;
    const gem=part(new T.OctahedronGeometry(.065),color,.025,.12,0,true);gem.scale.y=.35;
   }else part(new T.OctahedronGeometry(.22),color,0,0,0,true);
   jewel.position.y=.19;
   const ring=new T.Mesh(new T.RingGeometry(.23,.38,32),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.65,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.05;g.add(ring);scene.add(g);
   personalLoot.set(d.node,{...d,id:d.node,item:d.id,personal:true,g,jewel,ready:0,pending:false,label:d.label+' ×'+d.qty});
  }
 }
 function worldPoints(){return [...zone.points,...Array.from(personalLoot.values(),l=>({id:l.id,label:l.label,x:l.x,z:l.z,r:2.0,loot:l}))];}
 function tickLootLabels(now){
  const shown=new Set();for(const l of personalLoot.values()){l.g.visible=!encounter&&!l.pending;l.jewel.rotation.y=now/1400;l.jewel.position.y=(l.kind==='card'?.17:.32)+.025*Math.sin(now/300);}
  if(!encounter&&!transitioning&&!cinematic&&!modalOpen())for(const q of worldPoints()){
   if(!q.loot||q.loot.pending||q.loot.g?.visible===false||!withinInteraction(q,player.position))continue;
   const p=new T.Vector3(q.x,groundY(q.x,q.z)+.85,q.z).project(camera);if(p.z<-1||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1)continue;
   let label=lootText.get(q.id);if(!label){label=document.createElement('span');label.style.cssText='position:absolute;transform:translate(-50%,-100%);white-space:nowrap;color:#fff1ca;background:#10202be8;border:1px solid #b69b66;border-radius:5px;padding:4px 8px;font:600 12px system-ui;box-shadow:0 2px 7px #0008';lootLabels.append(label);lootText.set(q.id,label)}
   label.textContent=q.label;const rarity=q.loot.rarity||'common',ink='#'+(rarityColor[rarity]||rarityColor.common).toString(16).padStart(6,'0');label.style.color=ink;label.style.borderColor=ink;label.style.left=(p.x+1)*50+'%';label.style.top=(1-p.y)*50+'%';shown.add(q.id);
  }
  for(const [id,label] of lootText)if(!shown.has(id)){label.remove();lootText.delete(id)}
 }
 async function pickLoot(l){
  if(l.pending||Date.now()<l.ready)return;const source=zone;l.pending=true;if(l.personal){try{if(!parent.WizardryCollectBossDrop?.(l.id))throw Error('Loot could not be collected.');toast='Collected '+l.label;syncPersonalLoot();}catch(err){l.pending=false;toast=err.message}toastUntil=performance.now()+2500;window.WizardryRefreshGold?.();return;}
  if(!story){zone.collect(l);toast='Collected '+l.label;toastUntil=performance.now()+2500;return}
  try{const request=crypto.randomUUID();await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{window.removeEventListener('message',receive);reject(Error('Pickup not saved'))},6000);function receive(e){if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='wizardry-story-ack'||e.data.request!==request)return;clearTimeout(timeout);window.removeEventListener('message',receive);e.data.ok?resolve():reject(Error(e.data.error||'Pickup failed'))}window.addEventListener('message',receive);parent.postMessage({type:'wizardry-world-loot',frame:story.frame,request,item:l.item,node:l.id},location.origin)});source.collect(l);toast='Collected '+l.label}catch(e){l.pending=false;toast=e.message}toastUntil=performance.now()+2500;
 }
 syncPersonalLoot();
 function beginEncounter(rogue,remote=null){
  if(encounter||cinematic||!story||!worldVitals||worldVitals.hp<=0||(!remote&&['vote','active'].includes(partyBattle?.status)))return;if(observed){zone.endSpectate?.(observed.keys,false);observed=null}circle.visible=false;saveWorldLocation();keys.clear();joy.set(0,0);knob.style.transform='';
  const town=inside==='lokinTown',routeII=inside==='lokinRoad',mx=(player.position.x+rogue.actor.position.x)/2,mz=(player.position.z+rogue.actor.position.z)/2;
  const center=inside==='vertoPico'?(remote?new T.Vector3(remote.center.x,0,remote.center.z):new T.Vector3(T.MathUtils.clamp(mx,-19,19),0,T.MathUtils.clamp(mz,-22,12))):!inside?new T.Vector3(T.MathUtils.clamp(mx,-10,10),0,T.MathUtils.clamp(mz,-7,7)):rogue.id==='fana'?new T.Vector3(0,0,-6):['yelvin','halaGhoul'].includes(rogue.id)?new T.Vector3(0,0,0):isManor(inside)?(remote?new T.Vector3(remote.center.x,0,remote.center.z):new T.Vector3(T.MathUtils.clamp(mx,-zone.bounds.x+8,zone.bounds.x-8),0,T.MathUtils.clamp(mz,-zone.bounds.z+8,zone.bounds.z-12))):inside==='chapel'?new T.Vector3(T.MathUtils.clamp(mx,-5,5),0,T.MathUtils.clamp(mz,-6,5)):remote?new T.Vector3(remote.center.x,0,remote.center.z):new T.Vector3(T.MathUtils.clamp(mx,town?-20:routeII?-19:rogue.corrupt?-29:-1,town?20:routeII?22:rogue.corrupt?-13:1),0,T.MathUtils.clamp(mz,town?-28:routeII?-23:-11,town?27:routeII?18:13));
  // Lower the sightline to 19.7 degrees, close to the 3D wizard portrait rig.
  // Raycast every battle slot from the new camera; the combat canvas retains
  // its established 1000x730 coordinate system and targeting.
  const bc=new T.OrthographicCamera(-9.5,9.5,6.935,-6.935,.1,200);
  const angled=true,yaw=WORLD_CAMERA_YAW;
  center.fieldYaw=yaw;center.fieldDepth=1;
  bc.position.set(center.x+FIELD_CAMERA_X,FIELD_CAMERA_Y,center.z+FIELD_CAMERA_Z);bc.lookAt(center.x,0,center.z);bc.updateMatrixWorld(true);
  const ground=new T.Plane(new T.Vector3(0,1,0),0),ray=new T.Raycaster(),slots=group(scene),goals=[],alliedGoals=[];
  for(const side of [0,1])for(let i=0;i<4;i++){const [x,y]=FIELD_SLOTS[side][i];ray.setFromCamera(new T.Vector2(x/1000*2-1,1-y/730*2),bc);const v=new T.Vector3();ray.ray.intersectPlane(ground,v);if(side===0)alliedGoals[i]=v.clone();if(i===0)goals[side]=v;const ring=new T.Mesh(new T.RingGeometry(.49,.55,48),new T.MeshBasicMaterial({color:side?0xd9a389:0x9bc6dc,side:T.DoubleSide,transparent:true,opacity:.48,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));ring.rotation.x=-Math.PI/2;ring.position.copy(v);ring.position.y=.079;ring.userData.baseOpacity=.48;ring.visible=false;slots.add(ring)}
  const boundary=createFieldRing(scene,center);zone.prepareBattle(center,bc,slots.children.map(n=>n.position.clone()));for(const r of zone.rogues){r.cone.visible=false;if(r!==rogue)r.actor.visible=false;}
  if(remote){const own=remote.state?.units?.find(u=>u.peerId===partySelf)||remote.state?.fieldJoinQueue?.find(u=>u.peerId===partySelf),order=[remote.host,...Object.keys(remote.members||{}).filter(id=>id!==remote.host)];goals[0]=alliedGoals[own?.index??Math.max(0,Math.min(3,order.indexOf(partySelf)))]||goals[0];}
  encounter={rogue,center,bc,slots,boundary,goals,alliedGoals,yaw,angled,time:0,remote:remote?.id||null,joined:new Set([rogue.id]),from:[player.position.clone(),rogue.actor.position.clone()]};
  // Existing world actors are ready; no second GLTF loader or WebGL context is required.
  el('controls').style.visibility='hidden';
 }
 function encounterTick(dt){
  const e=encounter;if(!e||e.sent)return;e.time+=dt;const t=Math.min(1,e.time/1.35),ease=t*t*(3-2*t);ringFade(e.boundary,ease);zone.fadeBattle?.(ease);
  player.position.lerpVectors(e.from[0],e.goals[0],ease);e.rogue.actor.position.lerpVectors(e.from[1],e.goals[1],ease);
  player.rotation.y=Math.PI/2+e.yaw;e.rogue.actor.rotation.y=-Math.PI/2+e.yaw;play(t<1?'Walk':'Idle');e.rogue.play(t<1?'Walk':'Idle');e.rogue.mixer.update(dt);
  // Use exactly the same projection as the combat canvas before handing over.
  const w=Math.max(1,view.clientWidth),h=Math.max(1,view.clientHeight);
  const {scale:fit,x:ox,y:oy}=fieldCameraFrame(w,h,0);
  const blend=t>=1?1:Math.min(1,dt*5);
  camera.position.lerp(e.bc.position,blend);camera.lookAt(e.center);camera.far=200;
  const fogOffset=camera.position.distanceTo(e.center)-Math.hypot(11,21);const darkness=inside==='lokinRoad'||inside==='lokinTown'?1:corruption(e.center.x);scene.fog.near=31-darkness*2+Math.max(0,fogOffset);scene.fog.far=66-darkness*8+Math.max(0,fogOffset);
  camera.left=T.MathUtils.lerp(camera.left,-9.5-ox/fit*.019,blend);
  camera.right=T.MathUtils.lerp(camera.right,-9.5+(w-ox)/fit*.019,blend);
  camera.top=T.MathUtils.lerp(camera.top,6.935+oy/fit*.019,blend);
  camera.bottom=T.MathUtils.lerp(camera.bottom,6.935-(h-oy)/fit*.019,blend);
  camera.updateProjectionMatrix();
  if(e.cinematicEntrance&&e.time>=1.30){fade.classList.remove('black');e.cinematicEntrance=false;}if(e.time<1.75)return;e.sent=true;el('worldVitals').hidden=true;hint.hidden=true;el('openSettings').hidden=true;
  // Capture the actual road at this encounter, without actors; the battle engine
  // projects the same eight slots and the same customized models over this view.
  player.visible=false;zone.actors.visible=false;e.slots.visible=false;
  // Capture a full-viewport fallback, not a cropped 1000x730 arena image.
  const captureDensity=fieldRenderDensity(w,h);renderer.setPixelRatio(captureDensity);renderer.setSize(w,h,false);renderer.render(scene,camera);
  let image='';try{image=renderer.domElement.toDataURL('image/jpeg',.94)}catch{}
  // Keep the original world alive. The parent battle canvas requests a live
  // terrain layer from this exact camera, using the same world-to-screen transform
  // as its spell effects and slots. No per-frame JPEG encoding or scene rebuild.
  const liveCamera=e.bc.clone(),buffer=document.createElement('canvas'),ctx=buffer.getContext('2d');
  let lastKey='',lastDraw=-Infinity,failed=false,lastFrame=null,renderCost=0;
  player.visible=false;zone.actors.visible=false;e.slots.visible=false;
  // Reuse the loaded actor rigs and the world WebGL context. The transparent
  // actor pass preserves existing 2D spell effects and depth ordering.
  const actorScene=new T.Scene(),actorCamera=new T.OrthographicCamera(-1.625,1.625,1.625,-1.625,.01,30);
  actorScene.add(new T.HemisphereLight(0xfff7ec,0x777391,1.30));
  const actorKey=new T.DirectionalLight(0xfff3dd,2);actorKey.position.set(-3,6,4);actorScene.add(actorKey);
  const actorFill=new T.DirectionalLight(0xb9c7ff,.42);actorFill.position.set(4,3,-3);actorScene.add(actorFill);
  const actorFrames=new Map();
  const actorFor=u=>{
   if(u.team===1)return ['yelvin','halaGhoul','ghostBaby'].includes(u.worldLook?.variant)?null:zone.rogues.find(r=>r.id===u.fieldJoinKey)||null;
   if(!u.peerId&&!u.fieldJoinKey||u.peerId&&u.peerId===partySelf||u.fieldJoinKey&&u.fieldJoinKey===partySelf)return {rig:asset.scene,actor:player};
   return remoteActors.get(u.peerId||u.fieldJoinKey)||null;
  };
  const drawFieldActor=(u,pose)=>{if(e.epilogue)return null;
   const source=actorFor(u);if(!source?.rig)return null;
   const rig=source.rig;let frame=actorFrames.get(rig);
   if(!frame){
    const buffer=document.createElement('canvas');buffer.width=buffer.height=224;
    frame={canvas:buffer,ctx:buffer.getContext('2d'),mixer:source.model?null:new T.AnimationMixer(rig),kind:null,stamp:-Infinity,poseKey:null,ground:0};
    actorFrames.set(rig,frame);
   }
   const kind=pose.kind,clip=T.AnimationClip.findByName(asset.animations,kind),idle=kind==='BattleIdle';
   if(!source.model&&!clip)return null;
   const duration=source.model?(source.model.durations[idle?'Idle':kind==='Defeat'?'Defeat':'Cast']||3.02):clip.duration;
   const t=idle?(Math.max(0,pose.time||0)/1000)%duration:Math.max(0,Math.min(duration-.0001,(pose.progress||0)*duration));
   const key=kind+':'+Math.floor(t*(idle?12:24)),now=performance.now();
   if(frame.poseKey===key||frame.kind===kind&&now-frame.stamp<(idle?90:45))return frame;
   const rw=renderer.domElement.width,rh=renderer.domElement.height,pr=renderer.getPixelRatio();
   const size=Math.min(224,rw,rh);if(size<32||!frame.ctx)return null;
   const parentNode=rig.parent,viewport=renderer.getViewport(new T.Vector4()),scissor=renderer.getScissor(new T.Vector4()),scissorTest=renderer.getScissorTest(),oldColor=renderer.getClearColor(new T.Color()),oldAlpha=renderer.getClearAlpha();
   try{
    if(source.model)source.model.pose(idle?'Idle':kind==='Defeat'?'Defeat':'Cast',t);
    else{
     if(frame.kind!==kind){frame.mixer.stopAllAction();frame.action=frame.mixer.clipAction(clip);frame.action.reset().setLoop(T.LoopOnce,1);frame.action.clampWhenFinished=true;frame.action.play();}
     frame.action.time=t;frame.mixer.update(0);
    }
    actorCamera.position.set(u.team?5:-5,e.angled?3.79:3.2,3);actorCamera.lookAt(0,1.1,0);actorCamera.updateMatrixWorld(true);
    frame.ground=(1-new T.Vector3(0,0,0).project(actorCamera).y)*.5;
    actorScene.add(rig);renderer.setViewport(0,0,size/pr,size/pr);renderer.setScissor(0,0,size/pr,size/pr);renderer.setScissorTest(true);renderer.setClearColor(0,0);renderer.render(actorScene,actorCamera);
    frame.ctx.clearRect(0,0,224,224);frame.ctx.drawImage(renderer.domElement,0,rh-size,size,size,0,0,224,224);
    frame.kind=kind;frame.poseKey=key;frame.stamp=now;return frame;
   }catch(err){console.warn('World actor frame fallback',err);return null;}finally{
    if(parentNode)parentNode.add(rig);else actorScene.remove(rig);
    renderer.setClearColor(oldColor,oldAlpha);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(scissorTest);
   }
  };
  drawFieldActor.hasActor=u=>!!actorFor(u)?.rig;
  window.WizardryFieldActorFrame=drawFieldActor;
  e.releaseActorFrames=()=>{for(const [rig,frame] of actorFrames){frame.mixer?.stopAllAction();frame.mixer?.uncacheRoot(rig)}actorFrames.clear();delete window.WizardryFieldActorFrame;};
  window.WizardryFieldBackdrop=(w,h,scale,ox,oy,time)=>{if(e.epilogue)return lastFrame;
   if(failed||!ctx||!Number.isFinite(scale)||scale<=0||w<1||h<1)return null;
   try{
    const k=[Math.round(w),Math.round(h),scale,ox,oy].join(':');
    const interval=renderCost>45?160:110;
    if(lastFrame&&lastFrame.w===w&&lastFrame.h===h&&time-lastDraw<interval)return lastFrame;
    const started=performance.now();
    const density=Math.min(fieldRenderDensity(w,h),1.5,Math.sqrt(1350000/(w*h))),rw=Math.max(1,Math.round(w*density)),rh=Math.max(1,Math.round(h*density));
    if(buffer.width!==rw||buffer.height!==rh||lastKey===''){buffer.width=rw;buffer.height=rh;renderer.setPixelRatio(1);renderer.setSize(rw,rh,false)}
    liveCamera.left=-9.5-ox/scale*.019;liveCamera.right=-9.5+(w-ox)/scale*.019;
    liveCamera.top=6.935+oy/scale*.019;liveCamera.bottom=6.935-(h-oy)/scale*.019;liveCamera.updateProjectionMatrix();
    e.lastFieldFrustum=[liveCamera.left,liveCamera.right,liveCamera.top,liveCamera.bottom];
    renderer.setViewport(0,0,rw,rh);renderer.setScissorTest(false);
    const patrolDt=Number.isFinite(lastDraw)?Math.min(.30,Math.max(0,(time-lastDraw)/1000)):0;
    zone.actors.visible=true;
    updatePeers(patrolDt);if(!e.remote||e.rogue.id==='yelvin')zone.fieldPatrol?.(patrolDt,e.center,e.joined,(rogue)=>{
     const api=parent.WizardryWorldFieldAdmission;if(typeof api!=='function')return false;
     const accepted=api(rogue.id,rogue.look);
     if(accepted){e.joined.add(rogue.id);return true}return false;
    });
    for(const flicker of flickers)flicker(time/1000);zone.fadeBattle?.(1);
    if(partyBattle?.state?.units)for(const u of partyBattle.state.units)if(u.team===1&&u.fieldJoinKey){const r=zone.rogues.find(v=>v.id===u.fieldJoinKey);if(r)r.actor.visible=false;}
    renderer.render(scene,liveCamera);ctx.clearRect(0,0,rw,rh);ctx.imageSmoothingEnabled=false;ctx.drawImage(renderer.domElement,0,0,rw,rh);
    lastKey=k;lastDraw=time;renderCost=renderCost*.8+(performance.now()-started)*.2;lastFrame={canvas:buffer,w,h,scale,x:ox,y:oy};return lastFrame;
   }catch(err){failed=true;console.warn('Live field view unavailable:',err);return null}
  };
  parent.postMessage({type:'wizardry-world-encounter',frame:story.frame,rogue:e.rogue.id,look:e.rogue.look,playerLook:story.look,background:image,center:{x:e.center.x,z:e.center.z},remote:e.remote,portrait:e.rogue.id==='yelvin'?window.WizardryPartyPortrait('yelvin-portrait',YELVIN_LOOK):null},location.origin);
 }
 // Return to the original scene instead of replacing the iframe/map.
 window.WizardryJoinRemoteField=b=>{if(!combatZone(inside)||encounter||!b||!worldVitals||worldVitals.hp<=0)return false;const rogue=zone.rogues.find(r=>r.id===b.rogue);if(!rogue)return false;beginEncounter(rogue,b);return !!encounter};
 // Celebration is an ordinary, interruptible overworld animation, never a
 // battle phase or movement lock.
 let victoryDance=null,returnCamera=null;
 function cancelVictoryDance(){
  if(!victoryDance)return;
  const d=victoryDance;victoryDance=null;
  player.position.y=groundY(player.position.x,player.position.z);
  player.rotation.y=d.yaw;player.rotation.z=0;play('Idle');
 }
 function tickVictoryDance(dt,moveRequested){
  if(!victoryDance)return false;
  if(moveRequested){cancelVictoryDance();return false}
  const d=victoryDance;d.time+=dt;
  if(d.time>=d.duration){cancelVictoryDance();return false}
  if(!d.clip){
   const p=d.time/d.duration;player.rotation.y=d.yaw+Math.sin(p*Math.PI*4)*.48;
   player.position.y=groundY(player.position.x,player.position.z)+Math.max(0,Math.sin(p*Math.PI*4))*.23;
   player.rotation.z=Math.sin(p*Math.PI*4)*.075;
  }
  return true;
 }
 function tickReturnCamera(dt){
  if(!returnCamera)return;
  const r=returnCamera;r.time+=dt;const t=Math.min(1,r.time/.60),ease=t*t*(3-2*t);
  const targetPos=camera.position.clone(),targetQuat=camera.quaternion.clone();
  camera.position.lerpVectors(r.pos,targetPos,ease);camera.quaternion.copy(r.quat).slerp(targetQuat,ease);
  const w=Math.max(1,view.clientWidth),h=Math.max(1,view.clientHeight),v=Math.min(17*h/w,Math.max(6.7,5.25*h/w));
  const target=[-v*w/h,v*w/h,v,-v];
  [camera.left,camera.right,camera.top,camera.bottom]=target.map((n,i)=>T.MathUtils.lerp(r.frustum[i],n,ease));camera.updateProjectionMatrix();
  scene.fog.near=T.MathUtils.lerp(r.fog[0],scene.fog.near,ease);scene.fog.far=T.MathUtils.lerp(r.fog[1],scene.fog.far,ease);
  if(t>=1){returnCamera=null;camera.far=100;camera.updateProjectionMatrix()}
 }
 window.WizardryResumeField=(won,vitals,rogueKeys,slotIndex)=>{
  const e=encounter;if(!e||!e.sent||e.returning)return false;
  delete window.WizardryFieldBackdrop;e.releaseActorFrames?.();syncWorldVitals(vitals);regenAt=performance.now()+1000;manaAt=performance.now()+20000;
  const w=Math.max(1,view.clientWidth),h=Math.max(1,view.clientHeight);
  renderer.setPixelRatio(worldDensity());renderer.setSize(w,h,false);
  player.visible=true;zone.actors.visible=true;e.slots.visible=true;clipName=null;
  for(const r of zone.rogues){r.actor.visible=false;r.cone.visible=false}
  // Same camera and player location at the handoff. A loss returns to the safe entrance.
  if(!won){parent.WizardryShevaAction?.('reset');player.position.set(zone.spawn[0],0,zone.spawn[1]);player.rotation.y=inside==='lokinRoad'?LOKIN_ENTRY_YAW:0}
  else if(Number.isInteger(slotIndex)&&e.alliedGoals?.[slotIndex]&&walkable(e.alliedGoals[slotIndex].x,e.alliedGoals[slotIndex].z)){player.position.copy(e.alliedGoals[slotIndex]);}
  else if(!walkable(player.position.x,player.position.z)){player.position.copy(e.from[0]);player.position.y=groundY(player.position.x,player.position.z)}
  if(Array.isArray(rogueKeys))for(const k of rogueKeys)if(/^(?:rogue[0-2]|corrupt(?:[0-9]|1[0-2])|shadowling[0-3]|invasion(?:[0-9]|1[0-5])|magma[0-2]|spirit[GST][0-2])$/.test(k))e.joined.add(k);
  // Clear the encounter immediately, restore controls and begin a camera
  // transition in parallel with the optional dance.
  const victoryClip=T.AnimationClip.findByName(asset.animations,'Victory')||T.AnimationClip.findByName(asset.animations,'Dance')||asset.animations.find(c=>/victory|dance|celebrat/i.test(c.name));
  returnCamera={time:0,pos:camera.position.clone(),quat:camera.quaternion.clone(),frustum:e.lastFieldFrustum||[camera.left,camera.right,camera.top,camera.bottom],fog:[scene.fog.near,scene.fog.far]};
  [camera.left,camera.right,camera.top,camera.bottom]=returnCamera.frustum;camera.updateProjectionMatrix();
  scene.remove(e.boundary);e.boundary.traverse(n=>{if(n.isMesh){n.geometry.dispose();n.material.dispose()}});
  scene.remove(e.slots);e.slots.traverse(n=>{if(n.isMesh){n.geometry.dispose();n.material.dispose()}});
  zone.restoreBattle(e.rogue,!!won,e.joined);camera.far=200;camera.updateProjectionMatrix();focus.copy(player.position);encounter=null;
  el('controls').style.visibility='';el('openSettings').hidden=false;el('worldVitals').hidden=false;hint.hidden=false;
  safeUntil=performance.now()+5000;regenAt=performance.now()+1000;manaAt=performance.now()+20000;
  keys.clear();joy.set(0,0);knob.style.transform='';
  player.rotation.z=0;player.position.y=groundY(player.position.x,player.position.z);
  if(won&&!['yelvin','fana'].includes(e.rogue.id)){
    victoryDance={clip:victoryClip,time:0,duration:victoryClip?.duration||1.9,yaw:player.rotation.y};
   if(victoryClip){play(victoryClip.name);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true}else play('Idle');
  }else play('Idle');
  saveWorldLocation();renderer.render(scene,camera);return true;
 };
 let sharedQuestRefresh=false;
 window.WizardrySharedQuestChanged=()=>{sharedQuestRefresh=true;};
 function refreshSharedQuest(){if(!sharedQuestRefresh||encounter||cinematic||bossScene||reunion||transitioning||modalOpen())return;sharedQuestRefresh=false;zone.updateQuest?.(quest);placeCitizens();if(!inside){roomLighting();zone.updateWorkshop?.(workshopState());}}
 window.WizardryQuestChanged=q=>{if(!q)return;quest=q;sharedQuestRefresh=true;if(!encounter&&!cinematic&&!transitioning&&!bossScene&&!modalOpen())refreshSharedQuest();if(!inside&&q.stage===4)el('title').textContent='Lupen’s Sanctuary';};
 if(story&&!battlePreview){if(inside==='lokinTown'||isChapel(inside))quest=parent.WizardryQuestMilestone?.('arrived')||quest;if(isChapel(inside)&&inside!=='halaChamber')quest=parent.WizardryQuestMilestone?.('cathedral')||quest;if(!inside&&quest?.stage===1){quest=parent.WizardryQuestArrive?.()||quest;}zone.updateQuest?.(quest);}
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 let portalRetryAt=0;
 function showTownBanner(){const banner=el('townBanner');if(!banner)return;const name=inside==='vertoPico'?'Verto Pico':inside==='lokinTown'?'Lokin Sanctuary':!inside?'Lupen Sanctuary':null;banner.classList.remove('show');if(!name)return;banner.textContent=name;void banner.offsetWidth;banner.classList.add('show');}
 async function switchZone(id,approvedBoss=null,deferBoss=false){if(id==='lorenzoShop'&&workshopState().stage!==4){toast='Lorenzo’s workshop is still under construction.';toastUntil=performance.now()+3000;return false;}const stairSide=id.endsWith('Left')?-1:1;if(/^manorSecond(?:Left|Right)$/.test(id))id='manorSecond';else if(/^manorGroundReturn(?:Left|Right)$/.test(id))id='manorGroundReturn';if(vertoPreview&&previewMerchantUnlocked&&['amuletShop','amuletExit'].includes(id)){if(transitioning||merchantScene||bossScene)return false;transitioning=true;resetInput();fade.classList.add('black');await wait(280);location.assign('./lorenzo-preview-v269.html?room='+(id==='amuletShop'?'shop':'outside')+'&v=0.355.269');return true;}if(id==='amuletShop'&&!merchantQuest()?.unlocked){if(!merchantScene&&!bossScene&&!encounter&&!transitioning)void merchantWindowScene();return false;}if(id==='tailor'&&(parent.WizardryReadShevaQuest?.()?.stage!==3||reunion)){toast='The door is locked.';toastUntil=performance.now()+3000;portalRetryAt=performance.now()+1000;return false;}if(id==='vertoPico'&&!vertoPreview&&!parent.WizardryReadFanaFavor?.()?.favorAccepted){toast='The road is blocked.';toastUntil=performance.now()+3000;portalRetryAt=performance.now()+1000;return false;}const teleport=id==='teleportLokin'||id==='teleportLupen';if(teleport&&(parent.WizardryReadShevaQuest?.()?.stage===2||merchantQuest()?.stage===2)){toast='You can’t teleport with an escort.';toastUntil=performance.now()+3500;return false}if(teleport&&!quest?.shrine)return false;if(id==='halaGate'){if(partyBattle?.status==='vote')return false;if(!parent.WizardryHalaKey?.('has')&&!battlePreview){toast='The door is locked.';toastUntil=performance.now()+3000;portalRetryAt=performance.now()+1200;return false}if(encounter||transitioning||performance.now()<portalRetryAt)return false;portalRetryAt=performance.now()+1800;resetInput();try{await parent.WizardryRequestHala?.();}catch(e){toast=e.message;toastUntil=performance.now()+4000;}return;}if(id==='yelvinGate'){if(partyBattle?.status==='vote')return false;if(quest?.stage>=1)return switchZone('chapelBoss');if(encounter||transitioning||performance.now()<portalRetryAt)return;portalRetryAt=performance.now()+1800;resetInput();try{await parent.WizardryRequestYelvin?.();}catch(e){toast=e.message;toastUntil=performance.now()+4000;}return;}if(battlePreview&&!['chapel','chapelBasement','chapelBoss','chapelExit','halaChamber','chapelRest'].includes(id)){toast='Lokin combat preview · return via Settings.';toastUntil=performance.now()+2500;portalRetryAt=performance.now()+1000;return;}if(transitioning||(!deferBoss&&!['chapelBoss','halaChamber'].includes(id)&&performance.now()<portalRetryAt))return false;cancelVictoryDance();returnCamera=null;camera.far=100;camera.updateProjectionMatrix();transitioning=true;near=null;interact.disabled=true;el('townBanner')?.classList.remove('show');fade.classList.add('black');await wait(280);
  if(!inside){const door=zone.points.find(q=>q.id===id&&q.door);outdoorReturn=door?[door.x,door.z+1.15]:[player.position.x,player.position.z];}
  const from=inside;const manorTarget=id==='amuletExit'?'vertoPico':id==='manorExit'?'manorApproach':id==='manorGroundReturn'?'manorGround':id==='manorSecondReturn'?'manorSecond':id;let preparedManor=null;if(isManor(manorTarget)){try{preparedManor=makeZone(manorTarget);}catch(err){console.error('Manor entrance:',err);fade.classList.remove('black');transitioning=false;portalRetryAt=performance.now()+1000;toast='Manor could not load: '+err.message;toastUntil=performance.now()+6000;return false;}}if(from==='library'&&id==='libraryBasement')libraryReturn=[3.15,4.0];
  if(observed){zone.endSpectate?.(observed.keys,false);observed=null}circle.visible=false;clearPersonalLoot();const previous=zone;scene.remove(previous.root);previous.dispose?.();previous.root.traverse(n=>{if(n.isMesh){n.geometry.dispose();if(n.material?.isMeshBasicMaterial)n.material.dispose();n.userData.ownedTexture?.dispose()}});
  inside=id==='amuletExit'?'vertoPico':['exit','forestReturn','teleportLupen'].includes(id)?null:['lokinReturn','vertoReturn'].includes(id)?'forest':['townReturn','manorRoadReturn'].includes(id)?'lokinRoad':id==='manorExit'?'manorApproach':id==='manorGroundReturn'?'manorGround':id==='manorSecondReturn'?'manorSecond':['chapelExit','teleportLokin','houseExit'].includes(id)?'lokinTown':id;if(story&&!battlePreview){if(inside==='lokinTown'||isChapel(inside))quest=parent.WizardryQuestMilestone?.('arrived')||quest;if(isChapel(inside)&&inside!=='halaChamber')quest=parent.WizardryQuestMilestone?.('cathedral')||quest;}if(!inside&&quest?.stage===1){quest=parent.WizardryQuestArrive?.()||quest;}zone=preparedManor||makeZone(inside);scene.add(zone.root);syncPersonalLoot();placeDai();placeElora();placeCitizens();if(!picked){scene.add(dose);dose.position.set(1.31,1.13,-3.35);dose.visible=inside==='libraryBasement'}else dose.visible=false;bindFlickers();roomLighting();el('title').textContent=zone.title;spawn(id==='amuletExit'?[VERTO_STORE.x,VERTO_STORE.z+1.7]:id==='manorRoadReturn'?[-20.7,-25.5]:id==='manorExit'?[0,-5.8]:id==='manorGroundReturn'?[stairSide*3.85,-9.18]:id==='manorSecond'&&from==='manorGround'?[stairSide*3.85,-10.65]:id==='manorSecondReturn'?[0,7.5]:id==='houseExit'?(from==='shevaHouse'?[-15,-15.9]:[15,-21.9]):id==='teleportLupen'?[12,-.9]:id==='teleportLokin'?[-7,-30.9]:id==='chapelExit'?[-11,11]:from==='chapelBasement'&&id==='chapel'?[CHAPEL_STAIRS[0],CHAPEL_STAIRS[1]+1.7]:from==='chapelRest'&&id==='chapelBasement'?[7.2,8.85]:from==='halaChamber'&&id==='chapelBasement'?[-7.2,-5.7]:from==='chapelBoss'&&id==='chapelBasement'?[BOSS_GATE[0],BOSS_GATE[1]+1.6]:id==='forestReturn'?[0,10.4]:id==='vertoReturn'?[0,15.5]:id==='lokinReturn'?[-27.2,4.65]:id==='townReturn'?[-20.5,25.8]:from==='libraryBasement'&&id==='library'?(libraryReturn||[3.15,4.0]):id==='libraryBasement'?[2.0,3.65]:inside?zone.spawn:outdoorReturn);if(id==='vertoPico')player.rotation.y=0;else if(id==='manorApproach'||id==='manorGround'||id==='manorSecond'||id==='manorThird')player.rotation.y=Math.PI;else if(id==='manorRoadReturn'||id==='manorExit'||id==='manorGroundReturn')player.rotation.y=0;else if(id==='lokinTown')player.rotation.y=0;else if(id==='townReturn')player.rotation.y=Math.PI;else if(id==='lokinRoad')player.rotation.y=LOKIN_ENTRY_YAW;else if(id==='forestReturn')player.rotation.y=Math.PI;else if(id==='lokinReturn')player.rotation.y=Math.PI/2;else if(id==='forest')player.rotation.y=0;else if(id==='exit')player.rotation.y=0;else if(from==='libraryBasement'&&id==='library')player.rotation.y=-Math.PI/2;else if(id==='libraryBasement')player.rotation.y=-Math.PI/2;else if(!from&&['shop','library'].includes(id))player.rotation.y=Math.PI;resize();await wait(90);fade.classList.remove('black');await wait(280);transitioning=false;portalRetryAt=performance.now()+350;safeUntil=performance.now()+4000;saveWorldLocation();if(vertoPreview&&previewMerchantUnlocked){previewNotice.textContent=inside==='amuletShop'?'Lorenzo · Shop interior preview':'Lorenzo · Door unlocked';previewNotice.hidden=false;showMerchantPreviewActions();}if((inside==='vertoPico'&&from==='forest')||(inside==='lokinTown'&&(from==='lokinRoad'||teleport))||(!inside&&(from==='forest'||teleport)))showTownBanner();if(deferBoss)return true;if(id==='halaChamber'){const boss=zone.rogues.find(r=>r.id==='halaGhoul');if(boss&&(approvedBoss||Date.now()>=boss.ready)){return await startBossIntro(boss,approvedBoss);}return false;}if(id==='chapelBoss'){if(quest?.stage>=1&&!approvedBoss)return true;const boss=zone.rogues.find(r=>r.id==='yelvin');if(boss&&(approvedBoss||Date.now()>=boss.ready)){return await startBossIntro(boss,approvedBoss);}return false;}return true;
 }
 window.WizardryPrepareBossArrival=async b=>{
  if(!b||!['yelvin','halaGhoul','fana'].includes(b.rogue)||!story||encounter||cinematic||bossScene||transitioning||modalOpen()||!worldVitals||worldVitals.hp<=0)return false;
  const destination=b.rogue==='fana'?'manorThird':b.rogue==='halaGhoul'?'halaChamber':'chapelBoss';
  resetInput();return inside===destination||await switchZone(destination,b,true);
 };
 window.WizardryEnterHala=b=>{if(b&&inside==='halaChamber'){const npc=zone.rogues.find(r=>r.id==='halaGhoul');return npc?startBossIntro(npc,b):false;}return switchZone('halaChamber',b||null);};
 window.WizardryEnterYelvin=b=>{if(b&&inside==='chapelBoss'){const npc=zone.rogues.find(r=>r.id==='yelvin');return npc?startBossIntro(npc,b):false;}return switchZone('chapelBoss',b||null);};
 const descriptions={cathedral:'The trail to Yelvin leads into this ruined chapel.',footExit:'The road leads out of Lupen’s Sanctuary toward Lokin and the other regions. Load a wizard to begin a journey.',shrine:'The Teleportation Shrine connects linked sanctuaries. Press M to view the world map.',quests:'Lost Communication · Speak with Dai-diara and investigate Lokin Town.',battle:'Register here for a practice battle. Combat still uses the existing Card Tester arena.',elora:ELORA_GREETING,books:'Browse the library spell catalog in the existing Sanctuary Preview. Rotating stock is unchanged.',craft:'Alchemy workbench. Potion crafting remains in the existing Sanctuary Preview.',wakeBed:'The bed where your wizard first wakes up after being brought to Lupen’s Sanctuary.'};
 function beginBedRest(q){
  if(!q.bed||encounter||transitioning||cinematic||modalOpen())return;
  if(partyBattle?.status==='active'||parent.WizardryBossPromptOpen?.()){toast='You cannot rest during an active party battle.';toastUntil=performance.now()+3000;return;}
  cancelVictoryDance();resetInput();play('Idle');
  const bed=q.bed,from=player.position.clone(),foot=new T.Vector3(bed.x,bed.y,bed.z+(bed.foot??1));
  bedRest={from,fromQ:player.quaternion.clone(),foot,lieQ:new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,0)),shadow:shadow.visible,staff:playerCfg.staffNode?.visible,controls:el('controls').style.visibility};
  cinematic='rest';cinTime=0;shadow.visible=false;if(playerCfg.staffNode)playerCfg.staffNode.visible=false;el('controls').style.visibility='hidden';near=null;
 }
 function tickBedRest(){
  const b=bedRest;if(!b)return;const enter=.45,sleep=3,exit=.45,end=enter+sleep+exit;
  const p=cinTime<enter?cinTime/enter:cinTime<enter+sleep?1:Math.max(0,1-(cinTime-enter-sleep)/exit),smooth=p*p*(3-2*p);
  player.position.lerpVectors(b.from,b.foot,smooth);player.quaternion.copy(b.fromQ).slerp(b.lieQ,smooth);
  if(cinTime<end)return;
  player.position.copy(b.from);player.quaternion.copy(b.fromQ);shadow.visible=b.shadow;if(playerCfg.staffNode)playerCfg.staffNode.visible=b.staff;el('controls').style.visibility=b.controls;
  cinematic=null;bedRest=null;resetInput();safeUntil=performance.now()+1500;
  syncWorldVitals();if(worldVitals){try{const restored=parent.WizardryStoreFieldVitals?.({hp:worldVitals.maxHp,mana:worldVitals.maxMana});if(!restored)throw Error('Rest could not be saved');syncWorldVitals(restored);toast='Fully rested · HP and Mana restored.';}catch(err){toast=err.message}}else toast='Rested.';
  toastUntil=performance.now()+3000;saveWorldLocation();
 }
 function use(q=near){if(encounter||transitioning||cinematic||modalOpen()||parent.WizardryBossArrivalLocked?.()||!q)return;if(q.id!=='partyEncounter'&&!withinInteraction(q,player.position))return;near=q;if(near.bed){beginBedRest(near);return;}if(near.id==='partyEncounter'){void parent.WizardryStoryPartyCommand('joinbattle').catch(e=>{toast=e.message;toastUntil=performance.now()+3000});return;}if(near.id==='amuletShop'){void switchZone('amuletShop');return;}if(near.id==='merchantTalk'){merchantTalk();return;}if(near.id==='lorenzoSite'){const q=workshopState();sideSay('Lorenzo’s Workshop','Construction in progress · '+q.progress+'% complete. Come back as your adventure continues.');sideButton('Close',sideClose);return;}if(near.id==='lorenzoShop'){void switchZone('lorenzoShop');return;}if(near.id==='lorenzoCraft'){sideSay('Lorenzo','Welcome to my Staff & Amulet Workshop! I’m preparing my crafting designs. Check back when the recipes are ready.');sideButton('Close',sideClose);return;}if(near.id==='vertoPico'&&parent.WizardryReadFanaFavor?.()?.favorAccepted){void switchZone('vertoPico');return;}if(near.blocked){toast='The road is blocked by fallen trees.';toastUntil=performance.now()+3500;return;}if(isManor(inside)&&near.door){if(!arrivalLocks.has(near))void switchZone(near.id);return;}if(routeIds.has(near.id)||near.door)return;if(near.loot){void pickLoot(near.loot);return;}if(story&&!battlePreview&&['shrine','lokinShrine'].includes(near.id)){const atLokin=near.id==='lokinShrine';if(atLokin&&!quest?.shrine){const repaired=parent.WizardryQuestMilestone?.('shrine');if(repaired?.shrine){quest=repaired;zone.updateQuest?.(quest);toast='Teleportation Shrine restored. Lupen is now linked.';toastUntil=performance.now()+4000;}else{toast='Speak to Dai-diara to accept Lost Communication first.';toastUntil=performance.now()+4000;}}openWorldMap(true);return;}if(story&&!battlePreview&&near.id==='quests'){questBoard();return;}if(near.id==='fana'){fanaTalk();return;}if(near.id==='tailorSheva'){tailorTalk();return;}if(near.id==='saloz'){salozTalk();return;}if(near.id==='sheva'){shevaTalk();return;}if(near.id==='halaKey'){if(parent.WizardryHalaKey?.('collect')){zone.points=zone.points.filter(p=>p.id!=='halaKey');toast='Obtained Old Cathedral Key';toastUntil=performance.now()+3000}return;}if(near.id==='dai'){daiTalking=true;if(uiStory){uiStory.upstairs();return}daiLine=0;showDaiLine();el('daiDialog').showModal();return}if(story&&['elora','craft'].includes(near.id)&&window.WizardryOpenShop){keys.clear();joy.set(0,0);knob.style.transform='';window.WizardryOpenShop(near.id==='craft'?'craft':'buy');return}el('eloraPortrait').hidden=true;el('dialogTitle').textContent=near.label;el('dialogText').textContent=descriptions[near.id]||'';el('battleLink').hidden=near.id!=='battle';el('info').showModal()}
 function showDaiLine(){el('daiText').textContent=DAI_DIALOGUE[daiLine];el('daiNext').textContent=daiLine===DAI_DIALOGUE.length-1?'Finish':'Continue';}
 el('daiNext').onclick=()=>{if(daiLine+1<DAI_DIALOGUE.length){daiLine++;showDaiLine()}else el('daiDialog').close()};
 el('daiClose').onclick=()=>el('daiDialog').close();el('daiDialog').addEventListener('close',()=>{daiTalking=false;keys.clear();joy.set(0,0);knob.style.transform=''});
 interact.onclick=()=>use();el('closeInfo').onclick=()=>el('info').close();el('info').addEventListener('close',()=>{keys.clear();joy.set(0,0);knob.style.transform=''})
 const clickRay=new T.Raycaster(),clickNdc=new T.Vector2(),projected=new T.Vector3(),groundHit=new T.Vector3(),clickPlane=new T.Plane(new T.Vector3(0,1,0),0);
 function clickedInteraction(e){
  if(e.button!==0||e.pointerType==='touch'||encounter||transitioning||cinematic||modalOpen())return;
  const rect=renderer.domElement.getBoundingClientRect();if(!rect.width||!rect.height)return;
  const candidates=worldPoints().filter(q=>!routeIds.has(q.id)&&(!q.door||q.id==='amuletShop')&&!q.blocked&&Number.isFinite(q.x)&&Number.isFinite(q.z)&&withinInteraction(q,player.position));
  clickNdc.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);clickRay.setFromCamera(clickNdc,camera);
  let hit=null,depth=Infinity;
  for(const q of candidates){
   const object=q.loot?.g||(q.id==='elora'?elora.root:q.id==='dai'?dai.root:null);
   if(!object?.visible)continue;
   const result=clickRay.intersectObject(object,true)[0];if(result&&result.distance<depth){hit=q;depth=result.distance}
  }
  if(!hit){
   let best=Infinity;const ground=clickRay.ray.intersectPlane(clickPlane,groundHit);
   for(const q of candidates){
    const anchors=q.bed?[[q.bed.x,q.bed.y,q.bed.z],[q.bed.x,q.bed.y,q.bed.z-.65],[q.bed.x,q.bed.y,q.bed.z+.65]]:q.id==='elora'?[[0,1.15,-2.72],[0,.95,-1.25]]:q.id==='craft'?[[-4.1,1.08,.82]]:q.id==='books'?[[0,1.1,-3.16]]:q.id==='quests'?[[-2.6,1.2,-2.9]]:q.id==='wakeBed'?[[-2.65,.9,-1.22]]:[[q.x,.5,q.z],[q.x,1.1,q.z]];
    anchors.push([q.x,0,q.z]);let d=Infinity;
    for(const [x,y,z] of anchors){projected.set(x,y,z).project(camera);d=Math.min(d,Math.hypot(e.clientX-rect.left-(projected.x+1)*rect.width/2,e.clientY-rect.top-(1-projected.y)*rect.height/2))}
    const limit=q.loot?42:36,g=ground?Math.hypot(ground.x-q.x,ground.z-q.z):Infinity;
    if((d<=limit&&d<best)||(g<.48&&best>limit)){best=Math.min(d,limit);hit=q}
   }
  }
  if(hit){resetInput();use(hit)}
 }
 renderer.domElement.addEventListener('pointerup',clickedInteraction);
 renderer.domElement.tabIndex=0;renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')renderer.domElement.focus({preventScroll:true})});
 document.addEventListener('wizardry-inventory-reset',resetInput);
 // Boss entrance subtitles are a non-modal overlay so the live scene stays visible.
 const bossPanel=document.createElement('section');bossPanel.id='bossCutscenePanel';bossPanel.hidden=true;bossPanel.style.cssText='position:absolute;left:0;right:0;bottom:0;z-index:7;padding:28px max(18px,env(safe-area-inset-left)) max(20px,env(safe-area-inset-bottom));background:linear-gradient(transparent,rgba(8,8,13,.96) 28%);text-align:center;color:#f9e8cb;pointer-events:auto;';
 const bossName=document.createElement('h2'),bossLine=document.createElement('p'),bossNext=document.createElement('button');bossName.style.cssText='font:700 21px Georgia;margin:0 0 8px;color:#e5ba83';bossLine.style.cssText='font:clamp(17px,2.7vw,22px) Georgia;line-height:1.4;max-width:730px;min-height:2.8em;margin:0 auto 12px';bossNext.textContent='Continue';bossPanel.append(bossName,bossLine,bossNext);view.append(bossPanel);
 const previewNotice=document.createElement('div');previewNotice.hidden=true;previewNotice.style.cssText='position:absolute;top:14px;left:50%;transform:translateX(-50%);z-index:7;background:#161820cf;color:#f3e3c5;padding:7px 12px;border:1px solid #a98c62;border-radius:6px;pointer-events:none';previewNotice.textContent='Boss entrance preview · v0.355.249';view.append(previewNotice);
 let bossFavorPending=false;
 window.WizardryBossDefeat=id=>{const e=encounter,npc=e?.rogue;if(!e?.sent||npc?.id!==id||bossScene)return Promise.resolve(false);
  e.epilogue=true;delete window.WizardryFieldBackdrop;e.releaseActorFrames?.();e.releaseActorFrames=null;renderer.setPixelRatio(worldDensity());renderer.setSize(Math.max(1,view.clientWidth),Math.max(1,view.clientHeight),false);renderer.setScissorTest(false);zone.actors.visible=true;for(const r of zone.rogues){r.actor.visible=r===npc;r.cone.visible=false;}npc.actor.visible=true;player.visible=false;e.slots.visible=false;cinematic='bossDefeat';resetInput();const initial=camera.position.clone(),initialQ=camera.quaternion.clone(),frustum=[camera.left,camera.right,camera.top,camera.bottom],p=npc.actor.position.clone();npc.actor.rotation.y=Math.atan2(2.5,5);const end=p.clone().add(new T.Vector3(2.5,2.5,5)),target=p.clone().add(new T.Vector3(0,id==='yelvin'?.65:1.45,0));const tmp=camera.clone();tmp.position.copy(end);tmp.lookAt(target);const a=view.clientWidth/Math.max(1,view.clientHeight),v=id==='yelvin'?1.9:2.2;let t=0,closing=false,closeTime=0;
  npc.mixer.stopAllAction();const clip=T.AnimationClip.findByName(asset.animations,id==='yelvin'?'Defeat':'Idle')||T.AnimationClip.findByName(asset.animations,'Idle');const act=npc.mixer.clipAction(clip).reset();if(id==='yelvin'){act.setLoop(T.LoopOnce,1);act.clampWhenFinished=true;act.play();act.time=Math.max(0,clip.duration-.03);npc.mixer.update(0);}else act.play();bossName.textContent=id==='yelvin'?'Corrupt Yelvin':'Fana';bossLine.textContent='';bossPanel.hidden=false;bossNext.hidden=true;
  return new Promise(resolve=>{bossNext.onclick=()=>{if(closing)return;closing=true;bossNext.hidden=true;if(id==='yelvin')fade.classList.add('black');else bossFavorPending=true;};bossScene={tick(dt){t+=dt;if(id==='fana')npc.mixer.update(dt);const x=Math.min(1,t/1.1),ease=x*x*(3-2*x);camera.position.lerpVectors(initial,end,ease);camera.quaternion.copy(initialQ).slerp(tmp.quaternion,ease);[camera.left,camera.right,camera.top,camera.bottom]=[-v*a,v*a,v,-v].map((n,i)=>T.MathUtils.lerp(frustum[i],n,ease));camera.updateProjectionMatrix();if(t>=1.1&&!closing&&bossNext.hidden){bossLine.textContent=id==='yelvin'?"You must go back to Lupen Sanctuary... they're all in danger...":"I'm still not convinced, you'll have to do me a favor. Head over to Verto Pico, there's an amulet store there. I'm sure it's over run by the corrupted by now they won't miss it.";bossNext.textContent='Continue';bossNext.hidden=false;}if(closing&&(closeTime+=dt)>.34){bossPanel.hidden=true;bossScene=null;cinematic=null;e.lastFieldFrustum=[camera.left,camera.right,camera.top,camera.bottom];resolve(true);}}};});
 };
 window.WizardryAfterBossDefeat=()=>{if(fade.classList.contains('black'))requestAnimationFrame(()=>fade.classList.remove('black'));if(bossFavorPending){bossFavorPending=false;offerFanaFavor();}};
 function showMerchantPreviewActions(){
 let actions=el('lorenzoPreviewActions');if(!actions){actions=document.createElement('div');actions.id='lorenzoPreviewActions';actions.style.cssText='position:absolute;top:56px;left:50%;transform:translateX(-50%);z-index:10;display:flex;gap:8px;white-space:nowrap';view.append(actions);}
 actions.replaceChildren();const enter=document.createElement('button'),replay=document.createElement('button');enter.textContent='Enter shop';enter.onclick=()=>{if(inside==='vertoPico'&&previewMerchantUnlocked&&!transitioning)void switchZone('amuletShop');};replay.textContent='Replay cutscene';replay.onclick=()=>{location.href='./lorenzo-preview-v269.html';};if(inside==='vertoPico')actions.append(enter);else if(inside==='amuletShop'){const exit=document.createElement('button');exit.textContent='Leave shop';exit.onclick=()=>void switchZone('amuletExit');actions.append(exit);}actions.append(replay);
 }
 function merchantWindowScene(remote=false){if(merchantScene||bossScene||!merchantQuest())return;if(!remote&&story)parent.WizardryPublishStoryScene?.('lorenzo');if(vertoPreview){previewMerchantUnlocked=false;previewNotice.textContent='Lorenzo · v0.355.269';previewNotice.hidden=false;}merchantScene=true;cinematic='merchantWindow';resetInput();cancelVictoryDance();safeUntil=performance.now()+30000;const hiddenIds=['controls','worldVitals','openSettings','openWorldMap','hint','worldVersion','worldQuestTracker'];const hidden=hiddenIds.map(id=>[el(id),el(id)?.style.visibility]).filter(([e])=>e);for(const [e] of hidden)e.style.visibility='hidden';const old=camera.position.clone(),oldQ=camera.quaternion.clone(),frustum=[camera.left,camera.right,camera.top,camera.bottom],p=new T.Vector3(VERTO_STORE.merchantX,1.45,VERTO_STORE.merchantZ),end=new T.Vector3(VERTO_STORE.windowX+.02,1.83,VERTO_STORE.windowZ+.45),tmp=camera.clone();tmp.position.copy(end);tmp.lookAt(p);const a=view.clientWidth/Math.max(1,view.clientHeight),v=1.42;merchant.root.visible=true;merchant.root.position.set(VERTO_STORE.merchantX,0,VERTO_STORE.merchantZ);merchant.root.rotation.y=0;merchant.rig.position.y=-.40;merchant.play('Idle');merchantMark.visible=false;let elapsed=0,index=-1,phase='intro',phaseTime=0,doorStep=0,turnStart=null,turnElapsed=0,returnFrom=null;const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);},wide=v+.45,riseDuration=.65;
 const setShotWidth=w=>{camera.left=-w*a;camera.right=w*a;camera.top=w;camera.bottom=-w;camera.updateProjectionMatrix();};const doorRoute=AMULET_ROOM.doorRoute.map(([x,z])=>[VERTO_STORE.originX+x,VERTO_STORE.originZ+z]);const lines=['No No No! Go away!','...','Not corrupt?! How can I trust that?','...',"Alright I'm coming to unlock the door."];bossPanel.hidden=false;bossName.textContent='';bossLine.textContent="It's locked";bossNext.hidden=true;
 function clickSound(){try{const C=window.AudioContext||window.webkitAudioContext,ctx=new C();const o=ctx.createOscillator(),gain=ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(760,ctx.currentTime);o.frequency.exponentialRampToValueAtTime(150,ctx.currentTime+.045);gain.gain.setValueAtTime(.10,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.09);o.connect(gain).connect(ctx.destination);o.start();o.stop(ctx.currentTime+.1);o.onended=()=>ctx.close();}catch{}}
 const show=()=>{
  if(++index>=lines.length){phase='rise';phaseTime=0;bossNext.hidden=true;bossLine.textContent='';return;}
  bossName.textContent=index===1||index===3?'':'Lorenzo';bossLine.textContent=lines[index];bossNext.textContent='Continue';bossNext.hidden=false;
 };
 bossNext.onclick=()=>{if(phase==='dialogue')show();};
 bossScene={tick(dt){
  elapsed+=dt;phaseTime+=dt;merchant.update(dt);
  // Each frame runs exactly one phase. No shared pose reset or camera reset between phases.
  if(phase==='intro'){
   const t=Math.max(0,Math.min(1,(elapsed-.6)/1.5)),e=ease(t);
   camera.position.lerpVectors(old,end,e);camera.quaternion.copy(oldQ).slerp(tmp.quaternion,e);
   [camera.left,camera.right,camera.top,camera.bottom]=[-v*a,v*a,v,-v].map((n,i)=>T.MathUtils.lerp(frustum[i],n,e));camera.updateProjectionMatrix();
   merchant.rig.position.y=-.40;
   if(t>=1){phase='dialogue';phaseTime=0;show();}
   return;
  }
  if(phase==='dialogue'){merchant.rig.position.y=-.40;return;}
  if(phase==='rise'){
   const t=Math.min(1,phaseTime/riseDuration),e=ease(t);
   merchant.play('Idle');merchant.rig.position.y=-.40*(1-e);setShotWidth(T.MathUtils.lerp(v,wide,e));
   if(t>=1){phase='unlock';phaseTime=0;merchant.rig.position.y=0;turnStart=null;turnElapsed=0;}
   return;
  }
  if(phase==='unlock'){
   const pos=merchant.root.position,goal=doorRoute[doorStep];
   if(goal){
    const dx=goal[0]-pos.x,dz=goal[1]-pos.z,dist=Math.hypot(dx,dz);
    if(dist<.008){pos.x=goal[0];pos.z=goal[1];doorStep++;turnStart=null;turnElapsed=0;merchant.play('Idle');}
    else{
     const yaw=Math.atan2(dx,dz);
     if(turnStart===null){turnStart=merchant.root.rotation.y;turnElapsed=0;}
     turnElapsed+=dt;
     if(turnElapsed<.66){
      const delta=Math.atan2(Math.sin(yaw-turnStart),Math.cos(yaw-turnStart));
      merchant.root.rotation.y=turnStart+delta*ease(turnElapsed/.58);merchant.play('Idle');
     }else{
      merchant.root.rotation.y=yaw;const step=Math.min(dist,dt*1.02);
      pos.x+=Math.sin(yaw)*step;pos.z+=Math.cos(yaw)*step;merchant.play('Walk');
     }
    }
   }else{
    merchant.play('Idle');phase='click';phaseTime=0;merchant.root.visible=false;
    if(vertoPreview)previewMerchantUnlocked=true;else parent.WizardryMerchantAction?.('unlock');
    clickSound();bossName.textContent='';bossLine.textContent='Click';
   }
   return;
  }
  if(phase==='click'){
   // Hold the exact same shot through the click. Capture the real camera before returning.
   if(phaseTime>=.65){
    returnFrom={position:camera.position.clone(),quaternion:camera.quaternion.clone(),frustum:[camera.left,camera.right,camera.top,camera.bottom]};
    phase='return';phaseTime=0;bossPanel.hidden=true;
   }
   return;
  }
  if(phase==='return'){
   const t=Math.min(1,phaseTime/1.15),e=ease(t);
   camera.position.lerpVectors(returnFrom.position,old,e);camera.quaternion.copy(returnFrom.quaternion).slerp(oldQ,e);
   [camera.left,camera.right,camera.top,camera.bottom]=frustum.map((n,i)=>T.MathUtils.lerp(returnFrom.frustum[i],n,e));camera.updateProjectionMatrix();
   if(t>=1){
    bossScene=null;merchantScene=false;cinematic=null;merchant.root.visible=false;merchant.rig.position.y=0;
    for(const [el,visibility] of hidden)el.style.visibility=visibility;
    safeUntil=performance.now()+4500;portalRetryAt=performance.now()+500;toast='The door is unlocked.';toastUntil=performance.now()+2800;
    if(vertoPreview){portalRetryAt=0;previewNotice.textContent='Lorenzo · Door unlocked';showMerchantPreviewActions();}
   }
  }
 }};
 }

 function startBossIntro(npc,approved=null){
  if(bossScene||encounter)return Promise.resolve(false);
  resetInput();cancelVictoryDance();cinematic='bossEntrance';npc.introShown=true;
  const hiddenIds=['controls','worldVitals','openSettings','openWorldMap','hint','skipCinematic','worldVersion'];
  const hidden=hiddenIds.map(id=>[el(id),el(id)?.style.visibility]).filter(([e])=>e);
  for(const [e] of hidden)e.style.visibility='hidden';
  bossPanel.hidden=false;bossName.textContent=npc.id==='fana'?'Fana':npc.id==='halaGhoul'?'Hala Ghoul':'Corrupt Yelvin';bossLine.textContent='';bossNext.hidden=true;previewNotice.hidden=!cutscenePreview;
  const oldVis=zone.rogues.filter(r=>r!==npc).map(r=>[r,r.actor.visible]);for(const [r] of oldVis)r.actor.visible=false;
  if(npc.id==='fana'){const p=npc.actor.position,a=view.clientWidth/Math.max(1,view.clientHeight);camera.position.set(p.x+1.1,4.9,p.z+6.4);camera.lookAt(p.x,1.45,p.z);camera.left=-3.8*a;camera.right=3.8*a;camera.top=3.8;camera.bottom=-3.8;camera.updateProjectionMatrix();}
  return new Promise(resolve=>{
   const director=createBossEntrance(T,{id:npc.id,npc,camera,player,aspect:()=>view.clientWidth/Math.max(1,view.clientHeight),preview:!story,
    onLine(words,i,ending){bossLine.textContent=words;bossNext.textContent=i===3?'Battle':'Continue';bossNext.hidden=ending;bossNext.onclick=()=>director.next();},
    onFade(){bossPanel.hidden=true;fade.classList.add('black');},
    onDone(){
     bossScene=null;cinematic=null;for(const [r,visible] of oldVis)r.actor.visible=visible;
     if(story){
      for(const [e,v] of hidden)e.style.visibility=v;bossPanel.hidden=true;previewNotice.hidden=true;
      if(approved&&(partyBattle?.id!==approved.id||partyBattle.status!=='active')){fade.classList.remove('black');npc.introShown=false;resolve(false);return;}
      beginEncounter(npc,approved);
      if(encounter){encounter.cinematicEntrance=true;resolve(true);}
      else{fade.classList.remove('black');npc.introShown=false;resolve(false);}
     }else{
      // Stage the same eight ray-projected slots, world ring, clearing and camera as a real encounter.
      const center=new T.Vector3(0,0,npc.id==='fana'?-6:0),yaw=WORLD_CAMERA_YAW;center.fieldYaw=yaw;center.fieldDepth=1;
      const bc=new T.OrthographicCamera(-9.5,9.5,6.935,-6.935,.1,200);bc.position.set(center.x+FIELD_CAMERA_X,FIELD_CAMERA_Y,center.z+FIELD_CAMERA_Z);bc.lookAt(center);bc.updateMatrixWorld(true);
      const ground=new T.Plane(new T.Vector3(0,1,0),0),ray=new T.Raycaster(),slots=[[],[]];
      for(const side of [0,1])for(const [x,y] of FIELD_SLOTS[side]){ray.setFromCamera(new T.Vector2(x/1000*2-1,1-y/730*2),bc);const p=new T.Vector3();ray.ray.intersectPlane(ground,p);slots[side].push(p);}
      zone.prepareBattle(center,bc,slots.flat());zone.fadeBattle?.(1);
      const ring=createFieldRing(scene,center);ringFade(ring,1);
      player.visible=true;player.position.copy(slots[0][0]);player.rotation.y=Math.PI/2+yaw;play('BattleIdle');
      npc.actor.visible=true;npc.actor.position.copy(slots[1][0]);npc.actor.rotation.y=-Math.PI/2+yaw;npc.play('BattleIdle');
      const extras=npc.id==='yelvin'?zone.rogues.filter(r=>r.id.startsWith('shadowling')).slice(0,3):[];
      zone.rogues.filter(r=>r!==npc&&!extras.includes(r)).forEach(r=>r.actor.visible=false);
      extras.forEach((r,i)=>{r.actor.visible=true;r.cone.visible=false;r.actor.position.copy(slots[1][i+1]);r.actor.rotation.y=-Math.PI/2+yaw;r.play('Idle');});
      // Use full-arena preview framing with a small margin; same camera angle and world slots.
      const w=view.clientWidth,h=view.clientHeight,fit=Math.min(w/1000,(h-82)/730)*.96,ox=(w-1000*fit)/2,oy=(h-82-730*fit)/2;
      camera.position.copy(bc.position);camera.quaternion.copy(bc.quaternion);camera.far=200;
      camera.left=-9.5-ox/fit*.019;camera.right=-9.5+(w-ox)/fit*.019;camera.top=6.935+oy/fit*.019;camera.bottom=6.935-(h-oy)/fit*.019;camera.updateProjectionMatrix();
      const distance=camera.position.distanceTo(center);scene.fog.near=distance+10;scene.fog.far=distance+45;
      previewBattle={ring,npc,extras};bossPanel.hidden=true;
      const replay=document.createElement('button');replay.textContent='Replay cutscene';replay.style.cssText='position:absolute;bottom:12px;left:50%;transform:translateX(-50%);z-index:7;';replay.onclick=()=>location.reload();view.append(replay);
      previewNotice.textContent=(npc.id==='fana'?'Fana':npc.id==='halaGhoul'?'Hala Ghoul':'Corrupt Yelvin')+' · Battlefield preview';previewNotice.hidden=false;
      // Render the new camera while black, then fade up onto the field.
      renderer.render(scene,camera);requestAnimationFrame(()=>requestAnimationFrame(()=>fade.classList.remove('black')));resolve(true);
     }
    }
   });bossScene=director;
  });
 }
 let last=performance.now();const vec=new T.Vector2();
 renderer.setAnimationLoop(now=>{if(encounter?.sent&&!encounter.returning&&!bossScene)return;const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;if(document.hidden&&!bossScene&&!encounter)return;
  if(bossScene){zone.tick(now/1000);for(const f of flickers)f(now/1000);bossScene.tick(dt);renderer.render(scene,camera);return;}
  if(previewBattle){zone.tick(now/1000);mixer.update(dt);if(previewBattle.npc.id!=='fana')previewBattle.npc.mixer.update(dt);for(const r of previewBattle.extras)r.mixer.update(dt);for(const f of flickers)f(now/1000);renderer.render(scene,camera);return;}
  vec.set((keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joy.x,(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+joy.y);if(vec.length()>1)vec.normalize();
  // WASD / joystick remain screen-relative under the fixed angled camera.
  const sx=vec.x,sz=vec.y,c=Math.cos(WORLD_CAMERA_YAW),s=Math.sin(WORLD_CAMERA_YAW);vec.set(sx*c+sz*s,-sx*s+sz*c);
  const moving=!encounter&&!cinematic&&!transitioning&&!parent.WizardryBossArrivalLocked?.()&&!parent.WizardryBossPromptOpen?.()&&!(partyBattle?.status==='active'&&['yelvin','halaGhoul','fana'].includes(partyBattle.rogue)&&!partyBattle.state)&&!el('info').open&&!el('daiDialog').open&&!settings.open&&!el('worldInventoryDialog')?.open&&!uiStory?.open&&!sideDialog.open&&!mapDialog.open&&vec.length()>.1;
  // Match translation to the authored in-place strides (walk 1.08s,
  // run .72s). Scale gait playback with actual movement, not input alone.
  const dancing=tickVictoryDance(dt,moving);
  const run=alwaysRun||keys.has('shift'),speed=run?3.85:1.02;
  let traveled=0;
  if(moving){const p=player.position,ox=p.x,oz=p.z,dx=vec.x*dt*speed,dz=vec.y*dt*speed;if(walkable(p.x+dx,p.z))p.x+=dx;if(walkable(p.x,p.z+dz))p.z+=dz;traveled=Math.hypot(p.x-ox,p.z-oz);p.y=groundY(p.x,p.z);const yaw=Math.atan2(vec.x,vec.y),delta=Math.atan2(Math.sin(yaw-player.rotation.y),Math.cos(yaw-player.rotation.y));player.rotation.y+=delta*Math.min(1,dt*15)}
  if(moving&&!transitioning&&now>=portalRetryAt){
   const p=player.position;releaseManorArrivalLocks(arrivalLocks,p.x,p.z);const next=routeCrossing(inside,p.x,p.z,vec.x,vec.y)||doorwayCrossing(inside,p.x,p.z,vec.x,vec.y,zone.points.filter(q=>!arrivalLocks.has(q)),zone.bounds);
   if(next)void switchZone(next);
  }
  el('skipCinematic').hidden=!(cinematic==='wake'||cinematic==='depart');
  // Crossing into the private room, not merely reaching the third floor, starts Fana’s dialogue.
  if(inside==='manorThird'&&player.position.z<-1.35&&Math.abs(player.position.x)<9.8)fanaOpening();else fanaVoteArmed=true;
  refreshSharedQuest();const walking=traveled>.0001;lastWalking=walking;lastRunning=run;updatePeers(dt);if(!dancing&&cinematic!=='rest')play(walking?(run?'Run':'Walk'):'Idle');if(action)action.setEffectiveTimeScale(walking?Math.max(.2,Math.min(run?1.95:1.15,traveled/Math.max(.0001,dt*speed)*(run?1.9:1))):1);mixer.update(cinematic==='rest'?0:dt);if(cinematic)cinematicTick(dt);else if(dai.root.visible){const reach=giftTime>0?Math.sin(Math.PI*(1-giftTime/1.45))*.75:0;dai.update(dt,player.position,daiTalking,false,false,reach);if(giftTime>0){giftTime=Math.max(0,giftTime-dt);if(!giftTime)giftProps.visible=false}}if(elora.root.visible)elora.update(dt);tickEscort(dt,run,walking,now);tickMerchant(dt);if(saloz.root.visible)saloz.update(dt);if(sheva.root.visible){sheva.update(dt);if(parent.WizardryReadShevaQuest?.()?.stage===1&&inside==='shevaHouse'&&!sideDialog.open&&!escortWas)curlSheva();}poseReunion();updateQuestMarkers(now);if(combatZone(inside)&&!encounter&&!transitioning)zone.update?.(dt,player.position,!!story&&now>safeUntil&&!parent.WizardryBossPromptOpen?.()&&!['active','vote'].includes(partyBattle?.status)&&!cinematic&&!modalOpen(),beginEncounter,now/1000,observed?.keys);updateObservedBattle(dt);tickWorldVitals(now);if(now-lastLocationTime>1000){lastLocationTime=now;saveWorldLocation();if(!inside&&!encounter&&!transitioning){if(zone.updateWorkshop?.(workshopState()))bindFlickers();}}zone.tick(now/1000);for(const flicker of flickers)flicker(now/1000);if(encounter)encounterTick(dt);else{updateCamera(dt);tickReturnCamera(dt)}
  near=null;let best=Infinity;if(!encounter&&!transitioning&&!cinematic)for(const q of worldPoints()){if(arrivalLocks.has(q)||(routeIds.has(q.id)||q.door)&&!((isManor(inside)||inside==='vertoPico'&&q.id==='amuletShop')&&q.door)||q.loot?.pending)continue;if(q.id==='elora'&&(player.position.z< -.43||Math.abs(player.position.x)>1.8))continue;const d=Math.hypot(player.position.x-q.x,player.position.z-q.z);if(d<q.r+.18&&d<best){near=q;best=d}}
  
  interact.disabled=!near;interact.hidden=!near;interact.textContent=near?(near.bed?'Rest':near.id==='partyEncounter'?'Join Battle':near.blocked?'Inspect':near.loot?'Collect '+near.label:['dai','elora'].includes(near.id)?'Talk':'Interact'):'Interact';hint.textContent=!encounter&&!cinematic&&now<toastUntil?toast:'';tickLootLabels(now);renderer.render(scene,camera);
 });el('loading').hidden=true;if(lorenzoPreview){zone.rogues.forEach(r=>{r.actor.visible=false;});player.rotation.y=Math.PI;merchantWindowScene();}else if(vertoPreview&&previewMerchantUnlocked){previewNotice.textContent=lorenzoInterior?'Lorenzo · Shop interior · v0.355.269':'Lorenzo · Door unlocked · v0.355.269';previewNotice.hidden=false;showMerchantPreviewActions();}else if(cutscenePreview){const npc=zone.rogues.find(r=>r.id===cutscenePreview);if(npc){npc.introShown=false;npc.defeated=false;npc.actor.visible=true;void startBossIntro(npc);}}if(!lorenzoPreview&&!intro&&!battlePreview&&(!inside||inside==='lokinTown'||inside==='vertoPico'))showTownBanner();
}catch(err){el('loading').textContent='3D Sanctuary could not load: '+err.message;console.error(err)}
