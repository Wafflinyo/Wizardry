import {jointNames,importedClips} from './wizard-ual-motion-v295.mjs';
// Layered directional locomotion, original rig clip sampling, and quick staff spell.
// Foot targets are solved with fixed-length IK; phases advance by traveled distance.
export function createRpgMotion(T,model,clips,gear){
 const find=n=>model.getObjectByName(n.replace(/\s+/g,'_'))||model.getObjectByName(n),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),down=V(0,-1,0),Y=V(0,1,0),clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const root=find('Wizard_Root'),pelvis=find('Pelvis'),spine=find('Spine'),head=find('Head'),cape=find('Cape attachment'),skirt=find('Lower robe attachment'),staff=find('Staff attachment');
 const limbs=[-1,1].map(s=>({s,hip:find('Hip '+s),knee:find('Knee '+s),ankle:find('Ankle '+s),shoulder:find('Shoulder '+s),elbow:find('Elbow '+s),hand:find('Hand '+s),toe:find('RPG_Toe_'+s)}));
 if(!root||!pelvis||limbs.some(l=>!l.hip||!l.knee||!l.ankle||!l.shoulder||!l.elbow))throw Error('Missing wizard locomotion rig');
 const mixer=new T.AnimationMixer(model),clip=clips.find(c=>c.name==='Cast');if(!clip)throw Error('Original Cast animation missing');
 let castAction=null,phase=0,clock=0,gait=0,localX=0,localZ=0,rollDir=V(0,0,1),castTime=0,rollEntry=null,rollEntryFeet=null,rollLandingFeet=null,rollHandAnchor=null;const castDuration=.30;
 const sourceClips=Object.fromEntries(['Idle','Walk','Run'].map(name=>[name,clips.find(c=>c.name===name)]));const sampled=new Map();for(const [name,c] of Object.entries(sourceClips))if(c)sampled.set(name,new Map(c.tracks.filter(t=>t.name.endsWith('.quaternion')).map(t=>[t.name.split('.')[0],t.createInterpolant()])));
 function sourcePose(node,name,cycle,weight){const sampler=sampled.get(name)?.get(node.name),clip=sourceClips[name];if(!sampler||!clip||weight<=0)return;const a=sampler.evaluate(((cycle%1+1)%1)*clip.duration);node.quaternion.slerp(new T.Quaternion(a[0],a[1],a[2],a[3]),weight);}
 const q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'XYZ'));
 const mix=(a,b,t)=>a+(b-a)*t;
 const rigNodes=[root,pelvis,spine,head,skirt,cape,...limbs.flatMap(l=>[l.hip,l.knee,l.ankle,l.toe,l.shoulder,l.elbow,l.hand])].filter(Boolean);
 function capturePose(){return rigNodes.map(n=>({p:n.position.clone(),q:n.quaternion.clone()}));}
 function applyBlend(from,to,w){rigNodes.forEach((n,i)=>{n.position.copy(from[i].p).lerp(to[i].p,w);n.quaternion.copy(from[i].q).slerp(to[i].q,w);});}
 const thighLength=Math.abs(limbs[0].knee.position.y),shinLength=Math.abs(limbs[0].ankle.position.y),legLength=thighLength+shinLength,standingHeight=legLength+.120;
 const jointIndex=Object.fromEntries(jointNames.map((name,i)=>[name,i*3]));
 function sample(name,phase){const c=importedClips[name],u=clamp(phase)*(c.frames.length-1),i=Math.floor(u),a=c.frames[i],b=c.frames[Math.min(i+1,c.frames.length-1)];return a.map((x,k)=>mix(x,b[k],u-i));}
 const blendFrames=(a,b,w)=>a.map((x,i)=>mix(x,b[i],w));
 const joint=(frame,name)=>{const i=jointIndex[name];return V(frame[i],frame[i+1],frame[i+2]);};
 const dir=(frame,a,b)=>joint(frame,b).sub(joint(frame,a)).normalize();
 function boneDir(bone,direction,weight=1){if(!bone||direction.lengthSq()<.0001)return;model.updateWorldMatrix(true,true);const basis=model.getWorldQuaternion(new T.Quaternion()),parent=bone.parent.getWorldQuaternion(new T.Quaternion()).invert();const local=direction.clone().applyQuaternion(basis).applyQuaternion(parent);bone.quaternion.slerp(new T.Quaternion().setFromUnitVectors(down,local.normalize()),weight);}
 function sourceArms(frame,weight,staffWeight=weight){for(const l of limbs){const side=l.s===-1?'R':'L',w=l.s===-1?staffWeight:weight;boneDir(l.shoulder,dir(frame,'shoulder'+side,'elbow'+side),w);boneDir(l.elbow,dir(frame,'elbow'+side,'hand'+side),w);}}
 function reachArm(l,target,weight){model.updateWorldMatrix(true,true);const origin=model.worldToLocal(l.shoulder.getWorldPosition(V())),wrist=find('RPG_Wrist_'+l.s),a=Math.abs(l.elbow.position.y),b=Math.abs(wrist.position.y),delta=target.clone().sub(origin),length=Math.min(a+b-.004,Math.max(.05,delta.length())),axis=delta.normalize();const pole=V(l.s*.8,-.18,-.35);pole.addScaledVector(axis,-pole.dot(axis)).normalize();const along=(a*a-b*b+length*length)/(2*length),bend=Math.sqrt(Math.max(0,a*a-along*along)),elbow=origin.clone().addScaledVector(axis,along).addScaledVector(pole,bend),end=origin.clone().addScaledVector(axis,length);boneDir(l.shoulder,elbow.clone().sub(origin).normalize(),weight);boneDir(l.elbow,end.clone().sub(elbow).normalize(),weight);}
 function torsoYaw(frame,a,b){const side=joint(frame,b).sub(joint(frame,a));return -Math.atan2(side.z,side.x);}

 function resetRoot(){root.position.set(0,0,0);root.quaternion.identity();pelvis.quaternion.identity();spine.quaternion.identity();head.quaternion.identity();if(skirt)skirt.quaternion.identity();if(cape)cape.quaternion.identity();}
 function solveLeg(l,foot,pelvisPos,pelvisQ,pitch=0){
  const h=V(l.s*.145,-.025,0).applyQuaternion(pelvisQ).add(pelvisPos),delta=foot.clone().sub(h),distance=Math.max(.025,Math.min(legLength-.002,delta.length())),axis=delta.normalize(),a=thighLength,b=shinLength;
  const bend=V(l.s*.06,0,1).addScaledVector(axis,-V(l.s*.06,0,1).dot(axis)).normalize(),along=(a*a-b*b+distance*distance)/(2*distance),k=h.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along))),ank=h.clone().addScaledVector(axis,distance);
  const upper=new T.Quaternion().setFromUnitVectors(down,k.clone().sub(h).normalize()),lower=new T.Quaternion().setFromUnitVectors(down,ank.clone().sub(k).normalize());
  l.hip.quaternion.copy(pelvisQ.clone().invert().multiply(upper));l.knee.quaternion.copy(upper.clone().invert().multiply(lower));l.ankle.quaternion.copy(lower.clone().invert().multiply(q(pitch,l.s*.045,0)));if(l.toe)l.toe.rotation.x=-Math.max(0,pitch)*.65;
 }
 function walk(dt,mx,mz,locked){
  clock+=dt;const speed=Math.hypot(mx,mz),blend=1-Math.exp(-dt*12),run=clamp((speed-1.65)/2.7);gait=mix(gait,clamp(speed/1.6),blend);
  const nx=speed>.03?mx/speed:0,nz=speed>.03?mz/speed:0;localX=mix(localX,nx,blend);localZ=mix(localZ,nz,blend);
  const yaw=Math.atan2(localX,localZ||.00001),directionYaw=speed>.07?yaw:0,sideWeight=clamp(Math.abs(localX)*1.25)*gait,backWeight=clamp(-localZ)*gait,cycleDuration=mix(mix(1.33,.72,run),.54,sideWeight);
  phase=(phase+dt*clamp(speed/1.5)*(1+.10*backWeight)/cycleDuration)%1;
  const idle=sample('Idle_Loop',(clock/2.5)%1),walkFrame=sample('Walk_Loop',phase),jog=sample('Jog_Fwd_Loop',phase),sprint=sample('Sprint_Loop',phase);
  const moving=blendFrames(blendFrames(walkFrame,jog,clamp(run*1.8)),sprint,clamp((run-.55)/.45)),frame=blendFrames(idle,moving,gait);
  const hip=joint(frame,'hips'),chest=joint(frame,'chest'),torso=chest.clone().sub(hip).normalize(),ready=locked?1:0;
  const hipYaw=torsoYaw(frame,'hipR','hipL'),chestYaw=torsoYaw(frame,'shoulderR','shoulderL');
  const lateral=Math.sin(phase*Math.PI*2)*gait,forward=Math.max(0,localZ),rest=1-gait,breathe=Math.sin(clock*2.05),sway=Math.sin(clock*1.15),sway2=Math.sin(clock*1.15+.8);
  resetRoot();pelvis.position.set(.020*lateral+.035*localX*gait+.018*sway*rest,standingHeight+(hip.y-.89)*.55*gait-.018*ready-.065*sideWeight-.035*backWeight-.025*gait+.007*breathe*rest,0);
  pelvis.quaternion.copy(q(.05*forward*run-.06*backWeight,hipYaw*.65*(1-.75*sideWeight)+.04*localX*gait+.026*sway*rest,-.035*lateral-.045*localX*gait+.028*sway*rest));
  spine.quaternion.copy(q(Math.atan2(torso.z,torso.y)*(.6+.35*forward)*(1-.55*sideWeight)-.06*backWeight+.025*breathe*rest,(chestYaw-hipYaw)*(1-.8*sideWeight)-.035*localX*gait-.023*sway2*rest,-Math.atan2(torso.x,torso.y)*.45*(1-sideWeight)-.04*localX*gait-.022*sway*rest));
  head.quaternion.copy(q(-.12*run*forward+.017*breathe*rest,-.08*chestYaw+.032*sway2*rest,.012*lateral-.014*sway*rest));
  for(const l of limbs){const side=l.s===-1?'R':'L',ank=joint(frame,'ankle'+side),thigh=joint(frame,'hip'+side),toe=joint(frame,'toe'+side),step=ank.clone().sub(thigh);const path=V(step.x*.79,0,step.z*.90).applyAxisAngle(Y,directionYaw);
   const foot=V(l.s*(.145+.022*ready)+path.x,.115+(ank.y-.105)*.72,path.z);const footDir=toe.clone().sub(ank);const pitch=Math.max(-.48,Math.min(.80,Math.atan2(-footDir.y,Math.hypot(footDir.x,footDir.z))-.48))*gait;
   foot.y=Math.max(.090,foot.y)+Math.max(0,pitch)*.035;const sign=Math.sign(localX)||1,lead=l.s===sign,p=phase;
   // Lead step opens the stance; trail step closes it. No crossing, hopping or one-leg dragging.
   const open=p<.38?smooth(p/.38):p<.52?1:1-smooth((p-.52)/.48);
   const stepLift=lead?(p<.38?Math.sin(Math.PI*p/.38):0):(p>.52?Math.sin(Math.PI*(p-.52)/.48):0);
   const half=p<.5?smooth(p/.5):smooth((p-.5)/.5),leadSpan=p<.5?mix(.17,.49,half):mix(.49,.17,half),trailSpan=p<.5?mix(.16,.42,half):mix(.42,.16,half);
   const sideX=lead?sign*leadSpan:-sign*trailSpan;
   const sideFoot=V(sideX,.115+.145*stepLift,l.s*.035+.025*Math.sin(p*Math.PI*2));
   foot.lerp(sideFoot,sideWeight);foot.lerp(V(l.s*(.153+.018*ready),.115,l.s*.022),rest);
   solveLeg(l,foot,pelvis.position,pelvis.quaternion,mix(pitch,.08*stepLift,sideWeight)*gait);
   l.shoulder.quaternion.copy(q(l.s===-1?-.27:-.10,0,l.s*(.08+.07*ready)));l.elbow.quaternion.copy(q(l.s===-1?-.72:-.25,0,l.s*.025));if(l.hand)l.hand.quaternion.identity();
  }
  // Preserve the original mocap arm rhythm, but use a hand target and elbow
  // pole for a controlled staff carry rather than locking both arms beside the torso.
  sourceArms(frame,.87,.48);
  let carry=0;
  for(const l of limbs){
   const staffSide=l.s===-1,theta=phase*Math.PI*2+(staffSide?0:Math.PI),swing=Math.sin(theta),counter=Math.cos(theta);
   if(sideWeight>.01){
    l.shoulder.quaternion.slerp(q(-.20+.23*swing,.06*localX,l.s*.10+.045*counter),sideWeight*.80);
    l.elbow.quaternion.slerp(q(staffSide?-.70+.19*counter:-.54+.27*counter,0,l.s*.035),sideWeight*.82);
   }
   if(backWeight>.01){
    // The staff hand stays ahead of the hip while swinging; the free arm
    // counterbalances the retreat with a bigger shoulder and elbow arc.
    model.updateWorldMatrix(true,true);const shoulder=model.worldToLocal(l.shoulder.getWorldPosition(V()));
    const target=shoulder.clone().add(V(l.s*(.055+.025*counter),staffSide?-.32+.06*counter:-.37+.075*counter,staffSide?.19+.11*swing:.06+.22*swing));
    reachArm(l,target,backWeight*.88);
   }
   if(staffSide&&gait>.001){
    const forwardWeight=gait*(1-backWeight)*(1-.65*sideWeight);
    if(forwardWeight>.001){model.updateWorldMatrix(true,true);const shoulder=model.worldToLocal(l.shoulder.getWorldPosition(V())),target=shoulder.clone().add(V(-.055,-.34+.045*counter,.15+.13*swing));reachArm(l,target,forwardWeight*.72);}
    carry=swing*gait*(.75+.25*backWeight);
   }
   l.shoulder.quaternion.multiply(q(.035*breathe*rest,.018*sway*rest,l.s*.018*sway2*rest));l.elbow.quaternion.multiply(q(.045*sway2*rest,0,0));
  }
  if(cape)cape.quaternion.copy(q(-.06-.20*run*gait+.055*lateral+.025*breathe*rest,.07*localX*gait+.028*sway*rest,.04*localX*gait+.018*sway2*rest));
  gear.update(clock,gait,false,0,null,carry);
 }
 function startCast(){stopCast();castTime=0;castAction=true;}
 function cast(dt,mx,mz,locked){if(!castAction)startCast();castTime+=dt;walk(dt,mx,mz,locked);const p=clamp(castTime/castDuration),gather=smooth(p/.42),release=smooth((p-.48)/.52),strength=gather*(1-.20*release);
  const external=sample('Spell_Simple_Shoot',p);sourceArms(external,.65*strength,.18*strength);spine.quaternion.multiply(q(-.075*strength,.14*strength,-.035*strength));head.quaternion.multiply(q(-.04*strength,-.06*strength,0));
  for(const l of limbs){if(l.s===-1){l.shoulder.quaternion.slerp(q(-.46-.58*release,-.08,-.16),strength);l.elbow.quaternion.slerp(q(-1.18+.62*release,0,-.04),strength);}else{l.shoulder.quaternion.slerp(q(-.45,.21,.32),strength*.62);l.elbow.quaternion.slerp(q(-.94,0,.07),strength*.62);}}
  gear.update(clock,Math.min(1,Math.hypot(mx,mz)/3.5),false,strength);return p>=1;}
 function stopCast(){castAction=null;mixer.stopAllAction();}
 function startRoll(dx,dz){
  rollEntry=capturePose();model.updateWorldMatrix(true,true);rollEntryFeet=limbs.map(l=>l.ankle.getWorldPosition(V()));rollLandingFeet=null;rollHandAnchor=null;stopCast();rollDir.set(dx,0,dz).normalize();if(!rollDir.lengthSq())rollDir.set(0,0,1);
 }
 function roll(dt,p,mx=0,mz=0,locked=false){
  if(!rollEntry)startRoll(rollDir.x,rollDir.z);
  const backwards=rollDir.z<-.65,heading=backwards?0:Math.atan2(rollDir.x,rollDir.z),returnTurn=smooth((p-.56)/.23),yaw=heading*(1-returnTurn),turn=q(0,yaw,0);
  const riseStart=backwards?.69:.73,rise=smooth((p-riseStart)/(1-riseStart));
  let recovery=null,recoveryFeet=null;
  if(p>=riseStart){walk(dt,mx,mz,locked);recovery=capturePose();model.updateWorldMatrix(true,true);recoveryFeet=limbs.map(l=>model.worldToLocal(l.ankle.getWorldPosition(V())));}else clock+=dt;
  resetRoot();pelvis.position.set(0,standingHeight,0);
  let tuck=0;
  if(backwards){
   // Dedicated low backward flip-roll: immediate compression, swing up, then rotate.
   // Not a reversed forward clip (which starts with the arms already behind the body).
   const flight=clamp((p-.065)/.60),spin=-Math.PI*2*smooth(flight),compress=smooth(p/.065),crouch=(1-smooth((p-.64)/.35))*compress;
   tuck=smooth((flight-.04)/.24)*(1-smooth((flight-.68)/.30));
   const height=mix(standingHeight,.53,crouch)+.34*Math.sin(Math.PI*flight);
   root.quaternion.copy(q(spin,0,0));const center=pelvis.position.clone().applyQuaternion(root.quaternion);root.position.set(-center.x,height-center.y,-center.z);
   spine.quaternion.copy(q(.15*tuck-.065*crouch,0,0));head.quaternion.copy(q(.22*tuck,0,0));
   for(const l of limbs){l.hip.quaternion.copy(q(-.48*crouch-1.00*tuck,0,l.s*.07));l.knee.quaternion.copy(q(.85*crouch+1.12*tuck,0,0));l.ankle.quaternion.copy(q(-.32*crouch-.46*tuck,0,0));if(l.toe)l.toe.rotation.x=.12*tuck;
    const swing=smooth((p-.035)/.13)*(1-smooth((p-.28)/.22));l.shoulder.quaternion.copy(q(-.20-1.40*swing-.25*tuck,0,l.s*.12));l.elbow.quaternion.copy(q(-.60+.38*swing-.20*tuck,0,l.s*.025));}
  }else{
   // Use the actual imported tumble, but truncate its long stand-up tail.
   // Turn back while low, before the rising blend begins.
   const action=p<.56?mix(0,.55,clamp((p-.055)/.505)):mix(.55,.67,smooth((p-.56)/.19));
   const f=sample('Roll',action),hips=joint(f,'hips'),up=joint(f,'chest').sub(hips).normalize(),right=joint(f,'shoulderL').sub(joint(f,'shoulderR')).normalize(),forward=right.clone().cross(up).normalize();right.copy(up.clone().cross(forward).normalize());
   const orient=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,forward));root.quaternion.copy(turn.clone().multiply(orient));
   const center=pelvis.position.clone().applyQuaternion(root.quaternion),height=Math.max(.19,Math.min(1.05,hips.y*.90+.065));root.position.set(-center.x,height-center.y,-center.z);
   for(const l of limbs){const side=l.s===-1?'R':'L';boneDir(l.hip,dir(f,'hip'+side,'knee'+side).applyQuaternion(turn));boneDir(l.knee,dir(f,'knee'+side,'ankle'+side).applyQuaternion(turn));const foot=dir(f,'ankle'+side,'toe'+side).applyQuaternion(turn);model.updateWorldMatrix(true,true);const localFoot=foot.applyQuaternion(model.getWorldQuaternion(new T.Quaternion())).applyQuaternion(l.ankle.parent.getWorldQuaternion(new T.Quaternion()).invert());l.ankle.quaternion.setFromUnitVectors(V(0,0,1),localFoot.normalize());if(l.toe)l.toe.rotation.x=0;boneDir(l.shoulder,dir(f,'shoulder'+side,'elbow'+side).applyQuaternion(turn));boneDir(l.elbow,dir(f,'elbow'+side,'hand'+side).applyQuaternion(turn));}
   head.quaternion.copy(q(.23*Math.sin(Math.PI*action),0,0));
  }
  if(cape)cape.quaternion.copy(q(-.33*Math.sin(Math.PI*p),0,0));
  const dodgePose=capturePose();let weight=1;
  const entryEnd=backwards?.105:.15;
  if(p<entryEnd){
   applyBlend(rollEntry,rollEntry,0);const a=smooth(p/(backwards?.065:.09));pelvis.position.y-=.065*a;pelvis.quaternion.multiply(q(backwards?-.045*a:.10*a,.12*heading*a,0));spine.quaternion.multiply(q(.08*a,.10*heading*a,0));
   for(let i=0;i<limbs.length;i++){const l=limbs[i];solveLeg(l,root.worldToLocal(rollEntryFeet[i].clone()),pelvis.position,pelvis.quaternion,0);l.shoulder.quaternion.multiply(q(-.13*a,0,0));}
   const coil=capturePose();weight=smooth(p/entryEnd);applyBlend(coil,dodgePose,weight);
  }
  if(recovery){
   model.updateWorldMatrix(true,true);if(!rollLandingFeet)rollLandingFeet=limbs.map(l=>l.ankle.getWorldPosition(V()));const landingFeet=rollLandingFeet.map(v=>model.worldToLocal(v.clone()));
   weight=1-rise;applyBlend(dodgePose,recovery,rise);
   const u=clamp((p-riseStart)/(1-riseStart)),turnSign=Math.sign(heading)||1;
   for(let i=0;i<limbs.length;i++){const l=limbs[i],first=l.s===turnSign,step=first?clamp(u/.65):clamp((u-.26)/.74),foot=landingFeet[i].clone().lerp(recoveryFeet[i],smooth(step));foot.y=Math.max(.115,foot.y)+Math.sin(Math.PI*step)*.045;
    const old=[l.hip.quaternion.clone(),l.knee.quaternion.clone(),l.ankle.quaternion.clone()];solveLeg(l,root.worldToLocal(model.localToWorld(foot)),pelvis.position,pelvis.quaternion,0);const w=Math.sin(Math.PI*u)*.85;[l.hip,l.knee,l.ankle].forEach((bone,k)=>{const solved=bone.quaternion.clone();bone.quaternion.copy(old[k].slerp(solved,w));});}
  }
  // Hands contact only around the actual inverted/low phase, not during the crouch.
  const handIn=backwards?.25:.22,handPeak=backwards?.38:.36,handOut=backwards?.51:.49,handEnd=backwards?.63:.59;
  const contact=smooth((p-handIn)/(handPeak-handIn))*(1-smooth((p-handOut)/(handEnd-handOut)));
  const reach=smooth((p-(backwards?.17:.11))/.14)*(1-smooth((p-.55)/.21));
  if(reach>0){
   model.updateWorldMatrix(true,true);
   for(const l of limbs){
    const origin=model.worldToLocal(l.shoulder.getWorldPosition(V())),side=V(rollDir.z,0,-rollDir.x).multiplyScalar(l.s*.20);
    let target=origin.clone().addScaledVector(rollDir,.30).add(side);target.y=Math.max(l.s===-1?.22:.045,origin.y-.40);
    if(l.s===1&&contact>.01){
     if(!rollHandAnchor){const handTarget=target.clone();handTarget.y=.045;rollHandAnchor=model.localToWorld(handTarget);}
     const planted=model.worldToLocal(rollHandAnchor.clone());if(planted.distanceTo(origin)<.54)target.lerp(planted,contact);else{target.y=.045;}
    }
    reachArm(l,target,reach);
   }
  }
  const orientWeight=smooth(p/.10)*(1-smooth((p-.72)/.28));
  gear.update(clock,mix(gait,1,weight),weight,0,{weight:contact,freeContact:contact,direction:rollDir,orient:orientWeight});
  if(p>=1){rollEntry=null;rollEntryFeet=null;rollLandingFeet=null;rollHandAnchor=null;}
 }
 return {walk,cast,startCast,stopCast,startRoll,roll,castDuration};
}
