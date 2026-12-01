// Shared customization geometry for the 3D preview and battle tester.
export function configureWizardModel(T,gltf,el){
const find=name=>{let found;gltf.scene.traverse(o=>{if(o.name.replace(/\s+/g,'_')===name)found=o});return found};const staffNode=find('Staff_attachment');
// Rebuild the hood as a close-fitting, pointed low-poly cloth shell.
// Coordinates are local to Head, so it follows every animation.
const hoodNode=find('Hat_Hood');
if(hoodNode){
 const fabric=find('Hood_fabric')?.material,trim=find('Hood_border_0')?.material;
 if(!fabric||!trim)throw Error('Hood materials missing');
 const opening=[
  [0,.435,.195],[.125,.389,.195],[.204,.305,.180],
  [.238,.205,.155],[.241,.095,.150],[.207,-.006,.160],
  [.122,-.074,.178],[0,-.096,.183],
  [-.122,-.074,.178],[-.207,-.006,.160],[-.241,.095,.150],
  [-.238,.205,.155],[-.204,.305,.180],[-.125,.389,.195]
 ].map(v=>new T.Vector3(...v));
 const lip=opening.map(p=>new T.Vector3(p.x*1.105,.17+(p.y-.17)*1.105,p.z+.004));
 const outer=opening.map((p,i)=>new T.Vector3(p.x*1.19,.17+(p.y-.17)*1.19+(i===0?.021:0),p.z-.018));
 const mid=outer.map((p,i)=>new T.Vector3(p.x*1.035,.17+(p.y-.17)*1.035+(i===0?.012:0),-.075));
 const rear=outer.map(p=>new T.Vector3(p.x*.73,.15+(p.y-.17)*.80,-.225));
 const cap=new T.Vector3(0,.145,-.315);
 function bands(rings,mat,name,front=false,close=false){
  const vertices=[];
  const tri=(a,b,c)=>vertices.push(...a.toArray(),...b.toArray(),...c.toArray());
  for(let k=0;k<rings.length-1;k++)for(let i=0;i<opening.length;i++){
   const j=(i+1)%opening.length,a=rings[k][i],b=rings[k][j],d=rings[k+1][i],e=rings[k+1][j];
   if(front){tri(a,d,b);tri(b,d,e)}else{tri(a,b,d);tri(b,e,d)}
  }
  if(close){const last=rings[rings.length-1];for(let i=0;i<last.length;i++)tri(last[i],last[(i+1)%last.length],cap)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,mat);m.name=name;hoodNode.add(m);
 }
 // Inner-to-outer order makes the rim face forward. Shell winds outward.
 while(hoodNode.children.length)hoodNode.remove(hoodNode.children[0]);
 bands([opening,lip],trim,'Hood_continuous_trim',false);
 bands([lip,outer,mid,rear],fabric,'Hood_fitted_shell',false,true);
 // A complete fitted short crown is installed below; long hair remains stored as the user's selection.
}
// Preserve the original triangular nose silhouette, with a chamfered, softly faceted tip.
const noseNode=find('Nose'),headNode=find('Head'),faceNode=find('Face');
function makeFacetedGeometry(vertices){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
if(noseNode?.isMesh){
 const old=noseNode.geometry;
 const base=[new T.Vector3(-.032,.141,.187),new T.Vector3(.032,.141,.187),new T.Vector3(0,.201,.193)];
 const apex=new T.Vector3(0,.111,.258);
 const outline=[];
 for(let i=0;i<3;i++){
  const a=base[i],b=base[(i+1)%3];
  outline.push(a.clone().lerp(b,.08),a.clone().lerp(b,.92));
 }
 const rings=[outline,outline.map(v=>v.clone().lerp(apex,.69)),outline.map(v=>v.clone().lerp(apex,.87))];
 const verts=[],tri=(a,b,d)=>verts.push(...a.toArray(),...b.toArray(),...d.toArray());
 for(let k=0;k<rings.length-1;k++)for(let i=0;i<outline.length;i++){
  const j=(i+1)%outline.length;
  tri(rings[k][i],rings[k][j],rings[k+1][i]);
  tri(rings[k][j],rings[k+1][j],rings[k+1][i]);
 }
 // Broad, rounded-off end rather than the original single sharp pyramid point.
 const tip=new T.Vector3(0,.122,.254),last=rings[rings.length-1];
 for(let i=0;i<last.length;i++)tri(last[i],last[(i+1)%last.length],tip);
 noseNode.geometry=makeFacetedGeometry(verts);
}
// Sample the actual faceted face so each brow vertex sits directly on the skin.
function faceSurfaceZ(x,y){
 if(!faceNode?.isMesh)return .17;
 const g=faceNode.geometry,p=g.getAttribute('position'),idx=g.index;
 let best=-Infinity;
 for(let i=0;i<(idx?idx.count:p.count);i+=3){
  const ia=idx?idx.getX(i):i,ib=idx?idx.getX(i+1):i+1,ic=idx?idx.getX(i+2):i+2;
  const ax=p.getX(ia),ay=p.getY(ia),bx=p.getX(ib),by=p.getY(ib),cx=p.getX(ic),cy=p.getY(ic);
  const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
  if(Math.abs(den)<1e-9)continue;
  const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/den;
  const v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/den,w=1-u-v;
  if(Math.min(u,v,w)>=-1e-6)best=Math.max(best,u*p.getZ(ia)+v*p.getZ(ib)+w*p.getZ(ic));
 }
 return Number.isFinite(best)?best:.17;
}
let browMaterial=null;
gltf.scene.traverse(n=>{if(n.isMesh&&!browMaterial){
 const mats=Array.isArray(n.material)?n.material:[n.material];
 browMaterial=mats.find(m=>m.name==='beard')||null;
}});
if(headNode&&browMaterial){
 for(const sign of [-1,1]){
  const stations=[[.034,.211,.215],[.052,.211,.225],[.075,.214,.231],[.095,.209,.225],[.113,.201,.210]];
  const verts=[],pt=(x,y)=>[x*sign,y,faceSurfaceZ(x*sign,y)+.0032];
  for(let i=0;i<stations.length-1;i++)for(let sub=0;sub<5;sub++){
   const a=stations[i],b=stations[i+1],t=sub/5,u=(sub+1)/5;
   const mix=(j,f)=>T.MathUtils.lerp(a[j],b[j],f);
   const p=pt(mix(0,t),mix(1,t)),q=pt(mix(0,u),mix(1,u));
   const r=pt(mix(0,t),mix(2,t)),s=pt(mix(0,u),mix(2,u));
   if(sign===1)verts.push(...p,...q,...r,...q,...s,...r);
   else verts.push(...p,...r,...q,...q,...r,...s);
  }
  const m=new T.Mesh(makeFacetedGeometry(verts),browMaterial);
  m.name='Eyebrow_'+sign;headNode.add(m);
 }
}
// Raise the pointed hat as a unit, and reduce only the front brim droop
// so the eyes and eyebrows remain readable from the battle camera.
const pointedHat=find('Hat_attachment');
if(pointedHat){
 pointedHat.position.y+=.06;
 // Rebuild the upper crown around the curved centerline. The original
 // horizontal rings folded over each other at the bend, leaving a flat patch.
 const crown=find('Bent_crown');
 if(crown?.isMesh){
  const centers=[
   [0,.005,-.02],[0,.135,-.05],[-.018,.305,-.135],
   [-.045,.433,-.255],[-.065,.465,-.391],
   [-.085,.399,-.515],[-.095,.296,-.580]
  ].map(v=>new T.Vector3(...v));
  const radii=[[.315,.285],[.305,.27],[.247,.209],[.176,.151],[.111,.099],[.054,.051],[.014,.014]];
  const rings=centers.map((center,i)=>{
   const tangent=centers[Math.min(i+1,centers.length-1)].clone().sub(centers[Math.max(i-1,0)]).normalize();
   const xAxis=new T.Vector3(1,0,0).addScaledVector(tangent,-tangent.x).normalize();
   const zAxis=xAxis.clone().cross(tangent).normalize();
   return Array.from({length:8},(_,k)=>{
    const a=Math.PI/8+k*Math.PI/4;
    if(i<2)return new T.Vector3(Math.cos(a)*radii[i][0],center.y+.025*Math.cos(a),center.z+Math.sin(a)*radii[i][1]);
    return center.clone().addScaledVector(xAxis,Math.cos(a)*radii[i][0]).addScaledVector(zAxis,Math.sin(a)*radii[i][1]);
   });
  });
  const vertices=[],tri=(a,b,d)=>vertices.push(...a.toArray(),...b.toArray(),...d.toArray());
  for(let i=0;i<rings.length-1;i++)for(let k=0;k<8;k++){
   const j=(k+1)%8;
   tri(rings[i][k],rings[i+1][k],rings[i+1][j]);
   tri(rings[i][k],rings[i+1][j],rings[i][j]);
  }
  const tip=new T.Vector3(-.097,.266,-.594),last=rings[rings.length-1];
  for(let k=0;k<8;k++)tri(last[k],tip,last[(k+1)%8]);
  crown.geometry=makeFacetedGeometry(vertices);
 }
 const brim=find('Wide_pointed_hat_brim');
 if(brim?.isMesh){
  const g=brim.geometry.clone(),p=g.getAttribute('position');
  for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+.04*T.MathUtils.smoothstep(p.getZ(i),.12,.42));
  p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  brim.geometry=g;
 }
}
// The top hat has a flatter brim and a different base height. Fit it
// independently to the same eyebrow line, rather than copying the pointed-hat offset.
const topHat=find('Hat_Top');
if(topHat)topHat.position.y+=.015;
const shortCrown=find('Hair_Short_Crown');
if(shortCrown?.isMesh){
 // Extend the existing short haircut's rear hem to the nape, tapering
 // upward over each ear. Preserve its original crown and front hairline.
 const g=shortCrown.geometry.clone(),p=g.getAttribute('position');
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(Math.abs(y-.13)<.0001&&z<-.1){
   const side=T.MathUtils.smoothstep(Math.abs(x),.055,.205);
   y=T.MathUtils.lerp(.045,.135,side);
   x*=T.MathUtils.lerp(.85,.96,side);
   z=T.MathUtils.lerp(-.171,-.126,side);
  }else if(Math.abs(y-.15718)<.0001){
   // This edge is directly above the ear, not across it.
   y=.205;x*=1.065;z=-.058;
  }
  p.setXYZ(i,x,y,z);
 }
 p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();shortCrown.geometry=g;
}
let tuckedCrown=null;
if(shortCrown){
 // Keep every crown triangle. Fit its rear volume to the hood instead of
 // deleting the back/top of the hairstyle, which caused bald patches.
 const g=shortCrown.geometry.clone(),p=g.getAttribute('position');
 const shell=hoodNode?.getObjectByName('Hood_fitted_shell');
 const shellProxy=shell?new T.Mesh(shell.geometry,new T.MeshBasicMaterial({side:T.DoubleSide})):null;
 const ray=new T.Raycaster(),center=new T.Vector3(0,.205,0),vertex=new T.Vector3(),dir=new T.Vector3();
 if(shellProxy)shellProxy.updateMatrixWorld(true);
 for(let i=0;i<p.count;i++){
  vertex.fromBufferAttribute(p,i);
  // The front hairline remains exactly where it was.
  if(vertex.z<.13&&shellProxy){
   dir.copy(vertex).sub(center);const len=dir.length();
   if(len>1e-6){
    ray.set(center,dir.normalize());
    const hit=ray.intersectObject(shellProxy,false)[0];
    if(hit&&len>hit.distance-.007)vertex.copy(center).addScaledVector(dir,Math.max(.01,hit.distance-.007));
   }
  }
  p.setXYZ(i,vertex.x,vertex.y,vertex.z);
 }
 if(shellProxy)shellProxy.material.dispose();
 p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 tuckedCrown=new T.Mesh(g,shortCrown.material);tuckedCrown.name='Hood_tucked_crown';
 shortCrown.parent.add(tuckedCrown);tuckedCrown.visible=false;
}
// Continue the side curls across the back: overlapping, individually wound
// low-poly locks follow the existing hair silhouette instead of a flat sheet.
for(const style of ['CurlyMedium','CurlyLong']){
 const group=find('Hair_'+style),back=find('Hair_'+style+'_ConnectedBack');
 if(!group||!back?.isMesh)continue;
 const long=style==='CurlyLong',bottom=long?-.755:-.345;
 const proxy=new T.Mesh(back.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));
 proxy.updateMatrixWorld(true);
 const ray=new T.Raycaster(),origin=new T.Vector3(),direction=new T.Vector3(0,0,1);
 function backSurface(x,y){
  ray.set(origin.set(x,y,-2),direction);
  const hits=ray.intersectObject(proxy,false);
  if(hits.length)return hits[0].point.z;
  // Near the tapered lower edges, sample the adjacent inner surface.
  ray.set(origin.set(x*.72,y,-2),direction);
  const inner=ray.intersectObject(proxy,false);
  return inner.length?inner[0].point.z:(long?-.26-.34*Math.max(0,-y):-.27-.17*Math.max(0,-y));
 }
 class BackLock extends T.Curve{
  constructor(column){super();this.column=column}
  getPoint(t,target=new T.Vector3()){
   const col=this.column,phase=col*1.38;
   const top=.205-(Math.abs(col)%2)*.032;
   const end=bottom+.012*Math.abs(col)+.012*(col%2===0?1:0);
   const y=T.MathUtils.lerp(top,end,t);
   const pitch=.137,angle=(top-y)/pitch*2*Math.PI+phase;
   const taper=1-.24*T.MathUtils.smoothstep(t,.77,1);
   const centerX=col*.078*(1-.22*t);
   const x=centerX+.024*taper*Math.sin(angle);
   const surface=backSurface(x,y);
   // Bury the inner portion in the connected hair and expose the rounded
   // outer turns, producing visible curl valleys rather than loose tubes.
   return target.set(x,y,surface+.011-.022*taper*Math.cos(angle));
  }
 }
 for(let col=-2;col<=2;col++){
  const curve=new BackLock(col);
  const segments=long?82:48;
  const geom=new T.TubeGeometry(curve,segments,.035,7,false);
  const flat=geom.toNonIndexed();geom.dispose();
  const p=flat.getAttribute('position');
  // Tube vertices stay inside the existing length envelope, with soft ends.
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),end=bottom-.018;
   if(y<end)p.setY(i,end);
  }
  flat.deleteAttribute('normal');flat.computeVertexNormals();flat.computeBoundingSphere();
  const lock=new T.Mesh(flat,back.material);lock.name='Hair_'+style+'_BackCurl_'+col;
  group.add(lock);
 }
 proxy.material.dispose();
}
// Sculpt meshes use the staff's local coordinates, so they follow the grip in every clip.
const sculptMat=new T.MeshStandardMaterial({color:el('sculptColor').value,roughness:.78,flatShading:true});
const sculptGroup=new T.Group();sculptGroup.name='Staff_sculpt';
if(staffNode){
 staffNode.add(sculptGroup);
 staffNode.children.forEach(n=>{if(/^Staff band/.test(n.name))n.visible=false});
}
const shaftRings=[[-.76,0,-.022,.037],[-.41,.008,0,.041],[.12,0,0,.044],[.45,0,0,.044]];
// Interpolate the model's six-sided, slightly crooked wooden shaft, not a straight cylinder.
function shaftSurface(y,turn,offset=0){
 let i=0;while(i<shaftRings.length-2&&y>shaftRings[i+1][0])i++;
 const a=shaftRings[i],b=shaftRings[i+1],f=T.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1);
 const cx=T.MathUtils.lerp(a[1],b[1],f),cz=T.MathUtils.lerp(a[2],b[2],f),radius=T.MathUtils.lerp(a[3],b[3],f);
 const u=((turn%1)+1)%1*6,k=Math.floor(u),q=u-k,ang=k*Math.PI/3,next=ang+Math.PI/3;
 const x=T.MathUtils.lerp(Math.sin(ang),Math.sin(next),q)*radius,z=T.MathUtils.lerp(Math.cos(ang),Math.cos(next),q)*radius;
 const normal=new T.Vector3(x,0,z).normalize();
 return new T.Vector3(cx+x+normal.x*offset,y,cz+z+normal.z*offset);
}
class SculptCurve extends T.Curve{
 constructor(sample){super();this.sample=sample}
 getPoint(t,target=new T.Vector3()){return target.copy(this.sample(t))}
}
function stroke(sample,width,segments,closed=false){
 const mesh=new T.Mesh(new T.TubeGeometry(new SculptCurve(sample),segments,width,5,closed),sculptMat);
 sculptGroup.add(mesh);
}
function rebuildSculpt(){
 while(sculptGroup.children.length){const n=sculptGroup.children[0];sculptGroup.remove(n);n.geometry.dispose()}
 if(!staffNode)return;
 const style=el('staffSculpt').value;
 // Keep the hand grip smooth and the crystal mount unchanged.
 const spans=[[-.66,-.17],[.14,.40]];
 for(const [lo,hi] of spans){
  if(style==='spiral'){
   const turns=(hi-lo)/.135;
   stroke(t=>shaftSurface(T.MathUtils.lerp(lo,hi,t),t*turns,.004),.009,Math.ceil(turns*18));
  }else if(style==='rings'){
   for(let y=lo+.025;y<=hi-.015;y+=.082)
    stroke(t=>shaftSurface(y,t,.004),.008,24,true);
  }else if(style==='dots'){
   for(let y=lo+.035;y<=hi-.02;y+=.085)for(let k=0;k<6;k++){
    const m=new T.Mesh(new T.IcosahedronGeometry(.012,0),sculptMat);
    m.position.copy(shaftSurface(y,(k+.5)/6,.003));sculptGroup.add(m);
   }
  }else if(['vcut','xcut','circle'].includes(style)){
   // Two large motifs below the grip and one above, repeated on three sides
   // so they read from any camera angle without covering the shaft in tiny marks.
   const rows=(hi-lo)>.35?2:1;
   for(let row=0;row<rows;row++)for(let k=0;k<3;k++){
    const y=lo+(hi-lo)*(row+.5)/rows,mid=(2*k+.5)/6,half=.105;
    const height=.050;
    if(style==='circle'){
     stroke(t=>shaftSurface(y+height*Math.sin(t*Math.PI*2),mid+half*Math.cos(t*Math.PI*2),.003),.0065,24,true);
    }else if(style==='vcut'){
     stroke(t=>shaftSurface(y+height*(2*Math.abs(2*t-1)-1),mid+half*(2*t-1),.003),.0065,16);
    }else{
     for(const dir of [-1,1])stroke(t=>shaftSurface(y+dir*height*(2*t-1),mid+half*(2*t-1),.003),.0065,12);
    }
   }
  }
 }
}
el('staffSculpt').onchange=rebuildSculpt;
el('sculptColor').oninput=()=>sculptMat.color.set(el('sculptColor').value);
rebuildSculpt();function show(n,on){if(n){n.visible=on;n.scale.setScalar(on?1:0)}}function variants(){const hood=el('hatStyle').value==='Hood';const selectedHair=el('hairStyle').value;const renderedHair=hood&&selectedHair!=='None'?'Short':selectedHair;for(const prefix of ['Hair','Beard']){const key=prefix.toLowerCase()+'Style';for(const style of (prefix==='Hair'?['Short','Medium','Long','CurlyMedium','CurlyLong']:['Short','Long','Full','Goatee']))show(find(prefix+'_'+style),(prefix==='Hair'?renderedHair:el(key).value)===style)}const brimmed=['Pointed','Top'].includes(el('hatStyle').value);gltf.scene.traverse(n=>{if(/^Hair_.*_Crown$/.test(n.name))n.visible=!hood&&(!brimmed||n.name==='Hair_Short_Crown');if(/_Fringe_|_HoodFringe_/.test(n.name))n.visible=!brimmed||n.name.startsWith('Hair_Short_Fringe_');});if(tuckedCrown)tuckedCrown.visible=hood&&renderedHair==='Short';for(const [style,name] of [['Pointed','Hat_attachment'],['Hood','Hat_Hood'],['Top','Hat_Top']])show(find(name),el('hatStyle').value===style);gltf.scene.traverse(n=>{if(n.name.startsWith('RobeEquipment_'))show(n,el('robeOn').checked);if(n.name.startsWith('BaseBody_'))show(n,!el('robeOn').checked);if(n.name.startsWith('BootEquipment_'))show(n,el('bootsOn').checked);if(n.name.startsWith('BareFoot_'))show(n,!el('bootsOn').checked)})}for(const id of ['hairStyle','beardStyle','hatStyle','robeOn','bootsOn'])el(id).onchange=variants;variants();const groups={robe:{robe:1,dark:.65,light:1.25},trim:{trim:1,gold:.75,goldLight:1.18},crystal:{crystal:1},boots:{boot:1,bootSole:.38},staffColor:{staff:1,staffMetal:1.35},skin:{skin:1,skinShade:.70},hairColor:{hair:1},beardColor:{beard:1,beardShade:.68}};for(const [key,map] of Object.entries(groups))el(key).oninput=()=>gltf.scene.traverse(n=>{if(n.isMesh)for(const material of (Array.isArray(n.material)?n.material:[n.material]))if(Object.hasOwn(map,material.name)){material.color.set(el(key).value);material.color.multiplyScalar(map[material.name])}});

