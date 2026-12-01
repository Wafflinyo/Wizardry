// Low-poly articulated manor enemies, shared by overworld and battle.
export function createManorEnemy(T,variant){
 const root=new T.Group(),body=new T.Group();root.add(body);const magma=variant==='magmaGolem';
 const mat=(c,e=0,i=0)=>new T.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:i,roughness:.85,flatShading:true});
 const hot=mat(0xffb548,0xff5700,1.4),lava=mat(0xff4e19,0xd82c09,1.1),red=mat(0x8e261b,0x66140a,.38),red2=mat(0xb43823,0x761b0c,.42),crust=mat(0x481f21,0x40110b,.24),blue=mat(0x419cff,0x1679ff,.9),ice=mat(0xb4efff,0x7acfff,1.3),dark=mat(0x26406d,0x10254e,.4);
 const add=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
 const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
 const stone=(p,x,y,z,sx,sy,sz,m=red)=>{const o=add(p,new T.DodecahedronGeometry(1,0),m,x,y,z);o.scale.set(sx,sy,sz);return o};
 const rod=(p,a,b,r,m)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),o=add(p,new T.CylinderGeometry(r,r,d.length(),5),m);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o};
 // Exposed molten seams between separate angular plates rather than painted stripes on a single rock.
 let seed=19;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 function boulder(p,x,y,z,sx,sy,sz){
  const g=group(p,x,y,z);g.scale.set(sx,sy,sz);
  const base=new T.IcosahedronGeometry(1,1).toNonIndexed(),pos=base.getAttribute('position'),v=[],materials=[];
  // Separate each triangular facet slightly so the red/orange core shows through actual fissures.
  for(let i=0;i<pos.count;i+=3){const a=new T.Vector3().fromBufferAttribute(pos,i),b=new T.Vector3().fromBufferAttribute(pos,i+1),c=new T.Vector3().fromBufferAttribute(pos,i+2),center=a.clone().add(b).add(c).multiplyScalar(1/3),shrink=.91+rand()*.035;for(const q of [a,b,c]){q.lerp(center,1-shrink).multiplyScalar(1.018);v.push(q.x,q.y,q.z)}materials.push(rand()<.22?2:rand()<.55?0:1);}
  const surface=new T.BufferGeometry();surface.setAttribute('position',new T.Float32BufferAttribute(v,3));surface.computeVertexNormals();for(let i=0;i<materials.length;i++)surface.addGroup(i*3,3,materials[i]);
  // Merge same-color facets into three draw ranges (one draw per rock material).
  const sorted=[];for(let k=0;k<3;k++)for(let i=0;i<materials.length;i++)if(materials[i]===k)sorted.push(...v.slice(i*9,i*9+9));
  surface.setAttribute('position',new T.Float32BufferAttribute(sorted,3));surface.computeVertexNormals();surface.clearGroups();let offset=0;for(let k=0;k<3;k++){const count=materials.filter(m=>m===k).length*3;surface.addGroup(offset,count,k);offset+=count}
  add(g,new T.IcosahedronGeometry(.955,1),lava);add(g,surface,[red,red2,crust]);base.dispose();return g;
 }
 const arms=[],legs=[],head=group(body,0,magma?1.97:1.05,0),torso=group(body,0,magma?1.33:.73,0);
 let charge=null,tail=null;
 if(magma){
  boulder(torso,0,0,0,.52,.55,.37);boulder(body,0,.80,0,.37,.25,.29);boulder(head,0,0,0,.34,.31,.30);
  stone(torso,0,.03,.345,.16,.22,.055,lava);stone(torso,0,.035,.39,.087,.13,.035,hot);
  for(const s of [-1,1]){
   stone(head,s*.12,.035,.272,.065,.041,.035,hot);boulder(head,s*.20,-.13,.12,.15,.13,.15);
   const shoulder=group(torso,s*.45,.27,0),elbow=group(shoulder,s*.11,-.37,0),wrist=group(elbow,s*.06,-.34,.018);
   boulder(shoulder,s*.10,-.08,0,.27,.30,.27);stone(elbow,0,0,0,.17,.15,.17,lava);boulder(elbow,s*.035,-.17,0,.22,.24,.22);boulder(wrist,0,-.12,.025,.25,.20,.25);arms.push({shoulder,elbow,wrist});
   const hip=group(body,s*.23,.79,0),knee=group(hip,0,-.34,0),ankle=group(knee,0,-.32,0),toe=group(ankle,0,-.035,.15);
   boulder(hip,0,-.15,0,.22,.24,.22);stone(knee,0,0,0,.155,.14,.16,lava);boulder(knee,0,-.15,0,.19,.23,.19);boulder(ankle,0,-.055,.035,.23,.13,.19);boulder(toe,0,0,.09,.22,.11,.17);legs.push({hip,knee,ankle,toe});
  }
  charge=group(body,0,1.52,.83);stone(charge,0,0,0,.16,.16,.16,lava);stone(charge,0,0,.02,.09,.09,.09,hot);charge.visible=false;
 }else{
  stone(torso,0,0,0,.22,.30,.20,blue);stone(head,0,0,0,.24,.25,.22,ice);
  for(const s of [-1,1]){stone(head,s*.085,.03,.205,.041,.047,.02,dark);const shoulder=group(torso,s*.19,.05,0),elbow=group(shoulder,s*.13,0,0),wrist=group(elbow,s*.11,.035,0);stone(shoulder,s*.065,0,0,.11,.12,.1,blue);stone(wrist,0,0,0,.095,.11,.1,ice);arms.push({shoulder,elbow,wrist});const bolt=[[0,0,0],[s*.12,.19,.02],[s*.045,.24,0],[s*.22,.43,.04]];for(let i=1;i<bolt.length;i++)rod(wrist,bolt[i-1],bolt[i],.016,blue)}
  const crown=add(head,new T.ConeGeometry(.13,.30,5),blue,0,.27,-.025);crown.rotation.z=.22;tail=add(torso,new T.ConeGeometry(.12,.42,5),blue,0,-.32,0);tail.rotation.z=Math.PI;
  charge=group(body,0,.9,.42);stone(charge,0,0,0,.12,.12,.12,ice);charge.visible=false;
 }
 const durations={Idle:2.4,Walk:1.12,Run:.78,Cast:1.85,Defeat:1.65};
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 function pose(kind,t){
  const walk=kind==='Walk'||kind==='Run',cast=kind==='Cast',defeat=kind==='Defeat',p=t/(durations[kind]||1),cycle=p*Math.PI*2,breath=Math.sin(t*3.4);
  body.position.set(0,magma?breath*.018:.13+breath*.065,0);body.rotation.set(0,0,0);torso.rotation.set(0,0,0);head.rotation.set(0,0,0);charge.visible=false;charge.scale.setScalar(1);
  for(const a of arms){a.shoulder.rotation.set(0,0,0);a.elbow.rotation.set(0,0,0);a.wrist.rotation.set(0,0,0)}
  for(const l of legs){l.hip.rotation.set(0,0,0);l.knee.rotation.set(0,0,0);l.ankle.rotation.set(0,0,0);l.toe.rotation.set(0,0,0)}
  if(walk&&magma){
   const amp=kind==='Run'?1.18:1;body.position.y=.025+.035*Math.cos(cycle*2);body.rotation.z=.035*Math.sin(cycle);torso.rotation.y=.12*Math.sin(cycle);head.rotation.y=-torso.rotation.y*.5;
   for(let i=0;i<2;i++){const a=cycle+i*Math.PI,s=Math.sin(a),swing=Math.max(0,Math.cos(a)),plant=Math.max(0,-Math.cos(a));const l=legs[i],arm=arms[i];
    l.hip.rotation.x=.38*amp*s;l.knee.rotation.x=.67*amp*swing;l.ankle.rotation.x=-l.hip.rotation.x-l.knee.rotation.x+.20*plant-.18*swing;l.toe.rotation.x=.25*plant-.10*swing;
    arm.shoulder.rotation.x=-.31*amp*s;arm.elbow.rotation.x=-.17-.26*Math.max(0,-s);arm.wrist.rotation.x=.09*s;arm.shoulder.rotation.z=(i?1:-1)*.065;
   }
  }else if(cast){
   const wind=ease(p/.33),release=ease((p-.33)/.19),recover=ease((p-.60)/.40),lift=wind*(1-recover);body.rotation.x=(.15*wind-.28*release)*(1-recover);torso.rotation.x=body.rotation.x*.35;head.rotation.x=-body.rotation.x*.6;
   for(const [i,a] of arms.entries()){const s=i?1:-1;a.shoulder.rotation.x=(-.72*wind-.95*release)*(1-recover);a.shoulder.rotation.z=s*(.24*lift-.10*release*(1-recover));a.elbow.rotation.x=(-1.05*wind+.8*release)*(1-recover);a.wrist.rotation.x=.25*lift;}
   for(const l of legs){l.hip.rotation.x=-.15*lift;l.knee.rotation.x=.32*lift;l.ankle.rotation.x=-.17*lift;}
   if(magma)body.position.y=-.10*lift;charge.visible=p>.17&&p<.68;charge.scale.setScalar(.3+1.2*wind-.45*release);charge.position.z=(magma?.83:.42)+.36*release;
  }else if(defeat){
   const buckle=ease(p/.35),fall=ease((p-.30)/.70);body.rotation.x=1.43*fall;body.position.y=magma?-.14*buckle+.05*fall:.12*(1-fall);body.position.z=.36*fall;body.rotation.z=.16*fall;head.rotation.x=.30*buckle;torso.rotation.x=.12*buckle;
   for(const [i,a] of arms.entries()){a.shoulder.rotation.x=-.32*buckle+.82*fall;a.shoulder.rotation.z=(i?1:-1)*.48*fall;a.elbow.rotation.x=-.70*buckle+.52*fall;}
   for(const l of legs){l.hip.rotation.x=-.36*buckle+.55*fall;l.knee.rotation.x=.88*buckle-.42*fall;l.ankle.rotation.x=-.23*buckle;}
   if(p>.90)body.position.y+=magma?0:-.12*fall;
  }else{
   torso.rotation.z=breath*.025;head.rotation.y=Math.sin(t*1.6)*.045;
   for(const [i,a] of arms.entries()){const s=i?1:-1;a.shoulder.rotation.x=.05*Math.sin(t*3+i);a.shoulder.rotation.z=s*(magma?.04:.16+breath*.10);a.elbow.rotation.x=magma?-.12-.05*breath:-.24;}
   if(!magma&&walk){body.rotation.x=.12;for(const a of arms)a.shoulder.rotation.x=-.35;}
  }
  if(tail){tail.rotation.z=Math.PI+.15*Math.sin(t*5);tail.rotation.x=.15*Math.cos(t*4);}
 }
 pose('Idle',0);return {root,pose,durations};
}
