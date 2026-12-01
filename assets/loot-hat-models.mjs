// Raised, recolorable details on the shared Wizardry headwear meshes.
export const HATS=[
['calmWatersHat','Calm Waters Hat','Pointed','#234c91','#87d9ee'],['flamingHat','Flaming Hat','Pointed','#58302a','#ff8b39'],['blessingsHat','Blessings Hat','Pointed','#355a36','#a8d17c'],['stoneCap','Stone Cap','Top','#77777e','#34363e'],['voltHat','Volt Hat','Top','#4e357e','#ffd84b'],['turbineHat','Turbine Hat','Pointed','#367c85','#d3f6ed'],['iglooHat','Igloo Hat','Hood','#8ecae9','#e2f6ff'],['darkHood','Dark Hood','Hood','#332940','#a88dbd']];
export function applyLootHat(T,scene,id,base,trim){
 const hat=HATS.find(h=>h[0]===id);if(!hat)return;
 const node=scene.getObjectByName({Pointed:'Hat_attachment',Top:'Hat_Top',Hood:'Hat_Hood'}[hat[2]]);if(!node)return;
 for(const name of ['Hat_attachment','Hat_Top','Hat_Hood']){const root=scene.getObjectByName(name);if(!root)continue;const old=root.getObjectByName('Loot_hat_details');if(old){old.removeFromParent();old.traverse(m=>{if(m.isMesh)m.geometry.dispose()});for(const mat of old.userData.materials||[])mat.dispose();}root.traverse(m=>{if(m.isMesh&&m.userData.lootOriginal){m.material=m.userData.lootOriginal.material;m.visible=m.userData.lootOriginal.visible;}});}
 const g=new T.Group();g.name='Loot_hat_details';node.updateWorldMatrix(true,true);
 const meshes=[];node.traverse(n=>{if(n.isMesh)meshes.push(n)});
 const cloth=new T.MeshStandardMaterial({color:base||hat[3],flatShading:true}),ink=new T.MeshStandardMaterial({color:trim||hat[4],flatShading:true});
 g.userData.materials=[cloth,ink];const brimmed=hat[2]!=='Hood';
 for(const m of meshes){m.userData.lootOriginal??={material:m.material,visible:m.visible};const originalMat=[m.material].flat().map(x=>x?.name||'').join(' ');const decoration=/band|trim|border|gem|jewel|buckle|ornament|badge/i.test(m.name)||(/gold|trim|crystal/i.test(originalMat)&&!/brim|crown|body|fabric/i.test(m.name));m.visible=!(brimmed&&decoration&&!/brim|crown|body|fabric/i.test(m.name));m.material=!brimmed&&/trim|border/i.test(m.name)?ink:cloth;}
 const crown=meshes.filter(m=>m.visible&&!/brim|visor|underside/i.test(m.name));
 const shell=hat[2]==='Pointed'?meshes.filter(m=>m.name==='Bent_crown'):crown;
 const sampleMeshes=shell.length?shell:meshes.filter(m=>m.visible);
 const bounds=new T.Box3();for(const m of sampleMeshes){m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])bounds.expandByPoint(node.worldToLocal(m.localToWorld(new T.Vector3(x,y,z))))}
 const ray=new T.Raycaster(),v=(x,y,z)=>new T.Vector3(x,y,z);
 function cast(origin,dir,offset=.006){const world=node.localToWorld(origin.clone());ray.set(world,node.localToWorld(origin.clone().add(dir)).sub(world).normalize());const hit=ray.intersectObjects(sampleMeshes,false)[0];return hit?node.worldToLocal(hit.point.clone()).addScaledVector(dir,-offset):null}
 function surface(a,y,offset=.006){const bend=hat[2]==='Pointed'?Math.max(0,y-.10)*-.85:0;return cast(v(Math.sin(a)*2,y,Math.cos(a)*2+bend),v(-Math.sin(a),0,-Math.cos(a)),offset)}
 function front(x,y,offset=.009){return cast(v(x,y,2),v(0,0,-1),offset)}
 function ribbon(rows){const verts=[];for(let i=1;i<rows.length;i++){const [a,b]=rows[i-1],[d,e]=rows[i];if(a&&b&&d&&e)verts.push(...a.toArray(),...b.toArray(),...d.toArray(),...b.toArray(),...e.toArray(),...d.toArray())}if(!verts.length)return;const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();g.add(new T.Mesh(geo,ink));}
 ink.side=T.DoubleSide;
 function tube(points,r=.012){const p=points;if(p.length<2)return;for(let i=1;i<p.length;i++){if(!p[i]||!p[i-1])continue;const d=p[i].clone().sub(p[i-1]);if(d.length()<.001)continue;const m=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),6),ink);m.position.copy(p[i]).add(p[i-1]).multiplyScalar(.5);m.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());g.add(m)}}
 function line(points,r){tube(points.map(([a,y])=>surface(a,y)),r)}
 function ball(p,r){const m=new T.Mesh(new T.IcosahedronGeometry(r,1),ink);m.position.copy(p);g.add(m)}
 const lo=bounds.min.y,hi=bounds.max.y,h=hi-lo,Y=t=>lo+t*h;
 if(id==='calmWatersHat'){
  const pts=Array.from({length:65},(_,i)=>{const t=i/64,a=-.75+t*Math.PI*3.4,r=1-.88*t;return front(-.012+Math.cos(a)*.142*r,.225+Math.sin(a)*.13*r,.014)});
  tube(pts,.020);ball(v(-.097,.266,-.594),.078);
 }
 if(id==='flamingHat'){
  // Filled, tapered tongues that follow the actual crown, rather than wire outlines.
  for(let i=0;i<10;i++){const a=i*Math.PI/5,tall=i%2===0,top=tall?.295:.20;const rows=[];for(let k=0;k<=24;k++){const t=k/24,y=.045+(top-.045)*t,mid=a+.15*Math.sin(t*Math.PI*1.4)+.12*t,w=.32*Math.pow(1-t,.85)*(1-.26*Math.sin(t*Math.PI*2));rows.push([surface(mid-w,y,.014),surface(mid+w,y,.014)])}ribbon(rows);}
 }
 if(id==='blessingsHat'){
  // One raised leaf outline with a central vein, centered on the front.
  const leaf=Array.from({length:65},(_,i)=>{const a=i*Math.PI/32;const y=.215+.125*Math.cos(a);const x=-.01+.112*Math.sin(a)*Math.pow(Math.abs(Math.sin(a)),.42);return front(x,y,.015)});tube(leaf,.012);
  tube(Array.from({length:20},(_,i)=>front(-.01,.085+i*.013,.016)),.009);
 }
 if(id==='stoneCap'){
  const n=12;for(let j=0;j<6;j++){const bottom=.015+j*.16,top=Math.min(.985,bottom+.16);if(j>0)line(Array.from({length:97},(_,i)=>[i*Math.PI/48,Y(bottom+.004*Math.sin(i*.9))]),.009);for(let i=0;i<n;i++){const a=(i+(j%2)*.5)*Math.PI*2/n;line(Array.from({length:9},(_,k)=>[a+.013*Math.sin(k*1.1),Y(bottom+(top-bottom)*k/8)]),.008)}}
 }
 if(id==='iglooHat'){const n=10;for(let j=1;j<4;j++){let t=.15+j*.18;line(Array.from({length:81},(_,i)=>[i*Math.PI/40,Y(t)]),.012);for(let i=0;i<n;i++){const a=(i+(j%2)*.5)*Math.PI*2/n;line([[a,Y(t-.18)],[a+.06,Y(t-.09)],[a,Y(t)]],.012)}}}
 if(id==='voltHat'){for(let j=0;j<2;j++)for(let i=0;i<10;i++){const a=(i+j*.5)*Math.PI/5,t=.29+j*.38;line([[a+.10,Y(t+.13)],[a-.12,Y(t)],[a+.12,Y(t)],[a-.10,Y(t-.13)]],.018)}}
 if(id==='turbineHat'){
  for(let j=0;j<3;j++)line(Array.from({length:80},(_,i)=>[i/79*Math.PI*2+j*2.1,.045+i/79*.30]),.012);
  const tip=v(-.097,.266,-.594),axis=v(-.01,-.13,-.025).normalize();
  const rotor=new T.Group();rotor.position.copy(tip).addScaledVector(axis,.065);rotor.quaternion.setFromUnitVectors(v(0,0,1),axis);g.add(rotor);
  const hub=new T.Mesh(new T.IcosahedronGeometry(.045,1),ink);rotor.add(hub);
  const stem=new T.Mesh(new T.CylinderGeometry(.022,.028,.10,8),ink);stem.position.copy(tip).addScaledVector(axis,.04);stem.quaternion.setFromUnitVectors(v(0,1,0),axis);g.add(stem);
  for(let i=0;i<4;i++){const shape=new T.Shape();shape.moveTo(.025,-.012);shape.lineTo(.09,-.035);shape.lineTo(.205,-.042);shape.lineTo(.23,.015);shape.lineTo(.105,.055);shape.lineTo(.025,.018);shape.closePath();const blade=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.018,bevelEnabled:false}),ink);blade.rotation.z=i*Math.PI/2;rotor.add(blade);}
 }
 if(id==='darkHood'){const p=surface(Math.PI,Y(.53));if(p){const skull=new T.Mesh(new T.SphereGeometry(.105,10,7),ink);skull.scale.set(1,1.05,.37);skull.position.copy(p);g.add(skull);const jaw=new T.Mesh(new T.BoxGeometry(.12,.065,.045),ink);jaw.position.copy(p).add(v(0,-.095,0));g.add(jaw);for(const x of [-.038,.038]){const eye=new T.Mesh(new T.SphereGeometry(.024,8,6),cloth);eye.position.copy(p).add(v(x,.015,-.037));g.add(eye)}for(const x of [-.035,0,.035]){const tooth=new T.Mesh(new T.BoxGeometry(.009,.032,.01),cloth);tooth.position.copy(p).add(v(x,-.10,-.027));g.add(tooth)}}}
 node.add(g);
}