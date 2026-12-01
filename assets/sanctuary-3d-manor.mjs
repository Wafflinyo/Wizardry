import * as T from 'three';
import {sceneClearer,insideField,fieldGrassMaterial,fieldProp} from './sanctuary-3d-field.mjs?v=0.355.248';
import {deadTree,forestGrass,forestDirtColor} from './sanctuary-3d-routes.mjs?v=0.355.174';
import {earthMaterial,FOREST_OFFSET} from './sanctuary-3d-road.mjs?v=0.355.173';
import {rock,batchStatic,lantern} from './sanctuary-3d-props.mjs?v=0.355.135';
import {createManorEnemy} from './manor-enemies.mjs?v=7';
import {configureWizardModel} from './wizard-3d-model.mjs?v=0.355.159';
import {FANA_LOOK,applyFanaModel} from './fana-3d.mjs?v=1';
export const MANOR_ZONES=['manorApproach','manorGround','manorSecond','manorThird'];
// Union connected rectangular carpets, including touching edges, and emit trim only along exposed edges.
export function carpetLayout(rugs,holes=[]){
 const groups=[],eps=1e-6;
 const connected=(a,b)=>{const x=Math.min(a.x2,b.x2)-Math.max(a.x1,b.x1),z=Math.min(a.z2,b.z2)-Math.max(a.z1,b.z1);return x>=-eps&&z>=-eps&&(x>eps||z>eps);};
 for(const r of rugs){const touching=groups.filter(g=>g.some(q=>connected(q,r)));const group=[r,...touching.flat()];for(const g of touching)groups.splice(groups.indexOf(g),1);groups.push(group);}
 const inside=(r,x,z)=>x>r.x1-eps&&x<r.x2+eps&&z>r.z1-eps&&z<r.z2+eps;
 return groups.map(group=>{
  const xs=[...new Set([...group,...holes].flatMap(r=>[r.x1,r.x2]))].sort((a,b)=>a-b),zs=[...new Set([...group,...holes].flatMap(r=>[r.z1,r.z2]))].sort((a,b)=>a-b);
  const occupied=(i,j)=>i>=0&&j>=0&&i<xs.length-1&&j<zs.length-1&&group.some(r=>inside(r,(xs[i]+xs[i+1])/2,(zs[j]+zs[j+1])/2))&&!holes.some(r=>inside(r,(xs[i]+xs[i+1])/2,(zs[j]+zs[j+1])/2));
  const surface=[],border=[];
  const rect=(list,x1,x2,z1,z2)=>{if(x2-x1>eps&&z2-z1>eps)list.push([x1,x2,z1,z2]);};
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
   if(!occupied(i,j))continue;const x1=xs[i],x2=xs[i+1],z1=zs[j],z2=zs[j+1],w=Math.min(.11,(x2-x1)/2),d=Math.min(.11,(z2-z1)/2);
   const left=!occupied(i-1,j),right=!occupied(i+1,j),front=!occupied(i,j-1),back=!occupied(i,j+1);
   rect(surface,x1,x2,z1,z2);
   if(left)rect(border,x1,x1+w,z1,z2);if(right)rect(border,x2-w,x2,z1,z2);
   if(front)rect(border,x1+(left?w:0),x2-(right?w:0),z1,z1+d);
   if(back)rect(border,x1+(left?w:0),x2-(right?w:0),z2-d,z2);
   // Bridge the inner corner of an L-shaped or T-shaped carpet outline.
   if(!left&&!front&&!occupied(i-1,j-1))rect(border,x1,x1+w,z1,z1+d);
   if(!right&&!front&&!occupied(i+1,j-1))rect(border,x2-w,x2,z1,z1+d);
   if(!left&&!back&&!occupied(i-1,j+1))rect(border,x1,x1+w,z2-d,z2);
   if(!right&&!back&&!occupied(i+1,j+1))rect(border,x2-w,x2,z2-d,z2);
  }
  return {color:group[group.length-1].color,surface,border};
 });
}
export function buildManor(asset,id,storageKey='wizardry.manor.test'){
 const root=new T.Group(),actors=new T.Group(),decor=new T.Group();root.add(decor,actors);
 const exterior=id==='manorApproach',ground=id==='manorGround',second=id==='manorSecond',third=id==='manorThird';
 const colliders=[],points=[],rogues=[],loot=[],flames=[],fires=[],materials=new Map(),uniforms={center:{value:new T.Vector2()},fade:{value:0}};
 const bounds=exterior?{x:19,z:24}:third?{x:9.8,z:13.8}:{x:23.8,z:13.8},spawn=exterior?[0,22]:ground?[0,12]:second?[0,-7]:[0,8];
 const mat=(c,e=0,i=0)=>{const k=c+','+e+','+i;if(!materials.has(k))materials.set(k,new T.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:i,flatShading:true,roughness:.87,side:T.DoubleSide}));return materials.get(k)};
 function mesh(p,g,c,x,y,z,e=0,i=0){const m=new T.Mesh(g,mat(c,e,i));m.position.set(x,y,z);p.add(m);return m}
 function b(w,h,d,x,y,z,c,block=false,p=decor){const m=mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z);if(y>0.2){m.userData.fieldProp=true;m.userData.fieldX=x;m.userData.fieldZ=z;}if(block)colliders.push({x,z,w:w/2,d:d/2});return m}
 function cyl(r1,r2,h,x,y,z,c,p=decor,n=10){return mesh(p,new T.CylinderGeometry(r1,r2,h,n),c,x,y,z)}
 function rod(p,a,q,r,c){const A=new T.Vector3(...a),B=new T.Vector3(...q),v=B.clone().sub(A),o=mesh(p,new T.CylinderGeometry(r,r*.75,v.length(),5),c,0,0,0);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
 let seed=974;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const ladderOpening={x1:-.94,x2:.94,z1:10.35,z2:12.35};
 const stairOpenings=second?[-3.85,3.85].map(x=>({x1:x-1.47,x2:x+1.47,z1:-8.45,z2:-.95})):third?[ladderOpening]:[];
 const overStairVoid=(x,z,margin=.22)=>stairOpenings.some(o=>x>o.x1-margin&&x<o.x2+margin&&z>o.z1-margin&&z<o.z2+margin);
 const clear=(x,z)=>!overStairVoid(x,z)&&Math.abs(x)<bounds.x-.35&&Math.abs(z)<bounds.z-.35&&!colliders.some(c=>Math.abs(x-c.x)<c.w+.32&&Math.abs(z-c.z)<c.d+.32);
 const flameMaterials=[mat(0xbf2913,0xe52b08,.85),mat(0xff671c,0xff4c09,1.2),mat(0xffb333,0xff980b,1.55),mat(0xffe7a5,0xffbd36,1.45)];
 function flameShape(w,h,lean,phase){const verts=[],idx=[],rings=[[0,.48],[.17,1],[.43,.72],[.69,.44],[.9,.18],[1,.012]],sides=7;
  for(let j=0;j<rings.length;j++){const [v,r]=rings[j];for(let i=0;i<sides;i++){const a=i*2*Math.PI/sides;const q=r*(1+.16*Math.sin(a*3+phase+j*1.4));verts.push(Math.cos(a)*w*q+lean*v*v,h*v,Math.sin(a)*w*q*.82);}}
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<sides;i++){const a=j*sides+i,b=j*sides+(i+1)%sides,d=a+sides,e=b+sides;idx.push(a,b,d,b,e,d)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();return g;
 }
 function makeFlame(p,x,y,z,scale=1,phase=0){const root=new T.Group();root.userData.fieldProp=true;root.position.set(x,y,z);root.scale.setScalar(scale);p.add(root);const tongue=new T.Group();root.add(tongue);
  for(const [i,w,h,dx,dz,lean] of [[0,.24,.87,0,0,-.07],[1,.19,.73,.015,.013,.09],[2,.125,.5,-.026,.025,-.06],[3,.063,.29,.01,.04,.035],[1,.087,.54,.17,-.025,.17],[2,.067,.43,-.15,-.02,-.13]]){const o=new T.Mesh(flameShape(w,h,lean,phase+i),flameMaterials[i]);o.position.set(dx,0,dz);tongue.add(o);}
  flames.push(tongue);return root;
 }
 const lamp=(x,y,z,p=decor)=>makeFlame(p,x,y,z,.70,flames.length*.7);
 function tree(x,z,s,burning,index){
  const holder=fieldProp(decor,x,z),g=deadTree(holder,x,z,s,index+1800);batchStatic(g);
  if(burning){
   // Fire wraps the existing trunk and branches, leaving the original tree silhouette.
   const fire=new T.Group();g.add(fire);
   for(let i=0;i<7;i++){
    const angle=i*2.399,y=.18+(i%4)*.78,rad=.18+(i%3)*.08;
    const f=makeFlame(fire,Math.cos(angle)*rad,y,Math.sin(angle)*rad,1.05+(i%3)*.16,index+i);
    f.rotation.z=Math.sin(angle)*.32;f.rotation.y=angle;
   }
   // Small drifting dark smoke wisps above each burning trunk.
   const smoke=new T.Group();fire.add(smoke);for(let i=0;i<5;i++){const o=mesh(smoke,new T.IcosahedronGeometry(.22,0),0x53413c,0,0,0);o.material= new T.MeshStandardMaterial({color:0x514342,transparent:true,opacity:.19,depthWrite:false,flatShading:true});}
   fires.push({smoke,index});
   const embers=new Float32Array(24*3),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(embers,3));const sparks=new T.Points(geo,new T.PointsMaterial({color:0xffb54b,size:.085,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending}));sparks.frustumCulled=false;fire.add(sparks);fires.push({geo,index});
   const glow=new T.Mesh(new T.CircleGeometry(1.15,16),new T.MeshBasicMaterial({color:0xd24d16,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}));glow.rotation.x=-Math.PI/2;glow.position.y=.022;holder.add(glow);glow.position.x=x;glow.position.z=z;
  }
  colliders.push({x,z,w:.44*s,d:.44*s});
 }
 function arch(x,y,z,w,h,c){b(.23,h,.30,x-w/2,y+h/2,z,c);b(.23,h,.30,x+w/2,y+h/2,z,c);for(let i=0;i<9;i++){const a=i*Math.PI/8;const o=b(w*.23,.32,.32,x+Math.cos(a)*w/2,y+h+Math.sin(a)*w/2,z,c);o.rotation.z=a+Math.PI/2;}}
 if(exterior){
  // Same world-space palette, grain texture and grass shader as Route II.
  const world=(x,z)=>[-80.05+x,-45.35+z];
  const roadDistance=(x,z)=>Math.abs(x)- (2.75+.12*Math.sin((z-51.8)*.24))+.045*Math.sin(x*3.7+z*2.6)+.035*Math.cos(x*5.3-z*3.8);
  const groundColor=(x,z)=>{const [wx,wz]=world(x,z);return forestGrass(wx,wz,1)};
  const dirtColor=(x,z)=>{const [wx,wz]=world(x,z);return forestDirtColor(wx,wz,roadDistance(x,z),1,groundColor(x,z))};
  const terrain=new T.PlaneGeometry(86,96,172,192);terrain.rotateX(-Math.PI/2);terrain.translate(0,0,0);const p=terrain.getAttribute('position'),colors=[];
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),col=groundColor(x,z);colors.push(col.r,col.g,col.b)}
  terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));root.add(new T.Mesh(terrain,earthMaterial(terrain,(x,z)=>{const [wx,wz]=world(x,z);return [wx,wz+FOREST_OFFSET]})));
  const road=new T.PlaneGeometry(6.9,62,28,248);road.rotateX(-Math.PI/2);road.translate(0,.059,20);const rp=road.getAttribute('position'),rc=[];for(let i=0;i<rp.count;i++){const col=dirtColor(rp.getX(i),rp.getZ(i));rc.push(col.r,col.g,col.b)}road.setAttribute('color',new T.Float32BufferAttribute(rc,3));root.add(new T.Mesh(road,earthMaterial(road,(x,z)=>{const [wx,wz]=world(x,z);return [wx,wz+FOREST_OFFSET]},true)));
  const blades=[],bladeColors=[];
  for(let i=0;i<6200;i++){const x=(rand()-.5)*75,z=(rand()-.5)*80;if(roadDistance(x,z)<.1||z<-8&&z>-25&&Math.abs(x)<13||rand()<.7)continue;
   const n=3+Math.floor(rand()*4),col=new T.Color([0x4b7750,0x628953,0x375f4b,0x74985c,0x517e60][Math.floor(rand()*5)]).lerp(new T.Color(0x62574b),.9);
   for(let j=0;j<n;j++){const a=rand()*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a),h=.1+rand()*.26,w=.035+rand()*.035,bx=x+(rand()-.5)*.2,bz=z+(rand()-.5)*.2;blades.push(bx-dz*w,.014,bz+dx*w,bx+dz*w,.014,bz-dx*w,bx+dx*h*.3,h,bz+dz*h*.3);for(let k=0;k<3;k++)bladeColors.push(col.r,col.g,col.b)}
  }
  const grass=new T.BufferGeometry();grass.setAttribute('position',new T.Float32BufferAttribute(blades,3));grass.setAttribute('color',new T.Float32BufferAttribute(bladeColors,3));grass.computeVertexNormals();root.add(new T.Mesh(grass,fieldGrassMaterial(uniforms)));
  const trunks=[],stones=new T.Group();decor.add(stones);
  // Keep the full entrance lane and the roaming golem clearings open.
  const occupied=(x,z)=>Math.abs(x)<4.3||z<-6.5&&z>-26&&Math.abs(x)<14||[[-2.5,16],[3.2,7],[-3.5,-2]].some(([a,b])=>Math.hypot(x-a,z-b)<2.5);
  for(let i=0;i<220;i++){const x=(rand()-.5)*73,z=(rand()-.5)*78;if(occupied(x,z)||trunks.some(([a,b])=>Math.hypot(x-a,z-b)<3.3))continue;const s=.85+rand()*.7;trunks.push([x,z]);tree(x,z,s,Math.abs(x)<16&&z>-7&&z<23&&i%4===0,i);}
  // Guarantee a few visible fires on both sides of the approach, without blocking it.
  for(const [i,[x,z]] of [[-5.9,14],[6.3,6],[-6.1,-3]].entries()){if(!trunks.some(([a,b])=>Math.hypot(x-a,z-b)<2.4))tree(x,z,1.1,true,250+i);}
  for(let i=0;i<260;i++){const x=(rand()-.5)*69,z=(rand()-.5)*70;if(occupied(x,z))continue;const size=.12+rand()*.32;rock(stones,x,z,size);if(size>.32&&Math.abs(x)<19&&Math.abs(z)<24)colliders.push({x,z,w:size*.85,d:size*.8});}
  for(let i=0;i<240;i++){const z=-8+rand()*42,x=(rand()-.5)*5.0;const m=mesh(stones,new T.DodecahedronGeometry(.035+rand()*.065,0),[0x9b8c72,0x716d60,0xb1a084,0x826b4d][i%4],x,.086,z);m.scale.set(1.4,.38,.9);m.rotation.y=rand()*6.28;}
  batchStatic(stones);
  for(const [x,z] of [[-3.7,18],[3.7,10],[-3.7,2],[3.7,-5]]){lantern(fieldProp(root,x,z),x,z);colliders.push({x,z,w:.43,d:.43});}
  // Three readable storeys, masonry courses, tall windows, mansard roof and towers.
  b(22,12.3,12,0,6.15,-16,0x665653);colliders.push({x:-6.45,z:-16,w:4.55,d:6},{x:6.45,z:-16,w:4.55,d:6},{x:0,z:-17,w:1.9,d:5});for(let floor=0;floor<3;floor++){const y=1.8+floor*4; b(22.6,.22,12.6,0,floor*4+.18,-16,0x9a8170);for(const x of [-8,-4,4,8]){b(1.6,2.35,.13,x,y,-9.93,0x28282c);arch(x,y-.9,-9.8,1.6,1.7,0x9c8066);b(.10,2.3,.18,x,y,-9.73,0x866953);b(1.55,.11,.18,x,y,-9.73,0x866953);b(1.38,1.7,.07,x,y-.05,-9.69,floor===2?0x884a2c:0x564b49);}
   for(let i=0;i<27;i++)b(.72,.16,.10,-10.5+i*.8,floor*4+.62+(i%3)*.48,-9.94,0x75635c);
  }
  for(const sign of [-1,1]){b(3.9,13.1,4.5,sign*10,6.55,-10.4,0x574945);const roof=mesh(decor,new T.ConeGeometry(3.15,4.5,4),0x322b36,sign*10,15.1,-10.4);roof.rotation.y=Math.PI/4;for(let j=0;j<3;j++){b(1,1.7,.13,sign*10,2+j*4,-8.08,0x403038);}}
  const roof=mesh(decor,new T.CylinderGeometry(5,12.5,3.5,4),0x332b34,0,13.85,-16);roof.rotation.y=Math.PI/4;roof.scale.z=.64;
  b(3.2,3.1,.22,0,1.55,-9.79,0x35272b);arch(0,0,-9.55,3.3,2.35,0xa28b72);b(.14,3,.28,0,1.5,-9.45,0x795b42);for(const x of [-2.6,2.6]){b(.33,1.0,.45,x,1.7,-9.5,0x725a43);lamp(x,2.2,-9.2);}
  for(let i=0;i<4;i++)b(4.9,.12,1.1,0,.06,-8.7+i*.7,0x8b8174);
  points.push({id:'manorGround',label:'Enter Fana’s Manor',x:0,z:-8.15,r:2.2,door:true},{id:'manorRoadReturn',label:'Return to Withered Woods',x:0,z:23,r:1.5,door:true});
 }else{
  // Roofless, cutaway interiors let the overhead camera see into each actual room.
  const half=third?10:24;
  // Mahogany boards are instanced and cut to the true stair openings, not painted over a solid slab.
  const floor=new T.Group();floor.name='MahoganyPlankFloor';floor.userData.fieldGround=true;decor.add(floor);
  const boardTextureCanvas=document.createElement('canvas');boardTextureCanvas.width=256;boardTextureCanvas.height=64;
  const grain=boardTextureCanvas.getContext('2d');grain.fillStyle='#e8d7ca';grain.fillRect(0,0,256,64);
  for(let i=0;i<52;i++){const z=rand()*64;grain.strokeStyle=i%3===0?'rgba(67,23,15,.16)':'rgba(255,222,190,.13)';grain.lineWidth=.4+rand()*1.15;grain.beginPath();grain.moveTo(0,z);grain.bezierCurveTo(80,z+rand()*5-2.5,170,z+rand()*4-2,256,z+rand()*3-1.5);grain.stroke();}
  const grainTexture=new T.CanvasTexture(boardTextureCanvas);grainTexture.colorSpace=T.SRGBColorSpace;
  const boardMat=new T.MeshStandardMaterial({color:0xffffff,map:grainTexture,roughness:.73,metalness:0,flatShading:true});
  const palette=[0x77372a,0x84402f,0x6e3025,0x934837,0x7d392b,0x884332,0x713327];
  const xMin=-half-.5,xMax=half+.5,zMin=-14.5,zMax=14.5;
  const split=(lo,hi,holes)=>{let segments=[[lo,hi]];for(const [l,h] of holes){segments=segments.flatMap(([a,b])=>h<=a||l>=b?[[a,b]]:[[a,Math.max(a,l)],[Math.min(b,h),b]].filter(([x,y])=>y-x>.001));}return segments;};
  const cuts=[zMin,zMax,...stairOpenings.flatMap(o=>[o.z1,o.z2])].sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;i++){const z1=cuts[i-1],z2=cuts[i],mid=(z1+z2)/2;for(const [l,h] of split(xMin,xMax,stairOpenings.filter(o=>mid>o.z1&&mid<o.z2).map(o=>[o.x1,o.x2]))){b(h-l,.16,z2-z1,(l+h)/2,-.09,mid,0x49231b,false,floor);}}
  // Align seams across rooms; stagger end joints in each row. Split rows at the opening's edges.
  const rows=[zMin,zMax,...stairOpenings.flatMap(o=>[o.z1,o.z2])];for(let z=zMin+.53;z<zMax;z+=.53)rows.push(z);rows.sort((a,b)=>a-b);
  const boards=[];for(let i=1;i<rows.length;i++){const z1=rows[i-1],z2=rows[i],mid=(z1+z2)/2;if(z2-z1<.004)continue;const offset=(Math.floor((mid-zMin)/.53)%3)*1.13,holes=stairOpenings.filter(o=>mid>o.z1&&mid<o.z2).map(o=>[o.x1,o.x2]);
   for(let x=xMin-3.4+offset;x<xMax;x+=3.4){for(const [l,h] of split(Math.max(x,xMin),Math.min(x+3.4,xMax),holes)){if(h-l<.016)continue;boards.push({x:(l+h)/2,z:mid,w:h-l-.014,d:Math.max(.003,z2-z1-.012),color:palette[Math.floor(rand()*palette.length)]});}}
  }
  const planks=new T.InstancedMesh(new T.BoxGeometry(1,.028,1),boardMat,boards.length),matrix=new T.Matrix4(),q=new T.Quaternion(),scale=new T.Vector3();
  planks.name='StaggeredMahoganyBoards';boards.forEach((o,i)=>{planks.setMatrixAt(i,matrix.compose(new T.Vector3(o.x,.006,o.z),q,scale.set(o.w,1,o.d)));planks.setColorAt(i,new T.Color(o.color));});planks.instanceMatrix.needsUpdate=true;planks.instanceColor.needsUpdate=true;planks.userData.ownedTexture=grainTexture;floor.add(planks);root.userData.mahoganyMaterial=boardMat;
  const rugs=[];
  function rug(x,z,w,d,col=0x67313a){rugs.push({x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2,color:col});}
  function buildCarpets(){
   const carpet=new T.Group();carpet.name='SeamlessManorCarpets';carpet.userData.fieldGround=true;decor.add(carpet);
   function surface(rectangles,y,color,name){if(!rectangles.length)return;const vertices=[];for(const [x1,x2,z1,z2] of rectangles)vertices.push(x1,y,z1,x1,y,z2,x2,y,z2,x1,y,z1,x2,y,z2,x2,y,z1);const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();const m=new T.Mesh(geo,mat(color));m.name=name;carpet.add(m);}
   for(const g of carpetLayout(rugs,stairOpenings)){surface(g.surface,.038,g.color,'ContinuousCarpet');surface(g.border,.044,0xa1804d,'PerimeterGoldTrim');}
  }
  function wall(x,z,w,d,h=1.55){b(w,h,d,x,h/2,z,0x493b43,true);b(w+.04,.13,d+.04,x,h+.035,z,0x8a6a53);b(w+.04,.19,d+.04,x,.12,z,0x755b4d);}
  function wallX(x,z1,z2,doors=[]){let cur=z1;for(const [a,b] of doors){if(a>cur)wall(x,(cur+a)/2,.28,a-cur);cur=b}if(cur<z2)wall(x,(cur+z2)/2,.28,z2-cur);}
  function wallZ(z,x1,x2,doors=[]){let cur=x1;for(const [a,b] of doors){if(a>cur)wall((cur+a)/2,z,a-cur,.28);cur=b}if(cur<x2)wall((cur+x2)/2,z,x2-cur,.28);}
  function doorway(x,z,side=false){for(const s of [-1,1])b(.38,2.75,.38,x+(side?0:s*1.35),1.375,z+(side?s*1.35:0),0x9a8065);b(side?.42:3.08,.25,side?3.08:.42,x,2.77,z,0x9a8065);}
  function plaque(x,z,color){b(.9,1.25,.13,x,1.65,z,0x9b784f);b(.72,1.04,.16,x,1.65,z+.08,color);b(.29,.58,.18,x,1.58,z+.13,0x4c343e);cyl(.14,.14,.13,x,1.9,z+.17,0xc0a18a);}
  function pillar(x,z){b(.42,2.85,.42,x,1.425,z,0x987d62);b(.8,.2,.8,x,.15,z,0x716352);b(.8,.2,.8,x,2.8,z,0x987d62);}
  function sconce(x,z){b(.2,.58,.23,x,1.52,z,0x9d7750);lamp(x,1.85,z+.12);}
  function bookcase(x,z){const unit=new T.Group();unit.userData.fieldProp=true;decor.add(unit);unit.position.set(x,0,z);const shelf=(w,h,d,a,y,v,c)=>mesh(unit,new T.BoxGeometry(w,h,d),c,a,y,v);shelf(2.5,2.65,.64,0,1.32,0,0x54372e);colliders.push({x,z,w:1.25,d:.36});for(let j=0;j<4;j++)shelf(2.55,.12,.72,0,.24+j*.65,0,0x90674a);for(const [colorIndex,color] of [0x6e333e,0x3f5164,0x937348,0x514335].entries()){const positions=[];for(let j=0;j<4;j++)for(let i=colorIndex;i<9;i+=4)positions.push([-1+i*.24,.50+j*.65,.21,.38+rand()*.15]);const books=new T.InstancedMesh(new T.BoxGeometry(.18,1,.36),mat(color),positions.length),matrix=new T.Matrix4(),scale=new T.Vector3(),q=new T.Quaternion();positions.forEach(([a,y,v,h],i)=>books.setMatrixAt(i,matrix.compose(new T.Vector3(a,y,v),q,scale.set(1,h,1))));books.instanceMatrix.needsUpdate=true;unit.add(books);}}
  function table(x,z,w=2.8,d=1.65){b(w,.19,d,x,1.0,z,0x76513b,true);for(const a of [-w/2+.25,w/2-.25])for(const v of [-d/2+.18,d/2-.18])b(.16,.92,.16,x+a,.47,z+v,0x4a342d);for(const a of [-w*.28,w*.28]){cyl(.09,.12,.3,x+a,1.25,z,0xe0c18c);lamp(x+a,1.45,z);}}
  function chair(x,z,sign=1){b(.65,.13,.65,x,.48,z,0x795642,true);b(.65,.77,.12,x,.91,z+sign*.28,0x795642);b(.54,.45,.13,x,.88,z+sign*.21,0x683944);for(const a of [-.24,.24])for(const v of [-.24,.24])b(.10,.46,.10,x+a,.23,z+v,0x533b30);}
  function sofa(x,z){b(3.2,.56,1.15,x,.33,z,0x56343d,true);b(3.2,.72,.25,x,.85,z-.47,0x713f46);for(const s of [-1,1])b(.26,.57,1.16,x+s*1.45,.77,z,0x896747);b(2.76,.15,.88,x,.66,z+.09,0x894b52);}
  function hearth(x,z){b(3.2,2.6,.8,x,1.3,z,0x827168,true);b(2.15,1.45,.87,x,.73,z+.12,0x2c2527);b(3.6,.23,1.1,x,2.4,z,0xa18a70);for(const s of [-1,1])b(.35,1.7,.95,x+s*1.25,.85,z+.12,0x9a8067);for(const s of [-.6,0,.6])lamp(x+s,.28,z+.63);}
  function coffin(x,z){const shape=new T.Shape();shape.moveTo(-.38,1.5);shape.lineTo(.38,1.5);shape.lineTo(.86,.83);shape.lineTo(.52,-1.48);shape.lineTo(-.52,-1.48);shape.lineTo(-.86,.83);shape.closePath();const geo=new T.ExtrudeGeometry(shape,{depth:.48,bevelEnabled:false});geo.rotateX(-Math.PI/2);mesh(decor,geo,0x3a282b,x,.16,z);const lid=new T.ExtrudeGeometry(shape,{depth:.10,bevelEnabled:false});lid.rotateX(-Math.PI/2);mesh(decor,lid,0x6c4142,x,.66,z);b(.12,.035,1.28,x,.79,z,0xb5945a);b(.71,.035,.11,x,.79,z-.34,0xb5945a);colliders.push({x,z,w:.87,d:1.5});}
  if(third){wall(-6.2,-14,7.6,.28,4.9);wall(6.2,-14,7.6,.28,4.9);wall(0,-14,4.8,.28,.48);colliders.push({x:0,z:-14,w:2.4,d:.14});}else wallZ(-14,-half,half);wallX(-half,-14,14);wallX(half,-14,14);wallZ(14,-half,half,[[-1.65,1.65]]);
  if(third)rug(0,.9,5.6,17.8,0x68333e);else rug(0,2,second?4.2:5.6,20);
  for(const x of [-half+3,-half+8,half-8,half-3]){if(Math.abs(x)<2)continue;plaque(x,-13.65,0x74534c);sconce(x+1.5,-13.5);}
  if(!third){
   // Each wing is connected to the entrance hall by a full walk-through arch.
   for(const s of [-1,1]){wallX(s*10,-14,14,[[-8,-5],[5,8]]);doorway(s*10,-6.5,true);doorway(s*10,6.5,true);}
  }
  if(ground){
   // Two straight parallel flights with solid risers, a central gap and continuous handrails.
   const n=15,run=.51,rise=.19,top=2.85;
   for(const sign of [-1,1]){
    const x=sign*3.85;
    for(let i=0;i<n;i++){const z=-1.25-i*run,h=(i+1)*rise;
     b(2.75,h,run+.025,x,h/2,z,0x653025);
     b(2.85,.065,run+.055,x,h+.0325,z,0x8a4230);
     b(2.87,.065,.065,x,h-.015,z+run/2,0x56281e);
    }
    for(const edge of [-1,1]){
     const rx=x+edge*1.35;
     for(let i=0;i<n;i+=2){const z=-1.25-i*run,h=(i+1)*rise;b(.095,.76,.095,rx,h+.38,z,0x9d7950);b(.15,.08,.15,rx,h+.06,z,0xb29368);}
     rod(decor,[rx,.99,-.99],[rx,top+.80,-8.65],.065,0x9b7049);
     b(.18,1.02,.18,rx,.51,-.87,0x795a40);b(.22,.13,.22,rx,1.08,-.87,0xb7945d);
    }
    // Each flight ends at its own landing; the central gap remains open.
    b(2.85,top,1.6,x,top/2,-9.25,0x653025);b(2.95,.09,1.65,x,top+.045,-9.25,0x8a4230);
    points.push({id:sign<0?'manorSecondLeft':'manorSecondRight',label:'Go upstairs',x,z:-9.18,r:1.15,door:true});
   }
   // East wing: grand dining hall with banquet table, two rows of chairs and fireplace.
   rug(17,0,10,22,0x63343a);table(17,0,3.4,13);for(const s of [-1,1])for(let z=-5;z<=5;z+=2)chair(17+s*2.5,z,s);chair(17,-7.5,-1);chair(17,7.5,1);hearth(17,-12.7);
   for(let z=-5;z<=5;z+=2){cyl(.25,.25,.045,15.9,1.13,z,0xc7b9a0);cyl(.25,.25,.045,18.1,1.13,z,0xc7b9a0);cyl(.075,.1,.22,16.4,1.23,z,0xb28b58);cyl(.075,.1,.22,17.6,1.23,z,0xb28b58);}
   // West wing: kitchen and sitting room, linked by a doorway between them.
   wallZ(0,-24,-10,[[-18.5,-15.5]]);doorway(-17,0);rug(-17,7,9,9,0x52424b);sofa(-17,4);table(-17,8,3.2,1.7);hearth(-20.5,1.4);
   table(-17,-6,5.6,2.4);for(const x of [-22,-19,-16,-13]){b(2.4,.9,.75,x,.48,-12.8,0x6c4935,true);cyl(.25,.29,.26,x,1.08,-12.8,0x77706b);}hearth(-12,-10.7);
   for(const s of [-1,1]){pillar(s*8.8,10);pillar(s*8.8,-11);}
   points.push({id:'manorExit',label:'Leave manor',x:0,z:13,r:1.2,door:true});
  }else if(second){
   // Full west wing library: rows of books with open aisles and reading desks.
   rug(-17,0,10,24,0x47404e);for(const x of [-22,-19,-16,-13]){bookcase(x,-12.5);bookcase(x,-5.5);bookcase(x,3.5);}table(-17,9,4.8,1.9);chair(-17,11.1,1);chair(-20,9,1);hearth(-21,12.4);
   // East wing: private coffin room and separate alchemy / study room.
   wallZ(0,10,24,[[15.5,18.5]]);doorway(17,0);rug(17,-7,10,10,0x542c3a);coffin(17,-7);coffin(21,-7);for(const x of [13,17,21])sconce(x,-11.7);
   rug(17,7,9,10,0x59444b);table(17,7,4.8,2.1);for(const x of [15.5,17,18.5]){cyl(.15,.21,.31,x,1.21,7,0x526b88);cyl(.08,.08,.19,x,1.46,7,0x97734a);}bookcase(21,12);bookcase(13,12);chair(17,9.4,1);
   // Matching left and right stairwells: mahogany stair treads, flush nosing and open landing approaches.
   for(const sign of [-1,1]){
    const x=sign*3.85,o=stairOpenings[sign<0?0:1],rail=new T.Group();rail.name=sign<0?'WestStairRailing':'EastStairRailing';rail.userData.fieldProp=true;decor.add(rail);
    const trim=0x713529,cap=0xa26d45,post=0x69382a;
    rug(x,-10.27,2.82,2.4,0x72252d);
    // Descending treads are visible in the opening and meet the upper-floor nosing.
    b(2.90,.17,7.5,x,-3.02,-4.70,0x35221e);
    for(let i=0;i<15;i++){const z=-8.20+i*.5,y=-.19*(i+1),h=y+2.94;
     b(2.80,h,.505,x,-2.94+h/2,z,0x5c2b21);b(2.85,.055,.52,x,y+.025,z,palette[i%palette.length]);b(2.86,.05,.055,x,y+.015,z+.24,0x49221a);
    }
    b(2.98,.075,.16,x,.015,o.z1-.08,cap);
    for(const side of [-1,1]){
     const rx=x+side*1.56;b(.18,.10,7.70,rx,.05,-4.70,trim,false,rail);
     for(let i=0;i<8;i++){const z=-8.55+i*1.08;b(.10,.76,.10,rx,.43,z,post,false,rail);}
     b(.18,.12,7.77,rx,.88,-4.77,cap,false,rail);
     for(const z of [-8.56,-.83]){b(.22,1.04,.22,rx,.55,z,post,false,rail);b(.28,.12,.28,rx,1.11,z,cap,false,rail);}
     colliders.push({x:rx,z:-4.70,w:.09,d:3.85});
    }
    b(3.22,.12,.18,x,.88,-.83,cap,false,rail);
    for(const dx of [-.78,0,.78])b(.10,.76,.10,x+dx,.43,-.83,post,false,rail);
    b(3.20,.10,.18,x,.05,-.83,trim,false,rail);colliders.push({x,z:-.83,w:1.60,d:.09});
    points.push({id:sign<0?'manorGroundReturnLeft':'manorGroundReturnRight',label:'Descend stairs',x,z:-8.85,r:1.12,door:true});
   }
   // Actual wooden ladder, with two rails and evenly spaced rungs.
   for(const x of [-.53,.53])b(.14,3.8,.16,x,1.9,10.8,0x8a5135);for(let i=0;i<11;i++)b(1.18,.12,.17,0,.25+i*.32,10.8,0xa6754c);
   // The upper hatch is open above the ladder, with matching trim rather than a solid cap.
   for(const x of [-1.02,1.02])b(.16,.18,2.16,x,3.77,11.35,0x713529);for(const z of [10.27,12.43])b(2.2,.18,.16,0,3.77,z,0x713529);
   points.push({id:'manorThird',label:'Climb ladder',x:0,z:10,r:1.15,door:true});
  }else{
   // Third floor is deliberately peaceful: a narrow hallway opens into Fana's private room.
   wallX(-3.1,-1,14);wallX(3.1,-1,14);wallZ(-1,-10,10,[[-1.65,1.65]]);doorway(0,-1);
   for(const s of [-1,1])for(const z of [3,7,11]){b(.23,1.45,.92,s*2.94,1.1,z,0x947751);lamp(s*2.65,1.75,z);}
   rug(0,-7,12,10,0x68333e);bookcase(-7,-12.3);bookcase(7,-12.3);sofa(-6,-4.7);table(6,-6.5,2.7,1.7);hearth(6,-12.1);
   // Rear gothic stained glass: actual window in the wall, no doorway or furniture in the shot.
   const wg=new T.Group();wg.userData.fieldProp=true;wg.name='FanaStainedGlass';wg.position.set(0,.48,-13.78);decor.add(wg);
   const w=2.22,h=4.35,shoulder=2.60;
   const edge=y=>y<=shoulder?w:w*Math.pow(Math.max(0,1-(y-shoulder)/(h-shoulder)),.72);
   const shape=new T.Shape();shape.moveTo(-w,0);shape.lineTo(w,0);shape.lineTo(w,shoulder);for(let i=1;i<=20;i++){const y=shoulder+(h-shoulder)*i/20;shape.lineTo(edge(y),y);}for(let i=19;i>=0;i--){const y=shoulder+(h-shoulder)*i/20;shape.lineTo(-edge(y),y);}shape.closePath();
   const gg=new T.ShapeGeometry(shape),gp=gg.getAttribute('position'),uv=[];for(let i=0;i<gp.count;i++)uv.push((gp.getX(i)+w)/(2*w),gp.getY(i)/h);gg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   const cv=document.createElement('canvas');cv.width=512;cv.height=640;const ctx=cv.getContext('2d');ctx.fillStyle='#211d35';ctx.fillRect(0,0,512,640);
   const palette=['#74304d','#aa3841','#cc7243','#e2b768','#365f91','#64518e','#2c456e'];
   function pane(pts,color){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='#302733';ctx.stroke();}
   // Diamond lattice, alternating ruby and violet lower panes.
   for(let y=-60;y<700;y+=80)for(let x=-64;x<600;x+=64){pane([[x,y-40],[x+32,y],[x,y+40],[x-32,y]],palette[Math.abs(Math.floor(x/64)+Math.floor(y/80)*3)%palette.length]);pane([[x+32,y],[x+64,y+40],[x+32,y+80],[x,y+40]],palette[Math.abs(Math.floor(x/64)*2+Math.floor(y/80))%palette.length]);}
   // Central rose medallion and an upright fire / lightning emblem.
   const cx=256,cy=233,r=134;for(let i=0;i<12;i++){const a=i*Math.PI/6,b=a+Math.PI/6,m=(a+b)/2;pane([[cx,cy],[cx+Math.cos(a)*r,cy+Math.sin(a)*r],[cx+Math.cos(m)*r*1.06,cy+Math.sin(m)*r*1.06],[cx+Math.cos(b)*r,cy+Math.sin(b)*r]],palette[i%palette.length]);}
   ctx.beginPath();ctx.arc(cx,cy,75,0,Math.PI*2);ctx.fillStyle='#31243f';ctx.fill();ctx.lineWidth=7;ctx.strokeStyle='#b38d58';ctx.stroke();
   pane([[265,166],[216,244],[251,244],[237,300],[303,217],[268,217]],'#eac66c');
   ctx.strokeStyle='#b79561';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(256,0);ctx.lineTo(256,640);ctx.stroke();ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();
   const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const glass=new T.Mesh(gg,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false}));glass.position.z=.035;wg.add(glass);
   const outline=[[-w,0,0],[w,0,0],[w,shoulder,0]];for(let i=1;i<=20;i++){const y=shoulder+(h-shoulder)*i/20;outline.push([edge(y),y,0]);}for(let i=19;i>=0;i--){const y=shoulder+(h-shoulder)*i/20;outline.push([-edge(y),y,0]);}outline.push([-w,0,0]);for(let i=1;i<outline.length;i++)rod(wg,outline[i-1],outline[i],.105,0x9c8060);
   b(4.8,.18,.60,0,.46,-13.57,0x9d8268);for(const s of [-1,1]){b(.21,4.1,.28,s*2.40,2.53,-13.58,0x82694f);sconce(s*3.25,-13.5);}
   const glow=new T.PointLight(0x9b6eaa,2.7,7,2);glow.position.set(0,2.6,-13.15);decor.add(glow);
   rug(0,-11.1,5,4.3,0x68333e);
   // Open ladder shaft at the end of the corridor, aligned with the ladder below.
   const hatch=new T.Group();hatch.name='OpenLadderToSecondFloor';hatch.userData.fieldProp=true;decor.add(hatch);
   const o=ladderOpening,trim=0x713529,cap=0xa6754c;
   b(1.88,.12,2,0,-3.82,11.35,0x33201d,false,hatch);
   for(const x of [-.98,.98]){
    b(.13,3.68,2,x,-1.85,11.35,0x47261f,false,hatch);
    b(.18,.10,2.16,x,.045,11.35,trim,false,hatch);
    b(.14,.88,.14,x,.47,10.32,trim,false,hatch);b(.14,.88,.14,x,.47,12.40,trim,false,hatch);
    b(.14,.74,.14,x,.40,11.36,trim,false,hatch);b(.18,.12,2.22,x,.91,11.36,cap,false,hatch);
    colliders.push({x,z:11.35,w:.09,d:1.04});
   }
   b(1.88,3.68,.12,0,-1.85,12.38,0x47261f,false,hatch);
   b(2.12,.10,.18,0,.045,12.43,trim,false,hatch);b(2.12,.12,.18,0,.91,12.43,cap,false,hatch);
   b(.14,.85,.14,0,.45,12.43,trim,false,hatch);colliders.push({x:0,z:12.43,w:1.06,d:.09});
   b(1.88,.07,.17,0,.021,o.z1-.085,cap,false,hatch);
   for(const x of [-.53,.53])b(.14,4.43,.16,x,-1.55,10.8,0x8a5135,false,hatch);
   for(let i=0;i<13;i++)b(1.18,.12,.17,0,-3.60+i*.32,10.8,cap,false,hatch);
   points.push({id:'manorSecondReturn',label:'Climb down ladder',x:0,z:10.0,r:1.05,door:true});
   const rig=asset.scene.clone(true),mats=new Map();rig.traverse(n=>{if(n.isMesh){const cp=m=>{if(!mats.has(m))mats.set(m,m.clone());return mats.get(m)};n.material=Array.isArray(n.material)?n.material.map(cp):cp(n.material)}});const fields=Object.fromEntries(Object.entries(FANA_LOOK).map(([k,value])=>[k,{value}]));for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:true};const cfg=configureWizardModel(T,{scene:rig},k=>fields[k]||(fields[k]={}));for(const f of Object.values(fields))f.oninput?.();const fana=applyFanaModel(T,rig,cfg.staffNode);rig.position.set(0,0,-11.6);const facing=new T.Group();facing.name='FanaFacing';facing.position.copy(rig.position);rig.position.set(0,0,0);facing.rotation.y=Math.PI;facing.add(rig);actors.add(facing);const mixer=new T.AnimationMixer(rig);mixer.clipAction(T.AnimationClip.findByName(asset.animations,'Idle')).play();let current=mixer.clipAction(T.AnimationClip.findByName(asset.animations,'Idle')),kind='Idle';let defeated=false;try{defeated=localStorage.getItem(storageKey+'.fanaDefeated')==='true'}catch{}if(defeated)facing.rotation.y=0;const npc={fana,mixer,facing,introShown:defeated,defeated,turning:false,actor:facing,rig,id:'fana',look:{...FANA_LOOK,level:6},anchor:[0,-11.6],ready:0,cone:{visible:false},play(name){if(name===kind)return;const clip=T.AnimationClip.findByName(asset.animations,name);if(!clip)return;const next=mixer.clipAction(clip).reset().play();if(current)current.crossFadeTo(next,.16,false);current=next;kind=name;}};root.userData.fana=npc;rogues.push(npc);points.push({id:'fana',label:'Fana',x:0,z:-11.6,r:1.8});
  }
  buildCarpets();
 }
 // The player walks on the individual solid treads instead of through them.
 function floorHeight(x,z){if(!ground||Math.abs(Math.abs(x)-3.85)>1.43)return 0;if(z>-.995||z<-10.08)return 0;if(z<=-8.645)return 2.94;return Math.min(2.85,Math.max(.19,(Math.floor((-.995-z)/.51)+1)*.19))+.065;}
 const clearer=sceneClearer(root,uniforms,loot,exterior?{}:{fullArena:true,exclude:[actors]});
 const anchors=exterior?[[-2.5,16],[3.2,7],[-3.5,-2]]:ground?[[-15,5],[15,8],[0,2]]:second?[[-17,-1],[17,3],[0,4]]:[];
 for(const [i,anchor] of anchors.entries()){const variant=exterior?'magmaGolem':'lightningSpirit',eid=(exterior?'magma':ground?'spiritG':second?'spiritS':'spiritT')+i,model=createManorEnemy(T,variant),actor=new T.Group();actor.add(model.root);actors.add(actor);actor.position.set(anchor[0],0,anchor[1]);const cone=new T.Mesh(new T.CircleGeometry(4,24,Math.PI/2-.55,1.1),new T.MeshBasicMaterial({color:exterior?0xff7b34:0x63b9ff,transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false}));cone.rotation.x=Math.PI/2;cone.position.y=.09;actor.add(cone);let kind='Idle',time=0,ready=0;try{ready=Number(localStorage.getItem(storageKey+'.'+eid))||0}catch{}rogues.push({id:eid,actor,rig:model.root,model,cone,look:{variant,level:(exterior?4:2)+i%3},anchor,ready,goal:null,wait:0,play(k){if(k!==kind){kind=k;time=0}},mixer:{update(dt){time+=dt;model.pose(kind,time)},stopAllAction(){}}});}
 function patrol(r,dt){r.wait-=dt;if(!r.goal||r.wait<0){const x=r.anchor[0]+(rand()-.5)*5,z=r.anchor[1]+(rand()-.5)*5;r.goal=clear(x,z)?[x,z]:r.anchor;r.wait=2+rand()*4}const p=r.actor.position,dx=r.goal[0]-p.x,dz=r.goal[1]-p.z,d=Math.hypot(dx,dz);let moving=false;if(d>.12){const q=Math.min(d,dt*(exterior?.65:1.15)),x=p.x+dx/d*q,z=p.z+dz/d*q;if(clear(x,z)){p.x=x;p.z=z;r.actor.rotation.y=Math.atan2(dx,dz);moving=true}else r.goal=null}r.play(moving?'Walk':'Idle');r.mixer.update(dt);}
 function sight(a,b){for(const c of colliders){for(let i=1;i<12;i++){const t=i/12;if(Math.abs(a.x+(b.x-a.x)*t-c.x)<c.w&&Math.abs(a.z+(b.z-a.z)*t-c.z)<c.d)return false;}}return true;}
 function update(dt,p,allow,detect){for(const r of rogues){if(r.id==='fana')continue;r.actor.visible=Date.now()>=r.ready;r.cone.visible=true;if(!r.actor.visible)continue;patrol(r,dt);const dx=p.x-r.actor.position.x,dz=p.z-r.actor.position.z,d=Math.hypot(dx,dz);if(allow&&d<4&&sight(r.actor.position,p)&&(d<.75||(dx*Math.sin(r.actor.rotation.y)+dz*Math.cos(r.actor.rotation.y))/Math.max(.01,d)>.85)){detect(r);return}}}
 function restore(rogue,won,joined=new Set([rogue.id])){clearer.finish();for(const r of rogues){if(r.id==='fana'){r.actor.visible=true;r.actor.position.set(r.anchor[0],0,r.anchor[1]);r.actor.rotation.y=won?0:Math.PI;r.turning=false;r.introShown=!!won;r.defeated=!!won;r.play('Idle');if(won)try{localStorage.setItem(storageKey+'.fanaDefeated','true')}catch{}continue;}if(joined.has(r.id)){r.actor.position.set(r.anchor[0],0,r.anchor[1]);r.goal=null;if(won){r.ready=Date.now()+60000;try{localStorage.setItem(storageKey+'.'+r.id,String(r.ready))}catch{}}}r.actor.visible=Date.now()>=r.ready;r.cone.visible=true}}
 let last=0;return {root,actors,colliders,points,rogues,loot,bounds,spawn,floorHeight,title:exterior?'Fana’s Manor · Scorched Approach':ground?'Fana’s Manor · Entrance Hall':second?'Fana’s Manor · Second Floor':'Fana’s Manor · Third Floor',walkBounds:(x,z)=>!overStairVoid(x,z)&&Math.abs(x)<=bounds.x&&Math.abs(z)<=bounds.z&&(!third||z<=-1||Math.abs(x)<3.1),tick(t){for(const [i,f] of flames.entries()){const pulse=Math.sin(t*9+i*1.7)*.12+Math.sin(t*17+i*.9)*.08;f.scale.set(1-pulse*.35,1+pulse,1-pulse*.3);f.rotation.z=.12*Math.sin(t*5.3+i);f.rotation.x=.07*Math.cos(t*7+i);}for(const {geo,smoke,index} of fires){if(smoke){smoke.children.forEach((o,i)=>{const u=(t*.27+i/5+index*.12)%1;o.position.set(.35*Math.sin(u*4+index),3.1+u*2.9,.28*Math.cos(u*5+index));o.scale.setScalar(.8+u*2.5);o.material.opacity=.18*Math.sin(Math.PI*u);});continue;}const p=geo.getAttribute('position');for(let i=0;i<p.count;i++){const u=(t*.55+i*.137+index*.17)%1,a=i*2.399+t*.7;p.setXYZ(i,Math.cos(a)*(.15+u*.5),.3+u*4.5,Math.sin(a)*(.15+u*.5));}p.needsUpdate=true;}const q=root.userData.fana;if(q){const dt=Math.min(.05,Math.max(0,t-last));if(q.turning){q.facing.rotation.y=Math.max(0,q.facing.rotation.y-dt*4.8);if(q.facing.rotation.y===0)q.turning=false;}q.mixer.update(dt);q.fana.update(t)}last=t},update,fieldPatrol(dt,center,joined,admit){for(const r of rogues){if(r.id==='fana'){r.actor.visible=!joined.has(r.id);continue;}r.cone.visible=false;r.actor.visible=Date.now()>=r.ready&&!joined.has(r.id);if(r.actor.visible){patrol(r,dt);if(insideField(r.actor.position.x,r.actor.position.z,center)&&admit(r))r.actor.visible=false}}},prepareBattle(center,camera,slots){clearer.begin(center,camera,slots)},fadeBattle(v){clearer.fade(v)},restoreBattle:restore,beginSpectate(c){clearer.begin(c);clearer.fade(1)},endSpectate(keys,won){if(rogues.length)restore(rogues[0],won,keys);else clearer.finish()},dispose(){clearer.finish();root.userData.fana?.mixer.stopAllAction();root.userData.mahoganyMaterial?.dispose();for(const m of materials.values())m.dispose()}};
}
