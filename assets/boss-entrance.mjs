// In-engine boss entrances. Shared by story and standalone previews.
export const BOSS_INTRO_LINES={
 fana:["Lupen's days are numbered... It'll be the greatest fall in history and it won't be because of me...","If you're here to ask for help forget it.","...","You won't leave? Then I'll have to make you!"],
 yelvin:["You shouldn't have come... Grelus is hunting us down... Lupen Sanctuary will be next...","Aghh! AHHH! Run before it's too late!...","...","It's too late, there's no escaping now..."]
};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v)};
export function createBossEntrance(T,{id,npc,camera,player,aspect,onLine,onFade,onDone,preview=false}){
 const isFana=id==='fana',rig=npc.rig,actor=npc.actor,lines=BOSS_INTRO_LINES[id];
 const find=name=>rig.getObjectByName(name)||rig.getObjectByName(name.replace('_',''));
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
 let line=-1,time=0,total=0,ending=false,finished=false,fadeSent=false;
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
   if(line===3){const up=ease(time/.30),relax=ending?ease((time-2.4)/.7):0,k=up*(1-.25*relax);rig.updateWorldMatrix(true,true);
    const shoulder=bones.get('Shoulder_-1');if(shoulder){const target=shoulder.parent.localToWorld(shoulder.position.clone().add(new T.Vector3(-.32,.46,.32)));aimArm(-1,target,k);}
    angle('Wrist_-1',-.24*k,0,-.15*k);
   }
  }else{
   const reveal=line===3?ease(time/.62):0,stand=ending?ease((time-2.3)/.65):0,kneel=1-stand;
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
    const cover=head.localToWorld(new T.Vector3(s*.113,.145,.235));
    const lower=head.localToWorld(new T.Vector3(s*.33,-.38,.06));
    aimArm(s,cover.lerp(lower,reveal),kneel*(1-.65*reveal));angle('Wrist_'+s,-.22*(1-reveal),0,s*.12*(1-reveal));
   }
  }
  rig.updateWorldMatrix(true,true);
 }
 function shot(){
  const a=aspect(),face=head?head.localToWorld(new T.Vector3(0,.16,0)):origin.clone().add(new T.Vector3(0,1.65,0));
  const final=line===3,close=final&&!isFana?ease(time/.72):0;
  const span=isFana?(final?1.28:1.53):(1.27-.79*close);
  const half=Math.max(span,(isFana?.83:.38)/Math.max(.45,a));
  const target=isFana?origin.clone().add(new T.Vector3(0,1.28,0)):face.clone().lerp(origin.clone().add(new T.Vector3(0,.92,0)),(1-close)*.57);
  const dest=isFana?origin.clone().add(new T.Vector3(.48,1.75,5.8)):face.clone().add(new T.Vector3(.13,.18,3.5));
  const blend=ease(total/1.25);
  camera.position.copy(cameraStart).lerp(dest,blend);
  const sh=final?Math.max(0,1-time/.68)*(isFana?.10:.045):0;
  camera.position.x+=Math.sin(time*75)*sh;camera.position.y+=Math.cos(time*91)*sh*.65;
  const old=cameraQ.clone();camera.lookAt(target);camera.quaternion.copy(old.slerp(camera.quaternion.clone(),blend));
  camera.left=T.MathUtils.lerp(frustum[0],-half*a,blend);camera.right=T.MathUtils.lerp(frustum[1],half*a,blend);camera.top=T.MathUtils.lerp(frustum[2],half,blend);camera.bottom=T.MathUtils.lerp(frustum[3],-half,blend);camera.zoom=1;camera.updateProjectionMatrix();
 }
 function next(){if(finished||ending||line<0||(line===3&&time<.95)||(line===1&&isFana&&time<.78))return;if(line<lines.length-1){line++;time=0;onLine(lines[line],line,false);}else{ending=true;time=Math.max(time,2.05);onLine(lines[line],line,true);}}
 function complete(){
  if(finished)return;finished=true;restorePose();actor.rotation.y=0;if(staff)staff.visible=staffWas;player.visible=playerWas;camera.zoom=originalZoom;npc.mixer.update(0);onDone();
 }
 function tick(dt){
  if(finished)return;total+=dt;time+=dt;
  if(line<0&&total>=1.25){line=0;time=0;onLine(lines[line],line,false);}
  // Preview has automatic playback as well as manual advance; story waits for Continue.
  if(preview&&!ending&&line>=0&&time>[5.0,3.2,1.5,3.5][line])next();
  pose();shot();
  if(ending&&time>=2.25&&!fadeSent){fadeSent=true;onFade();}
  if(ending&&time>=2.78)complete();
 }
 function stop(){restorePose();actor.rotation.y=originalYaw;if(staff)staff.visible=staffWas;player.visible=playerWas;finished=true;}
 player.visible=false;pose();return {tick,next,stop,get finished(){return finished}};
}
