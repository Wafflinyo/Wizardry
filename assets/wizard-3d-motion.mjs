// Battle-only animation clips. The original Idle and Cast clips stay untouched.
export function addBattleAnimations(T,animations){
 if(animations.some(c=>c.name==='BattleIdle'))return animations;
 const idle=T.AnimationClip.findByName(animations,'Idle'),cast=T.AnimationClip.findByName(animations,'Cast');
 if(!idle||!cast)throw Error('Missing wizard animation clips');
 const down=new T.Vector3(0,-1,0),forward=new T.Vector3(0,0,1),axisY=new T.Vector3(0,1,0);
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const lerp=(a,b,t)=>a+(b-a)*t;
 const normalize=s=>s.toLowerCase().replace(/[^a-z0-9-]/g,'');
 const trackKey=t=>normalize(t.name.slice(0,t.name.lastIndexOf('.')))+t.name.slice(t.name.lastIndexOf('.'));
 const trackMap=clip=>new Map(clip.tracks.map(t=>[trackKey(t),t.createInterpolant()]));
 const idleMap=trackMap(idle),castMap=trackMap(cast);
 // Analytic two-bone IK: each ankle target is stationary except during the
 // deliberate step and retreat. Knees bend forward, boots stay level.
 function solveLeg(sign,pelvis,foot,angle){
  const hip=new T.Vector3(pelvis.x+sign*.145,pelvis.y-.025,pelvis.z);
  const delta=foot.clone().sub(hip);
  const length=Math.max(.02,Math.min(.629,delta.length()));
  const dir=delta.normalize(),a=.32,b=.31;
  const along=(a*a-b*b+length*length)/(2*length);
  const bend=forward.clone().addScaledVector(dir,-forward.dot(dir)).normalize();
  const knee=hip.clone().addScaledVector(dir,along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
  const thighDir=knee.clone().sub(hip).normalize(),shinDir=foot.clone().sub(knee).normalize();
  const hipQ=new T.Quaternion().setFromUnitVectors(down,thighDir);
  const shinQ=new T.Quaternion().setFromUnitVectors(down,shinDir);
  const kneeQ=hipQ.clone().invert().multiply(shinQ);
  const ankleQ=shinQ.clone().invert().multiply(new T.Quaternion().setFromAxisAngle(axisY,angle));
  return [hipQ,kneeQ,ankleQ];
 }
 function pose(time,casting){
  const p=casting?time/cast.duration:0;
  // Forward foot lifts, travels and lands before the original staff gesture.
  const step=smooth(p/.24),retreat=smooth((p-.77)/.23),stride=step*(1-retreat);
  const lift=p<.24?Math.sin(Math.PI*Math.min(1,p/.24))*.065:p>.77?Math.sin(Math.PI*Math.min(1,(p-.77)/.23))*.065:0;
  const breath=casting?0:Math.sin(time*Math.PI*2/idle.duration)*.003;
  const pelvis=new T.Vector3(-.018*stride,.70-.012*stride+breath,.105*stride);
  const result=new Map([['pelvis.position',pelvis.toArray()]]);
  for(const sign of [-1,1]){
   const lead=sign===-1;
   const foot=new T.Vector3(sign*.224,.115+(lead?lift:0),lead?.045+.235*stride:-.045);
   const qs=solveLeg(sign,pelvis,foot,sign*.10);
   for(const [i,name] of ['hip','knee','ankle'].entries())result.set(name+sign+'.quaternion',qs[i].toArray());
  }
  return result;
 }
 function make(casting){
  const source=casting?cast:idle,duration=source.duration,steps=Math.ceil(duration*40),times=Array.from({length:steps+1},(_,i)=>duration*i/steps);
  const data=source.tracks.map(t=>({track:t,values:[]}));
  for(const time of times){
   const p=time/duration,adjust=pose(time,casting);
   // The original upper-body cast starts after the lead foot lands.
   const sample=casting?(p<.24?lerp(0,.30,p/.24):p<.77?lerp(.30,2.45,(p-.24)/.53):lerp(2.45,cast.duration,(p-.77)/.23)):time;
   for(const d of data){
    const k=trackKey(d.track);
    let values=adjust.get(k)||Array.from((casting?castMap:idleMap).get(k).evaluate(sample));
    if(k==='spine.quaternion'){
     const q=new T.Quaternion().fromArray(values),lean=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.045);
     q.multiply(lean);values=q.toArray();
    }
    d.values.push(...values);
   }
  }
  for(const required of ['pelvis.position','hip-1.quaternion','hip1.quaternion','knee-1.quaternion','knee1.quaternion','ankle-1.quaternion','ankle1.quaternion']){
   if(!data.some(d=>trackKey(d.track)===required))throw Error('Battle rig missing '+required);
  }
  return new T.AnimationClip(casting?'BattleCast':'BattleIdle',duration,data.map(d=>new d.track.constructor(d.track.name,times,d.values)));
 }
 animations.push(make(false),make(true));return animations;
}
