import {THROW_FRAMES} from './mesh2motion-overhandthrow-v285.mjs';
// Cyclops prototype: articulated low-poly geometry, based on cyclops.webp,
// cyclops-motion.webp and cyclops-windup.webp. Local forward is +Z.
export const CYCLOPS_DURATION=6.20,CYCLOPS_RELEASE=4.40/6.20,CYCLOPS_HIT=4.65/6.20;
const POSE_RELEASE=.74,POSE_HIT=.80;
const timing=[[0,0],[1.15,.146],[3.35,.43],[4.05,.61],[4.40,.74],[4.65,.80],[5.30,.90],[6.20,1]];
function animationTime(t){let i=0;while(i<timing.length-2&&t>timing[i+1][0])i++;const a=timing[i],b=timing[i+1],dt=b[0]-a[0],u=Math.max(0,Math.min(1,(t-a[0])/dt)),u2=u*u,u3=u2*u;
 const slope=k=>(timing[k+1][1]-timing[k][1])/(timing[k+1][0]-timing[k][0]),tangent=k=>k===0?slope(0):k===timing.length-1?slope(k-1):2*slope(k-1)*slope(k)/(slope(k-1)+slope(k));
 return (2*u3-3*u2+1)*a[1]+(u3-2*u2+u)*dt*tangent(i)+(-2*u3+3*u2)*b[1]+(u3-u2)*dt*tangent(i+1);}
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function createCyclops3D(T,scene,{target=new T.Vector3(3.7,0,0),bodyAsset=null}={}){
 const fx=new T.Group();scene.add(fx);const root=new T.Group();fx.add(root);
 root.rotation.y=Math.PI/2;root.position.set(-.55,0,0);root.scale.set(.88,1,.96);
 const skin=new T.MeshStandardMaterial({color:0xb98a6a,roughness:.93,flatShading:true});
 const darkSkin=new T.MeshStandardMaterial({color:0xa7795b,roughness:1,flatShading:true});
 const lightSkin=new T.MeshStandardMaterial({color:0xc19373,roughness:1,flatShading:true});
 const gold=new T.MeshStandardMaterial({color:0xb9914d,metalness:.48,roughness:.63,flatShading:true});
 const goldDark=new T.MeshStandardMaterial({color:0x70502d,metalness:.25,roughness:.88,flatShading:true});
 const leather=new T.MeshStandardMaterial({color:0x75503a,roughness:1,flatShading:true});
 const leatherDark=new T.MeshStandardMaterial({color:0x4e352a,roughness:1,flatShading:true});
 const teal=new T.MeshStandardMaterial({color:0x327e7e,roughness:1,flatShading:true,side:T.DoubleSide});
 const wood=new T.MeshStandardMaterial({color:0x704c37,roughness:1,flatShading:true});
 const hair=new T.MeshStandardMaterial({color:0x51392c,roughness:1,flatShading:true});
 const mouthMat=new T.MeshStandardMaterial({color:0x311b19,roughness:1,flatShading:true});
 const tooth=new T.MeshStandardMaterial({color:0xe4c9a3,roughness:.88,flatShading:true});
 const eyeMat=new T.MeshStandardMaterial({color:0xe89f31,emissive:0x9c4e10,emissiveIntensity:.28,roughness:.4,flatShading:true});
 const black=new T.MeshStandardMaterial({color:0x201b17,roughness:.5});
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0),Z=V(0,0,1);
 function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;}
 function mesh(p,geo,mat,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;p.add(m);return m;}
 function ell(p,mat,x,y,z,sx,sy,sz,detail=1){const m=mesh(p,new T.IcosahedronGeometry(1,detail),mat,x,y,z);m.scale.set(sx,sy,sz);return m;}
 function cylinder(p,mat,x,y,z,r1,r2,h,n=10){return mesh(p,new T.CylinderGeometry(r1,r2,h,n,1,false),mat,x,y,z);}
 function plate(p,mat,verts,indices){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts.flat(),3));g.setIndex(indices);g.computeVertexNormals();return mesh(p,g,mat);}
 function band(p,y,r,h){const b=cylinder(p,gold,0,y,0,r,r,h,10);for(const a of [-1,1])cylinder(p,goldDark,0,y+a*h*.42,0,r*1.025,r*1.025,.038,10);return b;}
 // Shared polygonal lofts create connected forms with tapered silhouettes instead of stacks of balls.
 function loft(p,mat,rings,n=12){
  const v=[],idx=[];for(const [y,x,z,cz=0] of rings)for(let k=0;k<n;k++){const a=k/n*Math.PI*2;v.push(Math.sin(a)*x,y,Math.cos(a)*z+cz);}
  for(let j=0;j<rings.length-1;j++)for(let k=0;k<n;k++){const a=j*n+k,b=j*n+(k+1)%n;idx.push(a,b,a+n,b,b+n,a+n);}
  for(let k=1;k<n-1;k++){idx.push(0,k+1,k);const a=(rings.length-1)*n;idx.push(a,a+k,a+k+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();return mesh(p,g,mat);
 }
 const hips=group(root,0,1.9,0),waistBase=group(hips),lumbar=group(hips,0,.23,0),midSpine=group(lumbar,0,.45,0),chestRig=group(midSpine,0,.44,0),torso=group(chestRig,0,-1.12,0),chest=group(torso);
 const neckRig=group(torso,0,1.40,.05);
 const skirtPanels=[];
 // Broad V-shaped trunk, individually modeled chest, abdominals and trapezius.
 loft(torso,skin,[[-.15,.55,.35],[.13,.59,.38],[.40,.67,.42],[.64,.77,.47],[.88,.92,.50],[1.11,.95,.48],[1.30,.79,.43,-.035],[1.45,.39,.32,-.015]],16);
 ell(torso,skin,0,1.37,.025,.33,.24,.29);
 for(const s of [-1,1]){
  const pec=ell(chest,skin,s*.39,.99,.34,.49,.265,.235);pec.rotation.z=-s*.09;
  const trap=ell(chest,skin,s*.45,1.28,-.045,.47,.24,.34);trap.rotation.z=-s*.24;
  for(let i=0;i<3;i++){const ab=ell(torso,skin,s*.18,.68-i*.20,.388-i*.029,.217,.142,.075);ab.rotation.z=s*(.04+i*.035);}
  const ob=ell(torso,skin,s*.51,.49,.10,.20,.40,.30);ob.rotation.z=s*.17;
  const lat=ell(torso,skin,s*.58,.74,-.24,.28,.51,.24);lat.rotation.z=-s*.19;
 }
 const pelvisMesh=ell(hips,skin,0,-.22,0,.61,.39,.40);
 const oldBodyParts=[];torso.traverse(n=>{if(n.isMesh&&[skin,darkSkin,lightSkin].includes(n.material))oldBodyParts.push(n);});oldBodyParts.push(pelvisMesh);
 const armor=group(hips);armor.scale.set(.90,1,.91);const belt=group(armor,0,-.06,0);belt.scale.z=.75;
 cylinder(belt,leatherDark,0,0,0,.68,.70,.23,12);
 cylinder(belt,gold,0,.112,0,.70,.70,.06,12);cylinder(belt,gold,0,-.112,0,.72,.72,.06,12);
 for(let i=0;i<10;i++){const a=i*Math.PI/5,trim=mesh(belt,new T.BoxGeometry(.105,.095,.038),gold,Math.sin(a)*.69,0,Math.cos(a)*.69);trim.rotation.y=a;}
 for(let i=0;i<12;i++){const a=i*Math.PI/6,g=group(armor,0,-.19,0);g.rotation.y=a;const flap=group(g);skirtPanels.push({flap,a});
  plate(flap,leather,[[-.15,0,.54],[.15,0,.54],[.22,-.58,.77],[-.22,-.58,.77],[-.15,0,.47],[.15,0,.47],[.22,-.58,.70],[-.22,-.58,.70]],[0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7]);
  const hem=mesh(flap,new T.BoxGeometry(.39,.055,.075),gold,0,-.54,.755);hem.rotation.x=-.36;
  for(const x of [-.13,.13]){const edge=mesh(flap,new T.BoxGeometry(.023,.47,.025),goldDark,x,-.26,.64);edge.rotation.x=-.35;}
 }
 const buckle=mesh(armor,new T.BoxGeometry(.36,.20,.07),gold,0,-.06,.56);buckle.rotation.z=Math.PI/4;
 const cloth=group(armor,0,-.14,.59);
 plate(cloth,teal,[[-.22,0,0],[.22,0,0],[.18,-.49,.16],[0,-.73,.16],[-.18,-.49,.16],[0,-.22,.09]],[0,5,1,1,5,2,2,5,3,3,5,4,4,5,0]);
 // Continuous faceted facial sculpt. The forehead, cheekbones, nose bridge,
 // muzzle and eye recess are part of one surface; only moving features separate.
 const head=group(torso,0,1.40,.14);head.scale.set(.98,1.03,1.04);
 function faceSculpt(){
  const rows=[[-.075,.255,.23,.055],[.005,.335,.285,.055],[.075,.376,.320,.035],[.155,.392,.347,.018],[.235,.414,.359,0],[.315,.411,.357,0],[.38,.405,.345,0],[.455,.404,.35,-.005],[.525,.365,.329,-.015],[.595,.29,.265,-.025],[.665,.18,.18,-.025],[.691,.055,.065,-.02]],n=32,v=[],idx=[],colors=[];
  const gauss=(x,y,cx,cy,sx,sy)=>Math.exp(-Math.pow((x-cx)/sx,2)-Math.pow((y-cy)/sy,2));
  for(const [y,rx,rz,cz] of rows)for(let k=0;k<n;k++){
   const a=k/n*Math.PI*2,x=Math.sin(a)*rx,front=Math.max(0,Math.cos(a)),ax=Math.abs(x);
   let z=Math.cos(a)*rz+cz;
   z+=front**3*(.105*gauss(ax,y,.255,.245,.15,.12)+.115*gauss(x,y,0,.455,.26,.075)+.175*gauss(x,y,0,.237,.122,.09)+.084*gauss(x,y,0,.302,.08,.11)-.105*gauss(x,y,0,.354,.19,.073)+.09*gauss(x,y,0,.102,.20,.072));
   v.push(x,y,z);
   const shade=1-.23*front*gauss(x,y,0,.355,.21,.085)-.10*front*gauss(ax,y,.275,.10,.13,.10);
   colors.push(shade,shade*.98,shade*.95);
  }
  for(let j=0;j<rows.length-1;j++)for(let k=0;k<n;k++){const a=j*n+k,b=j*n+(k+1)%n;idx.push(a,b,a+n,b,b+n,a+n);}
  for(let k=1;k<n-1;k++){idx.push(0,k+1,k);const a=(rows.length-1)*n;idx.push(a,a+k,a+k+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();
  const m=skin.clone();m.vertexColors=true;m.flatShading=true;return mesh(head,g,m);
 }
 faceSculpt();
 function facialPatch(parent,mat,verts,indices){const m=plate(parent,mat,verts,indices);m.material.side=T.DoubleSide;return m;}
 for(const side of [-1,1]){
  const v=[[side*.33,.17,.025],[side*.37,.39,.015],[side*.63,.33,-.01],[side*.56,.205,.055],[side*.445,.235,.105],[side*.47,.285,.118]];
  facialPatch(head,skin,v,[0,1,5,1,2,5,2,3,5,3,4,5,4,0,5]);
  facialPatch(head,darkSkin,[[side*.42,.245,.103],[side*.47,.34,.097],[side*.55,.31,.066],[side*.49,.25,.111]],[0,1,2,0,2,3]);
  facialPatch(head,hair,[[side*.29,.205,.316],[side*.35,.15,.277],[side*.29,-.02,.33],[side*.17,-.10,.35],[side*.15,-.035,.405]],[0,1,2,0,2,4,2,3,4]);
 }
 // Short dark hair, low angular brow and a recessed amber eye.
 const scalp=loft(head,hair,[[.53,.27,.24,-.09],[.61,.26,.20,-.08],[.67,.16,.14,-.075],[.70,.065,.075,-.07]],12);
 const brow=group(head,0,.455,.355);
 facialPatch(brow,skin,[[-.30,-.035,.036],[-.19,.052,.058],[0,.079,.079],[.19,.052,.058],[.30,-.035,.036],[.18,-.048,.109],[0,-.045,.135],[-.18,-.048,.109]],[0,1,7,1,2,7,2,6,7,2,3,6,3,5,6,3,4,5]);
 facialPatch(brow,hair,[[-.25,-.033,.045],[-.13,-.045,.116],[0,-.047,.142],[.13,-.045,.116],[.25,-.033,.045],[.10,-.075,.104],[0,-.081,.128],[-.10,-.075,.104]],[0,1,7,1,2,7,2,6,7,2,3,6,3,5,6,3,4,5]);
 const eye=ell(head,mouthMat,0,.352,.350,.196,.104,.092);
 const iris=ell(head,eyeMat,0,.35,.433,.094,.080,.034);
 const pupil=ell(head,black,0,.35,.462,.038,.058,.011);
 ell(head,tooth,-.025,.378,.48,.014,.014,.009,0);
 const lid=facialPatch(head,skin,[[-.184,.385,.392],[-.10,.413,.448],[0,.422,.476],[.10,.413,.448],[.184,.385,.392],[.10,.375,.461],[0,.371,.479],[-.10,.375,.461]],[0,1,7,1,2,7,2,6,7,2,3,6,3,5,6,3,4,5]);
 for(const side of [-1,1]){
  facialPatch(head,mouthMat,[[side*.04,.207,.486],[side*.101,.212,.468],[side*.108,.190,.471],[side*.049,.188,.487]],[0,1,2,0,2,3]);
 }
 const upperMouth=ell(head,mouthMat,0,.049,.405,.212,.072,.032);
 const lip=facialPatch(head,darkSkin,[[-.22,.085,.39],[-.10,.103,.447],[0,.094,.467],[.10,.103,.447],[.22,.085,.39],[.10,.066,.453],[0,.060,.47],[-.10,.066,.453]],[0,1,7,1,2,7,2,6,7,2,3,6,3,5,6,3,4,5]);
 const jaw=group(head,0,.035,.115);
 loft(jaw,skin,[[-.235,.16,.14,.12],[-.17,.276,.215,.15],[-.07,.30,.24,.16],[.025,.26,.20,.15]],14);
 facialPatch(jaw,hair,[[-.26,-.10,.26],[-.19,-.19,.31],[0,-.236,.29],[.19,-.19,.31],[.26,-.10,.26],[.14,-.12,.38],[0,-.15,.395],[-.14,-.12,.38]],[0,1,7,1,2,7,2,6,7,2,3,6,3,5,6,3,4,5]);
 const oral=ell(jaw,mouthMat,0,-.005,.265,.19,.066,.06);
 for(let i=0;i<7;i++){const x=(i-3)*.049;const u=mesh(head,new T.BoxGeometry(.043,.056,.044),tooth,x,.060,.445-Math.abs(x)*.14);u.rotation.z=(i-3)*.04;const l=mesh(jaw,new T.BoxGeometry(.041,.051,.044),tooth,x,-.015,.302-Math.abs(x)*.14);l.rotation.z=(3-i)*.03;}
 ell(jaw,new T.MeshStandardMaterial({color:0x9c5c50,roughness:1,flatShading:true}),0,-.044,.255,.135,.035,.07);
 // Segment rigs: continuous joints, shaped biceps/forearms and fingers.
 function muscle(p,len,wide,depth,kind){
  const g=group(p);
  const taper=kind==='fore'?.57:kind==='upper'?.67:.70;
  loft(g,skin,[[-.07,wide*.68,depth*.70],[len*.10,wide*.87,depth*.86],[len*.33,wide,depth],[len*.55,wide*.93,depth*.95],[len*.80,wide*taper,depth*.77],[len+.06,wide*taper*.79,depth*.63]],10);
  if(kind==='upper'){const bulge=ell(g,skin,0,len*.43,.075,wide*.88,len*.31,depth*.83);bulge.rotation.x=.12;}
  if(kind==='fore')ell(g,skin,0,len*.30,-.035,wide*.86,len*.27,depth*.77);
  return g;
 }
 function align(g,a,b,len){g.position.copy(a);const d=b.clone().sub(a);g.quaternion.setFromUnitVectors(Y,d.clone().normalize());g.scale.set(1,d.length()/len,1);}
 // Two-bone IK preserves arm and leg lengths while following animated target and elbow hints.
 function solve(a,end,hint,l1,l2){const axis=end.clone().sub(a),raw=axis.length();if(raw<1e-6)axis.set(0,-1,0);else axis.divideScalar(raw);const d=Math.max(Math.abs(l1-l2)+.012,Math.min(l1+l2-.012,raw));const b=a.clone().addScaledVector(axis,d),along=(l1*l1-l2*l2+d*d)/(2*d),bend=hint.clone().sub(a);bend.addScaledVector(axis,-bend.dot(axis));if(bend.lengthSq()<1e-6){bend.set(0,0,1);bend.addScaledVector(axis,-bend.dot(axis));}bend.normalize();return {joint:a.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along))),end:b};}
 function arm(s){
  const shoulder=ell(torso,skin,s*.88,1.08,0,.44,.43,.40);
  const upper=muscle(torso,.82,.34,.34,'upper'),lower=muscle(torso,.73,.28,.27,'fore');
  const joint=ell(torso,skin,0,0,0,.24,.24,.24);
 oldBodyParts.push(shoulder,joint);for(const piece of [upper,lower])piece.traverse(n=>{if(n.isMesh&&[skin,darkSkin,lightSkin].includes(n.material))oldBodyParts.push(n);});
  band(lower,.54,.248,.20);for(let i=0;i<8;i++){const a=i*Math.PI/4,stud=ell(lower,goldDark,Math.sin(a)*.248,.54,Math.cos(a)*.248,.043,.05,.043,0);}
  const hand=group(torso);
  // Palm local +Z is the inside of the hand, +Y points to the knuckles.
  loft(hand,skin,[[-.05,.115,.105],[.055,.17,.13],[.16,.205,.135],[.25,.19,.105]],10);
  const fingers=[];for(let i=0;i<4;i++){
   const len=[.153,.187,.178,.143][i],f=group(hand,(i-1.5)*.092,.23,.012);
   ell(f,skin,0,.035,0,.059,.065,.064);
   ell(f,skin,0,len*.48,0,.049,len*.59,.051);
   const tip=group(f,0,len,0);ell(tip,skin,0,len*.28,0,.046,len*.46,.045);fingers.push([f,tip]);
  }
  const thumb=group(hand,s*.17,.095,.04);ell(thumb,skin,0,.077,0,.071,.11,.072);
  const thumbTip=group(thumb,0,.15,0);ell(thumbTip,skin,0,.05,0,.061,.078,.060);
  // The handle runs across the palm, not along the forearm. The club's local Y
  // is mapped to the hand's X by this rigid socket and never aims separately.
  const gripSocket=group(hand,-s*.018,.220,.155);gripSocket.rotation.z=s<0?Math.PI/2:-Math.PI/2;
  const clavicle=group(torso,s*.39,1.07,.04),upperTwist=group(upper,0,.40,0),foreTwist=group(lower,0,.36,0);
  return {s,shoulder,upper,lower,joint,hand,fingers,thumb,thumbTip,gripSocket,clavicle,upperTwist,foreTwist};
 }
 const arms=[arm(-1),arm(1)],throwArm=arms[0];
 function gripBasis(forearm,clubDirection){
  const y0=forearm.clone().normalize(),want=clubDirection.clone().normalize();
  // Keep the club transverse to the arm; no impossible 90-degree wrist bends.
  // If the requested club axis is nearly parallel, blend toward its
  // perpendicular component while preserving which end points forward.
  let dot=want.dot(y0),across=want.clone().addScaledVector(y0,-dot);const reference=V(-1,0,0).addScaledVector(y0,y0.x);const strength=across.length();if(strength<.35&&reference.lengthSq()>.04){reference.normalize();if(across.dot(reference)<0)reference.negate();across.addScaledVector(reference,.35-strength);}
  if(across.lengthSq()<1e-7){across=V(1,0,0).addScaledVector(y0,-y0.x);if(across.lengthSq()<1e-7)across=V(0,0,1).addScaledVector(y0,-y0.z);}
  across.normalize();dot=Math.max(-.62,Math.min(.62,dot));
  const x=across.multiplyScalar(Math.sqrt(1-dot*dot)).addScaledVector(y0,dot).normalize();
  const y=y0.clone().addScaledVector(x,-y0.dot(x)).normalize(),z=x.clone().cross(y).normalize();
  return {x,y,z};
 }
 function armPose(a,elbow,wrist,open=0,clubDirection=null,shoulderShift=0,flex=null,shoulderLift=0,shoulderForward=0){
  const sh=V(a.s*(.84+shoulderShift*.60),1.07+shoulderLift*.65,.04+shoulderForward*.75);
  a.shoulder.position.copy(sh);const cdir=sh.clone().sub(a.clavicle.position).normalize();a.clavicle.quaternion.setFromUnitVectors(V(a.s,0,0),cdir);
  if(flex!==null){const reach=Math.sqrt(.82*.82+.73*.73+2*.82*.73*Math.cos(flex*Math.PI/180));const aim=wrist.clone().sub(sh);if(aim.lengthSq()>1e-6)wrist=sh.clone().addScaledVector(aim.normalize(),reach);}
  const aim=wrist.clone().sub(sh).normalize(),pole=elbow.clone().sub(sh);pole.addScaledVector(aim,-pole.dot(aim));
  const stable=V(a.s*.72,-.38,-.48);stable.addScaledVector(aim,-stable.dot(aim));
  if(stable.lengthSq()>.001){stable.normalize();if(pole.lengthSq()>.0001){pole.normalize();if(pole.dot(stable)<-.32)pole.lerp(stable,.72);else pole.lerp(stable,.18);}else pole.copy(stable);elbow=sh.clone().add(pole);}
  const ik=solve(sh,wrist,elbow,.82,.73);elbow=ik.joint;wrist=ik.end;
  align(a.upper,sh,elbow,.82);align(a.lower,elbow,wrist,.73);a.joint.position.copy(elbow);
  a.hand.position.copy(wrist);
  const forearm=wrist.clone().sub(elbow).normalize();
  if(clubDirection){
   const basis=gripBasis(forearm,clubDirection.clone().multiplyScalar(a.s<0?-1:1));
   a.hand.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(basis.x,basis.y,basis.z));
   // Rotate the cuff and forearm consistently with the wrist pronation.
   const transverse=basis.x.clone().addScaledVector(forearm,-basis.x.dot(forearm)).normalize();
   a.lower.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(transverse,forearm,transverse.clone().cross(forearm).normalize()));
  }else{
   a.hand.quaternion.setFromUnitVectors(Y,forearm);
   a.hand.rotateY(a.s*.32);
  }
  const curl=1-open;
  for(const [i,[f,tip]] of a.fingers.entries()){f.rotation.x=1.16*curl-.08*open;f.rotation.z=(i-1.5)*.105*open;tip.rotation.x=1.43*curl;}
  a.thumb.rotation.set(.92*curl,a.s*.22,-a.s*(1.02*curl+.32*open));
  a.thumbTip.rotation.x=.90*curl;a.upperTwist.rotation.y=.16*(a.s<0?1:-1)*curl;a.foreTwist.rotation.y=-.18*(a.s<0?1:-1)*curl;
 }
 function leg(s){
  const upper=muscle(root,.96,.39,.37,'leg'),lower=muscle(root,.86,.27,.28,'leg'),knee=ell(root,skin,0,0,0,.29,.28,.29),foot=group(root);
 oldBodyParts.push(knee);for(const piece of [upper,lower])piece.traverse(n=>{if(n.isMesh&&[skin,darkSkin,lightSkin].includes(n.material))oldBodyParts.push(n);});
  ell(foot,leatherDark,0,.075,.14,.32,.075,.47);ell(foot,skin,0,.18,.16,.29,.17,.38);
  for(let i=0;i<5;i++)ell(foot,skin,(i-2)*.103,.145,.45-Math.abs(i-2)*.035,.057,.08,.105,0);
  for(const z of [.13,.34]){const strap=ell(foot,leather,0,.24,z,.29,.052,.095);strap.rotation.z=.05*s;}
  for(const y of [.28,.49]){const b=cylinder(lower,leather,0,y,0,.255,.255,.075,10);}
  return {s,upper,lower,knee,foot};
 }
 const legs=[leg(-1),leg(1)];
 // The baked GLTF is a single watertight weighted surface. The old procedural
 // rig is now only a motion controller, and its disconnected flesh is hidden.
 let sculpt=null,displaySkin=null,correctSkin=null,sculptBones=[],skinControllers=[],rootInverse=new T.Matrix4(),relative=new T.Matrix4();
 if(bodyAsset){
  let source=null;bodyAsset.scene.traverse(n=>{if(n.isSkinnedMesh&&!source)source=n;});
  if(!source||source.skeleton.bones.length!==20)throw Error('Cyclops organic asset missing 20-bone skin');
  sculptBones=source.skeleton.bones.map(b=>{const q=new T.Bone();q.name=b.name;q.position.copy(b.position);q.quaternion.copy(b.quaternion);return q;});
  const surface=skin.clone();surface.flatShading=false;surface.vertexColors=true;surface.roughness=.94;
  sculpt=new T.SkinnedMesh(source.geometry.clone(),surface);sculpt.name='Cyclops continuous organic body';
  sculpt.frustumCulled=false;sculpt.castShadow=true;sculpt.receiveShadow=true;
  root.add(sculpt);for(const b of sculptBones)sculpt.add(b);
  sculpt.bind(new T.Skeleton(sculptBones,source.skeleton.boneInverses.map(m=>m.clone())),new T.Matrix4());
  // Use a continuous, smoothly shaded display surface with local corrective
  // deformation. Original 20-bone skin remains the deterministic motion source.
  displaySkin=new T.Mesh(sculpt.geometry.clone(),surface);
  displaySkin.name='Cyclops corrected anatomical surface';displaySkin.frustumCulled=false;displaySkin.castShadow=true;displaySkin.receiveShadow=true;root.add(displaySkin);
  sculpt.visible=false;sculpt.castShadow=false;
  correctSkin=makeSkinCorrection(sculpt,displaySkin);
  skinControllers=[hips,waistBase,arms[0].upper,arms[0].lower,arms[1].upper,arms[1].lower,legs[0].upper,legs[0].lower,legs[1].upper,legs[1].lower,lumbar,midSpine,chestRig,arms[0].clavicle,arms[1].clavicle,arms[0].upperTwist,arms[0].foreTwist,arms[1].upperTwist,arms[1].foreTwist,neckRig];
  for(const n of oldBodyParts){n.visible=false;n.castShadow=false;}
 }
 // Correct deformation after skeletal skinning. Rest-edge constraints redistribute
 // excessive localized stretch at joints without adding separate muscle objects.
 function makeSkinCorrection(source,dest){
  const rest=source.geometry.attributes.position,output=dest.geometry.attributes.position,idx=source.geometry.index.array,n=rest.count,edges=[],seen=new Set(),degree=new Uint16Array(n);
  for(let i=0;i<idx.length;i+=3){const tri=[idx[i],idx[i+1],idx[i+2]];for(let j=0;j<3;j++){let a=tri[j],b=tri[(j+1)%3];if(a>b)[a,b]=[b,a];const key=a*n+b;if(seen.has(key))continue;seen.add(key);const ax=rest.getX(a)-rest.getX(b),ay=rest.getY(a)-rest.getY(b),az=rest.getZ(a)-rest.getZ(b),length=Math.hypot(ax,ay,az);if(length<.004)continue;edges.push(a,b,length);degree[a]++;degree[b]++;}}
  const xyz=output.array,delta=new Float32Array(xyz.length),anchor=new Float32Array(xyz.length),v=V();
  return ()=>{
   for(let i=0;i<n;i++){v.fromBufferAttribute(rest,i);source.applyBoneTransform(i,v);const k=i*3;xyz[k]=v.x;xyz[k+1]=v.y;xyz[k+2]=v.z;}
   anchor.set(xyz);
   for(let pass=0;pass<4;pass++){
    delta.fill(0);
    for(let i=0;i<edges.length;i+=3){const a=edges[i]*3,b=edges[i+1]*3,restLen=edges[i+2],x=xyz[b]-xyz[a],y=xyz[b+1]-xyz[a+1],z=xyz[b+2]-xyz[a+2],len=Math.hypot(x,y,z),limit=restLen*1.32;if(len<=limit)continue;const f=Math.min(.045,(len-limit)*.48)/len,dx=x*f,dy=y*f,dz=z*f;delta[a]+=dx;delta[a+1]+=dy;delta[a+2]+=dz;delta[b]-=dx;delta[b+1]-=dy;delta[b+2]-=dz;}
    for(let i=0;i<n;i++){const k=i*3,d=Math.max(1,degree[i]*.42);for(let j=0;j<3;j++)xyz[k+j]+=delta[k+j]/d+(anchor[k+j]-xyz[k+j])*.035;}
   }
   output.needsUpdate=true;dest.geometry.computeVertexNormals();
  };
 }
 function updateSculpt(){
  if(!sculpt)return;rootInverse.copy(root.matrixWorld).invert();
  for(let i=0;i<sculptBones.length;i++){
   const b=sculptBones[i],controller=skinControllers[i];relative.multiplyMatrices(rootInverse,controller.matrixWorld);
   relative.decompose(b.position,b.quaternion,b.scale);
   // The baked body uses rigid length joints; chest breathing is a subtle bone scale.
   b.scale.set(1,1,1);
   if(i===12)b.scale.set(chest.scale.x,1,chest.scale.z);
  }
  sculpt.updateMatrixWorld(true);sculpt.skeleton.update();correctSkin?.();
 }
 function legPose(l,hip,knee,ankle,yaw){const ik=solve(ankle,hip,knee,.86,.96);knee=ik.joint;align(l.upper,ik.end,knee,.96);align(l.lower,knee,ankle,.86);l.knee.position.copy(knee);l.foot.position.set(ankle.x,ankle.y-.18,ankle.z);l.foot.rotation.y=yaw;}
 function clubModel(p){
  const g=group(p);
  // Tapered timber, narrow grip, heavy flared end, studded bronze hoops.
  const profile=[[-.35,0],[-.33,.12],[-.25,.105],[.21,.105],[.32,.19],[.63,.29],[1.05,.39],[1.30,.35],[1.35,.18],[1.36,0]];
  const geometry=new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),9);
  mesh(g,geometry,wood);
  for(const [y,r,h] of [[-.30,.135,.08],[.32,.20,.10],[.68,.315,.12],[1.23,.385,.15]]){
   cylinder(g,gold,0,y,0,r,r,h,9);
   for(let i=0;i<9;i++){const a=i*Math.PI*2/9;ell(g,goldDark,Math.sin(a)*r,y,Math.cos(a)*r,.048,.046,.048,0);}
  }
  for(let j=0;j<7;j++){const a=j*Math.PI*2/7;const ridge=ell(g,leatherDark,Math.sin(a)*.105,.02,Math.cos(a)*.105,.015,.21,.015,0);}
  for(let j=0;j<9;j++){const a=j*Math.PI*2/9;const grain=mesh(g,new T.BoxGeometry(.025,.65,.025),leatherDark,Math.sin(a)*.285,.83,Math.cos(a)*.285);grain.rotation.y=a;grain.rotation.x=.05*Math.cos(a);}
  return g;
 }
 const club=clubModel(fx);
 const data=[
 // normalized time, pelvis height, torso x/y/z lean, head pitch, jaw, arm elbow/wrist, off arm elbow/wrist, club direction, foot spread
 [0,1.32,.40,-.12,-.09,.18,.04,[-1.00,.51,.08],[-.92,.10,.61],[1.02,.44,.20],[.84,.02,.68],[.03,-.12,1],.61],
 [.10,1.35,.32,-.12,-.08,.16,.04,[-1.04,.51,.08],[-.94,.10,.63],[1.03,.43,.24],[.81,.03,.76],[.05,-.11,1],.61],
 [.146,1.17,.54,-.12,-.07,.23,.04,[-1.02,.50,.22],[-.90,.03,.79],[1.04,.45,.29],[.82,-.05,.92],[.04,-.11,1],.68],
 [.23,1.75,.12,-.08,-.03,.07,.07,[-1.00,.52,.03],[-.91,-.12,.22],[1.06,.52,.05],[.98,-.05,.22],[.06,-.63,.81],.65],
 [.29,1.94,-.12,-.05,.01,-.17,.68,[-1.07,.50,-.02],[-.93,-.14,.13],[1.20,.57,.02],[1.21,.14,.49],[.10,-.66,.75],.65],
 [.352,1.99,-.17,-.02,.02,-.25,.92,[-1.08,.47,-.05],[-.95,-.13,.14],[1.25,.64,.07],[1.26,.31,.56],[.10,-.65,.75],.67],
 [.43,1.80,.10,-.10,-.05,.04,.12,[-1.02,.52,-.09],[-.97,-.04,.27],[1.07,.53,.04],[1.02,.05,.24],[.07,-.55,.84],.67],
 [.49,1.80,.10,-.40,-.12,.02,.06,[-1.26,.99,-.34],[-1.01,1.44,-.69],[1.08,.63,.23],[.87,.25,.76],[-.27,.58,-.76],.70],
 [.55,1.92,-.04,-.66,-.14,-.04,.12,[-1.28,1.23,-.38],[-.98,1.58,-.85],[1.10,.89,.36],[.83,.95,1.01],[-.10,.46,-.88],.73],
 [.62,1.86,.02,-.80,-.15,-.05,.48,[-1.35,1.17,-.43],[-.94,1.48,-.91],[1.03,.86,.38],[.75,.90,1.04],[-.27,.40,-.86],.75],
 [.692,1.77,.13,-.59,-.14,-.01,.64,[-1.31,1.16,-.25],[-1.08,1.47,-.65],[1.12,.83,.25],[.92,.88,.83],[-.18,.35,-.91],.75],
 [.724,1.90,.10,.08,.10,.01,.47,[-1.04,1.13,.31],[-.69,1.24,.89],[1.15,.67,-.27],[1.06,.29,-.77],[.07,.14,.99],.72],
 [.74,1.81,.23,.38,.16,.05,.52,[-.82,1.12,.63],[-.45,1.11,1.30],[1.16,.64,-.30],[1.05,.25,-.79],[.12,.01,1],.72],
 [.782,1.72,.34,.70,.21,.11,.26,[-.68,.98,.67],[.09,.73,1.14],[1.19,.60,-.32],[1.04,.15,-.77],[.08,.0,1],.73],
 [.818,1.73,.30,.54,.17,.13,.10,[-.75,.77,.52],[.15,.36,.91],[1.12,.48,-.13],[.95,.01,-.39],[.08,0,1],.72],
 [.86,1.78,.14,.12,.02,.08,.08,[-.99,.57,.15],[-.94,.02,.42],[1.00,.57,-.10],[.97,.01,.27],[.02,-.5,1],.68],
 [.94,1.90,.04,0,0,.02,.03,[-1.00,.53,.05],[-.94,-.08,.20],[1.00,.53,.05],[.94,-.08,.20],[.02,-.5,1],.64],
 [1,1.90,.04,0,0,.02,.03,[-1.00,.53,.05],[-.94,-.08,.20],[1.00,.53,.05],[.94,-.08,.20],[.02,-.5,1],.64]
 ];
 function sampled(p){let i=0;while(i<data.length-2&&p>data[i+1][0])i++;const a=data[i],b=data[i+1],span=b[0]-a[0],q=clamp((p-a[0])/span);
  // Monotone cubic interpolation keeps continuous joint velocity at shared poses,
  // without overshooting or pausing artificially at each animation key.
  const interp=(j,k=null)=>{const val=n=>k===null?data[n][j]:data[n][j][k],slope=n=>(val(n+1)-val(n))/(data[n+1][0]-data[n][0]),tangent=n=>{if(n===0||n===data.length-1)return 0;const u=slope(n-1),v=slope(n);return u*v<=0?0:2*u*v/(u+v);},v0=val(i),v1=val(i+1),m0=tangent(i)*span,m1=tangent(i+1)*span;
   return (2*q*q*q-3*q*q+1)*v0+(q*q*q-2*q*q+q)*m0+(-2*q*q*q+3*q*q)*v1+(q*q*q-q*q)*m1;};
  return a.map((v,j)=>Array.isArray(v)?v.map((_,k)=>interp(j,k)):j===0?p:interp(j));}
 // Retarget the source full-body clip to the giant. Source clip is sampled at
 // its original 24fps; time-warp only the backswing, release and recovery.
 function sourceFrame(f){
  const n=THROW_FRAMES.length-1,at=Math.max(0,Math.min(n,f)),i=Math.min(n-1,Math.floor(at)),u=at-i,a=THROW_FRAMES[i],b=THROW_FRAMES[i+1];
  return name=>V(...a[name].p).lerp(V(...b[name].p),u);
 }
 function retarget(p){
  const blend=smooth((p-.44)/.075)*(1-smooth((p-.865)/.065));
  if(blend<=0)return null;
  let f=p<.61?5.5*smooth((p-.44)/.17):p<.74?5.5+3.2*clamp((p-.61)/.13):8.7+22.3*smooth((p-.74)/.19);
  const get=sourceFrame(f),pel=get('pelvis'),neck=get('neck_01'),rsh=get('upperarm_r'),lsh=get('upperarm_l');
  const x=lsh.clone().sub(rsh).normalize(),y=neck.clone().sub(pel);y.addScaledVector(x,-y.dot(x)).normalize();
  const z=x.clone().cross(y).normalize(),q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)),inv=q.clone().invert();
  function armTargets(side,s){
   const sh=get('upperarm_'+side),el=get('lowerarm_'+side),wr=get('hand_'+side);
   const upper=el.clone().sub(sh).normalize().applyQuaternion(inv).multiplyScalar(.82);
   const lower=wr.clone().sub(el).normalize().applyQuaternion(inv).multiplyScalar(.73);
   const base=V(s*.84,1.07,.04),e=base.clone().add(upper),w=e.clone().add(lower);
   return {e,w};
  }
  const right=armTargets('r',-1),left=armTargets('l',1);
  const pelvisX=get('thigh_l').sub(get('thigh_r')).normalize(),pelvisY=V(0,1,0).addScaledVector(pelvisX,-pelvisX.y).normalize(),pelvisZ=pelvisX.clone().cross(pelvisY).normalize(),pelvisQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(pelvisX,pelvisY,pelvisZ));
  const sourceStart=sourceFrame(0)('pelvis'),delta=pel.clone().sub(sourceStart);
  const foot=(name,s)=>{const a=get('foot_'+name),initial=sourceFrame(0)('foot_'+name);return V(s*.70,.19+(a.y-initial.y)*1.7,(name==='r'?-.25:.04)+(a.z-initial.z)*1.65);};
  const knee=(name,s)=>{const a=get('calf_'+name),foot=get('foot_'+name),hip=get('thigh_'+name),bend=a.clone().sub(hip.clone().lerp(foot,.5));return V(s*.77,.86,.24).addScaledVector(bend,1.65);};
  return {blend,q,pelvisQ,delta,right,left,footR:foot('r',-1),footL:foot('l',1),kneeR:knee('r',-1),kneeL:knee('l',1)};
 }
 // Dedicated continuous spherical club track in actor-local space.
 // No sign flips or interpolation between independently inferred palm axes.
 const weaponKeys=[[0,-.35,-.28],[.146,-.40,-.18],[.28,-.38,-.48],[.42,-.40,-.38],[.49,-.85,.45],[.57,-2.40,.77],[.64,-2.60,.80],[.685,-2.10,1.05],[.713,-.65,1.08],[.74,-.22,.42],[.782,-.25,.12],[.86,-.38,-.40],[1,-.40,-.45]];
 function weaponAxis(p){const [,yaw,pitch]=flowAt(weaponKeys,p);return V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));}
 function spinePose(total,hipQ){
  // Distribute the total source chest rotation over three articulated pivots.
  const relative=hipQ.clone().invert().multiply(total),identity=new T.Quaternion();
  lumbar.quaternion.copy(identity).slerp(relative,.27);
  midSpine.quaternion.copy(identity).slerp(relative,.32);
  chestRig.quaternion.copy(identity).slerp(relative,.41);
  torso.quaternion.identity();waistBase.quaternion.copy(identity).slerp(relative,.11);
 }
 // Joint-angle and wrist-direction tracks designed independently for both arms.
 // Flex is anatomical elbow flexion: zero is straight, 90 is a right angle.
 // Different limbs lag the torso during the landing, then recover at different times.
 const limbKeys=[
 // p, right flex, left flex, right wrist target, left wrist target, shoulder lift R/L, shoulder travel R/L
 [0,18,22,[-1.14,-.33,.26],[1.10,-.30,.36],.09,.12,-.03,.04],
 [.095,25,30,[-1.17,-.31,.38],[1.25,-.24,.42],.02,.03,.00,.04],
 [.146,79,58,[-1.20,.04,.78],[1.06,-.13,1.04],-.13,-.10,.15,.19],
 [.175,57,44,[-1.11,-.15,.61],[1.21,-.20,.70],-.05,-.07,.10,.12],
 [.215,20,16,[-1.05,-.39,.16],[1.05,-.38,.14],.015,-.025,-.03,-.01],
 [.255,12,19,[-.98,-.43,.08],[1.04,-.39,.23],.01,.03,-.05,.06],
 [.295,20,34,[-1.03,-.40,.09],[1.26,-.14,.41],.035,.08,-.04,.09],
 [.352,29,68,[-1.10,-.29,.18],[1.30,.29,.52],.08,.11,-.02,.10],
 [.39,17,43,[-1.02,-.41,.17],[1.23,-.11,.35],.02,.04,-.04,.05],
 [.43,14,15,[-1.04,-.42,.02],[1.04,-.40,.14],-.02,-.025,-.06,-.02],
 [.49,43,22,[-1.34,.63,-.69],[1.36,-.02,.56],.06,.015,-.12,.08],
 [.55,92,38,[-1.14,1.43,-.72],[1.28,.56,.83],.15,.06,-.19,.15],
 [.61,109,50,[-1.08,1.55,-.68],[1.24,.79,.90],.16,.08,-.22,.18],
 [.66,96,42,[-1.16,1.42,-.51],[1.27,.74,.71],.13,.045,-.15,.12],
 [.695,71,29,[-1.03,1.47,.09],[1.24,.45,.02],.11,-.025,.02,-.04],
 [.724,27,17,[-.78,1.21,1.34],[1.14,-.10,-.40],.085,-.055,.16,-.12],
 [.74,9,16,[-.69,1.02,1.58],[1.12,-.32,-.44],.04,-.07,.21,-.14],
 [.77,18,30,[-.35,.67,1.46],[1.15,-.22,-.34],-.035,-.04,.18,-.11],
 [.81,38,36,[.04,.06,1.08],[1.16,-.09,-.14],-.08,-.02,.10,-.05],
 [.86,30,22,[-.78,-.28,.35],[1.12,-.31,.20],-.055,.015,.02,.015],
 [.92,11,17,[-1.00,-.43,.06],[1.03,-.40,.09],-.01,.015,-.03,.00],
 [1,13,14,[-1.02,-.42,.05],[1.02,-.41,.09],0,0,-.02,0]];
 function flowAt(keys,p){
  let i=0;while(i<keys.length-2&&p>keys[i+1][0])i++;
  const a=keys[i],b=keys[i+1],dt=b[0]-a[0],u=clamp((p-a[0])/dt),u2=u*u,u3=u2*u;
  const val=(r,k,j)=>j===null?keys[r][k]:keys[r][k][j];
  const interp=(k,j)=>{const slope=r=>(val(r+1,k,j)-val(r,k,j))/(keys[r+1][0]-keys[r][0]),tangent=r=>{if(!r||r===keys.length-1)return 0;const x=slope(r-1),y=slope(r);return x*y<=0?0:2*x*y/(x+y);};
   return (2*u3-3*u2+1)*val(i,k,j)+(u3-2*u2+u)*dt*tangent(i)+(-2*u3+3*u2)*val(i+1,k,j)+(u3-u2)*dt*tangent(i+1);};
  return a.map((v,k)=>Array.isArray(v)?v.map((_,j)=>interp(k,j)):k===0?p:interp(k,null));
 }
 function limbAt(p){return flowAt(limbKeys,p);}
 const legKeys=[
 // p, pelvis offset, front step, front foot height, rear heel lift, rear pivot
 [0,.12,0,.12,.08,.03],[.10,.04,0,.04,.02,.02],[.146,-.14,0,0,0,0],
 [.175,-.10,0,0,0,0],[.205,.015,0,0,0,0],[.25,.08,0,0,0,0],
 [.35,.055,0,0,0,0],[.43,.015,0,0,0,0],[.52,-.07,0,0,0,.08],
 [.61,-.11,.10,.10,.015,.18],[.66,-.08,.40,.22,.03,.22],
 [.705,.03,.68,.09,.08,.30],[.74,.085,.72,0,.16,.37],
 [.785,-.085,.72,0,.14,.35],[.83,-.03,.72,0,.065,.23],
 [.89,.02,.60,.07,.025,.13],[.945,.04,.35,0,0,.04],[1,.02,.35,0,0,0]];
 function legAt(p){return flowAt(legKeys,p);}
 function pose(p){
  const [,height,rx,ry,rz,hx,open,e1,w1,e2,w2,dir,spread]=sampled(p),t=p*CYCLOPS_DURATION,mocap=retarget(p),limbs=limbAt(p),legsMotion=legAt(p);
  const alive=smooth((p-.146)/.065)*(1-smooth((p-.90)/.10)),roaring=smooth((p-.255)/.065)*(1-smooth((p-.375)/.055)),wind=smooth((p-.43)/.12)*(1-smooth((p-.69)/.055)),throwing=smooth((p-.68)/.06),recover=smooth((p-.79)/.13);
  const breath=Math.sin(t*2.7),secondary=Math.sin(t*3.6+.7),strain=Math.sin(t*12)*roaring;
  const shift=-.20*wind+.25*throwing*(1-.60*recover),lift=.026*breath*alive,lean=.12*wind-.12*throwing*(1-recover);
  hips.position.set(shift,height+lift,-.13*wind+.31*throwing);
  hips.rotation.set(.07*wind+.12*throwing*(1-recover),-.34*wind+.40*throwing*(1-recover),.028*secondary*alive+lean*.34);
  const total=new T.Quaternion().setFromEuler(new T.Euler(rx+.023*breath*alive-.075*roaring,ry+.024*secondary*alive,rz+.018*breath*alive));total.premultiply(hips.quaternion);
  if(mocap){const m=mocap.blend*.83;hips.position.lerp(V(mocap.delta.x*1.65,1.90+mocap.delta.y*1.55,mocap.delta.z*1.65),m);hips.quaternion.slerp(mocap.pelvisQ,m*.64);total.slerp(mocap.q,m);}
  hips.position.y+=legsMotion[1];spinePose(total,hips.quaternion);
  chest.scale.set(1+.018*breath*alive+.027*roaring,1+.012*breath*alive,1+.035*breath*alive+.055*roaring);
  head.rotation.set(hx+.027*secondary*alive+.016*strain,-ry*.38-.19*roaring+.025*Math.sin(t*2.1)*alive,-rz*.25+.018*Math.sin(t*4.3)*alive);neckRig.quaternion.copy(new T.Quaternion().slerp(head.quaternion,.35));
  const jawOpen=clamp(open+.055*breath*alive+.065*strain);
  jaw.rotation.x=jawOpen*1.08;upperMouth.scale.y=.045+jawOpen*.21;upperMouth.position.y=.065-jawOpen*.070;oral.scale.y=.05+jawOpen*.085;brow.rotation.x=-.08-jawOpen*.15;
  // One heavy blink before the roar and a strained squint through the throw.
  const blink=Math.max(Math.exp(-Math.pow((p-.243)/.009,2)),Math.exp(-Math.pow((p-.845)/.012,2))),eyeY=1-.92*blink-.18*wind;
  iris.scale.y=.080*eyeY;pupil.scale.y=.058*eyeY;lid.position.y=-.072*blink;
  cloth.rotation.x=-.08+.10*secondary*alive-.24*throwing*(1-recover);cloth.rotation.z=.13*wind-.12*throwing*(1-recover);
  for(const {flap,a} of skirtPanels){flap.rotation.x=.065*Math.sin(t*4.5+a)*alive+.14*Math.max(0,Math.cos(a))*throwing*(1-recover);flap.rotation.z=.055*secondary*alive*Math.sin(a);}
  const re=V(...e1),rw=V(...limbs[3]),le=V(...e2),lw=V(...limbs[4]);
  const hold=1-smooth((p-POSE_RELEASE)/.025),gripDir=weaponAxis(p).applyQuaternion(total.clone().invert());
  // Keep source clip's elbow plane, use independently authored reach and flexion.
  // In particular, never blend its bent wrist position back onto a straight release.
  if(mocap){const m=mocap.blend*.63;re.lerp(mocap.right.e,m);le.lerp(mocap.left.e,m);}
  const idle=smooth((p-.18)/.045)*(1-smooth((p-.425)/.055)),settle=smooth((p-.78)/.05)*(1-smooth((p-.96)/.04));
  rw.z+=.055*Math.sin(t*3.4-.60)*idle-.11*Math.sin((p-.78)*17)*settle;lw.z+=.075*Math.sin(t*3.4+1.1)*idle+.10*Math.sin((p-.78)*14+.7)*settle;
  rw.x+=.024*breath*idle;lw.x-=.034*secondary*idle;rw.y+=.055*Math.sin(t*3.1-.4)*idle;lw.y+=.065*Math.sin(t*3.1+.85)*idle;
  armPose(arms[0],re,rw,1-hold,gripDir,.015+.045*wind,limbs[1],limbs[5],limbs[7]);
  const freeOpen=.20+.55*roaring+.24*smooth((p-.50)/.09)*(1-smooth((p-.71)/.10));
  armPose(arms[1],le,lw,clamp(freeOpen),null,.02,limbs[2],limbs[6],limbs[8]);
  for(const l of legs){
   const side=l.s,step=side===1?legsMotion[2]:0,air=side===1?legsMotion[3]:legsMotion[4];
   const stance=.67+.035*smooth((p-.10)/.10),ankle=V(side*stance,.19+air,side===1?.04+step:-.25);
   const hip=V(side*.39,-.20,0).applyEuler(hips.rotation).add(hips.position),knee=V(side*(stance+.065),(hips.position.y+.19)*.49,.32+step*.28+(1.9-hips.position.y)*.60);
   if(mocap)knee.lerp(side===-1?mocap.kneeR:mocap.kneeL,mocap.blend*.48);
   legPose(l,hip,knee,ankle,side*.14+(side===-1?legsMotion[5]:0));
   // Rear foot rolls around the ball of the foot during push-off.
   l.foot.rotation.x=side===-1?legsMotion[4]*1.8:-air*.40;
  }
  root.position.y=p<.146?6.2*(1-Math.pow(p/.146,1.75)):0;
  // A small body turn reveals the face on the roar, then tracks the target through the throw.
  root.rotation.y=Math.PI/2;
  root.updateWorldMatrix(true,true);updateSculpt();
  const grip=throwArm.gripSocket.getWorldPosition(new T.Vector3());
  const socket=throwArm.gripSocket,m=socket.matrixWorld,cy=new T.Vector3().setFromMatrixColumn(m,1).normalize(),cx=new T.Vector3().setFromMatrixColumn(m,0);cx.addScaledVector(cy,-cx.dot(cy)).normalize();const cz=cx.clone().cross(cy).normalize(),rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(cx,cy,cz));
  return {grip,rotation};
 }
 const previousRelease=pose(POSE_RELEASE-.003),releasePose=pose(POSE_RELEASE),end=target.clone().add(V(-.20,1.34,0));
 // Flat horizontal spin, exactly detached from the animated grip at release.
 const turn=new T.Quaternion(),spinAxis=Y.clone(),clubCenter=V(0,.48,0),releaseCenter=releasePose.grip.clone().add(clubCenter.clone().applyQuaternion(releasePose.rotation)),previousCenter=previousRelease.grip.clone().add(clubCenter.clone().applyQuaternion(previousRelease.rotation));
 const flightDistance=releaseCenter.distanceTo(end),launchDir=releaseCenter.clone().sub(previousCenter).normalize(),toTarget=end.clone().sub(releaseCenter).normalize();if(launchDir.dot(toTarget)<.3)launchDir.lerp(toTarget,.8).normalize();const ctrl1=releaseCenter.clone().addScaledVector(launchDir,flightDistance*.26),ctrl2=end.clone().addScaledVector(toTarget,-flightDistance*.25);ctrl1.y+=.10;ctrl2.y+=.12;
 const flightCurve=new T.CubicBezierCurve3(releaseCenter,ctrl1,ctrl2,end);
 const materialList=new Set();
 function particle(color,size){const m=new T.MeshStandardMaterial({color,roughness:1,flatShading:true,transparent:true,depthWrite:false});materialList.add(m);return mesh(fx,new T.DodecahedronGeometry(size,0),m);}
 const landing=Array.from({length:26},(_,i)=>particle([0x9a7551,0xbba078,0x6a5345][i%3],.05+(i%5)*.028));
 const impact=Array.from({length:30},(_,i)=>particle([0xe2b774,0xa88456,0x6a5140][i%3],.045+(i%6)*.024));
 const waves=Array.from({length:3},()=>{const m=new T.MeshBasicMaterial({color:0xd6bc88,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});return mesh(fx,new T.TorusGeometry(.65,.019,5,48),m);});
 const rings=Array.from({length:2},()=>{const m=new T.MeshBasicMaterial({color:0xffd99a,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});return mesh(fx,new T.RingGeometry(.9,1,48),m);});
 const shock=mesh(fx,new T.RingGeometry(.90,1,64),new T.MeshBasicMaterial({color:0xb99665,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));shock.rotation.x=-Math.PI/2;
 const dust=Array.from({length:12},(_,i)=>{const m=new T.MeshBasicMaterial({color:0xa28d73,transparent:true,opacity:0,depthWrite:false});return mesh(fx,new T.IcosahedronGeometry(.20+i%4*.07,0),m);});
 const shadow=mesh(fx,new T.CircleGeometry(1.14,40),new T.MeshBasicMaterial({color:0x1e1510,transparent:true,opacity:.18,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.set(-.55,.035,0);
 const originalMaterials=new Set();root.traverse(n=>{if(n.isMesh){originalMaterials.add(n.material);}});
 function burst(items,q,center,radius,vertical){for(let i=0;i<items.length;i++){const m=items[i],a=i*2.399963,dist=radius*q*(.42+(i%7)*.12);m.visible=q>0&&q<1;if(!m.visible)continue;m.position.set(center.x+Math.cos(a)*dist,center.y+Math.sin(q*Math.PI)*vertical*(.38+(i%5)*.12)+Math.sin(a)*dist*.2,center.z+Math.sin(a)*dist);m.rotation.set(i+q*8,q*12+i*.4,q*6);m.material.opacity=1-q;}}
 function tick(t){
  const p=animationTime(t),state=pose(p),exit=smooth((p-.90)/.10);
  root.position.y+=exit*.25;root.visible=p<1;for(const m of originalMaterials){m.opacity=1-exit;const transparent=exit>0;if(m.transparent!==transparent){m.transparent=transparent;m.depthWrite=!transparent;m.needsUpdate=true;}}
  if(p<POSE_RELEASE){club.visible=true;club.position.copy(state.grip);club.quaternion.copy(state.rotation);}
  else if(p<POSE_HIT){const q=clamp((p-POSE_RELEASE)/(POSE_HIT-POSE_RELEASE));club.visible=true;turn.setFromAxisAngle(spinAxis,q*Math.PI*2);club.quaternion.copy(turn).multiply(releasePose.rotation);club.position.copy(flightCurve.getPoint(q)).sub(clubCenter.clone().applyQuaternion(club.quaternion));}
  else club.visible=false;
  const ground=V(-.55,.06,0),landQ=clamp((p-.146)/.16),hitQ=clamp((p-POSE_HIT)/.17);
  burst(landing,landQ,ground,2.2,.82);burst(impact,hitQ,end,1.75,.75);
  const roar=clamp((p-.29)/.14);
  for(let i=0;i<waves.length;i++){const w=waves[i],q=clamp((roar-i*.16)/.75);w.visible=roar>0&&roar<1&&q>0&&q<1;w.position.copy(head.localToWorld(V(0,.045,.40)));w.position.x+=.30+q*1.25;w.rotation.y=Math.PI/2;w.scale.setScalar(.38+q*1.25);w.material.opacity=Math.sin(q*Math.PI)*.44;}
  const h=clamp((p-POSE_HIT)/.10);for(let i=0;i<rings.length;i++){const r=rings[i],q=clamp(h-i*.19);r.visible=h>0&&h<1&&q>0;r.position.copy(end);r.position.x+=.08*i;r.rotation.y=Math.PI/2;r.scale.setScalar(.15+q*(1.5+i*.4));r.material.opacity=(1-q)*.9;}
  shock.visible=landQ>0&&landQ<1;shock.position.copy(ground);shock.scale.setScalar(.5+landQ*2.4);shock.material.opacity=(1-landQ)*.7;
  for(let i=0;i<dust.length;i++){const q=landQ,a=i*2.399963,d=dust[i];d.visible=q>0&&q<1;d.position.set(ground.x+Math.cos(a)*q*2.1,.12+Math.sin(Math.PI*q)*.45,Math.sin(a)*q*2.1);d.scale.setScalar(.5+q*2);d.material.opacity=Math.sin(q*Math.PI)*.16;}
  shadow.material.opacity=.18*(1-exit)*smooth(p/.146);
  const impactShake=clamp((p-POSE_HIT)/.058),landShake=clamp((p-.146)/.065);
  const a=p>=POSE_HIT&&impactShake<1?(1-impactShake)**2*.43:0,b=p>=.146&&landShake<1?(1-landShake)**2*.18:0;
  const roarShake=p>.29&&p<.43?Math.sin(roar*Math.PI)*.052:0;
  return {shakeX:Math.cos(t*75)*(a+b+roarShake),shakeY:Math.sin(t*92)*(a+b+roarShake)*.57,phase:p<.146?'Summoning':p<.29?'Landing':p<.43?'Roar':p<POSE_RELEASE?'Wind-up':p<POSE_HIT?'Club throw':p<.9?'Impact':'Dismiss'};
 }
 function dispose(){scene.remove(fx);sculpt?.skeleton.dispose();const gs=new Set(),ms=new Set();fx.traverse(n=>{if(n.isMesh){gs.add(n.geometry);ms.add(n.material);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
 // The skin has independent pose-driven bones, so show controller connections
 // explicitly rather than relying on SkeletonHelper's parent hierarchy.
 const links=[[hips,lumbar],[lumbar,midSpine],[midSpine,chestRig],[chestRig,neckRig],[neckRig,head],[chestRig,arms[0].clavicle],[chestRig,arms[1].clavicle],[arms[0].clavicle,arms[0].upper],[arms[1].clavicle,arms[1].upper],[torso,arms[0].upper],[arms[0].upper,arms[0].lower],[arms[0].lower,arms[0].hand],[arms[0].hand,arms[0].gripSocket],[torso,arms[1].upper],[arms[1].upper,arms[1].lower],[arms[1].lower,arms[1].hand],[hips,legs[0].upper],[legs[0].upper,legs[0].lower],[legs[0].lower,legs[0].foot],[hips,legs[1].upper],[legs[1].upper,legs[1].lower],[legs[1].lower,legs[1].foot]];
 const lines=new Float32Array(links.length*6),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(lines,3));
 const helper=new T.LineSegments(geo,new T.LineBasicMaterial({color:0x7bead8,depthTest:false,transparent:true,opacity:.95}));helper.frustumCulled=false;helper.visible=false;helper.renderOrder=30;scene.add(helper);
 function syncHelper(){if(!helper.visible)return;root.updateWorldMatrix(true,true);let i=0;for(const link of links)for(const node of link){const p=node.getWorldPosition(V());lines[i++]=p.x;lines[i++]=p.y;lines[i++]=p.z;}geo.attributes.position.needsUpdate=true;}
 const trailGeo=new T.BufferGeometry().setFromPoints(flightCurve.getPoints(48)),trail=new T.Line(trailGeo,new T.LineBasicMaterial({color:0xffc16b,depthTest:false,transparent:true,opacity:.9}));trail.visible=false;trail.renderOrder=31;scene.add(trail);
 const marker=new T.AxesHelper(.38);marker.visible=false;scene.add(marker);function syncWeapon(){if(marker.visible){marker.position.copy(club.position);marker.quaternion.copy(club.quaternion);}}
 const destroy=()=>{scene.remove(helper,trail,marker);helper.geometry.dispose();helper.material.dispose();trail.geometry.dispose();trail.material.dispose();marker.geometry.dispose();marker.material.dispose();dispose();};
 tick(0);return {tick(t){const f=tick(t);syncHelper();syncWeapon();return f;},dispose:destroy,setSkeleton(v){helper.visible=!!v;syncHelper();},setWeaponDebug(v){trail.visible=marker.visible=!!v;syncWeapon();}};
}
