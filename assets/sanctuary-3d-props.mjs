import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const mats=new Map();
export function mesh(p,g,c,x=0,y=0,z=0,glow=false){if(!mats.has(c+':'+glow))mats.set(c+':'+glow,new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.9,emissive:glow?c:0,emissiveIntensity:glow?.55:0,side:T.DoubleSide}));const m=new T.Mesh(g,mats.get(c+':'+glow));m.position.set(x,y,z);p.add(m);return m}
export const box=(p,w,h,d,c,x=0,y=0,z=0,g=false)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z,g);
export const cyl=(p,a,b,h,c,x=0,y=0,z=0,n=8)=>mesh(p,new T.CylinderGeometry(a,b,h,n),c,x,y,z);
export function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
export function rock(p,x,z,s=.8){const r=mesh(p,new T.DodecahedronGeometry(s,0),0x657477,x,s*.4,z);r.scale.set(1.15,.7,.9);r.rotation.y=x;return r}
export function tree(p,x,z,s=1){const g=group(p,x,0,z);g.scale.setScalar(s);cyl(g,.18,.27,1.7,0x58413a,0,.85,0,6);for(let i=0;i<3;i++){const m=cyl(g,0,1.3-i*.24,1.85,[0x244c48,0x316151,0x48775b][i],0,1.8+i*.8,0,7);m.rotation.y=i*.42}return g}
// Merge static decorative parts by material to keep mobile draw calls low.
export function batchStatic(root){
 root.updateMatrixWorld(true);const inverse=root.matrixWorld.clone().invert(),groups=new Map(),sources=[];
 root.traverse(n=>{if(!n.isMesh||Array.isArray(n.material))return;const geo=n.geometry.index?n.geometry.toNonIndexed():n.geometry.clone();geo.applyMatrix4(inverse.clone().multiply(n.matrixWorld));for(const name of Object.keys(geo.attributes))if(!['position','normal'].includes(name))geo.deleteAttribute(name);if(!geo.getAttribute('normal'))geo.computeVertexNormals();if(!groups.has(n.material))groups.set(n.material,[]);groups.get(n.material).push(geo);sources.push(n);});
 for(const [material,geos] of groups){const g=mergeGeometries(geos,false);geos.forEach(x=>x.dispose());if(g)root.add(new T.Mesh(g,material));}
 for(const n of sources){n.removeFromParent();n.geometry.dispose()}return root;
}
let glowTexture;
function glowMap(){if(glowTexture)return glowTexture;const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'rgba(255,185,90,.68)');g.addColorStop(.35,'rgba(255,170,75,.35)');g.addColorStop(1,'rgba(255,150,60,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);return glowTexture=new T.CanvasTexture(c);}
export function lantern(p,x,z){
 const g=group(p,x,0,z),body=group(g);const bronze=0x886943,iron=0x3f4143;
 cyl(body,.32,.43,.19,0x68726c,0,.095,0,8);cyl(body,.18,.28,.24,iron,0,.31,0,8);cyl(body,.065,.115,1.72,iron,0,1.15,0,8);
 for(const y of [.48,1.55,1.92])cyl(body,.14,.14,.09,bronze,0,y,0,8);
 cyl(body,.27,.12,.18,bronze,0,2.02,0,8);cyl(body,.32,.24,.11,iron,0,2.15,0,8);
 for(const a of [Math.PI/4,Math.PI*3/4,Math.PI*5/4,Math.PI*7/4]){const px=Math.sin(a)*.27,pz=Math.cos(a)*.27;box(body,.045,.58,.045,bronze,px,2.46,pz)}
 cyl(body,.07,.38,.27,iron,0,2.88,0,8);cyl(body,.14,.29,.08,bronze,0,2.77,0,8);mesh(body,new T.OctahedronGeometry(.09),bronze,0,3.08,0);
 batchStatic(body);
 const glass=new T.Mesh(new T.CylinderGeometry(.25,.24,.52,8,1,true),new T.MeshBasicMaterial({color:0xffd49b,transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide}));glass.position.y=2.46;g.add(glass);
 const flame=new T.Group();flame.position.y=2.23;g.add(flame);const outer=new T.Mesh(new T.IcosahedronGeometry(.19,0),new T.MeshBasicMaterial({color:0xff8b30}));outer.scale.set(.64,1.65,.64);outer.position.y=.23;flame.add(outer);
 const inner=new T.Mesh(new T.IcosahedronGeometry(.13,0),new T.MeshBasicMaterial({color:0xffe3a0}));inner.scale.set(.65,1.35,.65);inner.position.y=.16;flame.add(inner);
 const light=new T.Mesh(new T.PlaneGeometry(4.2,4.2),new T.MeshBasicMaterial({map:glowMap(),color:0xffc179,transparent:true,opacity:.62,depthWrite:false,blending:T.AdditiveBlending}));light.rotation.x=-Math.PI/2;light.position.y=.065;g.add(light);
 g.userData.flicker=t=>{const f=.5+.27*Math.sin(t*13+x*2)+.15*Math.sin(t*22+z);flame.scale.set(1-.1*f,.86+.29*f,1-.1*f);flame.rotation.z=.09*Math.sin(t*9+x);light.material.opacity=.40+.26*f;};
 return g;
}
export function roof(p,w,d,h,y,c){ // swept roof, flared eaves, rows of individually shaded shingles
 const cross=[[-w/2,0],[-w*.39,.23*h],[-w*.23,.68*h],[0,h],[w*.23,.68*h],[w*.39,.23*h],[w/2,0]];
 for(let i=0;i<cross.length-1;i++){const [x0,y0]=cross[i],[x1,y1]=cross[i+1],len=Math.hypot(x1-x0,y1-y0),angle=Math.atan2(y1-y0,x1-x0);
  const panel=box(p,len+.06,.14,d,c,(x0+x1)/2,y+(y0+y1)/2,0);panel.rotation.z=angle;
  const rows=Math.ceil(len/.34),cols=Math.ceil(d/.62);
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){const u=(row+.5)/rows,cz=-d/2+(col+.5)*d/cols;const tone=new T.Color(c).multiplyScalar([.86,.98,1.10,1.04][(row+col*3+i)%4]).getHex();const tile=box(p,len/rows+.035,.07,d/cols-.025,tone,x0+(x1-x0)*u-.08*Math.sin(angle),y+y0+(y1-y0)*u+.08*Math.cos(angle),cz);tile.rotation.z=angle}
 }
 for(const z of [-d/2,d/2]){const sh=new T.Shape();sh.moveTo(-w/2,0);for(const [x,v] of cross)sh.lineTo(x,v);sh.lineTo(w/2,0);sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth:.095,bevelEnabled:false});g.translate(0,y,z-.045);mesh(p,g,c);
 for(let i=0;i<cross.length-1;i++){const [x0,y0]=cross[i],[x1,y1]=cross[i+1],beam=box(p,Math.hypot(x1-x0,y1-y0)+.08,.15,.18,0xbda077,(x0+x1)/2,y+(y0+y1)/2,z);beam.rotation.z=Math.atan2(y1-y0,x1-x0)}}
 const ridge=box(p,.17,.18,d+.2,0xc3a176,0,y+h,0);return ridge;
}
function arch(p,w,h,c,x,y,z,depth=.1,thickness=.12){const r=w/2;const outer=new T.Shape();outer.moveTo(-r-thickness,0);outer.lineTo(-r-thickness,h-r);outer.absarc(0,h-r,r+thickness,Math.PI,0,true);outer.lineTo(r+thickness,0);outer.closePath();const hole=new T.Path();hole.moveTo(-r,0);hole.lineTo(r,0);hole.lineTo(r,h-r);hole.absarc(0,h-r,r,0,Math.PI,false);hole.closePath();outer.holes.push(hole);const m=mesh(p,new T.ExtrudeGeometry(outer,{depth,bevelEnabled:false}),c,x,y,z);return m}
function archedPane(p,w,h,c,x,y,z,glow=false){const r=w/2,s=new T.Shape();s.moveTo(-r,0);s.lineTo(-r,h-r);s.absarc(0,h-r,r,Math.PI,0,true);s.lineTo(r,0);s.closePath();return mesh(p,new T.ExtrudeGeometry(s,{depth:.08,bevelEnabled:false}),c,x,y,z,glow)}
export function house(p,x,z,w,d,h,wall,roofColor,library=false){
 const g=group(p,x,0,z),front=d/2;
 box(g,w+.42,.32,d+.42,0x686e69,0,.16,0);box(g,w,h,d,wall,0,h/2+.28,0);
 // Individually staggered stonework, timber framing and a decorative cornice.
 for(let row=0;row<2;row++)for(let i=0;i<Math.ceil(w/.6);i++){const bx=-w/2+.28+i*.6+(row%2)*.12;if(bx>w/2-.2)continue;box(g,.55,.2,.15,[0x858b80,0x94978a,0x727d75][(i+row)%3],bx,.15+row*.21,front+.075)}
 const trim=library?0xc1b18f:0x624637;for(const y of [.53,h+.16])box(g,w+.18,.18,.16,trim,0,y,front+.09);
 for(const s of [-1,1]){box(g,.22,h,.23,trim,s*(w/2-.13),h/2+.28,front+.09);box(g,.19,h,.19,trim,s*(w/2-.13),h/2+.28,-front-.03);}
 roof(g,w+.8,d+.8,library?2.15:1.85,h+.28,roofColor);
 for(const s of [-1,1]){
  const wx=s*w*.31,wy=library?1.03:1.2,ww=library?1.06:.84,wh=library?2.05:1.35;
  archedPane(g,ww,wh,library?0x9ed3df:0xffd08b,wx,wy,front+.10,true);arch(g,ww,wh,trim,wx,wy,front+.19,.10,.11);
  box(g,.055,wh-.04,.07,trim,wx,wy+wh/2,front+.24);box(g,ww,.065,.08,trim,wx,wy+wh*.46,front+.25);
  box(g,ww+.34,.13,.41,trim,wx,wy-.08,front+.18);
  if(!library){box(g,ww+.2,.23,.36,0x744f3a,wx,wy-.29,front+.29);for(let j=0;j<5;j++){const xx=wx+(j-2)*.17;mesh(g,new T.IcosahedronGeometry(.14,0),0x517950,xx,wy-.15,front+.33);mesh(g,new T.IcosahedronGeometry(.09,0),j%2?0xe6a4c8:0xd9bd8a,xx,wy-.03,front+.39)}}
  else{cyl(g,.15,.22,3.3,0xc1b18f,s*w*.19,1.9,front+.14,8);cyl(g,.27,.30,.16,0x8b826f,s*w*.19,.42,front+.14,8);cyl(g,.28,.21,.15,0xd2bb8e,s*w*.19,3.56,front+.14,8)}
 }
 archedPane(g,1.20,2.05,0x4e3630,0,.24,front+.1);arch(g,1.2,2.05,trim,0,.24,front+.19,.12,.15);for(const x of [-.39,-.13,.13,.39])box(g,.035,1.35,.05,0x755142,x,.95,front+.22);box(g,.10,.10,.09,0xd1ae64,.35,1.08,front+.31);
 box(g,1.65,.17,.58,0x858d80,0,.09,front+.35);box(g,1.85,.09,.84,0x707b72,0,.045,front+.46);
 if(!library){box(g,.72,1.6,.72,0x73635b,w*.28,h+.95,-.5);box(g,.88,.15,.88,0x9c8876,w*.28,h+1.76,-.5);const sign=group(g,w*.34,2.72,front+.4);box(sign,.08,.08,.8,0x634637,0,.35,.22);box(sign,.8,.64,.1,0x69463c,0,0,.55);mesh(sign,new T.OctahedronGeometry(.19),0xa7d3ba,0,0,.64,true);}
 else{const upper=group(g,0,h+.40,front+.04);archedPane(upper,1.05,1.15,0x75b7d1,0,.02,.08,true);arch(upper,1.05,1.15,0xd1b88d,0,.02,.16,.08,.11);mesh(upper,new T.OctahedronGeometry(.21),0xa2dce6,0,.48,.25,true);for(const s of [-1,1]){const tower=group(g,s*w*.48,0,-d*.32);cyl(tower,.58,.7,h+1.0,0x9ba89b,0,(h+1)/2,0,8);cyl(tower,0,.79,1.75,roofColor,0,h+1.85,0,8);mesh(tower,new T.OctahedronGeometry(.16),0xe6c477,0,h+2.8,0,true)}}
 // Distinct wall treatments on every elevation, not just the facade.
 function beam(p,x0,y0,x1,y1,z,width,color){const m=box(p,Math.hypot(x1-x0,y1-y0),width,.12,color,(x0+x1)/2,(y0+y1)/2,z);m.rotation.z=Math.atan2(y1-y0,x1-x0)}
 function ivy(p,x,y,z,seed){for(let i=0;i<13;i++){const yy=y+i*.145,xx=x+Math.sin(i*.71+seed)*.19;const leaf=mesh(p,new T.IcosahedronGeometry(.12+(i%3)*.024,0),[0x436c4c,0x608454,0x78955b][i%3],xx,yy,z+.035);leaf.scale.set(1,.75,.4);leaf.rotation.z=i*.6;}}
 function wallDetails(width,z,rotation,isFront){
  const face=group(g,Math.sin(rotation)*z,0,Math.cos(rotation)*z);face.rotation.y=rotation;
  const stoneTones=[0x838c81,0x939b8e,0x737e75,0xa4a699];
  // Raised stone base courses and corner quoins give the walls depth.
  for(let row=0;row<3;row++)for(let i=0;i<Math.floor(width/.54);i++){
   const xx=-width/2+.29+i*.54+(row%2)*.13;if(Math.abs(xx)>width/2-.23||(isFront&&Math.abs(xx)<.91))continue;
   if(isFront&&row<2)continue;
   const m=box(face,.49,.15,.09,stoneTones[(i+row)%4],xx,.39+row*.17,.055);m.rotation.z=(i%3-1)*.023;
  }
  if(!isFront){
   for(const yy of [.93,h+.11])box(face,width+.06,.13,.12,trim,0,yy,.075);
   for(const s of [-1,1]){box(face,.16,h-.2,.15,trim,s*(width/2-.14),h/2+.28,.08);
    const wx=s*width*.25,wy=library?1.28:1.15,ww=library?.78:.66,wh=library?1.62:1.10;
    archedPane(face,ww,wh,library?0x87bdd3:0xffce8a,wx,wy,.08,true);arch(face,ww,wh,trim,wx,wy,.17,.06,.09);box(face,.045,wh-.1,.08,trim,wx,wy+wh/2,.22);box(face,ww+.25,.11,.21,trim,wx,wy-.07,.13);
   }
  }
  if(library){
   // Limestone block accents, pilasters and decorative carved stars.
   for(const s of [-1,1])for(let i=0;i<6;i++){const yy=1.00+i*.45;if(yy>h-.15)continue;box(face,.34,.34,.105,stoneTones[(i+2)%4],s*(width/2-.26),yy,.073)}
   for(const yy of [h-.16,h+.08])box(face,width-.2,.09,.12,0xd2bc98,0,yy,.093);
   for(const s of [-1,1]){const xx=s*width*.39,yy=h-.48;const diamond=box(face,.18,.18,.09,0xd5bd89,xx,yy,.15);diamond.rotation.z=Math.PI/4;}
   if(!isFront){box(face,.18,h-1.05,.13,0xb9ab8e,0,(h+.92)/2,.075);ivy(face,-width/2+.42,.75,.14,2)}
  }else{
   // Timber braces and plaster panels, with small exposed stone accents.
   for(const s of [-1,1]){const x0=s*(width/2-.18),x1=s*(width/2-.82);beam(face,x0,h-.62,x1,h+.09,.105,.13,trim);
    if(!isFront)beam(face,x0,.90,x1,1.35,.105,.13,trim);
    for(let i=0;i<4;i++){const xx=s*(width/2-.47)-(i%2)*s*.16,yy=.95+i*.19;box(face,.20+(i%2)*.06,.10,.07,0x9b937c,xx,yy,.055);}
   }
   if(!isFront)box(face,.15,h-.6,.13,trim,0,(h+.53)/2,.08);
   ivy(face,-width/2+.37,.66,.16,1);
  }
 }
 wallDetails(w,front,0,true);wallDetails(w,front,Math.PI,false);wallDetails(d,w/2,Math.PI/2,false);wallDetails(d,w/2,-Math.PI/2,false);
 // Real projecting volumes, not additional flat markings. Dark recessed
 // surrounds and light edges make the architecture read at game scale.
 const masonry=[0x8c9993,0xa9b3a6,0x798b89,0x9da99c];
 function block(p,x,y,z,ww,hh,dd,c){const shape=new T.Shape();const bevel=.035;shape.moveTo(-ww/2+bevel,-hh/2);shape.lineTo(ww/2-bevel,-hh/2);shape.lineTo(ww/2,-hh/2+bevel);shape.lineTo(ww/2,hh/2-bevel);shape.lineTo(ww/2-bevel,hh/2);shape.lineTo(-ww/2+bevel,hh/2);shape.lineTo(-ww/2,hh/2-bevel);shape.lineTo(-ww/2,-hh/2+bevel);shape.closePath();const geom=new T.ExtrudeGeometry(shape,{depth:dd,bevelEnabled:false});geom.translate(0,0,-dd/2);return mesh(p,geom,c,x,y,z)}
 function corbel(p,x,y,z,c){const m=box(p,.22,.42,.27,c,x,y,z);m.rotation.x=-.35;box(p,.30,.11,.37,c,x,y+.19,z+.04)}
 if(library){
  // Deep buttresses at corners and on the side elevations, with stepped
  // bases and caps. Recessed masonry panels sit between the projections.
  for(const [width,depth,rotation] of [[w,front,0],[w,front,Math.PI],[d,w/2,Math.PI/2],[d,w/2,-Math.PI/2]]){
   const face=group(g,Math.sin(rotation)*depth,0,Math.cos(rotation)*depth);face.rotation.y=rotation;
   for(const sign of [-1,1]){
    const xx=sign*(width/2-.38);
    box(face,.59,.26,.66,0x6f7f7d,xx,.38,.26);
    box(face,.47,h-.78,.39,0x9fafa5,xx,(h-.78)/2+.55,.17);
    for(let i=0;i<7;i++){const yy=.69+i*.43;if(yy>h-.22)continue;block(face,xx,yy,.365,.48,.39,.12,masonry[i%4])}
    box(face,.66,.15,.57,0xc2baa2,xx,h-.13,.28);
   }
   for(let row=0;row<2;row++)for(let i=0;i<Math.floor(width/.58);i++){
    const xx=-width/2+.36+i*.58+(row%2)*.12;if(Math.abs(xx)>width/2-.65||rotation===0&&Math.abs(xx)<1.04)continue;
    block(face,xx,.39+row*.20,.12,.53,.17,.15,masonry[(i+row)%4]);
   }
   for(let i=0;i<Math.floor(width/.68);i++){const xx=-width/2+.4+i*.68;corbel(face,xx,h+.02,.16,0x8b998f)}
  }
  // Monumental entrance canopy and real stepped portico columns.
  const portico=group(g,0,0,front+.12);
  for(const s of [-1,1]){const xx=s*.94;cyl(portico,.25,.32,.20,0x7e8e88,xx,.35,.53,8);cyl(portico,.16,.21,2.31,0xc8bda0,xx,1.61,.53,8);cyl(portico,.32,.24,.16,0xb3a58a,xx,2.84,.53,8)}
  box(portico,2.62,.20,.88,0x7b8c89,0,2.99,.46);box(portico,2.86,.13,1.01,0xd1b891,0,3.15,.46);
  roof(portico,2.91,1.10,.58,3.23,roofColor);
  // Large gable medallion stands in front of the roof fascia, not behind it.
  const med=group(g,0,h+.98,front+.49);const rim=cyl(med,.47,.47,.13,0xbda782,0,0,0,12);rim.rotation.x=Math.PI/2;
  const disk=cyl(med,.36,.36,.15,0x355c7a,0,0,.09,12);disk.rotation.x=Math.PI/2;
  const star=mesh(med,new T.OctahedronGeometry(.23),0xa7dce9,0,0,.23,true);star.scale.set(.9,1.32,.34);
 }else{
  // Chunky, projecting timber framing with deep window sills, a porch
  // awning and stone chimney details; the existing windows remain visible.
  for(const [width,depth,rotation] of [[w,front,0],[w,front,Math.PI],[d,w/2,Math.PI/2],[d,w/2,-Math.PI/2]]){
   const face=group(g,Math.sin(rotation)*depth,0,Math.cos(rotation)*depth);face.rotation.y=rotation;
   for(const s of [-1,1]){
    const xx=s*(width/2-.17);box(face,.28,h-.35,.30,0x654636,xx,(h-.35)/2+.43,.16);box(face,.40,.23,.38,0x827464,xx,.35,.17);
    const wx=s*width*(rotation===0?.31:.25),yy=rotation===0?1.2:1.15;
    box(face,rotation===0?1.09:.92,.18,.54,0x674b38,wx,yy-.10,.23);
    for(const b of [-1,1])corbel(face,wx+b*.30,yy-.27,.18,0x72523e);
   }
   box(face,width+.12,.19,.31,0x634635,0,h+.09,.13);
   for(let i=0;i<Math.floor(width/.65);i++)corbel(face,-width/2+.4+i*.65,h-.13,.15,0x73523d);
   if(rotation!==0)for(const s of [-1,1]){const m=box(face,.20,1.22,.18,0x634635,s*(width*.37),2.15,.14);m.rotation.z=s*.48}
  }
  const awning=group(g,0,2.52,front+.42);
  const shade=box(awning,1.93,.15,.83,roofColor,0,0,.14);shade.rotation.x=.23;
  box(awning,2.05,.12,.13,0xbc936b,0,-.10,.55);
  for(const s of [-1,1]){const brace=box(awning,.13,.58,.13,0x72503b,s*.84,-.23,.10);brace.rotation.x=.62}
  // Gable timberwork and an apothecary emblem above the door.
  const face=group(g,0,h+.28,front+.49);
  box(face,.17,1.53,.14,0x6c4b3c,0,.78,0);
  for(const s of [-1,1]){const b=box(face,1.30,.13,.14,0x6c4b3c,s*.52,.64,.01);b.rotation.z=-s*.63}
  const med=box(face,.59,.59,.15,0x73503e,0,.52,.10);med.rotation.z=Math.PI/4;
  mesh(face,new T.OctahedronGeometry(.22),0xa6cdb4,0,.52,.23,true);
  for(let i=0;i<4;i++){const yy=h+1.06+i*.20;box(g,.77,.15,.77,0x938273,w*.28,yy,-.5)}
 }
 return batchStatic(g);
}
export function potion(p,x,y,z,c){const g=group(p,x,y,z);cyl(g,.12,.16,.28,c,0,.14,0,7);cyl(g,.065,.065,.16,c,0,.34,0,6);cyl(g,.08,.08,.07,0xa68765,0,.43,0,6);return g}
export function board(p,x,z){const g=group(p,x,0,z);for(const s of [-1,1])box(g,.15,2.2,.15,0x62452e,s*.72,1.1,0);box(g,1.9,1.16,.19,0x75523a,0,1.58,0);for(let i=0;i<3;i++){box(g,.43,.64,.03,0xe3c89a,(i-1)*.51,1.6,.12);for(let j=0;j<4;j++)box(g,.28,.022,.035,0x92714c,(i-1)*.51,1.79-j*.11,.15)}box(g,2.1,.15,.43,0x503b2f,0,2.2,0)}
export function bookshelf(p,x,z,rot=0){const g=group(p,x,0,z);g.rotation.y=rot;box(g,2.3,2.8,.38,0x60412d,0,1.4,0);for(let i=0;i<4;i++){box(g,2.3,.1,.65,0xa17b50,0,.18+i*.7,.2);for(let j=0;j<8;j++){const h=.32+((i+3*j)%4)*.075;box(g,.22,h,.36,[0x743a50,0x37675d,0x9d7542,0x465f87][(i+j)%4],-.91+j*.26,.24+i*.7+h/2,.25)}}}
