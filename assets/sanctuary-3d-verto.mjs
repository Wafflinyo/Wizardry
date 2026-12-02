import * as T from 'three';
import {box,cyl,group,house,roof,lantern,rock,batchStatic} from './sanctuary-3d-props.mjs?v=0.355.135';
import {configureWizardModel} from './wizard-3d-model.mjs?v=0.355.135';
import {CORRUPT_VARIANTS,corruptWizardModel} from './wizard-3d-corrupt.mjs?v=0.355.159';
import {createShadowling} from './shadowling-3d.mjs?v=0.355.166';
import {deadTree,forestGrass} from './sanctuary-3d-routes.mjs?v=0.355.174';
import {earthMaterial} from './sanctuary-3d-road.mjs?v=0.355.173';
import {sceneClearer,insideField} from './sanctuary-3d-field.mjs?v=0.355.248';
import {AMULET_ROOM,addAmuletFurnishings} from './amulet-shop-room.mjs?v=0.355.269';
const STORE_X=15,STORE_Z=8;
export const VERTO_STORE={x:STORE_X,z:STORE_Z+4.4,originX:STORE_X,originZ:STORE_Z,windowX:STORE_X+AMULET_ROOM.window.x,windowZ:STORE_Z+AMULET_ROOM.window.z,merchantX:STORE_X+AMULET_ROOM.merchant.x,merchantZ:STORE_Z+AMULET_ROOM.merchant.z};
export const vertoWalkable=(x,z)=>Math.abs(x)<=29.45&&z>=-32&&z<=21.5||Math.abs(x)<=4.95&&z>=21.5&&z<=34.45;
export function buildVerto(asset,storageKey){
 const root=new T.Group(),actors=group(root),colliders=[],points=[],rogues=[],loot=[],lamps=[],sea=new T.Group();root.add(sea);
 const solid=(x,z,w,d)=>colliders.push({x,z,w:w/2,d:d/2});
 const hash=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
 // GPU-driven tidal waves and moving moonlit highlights, without per-frame geometry uploads.
 const tide={value:0},waterMat=new T.ShaderMaterial({uniforms:{uTime:tide},vertexShader:`
 uniform float uTime;varying vec3 vSea;
 void main(){vec4 w=modelMatrix*vec4(position,1.0);w.y+=.075*sin(w.x*.43+w.z*.52-uTime*1.1)+.042*sin(w.x*.81-w.z*.31+uTime*.84);vSea=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}
 `,fragmentShader:`
 uniform float uTime;varying vec3 vSea;
 // Irregular value noise warps a predominantly shoreward swell. No intersecting stripes.
 float rand2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
 float noise2(vec2 q){vec2 i=floor(q),f=fract(q);vec2 u=f*f*(3.-2.*f);return mix(mix(rand2(i),rand2(i+vec2(1.,0.)),u.x),mix(rand2(i+vec2(0.,1.)),rand2(i+vec2(1.,1.)),u.x),u.y);}
 void main(){
 vec2 p=vSea.xz;float t=uTime;
 float warp=noise2(p*vec2(.19,.28)+vec2(t*.025,-t*.075));
 float detail=noise2(p*vec2(.61,.92)+vec2(t*.043,-t*.19));
 float a=p.y*1.12+p.x*.18-t*.72+warp*5.1;
 float b=p.y*2.65+p.x*.40-t*1.14+warp*3.7+detail*2.4;
 float c=p.y*5.4+p.x*.67-t*1.66+detail*4.6;
 float height=.095*sin(a)+.042*sin(b)+.017*sin(c);
 // Derive the actual shaded surface normal from the moving height field.
 vec3 surface=vec3(p.x,height,p.y);
 vec3 n=normalize(cross(dFdx(surface),dFdy(surface)));if(n.y<0.)n=-n;
 vec3 v=normalize(vec3(8.,14.,20.)),l=normalize(vec3(-.29,.78,-.54));
 vec3 halfVector=normalize(l+v);
 float facing=max(dot(n,v),0.);
 float lightSlope=clamp(dot(n,l),0.,1.);
 float reflected=pow(max(dot(n,halfVector),0.),95.);
 // Deep blue-green troughs, softly faceted crests and uneven reflected moonlight.
 float depth=smoothstep(-.12,.12,height);
 vec3 color=mix(vec3(.004,.018,.032),vec3(.010,.048,.061),depth*.72+warp*.18);
 color*=.77+.30*lightSlope;
 color+=vec3(.025,.053,.079)*pow(1.-facing,3.);
 color+=vec3(.13,.22,.27)*reflected*(.14+.52*detail);
 // Restrict a little silver foam to the actual dock-water interface.
 float distanceToFront=abs(p.y-22.25);
 float distanceToSide=abs(abs(p.x)-30.25);
 float distanceToPier=abs(abs(p.x)-5.80);
 float edge=999.;
 if(abs(p.x)>5.6&&abs(p.x)<30.8&&p.y>22.)edge=min(edge,distanceToFront);
 if(abs(p.x)>30.&&p.y>0.&&p.y<22.)edge=min(edge,distanceToSide);
 if(p.y>22.&&p.y<35.&&abs(p.x)>5.5)edge=min(edge,distanceToPier);
 float foam=(1.-smoothstep(.025,.17,abs(edge-.16-.12*sin(a))))*smoothstep(.54,.82,detail);
 color+=vec3(.04,.08,.088)*foam;
 float dist=length(cameraPosition-vSea);color=mix(color,vec3(.008,.012,.023),smoothstep(85.,150.,dist));
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const water=new T.Mesh(new T.PlaneGeometry(310,235,100,80),waterMat);water.geometry.rotateX(-Math.PI/2);water.position.set(0,-.84,56);sea.add(water);
 const sand=group(root);sand.userData.fieldGround=true;
 box(sand,220,.68,125,0x494238,0,-.38,-60);
 const earth=new T.PlaneGeometry(220,125,180,105);earth.rotateX(-Math.PI/2);earth.translate(0,-.013,-60);const ec=[],ep=earth.attributes.position;
 for(let i=0;i<ep.count;i++){const x=ep.getX(i),z=ep.getZ(i),c=forestGrass(x,z,.91).lerp(new T.Color(0x74634a),.20+.12*Math.sin(x*.4+z*.53));ec.push(c.r,c.g,c.b);}
 earth.setAttribute('color',new T.Float32BufferAttribute(ec,3));sand.add(new T.Mesh(earth,earthMaterial(earth)));
 const shore=box(root,220,.18,5,0x75664f,0,-.48,2.0);
 // Coherent road network with staggered, worn paving; bare soil between streets is withered ground.
 const street=(x,z,margin=0)=>Math.abs(x)<3.1+margin||Math.abs(z+17)<2.45+margin||Math.abs(z+3)<2.65+margin||Math.abs(x+20)<1.8+margin||Math.abs(x-19)<1.8+margin||(Math.abs(x)<8.7+margin&&z>-10-margin&&z<-5+margin);
 const paving=group(root);for(let j=0;j<35;j++){const z=-31+j*.92;for(let i=0;i<55;i++){const x=-29+i*1.08+(j%2)*.48;if(!street(x,z))continue;const c=[0x777970,0x696e68,0x8d8779,0x62675e][Math.floor(hash(x,z)*4)];const m=box(paving,1.055,.06,.895,c,x,.017,z);m.rotation.y=(hash(z,x)-.5)*.025;}}
 // The approach continues into the woods beyond the playable exit, rather than ending at the camera boundary.
 for(let j=0;j<42;j++)for(let i=-3;i<=3;i++){const x=i*1.08+(j%2)*.48,z=-31.92-j*.92;box(paving,1.055,.06,.895,[0x777970,0x696e68,0x8d8779,0x62675e][Math.floor(hash(x,z)*4)],x,.017,z);}
 batchStatic(paving);
 // Staggered, grain-textured planks over a continuous timber subdeck. No repeated grid seams or gaps to water.
 const dock=group(root),railings=group(root),pilings=group(root),supports=group(dock);
 box(supports,60,.18,22,0x42332b,0,-.135,11);
 box(supports,11,.18,13,0x42332b,0,-.135,28.5);
 const grainCanvas=document.createElement('canvas');grainCanvas.width=256;grainCanvas.height=64;const grain=grainCanvas.getContext('2d');grain.fillStyle='#e6d6bd';grain.fillRect(0,0,256,64);
 for(let i=0;i<70;i++){const z=hash(i,35)*64;grain.strokeStyle=i%3?'rgba(72,42,23,.14)':'rgba(255,240,210,.19)';grain.lineWidth=.4+hash(i,36);grain.beginPath();grain.moveTo(0,z);grain.bezierCurveTo(70,z+hash(i,37)*5-2.5,170,z+hash(i,38)*4-2,256,z+hash(i,39)*3-1.5);grain.stroke();}
 const texture=new T.CanvasTexture(grainCanvas);texture.colorSpace=T.SRGBColorSpace;const plankMat=new T.MeshStandardMaterial({color:0xffffff,map:texture,roughness:.86,flatShading:true});
 const boards=[],tones=[0x79583d,0x826045,0x6e5039,0x8a674a,0x76563e,0x805c41,0x73553f];
 function boardRows(x0,x1,z0,z1){const rows=Math.ceil((z1-z0)/.46),depth=(z1-z0)/rows;for(let row=0;row<rows;row++){const z=z0+(row+.5)*depth,off=hash(row,Math.round(z0)+41)*3.3;let x=x0-off,i=0;while(x<x1){const len=3.1+hash(row,i+Math.round(z0)*11)*2.3,lo=Math.max(x,x0),hi=Math.min(x+len,x1);if(hi-lo>.025)boards.push({x:(lo+hi)/2,z,w:hi-lo-.013,d:depth-.012,c:tones[Math.floor(hash(row,i+z0)*tones.length)]});x+=len;i++;}}}
 boardRows(-30,30,0,22);boardRows(-5.5,5.5,22,35);
 const planks=new T.InstancedMesh(new T.BoxGeometry(1,.095,1),plankMat,boards.length),matrix=new T.Matrix4(),quat=new T.Quaternion(),scale=new T.Vector3();
 boards.forEach((o,i)=>{planks.setMatrixAt(i,matrix.compose(new T.Vector3(o.x,-.0475,o.z),quat,scale.set(o.w,1,o.d)));planks.setColorAt(i,new T.Color(o.c));});planks.instanceMatrix.needsUpdate=true;planks.instanceColor.needsUpdate=true;planks.userData.ownedTexture=texture;dock.add(planks);
 // Load-bearing beams sit below the planks. Exposed pilings have substantial tops rather than floating nubs.
 for(const z of [1,10.8,21.6])box(supports,60,.28,.28,0x4e3829,0,-.35,z);
 for(const x of [-4.8,4.8])box(supports,.30,.29,13,0x4e3829,x,-.35,28.5);
 for(const z of [1,10.8,21.6])for(let x=-28;x<=28;x+=7)cyl(supports,.23,.28,1.45,0x4e382b,x,-.81,z,8);
 for(const x of [-4.8,4.8])for(const z of [25,30,34])cyl(supports,.23,.28,1.45,0x4e382b,x,-.81,z,8);
 for(const [x,z] of [[-27,3],[-8,3],[8,3],[27,3],[-27,18],[-8,18],[8,18],[27,18],[-3.9,26],[3.9,32]]){const g=group(pilings,x,0,z);g.userData.fieldProp=true;cyl(g,.22,.27,1.86,0x60432d,0,-.43,0,8);cyl(g,.27,.27,.12,0x9a744e,0,.53,0,8);for(const y of [.10,.19])cyl(g,.24,.24,.055,0xa48c65,0,y,0,8);batchStatic(g);solid(x,z,.55,.55);}
 batchStatic(supports);
 // Continuous wooden railings on water-facing edges only, with no rail across the pier entrance.
 function rail(x1,z1,x2,z2){const dx=x2-x1,dz=z2-z1,L=Math.hypot(dx,dz),n=Math.ceil(L/2.8),step=L/n;for(let i=0;i<n;i++){const x=x1+dx*i/n,z=z1+dz*i/n,g=group(railings,x,0,z);g.rotation.y=Math.atan2(dx,dz);g.userData.fieldProp=true;box(g,.18,1.12,.18,0x674930,0,.52,0);box(g,.25,.10,.25,0x9e7850,0,1.10,0);for(const y of [.43,.86])box(g,.12,.12,step+.08,0x8a6847,0,y,step/2);batchStatic(g);}box(railings,.18,1.12,.18,0x674930,x2,.52,z2);}
 rail(-29.85,.12,-29.85,21.88);rail(29.85,.12,29.85,21.88);rail(-29.85,21.88,-5.5,21.88);rail(5.5,21.88,29.85,21.88);rail(-5.38,22,-5.38,34.88);rail(5.38,22,5.38,34.88);rail(-5.38,34.88,5.38,34.88);
 function cottage(x,z,w,d,wall,top,yaw=0){const g=group(root,x,0,z);g.rotation.y=yaw;g.userData.fieldProp=true;house(g,0,0,w,d,2.7+hash(x,z)*.65,wall,top);const co=Math.cos(yaw),si=Math.sin(yaw),ww=w+.85,dd=d+1.15,n=yaw===0?1:3;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const u=((i+.5)/n-.5)*ww,v=((j+.5)/n-.5)*dd;solid(x+co*u+si*v,z-si*u+co*v,(Math.abs(co)*ww+Math.abs(si)*dd)/n,(Math.abs(si)*ww+Math.abs(co)*dd)/n);}return g;}
 // Set land cottages back from the cross streets, with doors facing open approaches.
 for(const [x,z,w,d,yaw,wall,top] of [[-25.5,-25,4.6,5.2,.16,0x927d66,0x58544f],[-11.2,-27,6.2,5.2,.42,0xa18a72,0x4e5960],[10.1,-24.8,5.4,5.4,.20,0x988571,0x62564e],[25,-26.2,4.6,4.8,.08,0x9c8970,0x4d5960],[-12.1,-11.6,5.7,4.6,.25,0x9c8870,0x65554e],[12.7,-9.8,5.3,4.1,.35,0x907c67,0x4b5658]])cottage(x,z,w,d,wall,top,yaw);
 // Two varied fishing cottages, leaving the waterfront plaza and amulet storefront open.
 for(const [x,z,w,d,yaw,wall,top] of [[-22.2,5.8,6.1,4.7,.24,0x907359,0x4f5558],[-9.7,9.1,5.2,4.6,.50,0xa28a66,0x63513f]]){const g=cottage(x,z,w,d,wall,top,yaw);for(let i=0;i<2;i++)cyl(g,.28,.33,.68,0x725235,-w/2+.35,.34,-d/2-.35-i*.6,8);}
 // Amulet shop has a true open window, interior counter and visible merchant.
 const store=group(root,VERTO_STORE.originX,0,VERTO_STORE.originZ);const wall=0x81654b,wood=0x4e3930;
 box(store,8,.16,7,0x674e3a,0,-.08,0);box(store,8,3.4,.25,wall,0,1.7,-3.5);for(const x of [-4,4])box(store,.25,3.4,7,wall,x,1.7,0);
 box(store,3.2,3.4,.25,wall,-2.4,1.7,3.5);box(store,1.2,3.4,.25,wall,.95,1.7,3.5);box(store,1.0,3.4,.25,wall,3.5,1.7,3.5);
 box(store,1.55,.65,.26,wall,2.2,.325,3.5);box(store,1.55,.75,.26,wall,2.2,3.025,3.5);box(store,1.75,.15,.38,wood,2.2,.72,3.5);box(store,1.75,.13,.35,wood,2.2,2.61,3.5);for(const x of [1.38,3.02])box(store,.13,2.05,.36,wood,x,1.69,3.5);
 box(store,1.35,2.3,.24,0x4e3528,0,1.15,3.53);box(store,.09,.09,.16,0xd3ab63,.44,1.0,3.71);
 // No dummy counter beside the window: use the playable room's actual furniture.
 addAmuletFurnishings(store);
 // Articulated timber facade, stone plinth, raised threshold, shop display and gold accents.
 const trim=0x6d4931,gold=0xb89759,stone=0x6d726e;
 for(const xx of [-3.84,3.84]){box(store,.26,3.42,.26,trim,xx,1.72,3.56);box(store,.36,.16,.37,gold,xx,3.22,3.64);}
 for(const y of [.21,3.26])box(store,8.15,.17,.19,trim,0,y,3.63);
 for(const side of [-1,1]){box(store,.18,.39,7.1,stone,side*4.03,.20,0);for(const z of [-3.35,0,3.35])box(store,.19,3.13,.22,trim,side*4.12,1.75,z);}
 // Door remains at the existing interaction coordinate, with a recessed-looking frame and step.
 for(const xx of [-.79,.79])box(store,.18,2.52,.24,trim,xx,1.29,3.69);
 box(store,1.76,.22,.28,trim,0,2.52,3.69);box(store,1.64,.09,.34,gold,0,2.65,3.72);
 for(let i=0;i<5;i++)box(store,.025,2.12,.035,0x291e18,-.54+i*.27,1.13,3.68);
 for(const y of [.40,1.79])box(store,1.28,.08,.06,0x9a7547,0,y,3.71);
 box(store,1.93,.13,.62,stone,0,.065,3.83);box(store,1.74,.11,.40,0x9a8572,0,.175,3.77);
 // A short burgundy canopy over the doorway does not cross Lorenzo's window.
 const awning=box(store,2.00,.11,.88,0x67303c,0,2.78,3.99);awning.rotation.x=.16;
 box(store,2.03,.14,.08,gold,0,2.69,4.42);
 // Decorative display window on the left, physically separate from the real open window.
 box(store,2.12,1.72,.11,trim,-2.33,1.70,3.67);
 box(store,1.86,1.44,.085,0x372b2a,-2.33,1.70,3.75);
 box(store,1.72,1.30,.035,0x88664b,-2.33,1.70,3.81,true);
 for(const xx of [-3.25,-1.41])box(store,.075,1.53,.12,gold,xx,1.70,3.86);
 box(store,1.92,.075,.13,gold,-2.33,2.43,3.86);
 box(store,2.15,.13,.40,trim,-2.33,.92,3.83);
 for(let i=0;i<3;i++){const xx=-2.94+i*.61;
  const chain=new T.Mesh(new T.TorusGeometry(.19,.026,6,18),new T.MeshStandardMaterial({color:0xd1ad62,metalness:.45,roughness:.38}));chain.position.set(xx,1.83,3.87);store.add(chain);
  const gem=new T.Mesh(new T.OctahedronGeometry(.125),new T.MeshStandardMaterial({color:[0x669cba,0x9d71a8,0x68a894][i],emissive:[0x1c5366,0x48235c,0x215948][i],emissiveIntensity:.55,roughness:.25}));gem.position.set(xx,1.58,3.90);store.add(gem);
 }
 // Frame the actual window, keeping its central opening completely clear for the cutscene.
 for(const xx of [1.32,3.08])box(store,.12,2.06,.18,gold,xx,1.69,3.77);
 box(store,1.88,.10,.40,trim,2.20,.67,3.75);
 box(store,1.88,.12,.24,trim,2.20,2.69,3.66);
 for(const xx of [-3.67,3.67]){
  box(store,.27,.36,.24,0x3b3029,xx,2.17,3.83);
  box(store,.21,.27,.20,0xd79952,xx,2.17,3.96,true);
  box(store,.33,.075,.30,trim,xx,2.37,3.95);
  box(store,.33,.075,.30,trim,xx,1.97,3.95);
 }
 roof(store,8.7,7.65,1.65,3.4,0x494f57);batchStatic(store);
 // One modest local light illuminates the real shopfront and the merchant, not the entire harbor.
 const shopLight=new T.PointLight(0xffce91,6,7,2);shopLight.position.set(0,2.65,4.55);store.add(shopLight);
 const windowLight=new T.PointLight(0xffd8a0,4.2,7,2);windowLight.position.set(0,2.6,-.6);store.add(windowLight);
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle='#513b30';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#cbad73';ctx.lineWidth=8;ctx.strokeRect(7,7,498,114);ctx.font='bold 44px Georgia';ctx.textAlign='center';ctx.fillStyle='#f2d38b';ctx.fillText('AMULETS',256,80);for(const x of [42,470]){ctx.beginPath();ctx.moveTo(x,38);ctx.lineTo(x+14,62);ctx.lineTo(x,86);ctx.lineTo(x-14,62);ctx.closePath();ctx.fillStyle='#99c9bd';ctx.fill();ctx.strokeStyle='#d1ad62';ctx.lineWidth=4;ctx.stroke();}const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const fallen=group(store,-3.0,.07,4.83);fallen.rotation.y=.24;box(fallen,2.85,.12,.79,0x513b30,0,0,0);const sign=new T.Mesh(new T.PlaneGeometry(2.7,.65),new T.MeshBasicMaterial({map:tex}));sign.rotation.x=-Math.PI/2;sign.position.y=.066;sign.userData.ownedTexture=tex;fallen.add(sign);store.userData.fieldProp=true;solid(VERTO_STORE.x,VERTO_STORE.z-4.4,8.3,7.95);
 points.push({id:'amuletShop',label:'Amulet Store',x:VERTO_STORE.x,z:VERTO_STORE.z,r:1.5,door:true});points.push({id:'vertoReturn',label:'Road to Lupen',x:0,z:-31,r:1.45,door:true});
 // Ordered lights along street shoulders, dock promenades and the pier, spaced for darkness.
 // One lamp per grass island between the three north-south streets and two cross streets.
 const landPatches=[[-29,-21.8,-32,-19.45],[-18.2,-3.1,-32,-19.45],[3.1,17.2,-32,-19.45],[20.8,29,-32,-19.45],[-29,-21.8,-14.55,-5.65],[-18.2,-8.7,-14.55,-5.65],[8.7,17.2,-14.55,-5.65],[20.8,29,-14.55,-5.65]];
 const patchLamps=[];for(const [x0,x1,z0,z1] of landPatches){const candidates=[];for(let x=x0+.55;x<x1-.45;x+=.5)for(let z=z0+.55;z<z1-.45;z+=.5){if(street(x,z,.25)||colliders.some(c=>Math.abs(c.x-x)<c.w+.65&&Math.abs(c.z-z)<c.d+.65))continue;candidates.push([x,z]);}candidates.sort((a,b)=>Math.abs(a[1]-(z1-.9))+Math.abs(a[0]-(x0+x1)/2)*.6-Math.abs(b[1]-(z1-.9))-Math.abs(b[0]-(x0+x1)/2)*.6);if(candidates.length)patchLamps.push(candidates[0]);}
 const lampPositions=[...patchLamps,[-2.4,-28],[2.4,-1],[-16,2.1],[8,2.1],[23.2,8],[-23,20.2],[-11,20.2],[11,20.2],[23,20.2],[-4.25,27.5],[4.25,32.5]];
 for(const [x,z] of lampPositions){if(colliders.some(c=>Math.abs(c.x-x)<c.w+.65&&Math.abs(c.z-z)<c.d+.65))continue;const l=lantern(root,x,z);l.userData.fieldProp=true;lamps.push(l);const glow=l.children.find(n=>n.isMesh&&n.material?.blending===T.AdditiveBlending);if(glow){glow.position.y=.12;glow.scale.set(1.7,1.7,1);glow.renderOrder=2;}solid(x,z,.68,.68);}
 // Batched dry grass blades on corrupted soil, with scattered bare trees and rocks from the Lokin route.
 const grassVerts=[],grassColors=[],grassMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1,flatShading:true});
 const empty=(x,z,pad)=>!street(x,z,pad)&&!colliders.some(c=>Math.abs(c.x-x)<c.w+pad&&Math.abs(c.z-z)<c.d+pad);
 for(let i=0;i<2900;i++){const x=-29+hash(i,70)*58,z=-31+hash(i,71)*29;if(!empty(x,z,.24)||hash(i,72)<.24)continue;const c=new T.Color([0x70664b,0x877653,0x514e3f,0x66634e][i%4]);for(let j=0;j<4;j++){const a=hash(i,j+80)*6.283,h=.10+hash(i,j+90)*.29,w=.025+hash(i,j+100)*.024,dx=Math.cos(a),dz=Math.sin(a);grassVerts.push(x-dz*w,.005,z+dx*w,x+dz*w,.005,z-dx*w,x+dx*h*.33,h,z+dz*h*.33);for(let k=0;k<3;k++)grassColors.push(c.r,c.g,c.b);}}
 const grassGeo=new T.BufferGeometry();grassGeo.setAttribute('position',new T.Float32BufferAttribute(grassVerts,3));grassGeo.setAttribute('color',new T.Float32BufferAttribute(grassColors,3));grassGeo.computeVertexNormals();const grass=new T.Mesh(grassGeo,grassMat);root.add(grass);
 const treeSpots=[];for(let i=0;i<300&&treeSpots.length<32;i++){const x=-29+hash(i,110)*58,z=-31+hash(i,111)*28;if(!empty(x,z,1.25)||treeSpots.some(([a,b])=>Math.hypot(a-x,b-z)<3.2)||Math.hypot(x,z+28)<5)continue;const size=.55+hash(i,112)*.58,g=deadTree(root,x,z,size,i+600);g.userData.fieldProp=true;batchStatic(g);treeSpots.push([x,z]);solid(x,z,.85*size,.85*size);}
 for(let i=0;i<56;i++){const x=-28+hash(i,120)*56,z=-30+hash(i,121)*28;if(empty(x,z,.50)){const m=rock(root,x,z,.15+hash(i,122)*.23);m.userData.fieldProp=true;}}
 // Dense layered dead woodland outside the playable town. Keep the entry lane open.
 const woodland=group(root);woodland.userData.fieldGround=true;
 const perimeterTrees=[];
 for(let j=0;j<5;j++)for(let i=-13;i<=13;i++){
  const x=i*3.65+(hash(i,j+130)-.5)*1.85,z=-34-j*3.5+(hash(i,j+140)-.5)*1.65;
  if(Math.abs(x)<4.6)continue;const size=1.0+hash(i,j+150)*.66;deadTree(woodland,x,z,size,i+j*27+900);perimeterTrees.push([x,z]);
 }
 for(const side of [-1,1])for(let j=0;j<10;j++)for(let i=0;i<3;i++){
  const x=side*(31.4+i*3.6+hash(i,j+160)*1.5),z=-31+j*3.45+(hash(i,j+170)-.5)*1.7;
  const size=1.0+hash(i,j+180)*.60;deadTree(woodland,x,z,size,side*100+i+j*3+1200);
 }
 // Interior entrance clusters frame the road without blocking the return trigger.
 for(const side of [-1,1])for(const [xx,z] of [[5.7,-30.2],[8.1,-31],[9.4,-28.8],[6.1,-24.8]]){
  const x=side*xx;if(colliders.some(c=>Math.abs(x-c.x)<c.w+.85&&Math.abs(z-c.z)<c.d+.85))continue;
  const size=1.03+hash(x,z)*.3,g=deadTree(root,x,z,size,Math.round(x*19+z*7));g.userData.fieldProp=true;batchStatic(g);solid(x,z,.85*size,.85*size);
 }
 batchStatic(woodland);
 // Far shore scenery and dock silhouettes conceal the finite playable footprint.
 const distant=group(root);distant.userData.fieldGround=true;
 for(const side of [-1,1]){
  box(distant,24,.24,5.8,0x554231,side*47,-.15,12);
  for(let i=0;i<6;i++)for(const z of [9.5,14.5])cyl(distant,.24,.29,1.8,0x44362a,side*(35+i*4.5),-.78,z,7);
  for(let i=0;i<4;i++){const x=side*(35+i*5);box(distant,4.8,.12,.12,0x745638,x,.77,14.8);box(distant,.18,1,.18,0x64482f,x-2.3,.45,14.8);}
 }
 batchStatic(distant);
 // Fishing props at the edges; leave spacious unobstructed pedestrian lanes.
 for(const [x,z] of [[-27,10.8],[-24,14.3],[26,5.3],[25,15.4]]){const g=group(root,x,0,z);g.userData.fieldProp=true;for(let i=0;i<2;i++)box(g,.68,.57,.66,0x74573f,i*.72,.285,0);for(const xx of [0,1.1])box(g,.07,1.48,.08,0x6c5137,xx,.74,-.65);for(let j=0;j<8;j++){const line=box(g,.023,1.22,.025,0x9f927b,.08+j*.14,.79,-.64);line.rotation.z=.25;}batchStatic(g);solid(x+.5,z,1.9,1.45);}
 const boats=[];for(const [x,z] of [[-10,29],[11,29],[29,27],[-30,27]]){const boat=group(sea,x,-.52,z),yaw=hash(x,z)*2;boat.rotation.y=yaw;box(boat,1.4,.43,3.8,0x6f4b35,0,0,0);for(const sign of [-1,1]){const bow=box(boat,1.02,.40,.85,0x725039,0,0,sign*2.03);bow.rotation.y=sign*.14;box(boat,.14,.34,3.6,0x92714c,sign*.65,.23,0);}for(let i=0;i<3;i++)box(boat,1.15,.1,.28,0x9b7954,0,.30,-1+i);batchStatic(boat);boats.push({boat,x,z,yaw,phase:hash(x,z)*6.28});}
 // Reuse the native card-battle enemy rigs and patrol/visibility contracts.
 const uniforms={center:{value:new T.Vector2()},fade:{value:0}},clearer=sceneClearer(root,uniforms,loot,{fullArena:true,exclude:[actors,sea,dock,paving,sand,shore]});
 const read=id=>Number(localStorage.getItem(storageKey+'.'+id))||0;
 const clear=(x,z)=>vertoWalkable(x,z)&&!colliders.some(c=>Math.abs(x-c.x)<c.w+.45&&Math.abs(z-c.z)<c.d+.45);
 const sight=(a,b)=>{for(let i=1;i<12;i++)if(!clear(a.x+(b.x-a.x)*i/12,a.z+(b.z-a.z)*i/12))return false;return true};
 function spawnEnemy(i,anchor,shadow){if(!clear(...anchor)){const initial=anchor;outer:for(let r=.5;r<=6;r+=.5)for(let a=0;a<16;a++){const q=[initial[0]+r*Math.cos(a*Math.PI/8),initial[1]+r*Math.sin(a*Math.PI/8)];if(clear(...q)){anchor=q;break outer;}}}let rig,model,mixer,play,look;const actor=group(actors);actor.position.set(anchor[0],0,anchor[1]);actor.rotation.y=i*1.7;const id=shadow?'shadowling'+i:'corrupt'+i;
  if(shadow){model=createShadowling(T);rig=model.root;rig.scale.setScalar(.9);let kind='Idle',time=0;mixer={update(dt){time+=dt;model.pose(kind,time)},stopAllAction(){}};play=k=>{if(k!==kind){kind=k;time=0}};look={variant:'shadowling',level:7};}
  else{rig=asset.scene.clone(true);rig.traverse(n=>{if(n.isMesh)n.material=Array.isArray(n.material)?n.material.map(m=>m.clone()):n.material.clone()});look={...CORRUPT_VARIANTS[i%CORRUPT_VARIANTS.length].look,level:7};const fields=Object.fromEntries(Object.entries(look).map(([k,value])=>[k,{value}]));for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:true};const cfg=configureWizardModel(T,{scene:rig},k=>fields[k]||(fields[k]={}));for(const f of Object.values(fields))f.oninput?.();corruptWizardModel(T,rig,cfg.staffNode,look.corruptStyle);mixer=new T.AnimationMixer(rig);let current=null,kind='';play=k=>{if(kind===k)return;const clip=T.AnimationClip.findByName(asset.animations,k)||T.AnimationClip.findByName(asset.animations,'Idle');const next=mixer.clipAction(clip).reset().play();if(current)current.crossFadeTo(next,.18,false);current=next;kind=k};}
  actor.add(rig);const cone=new T.Mesh(new T.CircleGeometry(4.1,28,Math.PI/2-.55,1.1),new T.MeshBasicMaterial({color:0xbc69df,opacity:.15,transparent:true,side:T.DoubleSide,depthWrite:false}));cone.rotation.x=Math.PI/2;cone.position.y=.17;actor.add(cone);play('Idle');rogues.push({id,actor,rig,model,mixer,play,look,anchor,cone,corrupt:true,ready:read(id),wait:0,goal:null});}
 [[-5,-23],[6,-22],[-20,-17],[19,-17],[-5,-5],[5,8],[-5,17],[22,13],[-17,13]].forEach((a,i)=>spawnEnemy(i,a,false));[[-8,-13],[8,-13],[-2,14],[2,27]].forEach((a,i)=>spawnEnemy(i,a,true));
 function patrol(r,dt){const p=r.actor.position;r.wait-=dt;if(!r.goal||r.wait<0){const x=r.anchor[0]+(Math.random()-.5)*7,z=r.anchor[1]+(Math.random()-.5)*7;r.goal=clear(x,z)?[x,z]:r.anchor;r.wait=3+Math.random()*4;}const dx=r.goal[0]-p.x,dz=r.goal[1]-p.z,d=Math.hypot(dx,dz);let moving=false;if(d>.12){const step=Math.min(d,dt*.9),x=p.x+dx/d*step,z=p.z+dz/d*step;if(clear(x,z)){p.x=x;p.z=z;r.actor.rotation.y=Math.atan2(dx,dz);moving=true;}else r.goal=null;}r.play(moving?'Walk':'Idle');r.mixer.update(dt);}
 function update(dt,p,allow,detect){for(const r of rogues){r.actor.visible=Date.now()>=r.ready;r.cone.visible=true;if(!r.actor.visible)continue;patrol(r,dt);const dx=p.x-r.actor.position.x,dz=p.z-r.actor.position.z,d=Math.hypot(dx,dz);if(allow&&d<4.1&&(d<.7||(dx*Math.sin(r.actor.rotation.y)+dz*Math.cos(r.actor.rotation.y))/Math.max(.01,d)>.85)&&sight(r.actor.position,p)){detect(r);return;}}}
 function restore(keys,won){clearer.finish();actors.visible=true;for(const r of rogues){if(keys.has(r.id)){r.actor.position.set(r.anchor[0],0,r.anchor[1]);r.goal=null;if(won){r.ready=Date.now()+60000;localStorage.setItem(storageKey+'.'+r.id,String(r.ready));}}r.actor.visible=Date.now()>=r.ready;r.cone.visible=true;}}
 return {root,actors,colliders,points,rogues,loot,bounds:{x:30,z:35},walkBounds:vertoWalkable,spawn:[0,-28],title:'Verto Pico · Fallen Harbor',tick(t){tide.value=t;for(const {boat,x,z,yaw,phase} of boats){boat.position.set(x+.13*Math.sin(t*.6+phase),-.52+.07*Math.sin(t*1.1+phase),z+.17*Math.cos(t*.55+phase));boat.rotation.set(.025*Math.sin(t*.9+phase),yaw+.025*Math.sin(t*.4+phase),.035*Math.cos(t*1.1+phase));}},update,fieldPatrol(dt,c,joined,admit){for(const r of rogues){r.cone.visible=false;r.actor.visible=!joined.has(r.id)&&Date.now()>=r.ready;if(!r.actor.visible)continue;patrol(r,dt);if(insideField(r.actor.position.x,r.actor.position.z,c)&&admit(r))r.actor.visible=false;}},prepareBattle(c,camera,slots){clearer.begin(c,camera,slots)},fadeBattle(v){clearer.fade(v)},restoreBattle(r,won,joined){restore(joined||new Set([r.id]),won)},beginSpectate(c){clearer.begin(c);clearer.fade(1)},endSpectate(keys,won){restore(keys,won)},dispose(){clearer.finish();waterMat.dispose();plankMat.dispose();texture.dispose();grassMat.dispose();for(const r of rogues)r.mixer.stopAllAction();}};
}
