// Wizard RPG prototype equipment, fitted to the existing articulated wizard rig.
// Continuous sleeve surfaces follow the shoulder, elbow and hand at runtime.
export function refineActionWizard(T,model,look){
 const find=n=>model.getObjectByName(n.replace(/\s+/g,'_'))||model.getObjectByName(n);
 const mat=(name,color,roughness=.93)=>new T.MeshStandardMaterial({name,color,roughness,flatShading:true});
 const cloth=mat('RPG cloth',look.robe),dark=mat('RPG cloth shadow',new T.Color(look.robe).multiplyScalar(.56)),light=mat('RPG cloth edge',new T.Color(look.robe).multiplyScalar(1.18)),leather=mat('RPG leather',look.boots),sole=mat('RPG sole',0x292523),trim=mat('RPG aged metal',look.trim,.67),hatMat=mat('RPG hat',look.hatColor||look.robe),hatBand=mat('RPG hat band',0x40342b);trim.metalness=.24;
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0);
 function mesh(p,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
 function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;}
 function hide(name){const o=find(name);if(o)o.visible=false;}
 function loft(p,rings,m,n=12,cap=true){const pos=[],idx=[];for(const [y,rx,rz,cx=0,cz=0] of rings)for(let i=0;i<n;i++){const a=i/n*Math.PI*2;pos.push(cx+Math.sin(a)*rx,y,cz+Math.cos(a)*rz);}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;idx.push(a,b,a+n,b,b+n,a+n);}
 if(cap)for(let i=1;i<n-1;i++){idx.push(0,i+1,i);const j=(rings.length-1)*n;idx.push(j,j+i,j+i+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return mesh(p,g,m);}
 function patch(p,verts,idx,m){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts.flat(),3));g.setIndex(idx);g.computeVertexNormals();return mesh(p,g,m);}
 function box(p,w,h,d,m,x,y,z){return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);}
 function line(p,points,m,r=.007){const curve=new T.CatmullRomCurve3(points.map(v=>V(...v)));return mesh(p,new T.TubeGeometry(curve,Math.max(4,points.length*2),r,5,false),m);}
 const pelvis=find('Pelvis'),spine=find('Spine'),head=find('Head'),cape=find('Cape attachment');
 if(!pelvis||!spine||!head)throw Error('Wizard base rig unavailable');
 // Narrow the oversized head and retain customizable face, hair and beard.
 head.scale.set(.90,.93,.90);
 for(const n of ['Upper robe','Mantle','Mantle trim','Flared robe','Gold robe hem','Front robe trim -1','Front robe trim 1','Belt','Cape','Cape trim','Back gold seam'])hide(n);
 loft(spine,[[-.045,.208,.155],[.09,.223,.16],[.28,.259,.176],[.40,.284,.178],[.47,.235,.161],[.555,.129,.112]],cloth,12);
 // A fitted high collar and restrained shoulder mantle; no huge gold borders.
 loft(spine,[[.49,.153,.119],[.555,.15,.121],[.59,.126,.11]],dark,10,false);
 loft(spine,[[.567,.132,.112],[.58,.135,.114]],trim,10,false);
 for(const s of [-1,1]){
  patch(spine,[[s*.09,.48,.128],[s*.20,.43,.16],[s*.286,.40,.08],[s*.295,.33,.071],[s*.185,.31,.171],[s*.085,.39,.177]],[0,1,5,1,2,4,1,4,5,2,3,4],dark);
  line(spine,[[s*.096,.475,.132],[s*.178,.405,.177],[s*.14,.305,.185],[s*.11,.10,.169]],light,.009);
  for(let i=0;i<3;i++)mesh(spine,new T.CylinderGeometry(.015,.015,.008,6),trim,s*.095,.38-i*.075,.183).rotation.x=Math.PI/2;
 }
 loft(pelvis,[[.055,.221,.171],[.115,.224,.173],[.155,.216,.168]],leather,12);
 box(pelvis,.104,.073,.026,trim,0,.104,.181);box(pelvis,.066,.037,.030,sole,0,.104,.193);
 // Four independent cloth panels leave enough leg clearance for strafing and rolls.
 const panels=[];const panelMat=cloth.clone();panelMat.side=T.DoubleSide;const edgeMat=dark.clone();edgeMat.side=T.DoubleSide;
 for(const s of [-1,1])for(const back of [false,true]){
  const z=back?-1:1,g=group(pelvis,s*.108,.066,z*.127);g.rotation.y=back?Math.PI:0;
  const k=back?-s:s,len=back?.53:.39;
  patch(g,[[-.095,0,.012],[.095,0,.012],[.139,-len*.55,.045],[.142,-len,.078],[-.102,-len+.035,.055],[-.119,-len*.52,.043],[0,-len*.52,.075]],[0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6],panelMat);
  line(g,[[-.091,-.01,.021],[-.113,-len*.52,.051],[-.102,-len+.035,.064],[.142,-len,.086]],dark,.008);panels.push({g,s,back});
 }
 if(cape){const short=group(cape);const m=dark.clone();m.side=T.DoubleSide;patch(short,[[-.20,.035,-.045],[.20,.035,-.045],[.245,-.25,-.105],[.20,-.49,-.20],[-.20,-.49,-.20],[-.245,-.25,-.105],[0,-.24,-.14]],[0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6],m);line(short,[[-.20,-.49,-.21],[0,-.48,-.22],[.20,-.49,-.21]],light,.008);}
 // Boots: shaped leather shin, modest cuffs, tapered toe and actual sole.
 for(const s of [-1,1]){
  for(const n of ['Boot shaft','Boot foot','Sole','Ankle leather connector'])hide(n+' '+s);
  const knee=find('Knee '+s),ankle=find('Ankle '+s);if(!knee||!ankle)continue;
  loft(knee,[[-.314,.079,.084],[-.25,.086,.089],[-.13,.103,.097],[-.055,.112,.104],[-.021,.106,.103]],leather,10);
  loft(knee,[[-.067,.114,.106],[-.030,.115,.107]],dark,10,false);
  for(const y of [-.095,-.21]){loft(knee,[[y-.012,.104-(y<-.15?.012:0),.104-(y<-.15?.012:0)],[y+.012,.104-(y<-.15?.012:0),.104-(y<-.15?.012:0)]],hatBand,10,false);box(knee,.042,.024,.013,trim,s*.053,y,.091);}
  const shoe=group(ankle);shoe.rotation.x=Math.PI/2;loft(shoe,[[-.097,.078,.067,0,.002],[-.04,.088,.072,0,.007],[.075,.091,.059,0,.029],[.19,.080,.041,0,.05],[.225,.056,.032,0,.051]],leather,10);
  const bottom=mesh(ankle,new T.BoxGeometry(.176,.027,.323),sole,0,-.10,.065);bottom.scale.x=.98;
  loft(ankle,[[-.07,.080,.086],[.04,.081,.084]],leather,10);
 }
 // A continuous sleeve is swept along the animated arm's centreline. It has no
 // disconnected bicep/forearm objects, and remains low-poly.
 const sleeves=[];
 for(const s of [-1,1]){
  for(const name of ['Upper sleeve','Lower sleeve','Elbow sleeve connector','Shoulder sleeve connector','Gold cuff'])hide(name+' '+s);
  const sh=find('Shoulder '+s),el=find('Elbow '+s),hand=find('Hand '+s);if(!sh||!el||!hand)continue;
  const sides=10,rings=12,positions=new Float32Array(sides*rings*3),idx=[];
  for(let i=0;i<rings-1;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides;idx.push(a,b,a+sides,b,b+sides,a+sides);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));geo.setIndex(idx);
  const surface=mesh(model,geo,cloth);surface.frustumCulled=false;
  const cuff=loft(el,[[-.207,.078,.081],[-.176,.085,.085]],leather,10,false);loft(el,[[-.192,.086,.087],[-.184,.086,.087]],trim,10,false);
  sleeves.push({sh,el,hand,geo,sides,rings,s});
 }
 // Narrower pointed hat and restrained traveler's cap. Existing fitted hood is reused.
 const pointed=find('Hat attachment'),top=find('Hat_Top'),hood=find('Hat_Hood');
 if(pointed){pointed.clear();pointed.position.set(0,.305,-.015);
  loft(pointed,[[-.025,.345,.311],[.005,.355,.319],[.022,.245,.218],[.026,.231,.21]],hatMat,14);
  loft(pointed,[[.01,.225,.206],[.13,.215,.184],[.28,.157,.14,-.015,-.04],[.43,.100,.093,-.035,-.09],[.53,.047,.046,-.049,-.15],[.55,.012,.012,-.061,-.203]],hatMat,12);
  loft(pointed,[[.038,.229,.208],[.095,.223,.198]],hatBand,12,false);box(pointed,.065,.046,.017,trim,0,.072,.215);
 }
 if(top){top.clear();top.position.set(0,.307,-.01);loft(top,[[-.025,.286,.247],[.01,.30,.261],[.025,.221,.198],[.14,.216,.186],[.22,.161,.154]],hatMat,12);loft(top,[[.025,.224,.201],[.065,.224,.199]],hatBand,12,false);}
 if(hood){hood.scale.set(.95,.97,.94);}
 function setHat(style){if(pointed){pointed.visible=style==='Pointed';pointed.scale.setScalar(1);}if(top){top.visible=style==='Top';top.scale.setScalar(1);}if(hood){hood.visible=style==='Hood';hood.scale.set(.95,.97,.94);}}
 function setColors(robe,boots,hat,accent){cloth.color.set(robe);dark.color.set(robe).multiplyScalar(.56);light.color.set(robe).multiplyScalar(1.18);panelMat.color.copy(cloth.color);leather.color.set(boots);hatMat.color.set(hat);trim.color.set(accent);if(hood)hood.traverse(n=>{if(n.isMesh){const m=n.material;if(/trim|gold/i.test(m.name))m.color.set(accent);else m.color.set(hat);}});}
 const worldInv=new T.Matrix4(),local=n=>n.getWorldPosition(V()).applyMatrix4(worldInv);
 function update(t,move,rolling){for(const {g,s,back} of panels){g.rotation.x=(back?-.08:.03)+(back?-1:1)*move*.15*Math.sin(t*9+s)+(rolling?(back?-.65:.42):0);g.rotation.z=.055*Math.sin(t*6+s)*move;}
  model.updateWorldMatrix(true,true);worldInv.copy(model.matrixWorld).invert();
  for(const {sh,el,hand,geo,sides,rings,s} of sleeves){const a=local(sh),b=local(el),c=local(hand),u=b.clone().sub(a).normalize(),v=c.clone().sub(b).normalize(),curve=new T.CatmullRomCurve3([a.clone().addScaledVector(u,-.035),a.clone().lerp(b,.53),b.clone().addScaledVector(u,-.025),b.clone().addScaledVector(v,.035),c.clone().addScaledVector(v,-.012)],false,'centripetal');const p=geo.attributes.position;
   for(let i=0;i<rings;i++){const f=i/(rings-1),center=curve.getPoint(f),axis=curve.getTangent(f),ref=V(0,0,1);if(Math.abs(axis.dot(ref))>.92)ref.set(1,0,0);const x=ref.cross(axis).normalize(),z=x.clone().cross(axis).normalize(),r=.077+.045*Math.pow(1-f,1.3)+.012*Math.sin(f*Math.PI);
    for(let j=0;j<sides;j++){const angle=j/sides*Math.PI*2,pt=center.clone().addScaledVector(x,Math.sin(angle)*r).addScaledVector(z,Math.cos(angle)*r*.96);p.setXYZ(i*sides+j,pt.x,pt.y,pt.z);}}
   p.needsUpdate=true;geo.computeVertexNormals();
  }
 }
 setHat(look.hatStyle);return {setHat,setColors,update};
}
