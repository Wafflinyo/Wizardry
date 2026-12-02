// Wizard RPG prototype equipment, fitted to the existing articulated wizard rig.
// Continuous sleeve surfaces follow the shoulder, elbow and hand at runtime.
export function refineActionWizard(T,model,look){
 const find=n=>model.getObjectByName(n.replace(/\s+/g,'_'))||model.getObjectByName(n);
 const mat=(name,color,roughness=.93)=>new T.MeshStandardMaterial({name,color,roughness,flatShading:true});
 const cloth=mat('RPG cloth',look.robe),dark=mat('RPG cloth shadow',new T.Color(look.robe).multiplyScalar(.56)),light=mat('RPG cloth edge',new T.Color(look.robe).multiplyScalar(1.18)),leather=mat('RPG leather',look.boots),sole=mat('RPG sole',0x292523),trim=mat('RPG aged metal',look.trim,.67),hatMat=mat('RPG hat',look.hatColor||look.robe),hatBand=mat('RPG hat band',0x40342b);trim.metalness=.24;
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0);
 // Equipment lives in independent rig-mounted asset slots, not in the body.
 const equipment={robe:{traveler:[],duelist:[],none:[]},boots:{tall:[],short:[],none:[]},bracers:{leather:[],none:[]},cape:{short:[],none:[]}};
 const selected={robe:'traveler',boots:'tall',bracers:'none',cape:'none'};let capture=null;const hipCloth=mat('RPG trousers',new T.Color(look.robe).multiplyScalar(.76)),undercloth=mat('RPG base shorts',0x3b3631);
 function slot(kind,id){capture=kind?[kind,id]:null;}
 function register(o){if(capture){const [kind,id]=capture;o.name='RPG_Equipment_'+kind+'_'+id+'_'+equipment[kind][id].length;equipment[kind][id].push(o);}return o;}
 function showBase(prefix,on){model.traverse(n=>{if(n.name.startsWith(prefix)){n.visible=on;n.scale.setScalar(on?1:0);}});}
 function setEquipment(kind,id){if(!equipment[kind]?.[id])return false;selected[kind]=id;for(const [asset,objects] of Object.entries(equipment[kind]))for(const o of objects)o.visible=asset===id;
  if(kind==='robe'){showBase('BaseBody_',id==='none');const base=find('RPG_BasePelvis');if(base)base.visible=id==='none';}
  if(kind==='boots')showBase('BareFoot_',id==='none');
  return true;
 }
 function mesh(p,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return register(o);}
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
 head.scale.set(.79,.86,.79);head.position.set(0,.601,.012);
 // Taller adult proportions: lengthen the actual bone offsets, not the whole model.
 const thighLength=.405,shinLength=.395;pelvis.position.y=.90;
 for(const side of [-1,1]){
  const knee=find('Knee '+side),ankle=find('Ankle '+side);knee.position.y=-thighLength;ankle.position.y=-shinLength;
  for(const name of ['Bare thigh ']){const o=find(name+side);if(o)o.scale.set(.83,thighLength/.32,.85);}
  hide('Trouser '+side);hide('Knee cloth connector '+side);const calf=find('Bare calf '+side);if(calf)calf.scale.set(.86,shinLength/.31,.86);
  for(const name of ['Knee cloth connector ','Bare knee ']){const o=find(name+side);if(o)o.scale.set(.84,.88,.84);}
 }
 for(const n of ['Upper robe','Mantle','Mantle trim','Flared robe','Gold robe hem','Front robe trim -1','Front robe trim 1','Belt','Cape','Cape trim','Back gold seam'])hide(n);
 // Real pelvis volume below the belt. The rear of the pelvis is fuller than the front.
 // Its lower edge overlaps the rotating upper thighs, so no hollow waist is exposed.
 const hipsMesh=(m)=>loft(pelvis,[[-.139,.149,.092],[-.095,.184,.107],[-.045,.197,.116],[.020,.193,.118],[.080,.165,.105],[.135,.159,.104]],m,16);
 slot(null);const baseHips=hipsMesh(undercloth);baseHips.name='RPG_BasePelvis';
 // The unequipped body is a separate, lean mesh, not the old broad base chest.
 const baseTorso=find('BaseBody_Torso'),baseChest=find('Base chest'),basePelvis=find('BaseBody_Pelvis');if(baseChest)baseChest.visible=false;if(basePelvis)for(const o of basePelvis.children)o.visible=false;
 if(baseTorso)loft(baseTorso,[[-.065,.151,.095],[.035,.145,.094],[.13,.150,.100],[.24,.177,.116],[.34,.205,.126],[.395,.222,.124],[.455,.191,.112],[.51,.142,.098],[.59,.090,.080]],mat('Lean body skin',look.skin),16);
 slot('robe','traveler');hipsMesh(hipCloth);loft(spine,[[-.055,.155,.108],[.035,.154,.106],[.13,.160,.114],[.24,.184,.125],[.34,.210,.135],[.405,.231,.132],[.455,.201,.122],[.51,.150,.109],[.555,.113,.094]],cloth,16);
 // A fitted high collar and restrained shoulder mantle; no huge gold borders.
 loft(spine,[[.49,.153,.119],[.555,.15,.121],[.59,.126,.11]],dark,10,false);
 loft(spine,[[.567,.132,.112],[.58,.135,.114]],trim,10,false);
 for(const s of [-1,1]){
  // No extra shoulder plates: let the fitted cloth follow the arm.
  line(spine,[[s*.080,.475,.108],[s*.122,.397,.134],[s*.087,.12,.116]],dark,.0045);
  // Keep the chest simple and readable at game distance.
 }
 loft(pelvis,[[.048,.166,.113],[.083,.171,.116],[.130,.169,.114],[.152,.161,.109]],leather,14);
 box(pelvis,.078,.054,.019,trim,0,.104,.120);box(pelvis,.046,.028,.020,sole,0,.104,.130);
 // Four independent cloth panels leave enough leg clearance for strafing and rolls.
 const panels=[],bootSurfaces=[];const panelMat=cloth.clone();panelMat.side=T.DoubleSide;const edgeMat=dark.clone();edgeMat.side=T.DoubleSide;
 for(const s of [-1,1])for(const back of [false,true]){
  const z=back?-1:1,g=group(pelvis,s*.087,.066,z*.115);g.rotation.y=back?Math.PI:0;
  const k=back?-s:s,len=back?.30:.25;
  patch(g,[[-.104,0,.012],[.104,0,.012],[.119,-len*.52,.041],[.110,-len,.068],[-.092,-len+.025,.052],[-.112,-len*.52,.043],[0,-len*.25,.062],[0,-len*.73,.072]],[0,1,6,1,2,6,2,7,6,2,3,7,3,4,7,4,5,7,5,6,7,5,0,6],panelMat);
  line(g,[[-.095,-.01,.021],[-.106,-len*.52,.051],[-.092,-len+.025,.062],[.110,-len,.076]],dark,.006);panels.push({g,s,back});
 }
 slot('cape','short');if(cape){const short=group(cape);const m=dark.clone();m.side=T.DoubleSide;patch(short,[[-.20,.035,-.045],[.20,.035,-.045],[.245,-.25,-.105],[.20,-.49,-.20],[-.20,-.49,-.20],[-.245,-.25,-.105],[0,-.24,-.14]],[0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6],m);line(short,[[-.20,-.49,-.21],[0,-.48,-.22],[.20,-.49,-.21]],light,.008);}
 // Boots: shaped leather shin, modest cuffs, tapered toe and actual sole.
 slot('boots','tall');
 for(const s of [-1,1]){
  for(const n of ['Boot shaft','Boot foot','Sole','Ankle leather connector'])hide(n+' '+s);
  const knee=find('Knee '+s),ankle=find('Ankle '+s);if(!knee||!ankle)continue;
  loft(knee,[[-.399,.068,.073],[-.31,.077,.079],[-.17,.088,.085],[-.075,.096,.090],[-.047,.092,.087]],leather,12);
  loft(knee,[[-.084,.099,.093],[-.047,.099,.093]],dark,12,false);
  loft(knee,[[-.186,.090,.087],[-.165,.090,.087]],hatBand,12,false);
  const toe=new T.Bone();toe.name='RPG_Toe_'+s;toe.position.set(0,-.035,.095);ankle.add(toe);
  // One closed boot-foot mesh with a dark outsole strip assigned to its lowest faces.
  // The toe flex deforms these same vertices, so no detached sole or toe slab can open up.
  function bootFoot(short=false){
   const rings=[[-.105,.046,-.087,-.040],[-.088,.063,-.111,.011],[-.035,.072,-.115,.034],[.040,.075,-.115,.027],[.095,.074,-.115,.006],[.152,.068,-.113,-.016],[.199,.054,-.107,-.031],[.216,.027,-.097,-.050]];
   const n=12,pts=[],ids=[],groups=[];for(const [zz,w,low,high] of rings){for(let i=0;i<n;i++){const a=i/n*Math.PI*2,yy=Math.max(low,(low+high)/2+Math.cos(a)*(high-low)/2);pts.push(Math.sin(a)*w*(short?.96:1),yy,zz);}}
   for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,at=ids.length;ids.push(a,a+n,b,b,a+n,b+n);groups.push([at,6,(i===5||i===6)?1:0]);}
   for(let i=1;i<n-1;i++){let at=ids.length;ids.push(0,i,i+1);groups.push([at,3,0]);let k=(rings.length-1)*n;at=ids.length;ids.push(k,k+i+1,k+i);groups.push([at,3,0]);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3).setUsage(T.DynamicDrawUsage));g.setIndex(ids);for(const [a,c,m] of groups)g.addGroup(a,c,m);g.computeVertexNormals();const o=mesh(ankle,g,[leather,sole]);o.frustumCulled=false;bootSurfaces.push({g,toe,pts});
  }
  bootFoot();loft(ankle,[[-.075,.067,.074],[.045,.070,.077]],leather,12);
  slot('boots','short');loft(knee,[[-.399,.071,.076],[-.32,.078,.082],[-.25,.087,.086]],leather,12);loft(knee,[[-.268,.089,.087],[-.248,.089,.087]],dark,12,false);bootFoot(true);loft(ankle,[[-.075,.066,.073],[.045,.069,.075]],leather,12);slot('boots','tall');
 }
 slot(null);
 // A continuous sleeve is swept along the animated arm's centreline. It has no
 // disconnected bicep/forearm objects, and remains low-poly.
 const sleeves=[],hands=[],clavicles=[];const skin=mat('RPG hand skin',look.skin),skinShade=mat('RPG finger creases',new T.Color(look.skin).multiplyScalar(.80));
 for(const s of [-1,1]){
  for(const name of ['Upper sleeve','Lower sleeve','Elbow sleeve connector','Shoulder sleeve connector','Gold cuff'])hide(name+' '+s);
  const sh=find('Shoulder '+s),el=find('Elbow '+s),hand=find('Hand '+s);if(!sh||!el||!hand)continue;
  const clavicle=new T.Bone();clavicle.name='RPG_Clavicle_'+s;clavicle.position.set(s*.115,.40,.018);spine.add(clavicle);const original=sh.position.clone();original.x=s*.232;original.y=.385;el.position.y=-.255;for(const [name,factor] of [['Bare upper arm ',.255/.22],['Bare lower arm ',.245/.205]]){const o=find(name+s);if(o)o.scale.set(.78,factor,.78);}clavicle.add(sh);sh.position.copy(original).sub(clavicle.position);clavicles.push({bone:clavicle,s});
  // Insert wrist and articulated finger/thumb controls without breaking existing animation tracks.
  const wrist=new T.Bone();wrist.name='RPG_Wrist_'+s;const handOffset=hand.position.clone();handOffset.y=-.245;wrist.position.copy(handOffset);el.add(wrist);wrist.add(hand);hand.position.set(0,0,0);hide('Hand skin '+s);
  // Compact stylized hands: a single continuous surface per palm/finger fan,
  // with shallow knuckle grooves rather than detached round finger tubes.
  const fingers=[],thumb=new T.Bone();thumb.name='RPG_Thumb_'+s;hand.add(thumb);
  for(let i=0;i<4;i++){const f=new T.Bone();f.name='RPG_Finger_'+s+'_'+i;f.position.set((i-1.5)*.019,-.041,0);hand.add(f);const tip=new T.Bone();tip.name=f.name+'_Tip';tip.position.y=-.028;f.add(tip);fingers.push({f,tip});}
  // Closed grip contour in hand space. Shaft runs along +X, centered at y=-.060,z=.058.
  // Inner grip follows the actual .030-unit shaft radius. Outer grip rounds into palm.
  if(s===-1){
   const sections=[-.032,-.025,-.019,-.012,-.006,0,.006,.012,.019,.025,.032],verts=[],idx=[],count=22;
   for(let j=0;j<sections.length;j++){const x=sections[j],edge=Math.abs(x)/.033,groove=(j===2||j===4||j===6||j===8)?.00045:0,outer=.043-.004*Math.pow(edge,3)-groove,inner=.031;
    const yz=[[.023,-.012],[-.013,-.019],[-.038,.000]];
    for(let k=0;k<=7;k++){const angle=Math.PI-(Math.PI+.35)*k/7;yz.push([-.060-outer*Math.sin(angle),.058+outer*Math.cos(angle)]);}
    for(let k=7;k>=0;k--){const angle=Math.PI-(Math.PI+.35)*k/7;yz.push([-.060-inner*Math.sin(angle),.058+inner*Math.cos(angle)]);}
    yz.push([-.027,.032],[.012,.027],[.030,.010]);if(yz.length!==count)throw Error('Grip contour');
    for(const [y,zz] of yz)verts.push(x,(y+.009)*.78,(zz-.007)*.78);
   }
   for(let j=0;j<sections.length-1;j++)for(let k=0;k<count;k++){const u=j*count+k,v=j*count+(k+1)%count;idx.push(u,u+count,v,v,u+count,v+count);}
   for(const offset of [0,(sections.length-1)*count]){const contour=Array.from({length:count},(_,k)=>new T.Vector2(verts[(offset+k)*3+1],verts[(offset+k)*3+2]));for(const [a,b,c] of T.ShapeUtils.triangulateShape(contour,[])){if(offset===0)idx.push(offset+a,offset+c,offset+b);else idx.push(offset+a,offset+b,offset+c);}}
   const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));geometry.setIndex(idx);geometry.computeVertexNormals();const material=skin.clone();material.side=T.DoubleSide;mesh(hand,geometry,material);
   thumb.position.set(-.022,-.005,.011);thumb.rotation.set(-.62,0,.48);loft(thumb,[[-.036,.010,.010],[-.024,.014,.013],[-.005,.016,.013],[.009,.013,.011]],skin,10);
  }else{
   // Free hand: broad fused knuckles, rounded curled fingertips, one opposed thumb.
   loft(hand,[[-.092,.031,.022,0,.014],[-.078,.043,.029,0,.012],[-.049,.048,.033,0,.006],[-.016,.046,.030],[.018,.036,.025],[.044,.030,.022]],skin,14);
   thumb.position.set(-s*.036,-.006,.008);loft(thumb,[[-.041,.010,.012],[-.028,.015,.014],[-.007,.018,.016],[.008,.015,.014]],skin,10);
   // Shallow finger divisions near the fingertips only.
   for(const x of [-.020,0,.020])line(hand,[[x,-.083,.034],[x,-.073,.039],[x,-.061,.039]],skinShade,.0018);
  }
  hands.push({hand,wrist,fingers,thumb,s});
  const sides=16,rings=21,positions=new Float32Array(sides*rings*3),idx=[];
  for(let i=0;i<rings-1;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides;idx.push(a,a+sides,b,b,a+sides,b+sides);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));geo.setIndex(idx);
  slot(null);const surface=mesh(model,geo,cloth);surface.frustumCulled=false;surface.name='RPG_Equipment_DynamicSleeve_'+s;
  // Slim cloth upper sleeve, fitted tapered leather vambrace, no bulky separate shoulder block.
  slot('bracers','leather');loft(el,[[-.242,.039,.041],[-.224,.044,.046],[-.164,.050,.052],[-.096,.057,.057],[-.073,.054,.052]],leather,12);loft(el,[[-.239,.042,.043],[-.229,.045,.046]],trim,12,false);loft(el,[[-.091,.058,.058],[-.081,.057,.057]],dark,12,false);
  line(el,[[s*.028,-.215,.035],[s*.032,-.148,.043],[s*.033,-.091,.046]],trim,.0035);
  slot(null);sleeves.push({sh,el,hand,clavicle,geo,sides,rings,s,surface});
 }
 // Alternate independently mounted tunic with a distinct cross-front silhouette.
 slot('robe','duelist');hipsMesh(hipCloth);loft(spine,[[-.06,.154,.107],[.10,.159,.111],[.29,.199,.131],[.40,.229,.132],[.48,.165,.111],[.55,.113,.094]],cloth,16);loft(spine,[[.47,.163,.125],[.55,.14,.112]],dark,12,false);line(spine,[[-.135,.43,.118],[.02,.26,.128],[.120,.08,.110]],trim,.005);loft(pelvis,[[.045,.166,.113],[.10,.171,.116],[.15,.161,.109]],leather,12);box(pelvis,.067,.052,.019,trim,.06,.10,.119);
 for(const s of [-1,1]){const g=group(pelvis,s*.105,.055,.115);patch(g,[[-.10,0,.02],[.10,0,.02],[.12,-.22,.065],[-.11,-.29,.06]],[0,1,2,0,2,3],panelMat);line(g,[[-.11,-.29,.065],[.12,-.22,.07]],trim,.006);panels.push({g,s,back:false});}
 for(const kind of ['traveler','duelist']){slot('robe',kind);for(const side of [-1,1]){const hip=find('Hip '+side),knee=find('Knee '+side);loft(hip,[[-.415,.072,.076],[-.32,.077,.084],[-.20,.087,.092],[-.09,.097,.103,0,-.006],[.02,.100,.106,0,-.008],[.065,.084,.086,0,-.004]],hipCloth,14);loft(knee,[[-.39,.058,.064],[-.26,.066,.071],[-.13,.076,.079],[-.02,.084,.085],[.035,.086,.087]],dark,12);}}
 slot(null);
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
 function setColors(robe,boots,hat,accent){cloth.color.set(robe);dark.color.set(robe).multiplyScalar(.56);light.color.set(robe).multiplyScalar(1.18);panelMat.color.copy(cloth.color);hipCloth.color.set(robe).multiplyScalar(.76);leather.color.set(boots);hatMat.color.set(hat);trim.color.set(accent);if(hood)hood.traverse(n=>{if(n.isMesh){const m=n.material;if(/trim|gold/i.test(m.name))m.color.set(accent);else m.color.set(hat);}});}
 const worldInv=new T.Matrix4(),local=n=>n.getWorldPosition(V()).applyMatrix4(worldInv);
 const staff=find('Staff attachment');const shaftMesh=find('Wood shaft');if(shaftMesh){shaftMesh.scale.x=.51;shaftMesh.scale.z=.51;}const staffTip=new T.Object3D();staffTip.name='RPG_Arcane_Muzzle';staffTip.position.set(0,.66,.065);staff?.add(staffTip);
 function update(t,move,rolling,casting=0,brace=null,carry=0){const idle=(1-move)*Math.sin(t*1.65);for(const {bone,s} of clavicles){bone.rotation.set(-.035*casting+.012*idle,0,s*(.018+.018*move*Math.sin(t*7)+.020*casting));}
  for(const {hand,wrist,fingers,thumb,s} of hands){const grip=s===-1;wrist.rotation.set(.015,0,0);hand.rotation.set(.10+.08*casting,-s*Math.PI*.35,0);
   if(grip&&staff){
    model.updateWorldMatrix(true,true);const base=model.getWorldQuaternion(new T.Quaternion()),up=V(0,1,0),front=V(0,0,1).applyQuaternion(base);front.y=0;front.normalize();
    const shaft=V(0,1,0).applyEuler(new T.Euler(.07+.08*move+.78*casting+.025*idle+carry*.34,0,-.075)).applyQuaternion(base).normalize();
    // The shaft's upper end always leads the dodge, never its butt.
    let facing=front.clone();
    if(brace){const d=brace.direction.clone().applyQuaternion(base);d.y=0;d.normalize();const w=Math.max(0,Math.min(1,brace.orient||0)),handWorld=wrist.getWorldPosition(V()),ground=model.getWorldPosition(V()).y;
     const plant=Math.max(0,Math.min(1,brace.weight||0)),height=Math.max(.07,Math.min(.94,(handWorld.y-ground-.025)/.76)),dy=.80+(height-.80)*plant;
     const rollShaft=d.clone().multiplyScalar(Math.sqrt(1-dy*dy)).addScaledVector(up,dy);shaft.lerp(rollShaft,w).normalize();
     if(w>.001){const dot=shaft.dot(d);if(dot<0)shaft.addScaledVector(d,-dot).normalize();}facing.lerp(d,w).normalize();if(facing.lengthSq()<.01)facing.copy(d);
    }
    // Knuckles lie on local -Y; the back of the palm lies on the side (-Z).
    // Use a stable facing frame rather than a forearm-derived twist that flips the grip.
    function orientGrip(axis){const x=axis.clone().negate(),view=facing.clone().applyAxisAngle(axis,-.30),y=view.clone().negate().addScaledVector(x,view.dot(x));if(y.lengthSq()<.001)y.copy(V(-1,0,0).applyQuaternion(base)).addScaledVector(x,-V(-1,0,0).applyQuaternion(base).dot(x));y.normalize();const zz=x.clone().cross(y).normalize();y.copy(zz.clone().cross(x).normalize());const worldQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,zz));hand.quaternion.copy(wrist.getWorldQuaternion(new T.Quaternion()).invert().multiply(worldQ));}
    orientGrip(shaft);staff.position.set(0,-.03978,.03978);staff.quaternion.setFromAxisAngle(V(0,0,1),Math.PI/2);
    if(brace&&brace.weight>0){staff.updateWorldMatrix(true,false);const pivot=staff.getWorldPosition(V()),dy=Math.max(.07,Math.min(.985,(pivot.y-model.getWorldPosition(V()).y-.012)/.76)),d=brace.direction.clone().applyQuaternion(base);d.y=0;d.normalize();const grounded=d.multiplyScalar(Math.sqrt(1-dy*dy)).addScaledVector(up,dy);shaft.lerp(grounded,brace.weight).normalize();orientGrip(shaft);}
   }else if(brace&&brace.freeContact>0){
    model.updateWorldMatrix(true,true);const normal=V(0,1,0),d=brace.direction.clone().applyQuaternion(model.getWorldQuaternion(new T.Quaternion()));d.y=0;d.normalize();const y=d.clone().negate(),zz=normal.clone(),x=y.clone().cross(zz).normalize();const worldQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,zz));const localQ=wrist.getWorldQuaternion(new T.Quaternion()).invert().multiply(worldQ);hand.quaternion.slerp(localQ,brace.freeContact);
   }
   for(const {f,tip} of fingers){f.rotation.set(grip?-.95:-.22-.12*rolling-.28*casting,0,0);tip.rotation.set(grip?-.70:-.21,0,0);}thumb.rotation.set(grip?-.62:-.32-.13*casting,0,grip?.48:-s*.38);
  }
  for(const {g,s,back} of panels){g.rotation.x=(back?-.08:.03)+(back?-1:1)*move*.15*Math.sin(t*9+s)+Number(rolling)*(back?-.65:.42);g.rotation.z=.040*Math.sin(t*6+s)*move+.018*Math.sin(t*1.8+s)*(1-move);}
  for(const {g,toe,pts} of bootSurfaces){const p=g.attributes.position;for(let i=0;i<p.count;i++){const a=V(pts[i*3],pts[i*3+1],pts[i*3+2]),w=Math.max(0,Math.min(1,(a.z-.045)/.105)),b=a.clone().sub(toe.position).applyQuaternion(toe.quaternion).add(toe.position);a.lerp(b,w);p.setXYZ(i,a.x,a.y,a.z);}p.needsUpdate=true;g.computeVertexNormals();}
  model.updateWorldMatrix(true,true);worldInv.copy(model.matrixWorld).invert();
  for(const {sh,el,hand,clavicle,geo,sides,rings,s,surface} of sleeves){surface.visible=selected.robe!=='none';if(!surface.visible)continue;const a=local(sh),b=local(el),c=local(hand),base=local(clavicle),u=b.clone().sub(a).normalize(),v=c.clone().sub(b).normalize(),curve=new T.CatmullRomCurve3([base.clone().lerp(a,.39),a.clone().addScaledVector(u,-.020),a.clone().lerp(b,.43),b.clone().addScaledVector(u,-.018),b.clone().lerp(c,.28),b.clone().lerp(c,.72),c.clone().addScaledVector(v,-.008)],false,'centripetal');const p=geo.attributes.position;
   for(let i=0;i<rings;i++){const f=i/(rings-1),center=curve.getPoint(f),axis=curve.getTangent(f),ref=V(0,0,1);if(Math.abs(axis.dot(ref))>.92)ref.set(1,0,0);const x=ref.cross(axis).normalize(),z=axis.clone().cross(x).normalize(),r=(selected.robe==='duelist'?.94:1)*(.034+.029*Math.pow(1-f,1.30)+.017*Math.exp(-Math.pow((f-.20)/.22,2))+.004*Math.sin(f*Math.PI));
    for(let j=0;j<sides;j++){const angle=j/sides*Math.PI*2,pt=center.clone().addScaledVector(x,Math.sin(angle)*r).addScaledVector(z,Math.cos(angle)*r*.88);p.setXYZ(i*sides+j,pt.x,pt.y,pt.z);}}
   p.needsUpdate=true;geo.computeVertexNormals();
  }
 }
 setHat(look.hatStyle);for(const [kind,id] of Object.entries(selected))setEquipment(kind,id);return {setHat,setColors,setEquipment,selected,update,staffTip};
}