// Independent tailoring dyes. Separate hat/boot materials from the body
// even when the underlying GLTF originally shared a material.
const tailoringParts=[];
gltf.scene.traverse(n=>{if(!n.isMesh)return;let part=null;for(let a=n;a;a=a.parent){if(/^Hat(?:_|$)/.test(a.name)){part='hat';break;}if(/^BootEquipment_/.test(a.name)){part='boot';break;}if(a===gltf.scene)break;}if(!part)return;const clone=m=>m.clone();n.material=Array.isArray(n.material)?n.material.map(clone):clone(n.material);for(const m of Array.isArray(n.material)?n.material:[n.material])tailoringParts.push({part,m});});
const dyes=()=>{for(const {part,m} of tailoringParts){const trim=/^(trim|gold|goldLight)$/i.test(m.name);const factor=m.name==='gold'?.75:m.name==='goldLight'?1.18:m.name==='dark'?.65:m.name==='light'?1.25:m.name==='bootSole'?.38:1;if(part==='hat'){if(!trim&&!/^(robe|dark|light|boot|bootSole)$/i.test(m.name))continue;m.color.set((trim?el('hatTrim')?.value||el('trim').value:el('hatColor')?.value||el('robe').value)).multiplyScalar(factor);}else if(trim)m.color.set(el('bootTrim')?.value||el('trim').value).multiplyScalar(factor);}};
for(const k of ['robe','trim','boots']){const input=el(k),prior=input.oninput;input.oninput=()=>{prior?.();dyes();};}
for(const k of ['hatColor','hatTrim','bootTrim']){const input=el(k);if(input)input.oninput=dyes;}
dyes();
return {staffNode};
}
