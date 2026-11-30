// Genuine rigged 3D enemy variant. All geometry is attached to the existing
// animated wizard hierarchy, with no sprites, particles or baked effects.
export const CORRUPT_LOOK=Object.freeze({robe:'#302b36',trim:'#69744d',crystal:'#2e967c',boots:'#39302d',staffColor:'#44342c',sculptColor:'#918267',skin:'#a58c78',hairColor:'#27232b',beardColor:'#30282d',hairStyle:'Short',beardStyle:'None',hatStyle:'Hood',staffSculpt:'none',variant:'corrupt'});
export function corruptWizardModel(T,root,staff){
 if(root.userData.corruptWizard)return;root.userData.corruptWizard=true;
 const find=name=>root.getObjectByName(name)||(()=>{let r;root.traverse(n=>{if(n.name.replace(/\s+/g,'_').toLowerCase()===name.toLowerCase())r=n});return r})();
 const mat=(color,emissive=0,intensity=0)=>new T.MeshStandardMaterial({color,emissive,emissiveIntensity:intensity,flatShading:true,roughness:.9,side:T.DoubleSide});
 const charcoal=mat(0x302a36),wine=mat(0x59323d),wineLight=mat(0x70434e),olive=mat(0x777d53),wood=mat(0x48382f),woodLight=mat(0x645044),wrap=mat(0x918069),crystal=mat(0x246b64,0x177961,.4),eyeMat=mat(0x80dbb0,0x36c99a,.75),shadow=mat(0x201d26);
 function add(parent,geometry,material,name){const m=new T.Mesh(geometry,material);m.name=name;parent.add(m);return m}
 function panel(parent,verts,material,name){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts.flat(),3));g.computeVertexNormals();return add(parent,g,material,name)}
 function branch(parent,a,b,r0,r1,material){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),m=add(parent,new T.CylinderGeometry(r1,r0,d.length(),5),material,'Corrupt_staff_wood');m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m}
 const head=find('Head'),hood=find('Hat_Hood');
 // Jagged cloth rim and angular rune inlays conform to the existing hood.
 if(hood){const shell=hood.getObjectByName('Hood_fitted_shell');if(shell?.isMesh){const p=shell.geometry.getAttribute('position');for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y>.29&&z<.10)p.setXYZ(i,x*1.035,y+.028*Math.sin(x*45+z*17),z-.012)}p.needsUpdate=true;shell.geometry.computeVertexNormals();shell.geometry.computeBoundingSphere();}
  for(const sign of [-1,1])panel(hood,[[sign*.235,.29,.112],[sign*.267,.22,.102],[sign*.246,.16,.142],[sign*.263,.24,.108],[sign*.215,.205,.155],[sign*.246,.16,.142]],olive,'Corrupt_hood_inlay');
 }
 if(head){
  // New eye geometry lies on the face itself and moves with the head.
  for(const sign of [-1,1]){const x=sign*.074;
   panel(head,[[x-sign*.044,.191,.199],[x+sign*.038,.210,.190],[x+sign*.033,.173,.199],[x-sign*.044,.191,.199],[x+sign*.033,.173,.199],[x-sign*.031,.169,.204]],shadow,'Corrupt_eye_socket');
   panel(head,[[x-sign*.025,.187,.207],[x+sign*.029,.198,.204],[x+sign*.020,.178,.207]],eyeMat,'Corrupt_eye');
  }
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
  const gem=add(g,new T.OctahedronGeometry(.146,0),crystal,'Corrupt_crystal');gem.position.set(.035,.71,0);gem.scale.set(.88,1.37,.80);gem.rotation.z=-.15;
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3+.22,dx=Math.cos(a),dz=Math.sin(a),b=[.035+dx*.12,.64,dz*.12],c=[.035+dx*.18,.78,dz*.17],d=[.035+dx*.07,.91,dz*.07];branch(g,pts.at(-1),b,.058,.039,wood);branch(g,b,c,.039,.025,woodLight);branch(g,c,d,.025,.004,wood);}
  for(const y of [-.51,-.45,.18,.24]){const m=add(g,new T.CylinderGeometry(.055,.055,.035,6),wrap,'Corrupt_staff_binding');m.position.set(y<0?-.025:0,y,0);m.rotation.z=.18;}
 }
 return root;
}
