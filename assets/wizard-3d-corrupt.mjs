// Genuine rigged 3D enemy variant. All geometry is attached to the existing
// animated wizard hierarchy, with no sprites, particles or baked effects.
export const CORRUPT_LOOK=Object.freeze({robe:'#302b36',trim:'#69744d',crystal:'#2e967c',boots:'#39302d',staffColor:'#44342c',sculptColor:'#918267',skin:'#a58c78',hairColor:'#27232b',beardColor:'#30282d',hairStyle:'Short',beardStyle:'None',hatStyle:'Hood',staffSculpt:'none',variant:'corrupt'});
// Appearance variants are independent of elemental affinity.
export const CORRUPT_VARIANTS=Object.freeze([
 Object.freeze({id:'shrouded',name:'Shrouded',description:'A ragged hood, burgundy mantle and gnarled three-pronged crystal staff.',look:Object.freeze({...CORRUPT_LOOK,corruptStyle:'shrouded'})}),
 Object.freeze({id:'broken',name:'Broken Hat',description:'A damaged pointed hat, split slate-blue cape, pale weathered face and crooked fork staff.',look:Object.freeze({...CORRUPT_LOOK,corruptStyle:'broken',robe:'#343842',trim:'#706c66',boots:'#342f36',skin:'#b0a399',hairColor:'#817b77',beardColor:'#827d78',hairStyle:'Medium',beardStyle:'Goatee',hatStyle:'Pointed',staffColor:'#413831'})}),
 Object.freeze({id:'masked',name:'Masked',description:'A bare-headed, long-haired wizard with a cracked iron half-mask, layered olive-brown robes and a bound shard staff.',look:Object.freeze({...CORRUPT_LOOK,corruptStyle:'masked',robe:'#393c32',trim:'#857454',boots:'#43342d',skin:'#886c59',hairColor:'#29262d',beardColor:'#29262d',hairStyle:'Long',beardStyle:'None',hatStyle:'None',staffColor:'#493c31'})})
]);
export function corruptVariant(id){return CORRUPT_VARIANTS.find(v=>v.id===id)||CORRUPT_VARIANTS[0]}
export function corruptWizardModel(T,root,staff,style='shrouded'){
 if(root.userData.corruptWizard)return;root.userData.corruptWizard=true;const variant=corruptVariant(style).id,broken=variant==='broken',masked=variant==='masked';root.userData.corruptStyle=variant;
 const find=name=>root.getObjectByName(name)||(()=>{let r;root.traverse(n=>{if(n.name.replace(/\s+/g,'_').toLowerCase()===name.toLowerCase())r=n});return r})();
 const mat=(color,emissive=0,intensity=0)=>new T.MeshStandardMaterial({color,emissive,emissiveIntensity:intensity,flatShading:true,roughness:.9,side:T.DoubleSide});
 const charcoal=mat(0x302a36),wine=mat(broken?0x414652:masked?0x514936:0x59323d),wineLight=mat(broken?0x666978:masked?0x77684c:0x70434e),olive=mat(broken?0x858177:masked?0x978060:0x777d53),wood=mat(0x48382f),woodLight=mat(0x645044),wrap=mat(0x918069),crystal=mat(0x246b64,0x177961,.4),eyeMat=mat(0x80dbb0,0x36c99a,.75),shadow=mat(0x201d26);
 function add(parent,geometry,material,name){const m=new T.Mesh(geometry,material);m.name=name;parent.add(m);return m}
 function panel(parent,verts,material,name){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts.flat(),3));g.computeVertexNormals();return add(parent,g,material,name)}
 function branch(parent,a,b,r0,r1,material){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),m=add(parent,new T.CylinderGeometry(r1,r0,d.length(),5),material,'Corrupt_staff_wood');m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m}
 const head=find('Head'),hood=find('Hat_Hood');
 // Jagged cloth rim and angular rune inlays conform to the existing hood.
 if(hood){const shell=hood.getObjectByName('Hood_fitted_shell');if(shell?.isMesh){const p=shell.geometry.getAttribute('position');for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y>.29&&z<.10)p.setXYZ(i,x*1.035,y+.028*Math.sin(x*45+z*17),z-.012)}p.needsUpdate=true;shell.geometry.computeVertexNormals();shell.geometry.computeBoundingSphere();}
  for(const sign of [-1,1])panel(hood,[[sign*.235,.29,.112],[sign*.267,.22,.102],[sign*.246,.16,.142],[sign*.263,.24,.108],[sign*.215,.205,.155],[sign*.246,.16,.142]],olive,'Corrupt_hood_inlay');
 }
 if(hood&&variant!=='shrouded')hood.visible=false;
 if(broken){
  const hat=find('Hat_attachment'),crown=find('Bent_crown'),brim=find('Wide_pointed_hat_brim');
  if(hat)hat.rotation.z=-.14;
  for(const part of [crown,brim])if(part?.isMesh){const g=part.geometry.clone(),p=g.getAttribute('position');g.computeBoundingBox();const b=g.boundingBox;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(part===crown&&y>.13)p.setXYZ(i,x-.10*Math.max(0,y-.13),y*(.86+.10*Math.sin(z*31)),z-.07*Math.max(0,y));else if(part===brim){const a=Math.atan2(z,x),r=Math.hypot(x,z),t=Math.max(0,(r-.25)/.25),notch=.07*(.5+.5*Math.sin(a*7.0));p.setXYZ(i,x*(1-notch*t),y+.065*t*Math.sin(a*5),z*(1-notch*t));}}p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();part.geometry=g;}
 }
 if(head){
  // New eye geometry lies on the face itself and moves with the head.
  for(const sign of [-1,1]){const x=sign*.074;
   panel(head,[[x-sign*.044,.191,.199],[x+sign*.038,.210,.190],[x+sign*.033,.173,.199],[x-sign*.044,.191,.199],[x+sign*.033,.173,.199],[x-sign*.031,.169,.204]],shadow,'Corrupt_eye_socket');
   panel(head,[[x-sign*.025,.187,.207],[x+sign*.029,.198,.204],[x+sign*.020,.178,.207]],eyeMat,'Corrupt_eye');
  }
  if(masked){const metal=mat(0x696962),edge=mat(0x3b3b3a),crack=mat(0x212e28);for(const sign of [-1,1]){const a=[0,.108,.266],b=[sign*.13,.13,.191],c=[sign*.18,.075,.152],d=[sign*.115,-.012,.191],e=[0,-.026,.222];panel(head,[a,b,c,a,c,d,a,d,e],metal,'Corrupt_half_mask');panel(head,[b,[sign*.155,.122,.180],c,b,c,d],edge,'Corrupt_mask_edge');}panel(head,[[.035,.09,.262],[.049,.04,.255],[.019,.055,.267],[.049,.04,.255],[.033,.01,.247],[.019,.055,.267]],crack,'Corrupt_mask_crack');}
 }
 // Tattered mantle around the upper body. Coordinates are in the spine's
 // local frame, obtained from the original rig's rest-pose world coordinates.
 root.updateMatrixWorld(true);
 const spine=find('Spine')||head?.parent;
 if(spine&&head){const h=head.getWorldPosition(new T.Vector3()),world=(x,y,z)=>root.localToWorld(new T.Vector3(x,y,z)),local=(x,y,z)=>spine.worldToLocal(world(x,y,z)).toArray();
  const origin=root.worldToLocal(h.clone()),top=origin.y-.035;
  const outer=[[-.43,top-.18,-.02],[-.32,top-.25,.22],[-.20,top-.19,.30],[0,top-.31,.31],[.20,top-.19,.30],[.32,top-.26,.22],[.43,top-.18,-.02],[.34,top-.27,-.24],[.10,top-.34,-.31],[-.14,top-.28,-.32],[-.36,top-.24,-.23]];
  const verts=[];for(let i=0;i<outer.length;i++){const a=outer[i],b=outer[(i+1)%outer.length],j=(i+.5)*2*Math.PI/outer.length,inner=[Math.sin(j)*.19,top+.015,Math.cos(j)*.19];verts.push(local(...a),local(...b),local(...inner));}
  panel(spine,verts,wine,'Corrupt_torn_mantle');
  if(broken||masked){const y=top,cols=broken?[-.30,-.12,.08,.30]:[-.33,-.15,.15,.33];for(let i=0;i<cols.length-1;i++){const x=cols[i],xx=cols[i+1],end=y-(broken?.74:.48)-.12*(i%2);panel(spine,[local(x,y-.15,-.25),local(xx,y-.15,-.25),local(xx+.035,end+.12,-.34),local(x,y-.15,-.25),local(xx+.035,end+.12,-.34),local(x-.04,end,-.36)],i%2?wineLight:wine,'Corrupt_split_back_cloth');}if(masked)for(const sign of [-1,1]){panel(spine,[local(sign*.17,y-.15,.19),local(sign*.40,y-.17,.025),local(sign*.36,y-.29,.11),local(sign*.17,y-.15,.19),local(sign*.36,y-.29,.11),local(sign*.20,y-.33,.24)],olive,'Corrupt_layered_shoulder');}}
  const scarf=[[-.11,top-.13,.30],[.105,top-.13,.31],[.18,top-.53,.27],[.035,top-.44,.30],[-.08,top-.65,.22],[-.15,top-.38,.28]];
  panel(spine,[local(...scarf[0]),local(...scarf[1]),local(...scarf[2]),local(...scarf[0]),local(...scarf[2]),local(...scarf[3]),local(...scarf[0]),local(...scarf[3]),local(...scarf[4]),local(...scarf[0]),local(...scarf[4]),local(...scarf[5])],wineLight,'Corrupt_tattered_scarf');
 }
 // Irregular geometry at the hem of the existing lower robe meshes; clone
 // before editing so the standard wizard and other NPCs remain unchanged.
 root.traverse(n=>{if(!n.isMesh||!n.visible||!n.geometry||!/robe/i.test(n.name)||/belt|trim|collar|sleeve/i.test(n.name))return;
  n.geometry.computeBoundingBox();const b=n.geometry.boundingBox,h=b.max.y-b.min.y;if(h<.25)return;
  const g=n.geometry.clone(),p=g.getAttribute('position');for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),t=(y-b.min.y)/h;if(t<.20){const a=Math.atan2(z,x),rag=.045+.095*Math.pow(.5+.5*Math.sin(a*8.0),2);p.setY(i,y+rag*(1-t/.20));}}p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();n.geometry=g;
 });
 if(staff){for(const n of [...staff.children])n.visible=false;
  const g=new T.Group();g.name='Corrupt_twisted_staff';staff.add(g);
  const pts=[[0,-.77,-.025],[-.045,-.53,.01],[.025,-.28,-.018],[0,-.04,0],[.008,.16,.005],[-.04,.36,.025],[.035,.56,0]],r=[.038,.045,.041,.043,.042,.05,.062];
  for(let i=0;i<pts.length-1;i++)branch(g,pts[i],pts[i+1],r[i],r[i+1],i%2?woodLight:wood);
  const gem=add(g,new T.OctahedronGeometry(masked?.13:.146,0),crystal,'Corrupt_crystal');gem.position.set(.035,masked?.66:.71,0);gem.scale.set(masked?.63:.88,masked?1.78:broken?1.05:1.37,.80);gem.rotation.z=broken?.30:-.15;
  if(!masked){const arms=broken?2:3;for(let i=0;i<arms;i++){const a=i*Math.PI*2/arms+.22,dx=Math.cos(a),dz=Math.sin(a),b=[.035+dx*.12,.64,dz*.12],c=[.035+dx*(broken?.23:.18),.78,dz*.17],d=[.035+dx*(broken?.19:.07),broken?(i?.79:1.00):.91,dz*.07];branch(g,pts.at(-1),b,.058,.039,wood);branch(g,b,c,.039,.025,woodLight);branch(g,c,d,.025,.004,wood);}}else{for(let i=0;i<3;i++){const a=i*2*Math.PI/3,dx=Math.cos(a),dz=Math.sin(a);branch(g,[.035,.49,0],[.035+dx*.13,.61,dz*.13],.050,.025,wood);branch(g,[.035+dx*.13,.61,dz*.13],[.035+dx*.07,.73,dz*.07],.025,.012,woodLight);}for(const y of [.53,.59]){const collar=add(g,new T.CylinderGeometry(.13,.13,.024,7,1,true),wrap,'Corrupt_shard_binding');collar.position.set(.035,y,0);collar.rotation.z=.13;}}
  for(const y of [-.51,-.45,.18,.24]){const m=add(g,new T.CylinderGeometry(.055,.055,.035,6),wrap,'Corrupt_staff_binding');m.position.set(y<0?-.025:0,y,0);m.rotation.z=.18;}
 }
 return root;
}
