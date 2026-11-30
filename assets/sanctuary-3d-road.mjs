import * as T from 'three';
import {mesh,group,rock,tree,lantern,batchStatic} from './sanctuary-3d-props.mjs?v=0.355.135';
// Both maps use this world-space road. Forest local Z + 33 = Sanctuary Z.
export const FOREST_OFFSET=33;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const hash=(x,z,n=0)=>{const v=Math.sin(x*127.1+z*311.7+n*74.7)*43758.5453;return v-Math.floor(v)};
export function roadCenter(z){return smooth(12,21,z)*Math.sin((z-13)*.16)*.55 + smooth(55,85,z)*10*Math.sin((z-55)*.045)}
export function roadWidth(z){return 1.05+smooth(15,24,z)*( .99+.17*Math.sin((z-33)*.67)+.10*Math.sin((z-33)*2.8))}
export function grassColor(x,z){const v=.5+.25*Math.sin(x*.57+z*.23)+.20*Math.cos(z*.63-x*.18);return new T.Color(0x354e42).lerp(new T.Color(0x59795b),clamp(v,0,1))}
// A single seamless world-space dirt grain for sanctuary and corrupted roads.
// Baked once, mipmapped and anisotropic: no screen-space blur or moving noise.
let earthTexture;
export function earthGrain(){
 if(earthTexture)return earthTexture;
 const n=512,data=new Uint8Array(n*n*4);
 const cell=(x,z,scale,salt)=>{const ix=((x%scale)+scale)%scale,iz=((z%scale)+scale)%scale;return hash(ix,iz,salt)};
 const noise=(x,z,scale,salt)=>{const a=x*scale/n,b=z*scale/n,ix=Math.floor(a),iz=Math.floor(b),u=a-ix,v=b-iz;return (cell(ix,iz,scale,salt)*(1-u)+cell(ix+1,iz,scale,salt)*u)*(1-v)+(cell(ix,iz+1,scale,salt)*(1-u)+cell(ix+1,iz+1,scale,salt)*u)*v};
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const coarse=noise(x,y,9,11),fine=noise(x,y,29,21),grain=noise(x,y,103,31);
  // Small irregular angular grains and larger packed-earth patches; contrast
  // survives the mobile camera without a busy high-frequency shimmer.
  const fleck=grain>.73?-38:grain<.22?19:0;
  const v=Math.round(clamp(230+(coarse-.5)*55+(fine-.5)*57+(grain-.5)*32+fleck,125,255));
  const k=(y*n+x)*4;data[k]=data[k+1]=data[k+2]=v;data[k+3]=255;
 }
 const tex=new T.DataTexture(data,n,n,T.RGBAFormat);tex.name='Seamless packed earth detail';tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=16;tex.colorSpace=T.NoColorSpace;tex.needsUpdate=true;return earthTexture=tex;
}
export function earthMaterial(geometry,mapPoint=(x,z)=>[x,z],road=false){
 const p=geometry.getAttribute('position'),uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){const [x,z]=mapPoint(p.getX(i),p.getZ(i));uv[i*2]=x/4.8;uv[i*2+1]=z/4.8}
 geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
 return new T.MeshStandardMaterial({vertexColors:true,map:earthGrain(),roughness:1,flatShading:true,side:road?T.DoubleSide:T.FrontSide,polygonOffset:road,polygonOffsetFactor:road?-1:0,polygonOffsetUnits:road?-2:0});
}
// Same earth palette at every junction; corruption changes color, not material.
export function packedDirtColor(x,z,d,decay,ground,coverage=1){
 const edge=smooth(-.31,.03,d),alpha=coverage*(1-smooth(-.07,.24,d));
 const c=new T.Color(0x87694c).lerp(new T.Color(0x51453e),decay).lerp(new T.Color(0xa58c65).lerp(new T.Color(0x61564b),decay),edge*.44);
 const mottling=.98+.06*Math.sin(x*5.2+z*2.3)+.045*Math.cos(z*3.1-x*1.6)+.055*Math.sin(x*1.8-z*2.7)*Math.cos(x*2.9+z*.83);
 return c.multiplyScalar(mottling).lerp(ground,1-alpha);
}
export function addConnectingRoad(root,offset,minZ,maxZ,stoneMin=9,drawDirt=true){
 const verts=[],cols=[],lanes=24;
 function vertex(i,j){const z=i/5,u=j/lanes*2-1,w=roadWidth(z),x=roadCenter(z)+u*(w+.36)+.025*Math.sin(i*.8+j*2.6)*Math.abs(u);verts.push(x,.059,z-offset);
  const d=Math.abs(x-roadCenter(z))-w,c=packedDirtColor(x,z,d,0,grassColor(x,z),smooth(12,17,z));cols.push(c.r,c.g,c.b)}
 for(let i=Math.ceil(Math.max(12,minZ)*5);i<Math.floor(maxZ*5);i++)for(let j=0;j<lanes;j++){vertex(i,j);vertex(i,j+1);vertex(i+1,j+1);vertex(i,j);vertex(i+1,j+1);vertex(i+1,j)}
 const road=new T.BufferGeometry();road.setAttribute('position',new T.Float32BufferAttribute(verts,3));road.setAttribute('color',new T.Float32BufferAttribute(cols,3));road.computeVertexNormals();if(drawDirt)root.add(new T.Mesh(road,earthMaterial(road,(x,z)=>[x,z+offset],true)));else road.dispose();
 const paving=group(root),r=.30,dx=Math.sqrt(3)*r,dz=.45,colors=[0x96988d,0x838c87,0xa9a69a,0x767f79,0xb0aa9b,0x8f9388];
 for(let row=Math.ceil(Math.max(stoneMin,minZ)/dz);row*dz<=Math.min(24,maxZ);row++){const z=row*dz,fade=smooth(15,24,z);for(let col=-6;col<=6;col++){const x=(col+(Math.abs(row)%2)*.5)*dx;if(Math.abs(x-roadCenter(z))>Math.min(roadWidth(z),1.11+.25*fade)+.07*Math.sin(x*5.9+z*3.8)||hash(col,row,1)<fade*.98)continue;
 const sh=new T.Shape();for(let k=0;k<6;k++){const a=Math.PI/6+k*Math.PI/3+(hash(col,row,k+3)-.5)*.06,rr=r*(.77+hash(col,row,k+13)*.12)*(1-.30*fade);k?sh.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):sh.moveTo(Math.cos(a)*rr,Math.sin(a)*rr)}sh.closePath();
 const geo=new T.ExtrudeGeometry(sh,{depth:.046+hash(col,row,27)*.012,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.009,bevelThickness:.012});geo.rotateX(-Math.PI/2);mesh(paving,geo,colors[Math.floor(hash(col,row,31)*colors.length)],x,z<12?.019:.065,z-offset);
 }}
 // Deterministic pebbles along the extended dirt verge, not floating decals.
 for(let i=Math.ceil(Math.max(16,minZ)*13);i<Math.floor(maxZ*13);i++){const z=i/13+(hash(i,0,1)-.5)*.08,u=(hash(i,0,2)<.5?-1:1)*(.35+hash(i,0,3)*.62),x=roadCenter(z)+u*roadWidth(z),q=.035+hash(i,0,4)*.075;
 const m=mesh(paving,new T.DodecahedronGeometry(q,0),[0x9b8c72,0x716d60,0xb1a084,0x826b4d][i%4],x,.086,z-offset);m.scale.set(1.4,.38,.9);m.rotation.y=hash(i,0,5)*6.28}
 batchStatic(paving);
}
export function addEntranceScenery(root,offset,colliders,lamps=[],exclude=()=>false,propParent=null){
 const decor=group(root);
 for(const sign of [-1,1]){
  for(let i=0;i<6;i++){const z=12.5+i*3.2+hash(sign,i,42)*1.1,x=sign*(4.7+hash(sign,i,43)*2.2+(i%2)*1.4),s=.93+hash(sign,i,44)*.5;if(exclude(x,z-offset))continue;tree(propParent?propParent(x,z-offset):decor,x,z-offset,s);colliders.push({x,z:z-offset,w:.48*s,d:.48*s});}
  for(let i=0;i<4;i++){const x=sign*(3.7+i*1.62),z=13.65+.18*Math.sin(x*.8),s=.83+hash(sign,i,65)*.3;if(exclude(x,z-offset))continue;rock(propParent?propParent(x,z-offset):decor,x,z-offset,s);colliders.push({x,z:z-offset,w:s*.83,d:s*.66})}
 }
 batchStatic(decor);
 for(const [x,z] of [[1.85,10.3],[-2.25,17.2],[2.95,24.1]]){if(exclude(x,z-offset))continue;const lamp=lantern(propParent?propParent(x,z-offset):root,x,z-offset);lamps.push({x,z:z-offset,root:lamp});colliders.push({x,z:z-offset,w:.43,d:.43})}
}
