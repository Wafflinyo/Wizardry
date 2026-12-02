// Cyclops prototype: articulated low-poly geometry, based on cyclops.webp,
// cyclops-motion.webp and cyclops-windup.webp. Local forward is +Z.
export const CYCLOPS_DURATION=3.95,CYCLOPS_RELEASE=.74,CYCLOPS_HIT=.80;
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function createCyclops3D(T,scene,{target=new T.Vector3(3.7,0,0)}={}){
 const fx=new T.Group();scene.add(fx);const root=new T.Group();fx.add(root);
 root.rotation.y=Math.PI/2;root.position.set(-.55,0,0);
 const skin=new T.MeshStandardMaterial({color:0xb88968,roughness:.93,flatShading:true});
 const darkSkin=new T.MeshStandardMaterial({color:0x94664d,roughness:1,flatShading:true});
 const lightSkin=new T.MeshStandardMaterial({color:0xc69873,roughness:1,flatShading:true});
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
 const hips=group(root,0,1.9,0),torso=group(hips);
 // Broad V-shaped trunk, individually modeled chest, abdominals and trapezius.
 ell(torso,skin,0,.65,0,.81,.98,.43);
 ell(torso,darkSkin,0,.22,0,.65,.39,.43);
 ell(torso,skin,0,1.22,-.075,.72,.34,.42);
 for(const s of [-1,1]){
  const pec=ell(torso,lightSkin,s*.385,.99,.30,.47,.30,.27);pec.rotation.z=-s*.12;
  const trap=ell(torso,skin,s*.38,1.29,-.035,.44,.25,.34);trap.rotation.z=-s*.31;
  for(let i=0;i<3;i++)ell(torso,skin,s*.18,.65-i*.21,.365-i*.025,.205,.15,.14);
  const ob=ell(torso,skin,s*.50,.48,.13,.22,.44,.31);ob.rotation.z=s*.17;
 }
 const belt=group(hips,0,-.06,0);belt.scale.z=.75;
 cylinder(belt,leatherDark,0,0,0,.68,.70,.23,12);
 cylinder(belt,gold,0,.112,0,.70,.70,.06,12);cylinder(belt,gold,0,-.112,0,.72,.72,.06,12);
 for(let i=0;i<10;i++){const a=i*Math.PI/5,trim=mesh(belt,new T.BoxGeometry(.105,.095,.038),gold,Math.sin(a)*.69,0,Math.cos(a)*.69);trim.rotation.y=a;}
 for(let i=0;i<12;i++){const a=i*Math.PI/6,g=group(hips,0,-.19,0);g.rotation.y=a;
  plate(g,leather,[[-.15,0,.54],[.15,0,.54],[.22,-.58,.77],[-.22,-.58,.77],[-.15,0,.47],[.15,0,.47],[.22,-.58,.70],[-.22,-.58,.70]],[0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7]);
  const hem=mesh(g,new T.BoxGeometry(.39,.055,.075),gold,0,-.54,.755);hem.rotation.x=-.36;
 }
 const cloth=group(hips,0,-.14,.59);
 plate(cloth,teal,[[-.22,0,0],[.22,0,0],[.18,-.49,.16],[0,-.73,.16],[-.18,-.49,.16],[0,-.22,.09]],[0,5,1,1,5,2,2,5,3,3,5,4,4,5,0]);
 // Heavy jaw, single eye socket, pronounced brow and pointed ears.
 const head=group(torso,0,1.45,.06);
 ell(head,skin,0,.27,0,.43,.47,.38);
 ell(head,darkSkin,0,.07,.11,.36,.28,.33);
 ell(head,skin,0,.19,.29,.32,.25,.22);
 for(const s of [-1,1]){
  const ear=ell(head,skin,s*.43,.24,-.005,.22,.11,.10,0);ear.rotation.z=s*.28;
  const inner=ell(head,darkSkin,s*.47,.24,.063,.105,.052,.029,0);inner.rotation.z=s*.28;
  const cheek=ell(head,lightSkin,s*.255,.18,.29,.17,.16,.14);cheek.rotation.z=s*.20;
  ell(head,hair,s*.27,-.005,.21,.125,.18,.17);
 }
 ell(head,hair,0,.54,-.08,.34,.16,.29);
 const socket=ell(head,darkSkin,0,.34,.345,.235,.175,.105);
 ell(head,mouthMat,0,.35,.414,.197,.130,.047);
 ell(head,eyeMat,0,.35,.457,.105,.107,.040);
 ell(head,black,0,.35,.492,.041,.073,.012);
 ell(head,tooth,-.025,.38,.502,.016,.016,.007,0);
 const brow=group(head,0,.46,.36);
 const browMesh=ell(brow,hair,0,0,.015,.29,.105,.125);
 ell(head,skin,0,.235,.435,.112,.115,.11,0);
 const upperMouth=ell(head,mouthMat,0,.049,.333,.205,.13,.055);
 const jaw=group(head,0,.035,.12);ell(jaw,skin,0,-.11,.16,.28,.16,.22);ell(jaw,hair,0,-.115,.105,.285,.14,.17);
 const oral=ell(jaw,mouthMat,0,-.005,.225,.18,.066,.055);
 for(let i=0;i<6;i++){const x=(i-2.5)*.054;const u=mesh(head,new T.BoxGeometry(.043,.052,.045),tooth,x,.079,.391);u.rotation.z=(i-2.5)*.055;
  const l=mesh(jaw,new T.BoxGeometry(.041,.048,.045),tooth,x,-.026,.265);l.rotation.z=(2.5-i)*.035;}
 const tongue=ell(jaw,new T.MeshStandardMaterial({color:0x9c5c50,roughness:1,flatShading:true}),0,-.035,.21,.135,.035,.07);
 // Segment rigs: continuous joints, shaped biceps/forearms and fingers.
 function muscle(p,len,wide,depth,kind){
  const g=group(p);
  ell(g,skin,0,len*.52,0,wide,len*.60,depth);
  if(kind==='upper')ell(g,lightSkin,0,len*.57,.07,wide*.92,len*.39,depth*.9);
  else if(kind==='fore')ell(g,skin,0,len*.42,-.025,wide*.93,len*.40,depth*.9);
  return g;
 }
 function align(g,a,b,len){g.position.copy(a);const d=b.clone().sub(a);g.quaternion.setFromUnitVectors(Y,d.clone().normalize());g.scale.set(1,d.length()/len,1);}
 function arm(s){
  const shoulder=ell(torso,skin,s*.83,1.05,0,.39,.40,.37);
  const upper=muscle(torso,.78,.30,.31,'upper'),lower=muscle(torso,.70,.235,.255,'fore');
  const joint=ell(torso,skin,0,0,0,.24,.24,.24);
  band(lower,.48,.247,.20);for(let i=0;i<8;i++){const a=i*Math.PI/4,stud=ell(lower,goldDark,Math.sin(a)*.247,.48,Math.cos(a)*.247,.043,.05,.043,0);}
  const hand=group(torso);ell(hand,skin,0,.12,0,.205,.21,.17);
  const fingers=[];for(let i=0;i<4;i++){const f=group(hand,(i-1.5)*.087,.25,.015);ell(f,skin,0,.10,0,.053,.13,.059);const tip=group(f,0,.19,0);ell(tip,skin,0,.035,0,.045,.085,.05);fingers.push([f,tip]);}
  const thumb=group(hand,s*.17,.10,0);ell(thumb,skin,s*.04,.075,.055,.065,.13,.067);
  return {s,shoulder,upper,lower,joint,hand,fingers,thumb};
 }
 const arms=[arm(-1),arm(1)],throwArm=arms[0];
 function armPose(a,elbow,wrist,open=0){
  const sh=V(a.s*.79,1.06,0);align(a.upper,sh,elbow,.78);align(a.lower,elbow,wrist,.70);a.joint.position.copy(elbow);
  a.hand.position.copy(wrist);a.hand.quaternion.setFromUnitVectors(Y,wrist.clone().sub(elbow).normalize());
  for(const [i,[f,tip]] of a.fingers.entries()){f.rotation.x=.95*(1-open)-.1*open;f.rotation.z=(i-1.5)*.12*open;tip.rotation.x=1.02*(1-open);}
  a.thumb.rotation.x=.72*(1-open);
 }
 function leg(s){
  const upper=muscle(root,.88,.35,.34,'leg'),lower=muscle(root,.81,.245,.27,'leg'),knee=ell(root,skin,0,0,0,.29,.28,.29),foot=group(root);
  ell(foot,leatherDark,0,.075,.14,.32,.075,.47);ell(foot,skin,0,.18,.16,.29,.17,.38);
  for(let i=0;i<5;i++)ell(foot,skin,(i-2)*.103,.145,.45-Math.abs(i-2)*.035,.057,.08,.105,0);
  for(const z of [.13,.34]){const strap=ell(foot,leather,0,.24,z,.29,.052,.095);strap.rotation.z=.05*s;}
  for(const y of [.28,.49]){const b=cylinder(lower,leather,0,y,0,.255,.255,.075,10);}
  return {s,upper,lower,knee,foot};
 }
 const legs=[leg(-1),leg(1)];
 function legPose(l,hip,knee,ankle,yaw){align(l.upper,hip,knee,.88);align(l.lower,knee,ankle,.81);l.knee.position.copy(knee);l.foot.position.set(ankle.x,ankle.y-.18,ankle.z);l.foot.rotation.y=yaw;}
 function clubModel(p){
  const g=group(p);
  // Tapered timber, narrow grip, heavy flared end, studded bronze hoops.
  const profile=[[-.30,.115],[-.20,.15],[.20,.15],[.34,.22],[.66,.29],[1.05,.37],[1.27,.34]];
  const geometry=new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),9);
  mesh(g,geometry,wood);
  for(const [y,r,h] of [[-.25,.16,.09],[.30,.225,.10],[.68,.30,.12],[1.19,.375,.15]]){
   cylinder(g,gold,0,y,0,r,r,h,9);
   for(let i=0;i<9;i++){const a=i*Math.PI*2/9;ell(g,goldDark,Math.sin(a)*r,y,Math.cos(a)*r,.048,.046,.048,0);}
  }
  for(let j=0;j<7;j++){const a=j*Math.PI*2/7;const ridge=ell(g,leatherDark,Math.sin(a)*.153,.02,Math.cos(a)*.153,.025,.21,.025,0);}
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
 [.62,1.92,-.08,-.72,-.13,-.09,.75,[-1.26,1.24,-.38],[-.95,1.57,-.86],[1.08,.98,.39],[.84,1.13,1.04],[-.10,.43,-.9],.75],
 [.692,1.87,-.01,-.52,-.12,-.03,.64,[-1.24,1.21,-.20],[-.99,1.56,-.62],[1.10,.89,.30],[.91,.99,.94],[-.13,.39,-.91],.75],
 [.724,1.90,.10,.08,.10,.01,.47,[-1.04,1.13,.31],[-.69,1.24,.89],[1.15,.67,-.27],[1.06,.29,-.77],[.07,.14,.99],.72],
 [.74,1.88,.19,.36,.16,.05,.52,[-.91,1.08,.61],[-.67,1.07,1.24],[1.16,.64,-.30],[1.05,.25,-.79],[.09,.01,1],.72],
 [.782,1.79,.29,.52,.18,.11,.26,[-.83,1.01,.63],[-.48,.82,1.25],[1.19,.60,-.32],[1.04,.15,-.77],[.08,.0,1],.73],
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
 function pose(p){
  const [,height,rx,ry,rz,hx,open,e1,w1,e2,w2,dir,spread]=sampled(p);
  hips.position.set(0,height,.12*smooth((p-.69)/.07));torso.rotation.set(rx,ry,rz);
  head.rotation.set(hx,-ry*.38,-rz*.25);jaw.rotation.x=open*.83;upperMouth.scale.y=.055+open*.16;upperMouth.position.y=.065-open*.047;oral.scale.y=.05+open*.065;brow.rotation.x=-.08-open*.15;
  cloth.rotation.x=-.08+Math.sin(p*35)*.06;
  armPose(arms[0],V(...e1),V(...w1),smooth((p-.733)/.028));armPose(arms[1],V(...e2),V(...w2),.16+.84*Math.max(smooth((p-.25)/.07)*(1-smooth((p-.36)/.07)),smooth((p-.49)/.08)*(1-smooth((p-.68)/.065))));
  for(const l of legs){const s=l.s,step=s===-1?smooth((p-.68)/.06):0,ankle=V(s*spread,.19,s===-1?.14+step*.47:-.19);
   const hip=V(s*.39,height-.20,hips.position.z),knee=V(s*(spread+.065),(height+.19)*.49,.31+step*.33+(1.9-height)*.55);legPose(l,hip,knee,ankle,s*.15);}
  root.position.y=p<.146?6.2*(1-(p/.146)**2):0;
  root.updateWorldMatrix(true,true);
  const grip=throwArm.hand.localToWorld(V(0,.14,.025));
  const forward=V(...dir).normalize().applyQuaternion(torso.getWorldQuaternion(new T.Quaternion()));
  return {grip,rotation:new T.Quaternion().setFromUnitVectors(Y,forward)};
 }
 const releasePose=pose(CYCLOPS_RELEASE),end=target.clone().add(V(-.20,1.34,0));
 // Flat horizontal spin, exactly detached from the animated grip at release.
 const turn=new T.Quaternion(),spinAxis=Y.clone(),clubCenter=V(0,.48,0),releaseCenter=releasePose.grip.clone().add(clubCenter.clone().applyQuaternion(releasePose.rotation));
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
  const p=clamp(t/CYCLOPS_DURATION),state=pose(p),exit=smooth((p-.90)/.10);
  root.position.y+=exit*.25;root.visible=p<1;for(const m of originalMaterials){m.opacity=1-exit;const transparent=exit>0;if(m.transparent!==transparent){m.transparent=transparent;m.depthWrite=!transparent;m.needsUpdate=true;}}
  if(p<CYCLOPS_RELEASE){club.visible=true;club.position.copy(state.grip);club.quaternion.copy(state.rotation);}
  else if(p<CYCLOPS_HIT){const q=clamp((p-CYCLOPS_RELEASE)/(CYCLOPS_HIT-CYCLOPS_RELEASE));club.visible=true;turn.setFromAxisAngle(spinAxis,q*Math.PI*5);club.quaternion.copy(turn).multiply(releasePose.rotation);club.position.copy(releaseCenter).lerp(end,q).sub(clubCenter.clone().applyQuaternion(club.quaternion));club.position.y+=.15*Math.sin(Math.PI*q);}
  else club.visible=false;
  const ground=V(-.55,.06,0),landQ=clamp((p-.146)/.16),hitQ=clamp((p-CYCLOPS_HIT)/.17);
  burst(landing,landQ,ground,2.2,.82);burst(impact,hitQ,end,1.75,.75);
  const roar=clamp((p-.29)/.14);
  for(let i=0;i<waves.length;i++){const w=waves[i],q=clamp((roar-i*.16)/.75);w.visible=roar>0&&roar<1&&q>0&&q<1;w.position.copy(head.localToWorld(V(0,.045,.40)));w.position.x+=.30+q*1.25;w.rotation.y=Math.PI/2;w.scale.setScalar(.38+q*1.25);w.material.opacity=Math.sin(q*Math.PI)*.44;}
  const h=clamp((p-CYCLOPS_HIT)/.10);for(let i=0;i<rings.length;i++){const r=rings[i],q=clamp(h-i*.19);r.visible=h>0&&h<1&&q>0;r.position.copy(end);r.position.x+=.08*i;r.rotation.y=Math.PI/2;r.scale.setScalar(.15+q*(1.5+i*.4));r.material.opacity=(1-q)*.9;}
  shock.visible=landQ>0&&landQ<1;shock.position.copy(ground);shock.scale.setScalar(.5+landQ*2.4);shock.material.opacity=(1-landQ)*.7;
  for(let i=0;i<dust.length;i++){const q=landQ,a=i*2.399963,d=dust[i];d.visible=q>0&&q<1;d.position.set(ground.x+Math.cos(a)*q*2.1,.12+Math.sin(Math.PI*q)*.45,Math.sin(a)*q*2.1);d.scale.setScalar(.5+q*2);d.material.opacity=Math.sin(q*Math.PI)*.16;}
  shadow.material.opacity=.18*(1-exit)*smooth(p/.146);
  const impactShake=clamp((p-CYCLOPS_HIT)/.058),landShake=clamp((p-.146)/.065);
  const a=p>=CYCLOPS_HIT&&impactShake<1?(1-impactShake)**2*.29:0,b=p>=.146&&landShake<1?(1-landShake)**2*.12:0;
  const roarShake=p>.29&&p<.43?Math.sin(roar*Math.PI)*.052:0;
  return {shakeX:Math.cos(t*75)*(a+b+roarShake),shakeY:Math.sin(t*92)*(a+b+roarShake)*.57,phase:p<.146?'Summoning':p<.29?'Landing':p<.43?'Roar':p<CYCLOPS_RELEASE?'Wind-up':p<CYCLOPS_HIT?'Club throw':p<.9?'Impact':'Dismiss'};
 }
 function dispose(){scene.remove(fx);const gs=new Set(),ms=new Set();fx.traverse(n=>{if(n.isMesh){gs.add(n.geometry);ms.add(n.material);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
 tick(0);return {tick,dispose};
}
