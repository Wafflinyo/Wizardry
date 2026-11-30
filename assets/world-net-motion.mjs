// Arrival-time interpolation, with bounded extrapolation and teleport handling.
export function addSample(track,pos,stamp,arrival){
 if(!Number.isFinite(stamp))stamp=arrival;
 if(track.samples.length&&stamp<=track.samples.at(-1).stamp)return;
 const prev=track.samples.at(-1);
 if(prev&&(prev.zone!==pos.zone||Math.hypot(pos.x-prev.x,pos.z-prev.z)>6))track.samples=[];
 else if(prev){const delta=Math.max(80,Math.min(900,stamp-prev.stamp));track.interval=(track.interval||200)*.75+delta*.25}
 track.samples.push({...pos,stamp,arrival});
 if(track.samples.length>12)track.samples.shift();
}
export function sampleMotion(track,now){
 const samples=track.samples,last=samples.at(-1);if(!last)return null;
 const delay=Math.max(160,Math.min(650,(track.interval||200)*1.15)),t=last.stamp+Math.max(0,now-last.arrival)-delay;
 while(samples.length>2&&samples[1].stamp<t)samples.shift();
 if(t<=samples[0].stamp)return {...samples[0]};
 for(let i=1;i<samples.length;i++){
  const a=samples[i-1],b=samples[i];if(t>b.stamp)continue;
  const k=Math.max(0,Math.min(1,(t-a.stamp)/Math.max(1,b.stamp-a.stamp))),yaw=a.yaw+Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw))*k;
  return {...b,x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k,yaw};
 }
 const before=samples.at(-2);if(!before||!last.walking)return {...last};
 const age=Math.min(160,Math.max(0,t-last.stamp)),dt=Math.max(80,last.stamp-before.stamp),dx=(last.x-before.x)/dt,dz=(last.z-before.z)/dt,cap=Math.min(1,.0042/Math.max(.000001,Math.hypot(dx,dz)));
 return {...last,x:last.x+dx*age*cap,z:last.z+dz*age*cap};
}
export function fieldSlot(center,x,y){const yaw=Math.atan2(8,20),sin=14/Math.hypot(8,14,20),lx=(x-500)*.019,lz=(y-365)*.019/sin;return {x:center.x+lx*Math.cos(yaw)+lz*Math.sin(yaw),z:center.z-lx*Math.sin(yaw)+lz*Math.cos(yaw)}}
