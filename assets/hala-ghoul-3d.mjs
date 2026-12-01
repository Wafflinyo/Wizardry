// Articulated procedural low-poly ghost models. No external textures or baked backgrounds.
export function createHalaGhoul(T,baby=false){
 const root=new T.Group(),float=new T.Group();root.add(float);
 const mat=(color,opacity=1)=>new T.MeshStandardMaterial({color,roughness:.88,flatShading:true,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide});
 const skin=mat(0xb5c9cd),dress=mat(0xc0d7db),hair=mat(0x35424e),shadow=mat(0x222b39),eye=mat(0x99f6ec),rag=mat(0x879eac,.77);
 function mesh(parent,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o}
 function pivot(parent,x,y,z){const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
 function ell(parent,m,x,y,z,sx,sy,sz){const o=mesh(parent,new T.IcosahedronGeometry(1,1),m,x,y,z);o.scale.set(sx,sy,sz);return o}
 const body=pivot(float,0,1.15,0);ell(body,dress,0,.15,0,.36,.49,.24);const head=pivot(body,0,.67,0);ell(head,skin,0,.12,.015,.29,.34,.25);ell(head,hair,0,.24,-.09,.34,.35,.26);ell(head,hair,-.21,.02,-.04,.14,.43,.18);ell(head,hair,.21,-.03,-.04,.14,.49,.18);
 for(const s of [-1,1]){ell(head,shadow,s*.105,.15,.222,.081,.085,.039);ell(head,eye,s*.105,.15,.255,.036,.042,.014)}ell(head,shadow,0,-.015,.24,.073,.055,.025);
 const skirt=pivot(body,0,-.13,0),segments=18,rows=5,vertices=[],indices=[];
 for(let j=0;j<=rows;j++)for(let i=0;i<=segments;i++){const t=j/rows,a=i/segments*Math.PI*2,r=.28+.41*t;vertices.push(Math.cos(a)*r,-t*1.08+(j===rows?(.09+.12*Math.sin(i*2.7)):0),Math.sin(a)*r*.7);}
 for(let j=0;j<rows;j++)for(let i=0;i<segments;i++){const a=j*(segments+1)+i,b=a+segments+1;indices.push(a,b,a+1,b,b+1,a+1)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();const gown=mesh(skirt,geo,dress),tail=pivot(skirt,0,-.92,0);
 for(let i=0;i<10;i++){const a=i*Math.PI/5;const o=mesh(tail,new T.ConeGeometry(.16,.36+(i%3)*.09,3),rag,Math.cos(a)*.56,-.08,Math.sin(a)*.4);o.rotation.z=Math.PI+.22*Math.cos(a);o.rotation.x=.2*Math.sin(a)}
 const arms=[];for(const s of [-1,1]){const shoulder=pivot(body,s*.33,.41,0),elbow=pivot(shoulder,s*.24,-.35,0),wrist=pivot(elbow,s*.11,-.30,0);const upper=ell(shoulder,dress,s*.12,-.17,0,.13,.26,.13);upper.rotation.z=s*.44;const fore=ell(elbow,skin,s*.055,-.15,0,.087,.20,.087);fore.rotation.z=s*.3;ell(wrist,skin,0,-.07,.012,.105,.13,.055);for(let i=0;i<3;i++){const f=ell(wrist,skin,(i-1)*.06,-.18,.018,.027,.081,.028);f.rotation.z=(i-1)*.12}arms.push({s,shoulder,elbow,wrist})}
 if(baby){root.scale.setScalar(.55);head.scale.setScalar(1.26);skirt.scale.set(.78,.76,.78)}
 const base=vertices.slice(),durations={Idle:3.6,Cast:baby?1.55:4.82,Defeat:1.75};
 function pose(kind,t){if(!durations[kind])kind='Idle';const phase=kind==='Idle'?0:Math.max(0,Math.min(1,t/durations[kind])),cast=kind==='Cast'?Math.sin(Math.PI*phase):0,dead=kind==='Defeat'?phase:0;float.position.y=.27+.08*Math.sin(t*2.1)+cast*.17-dead*.24;float.rotation.z=.035*Math.sin(t*1.6)+dead*.55;head.rotation.x=-cast*.18+dead*.36;head.rotation.z=.045*Math.sin(t*1.9);for(const {s,shoulder,elbow,wrist} of arms){const lead=s===1,trace=phase*Math.PI*2;const x=cast*(lead?1:.14);if(lead&&!baby&&kind==='Cast'){// Reach toward local +Z (the direction of her face), then trace in front of the torso.
 const reach=Math.min(1,cast*1.45),sweep=Math.sin(trace*2),arc=Math.cos(trace*2);
 shoulder.rotation.set(-.11-reach*(1.18+.11*arc),reach*(-.12+.13*sweep),.13-reach*(.64+.10*sweep));
 elbow.rotation.set(-.12-reach*(.12+.12*arc),reach*.10*sweep,.07-reach*.22);
 wrist.rotation.set(reach*(.17+.24*arc),reach*.36*sweep,reach*(.14+.25*sweep));
 continue;}shoulder.rotation.set(-.11-x*(lead?1.02+.24*Math.sin(trace):.45)-dead*.3,lead?x*.30*Math.sin(trace):0,s*(.13+x*(lead?.78+.25*Math.cos(trace):.30)+dead*.25));elbow.rotation.set(-.12-x*(lead?.90+.28*Math.cos(trace):.30)+dead*.6,0,s*(.07+x*.25));wrist.rotation.set(x*(.52+.40*Math.sin(trace*2))-dead*.6,s*x*(.45+.28*Math.cos(trace*2)),s*(x*(.30+.32*Math.sin(trace*2))+Math.sin(t*2.4)*.06))}const p=gown.geometry.attributes.position;for(let i=0;i<p.count;i++){const j=Math.floor(i/(segments+1)),weight=j/rows;p.setXYZ(i,base[3*i]+Math.sin(t*2.5+i*.45)*.075*weight,base[3*i+1]+Math.sin(t*2.2+i*.65)*.05*weight,base[3*i+2]+Math.cos(t*2.1+i*.35)*.09*weight)}p.needsUpdate=true;gown.geometry.computeVertexNormals();tail.rotation.x=.12*Math.sin(t*2.2);tail.rotation.z=.10*Math.cos(t*1.9);for(const m of [skin,dress,hair,shadow,eye,rag]){m.opacity=(m===rag?.77:1)*(1-dead*.96);m.transparent=dead>0||m===rag;m.depthWrite=dead===0&&m!==rag;}float.scale.setScalar(1-dead*.26)}
 pose('Idle',0);return {root,pose,durations};
}