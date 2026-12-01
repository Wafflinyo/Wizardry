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
 for(const m of meshes){m.userData.lootOriginal??={material:m.material,visible:m.visible};const originalMat=[m.material].flat().map(x=>x?.name||'').join(' ');const decoration=/band|trim|border|gem|jewel|buckle|ornament|badge/i.test(m.name)||(/gold|trim|crystal/i.test(originalMat)&&!/brim|crown|body|fabric/i.test(m.name));m.visible=hat[2]==='Pointed'?/^(Bent_crown|Wide_pointed_hat_brim)$/.test(m.name):!(brimmed&&decoration&&!/brim|crown|body|fabric/i.test(m.name));m.material=!brimmed&&/trim|border/i.test(m.name)?ink:cloth;}
 const crown=meshes.filter(m=>m.visible&&!/brim|visor|underside/i.test(m.name));
 const shell=hat[2]==='Pointed'?meshes.filter(m=>m.name==='Bent_crown'):hat[2]==='Hood'?meshes.filter(m=>m.name==='Hood_fitted_shell'):crown;
 const sampleMeshes=shell.length?shell:meshes.filter(m=>m.visible);
 const bounds=new T.Box3();for(const m of sampleMeshes){m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])bounds.expandByPoint(node.worldToLocal(m.localToWorld(new T.Vector3(x,y,z))))}
 const ray=new T.Raycaster(),v=(x,y,z)=>new T.Vector3(x,y,z);
 function cast(origin,dir,offset=.006){const world=node.localToWorld(origin.clone());ray.set(world,node.localToWorld(origin.clone().add(dir)).sub(world).normalize());const hit=ray.intersectObjects(sampleMeshes,false)[0];return hit?node.worldToLocal(hit.point.clone()).addScaledVector(dir,-offset):null}
 function surface(a,y,offset=.006){const bend=hat[2]==='Pointed'?Math.max(0,y-.10)*-.85:hat[2]==='Hood'?-.08:0;return cast(v(Math.sin(a)*2,y,Math.cos(a)*2+bend),v(-Math.sin(a),0,-Math.cos(a)),offset)}
 function front(x,y,offset=.009){return cast(v(x,y,2),v(0,0,-1),offset)}
 function back(x,y,offset=.012){return cast(v(x,y,-2),v(0,0,1),offset)}
 function projectStroke(points,project,r=.009){const samples=[];for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.009));for(let j=0;j<n;j++)samples.push(project(a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n));}const last=points.at(-1);samples.push(project(...last));tube(samples,r);}
 function ribbon(rows){const verts=[];for(let i=1;i<rows.length;i++){const [a,b]=rows[i-1],[d,e]=rows[i];if(a&&b&&d&&e)verts.push(...a.toArray(),...b.toArray(),...d.toArray(),...b.toArray(),...e.toArray(),...d.toArray())}if(!verts.length)return;const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();g.add(new T.Mesh(geo,ink));}
 ink.side=T.DoubleSide;
 function tube(points,r=.012){const p=points;if(p.length<2)return;for(let i=1;i<p.length;i++){if(!p[i]||!p[i-1])continue;const d=p[i].clone().sub(p[i-1]);if(d.length()<.001||d.length()>.14)continue;const m=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),6),ink);m.position.copy(p[i]).add(p[i-1]).multiplyScalar(.5);m.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());g.add(m)}}
 function line(points,r){tube(points.map(([a,y])=>surface(a,y)),r)}
 function ball(p,r){const m=new T.Mesh(new T.IcosahedronGeometry(r,1),ink);m.position.copy(p);g.add(m)}
 const lo=bounds.min.y,hi=bounds.max.y,h=hi-lo,Y=t=>lo+t*h;
 if(id==='calmWatersHat'){
  const pts=Array.from({length:65},(_,i)=>{const t=i/64,a=-.75+t*Math.PI*3.4,r=1-.88*t;return front(-.012+Math.cos(a)*.142*r,.225+Math.sin(a)*.13*r,.014)});
  tube(pts,.020);ball(v(-.097,.266,-.594),.078);
  line(Array.from({length:145},(_,i)=>{const a=i*Math.PI/72;return [a,.082+.080*Math.pow((1-Math.cos(a))/2,2)+.014*Math.sin(6*a)]}),.012);
 }
 if(id==='flamingHat'){
  // Start above the brim and use a dense surface-conforming grid so the flames cannot cut through the crown.
  for(let i=0;i<10;i++){const a=i*Math.PI/5,tall=i%2===0,top=tall?.405:.315,rows=[];for(let k=0;k<=32;k++){const t=k/32,y=.048+.025*(1-Math.cos(a))/2+(top-.048-.025*(1-Math.cos(a))/2)*t,mid=a+.15*Math.sin(t*Math.PI*1.4)+.14*t,w=.29*Math.pow(1-t,.78)*(1-.20*Math.sin(t*Math.PI*2));rows.push(Array.from({length:9},(_,j)=>surface(mid-w+2*w*j/8,y,.018)))}for(let j=0;j<8;j++)ribbon(rows.map(row=>[row[j],row[j+1]]));}
 }
 if(id==='blessingsHat'){
  // Exact diagonal nature spell glyph from element-tracing-v45.js: outline, stem/midrib and two side veins.
  const paths=[[[21.9,2.1],[14.1,3.8],[7.9,7.8],[3.6,15.6],[5.4,20],[11.1,21.8],[19.5,16],[22.5,7.5],[21.9,2.1]],[[3.3,23],[9.3,16],[14,10],[21.4,3]],[[9.1,16],[8,10.1]],[[13.6,11.9],[18.5,12.4]]];
  for(const [i,stroke] of paths.entries())projectStroke(stroke.map(([x,y])=>[-.012+(x-12)*.0125,.225+(12-y)*.0125]),(x,y)=>front(x,y,.015),i===0?.012:.009);
  const tip=v(-.097,.266,-.594),axis=v(-.012,-.10,-.043).normalize(),bud=new T.Group();
  bud.position.copy(tip).addScaledVector(axis,.035);bud.quaternion.setFromUnitVectors(v(0,1,0),axis);g.add(bud);
  const stem=new T.Mesh(new T.CylinderGeometry(.017,.022,.052,7),ink);stem.position.y=-.014;bud.add(stem);
  const core=new T.Mesh(new T.IcosahedronGeometry(.045,1),ink);core.scale.set(.88,1.28,.88);core.position.y=.048;bud.add(core);
  for(let k=0;k<5;k++){const a=k*2*Math.PI/5,petal=new T.Mesh(new T.SphereGeometry(.034,6,4),ink);petal.scale.set(.64,1.55,.62);petal.position.set(Math.cos(a)*.030,.040,Math.sin(a)*.030);petal.quaternion.setFromUnitVectors(v(0,1,0),v(-Math.cos(a)*.35,1,-Math.sin(a)*.35).normalize());bud.add(petal);}
  for(let k=0;k<3;k++){const a=k*2*Math.PI/3,sepal=new T.Mesh(new T.ConeGeometry(.019,.063,4),cloth);sepal.position.set(Math.cos(a)*.026,.022,Math.sin(a)*.026);sepal.quaternion.setFromUnitVectors(v(0,1,0),v(Math.cos(a)*.65,1,Math.sin(a)*.65).normalize());bud.add(sepal);}
 }
 if(id==='stoneCap'){
  const n=12;for(let j=0;j<6;j++){const bottom=.015+j*.16,top=Math.min(.985,bottom+.16);if(j>0)line(Array.from({length:97},(_,i)=>[i*Math.PI/48,Y(bottom+.004*Math.sin(i*.9))]),.009);for(let i=0;i<n;i++){const a=(i+(j%2)*.5)*Math.PI*2/n;line(Array.from({length:9},(_,k)=>[a+.013*Math.sin(k*1.1),Y(bottom+(top-bottom)*k/8)]),.008)}}
 }
 // Hood seam patterns are clipped in model space around the rear emblem, not painted across it.
 const rearY=Y(.53);
 function hoodSeam(points,r,halfWidth,low,high){tube(points.map(([a,y])=>{const p=surface(a,y,.008);return p&&p.z<-.10&&Math.abs(p.x)<halfWidth&&p.y>low&&p.y<high?null:p}),r)}
 if(id==='iglooHat'){
  const low=Y(.035),high=Y(.985),count=6,n=12,half=.126;
  const clearLow=rearY-.119,clearHigh=rearY+.119;
  const start=.72,end=Math.PI*2-.72;
  for(let row=0;row<count;row++){const bottom=low+(high-low)*row/count,top=low+(high-low)*(row+1)/count;
   hoodSeam(Array.from({length:121},(_,i)=>[start+(end-start)*i/120,top]),.008,half,clearLow,clearHigh);
   for(let j=0;j<n;j++){const a=start+(end-start)*(j+(row%2)*.5)/n;if(a>end)continue;hoodSeam(Array.from({length:21},(_,i)=>[a,bottom+(top-bottom)*i/20]),.008,half,clearLow,clearHigh);}
  }
  // Continue the same brick courses through the previously omitted front sector.
  // Only accept hits on the outer forehead/crown, never the rear wall through the face opening.
  function frontCrown(a,y){const p=surface(a,y,.008);return p&&p.z>-.075&&p.y>.29?p:null}
  for(let row=0;row<count;row++){
   const bottom=low+(high-low)*row/count,top=low+(high-low)*(row+1)/count;
   tube(Array.from({length:51},(_,i)=>frontCrown(-start+2*start*i/50,top)),.008);
   const step=(end-start)/n;
   for(let j=-3;j<=3;j++){const a=start+step*(j+(row%2)*.5);if(a<=-start||a>=start)continue;
    tube(Array.from({length:25},(_,i)=>frontCrown(a,bottom+(top-bottom)*i/24)),.008);
   }
  }
  // Top-facing facets are nearly parallel to horizontal rays. Project a staggered brick cap
  // onto the front crown from above; confine it to the omitted wedge and above the brow.
  function topCrown(x,z){const p=cast(v(x,2,z),v(0,-1,0),.008);return p&&p.y>.345&&p.z>-.075&&Math.abs(Math.atan2(p.x,p.z+.08))<start-.025?p:null}
  const capRows=[-.045,.025,.095,.165];
  for(let row=0;row<capRows.length;row++){
   const z=capRows[row];
   tube(Array.from({length:51},(_,i)=>topCrown(-.20+.40*i/50,z)),.007);
   if(row===0)continue;
   for(const x of (row%2?[-.105,.035,.175]:[-.14,0,.14]))
    tube(Array.from({length:18},(_,i)=>topCrown(x,capRows[row-1]+(z-capRows[row-1])*i/17)),.007);
  }
  // Exact ice tracing glyph (element-tracing-v45.js), with eight rays and two forked ends.
  const paths=[[[12,1.5],[12,22.5]],[[1.5,12],[22.5,12]],[[4.6,4.6],[19.4,19.4]],[[19.4,4.6],[4.6,19.4]],[[8.5,4.7],[12,7.7],[15.5,4.7]],[[8.5,19.3],[12,16.3],[15.5,19.3]]];
  for(const stroke of paths)projectStroke(stroke.map(([x,y])=>[(12-x)*.0097,rearY+(12-y)*.0097]),(x,y)=>back(x,y,.016),.008);
 }
 if(id==='voltHat'){for(let j=0;j<2;j++)for(let i=0;i<10;i++){const a=(i+j*.5)*Math.PI/5,t=.29+j*.38;line([[a+.10,Y(t+.13)],[a-.12,Y(t)],[a+.12,Y(t)],[a-.10,Y(t-.13)]],.018)}}
 if(id==='turbineHat'){
  for(let j=0;j<3;j++){
  const y0=.078+j*.083;
  line(Array.from({length:100},(_,i)=>{const a=-2.12+4.24*i/99;return [a,y0+.047*(i/99)+.012*Math.sin(a*1.2)]}),.012);
 }
  const tip=v(-.097,.266,-.594),axis=v(-.01,-.13,-.025).normalize();
  const rotor=new T.Group();rotor.position.copy(tip).addScaledVector(axis,.065);rotor.quaternion.setFromUnitVectors(v(0,0,1),axis);g.add(rotor);
  const hub=new T.Mesh(new T.IcosahedronGeometry(.045,1),ink);rotor.add(hub);
  const stem=new T.Mesh(new T.CylinderGeometry(.022,.028,.10,8),ink);stem.position.copy(tip).addScaledVector(axis,.04);stem.quaternion.setFromUnitVectors(v(0,1,0),axis);g.add(stem);
  for(let i=0;i<4;i++){const shape=new T.Shape();shape.moveTo(.025,-.012);shape.lineTo(.09,-.035);shape.lineTo(.205,-.042);shape.lineTo(.23,.015);shape.lineTo(.105,.055);shape.lineTo(.025,.018);shape.closePath();const blade=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.018,bevelEnabled:false}),ink);blade.rotation.z=i*Math.PI/2;rotor.add(blade);}
 }
 if(id==='darkHood'){for(let row=0;row<5;row++){const t=.19+row*.155;hoodSeam(Array.from({length:141},(_,i)=>{const a=.75+(Math.PI*2-1.5)*i/140;return [a,Y(t)+.022*Math.cos(a)]}),.010,.135,rearY-.151,rearY+.12);}const p=surface(Math.PI,Y(.53));if(p){const skull=new T.Mesh(new T.SphereGeometry(.105,10,7),ink);skull.scale.set(1,1.05,.37);skull.position.copy(p);g.add(skull);const jaw=new T.Mesh(new T.BoxGeometry(.12,.065,.045),ink);jaw.position.copy(p).add(v(0,-.095,0));g.add(jaw);for(const x of [-.038,.038]){const eye=new T.Mesh(new T.SphereGeometry(.024,8,6),cloth);eye.position.copy(p).add(v(x,.015,-.037));g.add(eye)}for(const x of [-.035,0,.035]){const tooth=new T.Mesh(new T.BoxGeometry(.009,.032,.01),cloth);tooth.position.copy(p).add(v(x,-.10,-.027));g.add(tooth)}}}
 node.add(g);
}