// Layered directional locomotion, original rig clip sampling, and quick staff spell.
// Foot targets are solved with fixed-length IK; phases advance by traveled distance.
export function createRpgMotion(T,model,clips,gear){
 const find=n=>model.getObjectByName(n.replace(/\s+/g,'_'))||model.getObjectByName(n),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),down=V(0,-1,0),Y=V(0,1,0),clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const root=find('Wizard_Root'),pelvis=find('Pelvis'),spine=find('Spine'),head=find('Head'),cape=find('Cape attachment'),skirt=find('Lower robe attachment'),staff=find('Staff attachment');
 const limbs=[-1,1].map(s=>({s,hip:find('Hip '+s),knee:find('Knee '+s),ankle:find('Ankle '+s),shoulder:find('Shoulder '+s),elbow:find('Elbow '+s),hand:find('Hand '+s)}));
 if(!root||!pelvis||limbs.some(l=>!l.hip||!l.knee||!l.ankle||!l.shoulder||!l.elbow))throw Error('Missing wizard locomotion rig');
 const mixer=new T.AnimationMixer(model),clip=clips.find(c=>c.name==='Cast');if(!clip)throw Error('Original Cast animation missing');
 let castAction=null,phase=0,clock=0,gait=0,localX=0,localZ=0,rollDir=V(0,0,1),castTime=0;const castDuration=.30;
 const sourceClips=Object.fromEntries(['Idle','Walk','Run'].map(name=>[name,clips.find(c=>c.name===name)]));const sampled=new Map();for(const [name,c] of Object.entries(sourceClips))if(c)sampled.set(name,new Map(c.tracks.filter(t=>t.name.endsWith('.quaternion')).map(t=>[t.name.split('.')[0],t.createInterpolant()])));
 function sourcePose(node,name,cycle,weight){const sampler=sampled.get(name)?.get(node.name),clip=sourceClips[name];if(!sampler||!clip||weight<=0)return;const a=sampler.evaluate(((cycle%1+1)%1)*clip.duration);node.quaternion.slerp(new T.Quaternion(a[0],a[1],a[2],a[3]),weight);}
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
  clock+=dt;const speed=Math.hypot(mx,mz),blend=1-Math.exp(-dt*15),run=clamp((speed-1.8)/2.6);gait=mix(gait,clamp(speed/3.5),blend);
  const nx=speed>.02?mx/speed:0,nz=speed>.02?mz/speed:0;localX=mix(localX,nx,blend);localZ=mix(localZ,nz,blend);
  phase=(phase+dt*(speed/(.91+.55*run)))%1;const cycle=phase*Math.PI*2,ready=locked?1:0,breathe=Math.sin(clock*2.6)*(1-gait),stride=.40+.34*run;
  resetRoot();pelvis.position.set(.018*Math.sin(cycle)*gait,.752-.035*ready-.038*gait+(.012+.017*run)*Math.cos(cycle*2)*gait+.006*breathe,0);
  pelvis.quaternion.copy(q(.035*localZ*gait,.072*Math.sin(cycle)*gait,-.055*localX*gait+.026*Math.sin(cycle)*gait));
  spine.quaternion.copy(q((.06+.14*run)*localZ*gait+.035*ready+.012*breathe,-.10*Math.sin(cycle)*gait,.085*localX*gait-.032*Math.sin(cycle)*gait));sourcePose(spine,gait<.10?'Idle':run>.45?'Run':'Walk',gait<.10?clock/2.4:phase,gait<.10?.30:.18*Math.max(0,localZ));
  head.quaternion.copy(q(-.025*localZ*gait,.055*Math.sin(cycle)*gait,-.04*localX*gait));
  for(const l of limbs){
   const p=(phase+(l.s===1?.5:0))%1,stance=.65-.13*run;
   const f=p<stance?(.5-p/stance):(-.5+smooth((p-stance)/(1-stance))),lift=p<stance?0:Math.sin(Math.PI*(p-stance)/(1-stance));
   const step=stride*gait,foot=V(l.s*(.145+.045*ready)+localX*f*step,.115+lift*(.095+.09*run)*gait,localZ*f*step+(ready?l.s*-.045:0));
   solveLeg(l,foot,pelvis.position,pelvis.quaternion);
   const swing=Math.sin(cycle+(l.s===1?Math.PI:0)),staffSide=l.s===-1;
   l.shoulder.quaternion.copy(q((staffSide?-.27:-.10)+(staffSide?.12:.35+.20*run)*swing*gait*localZ-.08*ready+.015*breathe,.10*localX*gait,l.s*(.075+.09*ready)+.08*localX*swing*gait));if(!staffSide)sourcePose(l.shoulder,gait<.10?'Idle':run>.45?'Run':'Walk',gait<.10?clock/2.4:phase,gait<.10?.28:.32*Math.max(0,localZ));
   l.elbow.quaternion.copy(q(-(staffSide?.65:.20)-.12*ready-(staffSide?.08:.32)*Math.max(0,swing)*gait,0,l.s*.025));
   if(l.hand)l.hand.quaternion.copy(q(.05*swing*gait,0,0));
  }
  if(staff)staff.quaternion.copy(q(.13+.10*gait,0,-.08));if(cape)cape.quaternion.copy(q(-.06-.17*gait+.06*Math.sin(cycle),.06*localX*gait,.045*localX*gait));gear.update(clock,gait,false);
 }
 function startCast(){stopCast();castTime=0;castAction=true;}
 function cast(dt,mx,mz,locked){if(!castAction)startCast();castTime+=dt;walk(dt,mx,mz,locked);const p=clamp(castTime/castDuration),gather=smooth(p/.42),release=smooth((p-.48)/.52),strength=gather*(1-.20*release);
  spine.quaternion.multiply(q(-.075*strength,.14*strength,-.035*strength));head.quaternion.multiply(q(-.04*strength,-.06*strength,0));
  for(const l of limbs){if(l.s===-1){l.shoulder.quaternion.slerp(q(-.46-.58*release,-.08,-.16),strength);l.elbow.quaternion.slerp(q(-1.18+.62*release,0,-.04),strength);}else{l.shoulder.quaternion.slerp(q(-.45,.21,.32),strength*.62);l.elbow.quaternion.slerp(q(-.94,0,.07),strength*.62);}}
  gear.update(clock,Math.min(1,Math.hypot(mx,mz)/3.5),false,strength);return p>=1;}
 function stopCast(){castAction=null;mixer.stopAllAction();}
 function startRoll(dx,dz){stopCast();rollDir.set(dx,0,dz).normalize();if(!rollDir.lengthSq())rollDir.set(0,0,1);}
 function roll(dt,p){clock+=dt;resetRoot();const tuck=smooth(p/.19)*(1-smooth((p-.74)/.26)),angle=Math.PI*2*smooth((p-.06)/.88),axis=V(rollDir.z,0,-rollDir.x);
  pelvis.position.set(0,.74-.36*tuck,0);pelvis.quaternion.copy(q(.18*tuck,0,0));spine.quaternion.copy(q(.64*tuck,0,0));head.quaternion.copy(q(.28*tuck,0,0));
  for(const l of limbs){l.hip.quaternion.copy(q(-1.0*tuck,0,l.s*.07));l.knee.quaternion.copy(q(1.92*tuck,0,0));l.ankle.quaternion.copy(q(-.65*tuck,0,0));l.shoulder.quaternion.copy(q(-.83*tuck,0,l.s*(.13+.15*tuck)));l.elbow.quaternion.copy(q(-1.42*tuck,0,0));}
  if(staff)staff.quaternion.copy(q(-.72*tuck,0,-.55*tuck));if(cape)cape.quaternion.copy(q(-.43*tuck,0,0));root.quaternion.setFromAxisAngle(axis,angle);const center=pelvis.position.clone().applyQuaternion(root.quaternion);root.position.set(-center.x,(.74-.21*tuck+.10*Math.sin(Math.PI*p))-center.y,-center.z);gear.update(clock,1,true);
 }
 return {walk,cast,startCast,stopCast,startRoll,roll,castDuration};
}
