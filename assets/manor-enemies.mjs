// Actual low-poly mesh monsters, shared between the overworld and battle renderer.
export function createManorEnemy(T,variant){
 const root=new T.Group(),body=new T.Group();root.add(body);const magma=variant==='magmaGolem';
 const mat=(c,e=0,i=0)=>new T.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:i,roughness:.85,flatShading:true});
 const rock=mat(0x382c2d),basalt=mat(0x51403b),lava=mat(0xff6b19,0xff3900,1.5),hot=mat(0xffdc72,0xff8d00,1.4),blue=mat(0x4bafff,0x147aff,.9),ice=mat(0xb4efff,0x7acfff,1.3),dark=mat(0x26406d,0x10254e,.4);
 const add=(p,g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
 const stone=(p,x,y,z,sx,sy,sz,m=rock)=>{const o=add(p,new T.DodecahedronGeometry(1,0),m,x,y,z);o.scale.set(sx,sy,sz);return o};
 const rod=(p,a,b,r,m)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),o=add(p,new T.CylinderGeometry(r,r,d.length(),5),m,0,0,0);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o};
 const arms=[],legs=[];
 if(magma){
  stone(body,0,1.18,0,.47,.58,.35,basalt);stone(body,0,.73,0,.34,.24,.29);stone(body,0,1.83,0,.34,.31,.30);
  stone(body,0,1.27,.31,.18,.24,.075,lava);stone(body,0,1.28,.38,.095,.13,.035,hot);
  for(const sign of [-1,1]){
   stone(body,sign*.12,1.86,.269,.058,.046,.033,hot);
   const a=new T.Group();a.position.set(sign*.43,1.49,0);body.add(a);arms.push(a);stone(a,sign*.13,-.05,0,.26,.29,.29);stone(a,sign*.19,-.40,.02,.22,.28,.23,basalt);stone(a,sign*.20,-.69,.05,.24,.22,.25);rod(a,[sign*.19,-.19,.22],[sign*.20,-.44,.24],.032,lava);
   const l=new T.Group();l.position.set(sign*.21,.73,0);body.add(l);legs.push(l);stone(l,0,-.20,0,.20,.25,.22);stone(l,0,-.48,.01,.18,.23,.20,basalt);stone(l,0,-.64,.09,.23,.13,.31);rod(l,[-.07,-.29,.18],[.05,-.48,.20],.027,lava);
   rod(body,[sign*.16,1.57,.27],[sign*.31,1.38,.27],.023,lava);rod(body,[sign*.31,1.38,.27],[sign*.22,1.06,.30],.024,lava);
  }
 }else{
  stone(body,0,.72,0,.22,.30,.20,blue);stone(body,0,1.05,0,.24,.25,.22,ice);stone(body,0,.49,0,.10,.18,.09,dark);
  for(const sign of [-1,1]){stone(body,sign*.085,1.08,.205,.041,.047,.02,dark);const a=new T.Group();a.position.set(sign*.19,.78,0);body.add(a);arms.push(a);stone(a,sign*.13,0,0,.12,.13,.10,blue);stone(a,sign*.25,.05,0,.095,.11,.10,ice);
   const bolt=[[sign*.29,.08,0],[sign*.39,.28,.02],[sign*.30,.31,0],[sign*.47,.54,.04]];for(let i=1;i<bolt.length;i++)rod(a,bolt[i-1],bolt[i],.016,blue);
  }
  const crown=add(body,new T.ConeGeometry(.13,.30,5),blue,0,1.32,-.025);crown.rotation.z=.22;
  const tail=add(body,new T.ConeGeometry(.12,.32,5),blue,0,.35,0);tail.rotation.z=Math.PI;
 }
 const durations={Idle:2.4,Walk:.9,Run:.65,Cast:1.6,Defeat:1.25};
 function pose(kind,t){const phase=t*5,walk=kind==='Walk'||kind==='Run',cast=kind==='Cast',defeat=kind==='Defeat';body.rotation.set(defeat?-Math.min(1,t/1.25)*1.52:0,0,0);body.position.set(0,defeat?-.12*Math.min(1,t/1.25):magma?Math.sin(phase)*.025:(.12+Math.sin(phase)*.08),0);arms.forEach((a,i)=>{a.rotation.x=cast?-1.4*Math.sin(Math.min(1,t/1.6)*Math.PI):walk?Math.sin(phase*1.7+i*Math.PI)*.35:Math.sin(phase+i)*.055;a.rotation.z=!magma?(i?1:-1)*(.15+Math.sin(phase)*.18):0});legs.forEach((l,i)=>l.rotation.x=walk?Math.sin(phase*1.7+i*Math.PI)*.4:0);}
 pose('Idle',0);return {root,pose,durations};
}
