import * as T from 'three';
import {configureWizardModel} from './wizard-3d-model.mjs?v=0.355.135';
// A fixed portrait-matched character, independent of randomized player looks.
export const DAI_DIALOGUE=[
 'Welcome to Lupen Sanctuary. I am Dai-diara, the leader of this refuge.',
 'Another survivor… I can scarcely believe it. We thought no one else had survived beyond our sanctuary’s walls. You must have endured much to reach us.',
 'You are safe here. Rest, gather your strength, and know that you are not alone. There is still hope for Lupen.',
 'We have lost all communication with Lokin Sanctuary, to the west. No word has reached us, and I fear something terrible has happened.',
 'When you are ready, speak with Saloz. The journey must be made on foot until Lokin’s teleportation shrine is restored. Find out what happened, and return to me with what you discover.'
];
export function createDaiDiara(asset){
 const rig=asset.scene.clone(true),materials=new Map();
 rig.traverse(n=>{if(n.isMesh){const clone=m=>{if(!materials.has(m))materials.set(m,m.clone());return materials.get(m)};n.material=Array.isArray(n.material)?n.material.map(clone):clone(n.material);}});
 const fields={};for(const [k,v] of Object.entries({robe:'#244b55',trim:'#d9ac58',crystal:'#956ac1',boots:'#302b40',staffColor:'#5e4660',sculptColor:'#d9ac58',skin:'#e0b18b',hairColor:'#9288a5',beardColor:'#4c3e43',hairStyle:'Long',beardStyle:'None',hatStyle:'None',staffSculpt:'none'}))fields[k]={value:v};
 for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:true};
 const cfg=configureWizardModel(T,{scene:rig},k=>fields[k]||(fields[k]={}));for(const f of Object.values(fields))f.oninput?.();if(cfg.staffNode)cfg.staffNode.visible=false;
 const find=n=>rig.getObjectByName(n.replace(/ /g,'_'))||rig.getObjectByName(n);
 const head=find('Head'),spine=find('Spine'),pelvis=find('Pelvis');
 if(!head||!spine||!pelvis)throw Error('Dai-diara rig anchors missing');
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.82,flatShading:true,side:T.DoubleSide});
 const gold=mat(0xd5aa57),bright=mat(0xf0cb83),violet=mat(0x4f416a),navy=mat(0x273745),teal=mat(0x24545a),dark=mat(0x43374f),silver=mat(0xaaa1bb),silverDark=mat(0x827991),silverLight=mat(0xc2b6cc),gem=mat(0x9861b3),lip=mat(0x995a55);
 function add(p,g,m,x=0,y=0,z=0){const n=new T.Mesh(g,m);n.position.set(x,y,z);p.add(n);return n}
 function box(p,w,h,d,m,x,y,z){return add(p,new T.BoxGeometry(w,h,d),m,x,y,z)}
 function jewel(p,x,y,z,s){const n=add(p,new T.OctahedronGeometry(s),gem,x,y,z);n.scale.set(.75,1.25,.48);return n}
 function rod(p,a,b,r,m){const v=new T.Vector3(...b).sub(new T.Vector3(...a));const n=add(p,new T.CylinderGeometry(r,r,v.length(),5),m);n.position.copy(new T.Vector3(...a).lerp(new T.Vector3(...b),.5));n.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return n}
 function ribbon(p,centers,widths,depth,m){const verts=[],indices=[];for(let i=0;i<centers.length;i++){const [x,y,z]=centers[i],w=widths[i];verts.push(x-w,y,z,x,y,z+depth,x+w,y,z,x,y,z-depth)}for(let i=0;i<centers.length-1;i++)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4,c=a+4,d=b+4;indices.push(a,c,b,b,c,d)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();return add(p,g,m)}
 // Soften the lower jaw and narrow the nose slightly, retaining the rig.
 const face=find('Face');if(face?.isMesh){const g=face.geometry.clone(),p=g.getAttribute('position');for(let i=0;i<p.count;i++){const y=p.getY(i),f=T.MathUtils.smoothstep(y,-.055,.17);p.setX(i,p.getX(i)*(.83+.17*f))}g.computeVertexNormals();g.computeBoundingSphere();face.geometry=g;}
 const nose=find('Nose');if(nose)nose.scale.set(.78,1,.82);
 // Small mouth and dark upper lashes set into the face.
 const mouth=ribbon(head,[[-.045,.065,.172],[0,.058,.186],[.045,.067,.172]],[.006,.007,.006],.004,lip);
 mouth.rotation.z=.035;
 for(const s of [-1,1])rod(head,[s*.054,.181,.201],[s*.100,.185,.186],.006,dark);
 // Portrait's swept silver hair: thick faceted S-shaped locks, deliberately
 // asymmetric, with contrasting strands. Back silhouette uses long hair.
 for(const n of [...head.children])if(n.name.startsWith('Hair_Long'))n.traverse(o=>{if(o.isMesh&&/Fringe|SideLock/.test(o.name))o.visible=false;});
 const locks=[
 [[-.02,.37,.13],[-.12,.32,.22],[-.205,.24,.20],[-.24,.07,.17],[-.19,-.10,.21],[-.26,-.27,.19],[-.23,-.44,.13]],
 [[-.07,.38,.10],[-.20,.31,.15],[-.26,.17,.12],[-.29,-.02,.11],[-.26,-.19,.16],[-.32,-.35,.11],[-.28,-.52,.07]],
 [[.035,.37,.13],[.13,.31,.19],[.22,.24,.15],[.25,.07,.12],[.23,-.09,.12],[.28,-.24,.08],[.23,-.42,.04]]
 ];
 locks.forEach((l,i)=>ribbon(head,l,[.052,.059,.062,.060,.048,.037,.008],.038,[silverLight,silverDark,silver][i]));
 // Narrow, high, asymmetric dark headdress, no wide wizard brim.
 const hat=new T.Group();head.add(hat);hat.rotation.z=.13;
 const rings=[[.0,.345,-.04,.205,.176],[.0,.45,-.055,.177,.150],[-.035,.55,-.09,.12,.105],[-.085,.64,-.15,.032,.033]];
 const verts=[],idx=[];for(const [x,y,z,rx,rz] of rings)for(let i=0;i<8;i++){const a=i*Math.PI/4;verts.push(x+Math.cos(a)*rx,y,z+Math.sin(a)*rz)}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<8;i++){const a=j*8+i,b=j*8+(i+1)%8;idx.push(a,a+8,b,b,a+8,b+8)}const hg=new T.BufferGeometry();hg.setAttribute('position',new T.Float32BufferAttribute(verts,3));hg.setIndex(idx);hg.computeVertexNormals();add(hat,hg,navy);
 for(let i=0;i<8;i++){const a=i*Math.PI/4,b=(i+1)*Math.PI/4;rod(hat,[Math.cos(a)*.207,.348,Math.sin(a)*.179-.04],[Math.cos(b)*.207,.348,Math.sin(b)*.179-.04],.012,gold)}
 rod(hat,[-.19,.40,.04],[-.13,.53,.10],.012,gold);rod(hat,[-.13,.53,.10],[-.08,.43,.12],.012,gold);rod(hat,[-.08,.43,.12],[.06,.51,.10],.012,gold);
 jewel(hat,.075,.40,.137,.046);
 // Pendant earrings visible below each ear, independent of the hairstyle.
 for(const s of [-1,1]){const e=add(head,new T.TorusGeometry(.042,.009,5,10),gold,s*.224,.092,.052);e.scale.set(.65,1.12,1);rod(head,[s*.224,.07,.052],[s*.224,.01,.057],.008,gold);jewel(head,s*.224,-.009,.060,.040)}
 // Rich violet sleeves and cape over dark teal robes, golden border.
 rig.traverse(n=>{if(!n.isMesh)return;if(/Cape$|sleeve/i.test(n.name)&&!/trim|cuff|connector/i.test(n.name))n.material=violet;if(/Mantle$/.test(n.name))n.material=teal;});
 const shoulders=[[-1,-.29],[1,.29]];
 for(const [s,x] of shoulders){
  const v=[x*.5,.46,.13,x+s*.13,.40,.13,x+s*.16,.32,.07,x*.54,.29,.17,x*.48,.39,-.15,x+s*.12,.36,-.12];const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex([0,1,3,1,2,3,0,4,1,1,4,5,1,5,2]);geo.computeVertexNormals();add(spine,geo,violet);
  rod(spine,[x*.54,.29,.18],[x+s*.16,.32,.075],.015,gold);rod(spine,[x+s*.16,.32,.075],[x+s*.12,.36,-.12],.014,gold);
 }
 // Diagonal gold-bordered sash and star-shaped insignia from the portrait.
 ribbon(spine,[[-.22,.43,.19],[-.08,.32,.235],[.09,.21,.23],[.23,.10,.17]],[.046,.051,.052,.041],.018,gold);
 ribbon(spine,[[-.22,.43,.202],[-.08,.32,.249],[.09,.21,.244],[.23,.10,.183]],[.031,.035,.035,.027],.012,teal);
 const brooch=new T.Group();brooch.position.set(.16,.34,.25);spine.add(brooch);add(brooch,new T.TorusGeometry(.068,.012,5,12),gold);
 for(let i=0;i<4;i++){const a=i*Math.PI/2;rod(brooch,[0,0,.015],[Math.sin(a)*.085,Math.cos(a)*.085,.015],.010,bright)}jewel(brooch,0,0,.025,.032);
 const clasp=add(pelvis,new T.OctahedronGeometry(.084),gold,0,.105,.253);clasp.scale.set(.85,1.2,.4);jewel(pelvis,0,.105,.294,.052);
 for(const s of [-1,1]){rod(pelvis,[s*.02,.09,.246],[s*.15,-.18,.265],.015,gold);rod(pelvis,[s*.15,-.18,.265],[s*.24,-.49,.26],.012,gold);}
 const root=new T.Group();root.name='Dai-diara';root.add(rig);root.scale.setScalar(.98);
 const mixer=new T.AnimationMixer(rig);let current=null,clipName='';function play(name){if(name===clipName)return;const next=mixer.clipAction(T.AnimationClip.findByName(asset.animations,name));next.reset().setEffectiveWeight(1).play();if(current)current.crossFadeTo(next,.13,false);current=next;clipName=name;}play('Idle');
 // Keep the untouched mixer pose separately. Three's PropertyMixer can
 // skip writing constant tracks, so multiplying the live joint every frame
 // would accumulate rotation even though the animation time advances.
 const arm=find('Shoulder_1'),elbow=find('Elbow_1');let gesture=0,phase=0,reachWeight=0;
 const armBase=arm?.quaternion.clone(),elbowBase=elbow?.quaternion.clone();
 const offset=new T.Quaternion(),angles=new T.Euler();
 const hand=find('Hand_1');return {root,hand,update(dt,player,talking,walking=false,scripted=false,reach=0,walkRate=1){
  // Restore BEFORE updating or switching clips, then capture the new clean pose.
  if(arm)arm.quaternion.copy(armBase);if(elbow)elbow.quaternion.copy(elbowBase);
  play(walking?'Walk':'Idle');current.setEffectiveTimeScale(walking?walkRate:1);mixer.update(dt);
  if(arm)armBase.copy(arm.quaternion);if(elbow)elbowBase.copy(elbow.quaternion);
  phase+=dt;const blend=1-Math.exp(-Math.max(0,dt)*9);
  gesture=T.MathUtils.lerp(gesture,talking&&!walking?1:0,blend);
  reachWeight=T.MathUtils.lerp(reachWeight,walking?0:T.MathUtils.clamp(reach,0,1),blend);
  const yaw=Math.atan2(player.x-root.position.x,player.z-root.position.z),delta=Math.atan2(Math.sin(yaw-root.rotation.y),Math.cos(yaw-root.rotation.y));if(!scripted&&(talking||Math.hypot(player.x-root.position.x,player.z-root.position.z)<2.2))root.rotation.y+=delta*Math.min(1,dt*6);
  // Small shoulder lift and elbow bend, bounded relative to each clean pose.
  // Reach takes priority over talking so the two gestures cannot overextend.
  const talk=gesture*(1-reachWeight),r=reachWeight;
  if(arm)arm.quaternion.copy(armBase).multiply(offset.setFromEuler(angles.set(-.19*talk-.56*r,0,.12*talk+.10*r))).normalize();
  if(elbow)elbow.quaternion.copy(elbowBase).multiply(offset.setFromEuler(angles.set(-(.34+.065*Math.sin(phase*2))*talk-.43*r,0,0))).normalize();
 }};
}
