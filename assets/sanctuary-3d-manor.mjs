import * as T from 'three';
import {sceneClearer,insideField} from './sanctuary-3d-field.mjs?v=0.355.192';
import {createManorEnemy} from './manor-enemies.mjs?v=1';
import {configureWizardModel} from './wizard-3d-model.mjs?v=0.355.159';
import {FANA_LOOK,applyFanaModel} from './fana-3d.mjs?v=1';
export const MANOR_ZONES=['manorApproach','manorGround','manorSecond','manorThird'];
export function buildManor(asset,id,storageKey='wizardry.manor.test'){
 const root=new T.Group(),actors=new T.Group(),decor=new T.Group();root.add(decor,actors);
 const exterior=id==='manorApproach',ground=id==='manorGround',second=id==='manorSecond',third=id==='manorThird';
 const colliders=[],points=[],rogues=[],loot=[],flames=[],materials=new Map();
 const bounds=exterior?{x:19,z:24}:{x:11.8,z:13.8},spawn=exterior?[0,22]:ground?[0,12]:second?[0,-7]:[0,8];
 const mat=(c,e=0,i=0)=>{const k=c+','+e+','+i;if(!materials.has(k))materials.set(k,new T.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:i,flatShading:true,roughness:.87,side:T.DoubleSide}));return materials.get(k)};
 function mesh(p,g,c,x,y,z,e=0,i=0){const m=new T.Mesh(g,mat(c,e,i));m.position.set(x,y,z);p.add(m);return m}
 function b(w,h,d,x,y,z,c,block=false,p=decor){const m=mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z);if(block)colliders.push({x,z,w:w/2,d:d/2});return m}
 function cyl(r1,r2,h,x,y,z,c,p=decor,n=10){return mesh(p,new T.CylinderGeometry(r1,r2,h,n),c,x,y,z)}
 function rod(p,a,q,r,c){const A=new T.Vector3(...a),B=new T.Vector3(...q),v=B.clone().sub(A),o=mesh(p,new T.CylinderGeometry(r,r*.75,v.length(),5),c,0,0,0);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
 let seed=974;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const clear=(x,z)=>Math.abs(x)<bounds.x-.35&&Math.abs(z)<bounds.z-.35&&!colliders.some(c=>Math.abs(x-c.x)<c.w+.32&&Math.abs(z-c.z)<c.d+.32);
 const lamp=(x,y,z,p=decor)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);for(const [i,c] of [[0,0xff6d1c],[1,0xffd35a]]){const m=mesh(g,new T.ConeGeometry(i?.11:.18,i?.45:.65,5),c,0,.25+i*.02,0,0xff5900,1.2);m.rotation.z=i?.15:-.12;}flames.push(g);return g};
 function tree(x,z,s,burning){const g=new T.Group();g.position.set(x,0,z);decor.add(g);rod(g,[0,0,0],[.13*s,2.8*s,.1],.19*s,0x39302d);for(const side of [-1,1]){rod(g,[.05,1.3*s,0],[side*.9*s,2.2*s,.1],.09*s,0x45352e);rod(g,[side*.45*s,1.8*s,0],[side*.7*s,2.75*s,-.2],.045*s,0x45352e);}if(burning){for(const [a,y,d] of [[0,.3,0],[.05,1.5,0],[.25,2.2,.02]]){const f=lamp(a,y*s,d,g);f.scale.setScalar(s*1.4)}}colliders.push({x,z,w:.43*s,d:.43*s});}
 function arch(x,y,z,w,h,c){b(.23,h,.30,x-w/2,y+h/2,z,c);b(.23,h,.30,x+w/2,y+h/2,z,c);for(let i=0;i<9;i++){const a=i*Math.PI/8;const o=b(w*.23,.32,.32,x+Math.cos(a)*w/2,y+h+Math.sin(a)*w/2,z,c);o.rotation.z=a+Math.PI/2;}}
 if(exterior){
  b(70,.16,77,0,-.10,-4,0x393b36);b(4.8,.04,39,0,.01,5,0x79634b);for(let i=0;i<180;i++){const x=(rand()-.5)*36,z=rand()*43-19;if(Math.abs(x)<3.2||z<-9&&Math.abs(x)<13)continue;if(i%3===0){const m=mesh(decor,new T.DodecahedronGeometry(.25+rand()*.5,0),0x4b3c36,x,.15,z);m.scale.y=.35;}else if(i%4===0)tree(x,z,.8+rand()*.7,rand()<.35);else b(.15+rand()*.5,.02,.18+rand()*.5,x,.025,z,0x564137);}
  // Three readable storeys, masonry courses, tall windows, mansard roof and towers.
  b(22,12.3,12,0,6.15,-16,0x665653,true);for(let floor=0;floor<3;floor++){const y=1.8+floor*4; b(22.6,.22,12.6,0,floor*4+.18,-16,0x9a8170);for(const x of [-8,-4,4,8]){b(1.6,2.35,.13,x,y,-9.93,0x28282c);arch(x,y-.9,-9.8,1.6,1.7,0x9c8066);b(.10,2.3,.18,x,y,-9.73,0x866953);b(1.55,.11,.18,x,y,-9.73,0x866953);b(1.38,1.7,.07,x,y-.05,-9.69,floor===2?0x884a2c:0x564b49);}
   for(let i=0;i<27;i++)b(.72,.16,.10,-10.5+i*.8,floor*4+.62+(i%3)*.48,-9.94,0x75635c);
  }
  for(const sign of [-1,1]){b(3.9,13.1,4.5,sign*10,6.55,-10.4,0x574945);const roof=mesh(decor,new T.ConeGeometry(3.15,4.5,4),0x322b36,sign*10,15.1,-10.4);roof.rotation.y=Math.PI/4;for(let j=0;j<3;j++){b(1,1.7,.13,sign*10,2+j*4,-8.08,0x403038);}}
  const roof=mesh(decor,new T.CylinderGeometry(5,12.5,3.5,4),0x332b34,0,13.85,-16);roof.rotation.y=Math.PI/4;roof.scale.z=.64;
  b(3.2,3.1,.22,0,1.55,-9.79,0x35272b);arch(0,0,-9.55,3.3,2.35,0xa28b72);b(.14,3,.28,0,1.5,-9.45,0x795b42);for(const x of [-2.6,2.6]){b(.33,1.0,.45,x,1.7,-9.5,0x725a43);lamp(x,2.2,-9.2);}
  for(let i=0;i<4;i++)b(4.9,.12,1.1,0,.06,-8.7+i*.7,0x8b8174);
  points.push({id:'manorGround',label:'Enter Fana’s Manor',x:0,z:-8.4,r:1.5,door:true},{id:'manorRoadReturn',label:'Return to Withered Woods',x:0,z:23,r:1.5,door:true});
 }else{
  b(25,.17,29,0,-.09,0,0x544340);for(let x=-11;x<=11;x++)for(let z=-13;z<=13;z++)b(.97,.035,.97,x,.012,z,(x+z)%2?0x61514b:0x76645a);
  b(7,.05,19,0,.045,1,0x67313a);b(.15,.055,19,-3.4,.05,1,0xa1804d);b(.15,.055,19,3.4,.05,1,0xa1804d);
  b(25,3.7,.26,0,1.85,-14,0x493b43);b(.26,3.7,28,-12.4,1.85,0,0x493b43);b(.26,2.8,28,12.4,1.4,0,0x493b43);b(10,.6,.25,-7, .3,14,0x493b43);b(10,.6,.25,7,.3,14,0x493b43);
  for(const x of [-10,-5,0,5,10]){b(.26,3.7,.42,x,1.85,-13.6,0x8a6a53);b(2.8,1.7,.12,x,2,-13.45,0x653742);arch(x,1.05,-13.3,2.8,1.5,0x98744f);if(x!==0){b(.18,1.2,.25,x,1.25,-13.05,0x906749);lamp(x,2,-12.95);}}
  for(const sign of [-1,1]){for(const z of [-10,-5,3,9]){b(.42,3.4,.42,sign*11.7,1.7,z,0x987d62);b(.8,.2,.8,sign*11.7,.15,z,0x716352);b(.8,.2,.8,sign*11.7,3.35,z,0x987d62);}}
  function bookcase(x,z){b(2.5,2.65,.64,x,1.32,z,0x54372e,true);for(let j=0;j<4;j++){b(2.55,.12,.72,x,.24+j*.65,z,0x90674a);for(let i=0;i<9;i++)b(.18,.38+rand()*.15,.36,x-1+i*.24,.50+j*.65,z+.21,[0x6e333e,0x3f5164,0x937348,0x514335][i%4]);}}
  function table(x,z){b(2.8,.19,1.65,x,1.0,z,0x76513b,true);for(const a of [-1.15,1.15])for(const d of [-.65,.65])b(.16,.92,.16,x+a,.47,z+d,0x4a342d);for(const a of [-.8,.8]){cyl(.09,.12,.3,x+a,1.25,z,0xe0c18c);lamp(x+a,1.45,z);}}
  if(ground){
   // Mirrored parenthesis stairs, rising from both sides toward the upper landing.
   for(const sign of [-1,1]){for(let i=0;i<15;i++){const t=i/14,x=sign*(3.0+3.5*Math.sin(Math.PI*t)),z=-1.3-8.2*t,y=.14+i*.19;const step=b(2.45,.22, .95,x,y,z,0x92816d);step.rotation.y=sign*Math.atan2(3.5*Math.PI*Math.cos(Math.PI*t),8.2);if(i%2===0){const railX=x+sign*1.15;b(.11,.9,.11,railX,y+.55,z,0x9f7950);if(i>0){const p=i-2,u=p/14;rod(decor,[sign*(4.15+3.5*Math.sin(Math.PI*u)),.14+p*.19+1,z+8.2*(t-u)],[railX,y+1,z],.065,0x805738)}}}points.push({id:'manorSecond',label:'Ascend curved staircase',x:sign*3,z:-2,r:1.25,door:true});}
   b(8,.25,2.8,0,2.85,-10.4,0x8e7661);table(-7.8,6);table(7.8,6);bookcase(-8,-11.5);bookcase(8,-11.5);points.push({id:'manorExit',label:'Leave manor',x:0,z:13,r:1.2,door:true});
  }else if(second){for(const x of [-8,-4,4,8])bookcase(x,-11.5);table(-7,3);table(7,3);b(5,.20,3,0,.12,-8,0x947c64);points.push({id:'manorGroundReturn',label:'Descend stairs',x:0,z:-8,r:1.3,door:true});
   // Actual wooden ladder, with two rails and evenly spaced rungs.
   for(const x of [-.53,.53])b(.14,3.8,.16,x,1.9,10.8,0x9c754d);for(let i=0;i<10;i++)b(1.18,.12,.17,0,.25+i*.35,10.8,0x9c754d);b(2.3,.18,1.3,0,3.77,10.85,0x514136);points.push({id:'manorThird',label:'Climb ladder',x:0,z:10,r:1.3,door:true});
  }else{bookcase(-8,-11.5);bookcase(8,-11.5);table(-7,1);table(7,1);b(5,.25,4,0,.15,-8,0x85715e);b(2.5,.25,1.5,0,.35,-8,0x4f3440);b(2.3,1.8,.3,0,1.25,-8.65,0x65343d);points.push({id:'manorSecondReturn',label:'Climb down ladder',x:0,z:10,r:1.3,door:true});
   const rig=asset.scene.clone(true),mats=new Map();rig.traverse(n=>{if(n.isMesh){const cp=m=>{if(!mats.has(m))mats.set(m,m.clone());return mats.get(m)};n.material=Array.isArray(n.material)?n.material.map(cp):cp(n.material)}});const fields=Object.fromEntries(Object.entries(FANA_LOOK).map(([k,value])=>[k,{value}]));for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:true};const cfg=configureWizardModel(T,{scene:rig},k=>fields[k]||(fields[k]={}));for(const f of Object.values(fields))f.oninput?.();const fana=applyFanaModel(T,rig,cfg.staffNode);rig.position.set(0,0,-5.4);actors.add(rig);const mixer=new T.AnimationMixer(rig);mixer.clipAction(T.AnimationClip.findByName(asset.animations,'Idle')).play();root.userData.fana={fana,mixer};points.push({id:'fana',label:'Fana',x:0,z:-5.4,r:1.8});
  }
 }
 const uniforms={center:{value:new T.Vector2()},fade:{value:0}},clearer=sceneClearer(root,uniforms,loot);
 const anchors=exterior?[[-2.5,16],[3.2,7],[-3.5,-2]]:ground?[[-7,8],[7,8],[0,2]]:second?[[-4,5],[4,-2],[0,4]]:[[-6,6],[6,6]];
 for(const [i,anchor] of anchors.entries()){const variant=exterior?'magmaGolem':'lightningSpirit',eid=(exterior?'magma':ground?'spiritG':second?'spiritS':'spiritT')+i,model=createManorEnemy(T,variant),actor=new T.Group();actor.add(model.root);actors.add(actor);actor.position.set(anchor[0],0,anchor[1]);const cone=new T.Mesh(new T.CircleGeometry(4,24,Math.PI/2-.55,1.1),new T.MeshBasicMaterial({color:exterior?0xff7b34:0x63b9ff,transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false}));cone.rotation.x=Math.PI/2;cone.position.y=.09;actor.add(cone);let kind='Idle',time=0,ready=0;try{ready=Number(localStorage.getItem(storageKey+'.'+eid))||0}catch{}rogues.push({id:eid,actor,rig:model.root,model,cone,look:{variant,level:(exterior?4:2)+i%3},anchor,ready,goal:null,wait:0,play(k){if(k!==kind){kind=k;time=0}},mixer:{update(dt){time+=dt;model.pose(kind,time)},stopAllAction(){}}});}
 function patrol(r,dt){r.wait-=dt;if(!r.goal||r.wait<0){const x=r.anchor[0]+(rand()-.5)*5,z=r.anchor[1]+(rand()-.5)*5;r.goal=clear(x,z)?[x,z]:r.anchor;r.wait=2+rand()*4}const p=r.actor.position,dx=r.goal[0]-p.x,dz=r.goal[1]-p.z,d=Math.hypot(dx,dz);let moving=false;if(d>.12){const q=Math.min(d,dt*(exterior?.65:1.15)),x=p.x+dx/d*q,z=p.z+dz/d*q;if(clear(x,z)){p.x=x;p.z=z;r.actor.rotation.y=Math.atan2(dx,dz);moving=true}else r.goal=null}r.play(moving?'Walk':'Idle');r.mixer.update(dt);}
 function update(dt,p,allow,detect){for(const r of rogues){r.actor.visible=Date.now()>=r.ready;r.cone.visible=true;if(!r.actor.visible)continue;patrol(r,dt);const dx=p.x-r.actor.position.x,dz=p.z-r.actor.position.z,d=Math.hypot(dx,dz);if(allow&&d<4&&(d<.75||(dx*Math.sin(r.actor.rotation.y)+dz*Math.cos(r.actor.rotation.y))/Math.max(.01,d)>.85)){detect(r);return}}}
 function restore(rogue,won,joined=new Set([rogue.id])){clearer.finish();for(const r of rogues){if(joined.has(r.id)){r.actor.position.set(r.anchor[0],0,r.anchor[1]);r.goal=null;if(won){r.ready=Date.now()+60000;try{localStorage.setItem(storageKey+'.'+r.id,String(r.ready))}catch{}}}r.actor.visible=Date.now()>=r.ready;r.cone.visible=true}}
 let last=0;return {root,actors,colliders,points,rogues,loot,bounds,spawn,title:exterior?'Fana’s Manor · Scorched Approach':ground?'Fana’s Manor · Entrance Hall':second?'Fana’s Manor · Second Floor':'Fana’s Manor · Third Floor',walkBounds:(x,z)=>Math.abs(x)<=bounds.x&&Math.abs(z)<=bounds.z,tick(t){for(const [i,f] of flames.entries())f.scale.y=1+.22*Math.sin(t*8+i*1.7);const q=root.userData.fana;if(q){q.mixer.update(Math.min(.05,Math.max(0,t-last)));q.fana.update(t)}last=t},update,fieldPatrol(dt,center,joined,admit){for(const r of rogues){r.cone.visible=false;r.actor.visible=Date.now()>=r.ready&&!joined.has(r.id);if(r.actor.visible){patrol(r,dt);if(insideField(r.actor.position.x,r.actor.position.z,center)&&admit(r))r.actor.visible=false}}},prepareBattle(center,camera,slots){clearer.begin(center,camera,slots)},fadeBattle(v){clearer.fade(v)},restoreBattle:restore,beginSpectate(c){clearer.begin(c);clearer.fade(1)},endSpectate(keys,won){restore(rogues[0],won,keys)},dispose(){clearer.finish();root.userData.fana?.mixer.stopAllAction();for(const m of materials.values())m.dispose()}};
}
