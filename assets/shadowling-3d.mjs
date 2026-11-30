// Articulated low-poly Shadowling, based on the original violet-clawed minion.
// Front is +Z. All pieces are 3D meshes with local joint transforms.
export function createShadowling(T){
 const root=new T.Group();root.name='Shadowling';
 const mats=[0x292337,0x382b49,0x483653,0x584061,0x1d1828].map(color=>new T.MeshStandardMaterial({color,roughness:1,flatShading:true,side:T.DoubleSide}));
 const glow=new T.MeshStandardMaterial({color:0xc75bff,emissive:0xb522ef,emissiveIntensity:1.05,roughness:.65,side:T.DoubleSide});
 const eye=new T.MeshStandardMaterial({color:0xefb3ff,emissive:0xd14aff,emissiveIntensity:1.3,side:T.DoubleSide});
 function joint(p,x,y,z,name){const g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g}
 const faceted=new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true,side:T.DoubleSide});
 function shape(p,pts,faces,name,material=mats){const positions=[],colors=[],geo=new T.BufferGeometry(),multi=Array.isArray(material);for(let i=0;i<faces.length;i++){const a=faces[i];for(let j=1;j<a.length-1;j++){const c=multi?material[1].color.clone().lerp(material[(i*7+j*3)%material.length].color,.30):null;for(const k of [a[0],a[j],a[j+1]]){positions.push(...pts[k]);if(c)colors.push(c.r,c.g,c.b)}}}geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));if(multi)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();const m=new T.Mesh(geo,multi?faceted:material);m.name=name;p.add(m);return m}
 // Faceted taper along an arbitrary curved centreline; sections stay perpendicular
 // to the limb, so silhouettes remain solid when the creature turns.
 function taper(p,points,radii,name,n=8){const vs=[],fs=[];for(let i=0;i<points.length;i++){const c=new T.Vector3(...points[i]),d=new T.Vector3(...points[Math.min(i+1,points.length-1)]).sub(new T.Vector3(...points[Math.max(i-1,0)])).normalize(),u=new T.Vector3(0,0,1);if(Math.abs(d.dot(u))>.93)u.set(1,0,0);u.addScaledVector(d,-u.dot(d)).normalize();const v=d.clone().cross(u);const r=Array.isArray(radii[i])?radii[i]:[radii[i],radii[i]];for(let k=0;k<n;k++){const a=k*2*Math.PI/n+Math.PI/6;vs.push(c.clone().addScaledVector(u,Math.cos(a)*r[0]).addScaledVector(v,Math.sin(a)*r[1]).toArray())}}for(let i=0;i<points.length-1;i++)for(let k=0;k<n;k++){const a=i*n+k,b=i*n+(k+1)%n;fs.push([a,b,b+n,a+n])}fs.push(Array.from({length:n},(_,k)=>n-1-k));fs.push(Array.from({length:n},(_,k)=>(points.length-1)*n+k));return shape(p,vs,fs,name)}
 // Rounded low-poly joint core spans both limb ends throughout their rotation.
 function jointCore(p,name,rx,ry,rz){const mesh=new T.Mesh(new T.SphereGeometry(1,10,6),mats[1]);mesh.name=name;mesh.scale.set(rx,ry,rz);p.add(mesh);return mesh}
 function shard(p,a,b,w,d,name){const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),u=new T.Vector3(0,0,1);if(Math.abs(v.clone().normalize().dot(u))>.95)u.set(0,1,0);u.cross(v).normalize().multiplyScalar(w);const n=v.clone().cross(u).normalize().multiplyScalar(d);const c=A.clone().lerp(B,.22);return shape(p,[A.toArray(),c.clone().add(u).toArray(),c.clone().add(n).toArray(),c.clone().sub(u).toArray(),c.clone().sub(n).toArray(),B.toArray()],[[0,1,2],[0,2,3],[0,3,4],[0,4,1],[1,5,2],[2,5,3],[3,5,4],[4,5,1]],name)}
 function fissure(p,pts,width,name){const v=[],fs=[];for(let i=0;i<pts.length;i++){const [x,y,z]=pts[i],w=width*(i===0||i===pts.length-1?.2:1);v.push([x-w,y,z],[x+w,y,z]);if(i){const a=(i-1)*2;fs.push([a,a+1,a+3,a+2])}}return shape(p,v,fs,name,glow)}
 const pelvis=joint(root,0,.96,0,'Pelvis'),torso=joint(pelvis,0,.11,0,'Spine');
 taper(pelvis,[[0,-.13,0],[0,.03,0],[0,.16,-.02]],[[.17,.25],[.20,.29],[.16,.18]],'Angular pelvis');
 taper(torso,[[0,0,0],[0,.19,.025],[0,.43,.06],[0,.60,.09]],[[.13,.15],[.19,.22],[.23,.36],[.17,.22]],'Hunched faceted torso',8);
 fissure(torso,[[-.06,.51,.259],[.025,.40,.299],[.006,.29,.244],[.09,.20,.207],[.05,.10,.181]],.018,'Violet chest fracture');
 fissure(torso,[[.025,.40,.301],[.15,.45,.248],[.23,.46,.19]],.012,'Branching fracture');
 for(const s of [-1,1]){
  shard(torso,[s*.22,.43,.10],[s*.47,.32,.19],.16,.09,'Pointed shoulder carapace');
  shard(torso,[s*.18,.47,-.05],[s*.41,.57,-.25],.105,.08,'Back shoulder spike');
  shard(pelvis,[s*.20,.09,.03],[s*.34,-.23,.14],.13,.08,'Jagged hip shell');
  shard(pelvis,[s*.13,.06,.12],[s*.12,-.35,.22],.10,.075,'Hip blade');
 }
 const head=joint(torso,0,.59,.14,'Head');
 taper(head,[[0,-.10,.03],[0,.04,.08],[0,.23,.02],[0,.35,-.06]],[[.12,.13],[.20,.235],[.24,.27],[.17,.18]],'Angular shadow head',8);
 // A black angular mask, not a human face.
 shape(head,[[-.22,.15,.198],[0,.22,.282],[.22,.15,.198],[.18,-.02,.224],[0,-.12,.255],[-.18,-.02,.224]],[[0,1,5],[1,2,3],[1,3,4],[1,4,5]],'Dark face',mats[4]);
 for(const s of [-1,1]){
  shape(head,[[s*.045,.072,.285],[s*.165,.148,.251],[s*.18,.094,.247],[s*.106,.047,.283]],[[0,1,2,3]],'Violet almond eye',eye);
  shard(head,[s*.12,.25,.11],[s*.21,-.03,.275],.105,.075,'Jagged brow crest');
  taper(head,[[s*.15,.20,-.07],[s*.29,.34,-.18],[s*.43,.47,-.39],[s*.49,.61,-.38],[s*.57,.57,-.51]],[[.16,.17],[.14,.13],[.09,.085],[.042,.05],[.003,.003]],'Swept crooked horn',5);
  shard(head,[s*.15,.12,-.08],[s*.33,.015,-.26],.11,.07,'Side head spike');
 }
 const arms=[],legs=[];
 for(const s of [-1,1]){
  const shoulder=joint(torso,s*.32,.43,.02,'Shoulder '+s);
  taper(shoulder,[[0,0,0],[s*.06,-.19,.02],[s*.11,-.40,.025]],[[.15,.16],[.12,.13],[.085,.09]],'Long upper arm');
  const elbow=joint(shoulder,s*.11,-.40,.025,'Elbow '+s);
  jointCore(elbow,'Continuous elbow joint',.104,.13,.108);
  taper(elbow,[[0,0,0],[s*.065,-.18,.035],[s*.065,-.38,.10]],[[.095,.11],[.15,.13],[.08,.07]],'Faceted forearm');
  fissure(elbow,[[s*.02,-.07,.09],[s*.115,-.19,.155],[s*.055,-.27,.146],[s*.09,-.34,.14]],.014,'Forearm corruption');
  shard(elbow,[s*.04,-.08,0],[s*.23,.025,-.12],.095,.065,'Elbow spur');
  const wrist=joint(elbow,s*.065,-.38,.10,'Claw '+s);
  jointCore(wrist,'Continuous wrist joint',.085,.105,.088);
  // Front is +Z: the dorsal hand faces forward, the palm and curled claw tips face -Z.
  // Build mirrored thumbs directly on the medial (-s) edge, rather than rotating
  // the whole wrist by 180 degrees (which would swap the thumb to the outside).
  taper(wrist,[[0,0,0],[0,-.095,-.005],[0,-.16,-.018]],[[.085,.095],[.09,.155],[.066,.133]],'Broad angular palm');
  taper(wrist,[[0,-.026,.047],[0,-.09,.063],[0,-.144,.047]],[[.031,.070],[.035,.123],[.023,.105]],'Dorsal hand ridge',8);
  const fingers=[];
  for(let i=0;i<3;i++){
   const x=(i-1)*.105,knuckle=joint(wrist,x,-.125,-.015,'Finger '+i);
   jointCore(knuckle,'Finger knuckle',.047,.054,.047);
   // Both hands hook toward the body's centre (-s), then back into the palm (-Z).
   // The terminal segment doubles back upward instead of flaring away from the wrist.
   taper(knuckle,[[0,0,0],[x*.08-s*.019,-.093,-.018],[-s*.068,-.158,-.068],[-s*.133,-.174,-.115],[-s*.178,-.143,-.142],[-s*.185,-.105,-.15]],[.047,.039,.031,.022,.012,.003],'Medially curled claw',6);
   fingers.push(knuckle);
  }
  taper(wrist,[[-s*.105,-.052,-.005],[-s*.166,-.098,-.038],[-s*.186,-.145,-.087],[-s*.165,-.159,-.135],[-s*.139,-.135,-.155]],[.049,.042,.03,.018,.003],'Medial opposing claw',6);
  arms.push({shoulder,elbow,wrist,fingers,s});
  const hip=joint(pelvis,s*.19,-.03,0,'Hip '+s);
  jointCore(hip,'Continuous hip joint',.15,.15,.15);
  taper(hip,[[0,.025,-.005],[s*.04,-.13,.078],[s*.07,-.28,.12],[s*.09,-.39,.13],[s*.097,-.425,.133]],[[.155,.18],[.17,.18],[.137,.145],[.112,.12],[.09,.10]],'Bent thigh',10);
  fissure(hip,[[s*.015,-.09,.15],[s*.075,-.22,.245],[s*.02,-.30,.225],[s*.09,-.37,.22]],.014,'Thigh fracture');
  const knee=joint(hip,s*.09,-.39,.13,'Knee '+s);
  jointCore(knee,'Continuous knee joint',.128,.15,.137);
  // Beveled kneecap rides with the shin around the same pivot as the joint core.
  taper(knee,[[0,.09,.045],[0,.025,.105],[0,-.065,.075],[0,-.12,.015]],[[.066,.078],[.085,.105],[.065,.089],[.045,.06]],'Faceted kneecap',8);
  taper(knee,[[0,.055,.025],[0,0,0],[s*.02,-.15,-.075],[s*.037,-.27,-.10],[s*.05,-.38,-.10]],[[.105,.108],[.112,.12],[.106,.11],[.08,.095],[.075,.085]],'Digitigrade shin',10);
  shard(knee,[0,-.05,-.04],[s*.11,-.11,-.17],.052,.043,'Rear knee spike');
  const foot=joint(knee,s*.05,-.38,-.10,'Foot '+s);
  jointCore(foot,'Continuous ankle joint',.081,.105,.085);
  taper(foot,[[0,0,-.04],[0,-.075,.06],[0,-.12,.17]],[[.075,.095],[.085,.135],[.052,.15]],'Angular foot');
  for(let i=0;i<3;i++){const x=(i-1)*.091;taper(foot,[[x,-.09,.10],[x*1.3,-.12,.23],[x*1.55,-.14,.34]],[.05,.038,.003],'Pointed toe',5)}
  // Give the foot an actual heel pad and retain the original forward talons.
  taper(foot,[[0,-.024,-.062],[0,-.083,-.079],[0,-.126,-.052]],[[.062,.077],[.065,.105],[.046,.085]],'Heel pad',8);
  // Cache local sole samples so ankle height can follow the lowest point
  // of the actual rotated foot rather than a guessed ground offset.
  const sole=[];
  foot.updateMatrixWorld(true);
  for(const m of foot.children){if(!m.isMesh)continue;m.updateMatrix();const pos=m.geometry.getAttribute('position');for(let i=0;i<pos.count;i++){const v=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(m.matrix);sole.push([v.y,v.z])}}
  legs.push({hip,knee,foot,s,sole});
 }
 const lerp=(a,b,t)=>a+(b-a)*t;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const smooth=t=>t*t*(3-2*t);
 const phaseAt=(time,period,side)=>((time/period+(side===1?.5:0))%1+1)%1;
 function gait(phase,run){
  const stance=run?.49:.63,stride=run?.34:.25,height=run?.255:.16;
  let z,lift=0,pitch;
  if(phase<stance){
   const q=phase/stance;z=lerp(stride,-stride,q);
   // Heel strike (toes raised), flat support, then heel rise / toe-off.
   if(q<.23)pitch=lerp(-.30,0,smooth(q/.23));
   else if(q<.65)pitch=0;
   else pitch=lerp(0,run?.61:.48,smooth((q-.65)/.35));
  }else{
   const q=(phase-stance)/(1-stance);z=lerp(-stride,stride,smooth(q));
   lift=height*Math.sin(Math.PI*q);
   pitch=q<.42?lerp(run?.61:.48,.10,smooth(q/.42)):lerp(.10,-.30,smooth((q-.42)/.58));
  }
  return {z,lift,pitch};
 }
 // Continuous cubic interpolation with nonzero tangents through intermediate
 // casting poses; only the beginning and end settle to rest.
 function castTrack(t,keys){
  t=clamp(t,0,1);
  let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;
  const [ta,va]=keys[i],[tb,vb]=keys[i+1],dt=tb-ta,u=clamp((t-ta)/dt,0,1);
  const prev=keys[Math.max(0,i-1)],next=keys[Math.min(keys.length-1,i+2)];
  const ma=i===0?0:(vb-prev[1])/(tb-prev[0]);
  const mb=i+1===keys.length-1?0:(next[1]-va)/(next[0]-ta);
  return (2*u*u*u-3*u*u+1)*va+(u*u*u-2*u*u+u)*dt*ma+(-2*u*u*u+3*u*u)*vb+(u*u*u-u*u)*dt*mb;
 }
 function armGait(time,period,side,run){
  // Use the actual opposite foot's fore/aft position, not a free-running
  // sine wave: the walk has asymmetric stance and swing durations.
  const opposite=gait(phaseAt(time,period,-side),run);
  return clamp(opposite.z/(run?.34:.25),-1,1);
 }
 function plantLeg(l,phase,run){
  solveLeg(l,gait(phase,run));
 }
 function solveLeg(l,{z,lift,pitch},ground=0,spread=0){

  const cos=Math.cos(pitch),sin=Math.sin(pitch);
  let low=Infinity;for(const [y,fz] of l.sole)low=Math.min(low,y*cos-fz*sin);
  // Solve the two actual thigh/shin lengths in the sagittal plane.
  // The rest mesh already has a forward thigh and a backward shin.
  const aLen=Math.hypot(.39,.13),bLen=Math.hypot(.38,.10);
  const down=pelvis.position.y-.03+low-lift-ground;
  const d=clamp(Math.hypot(down,z),.10,aLen+bLen-.003);
  const aim=Math.atan2(z,down);
  const a=aim+Math.acos(clamp((aLen*aLen+d*d-bLen*bLen)/(2*aLen*d),-1,1));
  const b=aim-Math.acos(clamp((bLen*bLen+d*d-aLen*aLen)/(2*bLen*d),-1,1));
  const hipX=Math.atan2(.13,.39)-a,kneeX=Math.atan2(-.10,.38)-hipX-b;
  l.hip.rotation.set(hipX,0,l.s*spread);l.knee.rotation.set(kneeX,0,0);
  l.foot.rotation.set(pitch-hipX-kneeX,0,0);
 }
 // One step on the casting-hand side, planted through the rune trace.
 // Return the same foot to its starting location during recovery.
 const castingSide=-1;
 function castingStep(p){
  const out=clamp(p/.23,0,1),back=clamp((p-.79)/.21,0,1);
  const extent=smooth(out)*(1-smooth(back));
  let lift=0,pitch=0;
  if(p<.23){lift=.105*Math.sin(Math.PI*out);pitch=-.19*Math.sin(Math.PI*out)}
  else if(p>.79){lift=.085*Math.sin(Math.PI*back);pitch=.12*Math.sin(Math.PI*back)}
  return {extent,lift,pitch};
 }
 function castLeg(l,step,idleY){
  // Derive the neutral ankle target from the original idle rotations
  // to keep the beginning and end of the cast aligned with the idle pose.
  const a=-.17,b=a+.28;
  const down=.39*Math.cos(a)+.13*Math.sin(a)+.38*Math.cos(b)-.10*Math.sin(b);
  const z0=-.39*Math.sin(a)+.13*Math.cos(a)-.38*Math.sin(b)-.10*Math.cos(b);
  let low=Infinity;for(const [y] of l.sole)low=Math.min(low,y);
  const ground=idleY-.03-down+low;
  const lead=l.s===castingSide;
  solveLeg(l,{z:z0+(lead?.31*step.extent:0)-pelvis.position.z,lift:lead?step.lift:0,pitch:lead?step.pitch:0},ground,.045*(1-step.extent));
 }
 // Match arena.js: 300ms raise, 2200ms rune trace, 520ms recovery.
 // Preserve the authored pose keyframes but allocate real time per phase.
 const castRaise=.30,castTrace=2.20,castRecovery=.52;
 const castDuration=castRaise+castTrace+castRecovery;
 function castProgress(time){
  const t=clamp(time,0,castDuration);
  if(t<=castRaise)return lerp(0,.23,t/castRaise);
  if(t<=castRaise+castTrace)return lerp(.23,.79,(t-castRaise)/castTrace);
  return lerp(.79,1,(t-castRaise-castTrace)/castRecovery);
 }
 function pose(kind,time){
  const w=time*3.2,cast=kind==='Cast'||kind==='BattleCast',walk=kind==='Walk'||kind==='Run',defeat=kind==='Defeat',p=cast?castProgress(time):clamp(time/1.65,0,1),wind=cast?Math.sin(Math.PI*p):0,strike=cast?Math.sin(Math.PI*Math.max(0,(p-.34)/.66)):0,fall=defeat?p*p*(3-2*p):0;
  const run=kind==='Run',period=run?.72:1.08,cycle=time/period*2*Math.PI;
  root.position.y=0;root.rotation.set(0,0,0);
  const idleY=.96+.018*Math.sin(w),step=cast?castingStep(p):null;
  pelvis.position.y=walk?(run?.865:.88)-.013*Math.cos(cycle*2):idleY-.67*fall-(step?.extent||0)*.058;
  // Transfer weight toward the planted front foot without moving the root.
  pelvis.position.z=step?.extent*.105||0;
  // Keep the hip frame level during locomotion so the planted-foot IK is exact.
  pelvis.rotation.set(.08*fall,0,-.12*fall);
  torso.rotation.set((run?.29:.16)+.025*Math.sin(w)-.065*wind+.08*strike+.55*fall,walk?.10*Math.cos(cycle):.07*Math.sin(w*.5)*(1-fall)+.075*wind-.035*strike,walk?.035*Math.sin(cycle):.12*fall-.025*wind);
  head.rotation.set(-.13+.045*wind+.065*strike+.27*fall,.08*Math.sin(w*.6)*(1-fall)-.10*wind,-.04*fall);
  for(const a of arms){
   const s=a.s,breath=.045*Math.sin(w+s);
   const forward=walk?armGait(time,period,s,run):0;
   // X rotation is negative for forward swing (+Z) in this down-pointing rig.
   let shoulderX=-.10,shoulderY=0,shoulderZ=.23,elbowX=-.64-breath,elbowZ=.035;
   let wristX=.065,wristY=-.025,wristZ=-.045;
   let fingerCurl=.20+.025*Math.sin(w);
   if(walk){
    shoulderX=-(run?.72:.49)*forward-.035;
    shoulderZ=run?.105:.13;
    elbowX=-(run?.98:.62)-(run?.36:.30)*forward;
    elbowZ=.025;
    wristX=.055-.085*forward;wristY=-.025;wristZ=-.035;
   }else if(cast){
    // The character's right hand (local -X) alone draws the rune.
    // Reach forward to chest height, trace a curved angular glyph across
    // three points, flick the wrist to release, and return to the idle pose.
    if(s===castingSide){
     shoulderX=castTrack(p,[[0,-.10],[.17,-.72],[.29,-1.05],[.43,-.71],[.55,-.93],[.68,-.62],[.79,-.75],[1,-.10]]);
     shoulderY=castTrack(p,[[0,0],[.17,.02],[.29,.20],[.43,-.25],[.55,.09],[.68,-.18],[.79,-.05],[1,0]]);
     shoulderZ=castTrack(p,[[0,.23],[.17,.16],[.29,.06],[.43,.32],[.55,.12],[.68,.26],[.79,.17],[1,.23]]);
     elbowX=castTrack(p,[[0,-.64],[.17,-1.12],[.29,-1.30],[.43,-1.02],[.55,-1.19],[.68,-.74],[.79,-.48],[1,-.64]]);
     elbowZ=castTrack(p,[[0,.035],[.17,.055],[.29,-.06],[.43,.12],[.55,-.04],[.68,.09],[.79,.015],[1,.035]]);
     // The hand leads the stroke with small, offset flexion, roll and
     // lateral deviation rather than moving as a rigid extension of the arm.
     wristX=castTrack(p,[[0,.065],[.15,-.10],[.25,.24],[.40,-.19],[.53,.24],[.64,-.15],[.74,-.32],[.85,.12],[1,.065]]);
     wristY=castTrack(p,[[0,-.025],[.16,.10],[.28,.27],[.42,-.29],[.55,.22],[.67,-.17],[.77,.08],[1,-.025]]);
     wristZ=castTrack(p,[[0,-.045],[.17,-.12],[.29,.22],[.43,-.21],[.55,.15],[.68,-.16],[.77,.08],[1,-.045]]);
     fingerCurl=castTrack(p,[[0,.20],[.17,.02],[.29,-.24],[.43,-.16],[.55,-.23],[.68,-.12],[.76,-.35],[.88,.10],[1,.20]]);
    }else{
     // Relaxed off-hand: no mirrored trace, no overhead lift. A small
     // elbow and wrist response follows the weight shift of the torso.
     const ease=Math.sin(Math.PI*p)**2;
     shoulderX=-.10-.055*ease;shoulderZ=.23+.035*ease;
     elbowX=-.64-.085*ease;elbowZ=.035+.015*ease;
     wristX=.065+.045*ease;wristY=-.025;wristZ=-.045+.025*ease;
     fingerCurl=.20+.025*ease;
    }
   }else if(defeat){
    shoulderX=-.10+.40*fall;shoulderZ=.23+.10*fall;elbowX=-.64-.20*fall;
   }
   a.shoulder.rotation.set(shoulderX,s*shoulderY,s*shoulderZ);
   a.elbow.rotation.set(elbowX,0,s*elbowZ);
   // Keep wrists nearly aligned to the forearms. Inward claw geometry is
   // independent of the wrist angle, so the entire hand need not turn inward.
   a.wrist.rotation.set(wristX,s*wristY,s*wristZ);
   a.fingers.forEach((f,i)=>{
    f.rotation.x=fingerCurl+.018*Math.sin(w+i)*(cast?Math.sin(Math.PI*p):1);
    f.rotation.z=-s*(.12+.015*Math.sin(w+i)*(cast?Math.sin(Math.PI*p):1));
   });
  }
  for(const l of legs){
   if(walk){plantLeg(l,phaseAt(time,period,l.s),run);continue}
   if(cast){castLeg(l,step,idleY);continue}
   l.hip.rotation.set(-.17-.04*wind-.72*fall,0,l.s*.045);
   l.knee.rotation.set(.28+.075*wind+1.03*fall,0,0);
   l.foot.rotation.set(-.11-.035*wind-.18*fall,0,0);
  }
  if(defeat){root.rotation.z=fall*.65;root.position.y=-.02*fall}
 }
 pose('Idle',0);
 return {root,pose,clips:['Idle','Walk','Run','Cast','Defeat'],durations:{Cast:castDuration,BattleCast:castDuration,Defeat:1.65}};
}
