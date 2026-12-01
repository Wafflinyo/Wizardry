// Raised, recolorable details on the shared Wizardry headwear meshes.
export const HATS=[
['calmWatersHat','Calm Waters Hat','Pointed','#234c91','#87d9ee'],['flamingHat','Flaming Hat','Pointed','#58302a','#ff8b39'],['blessingsHat','Blessings Hat','Pointed','#355a36','#a8d17c'],['stoneCap','Stone Cap','Top','#77777e','#34363e'],['voltHat','Volt Hat','Top','#4e357e','#ffd84b'],['turbineHat','Turbine Hat','Pointed','#367c85','#d3f6ed'],['iglooHat','Igloo Hat','Hood','#8ecae9','#e2f6ff'],['darkHood','Dark Hood','Hood','#332940','#a88dbd']];
export function applyLootHat(T,scene,id,base,trim){
 const hat=HATS.find(h=>h[0]===id);if(!hat)return;
 const node=scene.getObjectByName({Pointed:'Hat_attachment',Top:'Hat_Top',Hood:'Hat_Hood'}[hat[2]]);if(!node)return;
 scene.traverse(n=>{const old=n.getObjectByName?.('Loot_hat_details');if(old?.parent===n)n.remove(old)});
 const g=new T.Group();g.name='Loot_hat_details';node.updateWorldMatrix(true,true);
 const meshes=[];node.traverse(n=>{if(n.isMesh)meshes.push(n)});
 const cloth=new T.MeshStandardMaterial({color:base||hat[3],flatShading:true}),ink=new T.MeshStandardMaterial({color:trim||hat[4],flatShading:true});
 for(const m of meshes)m.material=/trim|band|border/i.test(m.name)?ink:cloth;
 const bounds=new T.Box3();for(const m of meshes){m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])bounds.expandByPoint(node.worldToLocal(m.localToWorld(new T.Vector3(x,y,z))))}
 const ray=new T.Raycaster(),v=(x,y,z)=>new T.Vector3(x,y,z);
 function surface(a,y){const origin=v(Math.sin(a)*2,y,Math.cos(a)*2),dir=v(-Math.sin(a),0,-Math.cos(a));const world=node.localToWorld(origin.clone());ray.set(world,node.localToWorld(origin.add(dir)).sub(world).normalize());const hit=ray.intersectObjects(meshes,false)[0];return hit?node.worldToLocal(hit.point.clone()).addScaledVector(dir,-.012):null}
 function tube(points,r=.012){const p=points.filter(Boolean);if(p.length<2)return;for(let i=1;i<p.length;i++){const d=p[i].clone().sub(p[i-1]);if(d.length()<.001)continue;const m=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),6),ink);m.position.copy(p[i]).add(p[i-1]).multiplyScalar(.5);m.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());g.add(m)}}
 function line(points,r){tube(points.map(([a,y])=>surface(a,y)),r)}
 function ball(p,r){const m=new T.Mesh(new T.IcosahedronGeometry(r,1),ink);m.position.copy(p);g.add(m)}
 const lo=bounds.min.y,hi=bounds.max.y,h=hi-lo,Y=t=>lo+t*h;
 if(id==='calmWatersHat'){line(Array.from({length:48},(_,i)=>{const t=i/47,a=t*Math.PI*3.5,r=.48*(1-t);return [Math.cos(a)*r,Y(.30+Math.sin(a)*r*.38)]}),.018);ball(v(-.097,.266,-.594),.075)}
 if(id==='flamingHat'){for(let i=0;i<12;i++){const a=i*Math.PI/6;line([[a-.2,Y(.12)],[a-.25,Y(.28)],[a+.04,Y(.53)],[a+.10,Y(.34)],[a+.24,Y(.42)],[a+.27,Y(.12)]],.016)}}
 if(id==='blessingsHat'){for(let i=0;i<8;i++){const a=i*Math.PI/4;line([[a,Y(.10)],[a+.12,Y(.25)],[a-.12,Y(.40)],[a,Y(.63)]],.013);for(let j=0;j<3;j++){const t=.18+j*.12;line([[a,Y(t)],[a+.30,Y(t+.09)],[a+.12,Y(t+.10)],[a,Y(t)]],.009);line([[a,Y(t)],[a-.30,Y(t+.09)],[a-.12,Y(t+.10)],[a,Y(t)]],.009)}}}
 if(id==='stoneCap'||id==='iglooHat'){const n=id==='stoneCap'?12:10;for(let j=1;j<4;j++){let t=.15+j*.18;line(Array.from({length:81},(_,i)=>[i*Math.PI/40,Y(t+(id==='stoneCap'?.016*Math.sin(i*1.8):0))]),.012);for(let i=0;i<n;i++){const a=(i+(j%2)*.5)*Math.PI*2/n;line([[a,Y(t-.18)],[a+.06,Y(t-.09)],[a,Y(t)]],.012)}}}
 if(id==='voltHat'){for(let j=0;j<2;j++)for(let i=0;i<10;i++){const a=(i+j*.5)*Math.PI/5,t=.27+j*.35;line([[a+.10,Y(t+.13)],[a-.12,Y(t)],[a+.12,Y(t)],[a-.10,Y(t-.13)]],.021)}}
 if(id==='turbineHat'){for(let j=0;j<3;j++)line(Array.from({length:55},(_,i)=>[i/54*Math.PI*2+j*2.1,Y(.12+i/54*.65)]),.016);const p=v(-.065,.49,-.39);ball(p,.045);for(let i=0;i<4;i++){const a=i*Math.PI/2,m=new T.Mesh(new T.BoxGeometry(.22,.025,.075),ink);m.position.copy(p).add(v(Math.cos(a)*.13,0,Math.sin(a)*.13));m.rotation.y=-a+.25;g.add(m)}}
 if(id==='darkHood'){const p=surface(Math.PI,Y(.53));if(p){const skull=new T.Mesh(new T.SphereGeometry(.105,10,7),ink);skull.scale.set(1,1.05,.37);skull.position.copy(p);g.add(skull);const jaw=new T.Mesh(new T.BoxGeometry(.12,.065,.045),ink);jaw.position.copy(p).add(v(0,-.095,0));g.add(jaw);for(const x of [-.038,.038]){const eye=new T.Mesh(new T.SphereGeometry(.024,8,6),cloth);eye.position.copy(p).add(v(x,.015,-.037));g.add(eye)}for(const x of [-.035,0,.035]){const tooth=new T.Mesh(new T.BoxGeometry(.009,.032,.01),cloth);tooth.position.copy(p).add(v(x,-.10,-.027));g.add(tooth)}}}
 node.add(g);
}