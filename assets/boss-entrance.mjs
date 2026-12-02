// In-engine boss entrances. Shared by story and standalone previews.
export const BOSS_INTRO_LINES={
 fana:["Lupen's days are numbered... It'll be the greatest fall in history and it won't be because of me...","If you're here to ask for help forget it.","...","You won't leave? Then I'll have to make you!"],
 yelvin:["You shouldn't have come... Grelus is hunting us down... Lupen Sanctuary will be next...","Aghh! AHHH! Run before it's too late!...","...","It's too late, there's no escaping now..."],
 halaGhoul:["That door hasn’t been opened in over 50 years!","Stay out!"]
};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v)};
// Hala uses her procedural ghost rig rather than the humanoid GLTF skeleton.
function createHalaEntrance(T,{npc,camera,player,aspect,onLine,onFade,onDone,preview}){
 const actor=npc.actor,model=npc.model,lines=BOSS_INTRO_LINES.halaGhoul;
 const originalYaw=actor.rotation.y,playerWas=player.visible,originalZoom=camera.zoom;
 let total=0,time=0,line=-1,ending=false,fadeTime=0,finished=false;
 actor.rotation.y=0;player.visible=false;
 function shot(){
  // Her face points along local +Z; keep both eyes centered during her idle hover.
  model?.pose('Idle',total);
  actor.updateWorldMatrix(true,true);
  const face=actor.localToWorld(new T.Vector3(0,2.21+.08*Math.sin(total*2.1),.19));
  const final=line===1,zoom=final?ease(time/.24):0,a=Math.max(.35,aspect());
  const half=Math.max(1.48-1.07*zoom,(.85-.52*zoom)/a);
  const shake=final&&!ending?.095*ease(time/.075)*Math.max(0,1-(time-.12)/.75):0;
  camera.position.copy(face).add(new T.Vector3(.045+Math.sin(time*71)*shake,.015+Math.cos(time*89)*shake*.7,3.3-.85*zoom));
  camera.lookAt(face.x+Math.sin(time*71)*shake*.72,face.y-.34*(1-zoom)+Math.cos(time*89)*shake*.5,face.z);if(shake)camera.rotateZ(Math.sin(time*57)*shake*.5);
  camera.left=-half*a;camera.right=half*a;camera.top=half;camera.bottom=-half;camera.zoom=1;camera.updateProjectionMatrix();
 }
 function finish(){if(finished)return;finished=true;actor.rotation.y=originalYaw;player.visible=playerWas;camera.zoom=originalZoom;camera.updateProjectionMatrix();onDone();}
 function next(){if(finished||ending||line!==0||time<.7)return;line=1;time=0;onLine(lines[1],1,true);}
 function tick(dt){if(finished)return;total+=dt;time+=dt;
  if(line<0&&total>=.35){line=0;time=0;onLine(lines[0],0,false);}
  if(preview&&line===0&&time>=3.8)next();
  if(line===1&&time>=1.4&&!ending){ending=true;fadeTime=0;onFade();}
  shot();if(ending&&(fadeTime+=dt)>=.55)finish();
 }
 function stop(){finished=true;actor.rotation.y=originalYaw;player.visible=playerWas;camera.zoom=originalZoom;camera.updateProjectionMatrix();}
 shot();return {tick,next,stop,get finished(){return finished}};
}
export function createBossEntrance(T,{id,npc,camera,player,aspect,onLine,onFade,onDone,preview=false}){
 if(id==='halaGhoul')return createHalaEntrance(T,{npc,camera,player,aspect,onLine,onFade,onDone,preview});
 const isFana=id==='fana',rig=npc.rig,actor=npc.actor,lines=BOSS_INTRO_LINES[id];
 // GLTF names are "Hand -1" / "Hand 1", not Wrist. GLTFLoader sanitizes spaces.
 const normalize=s=>s.toLowerCase().replace(/[^a-z0-9-]/g,'');
 const byName=new Map();rig.traverse(n=>byName.set(normalize(n.name),n));
 const find=name=>byName.get(normalize(name.replace(/^Wrist/,'Hand')))||byName.get(normalize(name));
 const names=['Pelvis','Spine','Head',...[-1,1].flatMap(s=>['Hip','Knee','Ankle','Shoulder','Elbow','Wrist'].map(n=>n+'_'+s))];
 const bones=new Map(names.map(n=>[n,find(n)]).filter(([,b])=>b));
 npc.play('Idle');npc.mixer.update(0);
 const baseline=new Map([...bones.values()].map(b=>[b,{p:b.position.clone(),q:b.quaternion.clone()}]));
 const origin=actor.position.clone(),originalYaw=actor.rotation.y,staff=find('Staff_attachment'),staffWas=staff?.visible;
 const cameraStart=camera.position.clone(),cameraQ=camera.quaternion.clone(),frustum=[camera.left,camera.right,camera.top,camera.bottom],originalZoom=camera.zoom;
 const playerWas=player.visible;
 actor.rotation.y=isFana?Math.PI:0;
 if(!isFana&&staff)staff.visible=false;
 // Play in a separate overlay with camera controls disabled; no second renderer.
 let line=-1,time=0,total=0,ending=false,endingTime=0,finished=false,fadeSent=false;
 const head=bones.get('Head'),pelvis=bones.get('Pelvis'),spine=bones.get('Spine');
 const angle=(n,x=0,y=0,z=0)=>{const b=bones.get(n);if(b)b.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'XYZ')))};
 function restorePose(){for(const [b,s] of baseline){b.position.copy(s.p);b.quaternion.copy(s.q)}}
 function aimArm(s,target,amount){
  const shoulder=bones.get('Shoulder_'+s),elbow=bones.get('Elbow_'+s),wrist=bones.get('Wrist_'+s);if(!shoulder||!elbow||!wrist||!shoulder.parent)return;
  rig.updateWorldMatrix(true,true);const A=shoulder.position.clone(),B=shoulder.parent.worldToLocal(target.clone()),delta=B.sub(A),dir=delta.clone().normalize(),l1=elbow.position.length(),l2=wrist.position.length(),d=clamp(delta.length(),.025,l1+l2-.006);
  const a=(l1*l1+d*d-l2*l2)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a));
  const outward=new T.Vector3(s*.9,-.3,.2);outward.addScaledVector(dir,-outward.dot(dir));if(outward.lengthSq()<.001)outward.set(0,0,1);outward.normalize();
  const joint=dir.clone().multiplyScalar(a).addScaledVector(outward,h);
  const q1=new T.Quaternion().setFromUnitVectors(elbow.position.clone().normalize(),joint.clone().normalize());
  const q2=new T.Quaternion().setFromUnitVectors(wrist.position.clone().normalize(),dir.clone().multiplyScalar(d).sub(joint).normalize().applyQuaternion(q1.clone().invert()));
  shoulder.quaternion.slerp(q1,amount);elbow.quaternion.slerp(q2,amount);
 }
 function pose(){
  restorePose();actor.position.copy(origin);actor.rotation.y=isFana?Math.PI*(1-ease(line<1?0:line===1?time/.78:1)):0;
  if(isFana){
   angle('Spine',.025*Math.sin(total*3),line===3?-.12*ease(time/.3):0);angle('Head',0,line===1?.10*Math.sin(Math.PI*ease(time/.8)):0);
   if(line===3){const wind=ease(time/.17),up=ease((time-.17)/.23),k=wind;rig.updateWorldMatrix(true,true);
    // Free hand rises above shoulder level, staff arm sweeps outward with it.
    for(const s of [-1,1]){const shoulder=bones.get('Shoulder_'+s);if(!shoulder)continue;
     const offset=new T.Vector3(s*(s===1?.25:.33),s===1?-.08+.46*up:-.12+.34*up,.12+.07*up);
     const target=shoulder.parent.localToWorld(shoulder.position.clone().add(offset));aimArm(s,target,k);
     angle('Wrist_'+s,-.15*k,0,s*.18*k);
    }
    angle('Spine',-.12*up,0,-.055*up);angle('Head',-.09*up);
   }
  }else{
   const reveal=line===3?ease(time/.62):0,stand=ending?ease((endingTime-.32)/.34):0,kneel=1-stand;
   if(pelvis)pelvis.position.y=baseline.get(pelvis).p.y-.44*kneel;
   // Knees on the stone floor, shins folded behind him.
   for(const s of [-1,1]){const hip=bones.get('Hip_'+s),knee=bones.get('Knee_'+s),ankle=bones.get('Ankle_'+s);
    if(hip)hip.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(-.10,0,s*.14)),kneel);
    if(knee)knee.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(1.47,0,0)),kneel);
    if(ankle)ankle.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(-.35,0,0)),kneel);
   }
   angle('Spine',(.38-.32*reveal)*kneel,Math.sin(total*8)*.035*(1-reveal),Math.sin(total*11)*.035*(1-reveal));
   angle('Head',(.48-.66*reveal)*kneel,Math.sin(total*9)*.19*(1-reveal),Math.sin(total*6)*.06*(1-reveal));
   rig.updateWorldMatrix(true,true);
   if(head)for(const s of [-1,1]){
    // Hands cover both sides of the face until the final line reveals it.
    const cover=head.localToWorld(new T.Vector3(s*.075,.060,.244));
    const lower=head.localToWorld(new T.Vector3(s*.37,-.40,.08));
    aimArm(s,cover.lerp(lower,reveal),kneel);
    // The fingers point upward along the face, palms turned toward the cheeks.
    const hand=bones.get('Wrist_'+s);if(hand?.parent){
     rig.updateWorldMatrix(true,true);
     const headQ=head.getWorldQuaternion(new T.Quaternion());
     const handQ=headQ.multiply(new T.Quaternion().setFromEuler(new T.Euler(0,0,s*Math.PI*.94)));
     const local=hand.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(handQ);
     hand.quaternion.slerp(local,(1-reveal)*kneel);
    }
   }
  }
  rig.updateWorldMatrix(true,true);
 }
 function shot(){
  const a=aspect(),face=head?head.localToWorld(new T.Vector3(0,.16,0)):origin.clone().add(new T.Vector3(0,1.65,0));
  const final=line===3,close=final&&!isFana?ease(time/.72):0;
  const span=isFana?(final?1.62:1.80):(1.27-.79*close);
  const half=Math.max(span,(isFana?.83:.38)/Math.max(.45,a));
  const target=isFana?origin.clone().add(new T.Vector3(0,1.65,0)):face.clone().lerp(origin.clone().add(new T.Vector3(0,.92,0)),(1-close)*.57);
  const dest=isFana?origin.clone().add(new T.Vector3(.32,1.67,3.75)):face.clone().add(new T.Vector3(.13,.18,3.5));
  const blend=ease(total/1.25);
  camera.position.copy(cameraStart).lerp(dest,blend);
  const sh=final?(isFana?ease(time/.16)*Math.max(0,1-(time-.35)/1.15)*.28:Math.max(0,1-time/.68)*.045):0;
  camera.position.x+=Math.sin(time*39)*sh;camera.position.y+=Math.cos(time*53)*sh*.65;
  const old=cameraQ.clone();camera.lookAt(target);camera.quaternion.copy(old.slerp(camera.quaternion.clone(),blend));if(sh)camera.rotateZ(Math.sin(time*32)*sh*.22);
  camera.left=T.MathUtils.lerp(frustum[0],-half*a,blend);camera.right=T.MathUtils.lerp(frustum[1],half*a,blend);camera.top=T.MathUtils.lerp(frustum[2],half,blend);camera.bottom=T.MathUtils.lerp(frustum[3],-half,blend);camera.zoom=1;camera.updateProjectionMatrix();
 }
 function next(){if(finished||ending||line<0||(line===3&&time<1.55)||(line===1&&isFana&&time<.78))return;if(line<lines.length-1){line++;time=0;onLine(lines[line],line,false);}else{ending=true;endingTime=0;onLine(lines[line],line,true);}}
 function complete(){
  if(finished)return;finished=true;restorePose();actor.rotation.y=0;if(staff)staff.visible=staffWas;player.visible=playerWas;camera.zoom=originalZoom;npc.mixer.update(0);onDone();
 }
 function tick(dt){
  if(finished)return;total+=dt;time+=dt;if(ending)endingTime+=dt;
  if(line<0&&total>=1.25){line=0;time=0;onLine(lines[line],line,false);}
  // Preview has automatic playback as well as manual advance; story waits for Continue.
  if(preview&&!ending&&line>=0&&time>[5.0,3.2,1.5,3.5][line])next();
  pose();shot();
  if(ending&&endingTime>=.08&&!fadeSent){fadeSent=true;onFade();}
  if(ending&&endingTime>=.66)complete();
 }
 function stop(){restorePose();actor.rotation.y=originalYaw;if(staff)staff.visible=staffWas;player.visible=playerWas;finished=true;}
 player.visible=false;pose();return {tick,next,stop,get finished(){return finished}};
}
