import * as T from 'three';
import {mesh,box,cyl,group,rock,tree,lantern,batchStatic} from './sanctuary-3d-props.mjs?v=0.355.135';
import {FOREST_OFFSET,roadCenter,grassColor} from './sanctuary-3d-road.mjs?v=0.355.154';
const smooth=(a,b,x)=>{const t=T.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const corruption=x=>smooth(9,26,-x);
const specs=[
 {id:'frostPeak',name:'Frost Peak Mountains',points:[[roadCenter(25),-8],[3.8,-8.6],[7.4,-9.8],[13,-10],[23,-10.6],[39,-10]],block:[8.9,-10],dir:[1,0],sign:[3.6,-11.3]},
 {id:'lokin',name:'Lokin',points:[[roadCenter(37),4],[-4.2,4.2],[-9.4,5.5],[-15,6.6],[-22,6.2],[-30,3.8],[-42,1],[-56,-3]],dir:[-1,0],sign:[-3.4,1.1]},
 {id:'lupenKingdom',name:'Lupen Kingdom',points:[[roadCenter(46),13],[4,13.1],[8,14],[14,14.6],[25,14.4],[40,13.8]],block:[9.3,14.2],dir:[1,0],sign:[3.9,10.5]},
 {id:'vertoPico',name:'Verto Pico',points:null,block:[roadCenter(52),19],dir:[0,1],sign:[-2.8,16.2]}
];
const trails=specs.filter(s=>s.points).map(s=>{const curve=new T.CatmullRomCurve3(s.points.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal');return {...s,samples:curve.getSpacedPoints(Math.ceil(curve.getLength()*4))}});
export function branchDistance(x,z){let best=Infinity;for(const t of trails)for(const p of t.samples)best=Math.min(best,(p.x-x)**2+(p.z-z)**2);return Math.sqrt(best)}
export const trailClearance=(x,z)=>branchDistance(x,z)<2.9;
export function forestGrass(x,z){return grassColor(x,z+FOREST_OFFSET).lerp(new T.Color(0x37393b).lerp(new T.Color(0x292e32),.5+.45*Math.sin(x*.61+z*.43)),corruption(x)*.93)}
function makeTrail(root,t){
 const vertices=[],colors=[],lanes=10,n=t.samples.length-1;
 const get=(i,j)=>{const p=t.samples[i],u=j/lanes*2-1,q=t.samples[Math.min(n,i+1)].clone().sub(t.samples[Math.max(0,i-1)]).normalize(),half=1.95+.13*Math.sin(i*.32)+.085*Math.sin(i*1.43),x=p.x-q.z*u*half,z=p.z+q.x*u*half;
 const fade=corruption(x),edge=Math.pow(Math.abs(u),2.7),c=new T.Color(0x806347).lerp(new T.Color(0x433b38),fade).lerp(new T.Color(0xa58c65).lerp(new T.Color(0x68635a),fade),edge*.68);
 c.multiplyScalar(.95+.045*Math.sin(i*.81+j*2.3)+.055*Math.cos(i*.31-j));c.lerp(forestGrass(x,z),smooth(.82,1,Math.abs(u))*.76);vertices.push(x,.071,z);colors.push(c.r,c.g,c.b)};
 for(let i=0;i<n;i++)for(let j=0;j<lanes;j++){get(i,j);get(i,j+1);get(i+1,j+1);get(i,j);get(i+1,j+1);get(i+1,j)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();root.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})));
}
function limb(parent,a,b,r0,r1,color){const av=new T.Vector3(...a),bv=new T.Vector3(...b),d=bv.clone().sub(av);const m=mesh(parent,new T.CylinderGeometry(r1,r0,d.length(),6),color);m.position.copy(av).add(bv).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m}
export function deadTree(parent,x,z,size=1,seed=0){
 const g=group(parent,x,0,z);g.scale.setScalar(size);g.rotation.y=seed*2.399;const c=0x4c423f,d=0x675851;
 const trunk=[[0,0,0],[.06,1.45,-.05],[-.12,2.9,.1],[.19,4.15,.04],[.04,4.8,-.09]],r=[.31,.23,.16,.085,.015];
 for(let i=0;i<trunk.length-1;i++)limb(g,trunk[i],trunk[i+1],r[i],r[i+1],i%2?d:c);
 for(let j=0;j<5;j++){const a=j*2.4+seed*.4,h=1.3+j*.55,reach=1.05+(j%2)*.42,dx=Math.cos(a),dz=Math.sin(a),mid=[dx*reach*.7,h+.32,dz*reach*.7],end=[dx*reach,h+.99,dz*reach];limb(g,[0,h,0],mid,.12,.073,c);limb(g,mid,end,.073,.014,d);limb(g,mid,[dx*reach*.73+dz*.35,h+.94,dz*reach*.73-dx*.35],.046,.009,c)}
 for(let j=0;j<4;j++){const a=j*Math.PI/2;limb(g,[0,.22,0],[Math.cos(a)*.65,.04,Math.sin(a)*.65],.15,.025,c)}return g;
}
function barrier(root,s,colliders){
 const [x,z]=s.block,[dx,dz]=s.dir,g=group(root,x,0,z);g.rotation.y=Math.atan2(dx,dz);
 for(let k=0;k<3;k++){const trunk=group(g,(k-1)*.35,.35+k*.19,(k-1)*.67);trunk.rotation.y=(k-1)*.27;
  limb(trunk,[-3.4,0,0],[3.35,.11,0],.37,.23,0x594439);limb(trunk,[-3.46,0,0],[-3.48,0,0],.33,.33,0xa28059);
  for(let i=0;i<5;i++){const a=-2.5+i*1.16,sign=i%2?1:-1;limb(trunk,[a,.02,0],[a+.5,.50,sign*.75],.13,.065,0x594439);limb(trunk,[a+.5,.50,sign*.75],[a+.9,.67,sign*1.14],.065,.015,0x715849)}
 }
 if(dx)colliders.push({x,z,w:1.15,d:4.35});else colliders.push({x,z,w:4.35,d:1.15});
 for(const side of [-1,1]){const xx=x-dz*side*4.1,zz=z+dx*side*4.1;tree(root,xx,zz,1.2);colliders.push({x:xx,z:zz,w:.6,d:.6});rock(root,xx+dx*.45,zz+dz*.45,.55)}
}
function sign(root,s,colliders){
 const [x,z]=s.sign,g=group(root,x,0,z),dir=s.dir[0]<0?'WEST':s.dir[0]>0?'EAST':'SOUTH';
 cyl(g,.085,.12,2.3,0x73513a,0,1.15,0,6);box(g,2.8,.64,.14,0x694935,0,1.95,0);box(g,2.88,.06,.21,0x9b8059,0,2.28,0);box(g,2.88,.06,.21,0x473329,0,1.63,0);
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const c=canvas.getContext('2d');c.fillStyle='#76533b';c.fillRect(0,0,512,128);c.strokeStyle='#bd9861';c.lineWidth=5;c.strokeRect(5,5,502,118);c.fillStyle='#f3dfb0';c.textAlign='center';c.font='bold '+(s.name.length>16?33:43)+'px Georgia';c.fillText(s.name,256,56,475);c.font='bold 26px Georgia';c.fillText(dir+(s.block?'  ·  BLOCKED':''),256,99);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const panel=new T.Mesh(new T.PlaneGeometry(2.74,.62),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));panel.position.set(0,1.95,.081);panel.userData.ownedTexture=tex;g.add(panel);colliders.push({x,z,w:.22,d:.24});
}
export function addRouteHub(root,colliders,lamps){
 const props=group(root),points=[];
 for(const t of trails)makeTrail(root,t);
 for(const s of specs){sign(root,s,colliders);if(s.block){barrier(props,s,colliders);const [x,z]=s.block;points.push({id:s.id,label:s.name+' · Road blocked',x:x-s.dir[0]*1.85,z:z-s.dir[1]*1.85,r:1.65,blocked:true})}}
 for(const [x,z] of [[5.1,-6.1],[5.3,11],[-5,7.9],[-10.3,2.8],[-15.8,9.2],[-21.7,3.5],[-28.2,6.5],[-35,0],[-43,3.4],[-50,-4.9]]){
  const l=lantern(root,x,z),base=l.userData.flicker,fade=corruption(x);
  if(fade>.05){const flame=l.children.find(n=>n.isGroup&&n.position.y===2.23),glow=l.children.find(n=>n.isMesh&&n.material?.blending===T.AdditiveBlending);
   l.userData.flicker=t=>{base(t);const pulse=Math.pow(Math.max(0,Math.sin(t*1.67+x*.8)*Math.sin(t*2.9+z)),6),stutter=.5+.5*Math.sin(t*31+x*3);const strength=1-fade*(.40+.55*pulse)*(.65+.35*stutter);if(flame)flame.scale.multiplyScalar(Math.max(.10,strength));if(glow)glow.material.opacity*=strength;};
  }
  lamps.push({x,z,root:l});if(x>=-32&&x<=12)colliders.push({x,z,w:.43,d:.43});
 }
 let seed=8831;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<85;i++){const x=-12-rand()*47,z=-23+rand()*53;if(branchDistance(x,z)<3.1)continue;const sz=.60+rand()*.7;if(rand()<corruption(x)){const g=group(props,x,0,z);limb(g,[0,0,0],[.04,.42*sz,.03],.23*sz,.18*sz,0x4e4039);limb(g,[0,.10,0],[.58*sz,.03,.12],.10*sz,.01,0x66564c);}}
 batchStatic(props);return points;
}
export function routeWalkable(x,z){if(x<-30.8||x>11.5||z<-22||z>21.8)return false;if(x<-12&&branchDistance(x,z)>9.4)return false;if(x>8.9&&Math.abs(z+10)<4.4)return false;if(x>9.3&&Math.abs(z-14.2)<4.4)return false;if(z>19&&Math.abs(x-roadCenter(52))<4.4)return false;return true}
