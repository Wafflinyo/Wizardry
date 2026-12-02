// Real-time locomotion on the original wizard rig. No changes to the Cast clip.
// Foot targets are solved with fixed-length IK; phases advance by traveled distance.
export function createRpgMotion(T,model,clips,gear){
 const find=n=>model.getObjectByName(n.replace(/\s+/g,'_'))||model.getObjectByName(n),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),down=V(0,-1,0),Y=V(0,1,0),clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const root=find('Wizard_Root'),pelvis=find('Pelvis'),spine=find('Spine'),head=find('Head'),cape=find('Cape attachment'),skirt=find('Lower robe attachment'),staff=find('Staff attachment');
 const limbs=[-1,1].map(s=>({s,hip:find('Hip '+s),knee:find('Knee '+s),ankle:find('Ankle '+s),shoulder:find('Shoulder '+s),elbow:find('Elbow '+s),hand:find('Hand '+s)}));
 if(!root||!pelvis||limbs.some(l=>!l.hip||!l.knee||!l.ankle||!l.shoulder||!l.elbow))throw Error('Missing wizard locomotion rig');
 const mixer=new T.AnimationMixer(model),clip=clips.find(c=>c.name==='Cast');if(!clip)throw Error('Original Cast animation missing');
 let castAction=null,phase=0,clock=0,gait=0,localX=0,localZ=0,rollDir=V(0,0,1),castTime=0;
 const q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'XYZ'));
 const mix=(a,b,t)=>a+(b-a)*t;
 function resetRoot(){root.position.set(0,0,0);root.quaternion.identity();pelvis.quaternion.identity();spine.quaternion.identity();head.quaternion.identity();if(skirt)skirt.quaternion.identity();if(cape)cape.quaternion.identity();}
 function solveLeg(l,foot,pelvisPos,pelvisQ){
  const h=V(l.s*.145,-.025,0).applyQuaternion(pelvisQ).add(pelvisPos),delta=foot.clone().sub(h),distance=Math.max(.025,Math.min(.629,delta.length())),axis=delta.normalize(),a=.32,b=.31;
  const bend=V(l.s*.06,0,1).addScaledVector(axis,-V(l.s*.06,0,1).dot(axis)).normalize(),along=(a*a-b*b+distance*distance)/(2*distance),k=h.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along))),ank=h.clone().addScaledVector(axis,distance);
  const upper=new T.Quaternion().setFromUnitVectors(down,k.clone().sub(h).normalize()),lower=new T.Quaternion().setFromUnitVectors(down,ank.clone().sub(k).normalize());
  l.hip.quaternion.copy(pelvisQ.clone().invert().multiply(upper));l.knee.quaternion.copy(upper.clone().invert().multiply(lower));l.ankle.quaternion.copy(lower.clone().invert().multiply(q(0,l.s*.045,0)));
 }
 function walk(dt,mx,mz,locked){
  clock+=dt;const speed=Math.hypot(mx,mz),blend=1-Math.exp(-dt*12);gait=mix(gait,clamp(speed/3.1),blend);
  const nx=speed>.02?mx/speed:0,nz=speed>.02?mz/speed:0;localX=mix(localX,nx,blend);localZ=mix(localZ,nz,blend);
  phase=(phase+dt*(speed/1.03))%1;const cycle=phase*Math.PI*2,ready=locked?1:0;
  resetRoot();pelvis.position.set(.021*Math.sin(cycle)*gait,.752-.038*ready-.045*gait+.017*Math.cos(cycle*2)*gait,0);
  pelvis.quaternion.copy(q(.035*localZ*gait,.072*Math.sin(cycle)*gait,-.055*localX*gait+.026*Math.sin(cycle)*gait));
  spine.quaternion.copy(q(.06*localZ*gait+.035*ready,-.10*Math.sin(cycle)*gait,.085*localX*gait-.032*Math.sin(cycle)*gait));
  head.quaternion.copy(q(-.025*localZ*gait,.055*Math.sin(cycle)*gait,-.04*localX*gait));
  for(const l of limbs){
   const p=(phase+(l.s===1?.5:0))%1,stance=.58;
   const f=p<stance?(.5-p/stance):(-.5+smooth((p-stance)/(1-stance))),lift=p<stance?0:Math.sin(Math.PI*(p-stance)/(1-stance));
   const step=.60*gait,foot=V(l.s*(.145+.045*ready)+localX*f*step,.115+lift*.135*gait,localZ*f*step+(ready?l.s*-.045:0));
   solveLeg(l,foot,pelvis.position,pelvis.quaternion);
   const swing=Math.sin(cycle+(l.s===1?Math.PI:0)),staffSide=l.s===-1;
   l.shoulder.quaternion.copy(q((staffSide?-.17:-.09)+(staffSide?.17:.47)*swing*gait*localZ-.08*ready,.12*localX*gait,l.s*(.12+.10*ready)+.12*localX*swing*gait));
   l.elbow.quaternion.copy(q(-(staffSide?.36:.16)-.16*ready-.20*Math.max(0,swing)*gait,0,l.s*.025));
   if(l.hand)l.hand.quaternion.copy(q(.05*swing*gait,0,0));
  }
  if(staff)staff.quaternion.copy(q(.13+.10*gait,0,-.08));if(cape)cape.quaternion.copy(q(-.06-.17*gait+.06*Math.sin(cycle),.06*localX*gait,.045*localX*gait));gear.update(clock,gait,false);
 }
 function startCast(){stopCast();castTime=0;castAction=mixer.clipAction(clip);castAction.reset();castAction.setLoop(T.LoopOnce,1);castAction.clampWhenFinished=true;castAction.play();mixer.update(0);}
 function cast(dt,mx,mz,locked){clock+=dt;if(!castAction)startCast();castTime+=dt;mixer.update(dt);if(Math.hypot(mx,mz)>.12){
   // Preserve the original upper-body cast; only locomotion legs continue moving.
   const p=pelvis.position.clone(),pq=pelvis.quaternion.clone(),speed=Math.hypot(mx,mz);phase=(phase+dt*speed/1.03)%1;
   for(const l of limbs){const f=(phase+(l.s===1?.5:0))%1,walk=f<.58?.5-f/.58:-.5+smooth((f-.58)/.42),lift=f<.58?0:Math.sin(Math.PI*(f-.58)/.42);solveLeg(l,V(l.s*.18+mx/speed*walk*.34,.115+lift*.08,mz/speed*walk*.34),p,pq);}
  }gear.update(clock,Math.min(1,Math.hypot(mx,mz)/3),false);return castTime>=clip.duration;}
 function stopCast(){if(castAction){castAction.stop();castAction=null;}mixer.stopAllAction();}
 function startRoll(dx,dz){stopCast();rollDir.set(dx,0,dz).normalize();if(!rollDir.lengthSq())rollDir.set(0,0,1);}
 function roll(dt,p){clock+=dt;resetRoot();const tuck=smooth(p/.13)*(1-smooth((p-.80)/.20)),angle=Math.PI*2*smooth(p),axis=V(rollDir.z,0,-rollDir.x);
  pelvis.position.set(0,.74-.31*tuck,0);pelvis.quaternion.copy(q(.18*tuck,0,0));spine.quaternion.copy(q(.64*tuck,0,0));head.quaternion.copy(q(.28*tuck,0,0));
  for(const l of limbs){l.hip.quaternion.copy(q(-1.0*tuck,0,l.s*.07));l.knee.quaternion.copy(q(1.92*tuck,0,0));l.ankle.quaternion.copy(q(-.65*tuck,0,0));l.shoulder.quaternion.copy(q(-.83*tuck,0,l.s*(.13+.15*tuck)));l.elbow.quaternion.copy(q(-1.42*tuck,0,0));}
  if(staff)staff.quaternion.copy(q(-.72*tuck,0,-.55*tuck));if(cape)cape.quaternion.copy(q(-.43*tuck,0,0));root.quaternion.setFromAxisAngle(axis,angle);const center=pelvis.position.clone().applyQuaternion(root.quaternion);root.position.set(-center.x,(.74-.21*tuck+.10*Math.sin(Math.PI*p))-center.y,-center.z);gear.update(clock,1,true);
 }
 return {walk,cast,startCast,stopCast,startRoll,roll,castDuration:clip.duration};
}
