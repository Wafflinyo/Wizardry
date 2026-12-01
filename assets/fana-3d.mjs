// Fana uses the same animated Wizardry character rig as player wizards.
export const FANA_LOOK=Object.freeze({variant:'fana',robe:'#392a38',trim:'#b18a55',crystal:'#eb762f',boots:'#34282d',staffColor:'#3d3032',sculptColor:'#ac824c',skin:'#a86b45',hairColor:'#35242b',beardColor:'#38252b',hairStyle:'Long',beardStyle:'None',hatStyle:'Pointed',staffSculpt:'none',masteries:['fire','lightning']});
export function applyFanaModel(T,root,staff){
 if(root.userData.fana)return root.userData.fana;
 const key=s=>s.toLowerCase().replace(/[^a-z0-9-]/g,''),find=name=>{let found;root.traverse(n=>{if(key(n.name)===key(name))found=n});return found};
 const material=(color,emissive=0,intensity=0)=>new T.MeshStandardMaterial({color,emissive,emissiveIntensity:intensity,flatShading:true,roughness:.8,side:T.DoubleSide});
 const cloth=material(0x352632),wine=material(0x673538),lining=material(0x57242f),black=material(0x26252d),leather=material(0x4a3330),gold=material(0xb58a4d),darkGold=material(0x775235),ivory=material(0xe6d5bb),red=material(0xc44534,0x9d2c13,.6),amber=material(0xff8a26,0xff5712,1.1),core=material(0xffe6a1,0xffb53a,1.4),blue=material(0x53bfff,0x218bff,1.1),blueCore=material(0xb9f1ff,0x55c5ff,1.3);
 const mesh=(p,g,m,n,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.name='Fana_'+n;o.position.set(x,y,z);p.add(o);return o};
 const box=(p,w,h,d,m,n,x,y,z)=>mesh(p,new T.BoxGeometry(w,h,d),m,n,x,y,z);
 const panel=(p,pts,m,n)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));g.computeVertexNormals();return mesh(p,g,m,n)};
 const fan=(p,pts,m,n)=>{const triangles=[];for(let i=1;i<pts.length-1;i++)triangles.push(pts[0],pts[i],pts[i+1]);return panel(p,triangles,m,n)};
 const rod=(p,a,b,r1,r2,m,n)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A);const o=mesh(p,new T.CylinderGeometry(r2,r1,v.length(),6),m,n);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o};
 const trim=(p,pts,m,n,r=.009)=>{for(let i=0;i<pts.length-1;i++)rod(p,pts[i],pts[i+1],r,r,m,n)};
 const jewel=(p,x,y,z,r,h,m,n)=>{const j=mesh(p,new T.OctahedronGeometry(r,0),m,n,x,y,z);j.scale.y=h;return j};
 const ring=(p,r,t,m,n,x,y,z)=>mesh(p,new T.TorusGeometry(r,t,4,12),m,n,x,y,z);
 const head=find('Head'),spine=find('Spine'),hat=find('Hat_attachment'),pelvis=find('Pelvis');
 if(!head||!spine||!hat)throw Error('Fana requires Wizardry head, spine and pointed hat rig');
 // Preserve the existing fitted hair and face, with warm brown skin.
 root.traverse(n=>{if(!n.isMesh)return;for(const m of Array.isArray(n.material)?n.material:[n.material]){if(m.name==='skin')m.color.set(FANA_LOOK.skin);if(m.name==='skinShade')m.color.set(FANA_LOOK.skin).multiplyScalar(.7);}});
 // Red vampire irises and two tiny ivory fangs, placed on the actual face.
 const face=find('Face');function faceZ(x,y){if(!face?.isMesh)return .20;const a=face.geometry.getAttribute('position'),ix=face.geometry.index;let best=-Infinity;for(let i=0;i<(ix?ix.count:a.count);i+=3){const A=ix?ix.getX(i):i,B=ix?ix.getX(i+1):i+1,C=ix?ix.getX(i+2):i+2,ax=a.getX(A),ay=a.getY(A),bx=a.getX(B),by=a.getY(B),cx=a.getX(C),cy=a.getY(C),den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<1e-9)continue;const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/den,v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/den,w=1-u-v;if(Math.min(u,v,w)>=-1e-6)best=Math.max(best,u*a.getZ(A)+v*a.getZ(B)+w*a.getZ(C));}return Number.isFinite(best)?best:.20;}
 for(const sign of [-1,1]){
  const x=sign*.074;const P=(a,b,o=.007)=>[a,b,faceZ(a,b)+o];
  fan(head,[P(x-.029,.188),P(x+.027,.192),P(x+.021,.172),P(x-.023,.172)],black,'eye_liner');
  const iris=jewel(head,x,.182,faceZ(x,.182)+.015,.014,1.05,red,'vampire_iris');iris.scale.z=.45;
  const fx=sign*.029;fan(head,[P(fx-.008,.083,.009),P(fx+.008,.083,.009),P(fx,.058,.012)],ivory,'fang');
  jewel(head,sign*.189,.091,.031,.027,1.55,gold,'earring');
  jewel(head,sign*.189,.036,.035,.018,1.5,red,'earring_gem');
 }
 // Dark brim, high crown, gold band and a blue flame finial. No paper props.
 hat.traverse(n=>{if(!n.isMesh)return;if(!/Bent_crown|Wide_pointed_hat_brim/.test(n.name))n.visible=false;else n.material=cloth;});
 const band=mesh(hat,new T.CylinderGeometry(.303,.326,.065,18,1,true),leather,'hat_band',0,.065,-.032);
 const rim=ring(hat,.302,.012,gold,'hat_band_trim',0,.096,-.032);rim.rotation.x=Math.PI/2;rim.scale.y=.90;
 const sigil=ring(hat,.071,.012,gold,'hat_emblem',0,.076,.263);
 trim(hat,[[-.033,.109,.275],[.015,.095,.276],[-.008,.063,.277],[.031,.044,.275]],blue,'lightning_emblem',.009);
 const flame=new T.Group();flame.name='Fana_blue_hat_flame';flame.position.set(-.097,.28,-.594);hat.add(flame);
 const outer=jewel(flame,0,.075,0,.085,1.85,blue,'hat_flame');outer.rotation.z=-.24;
 jewel(flame,0,.042,.026,.049,1.4,blueCore,'hat_flame_core');
 for(const [x,y,z,t] of [[-.055,.12,0,-.4],[.052,.15,.006,.46],[-.012,.22,-.015,-.22]]){const o=mesh(flame,new T.ConeGeometry(.037,.12,5),blue,'flame_tongue',x,y,z);o.rotation.z=t;}
 // Shoulder mantle, pointed vampire collar and layered coat. All geometry follows the rig.
 root.updateMatrixWorld(true);
 const h=root.worldToLocal(head.getWorldPosition(new T.Vector3())).y;
 const mantle=new T.Group();mantle.name='Fana_mantle';spine.add(mantle);mantle.position.copy(spine.worldToLocal(root.localToWorld(new T.Vector3(0,h-.04,0))));
 for(const sign of [-1,1]){
  const P=(x,y,z)=>[x*sign,y,z];
  const collar=[P(.08,-.10,-.10),P(.16,.21,-.14),P(.33,.09,-.18),P(.31,-.26,-.19),P(.17,-.28,.01)];
  fan(mantle,collar,wine,'high_vampire_collar');trim(mantle,collar,gold,'collar_edge',.01);
  const top=P(.29,-.11,.03),front=P(.20,-.24,.24),tip=P(.46,-.20,.035),back=P(.21,-.25,-.22),inner=P(.12,-.05,.04);
  panel(mantle,[top,front,tip,top,tip,back,top,back,inner,top,inner,front],leather,'mantle_shoulder');
  trim(mantle,[inner,front,tip,back],gold,'mantle_trim');
  const under=[P(.23,-.22,.19),P(.43,-.28,.05),P(.32,-.39,.10),P(.18,-.32,.22)];
  fan(mantle,under,cloth,'shoulder_layer');trim(mantle,under,gold,'shoulder_layer_trim',.007);
  // The cape has folded panels instead of floating sheets around her.
  const a=P(.18,-.17,-.21),b=P(.32,-.25,-.19),c=P(.44,-1.12,-.32),d=P(.29,-1.39,-.38),e=P(.04,-1.19,-.46);
  panel(mantle,[a,b,c,a,c,e,c,d,e],cloth,'long_split_cape');
  panel(mantle,[a,c,d,a,d,e].map(([x,y,z])=>[x,y,z-.009]),lining,'cape_lining');
  trim(mantle,[b,c,d,e],gold,'cape_hem',.012);
  const lapel=[P(.10,-.22,.255),P(.27,-.30,.24),P(.16,-.58,.235),P(.06,-.42,.275)];
  fan(mantle,lapel,wine,'coat_lapel');trim(mantle,lapel,gold,'lapel_edge',.008);
  // Two narrow front coat tails; split to leave movement visible.
  const tail=[P(.05,-.62,.24),P(.25,-.61,.18),P(.33,-1.13,.18),P(.18,-1.26,.22),P(.10,-.88,.25)];
  fan(mantle,tail,cloth,'front_coat_tail');trim(mantle,tail,gold,'tail_edge',.008);
 }
 fan(mantle,[[-.085,-.20,.28],[.085,-.20,.28],[.12,-.33,.27],[0,-.43,.28],[-.12,-.33,.27]],ivory,'ruffled_cravat');
 jewel(mantle,0,-.235,.303,.043,1.15,red,'cravat_gem');
 for(const y of [-.43,-.49,-.55]){box(mantle,.20,.035,.027,leather,'corset_strap',0,y,.249);box(mantle,.047,.041,.015,gold,'corset_buckle',0,y,.273);box(mantle,.024,.021,.019,black,'buckle_center',0,y,.282);}
 box(mantle,.41,.083,.046,leather,'waist_belt',0,-.66,.235);box(mantle,.10,.085,.027,gold,'belt_buckle',0,-.66,.269);box(mantle,.065,.052,.032,black,'belt_buckle_inset',0,-.66,.282);
 const badge=ring(mantle,.054,.009,gold,'fire_badge',.20,-.29,.267);jewel(mantle,.20,-.29,.278,.026,1.55,amber,'fire_badge_core');
 for(const sign of [-1,1]){
  const wrist=find('Wrist_'+sign);if(wrist){const cuff=mesh(wrist,new T.CylinderGeometry(.083,.088,.087,7),leather,'wrist_cuff',0,.035,0);const edge=ring(wrist,.085,.009,gold,'cuff_trim',0,.071,0);edge.rotation.x=Math.PI/2;}
 }
 // Fire crystal staff with a dark shaft, branching brass prongs and lightning filaments.
 let staffCore=null,arcs=null;
 if(staff){
  for(const n of staff.children)n.visible=false;
  const g=new T.Group();g.name='Fana_firestorm_staff';staff.add(g);
  rod(g,[0,-.86,0],[0,.66,0],.039,.044,leather,'staff_shaft');
  for(const y of [-.78,-.54,.12,.51,.63])mesh(g,new T.CylinderGeometry(.057,.057,.047,8),gold,'staff_band',0,y,0);
  for(let i=0;i<4;i++){const angle=i*Math.PI/2;const P=(r,y)=>[Math.cos(angle)*r,y,Math.sin(angle)*r];const p=[P(.035,.58),P(.14,.72),P(.16,.89),P(.095,1.03)];for(let j=1;j<p.length;j++)rod(g,p[j-1],p[j],.027,.016,gold,'flame_staff_prong');}
  staffCore=jewel(g,0,.82,0,.108,1.53,amber,'fire_staff_crystal');jewel(g,0,.82,.016,.058,1.45,core,'fire_staff_core');
  const bottom=jewel(g,0,-.88,0,.058,1.7,darkGold,'staff_pommel');
  arcs=new T.Group();arcs.name='Fana_staff_lightning';g.add(arcs);
  const path=[[.06,.57,.02],[-.05,.47,.05],[.065,.33,.02],[-.04,.21,-.045],[.05,.10,.04],[-.06,-.03,.01],[.045,-.18,-.035],[-.055,-.32,.045]];
  trim(arcs,path,blue,'lightning_filament',.010);
 }
 const result={root,update(time){flame.scale.set(1+.08*Math.sin(time*5),1+.13*Math.sin(time*6.5),1+.08*Math.sin(time*5));flame.rotation.y=time*.7;if(staffCore)staffCore.rotation.y=time*.9;if(arcs)arcs.rotation.y=time*2.3;}};
 root.userData.fana=result;return result;
}
