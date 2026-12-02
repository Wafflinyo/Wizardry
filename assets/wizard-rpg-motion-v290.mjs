import {jointNames,importedClips} from './wizard-ual-motion-v295.mjs';
// Layered directional locomotion, original rig clip sampling, and quick staff spell.
// Foot targets are solved with fixed-length IK; phases advance by traveled distance.
export function createRpgMotion(T,model,clips,gear){
 const find=n=>model.getObjectByName(n.replace(/\s+/g,'_'))||model.getObjectByName(n),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),down=V(0,-1,0),Y=V(0,1,0),clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const root=find('Wizard_Root'),pelvis=find('Pelvis'),spine=find('Spine'),head=find('Head'),cape=find('Cape attachment'),skirt=find('Lower robe attachment'),staff=find('Staff attachment');
 const limbs=[-1,1].map(s=>({s,hip:find('Hip '+s),knee:find('Knee '+s),ankle:find('Ankle '+s),shoulder:find('Shoulder '+s),elbow:find('Elbow '+s),hand:find('Hand '+s),toe:find('RPG_Toe_'+s)}));
 if(!root||!pelvis||limbs.some(l=>!l.hip||!l.knee||!l.ankle||!l.shoulder||!l.elbow))throw Error('Missing wizard locomotion rig');
 const mixer=new T.AnimationMixer(model),clip=clips.find(c=>c.name==='Cast');if(!clip)throw Error('Original Cast animation missing');
 let castAction=null,phase=0,clock=0,gait=0,localX=0,localZ=0,rollDir=V(0,0,1),castTime=0;const castDuration=.30;
 const sourceClips=Object.fromEntries(['Idle','Walk','Run'].map(name=>[name,clips.find(c=>c.name===name)]));const sampled=new Map();for(const [name,c] of Object.entries(sourceClips))if(c)sampled.set(name,new Map(c.tracks.filter(t=>t.name.endsWith('.quaternion')).map(t=>[t.name.split('.')[0],t.createInterpolant()])));
 function sourcePose(node,name,cycle,weight){const sampler=sampled.get(name)?.get(node.name),clip=sourceClips[name];if(!sampler||!clip||weight<=0)return;const a=sampler.evaluate(((cycle%1+1)%1)*clip.duration);node.quaternion.slerp(new T.Quaternion(a[0],a[1],a[2],a[3]),weight);}
 const q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'XYZ'));
 const mix=(a,b,t)=>a+(b-a)*t;
 const jointIndex=Object.fromEntries(jointNames.map((name,i)=>[name,i*3]));
 function sample(name,phase){const c=importedClips[name],u=clamp(phase)*(c.frames.length-1),i=Math.floor(u),a=c.frames[i],b=c.frames[Math.min(i+1,c.frames.length-1)];return a.map((x,k)=>mix(x,b[k],u-i));}
 const blendFrames=(a,b,w)=>a.map((x,i)=>mix(x,b[i],w));
 const joint=(frame,name)=>{const i=jointIndex[name];return V(frame[i],frame[i+1],frame[i+2]);};
 const dir=(frame,a,b)=>joint(frame,b).sub(joint(frame,a)).normalize();
 function boneDir(bone,direction,weight=1){if(!bone||direction.lengthSq()<.0001)return;model.updateWorldMatrix(true,true);const basis=model.getWorldQuaternion(new T.Quaternion()),parent=bone.parent.getWorldQuaternion(new T.Quaternion()).invert();const local=direction.clone().applyQuaternion(basis).applyQuaternion(parent);bone.quaternion.slerp(new T.Quaternion().setFromUnitVectors(down,local.normalize()),weight);}
 function sourceArms(frame,weight,staffWeight=weight){for(const l of limbs){const side=l.s===-1?'R':'L',w=l.s===-1?staffWeight:weight;boneDir(l.shoulder,dir(frame,'shoulder'+side,'elbow'+side),w);boneDir(l.elbow,dir(frame,'elbow'+side,'hand'+side),w);}}
 function torsoYaw(frame,a,b){const side=joint(frame,b).sub(joint(frame,a));return -Math.atan2(side.z,side.x);}

 function resetRoot(){root.position.set(0,0,0);root.quaternion.identity();pelvis.quaternion.identity();spine.quaternion.identity();head.quaternion.identity();if(skirt)skirt.quaternion.identity();if(cape)cape.quaternion.identity();}
 function solveLeg(l,foot,pelvisPos,pelvisQ,pitch=0){
  const h=V(l.s*.145,-.025,0).applyQuaternion(pelvisQ).add(pelvisPos),delta=foot.clone().sub(h),distance=Math.max(.025,Math.min(.629,delta.length())),axis=delta.normalize(),a=.32,b=.31;
  const bend=V(l.s*.06,0,1).addScaledVector(axis,-V(l.s*.06,0,1).dot(axis)).normalize(),along=(a*a-b*b+distance*distance)/(2*distance),k=h.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along))),ank=h.clone().addScaledVector(axis,distance);
  const upper=new T.Quaternion().setFromUnitVectors(down,k.clone().sub(h).normalize()),lower=new T.Quaternion().setFromUnitVectors(down,ank.clone().sub(k).normalize());
  l.hip.quaternion.copy(pelvisQ.clone().invert().multiply(upper));l.knee.quaternion.copy(upper.clone().invert().multiply(lower));l.ankle.quaternion.copy(lower.clone().invert().multiply(q(pitch,l.s*.045,0)));if(l.toe)l.toe.rotation.x=-Math.max(0,pitch)*.65;
 }
 function walk(dt,mx,mz,locked){
  clock+=dt;const speed=Math.hypot(mx,mz),blend=1-Math.exp(-dt*12),run=clamp((speed-1.65)/2.7);gait=mix(gait,clamp(speed/1.6),blend);
  const nx=speed>.03?mx/speed:0,nz=speed>.03?mz/speed:0;localX=mix(localX,nx,blend);localZ=mix(localZ,nz,blend);
  const yaw=Math.atan2(localX,localZ||.00001),directionYaw=speed>.07?yaw:0,sideWeight=clamp(Math.abs(localX)*1.25)*gait,backWeight=clamp(-localZ)*gait,cycleDuration=mix(mix(1.33,.72,run),.44,sideWeight);
  phase=(phase+dt*clamp(speed/1.5)*(1+.10*backWeight)/cycleDuration)%1;
  const idle=sample('Idle_Loop',(clock/2.5)%1),walkFrame=sample('Walk_Loop',phase),jog=sample('Jog_Fwd_Loop',phase),sprint=sample('Sprint_Loop',phase);
  const moving=blendFrames(blendFrames(walkFrame,jog,clamp(run*1.8)),sprint,clamp((run-.55)/.45)),frame=blendFrames(idle,moving,gait);
  const hip=joint(frame,'hips'),chest=joint(frame,'chest'),torso=chest.clone().sub(hip).normalize(),ready=locked?1:0;
  const hipYaw=torsoYaw(frame,'hipR','hipL'),chestYaw=torsoYaw(frame,'shoulderR','shoulderL');
  const lateral=Math.sin(phase*Math.PI*2)*gait,forward=Math.max(0,localZ);
  resetRoot();pelvis.position.set(.030*lateral+.055*localX*gait,.72+(hip.y-.89)*.74-.025*ready-.045*sideWeight-.025*backWeight,0);
  pelvis.quaternion.copy(q(.05*forward*run-.09*backWeight,hipYaw*.85+.17*localX*gait,-.07*lateral-.17*localX*gait));
  spine.quaternion.copy(q(Math.atan2(torso.z,torso.y)*(.6+.35*forward)-.13*backWeight,chestYaw-hipYaw-.13*localX*gait,-Math.atan2(torso.x,torso.y)*.8-.12*localX*gait));
  head.quaternion.copy(q(-.12*run*forward,-.08*chestYaw,.02*lateral));
  for(const l of limbs){const side=l.s===-1?'R':'L',ank=joint(frame,'ankle'+side),thigh=joint(frame,'hip'+side),toe=joint(frame,'toe'+side),step=ank.clone().sub(thigh);const path=V(step.x*.70,0,step.z*.74).applyAxisAngle(Y,directionYaw);
   const foot=V(l.s*(.145+.022*ready)+path.x,.115+(ank.y-.105)*.72,path.z);const footDir=toe.clone().sub(ank);const pitch=Math.max(-.48,Math.min(.80,Math.atan2(-footDir.y,Math.hypot(footDir.x,footDir.z))-.48))*gait;
   foot.y=Math.max(.090,foot.y)+Math.max(0,pitch)*.035;const lead=l.s===Math.sign(localX),p=(phase+(lead?0:.5))%1,reach=p<.55?1-smooth(p/.55):smooth((p-.55)/.45),lift=p<.55?0:Math.sin(Math.PI*(p-.55)/.45),sign=Math.sign(localX)||1;
   const sideFoot=V(l.s*(.17+.07*ready)+sign*(lead?.09+.17*reach:-.05+.12*reach),.115+lift*(lead?.18:.13),l.s*.04+.055*Math.sin(p*Math.PI*2));foot.lerp(sideFoot,sideWeight);solveLeg(l,foot,pelvis.position,pelvis.quaternion,mix(pitch,.18*lift,sideWeight));
   l.shoulder.quaternion.copy(q(l.s===-1?-.27:-.10,0,l.s*(.08+.07*ready)));l.elbow.quaternion.copy(q(l.s===-1?-.72:-.25,0,l.s*.025));if(l.hand)l.hand.quaternion.identity();
  }
  sourceArms(frame,.93,.53);for(const l of limbs){const swing=Math.sin(phase*Math.PI*2+(l.s===1?Math.PI:0));if(sideWeight>.01){l.shoulder.quaternion.slerp(q(-.42+.30*swing,.13*localX,l.s*.20-.19*localX),sideWeight*.75);l.elbow.quaternion.slerp(q(-.90-.31*Math.max(0,swing),0,l.s*.055),sideWeight*.80);}if(backWeight>.01){l.shoulder.quaternion.slerp(q(-.31+.29*swing,0,l.s*.16),backWeight*.55);l.elbow.quaternion.slerp(q(-.72-.26*Math.max(0,swing),0,0),backWeight*.65);}}if(staff)staff.quaternion.copy(q(.13+.10*gait,0,-.08));if(cape)cape.quaternion.copy(q(-.06-.20*run*gait+.055*lateral,.07*localX*gait,.04*localX*gait));gear.update(clock,gait,false);
 }
 function startCast(){stopCast();castTime=0;castAction=true;}
 function cast(dt,mx,mz,locked){if(!castAction)startCast();castTime+=dt;walk(dt,mx,mz,locked);const p=clamp(castTime/castDuration),gather=smooth(p/.42),release=smooth((p-.48)/.52),strength=gather*(1-.20*release);
  const external=sample('Spell_Simple_Shoot',p);sourceArms(external,.65*strength,.18*strength);spine.quaternion.multiply(q(-.075*strength,.14*strength,-.035*strength));head.quaternion.multiply(q(-.04*strength,-.06*strength,0));
  for(const l of limbs){if(l.s===-1){l.shoulder.quaternion.slerp(q(-.46-.58*release,-.08,-.16),strength);l.elbow.quaternion.slerp(q(-1.18+.62*release,0,-.04),strength);}else{l.shoulder.quaternion.slerp(q(-.45,.21,.32),strength*.62);l.elbow.quaternion.slerp(q(-.94,0,.07),strength*.62);}}
  gear.update(clock,Math.min(1,Math.hypot(mx,mz)/3.5),false,strength);return p>=1;}
 function stopCast(){castAction=null;mixer.stopAllAction();}
 function startRoll(dx,dz){stopCast();rollDir.set(dx,0,dz).normalize();if(!rollDir.lengthSq())rollDir.set(0,0,1);}
 function roll(dt,p){clock+=dt;resetRoot();if(rollDir.z<-.65){backflip(p);return;}const f=sample('Roll',p),hips=joint(f,'hips'),up=joint(f,'chest').sub(hips).normalize(),right=joint(f,'shoulderL').sub(joint(f,'shoulderR')).normalize(),forward=right.clone().cross(up).normalize();right.copy(up.clone().cross(forward).normalize());const heading=Math.atan2(rollDir.x,rollDir.z),turn=q(0,heading,0);const orient=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,forward));root.quaternion.copy(turn.clone().multiply(orient));pelvis.position.set(0,.74,0);const center=pelvis.position.clone().applyQuaternion(root.quaternion);root.position.set(-center.x,Math.max(.15,hips.y*.74+.06)-center.y,-center.z);
  for(const l of limbs){const side=l.s===-1?'R':'L';boneDir(l.hip,dir(f,'hip'+side,'knee'+side).applyQuaternion(turn));boneDir(l.knee,dir(f,'knee'+side,'ankle'+side).applyQuaternion(turn));const foot=dir(f,'ankle'+side,'toe'+side).applyQuaternion(turn);model.updateWorldMatrix(true,true);const localFoot=foot.applyQuaternion(model.getWorldQuaternion(new T.Quaternion())).applyQuaternion(l.ankle.parent.getWorldQuaternion(new T.Quaternion()).invert());l.ankle.quaternion.setFromUnitVectors(V(0,0,1),localFoot.normalize());if(l.toe)l.toe.rotation.x=0;boneDir(l.shoulder,dir(f,'shoulder'+side,'elbow'+side).applyQuaternion(turn));boneDir(l.elbow,dir(f,'elbow'+side,'hand'+side).applyQuaternion(turn));}
  if(cape)cape.quaternion.copy(q(-.35*Math.sin(Math.PI*p),0,0));gear.update(clock,1,true);
 }
 function backflip(p){
 const crouch=p<.18?smooth(p/.12)*(1-smooth((p-.12)/.06)):p>.82?smooth((p-.82)/.09)*(1-smooth((p-.91)/.09)):0;
 const flight=clamp((p-.16)/.69),air=Math.sin(Math.PI*flight),tuck=smooth((flight-.08)/.20)*(1-smooth((flight-.70)/.23));
 root.quaternion.copy(q(-Math.PI*2*smooth(flight),0,0));pelvis.position.set(0,.74-.17*crouch,0);
 const center=pelvis.position.clone().applyQuaternion(root.quaternion);root.position.set(-center.x,.74-.17*crouch+.92*air-center.y,-center.z);
 pelvis.quaternion.copy(q(.10*crouch,0,0));spine.quaternion.copy(q(.22*tuck+.12*crouch,0,0));head.quaternion.copy(q(.12*tuck,0,0));
 const swing=Math.sin(Math.PI*clamp(p/.36));
 for(const l of limbs){l.hip.quaternion.copy(q(-1.17*tuck-.47*crouch,0,l.s*.055));l.knee.quaternion.copy(q(1.91*tuck+.84*crouch,0,0));l.ankle.quaternion.copy(q(-.69*tuck-.37*crouch,0,0));if(l.toe)l.toe.rotation.x=.17*air;
 l.shoulder.quaternion.copy(q(-.22-1.46*swing-.66*tuck,0,l.s*(.14+.10*air)));l.elbow.quaternion.copy(q(-.40-.82*tuck,0,l.s*.045));}
 if(cape)cape.quaternion.copy(q(-.62*air,0,0));gear.update(clock,1,true);
 }
 return {walk,cast,startCast,stopCast,startRoll,roll,castDuration};
}
