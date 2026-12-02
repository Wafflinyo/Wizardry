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
 head.scale.set(.83,.90,.83);
 for(const n of ['Upper robe','Mantle','Mantle trim','Flared robe','Gold robe hem','Front robe trim -1','Front robe trim 1','Belt','Cape','Cape trim','Back gold seam'])hide(n);
 loft(spine,[[-.055,.188,.143],[.035,.198,.148],[.13,.215,.154],[.24,.249,.171],[.34,.281,.177],[.405,.307,.169],[.455,.270,.148],[.51,.185,.126],[.555,.129,.108]],cloth,16);
 // A fitted high collar and restrained shoulder mantle; no huge gold borders.
 loft(spine,[[.49,.153,.119],[.555,.15,.121],[.59,.126,.11]],dark,10,false);
 loft(spine,[[.567,.132,.112],[.58,.135,.114]],trim,10,false);
 for(const s of [-1,1]){
  patch(spine,[[s*.09,.48,.128],[s*.20,.43,.16],[s*.286,.40,.08],[s*.295,.33,.071],[s*.185,.31,.171],[s*.085,.39,.177]],[0,1,5,1,2,4,1,4,5,2,3,4],dark);
  line(spine,[[s*.096,.475,.132],[s*.178,.405,.177],[s*.14,.305,.185],[s*.11,.10,.169]],light,.009);
  for(let i=0;i<2;i++)mesh(spine,new T.CylinderGeometry(.012,.012,.008,6),trim,s*.095,.34-i*.09,.181).rotation.x=Math.PI/2;
 }
 loft(pelvis,[[.048,.204,.156],[.083,.215,.164],[.130,.216,.165],[.152,.207,.160]],leather,14);
 box(pelvis,.104,.073,.026,trim,0,.104,.181);box(pelvis,.066,.037,.030,sole,0,.104,.193);
 // Four independent cloth panels leave enough leg clearance for strafing and rolls.
 const panels=[];const panelMat=cloth.clone();panelMat.side=T.DoubleSide;const edgeMat=dark.clone();edgeMat.side=T.DoubleSide;
 for(const s of [-1,1])for(const back of [false,true]){
  const z=back?-1:1,g=group(pelvis,s*.103,.066,z*.127);g.rotation.y=back?Math.PI:0;
  const k=back?-s:s,len=back?.64:.44;
  patch(g,[[-.104,0,.012],[.104,0,.012],[.119,-len*.52,.041],[.110,-len,.068],[-.092,-len+.025,.052],[-.112,-len*.52,.043],[0,-len*.25,.062],[0,-len*.73,.072]],[0,1,6,1,2,6,2,7,6,2,3,7,3,4,7,4,5,7,5,6,7,5,0,6],panelMat);
  line(g,[[-.095,-.01,.021],[-.106,-len*.52,.051],[-.092,-len+.025,.062],[.110,-len,.076]],dark,.006);panels.push({g,s,back});
 }
 if(cape){const short=group(cape);const m=dark.clone();m.side=T.DoubleSide;patch(short,[[-.20,.035,-.045],[.20,.035,-.045],[.245,-.25,-.105],[.20,-.49,-.20],[-.20,-.49,-.20],[-.245,-.25,-.105],[0,-.24,-.14]],[0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6],m);line(short,[[-.20,-.49,-.21],[0,-.48,-.22],[.20,-.49,-.21]],light,.008);}
 // Boots: shaped leather shin, modest cuffs, tapered toe and actual sole.
 for(const s of [-1,1]){
  for(const n of ['Boot shaft','Boot foot','Sole','Ankle leather connector'])hide(n+' '+s);
  const knee=find('Knee '+s),ankle=find('Ankle '+s);if(!knee||!ankle)continue;
  loft(knee,[[-.314,.079,.084],[-.25,.086,.089],[-.13,.103,.097],[-.055,.112,.104],[-.021,.106,.103]],leather,10);
  loft(knee,[[-.067,.114,.106],[-.030,.115,.107]],dark,10,false);
  for(const y of [-.095,-.21]){loft(knee,[[y-.012,.104-(y<-.15?.012:0),.104-(y<-.15?.012:0)],[y+.012,.104-(y<-.15?.012:0),.104-(y<-.15?.012:0)]],hatBand,10,false);box(knee,.042,.024,.013,trim,s*.053,y,.091);}
  const shoe=group(ankle);shoe.rotation.x=Math.PI/2;loft(shoe,[[-.097,.078,.067,0,.002],[-.04,.088,.072,0,.007],[.075,.091,.059,0,.029],[.12,.085,.050,0,.039]],leather,12);
  const toe=new T.Bone();toe.name='RPG_Toe_'+s;toe.position.set(0,-.035,.095);ankle.add(toe);const toeShoe=group(toe,0,.035,-.095);toeShoe.rotation.x=Math.PI/2;loft(toeShoe,[[.07,.089,.060,0,.029],[.12,.085,.050,0,.039],[.19,.080,.041,0,.05],[.225,.056,.032,0,.051]],leather,12);
  mesh(ankle,new T.BoxGeometry(.172,.024,.20),sole,0,-.10,.002);mesh(toe,new T.BoxGeometry(.159,.024,.15),sole,0,-.065,.058);
  loft(ankle,[[-.07,.080,.086],[.04,.081,.084]],leather,10);
 }
 // A continuous sleeve is swept along the animated arm's centreline. It has no
 // disconnected bicep/forearm objects, and remains low-poly.
 const sleeves=[],hands=[],clavicles=[];const skin=mat('RPG hand skin',look.skin),skinShade=mat('RPG finger creases',new T.Color(look.skin).multiplyScalar(.80));
 for(const s of [-1,1]){
  for(const name of ['Upper sleeve','Lower sleeve','Elbow sleeve connector','Shoulder sleeve connector','Gold cuff'])hide(name+' '+s);
  const sh=find('Shoulder '+s),el=find('Elbow '+s),hand=find('Hand '+s);if(!sh||!el||!hand)continue;
  const clavicle=new T.Bone();clavicle.name='RPG_Clavicle_'+s;clavicle.position.set(s*.115,.40,.018);spine.add(clavicle);const original=sh.position.clone();original.x=s*.280;clavicle.add(sh);sh.position.copy(original).sub(clavicle.position);clavicles.push({bone:clavicle,s});
  // Insert wrist and articulated finger/thumb controls without breaking existing animation tracks.
  const wrist=new T.Bone();wrist.name='RPG_Wrist_'+s;const handOffset=hand.position.clone();wrist.position.copy(handOffset);el.add(wrist);wrist.add(hand);hand.position.set(0,0,0);hide('Hand skin '+s);
  loft(hand,[[-.073,.043,.039],[-.045,.058,.046],[.005,.060,.052],[.042,.043,.041],[.064,.038,.035]],skin,10);
  const fingers=[];for(let i=0;i<4;i++){const f=new T.Bone();f.name='RPG_Finger_'+s+'_'+i;f.position.set((i-1.5)*.026,-.042,.026);hand.add(f);loft(f,[[-.064,.010,.011],[-.045,.014,.014],[-.012,.015,.015],[.009,.014,.014]],skin,7);const tip=new T.Bone();tip.name=f.name+'_Tip';tip.position.set(0,-.050,0);f.add(tip);loft(tip,[[-.024,.009,.009],[-.011,.011,.011],[.007,.011,.010]],skin,7);fingers.push({f,tip});}
  const thumb=new T.Bone();thumb.name='RPG_Thumb_'+s;thumb.position.set(-s*.049,-.002,.034);hand.add(thumb);loft(thumb,[[-.052,.014,.014],[-.035,.020,.019],[.01,.018,.017]],skin,8);hands.push({hand,wrist,fingers,thumb,s});
  const sides=16,rings=21,positions=new Float32Array(sides*rings*3),idx=[];
  for(let i=0;i<rings-1;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides;idx.push(a,a+sides,b,b,a+sides,b+sides);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));geo.setIndex(idx);
  const surface=mesh(model,geo,cloth);surface.frustumCulled=false;
  // Slim cloth upper sleeve, fitted tapered leather vambrace, no bulky separate shoulder block.
  loft(el,[[-.204,.052,.053],[-.187,.057,.058],[-.135,.065,.066],[-.081,.072,.070],[-.061,.068,.065]],leather,12);loft(el,[[-.201,.054,.055],[-.191,.057,.058]],trim,12,false);loft(el,[[-.077,.073,.071],[-.068,.072,.070]],dark,12,false);
  line(el,[[s*.033,-.18,.044],[s*.040,-.12,.054],[s*.041,-.078,.056]],trim,.0045);
  sleeves.push({sh,el,hand,clavicle,geo,sides,rings,s});
 }
 // Narrower pointed hat and restrained traveler's cap. Existing fitted hood is reused.
 const pointed=find('Hat attachment'),top=find('Hat_Top'),hood=find('Hat_Hood');
 if(pointed){pointed.clear();pointed.position.set(0,.305,-.015);
  loft(pointed,[[-.025,.309,.275],[.005,.331,.296],[.022,.239,.218],[.026,.226,.207]],hatMat,16);
  loft(pointed,[[.01,.225,.206],[.13,.209,.183],[.26,.147,.136,-.022,-.045],[.37,.081,.081,-.055,-.102],[.44,.035,.041,-.095,-.165],[.45,.009,.012,-.135,-.207]],hatMat,14);
  loft(pointed,[[.038,.229,.208],[.095,.223,.198]],hatBand,12,false);box(pointed,.065,.046,.017,trim,0,.072,.215);
 }
 if(top){top.clear();top.position.set(0,.307,-.01);loft(top,[[-.025,.286,.247],[.01,.30,.261],[.025,.221,.198],[.14,.216,.186],[.22,.161,.154]],hatMat,12);loft(top,[[.025,.224,.201],[.065,.224,.199]],hatBand,12,false);}
 if(hood){hood.scale.set(.95,.97,.94);}
 function setHat(style){if(pointed){pointed.visible=style==='Pointed';pointed.scale.setScalar(1);}if(top){top.visible=style==='Top';top.scale.setScalar(1);}if(hood){hood.visible=style==='Hood';hood.scale.set(.95,.97,.94);}}
 function setColors(robe,boots,hat,accent){cloth.color.set(robe);dark.color.set(robe).multiplyScalar(.56);light.color.set(robe).multiplyScalar(1.18);panelMat.color.copy(cloth.color);leather.color.set(boots);hatMat.color.set(hat);trim.color.set(accent);if(hood)hood.traverse(n=>{if(n.isMesh){const m=n.material;if(/trim|gold/i.test(m.name))m.color.set(accent);else m.color.set(hat);}});}
 const worldInv=new T.Matrix4(),local=n=>n.getWorldPosition(V()).applyMatrix4(worldInv);
 const staff=find('Staff attachment');const staffTip=new T.Object3D();staffTip.name='RPG_Arcane_Muzzle';staffTip.position.set(0,.66,.065);staff?.add(staffTip);
 function update(t,move,rolling,casting=0){for(const {bone,s} of clavicles){bone.rotation.set(-.035*casting,0,s*(.028+.025*move*Math.sin(t*7)+.035*casting));}for(const {hand,wrist,fingers,thumb,s} of hands){const grip=s===-1;wrist.rotation.set(grip?-.035:.06+.10*casting,0,grip?-.025*s:.035*s);for(const {f,tip} of fingers){f.rotation.x=grip?-1.00:-.28-.23*rolling-.45*casting;tip.rotation.x=grip?-.82:-.38;}thumb.rotation.set(grip?-.75:-.4,0,s*(grip?.65:.36));}if(staff){model.updateWorldMatrix(true,true);const inv=staff.parent.getWorldQuaternion(new T.Quaternion()).invert(),base=(rolling?find('Wizard_Root')||model:model).getWorldQuaternion(new T.Quaternion()),desired=new T.Quaternion().setFromEuler(new T.Euler(.10+.12*move+.86*casting-.18*rolling,0,-.10-.12*casting));staff.quaternion.copy(inv.multiply(base.multiply(desired)));staff.position.set(0,-.025,.052);}
  for(const {g,s,back} of panels){g.rotation.x=(back?-.08:.03)+(back?-1:1)*move*.15*Math.sin(t*9+s)+(rolling?(back?-.65:.42):0);g.rotation.z=.055*Math.sin(t*6+s)*move;}
  model.updateWorldMatrix(true,true);worldInv.copy(model.matrixWorld).invert();
  for(const {sh,el,hand,clavicle,geo,sides,rings,s} of sleeves){const a=local(sh),b=local(el),c=local(hand),base=local(clavicle),u=b.clone().sub(a).normalize(),v=c.clone().sub(b).normalize(),curve=new T.CatmullRomCurve3([base.clone().lerp(a,.28),a.clone().addScaledVector(u,-.028),a.clone().lerp(b,.43),b.clone().addScaledVector(u,-.018),b.clone().lerp(c,.28),b.clone().lerp(c,.72),c.clone().addScaledVector(v,-.008)],false,'centripetal');const p=geo.attributes.position;
   for(let i=0;i<rings;i++){const f=i/(rings-1),center=curve.getPoint(f),axis=curve.getTangent(f),ref=V(0,0,1);if(Math.abs(axis.dot(ref))>.92)ref.set(1,0,0);const x=ref.cross(axis).normalize(),z=axis.clone().cross(x).normalize(),r=.048+.040*Math.pow(1-f,1.30)+.035*Math.exp(-Math.pow((f-.21)/.20,2))+.006*Math.sin(f*Math.PI);
    for(let j=0;j<sides;j++){const angle=j/sides*Math.PI*2,pt=center.clone().addScaledVector(x,Math.sin(angle)*r).addScaledVector(z,Math.cos(angle)*r*.88);p.setXYZ(i*sides+j,pt.x,pt.y,pt.z);}}
   p.needsUpdate=true;geo.computeVertexNormals();
  }
 }
 setHat(look.hatStyle);return {setHat,setColors,update,staffTip};
}
