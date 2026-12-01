// Low-poly articulated manor enemies, shared by overworld and battle.
export function createManorEnemy(T,variant){
 const root=new T.Group(),body=new T.Group();root.add(body);const magma=variant==='magmaGolem';
 const mat=(c,e=0,i=0)=>new T.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:i,roughness:.85,flatShading:true});
 const hot=mat(0xffb548,0xff5700,1.4),lava=mat(0xff4e19,0xd82c09,1.1),red=mat(0x8e261b,0x66140a,.38),red2=mat(0xb43823,0x761b0c,.42),crust=mat(0x481f21,0x40110b,.24),blue=mat(0x419cff,0x1679ff,.9),ice=mat(0xb4efff,0x7acfff,1.3),dark=mat(0x26406d,0x10254e,.4);
 const add=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
 const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
 const stone=(p,x,y,z,sx,sy,sz,m=red)=>{const o=add(p,new T.DodecahedronGeometry(1,0),m,x,y,z);o.scale.set(sx,sy,sz);return o};
 const rod=(p,a,b,r,m)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),o=add(p,new T.CylinderGeometry(r,r,d.length(),5),m);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o};
 // Actual interlocking molten and volcanic rock surfaces, no custom shader.
 const rocks=[],flowTemplates=[];
 const flowMat=new T.MeshStandardMaterial({vertexColors:true,emissive:0xff4208,emissiveIntensity:.47,roughness:.43,flatShading:true,side:T.DoubleSide});
 const rockMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true,side:T.DoubleSide});
 const coalColors=[0x55170e,0x7b2415,0x96351c,0x3d1410,0xad3c1e].map(x=>new T.Color(x));
 const flowColors=[0xbd2106,0xff5007,0xffa021,0xffd45a].map(x=>new T.Color(x));
 let seed=19;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 function makeRockTemplate(phase){
  const rockPos=[],rockCol=[],lavaPos=[],lavaCol=[],flowData=[];
  const rows=12,sectors=5,tau=Math.PI*2;
  // Irregular angular shape and wide, branching-looking channels running from crown to base.
  function vertex(row,sector,u){
   const lat=Math.PI*row/rows,center=sector*tau/sectors+phase+.24*Math.sin(lat*3.1+sector*1.7+phase)+.09*Math.sin(lat*7.2+sector);
   const next=(sector+1)*tau/sectors+phase+.24*Math.sin(lat*3.1+(sector+1)%sectors*1.7+phase)+.09*Math.sin(lat*7.2+(sector+1)%sectors);
   const theta=center+(next-center)*u;
   const radius=1+Math.sin(lat)*(.072*Math.sin(theta*3+lat*4+phase)+.045*Math.cos(theta*5-lat*6));
   return [Math.sin(lat)*Math.cos(theta)*radius,Math.cos(lat)*radius,Math.sin(lat)*Math.sin(theta)*radius];
  }
  const width=(row,sector)=>.42+.11*Math.sin(row*.92+sector*2.1+phase)+.065*Math.cos(row*1.7-sector);
  function emit(list,col,points,colors,flows){for(let j=0;j<3;j++){list.push(...points[j]);const q=colors[j];col.push(q.r,q.g,q.b);if(flows)flowData.push(flows[j]);}}
  for(let row=0;row<rows;row++)for(let sector=0;sector<sectors;sector++){
   // Molten strips occupy about 40–55% of each section; varied widths create thick lava flows.
   const w0=width(row,sector),w1=width(row+1,sector);
   const bounds0=[0,w0*.19,w0*.50,w0*.82,w0,Math.min(.94,(w0+1)*.5),1];
   const bounds1=[0,w1*.19,w1*.50,w1*.82,w1,Math.min(.94,(w1+1)*.5),1];
   for(let k=0;k<6;k++){
    const points=[vertex(row,sector,bounds0[k]),vertex(row+1,sector,bounds1[k]),vertex(row+1,sector,bounds1[k+1]),vertex(row,sector,bounds0[k+1])];
    for(const ids of [[0,1,2],[0,2,3]]){
     if(k<4){
      const band=[0,1,3,1,0],a=band[k],b=band[k+1],colors=[flowColors[a],flowColors[a],flowColors[b],flowColors[b]];
      emit(lavaPos,lavaCol,ids.map(i=>points[i]),ids.map(i=>colors[i]),ids.map(i=>({y:points[i][1],band:i<2?a:b,phase:sector*1.7+phase})));
     }else{
      const shade=coalColors[Math.floor(rand()*coalColors.length)];emit(rockPos,rockCol,ids.map(i=>points[i]),[shade,shade,shade]);
     }
    }
   }
  }
  function geometry(pos,col){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g;}
  return {rock:geometry(rockPos,rockCol),lava:geometry(lavaPos,lavaCol),flowData};
 }
 function boulder(p,x,y,z,sx,sy,sz){
  const g=group(p,x,y,z);g.scale.set(sx,sy,sz);
  const index=rocks.length%4;if(!flowTemplates[index])flowTemplates[index]=makeRockTemplate(index*.93);
  const template=flowTemplates[index];
  add(g,template.rock,rockMat);add(g,template.lava,flowMat);
  g.rotation.y=index*.49;rocks.push(g);return g;
 }
 let lastFlow=-Infinity;
 function updateMolten(t){
  if(Math.abs(t-lastFlow)<.065)return;lastFlow=t;
  for(const template of flowTemplates){if(!template)continue;const a=template.lava.getAttribute('color');for(let i=0;i<a.count;i++){
   const q=template.flowData[i],pulse=Math.pow(.5+.5*Math.sin(q.y*9+t*2.7+q.phase),3),base=flowColors[q.band],bright=flowColors[Math.min(3,q.band+1)],v=.25+.65*pulse;
   a.setXYZ(i,base.r+(bright.r-base.r)*v,base.g+(bright.g-base.g)*v,base.b+(bright.b-base.b)*v);
  }a.needsUpdate=true;}
 }
 const arms=[],legs=[],head=group(body,0,magma?1.97:1.05,0),torso=group(body,0,magma?1.33:.73,0);
 let tail=null;const debris=group(root);debris.visible=false;const pieces=[];
 if(magma){
  boulder(torso,0,0,0,.52,.55,.37);boulder(body,0,.80,0,.37,.25,.29);const skull=boulder(head,0,0,0,.37,.34,.32);
  // The torso retains the same flowing surface as the limbs; no separate bright chest orb.
  for(const s of [-1,1]){
   // Sculpted dark brow and wedge sockets are proud of the molten surface.
   const socketMat=new T.MeshStandardMaterial({color:0x25090a,roughness:1,flatShading:true,side:T.DoubleSide});
   const eyeMat=new T.MeshBasicMaterial({color:0xff101c,side:T.DoubleSide,toneMapped:false});
   const edgeMat=new T.MeshBasicMaterial({color:0xff5555,side:T.DoubleSide,toneMapped:false});
   function wedge(vertices,z,depth,material){
    const shape=new T.Shape();vertices.forEach(([x,y],i)=>i?shape.lineTo(s*x,y):shape.moveTo(s*x,y));shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false});return add(head,geo,material,0,0,z);
   }
   wedge([[.015,-.066],[.275,.127],[.259,-.057]],.276,.085,socketMat);
   wedge([[.043,-.041],[.245,.099],[.224,-.039]],.363,.012,eyeMat);
   wedge([[.055,-.033],[.229,.084],[.220,.061]],.377,.004,edgeMat);
   // Heavy angled brow ridge, extending into the skull rather than hovering.
   wedge([[.014,-.015],[.277,.154],[.262,.203],[.008,.043]],.258,.082,socketMat);
   boulder(head,s*.22,-.16,.10,.145,.12,.14);
   const shoulder=group(torso,s*.45,.27,0),elbow=group(shoulder,s*.11,-.37,0),wrist=group(elbow,s*.06,-.34,.018);
   boulder(shoulder,s*.10,-.08,0,.27,.30,.27);stone(elbow,0,0,0,.17,.15,.17,lava);boulder(elbow,s*.035,-.17,0,.22,.24,.22);boulder(wrist,0,-.12,.025,.25,.20,.25);arms.push({shoulder,elbow,wrist});
   const hip=group(body,s*.23,.79,0),knee=group(hip,0,-.34,0),ankle=group(knee,0,-.32,0),toe=group(ankle,0,-.035,.15);
   boulder(hip,0,-.15,0,.22,.24,.22);stone(knee,0,0,0,.155,.14,.16,lava);boulder(knee,0,-.15,0,.19,.23,.19);boulder(ankle,0,-.055,.035,.23,.13,.19);boulder(toe,0,0,.09,.22,.11,.17);legs.push({hip,knee,ankle,toe});
  }

 }else{
  stone(torso,0,0,0,.22,.30,.20,blue);stone(head,0,0,0,.24,.25,.22,ice);
  for(const s of [-1,1]){
   stone(head,s*.085,.03,.205,.041,.047,.02,dark);
   // Arms hang from the shoulders; upper arm, forearm and hand have separate pivots.
   const shoulder=group(torso,s*.19,.07,0),elbow=group(shoulder,s*.065,-.19,0),wrist=group(elbow,s*.028,-.18,0);
   stone(shoulder,s*.035,-.085,0,.096,.135,.09,blue);stone(elbow,0,0,0,.077,.076,.075,ice);
   stone(elbow,s*.014,-.085,0,.081,.115,.078,blue);stone(wrist,0,-.027,.01,.086,.105,.073,ice);arms.push({shoulder,elbow,wrist});
  }
  const crown=add(head,new T.ConeGeometry(.13,.30,5),blue,0,.27,-.025);crown.rotation.z=.22;
  // Thick, faceted lightning bolt silhouette instead of the old cone-shaped tail.
  tail=group(torso,0,-.20,0);
  const boltShape=new T.Shape();boltShape.moveTo(-.12,.06);boltShape.lineTo(.13,.06);boltShape.lineTo(.015,-.20);boltShape.lineTo(.14,-.20);boltShape.lineTo(-.15,-.57);boltShape.lineTo(-.045,-.30);boltShape.lineTo(-.19,-.30);boltShape.closePath();
  const geo=new T.ExtrudeGeometry(boltShape,{depth:.13,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:1,steps:1});geo.translate(0,0,-.065);add(tail,geo,blue);
  const inset=geo.clone();inset.scale(.63,.87,.55);add(tail,inset,ice,0,-.025,.065);

 }
 // Independent pieces are transformed from the collapsing rig at impact.
 if(magma)for(const rock of rocks){const p=rock.clone(true);debris.add(p);pieces.push({source:rock,mesh:p});}
 const durations={Idle:2.4,Walk:1.16,Run:.78,Cast:2.5,Defeat:2.15};
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const firePath=[[12.9,1.6],[13.3,5.4],[15.7,9.2],[15.4,12.7],[18.6,9.8],[18.3,5.2],[21.1,10],[21.8,15.6],[19.4,20],[13,22.5],[7.4,21.8],[4.1,18.6],[4.7,12.6],[8.4,6.3],[8.2,10.8],[11.5,11.1],[12.5,8.6],[11.5,5.9],[12.9,1.6]];
 const lightningPath=[[13.2,1.2],[4.7,13.2],[11.1,13.2],[10.1,22.8],[19.3,9.1],[12.9,9.1],[13.2,1.2]];
 function pathPoint(path,t,smooth){const lengths=path.slice(1).map((b,i)=>Math.hypot(b[0]-path[i][0],b[1]-path[i][1])),total=lengths.reduce((s,x)=>s+x,0);let d=clamp(t)*total,i=0;while(i<lengths.length-1&&d>lengths[i]){d-=lengths[i++]}const u=d/lengths[i],a=path[i],b=path[i+1];if(!smooth)return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];const q=path[Math.max(0,i-1)],r=path[Math.min(path.length-1,i+2)];return [0,1].map(k=>.5*((2*a[k])+(-q[k]+b[k])*u+(2*q[k]-5*a[k]+4*b[k]-r[k])*u*u+(-q[k]+3*a[k]-3*b[k]+r[k])*u*u*u));}
 // Solve leg pose in the sagittal plane. +Z is the direction of the face and travel.
 // Swing foot moves from rear to front; planted foot travels backward relative to the moving body.
 function legPose(l,z,down,footAngle){
  const L1=.34,L2=.32,d=Math.min(L1+L2-.002,Math.max(.12,Math.hypot(z,down))),k=Math.acos(clamp((d*d-L1*L1-L2*L2)/(2*L1*L2),-1,1));
  l.hip.rotation.x=-Math.atan2(z,down)-Math.atan2(L2*Math.sin(k),L1+L2*Math.cos(k));
  l.knee.rotation.x=k;l.ankle.rotation.x=footAngle-l.hip.rotation.x-k;l.toe.rotation.x=Math.max(0,footAngle)*.45;
 }
 // Two-joint arm IK: draw the elemental outline with the casting hand, keeping the elbow bent.
 function traceArm(arm,x,y,z,blend){
  const shoulder=arm.shoulder,elbow=arm.elbow,wrist=arm.wrist,L1=elbow.position.length(),L2=wrist.position.length();
  const target=new T.Vector3(x,y,z),dir=target.clone().normalize(),d=clamp(target.length(),.07,L1+L2-.008);
  const along=(L1*L1+d*d-L2*L2)/(2*d),height=Math.sqrt(Math.max(0,L1*L1-along*along));
  const pole=new T.Vector3(.7,-1,-.18);pole.addScaledVector(dir,-pole.dot(dir)).normalize();
  const joint=dir.clone().multiplyScalar(along).addScaledVector(pole,height);
  const q1=new T.Quaternion().setFromUnitVectors(elbow.position.clone().normalize(),joint.clone().normalize());
  const q2=new T.Quaternion().setFromUnitVectors(wrist.position.clone().normalize(),dir.clone().multiplyScalar(d).sub(joint).normalize().applyQuaternion(q1.clone().invert()));
  shoulder.quaternion.slerp(q1,blend);elbow.quaternion.slerp(q2,blend);
 }
 function pose(kind,t){
  const walk=kind==='Walk'||kind==='Run',cast=kind==='Cast',defeat=kind==='Defeat',p=clamp(t/(durations[kind]||1)),cycle=t/(durations[kind]||1)*Math.PI*2,breath=Math.sin(t*3.4);
  if(magma)updateMolten(t);body.visible=true;debris.visible=false;
  body.position.set(0,magma?breath*.012:.16+breath*.065,0);body.rotation.set(0,0,0);torso.rotation.set(0,0,0);head.rotation.set(0,0,0);
  for(const [i,a] of arms.entries()){const s=i?1:-1;a.shoulder.rotation.set(.045*Math.sin(t*2.5+i),0,s*(magma?.04:.13+.065*Math.sin(t*3+i)));a.elbow.rotation.set(magma?-.14:-.22+.11*Math.sin(t*3.1+i),0,s*.04);a.wrist.rotation.set(.07*Math.sin(t*3.7+i),0,0)}
  for(const l of legs){l.hip.rotation.set(0,0,0);l.knee.rotation.set(0,0,0);l.ankle.rotation.set(0,0,0);l.toe.rotation.set(0,0,0)}
  if(walk&&magma){
   const stride=kind==='Run'?.30:.24;body.position.y=-.045+.018*Math.cos(cycle*2);torso.rotation.x=.12;torso.rotation.y=.10*Math.sin(cycle);body.rotation.z=.025*Math.sin(cycle);head.rotation.x=-.06;
   for(let i=0;i<2;i++){const u=(t/durations[kind]+i*.5)%1,swing=u>=.58,v=swing?(u-.58)/.42:u/.58,z=swing?(-stride+2*stride*ease(v)):(stride-2*stride*v),lift=swing?.17*Math.sin(Math.PI*v):0,foot=swing?.14*Math.sin(Math.PI*v)-.16*ease(v):(-.15*(1-ease(v))+.23*ease((v-.68)/.32));
    const l=legs[i],arm=arms[i];legPose(l,z,.60-lift,foot);
    arm.shoulder.rotation.x=.36*z/stride;arm.elbow.rotation.x=-.20-.34*Math.max(0,-z/stride);arm.wrist.rotation.x=.12*z/stride;
   }
  }else if(walk&&!magma){
   // Relaxed arms trail the floating body and swing independently.
   body.rotation.x=.13;body.position.y=.18+.08*Math.sin(cycle);torso.rotation.z=.055*Math.sin(cycle*.5);
   for(const [i,a] of arms.entries()){a.shoulder.rotation.x=.25+.17*Math.sin(cycle+i*Math.PI);a.elbow.rotation.x=-.27+.20*Math.sin(cycle+i*Math.PI-.7);a.wrist.rotation.x=.12*Math.sin(cycle+i);}
  }else if(cast){
   const raise=ease(p/.20),lower=ease((p-.83)/.17),blend=raise*(1-lower),trace=clamp((p-.20)/.63),q=pathPoint(magma?firePath:lightningPath,trace,magma);
   const size=magma?.018:.0105;torso.rotation.y=-.10*blend;head.rotation.y=.09*blend;torso.rotation.x=.055*blend;
   traceArm(arms[1],(q[0]-12)*size-.10,(12-q[1])*size-.055,magma?.55:.30,blend);
   // Secondary arm stays low and only balances the motion.
   arms[0].shoulder.rotation.x=.14*blend;arms[0].elbow.rotation.x=-.16-.12*blend;
   if(magma){body.position.y=-.04*blend;legPose(legs[1],.13*blend,.62,.0);legPose(legs[0],-.07*blend,.62,.0);}
  }else if(defeat){
   const buckle=ease(p/.28),fall=ease((p-.22)/.40),impact=.62;
   body.position.y=magma?-.20*buckle:.16*(1-fall);body.position.z=.31*fall;body.rotation.x=1.43*fall;head.rotation.x=.18*buckle;
   for(const [i,a] of arms.entries()){a.shoulder.rotation.x=-.55*fall;a.shoulder.rotation.z=(i?1:-1)*.30*fall;a.elbow.rotation.x=-.72*buckle+.38*fall;}
   for(const l of legs){l.hip.rotation.x=-.38*buckle;l.knee.rotation.x=.94*buckle;l.ankle.rotation.x=-.40*buckle;}
   if(magma&&p>=impact){
    const v=clamp((p-impact)/(1-impact)),spread=ease(v);root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert();
    for(const [i,o] of pieces.entries()){const base=inv.clone().multiply(o.source.matrixWorld);base.decompose(o.mesh.position,o.mesh.quaternion,o.mesh.scale);const a=i*2.399,dist=.22+(i%4)*.16,rest=Math.max(.065,Math.min(o.mesh.scale.y,o.mesh.scale.x)*.66);
     o.mesh.position.x+=Math.cos(a)*dist*spread;o.mesh.position.z+=Math.sin(a)*dist*spread+.14*spread;o.mesh.position.y=T.MathUtils.lerp(Math.max(rest,o.mesh.position.y),rest,ease(v*1.6))+.16*Math.sin(Math.PI*v);o.mesh.rotateX(spread*(i%3-1)*1.4);o.mesh.rotateZ(spread*Math.sin(a)*1.6);}
    body.visible=false;debris.visible=true;
   }
  }else{torso.rotation.z=breath*.025;head.rotation.y=Math.sin(t*1.6)*.045;}
  if(tail){tail.rotation.z=.085*Math.sin(t*4);tail.rotation.x=.09*Math.cos(t*3.5);}
 }
 pose('Idle',0);return {root,pose,durations};
}
