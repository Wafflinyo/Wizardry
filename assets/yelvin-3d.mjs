// Corrupt Yelvin: original Chapter I sprite design rebuilt as mesh equipment
// attached to the shared animated wizard skeleton. No sprite or baked effects.
export const YELVIN_LOOK=Object.freeze({variant:'yelvin',robe:'#612e43',trim:'#b48a4f',crystal:'#a74be0',boots:'#686167',staffColor:'#453334',sculptColor:'#b48a4f',skin:'#aaa3a5',hairColor:'#ddd7d9',beardColor:'#b6aeb2',hairStyle:'Long',beardStyle:'Goatee',hatStyle:'None',staffSculpt:'none'});
export function applyYelvinModel(T,root,staff){
 if(root.userData.yelvin)return root;root.userData.yelvin=true;
 const find=name=>{let match;root.traverse(n=>{if(n.name.toLowerCase()===name.toLowerCase())match=n});return match};
 const mat=(color,emissive=0,intensity=0)=>new T.MeshStandardMaterial({color,emissive,emissiveIntensity:intensity,flatShading:true,roughness:.83,side:T.DoubleSide});
 const gold=mat(0xb98b50),darkGold=mat(0x785334),ivory=mat(0xd5c3a4),wine=mat(0x622d42),plum=mat(0x342133),silver=mat(0xc9c3c8),wood=mat(0x40313a),gem=mat(0xa945df,0x8f25d7,.8),eye=mat(0xd19aff,0xad3fff,1.1),socket=mat(0x3c283e),obsidian=mat(0x292330),steel=mat(0x5d5260),crack=mat(0x67337c),facet=mat(0x8245a0,0x642686,.28);
 const mesh=(parent,geo,material,name,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,material);m.name='Yelvin_'+name;m.position.set(x,y,z);parent.add(m);return m};
 const panel=(parent,points,material,name)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.computeVertexNormals();return mesh(parent,g,material,name)};
 const box=(p,w,h,d,m,n,x,y,z)=>mesh(p,new T.BoxGeometry(w,h,d),m,n,x,y,z);
 const jewel=(p,x,y,z,r,h,name)=>{const j=mesh(p,new T.OctahedronGeometry(r,0),gem,name,x,y,z);j.scale.y=h;return j};
 const rod=(p,a,b,r1,r2,m,n)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),o=mesh(p,new T.CylinderGeometry(r2,r1,d.length(),6),m,n);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o};
 const arc=(p,r,t,start,length,z,y,name)=>{const m=mesh(p,new T.TorusGeometry(r,t,4,10,length),gold,name,0,y,z);m.rotation.z=start;return m};
 const head=find('Head'),spine=find('Spine');
 if(head){
  for(const sign of [-1,1]){const x=sign*.074;panel(head,[[x-sign*.045,.19,.201],[x+sign*.037,.207,.193],[x+sign*.035,.169,.202],[x-sign*.045,.19,.201],[x+sign*.035,.169,.202],[x-sign*.035,.167,.205]],socket,'eye_socket');panel(head,[[x-sign*.026,.187,.211],[x+sign*.027,.197,.207],[x+sign*.023,.176,.211]],eye,'violet_eye');}
  // Corruption is attached to the head, not an aura.
  panel(head,[[.094,.31,.178],[.145,.27,.161],[.112,.208,.203],[.094,.31,.178],[.112,.208,.203],[.081,.244,.205]],socket,'temple_corruption');
  panel(head,[[.112,.208,.206],[.132,.153,.198],[.10,.118,.219],[.132,.153,.198],[.15,.112,.194],[.10,.118,.219]],crack,'face_fissure');
  // Segmented, broken halo behind the head rather than a conventional hat.
  for(const [start,length] of [[.17,.80],[1.18,.68],[2.10,.80],[3.18,.58],[5.53,.48]])arc(head,.36,.039,start,length,-.09,.24,'broken_halo');
  for(const sign of [-1,1]){const t=mesh(head,new T.ConeGeometry(.054,.16,4),darkGold,'halo_tip',sign*.34,.29,-.09);t.rotation.z=-sign*.8;
   const thorn=mesh(head,new T.ConeGeometry(.037,.13,4),obsidian,'halo_fracture',sign*.25,.50,-.09);thorn.rotation.z=-sign*.72;
   panel(head,[[sign*.12,.34,-.08],[sign*.25,.20,-.13],[sign*.34,.06,-.25],[sign*.12,.34,-.08],[sign*.34,.06,-.25],[sign*.16,.09,-.30]],silver,'swept_hair');}
 }
 root.updateMatrixWorld(true);
 if(spine&&head){
  // Build the armor in rest-pose root coordinates, then parent it to the spine.
  const h=root.worldToLocal(head.getWorldPosition(new T.Vector3())).y;
  const anchor=new T.Group();anchor.name='Yelvin_armored_mantle';spine.add(anchor);anchor.position.copy(spine.worldToLocal(root.localToWorld(new T.Vector3(0,h-.04,0))));
  for(const sign of [-1,1]){
   const outer=[sign*.43,-.21,.04],front=[sign*.24,-.24,.24],inner=[sign*.12,-.015,.09],back=[sign*.22,-.23,-.22],peak=[sign*.30,-.09,.04];
   panel(anchor,[outer,front,peak,front,inner,peak,inner,back,peak,back,outer,peak],sign===1?steel:ivory,'pointed_pauldron');
   const lower=[sign*.39,-.34,.08],edge=[sign*.22,-.38,.22],ridge=[sign*.30,-.22,.17];
   panel(anchor,[lower,edge,ridge,lower,ridge,[sign*.40,-.22,.025]],sign===1?obsidian:darkGold,'lower_pauldron');
   if(sign===1){
    for(const [x,y,z,r,sy,tilt] of [[.35,-.09,.08,.055,1.9,-.45],[.42,-.16,.04,.042,1.65,-.85],[.28,-.10,-.065,.038,1.75,.16]]){
     const shard=mesh(anchor,new T.OctahedronGeometry(r,0),facet,'corrupt_armor_shard',x,y,z);shard.scale.y=sy;shard.rotation.z=tilt;
    }
    panel(anchor,[[.19,-.16,.20],[.26,-.20,.19],[.24,-.26,.22],[.26,-.20,.19],[.30,-.28,.16],[.24,-.26,.22]],crack,'pauldron_fissure');
   }
   for(const [a,b] of [[outer,front],[front,inner],[inner,back],[back,outer]])rod(anchor,a,b,.021,.021,gold,'pauldron_trim');
   const tip=mesh(anchor,new T.ConeGeometry(.064,.18,4),darkGold,'shoulder_spike',sign*.36,-.11,.03);tip.rotation.z=-sign*.65;
   panel(anchor,[[sign*.20,-.14,-.18],[sign*.34,-.22,-.18],[sign*.52,-1.03,-.34],[sign*.20,-.14,-.18],[sign*.52,-1.03,-.34],[sign*.08,-.98,-.43]],wine,'split_cape');
   panel(anchor,[[sign*.20,-.14,-.18],[sign*.08,-.98,-.43],[sign*.02,-.76,-.37]],plum,'cape_fold');
   panel(anchor,[[sign*.34,-.22,-.19],[sign*.52,-1.03,-.35],[sign*.39,-1.30,-.44],[sign*.34,-.22,-.19],[sign*.39,-1.30,-.44],[sign*.26,-1.11,-.46]],sign===1?plum:wine,'ragged_cape_extension');
  }
  // Low-poly shadow wings attached to the animated spine.
  const wingDark=mat(0x1b1428),wingPurple=mat(0x372444),wingEdge=mat(0x614179);
  for(const sign of [-1,1]){
   const wing=new T.Group();wing.name='Yelvin_shadow_wing_'+sign;wing.position.set(sign*.17,-.27,-.24);anchor.add(wing);
   const P=(x,y,z)=>[x*sign,y,z];
   const a=P(0,0,0),b=P(.38,.40,-.15),c=P(.77,.87,-.25),d=P(1.12,.55,-.40),e=P(.87,.10,-.30),j=P(.68,-.40,-.25),k=P(.39,-.22,-.14),m=P(.18,-.64,-.13);
   panel(wing,[a,b,c,a,c,d,a,d,e,a,e,j,a,j,k,a,k,m],wingDark,'wing_membrane');
   panel(wing,[a,b,e,b,c,d,b,d,e,a,e,k,e,j,k].map(([x,y,z])=>[x,y,z+.006]),wingPurple,'wing_facets');
   for(const [u,v] of [[a,b],[b,c],[b,d],[a,e],[a,j],[a,m]])rod(wing,u,v,.023,.008,wingEdge,'wing_rib');
   for(const [u,v] of [[c,d],[d,e],[e,j],[k,m]])rod(wing,u,v,.009,.004,obsidian,'wing_torn_edge');
  }
  const chest=mesh(anchor,new T.OctahedronGeometry(.145,0),gold,'chest_setting',0,-.36,.24);chest.scale.set(1,1.18,.40);
  jewel(anchor,0,-.36,.315,.095,1.40,'chest_crystal');
  for(const sign of [-1,1]){
   rod(anchor,[sign*.11,-.37,.28],[sign*.19,-.49,.26],.015,.011,darkGold,'chest_brace');
   rod(anchor,[sign*.19,-.49,.26],[sign*.10,-.62,.25],.011,.006,gold,'chest_brace');
  }
  panel(anchor,[[.018,-.46,.32],[.05,-.51,.29],[.025,-.56,.29],[.05,-.51,.29],[.10,-.60,.26],[.025,-.56,.29]],crack,'chest_corruption');
  const tab=[[-.13,-.65,.24],[.13,-.65,.24],[.18,-1.14,.24],[0,-1.28,.25],[-.18,-1.14,.24]];
  panel(anchor,[tab[0],tab[1],tab[2],tab[0],tab[2],tab[3],tab[0],tab[3],tab[4]],ivory,'ivory_tabard');
  for(let i=0;i<tab.length;i++)rod(anchor,tab[i],tab[(i+1)%tab.length],.012,.012,gold,'tabard_trim');
  const sun=mesh(anchor,new T.CircleGeometry(.048,8),gold,'sun_emblem',0,-.91,.257);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;panel(anchor,[[Math.cos(a-.18)*.035,-.91+Math.sin(a-.18)*.035,.26],[Math.cos(a)*.095,-.91+Math.sin(a)*.095,.26],[Math.cos(a+.18)*.035,-.91+Math.sin(a+.18)*.035,.26]],gold,'sun_ray')}
  const book=new T.Group();book.name='Yelvin_chained_grimoire';book.position.set(.25,-.80,.12);book.rotation.z=.17;anchor.add(book);
  box(book,.20,.25,.10,plum,'book',0,0,0);box(book,.18,.23,.065,ivory,'pages',0,0,.005);box(book,.22,.27,.025,wine,'book_cover',0,0,.06);box(book,.045,.07,.022,gold,'book_clasp',0,0,.08);
  for(let i=0;i<5;i++){const l=mesh(anchor,new T.TorusGeometry(.027,.008,4,7),gold,'chain_link',.24+.01*Math.sin(i),-.61-i*.038,.17);l.rotation.y=i%2?Math.PI/2:0}
  const lantern=new T.Group();lantern.name='Yelvin_violet_lantern';lantern.position.set(.29,-1.02,.18);anchor.add(lantern);jewel(lantern,0,0,0,.046,1.25,'lantern_crystal');
  for(const y of [-.067,.067])mesh(lantern,new T.CylinderGeometry(.057,.057,.023,6),gold,'lantern_cap',0,y,0);
  for(let i=0;i<4;i++){const a=i*Math.PI/2,x=Math.cos(a)*.052,z=Math.sin(a)*.052;rod(lantern,[x,-.06,z],[x,.06,z],.008,.008,darkGold,'lantern_cage')}
 }
 if(staff){
  for(const n of staff.children)n.visible=false;
  const g=new T.Group();g.name='Yelvin_crystal_staff';staff.add(g);
  rod(g,[0,-.84,0],[0,.70,0],.037,.045,wood,'shaft');
  for(const y of [-.75,-.47,.14,.54,.67])mesh(g,new T.CylinderGeometry(.058,.058,.047,7),gold,'staff_band',0,y,0);
  for(const [start,length] of [[.08,1.12],[1.46,1.20],[2.92,1.00],[4.17,1.65]])arc(g,.19,.032,start,length,0,.81,'staff_ring');
  const core=jewel(g,0,.81,0,.108,1.65,'floating_staff_crystal');core.rotation.z=-.12;
  for(const [x,y,z,r,tilt] of [[-.22,.91,.012,.045,.48],[.19,.99,-.012,.038,-.48],[.07,.61,.012,.032,-.2]]){
   const shard=mesh(g,new T.OctahedronGeometry(r,0),facet,'staff_fractured_shard',x,y,z);shard.scale.y=1.65;shard.rotation.z=tilt;
  }
  for(const sign of [-1,1]){rod(g,[0,.62,0],[sign*.15,.73,0],.04,.025,darkGold,'staff_prong');rod(g,[sign*.15,.73,0],[sign*.20,.88,0],.025,.006,gold,'staff_tip')}
 }
 return root;
}
