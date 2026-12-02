import * as T from 'three';
import {mesh,box,cyl,group,rock,lantern,roof,batchStatic} from './sanctuary-3d-props.mjs?v=0.355.135';
import {deadTree,forestGrass} from './sanctuary-3d-routes.mjs?v=0.355.174';
import {earthMaterial} from './sanctuary-3d-road.mjs?v=0.355.173';
import {fieldProp,sceneClearer,insideField} from './sanctuary-3d-field.mjs?v=0.355.248';
import {configureWizardModel} from './wizard-3d-model.mjs?v=0.355.135';
import {CORRUPT_VARIANTS,corruptWizardModel} from './wizard-3d-corrupt.mjs?v=0.355.159';
import {createShadowling} from './shadowling-3d.mjs?v=0.355.166';
import {createHalaGhoul} from './hala-ghoul-3d.mjs?v=0.355.220';
import {YELVIN_LOOK,applyYelvinModel} from './yelvin-3d.mjs?v=0.355.193';
export const CHAPEL_ENTRY=[0,12.2],CHAPEL_STAIRS=[9,-12],MAZE_ENTRY=[-12,12],BOSS_GATE=[12,-12],BOSS_ENTRY=[0,10.5],HALA_GATE=[-7.2,-7.2],REST_GATE=[7.2,7.2];
export function mazeWalls(){
 const n=6,step=4.8,origin=-12,visited=new Set(),open=new Set(),key=(a,b)=>[a,b].sort().join(':');
 let seed=93421;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const visit=(x,z)=>{const id=z*n+x;visited.add(id);const dirs=[[1,0],[-1,0],[0,1],[0,-1]];for(let i=3;i>0;i--){const j=Math.floor(rnd()*(i+1));[dirs[i],dirs[j]]=[dirs[j],dirs[i]];}for(const [dx,dz] of dirs){const xx=x+dx,zz=z+dz,to=zz*n+xx;if(xx<0||xx>=n||zz<0||zz>=n||visited.has(to))continue;open.add(key(id,to));visit(xx,zz);}};
 visit(0,5);const walls=[];for(let z=0;z<n;z++)for(let x=0;x<n;x++){const cx=origin+x*step,cz=origin+z*step,id=z*n+x;if(x<n-1&&!open.has(key(id,id+1)))walls.push({x:cx+step/2,z:cz,w:.22,d:step/2+.22});if(z<n-1&&!open.has(key(id,id+n)))walls.push({x:cx,z:cz+step/2,w:step/2+.22,d:.22});}return walls;
}
export function buildChapel(asset,kind,storageKey,preview=false,partySize=1){
 const root=new T.Group(),actors=group(root),scenery=group(root),colliders=[],rogues=[],loot=[],points=[],lamps=[];
 const maze=kind==='chapelBasement',rest=kind==='chapelRest',hala=kind==='halaChamber',boss=kind==='chapelBoss'||hala,bounds={x:rest?4.5:maze?14.1:14,z:rest?5:maze?14.1:16},townWalkable=(x,z)=>Math.abs(x)<=bounds.x&&Math.abs(z)<=bounds.z;
 const uniforms={center:{value:new T.Vector2()},fade:{value:0}},clearer=sceneClearer(root,uniforms,loot,{fullArena:true,exclude:[actors]});
 const anchors=maze||boss||rest?[]:[[-10,3],[9,-7]],shadowAnchors=maze||hala||rest?[]:boss?[[5,-5],[-5,-5],[7,-1]].slice(0,Math.min(3,partySize)):[[-9,-7],[10,8],[0,-1]];
 const mazeTextures=[],mazeMaterials=[];let wallIndex=0;
 // Hand-painted stone atlas: staggered wear, chipped edges, irregular grout and branching fractures.
 // One horizontal mesh keeps the original walkable floor clear of the raised battle ring.
 function stoneAtlas(wall=false){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;const ctx=canvas.getContext('2d');
  let seed=wall?94173:23847;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  ctx.fillStyle='#25232a';ctx.fillRect(0,0,1024,1024);
  const cols=wall?4:5,rows=wall?8:5,w=1024/cols,h=1024/rows;
  const palettes=wall?['#565257','#615a57','#504e55','#685f59']:['#686465','#56565b','#605b59','#73706a','#575252'];
  for(let j=0;j<rows;j++)for(let i=-1;i<cols;i++){
   const x=i*w+(wall&&j%2?w/2:0),y=j*h,gap=3+rnd()*3;
   const pts=[[x+gap+3,y+gap],[x+w-gap-5,y+gap],[x+w-gap,y+gap+7],[x+w-gap-2,y+h-gap-5],[x+w-gap-10,y+h-gap],[x+gap+6,y+h-gap-1],[x+gap,y+h-gap-9],[x+gap+1,y+gap+5]];
   ctx.save();ctx.beginPath();pts.forEach(([a,b],k)=>k?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.clip();
   ctx.fillStyle=palettes[Math.floor(rnd()*palettes.length)];ctx.fillRect(x,y,w,h);
   const shade=ctx.createLinearGradient(x,y,x+w,y+h);shade.addColorStop(0,'#cfc4a832');shade.addColorStop(.45,'#6e686000');shade.addColorStop(1,'#211d29aa');ctx.fillStyle=shade;ctx.fillRect(x,y,w,h);
   for(let n=0;n<180;n++){const a=x+rnd()*w,b=y+rnd()*h;ctx.fillStyle=rnd()<.5?'#211e2424':'#c5b9a31b';ctx.fillRect(a,b,1+rnd()*7,1+rnd()*4);}
   for(let n=0;n<5;n++){const a=x+rnd()*w,b=y+rnd()*h,rx=14+rnd()*65;const dirt=ctx.createRadialGradient(a,b,0,a,b,rx);dirt.addColorStop(0,n%2?'#31291f90':'#24272b80');dirt.addColorStop(1,'#322d2800');ctx.fillStyle=dirt;ctx.fillRect(a-rx,b-rx,2*rx,2*rx);}
   if(rnd()<.63){let a=x+rnd()*w,b=y-5;const path=[[a,b]];for(let k=0;k<8;k++){a+=(rnd()-.48)*w*.24;b+=h*(.09+rnd()*.12);path.push([a,b]);}
    const draw=(color,width,dx=0,dy=0)=>{ctx.beginPath();path.forEach(([px,py],k)=>k?ctx.lineTo(px+dx,py+dy):ctx.moveTo(px+dx,py+dy));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();};
    draw('#b0a18c55',3,2,1);draw('#222128bc',1.8+rnd()*1.8);
    const p=path[3];ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(p[0]+w*.14,p[1]+h*.12);ctx.lineTo(p[0]+w*.27,p[1]+h*.08);ctx.strokeStyle='#2a252bb0';ctx.lineWidth=1.3;ctx.stroke();}
   ctx.restore();ctx.beginPath();ctx.moveTo(x+gap+4,y+gap+2);ctx.lineTo(x+w-gap-6,y+gap+2);ctx.strokeStyle='#b2a99b60';ctx.lineWidth=2;ctx.stroke();
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;mazeTextures.push(tex);return tex;
 }
 const floor=group(root);floor.userData.fieldGround=true;
 const floorSize=boss?[42,42]:[Math.ceil(bounds.x*2/1.2)*1.2,Math.ceil(bounds.z*2/1.2)*1.2];
 const stone=stoneAtlas();stone.repeat.set(floorSize[0]/6,floorSize[1]/6);
 const floorMat=new T.MeshStandardMaterial({map:stone,roughness:1});mazeMaterials.push(floorMat);
 const floorMesh=new T.Mesh(new T.PlaneGeometry(...floorSize),floorMat);floorMesh.rotation.x=-Math.PI/2;floorMesh.position.y=-.009;floor.add(floorMesh);
 const basement=maze||rest||boss;
 // Continuous aged lime plaster rather than another stone-tile pattern.
 function plasterAtlas(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;const ctx=canvas.getContext('2d');
  let seed=712331;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  ctx.fillStyle=hala?'#918783':rest?'#b2a38c':'#a99d8b';ctx.fillRect(0,0,1024,1024);
  for(let i=0;i<170;i++){const x=rnd()*1024,y=rnd()*1024,r=30+rnd()*155;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%3===0?'#453f3970':i%3===1?'#cfc2a94c':'#786d5544');g.addColorStop(1,'#635a4900');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
  // Rising damp along the base and thin old water streaks.
  const damp=ctx.createLinearGradient(0,600,0,1024);damp.addColorStop(0,'#49423800');damp.addColorStop(.7,'#57534465');damp.addColorStop(1,'#302e29b8');ctx.fillStyle=damp;ctx.fillRect(0,600,1024,424);
  for(let i=0;i<45;i++){const x=rnd()*1024,y=rnd()*850,w=8+rnd()*30,h=45+rnd()*260;const g=ctx.createLinearGradient(x,y,x+w,y);g.addColorStop(0,'#4f483a00');g.addColorStop(.5,'#554b3833');g.addColorStop(1,'#4f483a00');ctx.fillStyle=g;ctx.fillRect(x,y,w,h);}
  // A few localized irregular spalls expose original reddish masonry.
  for(let i=0;i<6;i++){const x=45+rnd()*730,y=90+rnd()*735,w=70+rnd()*175,h=45+rnd()*135;
   const p=[[x,y+h*.24],[x+w*.19,y],[x+w*.48,y+h*.08],[x+w*.76,y+h*.03],[x+w,y+h*.33],[x+w*.84,y+h*.64],[x+w*.93,y+h*.82],[x+w*.45,y+h],[x+w*.08,y+h*.76]];
   const trace=()=>{ctx.beginPath();p.forEach(([a,b],k)=>k?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();};
   ctx.save();trace();ctx.clip();ctx.fillStyle='#403835';ctx.fillRect(x,y,w,h);
   const bw=57,bh=28;for(let row=0;row<=Math.ceil(h/bh);row++)for(let col=-1;col<=Math.ceil(w/bw);col++){ctx.fillStyle=['#796054','#66534b','#8b6c59'][Math.floor(rnd()*3)];ctx.fillRect(x+col*bw+(row%2)*bw*.5+2,y+row*bh+2,bw-4,bh-4);}ctx.restore();
   trace();ctx.strokeStyle='#4d453c99';ctx.lineWidth=5;ctx.stroke();trace();ctx.strokeStyle='#ded0b277';ctx.lineWidth=2;ctx.stroke();}
  for(let i=0;i<24;i++){let x=rnd()*1024,y=rnd()*1024;ctx.beginPath();ctx.moveTo(x,y);let branch;for(let j=0;j<5;j++){x+=(rnd()-.5)*45;y+=8+rnd()*29;ctx.lineTo(x,y);if(j===2)branch=[x,y];}ctx.strokeStyle='#3d363285';ctx.lineWidth=.7+rnd()*1.7;ctx.stroke();if(i%3===0){ctx.beginPath();ctx.moveTo(...branch);ctx.lineTo(branch[0]+23,branch[1]+11);ctx.lineTo(branch[0]+36,branch[1]+34);ctx.lineWidth=.9;ctx.stroke();}}
  for(let i=0;i<7500;i++){ctx.fillStyle=rnd()<.5?'#322c2719':'#e9ddc01c';ctx.fillRect(rnd()*1024,rnd()*1024,1+rnd()*3,1+rnd()*3);}
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;mazeTextures.push(tex);return tex;
 }
 const stoneWall=basement?plasterAtlas():stoneAtlas(true);
 const wallSurface=new T.MeshStandardMaterial({map:stoneWall,roughness:1,side:T.DoubleSide});mazeMaterials.push(wallSurface);
 function artworkTexture(kind){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const ctx=canvas.getContext('2d');let seed=kind*1291+2468;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  if(kind!==3){
   ctx.fillStyle=['#65594f','#4c5550','#5d4c51'][kind];ctx.fillRect(0,0,512,256);
   for(let x=0;x<512;x+=32){ctx.fillStyle='#241f2466';ctx.fillRect(x,0,2,256);ctx.strokeStyle='#9d866344';ctx.lineWidth=1;for(let y=18;y<256;y+=42){ctx.beginPath();ctx.moveTo(x+16,y-10);ctx.quadraticCurveTo(x+30,y,x+16,y+10);ctx.quadraticCurveTo(x+2,y,x+16,y-10);ctx.stroke();}}
   for(let k=0;k<17;k++){let x=rand()*512,y=rand()*256;ctx.fillStyle=k%2?'#343033aa':'#77706a88';ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<7;j++)ctx.lineTo(x+(rand()-.5)*80,y+(rand()-.5)*68);ctx.fill();}
   ctx.fillStyle='#302d2f';ctx.fillRect(0,224,512,32);ctx.fillStyle='#6c6054';ctx.fillRect(0,225,512,3);
   for(let k=0;k<8;k++){let x=rand()*512,y=rand()*256;ctx.strokeStyle='#17191ce0';ctx.lineWidth=1.5+rand();ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<7;j++){x+=(rand()-.5)*25;y+=rand()*13;ctx.lineTo(x,y);}ctx.stroke();ctx.beginPath();ctx.moveTo(x-8,y-12);ctx.lineTo(x+16,y-27);ctx.stroke();}
   for(let k=0;k<1800;k++){ctx.fillStyle=rand()<.5?'#17151919':'#d2bc9420';ctx.fillRect(rand()*512,rand()*256,1+rand()*3,1+rand()*2);}
  }else{
   const g=ctx.createRadialGradient(256,100,8,256,110,215);g.addColorStop(0,'#756250');g.addColorStop(1,'#181820');ctx.fillStyle=g;ctx.fillRect(0,0,512,256);
   ctx.fillStyle='#272630';ctx.beginPath();ctx.moveTo(108,256);ctx.quadraticCurveTo(150,143,221,140);ctx.lineTo(291,140);ctx.quadraticCurveTo(380,153,405,256);ctx.fill();
   ctx.fillStyle='#918274';ctx.beginPath();ctx.ellipse(256,100,36,53,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#352e31';ctx.beginPath();ctx.moveTo(212,109);ctx.lineTo(200,53);ctx.lineTo(240,26);ctx.lineTo(294,42);ctx.lineTo(310,111);ctx.lineTo(286,65);ctx.lineTo(229,64);ctx.fill();
   ctx.fillStyle='#28242a';ctx.fillRect(234,96,11,4);ctx.fillRect(266,96,11,4);ctx.strokeStyle='#473639';ctx.beginPath();ctx.moveTo(245,129);ctx.lineTo(269,129);ctx.stroke();
   ctx.fillStyle='#9c80574d';for(let k=0;k<90;k++)ctx.fillRect(rand()*512,rand()*256,rand()*10,1);
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;mazeTextures.push(tex);return tex;
 }
 const wallMaps=basement?[0,1,2,3].map(artworkTexture):[];
 function paintingAtlas(kind){
  const c=document.createElement('canvas');c.width=320;c.height=400;const ctx=c.getContext('2d');let seed=9031+kind*431;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const g=ctx.createRadialGradient(160,145,8,160,210,260);g.addColorStop(0,['#988464','#6d7775','#867b66'][kind]);g.addColorStop(1,'#282728');ctx.fillStyle=g;ctx.fillRect(0,0,320,400);
  const poly=(color,pts)=>{ctx.fillStyle=color;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();};
  if(kind===0){ // An old sanctuary warden.
   poly('#494a43',[[30,400],[58,260],[122,224],[198,224],[270,271],[290,400]]);
   poly('#7e6a4b',[[111,227],[160,270],[207,227],[184,330],[142,330]]);
   ctx.fillStyle='#b09a78';ctx.beginPath();ctx.ellipse(160,160,47,66,0,0,Math.PI*2);ctx.fill();
   poly('#51413a',[[109,170],[101,112],[130,76],[190,79],[217,119],[205,178],[192,124],[135,119]]);
   poly('#b7a88d',[[125,183],[158,209],[194,182],[182,246],[156,258],[133,233]]);
   ctx.fillStyle='#332e2a';ctx.fillRect(134,155,12,4);ctx.fillRect(174,155,12,4);
  }else if(kind===1){ // A ruined cathedral against a faded sky.
   poly('#545c56',[[0,255],[52,199],[105,236],[164,183],[220,232],[270,196],[320,245],[320,400],[0,400]]);
   poly('#3d3b40',[[68,340],[68,174],[105,132],[105,85],[122,50],[140,85],[140,160],[206,160],[206,111],[229,70],[251,112],[251,340]]);
   poly('#a38b65',[[150,340],[150,260],[175,225],[200,260],[200,340]]);
   for(const x of [104,229]){ctx.fillStyle='#8e8570';ctx.fillRect(x-6,184,12,53);}
  }else{ // A faded botanical study of a medicinal branch.
   ctx.strokeStyle='#625642';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(130,340);ctx.quadraticCurveTo(210,210,158,64);ctx.stroke();
   for(let i=0;i<9;i++){const y=90+i*26,x=160+Math.sin(i*.45)*20,d=i%2?1:-1;poly(i%3?'#68715b':'#8d8764',[[x,y],[x+d*52,y-28],[x+d*77,y-16],[x+d*37,y+14]]);}
   ctx.strokeStyle='#a59677';ctx.strokeRect(18,18,284,364);
  }
  for(let i=0;i<1800;i++){ctx.fillStyle=rand()<.5?'#251f201c':'#d0c3a719';ctx.fillRect(rand()*320,rand()*400,1+rand()*3,1+rand()*4);}
  for(let i=0;i<11;i++){let x=rand()*320,y=rand()*400;ctx.strokeStyle='#c2ac842c';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<4;j++){x+=(rand()-.5)*13;y+=rand()*15;ctx.lineTo(x,y);}ctx.stroke();}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;mazeTextures.push(tex);return tex;
 }
 const paintingMats=basement?[0,1,2].map(i=>{const m=new T.MeshStandardMaterial({map:paintingAtlas(i),roughness:1});mazeMaterials.push(m);return m;}):[];
 const paperMats=wallMaps.map(map=>{const m=new T.MeshStandardMaterial({map,roughness:1,side:T.DoubleSide});mazeMaterials.push(m);return m});
 const frameMat=new T.MeshStandardMaterial({color:0x332721,roughness:1}),borderMat=new T.MeshStandardMaterial({color:0x8e724a,roughness:1});mazeMaterials.push(frameMat,borderMat);
 function framedPicture(parent,x,y,z,yaw,w,h,kind,tilt=0){
  const g=group(parent,x,y,z);g.rotation.y=yaw;
  const holder=group(g);holder.rotation.z=tilt;
  holder.add(new T.Mesh(new T.BoxGeometry(w,h,.055),frameMat));
  const art=new T.Mesh(new T.PlaneGeometry(w-.11,h-.11),paintingMats[kind%paintingMats.length]);art.position.z=.035;holder.add(art);
  for(const side of [-1,1]){const hbar=new T.Mesh(new T.BoxGeometry(w,.055,.055),borderMat);hbar.position.set(0,side*(h/2-.026),.038);holder.add(hbar);const vbar=new T.Mesh(new T.BoxGeometry(.055,h-.09,.055),borderMat);vbar.position.set(side*(w/2-.026),0,.038);holder.add(vbar);}
  return g;
 }
 function detailWall(g,x,z,w,d,height){
  const ix=wallIndex++,long=w>d,span=long?w:d;
  if(span<1.3)return;
  for(const side of [-1,1]){
   const px=x+(long?0:side*(w/2+.026)),pz=z+(long?side*(d/2+.026):0),yaw=long?(side===1?0:Math.PI):side*Math.PI/2;
   const geo=new T.PlaneGeometry(span-.04,height-.06),uv=geo.attributes.uv;
   for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*span/4.8,1-(1-uv.getY(k))*height/2.35);
   const face=new T.Mesh(geo,wallSurface);face.position.set(px,height/2,pz);face.rotation.y=yaw;g.add(face);
   if(basement&&height>1.5){
    // Dark timber skirting interrupts the plaster without repeating floor grout.
    box(g,long?span-.05:.06,.13,long?.06:span-.05,0x514339,px,.075,pz);
    if(maze&&span>2.2&&ix%3===1)framedPicture(g,px+(long?.42:side*.042),1.49,pz+(long?side*.042:.42),yaw,.72,.86,ix%3,ix%2?.045:-.035);
    if(!maze&&span>5){const n=rest?3:5;for(let j=0;j<n;j++){const along=(j-(n-1)/2)*span/(n+1);
     framedPicture(g,px+(long?along:side*.044),1.48+(j%2)*.14,pz+(long?side*.044:along),yaw,j%2?.76:1.04,j%2?.92:1.24,(ix+j)%3,j%2?.045:-.035);}}
   }
  }
 }
 function wall(x,z,w,d,height=2.35){
  const g=fieldProp(root,x,z);
  box(g,w,height,d,basement?0xa29584:0x61616b,x,height/2,z);
  box(g,w+.06,.10,d+.06,basement?0x776c60:0x81808a,x,height+.025,z);
  if(!basement)for(let i=1;i<Math.ceil(height/.48);i++)box(g,w+.02,.025,d+.02,0x44444c,x,i*.48,z);
  batchStatic(g);detailWall(g,x,z,w,d,height);colliders.push({x,z,w:w/2,d:d/2});
 }
 // Near walls are low cutaways so the angled game camera never hides corridors.
 wall(-bounds.x-.22,0,.44,bounds.z*2+.6);wall(bounds.x+.22,0,.44,bounds.z*2+.6,.72);wall(0,-bounds.z-.22,bounds.x*2,.44);wall(0,bounds.z+.22,bounds.x*2,.44,.72);
 function gate(id,x,z,label,stairs=false){points.push({id,x,z,r:1.1,door:true,label});const g=group(root,x,0,z);g.userData.fieldProp=true;if(stairs){for(let i=0;i<5;i++)box(g,2.5,.13+i*.09,.42,0x76737b,0,.05+i*.045,(i-2)*.40);box(g,2.9,.08,2.3,0x27242d,0,.025,0);}else{box(g,3,.12,.85,0x8d7964,0,.06,0);for(const s of [-1,1])box(g,.32,2.4,.36,0x9b8b7c,s*1.3,1.2,0);box(g,2.95,.28,.36,0x9b8b7c,0,2.35,0);box(g,2.25,2.15,.12,0x27212f,0,1.1,-.13);}}
 if(maze){for(const c of mazeWalls())wall(c.x,c.z,c.w*2,c.d*2,2.35);gate('chapel',...MAZE_ENTRY,'Stairs up',true);gate('yelvinGate',...BOSS_GATE,'Corrupt Yelvin’s chamber');gate('halaGate',...HALA_GATE,'Locked chamber');gate('chapelRest',...REST_GATE,'Rest chamber');}
 else if(rest){gate('chapelBasement',0,4.1,'Return to maze');const bed=group(root,-1.7,0,-1.4);box(bed,1.55,.26,2.25,0x514239,0,.32,0);box(bed,1.42,.18,2.08,0x77736e,0,.53,0);box(bed,1.32,.13,.52,0x9b9990,0,.67,-.66);box(bed,1.52,.82,.12,0x493b34,0,.46,-1.12);for(const x of [-.63,.63])for(const z of [-.93,.93])box(bed,.13,.33,.13,0x493a2e,x,.16,z);colliders.push({x:-1.7,z:-1.4,w:.8,d:1.15});points.push({id:'mazeBed',label:'Rest',x:-1.7,z:-1.4,r:2.1,bed:{x:-1.7,z:-1.4,y:.75,foot:1.0}});}
 else if(boss){const platform=fieldProp(root,0,-7);platform.userData.clearForBattle=true;box(platform,19,.16,6,0x66616b,0,.08,-7);for(const x of [-10,10]){const pillar=fieldProp(root,x,-8);cyl(pillar,.35,.48,3.6,0x65606a,x,1.8,-8);mesh(pillar,new T.OctahedronGeometry(.45),0x7d419e,x,3.8,-8,true);}gate('chapelBasement',0,14,'Return to maze');}
 else{
  const stage=fieldProp(root,0,-10);box(stage,17,.32,5,0x756b68,0,.16,-10);box(stage,4,.8,1.5,0x75645b,0,.72,-11.4);box(stage,4.6,.14,1.9,0xa59b87,0,1.18,-11.4);
  for(const x of [-5,5]){cyl(stage,.14,.24,1.2,0x7d664d,x,.78,-11.3);mesh(stage,new T.ConeGeometry(.13,.3,5),0xb68c4a,x,1.48,-11.3,true);}
  box(stage,1.05,3.5,.15,0x8b7e74,0,2,-15);box(stage,2.8,.46,.18,0x8b7e74,0,2.85,-14.9);
  batchStatic(stage);colliders.push({x:0,z:-11.4,w:2.1,d:.8});
  for(const side of [-1,1])for(let i=0;i<6;i++){const x=side*5.6,z=-5+i*2.65,g=fieldProp(root,x,z);box(g,6,.16,.86,0x695044,x,.65,z);box(g,6,.60,.16,0x57433c,x,.96,z+.39);for(const k of [-1,1])box(g,.22,.65,.8,0x4d3b35,x+k*2.65,.32,z);batchStatic(g);colliders.push({x,z,w:3,d:.46});}
  for(const s of [-1,1])for(let z=-12;z<13;z+=6){const g=group(root,s*13.6,0,z);box(g,.48,2.6,.5,0x807b78,0,1.3,0);box(g,.12,1.35,.9,0x584273,-s*.28,1.65,0,true);}
  gate('chapelExit',0,14,'Chapel entrance');gate('chapelBasement',...CHAPEL_STAIRS,'Basement stairs',true);
 }
 // Small architectural props sit beside walls, not in the maze's traversable centers.
 function candle(g,x,y,z,short=false){
  cyl(g,.11,.16,.07,0x756147,x,y+.035,z);const h=short?.15:.27;
  cyl(g,.052,.066,h,0xafa48b,x,y+.07+h/2,z,7);
  const flame=mesh(g,new T.OctahedronGeometry(.073),0xffae5d,x,y+h+.15,z,true);flame.scale.set(.65,1.45,.65);
  const baseY=flame.position.y;return t=>{flame.scale.y=1.3+.25*Math.sin(t*12+x*7+z);flame.position.y=baseY+.01*Math.sin(t*17+z);};
 }
 function sconce(x,z,yaw){
  const g=group(root,x,0,z);g.rotation.y=yaw;g.userData.fieldProp=true;
  box(g,.20,.54,.075,0x3b3536,0,1.65,0);
  box(g,.10,.10,.26,0x766047,0,1.51,.15);cyl(g,.16,.10,.10,0x806747,0,1.58,.27);
  const flick=candle(g,0,1.62,.27);g.userData.flicker=flick;
 }
 function rubble(x,z,n=4){
  const g=group(root,x,0,z);g.userData.fieldProp=true;
  for(let i=0;i<n;i++){const r=mesh(g,new T.DodecahedronGeometry(.08+(i%3)*.046,0),[0x5e595a,0x4b4b51,0x726b62][i%3],Math.sin(i*2.4)*.32,.035,Math.cos(i*2.4)*.24);r.scale.set(1.4,.45,1);r.rotation.y=i*1.8;}batchStatic(g);
 }
 function table(x,z,w=1.15,d=.58){
  const g=group(root,x,0,z);g.userData.fieldProp=true;
  box(g,w,.12,d,0x635044,0,.82,0);
  for(const a of [-1,1])for(const b of [-1,1])box(g,.12,.78,.12,0x493e36,a*(w/2-.09),.39,b*(d/2-.08));
  colliders.push({x,z,w:w/2,d:d/2});return g;
 }
 function book(g,x,y,z,angle=0,color=0x653f44){const b=group(g,x,y,z);b.rotation.y=angle;box(b,.24,.075,.36,color);box(b,.21,.047,.32,0xa29a80,0,0,.015);box(b,.024,.075,.35,color,-.11,0,0);}
 function urn(g,x,z,s=1){const u=group(g,x,0,z);u.scale.setScalar(s);cyl(u,.24,.16,.13,0x74665d,0,.07,0);cyl(u,.20,.28,.42,0x6a5b51,0,.34,0);cyl(u,.12,.20,.18,0x87776a,0,.64,0);cyl(u,.19,.15,.07,0x51484a,0,.75,0);}
 function wallShelf(x,z,w=2){
  const g=group(root,x,0,z);g.userData.fieldProp=true;
  for(const a of [-1,1])box(g,.11,1.84,.48,0x493c35,a*(w/2-.06),.92,0);
  for(const y of [.16,.76,1.36,1.84])box(g,w,.10,.46,0x635044,0,y,0);
  for(let i=0;i<10;i++){const xx=-w/2+.18+(i%5)*.27,y=i<5?.82:.22;box(g,.14,.22+(i%3)*.09,.26,[0x5e4448,0x536259,0x77694e][i%3],xx,y+.16,0);}
  box(g,.52,.22,.34,0x66564b,.47,1.53,0);colliders.push({x,z,w:w/2,d:.24});
 }
 if(maze){
  // Deterministic alternating sconces and small floor fragments along existing maze walls.
  mazeWalls().forEach((c,i)=>{const long=c.w>c.d,sign=i%2?1:-1;
   if(i%3===0)sconce(c.x+(long?0:sign*(c.w+.06)),c.z+(long?sign*(c.d+.06):0),long?(sign===1?0:Math.PI):sign*Math.PI/2);
   if(i%2===0)rubble(c.x+(long?.65:sign*(c.w+.31)),c.z+(long?sign*(c.d+.31):.65),3+i%3);
  });
  for(const [x,z] of [MAZE_ENTRY,BOSS_GATE,HALA_GATE,REST_GATE]){const g=group(root,x-1.48,0,z-.24);g.userData.fieldProp=true;cyl(g,.16,.29,.63,0x63554b,0,.315,0);g.userData.flicker=candle(g,0,.63,0);}
 }
 if(rest){
  const night=table(-3.25,-1.6,.75,.68);night.userData.flicker=candle(night,-.17,.89,0);book(night,.17,.93,.06,.18,0x4d5a55);
  wallShelf(2.75,-4.45,2.15);
  const rug=group(root,.5,0,-.5);rug.userData.fieldProp=true;box(rug,1.75,.012,2.6,0x57484a,0,.004,0);for(const x of [-.76,.76])box(rug,.065,.012,2.48,0x847058,x,.011,0);for(const z of [-1.19,1.19])box(rug,1.55,.012,.065,0x847058,0,.011,z);
  for(const x of [-3.6,3.6])sconce(x,-4.86,0);rubble(3.75,3.5,4);
 }
 if(boss){
  for(const z of [-11,-2,8]){sconce(-13.98,z,Math.PI/2);rubble(-13.0,z+1.25,5);const g=group(root,13.0,0,z);g.userData.fieldProp=true;cyl(g,.12,.29,.72,0x61564f,0,.36,0);g.userData.flicker=candle(g,0,.72,0);rubble(12.8,z+1.25,4);}
  for(const x of [-8.4,8.4]){
   const altar=group(root,x,0,-11.9);altar.userData.fieldProp=true;
   if(hala){box(altar,1.45,.20,2.35,0x68616b,0,.10,0);box(altar,1.19,.58,2.05,0x58535d,0,.49,0);box(altar,1.42,.14,2.30,0x79717a,0,.85,0);box(altar,.11,.035,.90,0x93858b,0,.94,0);box(altar,.60,.035,.11,0x93858b,0,.94,-.20);colliders.push({x,z:-11.9,w:.73,d:1.18});}
   else{box(altar,1.55,.24,1.02,0x74665e,0,.12,0);box(altar,.95,.66,.72,0x534d51,0,.52,0);box(altar,1.72,.16,1.13,0x82736c,0,.92,0);book(altar,0,1.05,.04,.17,0x53415e);altar.userData.flicker=candle(altar,.55,1.01,-.27);colliders.push({x,z:-11.9,w:.86,d:.57});}
   const debris=group(root,x,0,-14.2);debris.userData.fieldProp=true;urn(debris,-.35,0,.8);urn(debris,.35,.14,.57);batchStatic(debris);
  }
 }
 // Additional room-specific detail. Keep all tall scenery in the arena fade system.
 function brokenCrate(x,z,yaw){
  const g=group(root,x,0,z);g.userData.fieldProp=true;g.rotation.y=yaw;
  box(g,.67,.12,.53,0x554336,0,.06,0);
  for(let i=0;i<3;i++){const plank=box(g,.66-i*.12,.075,.11,0x77604a,0,.19+i*.065,-.17+i*.15);plank.rotation.y=(i-1)*.23;plank.rotation.z=i===1?.18:0;}
  batchStatic(g);
 }
 function web(x,z,y,yaw){
  const g=group(root,x,y,z);g.userData.fieldProp=true;g.rotation.y=yaw;const verts=[];
  const seg=(a,b)=>verts.push(a[0],a[1],0,b[0],b[1],0);
  const ray=i=>[.64*Math.cos(i*Math.PI/12),-.64*Math.sin(i*Math.PI/12)];
  for(let i=0;i<=6;i++)seg([0,0],ray(i));
  for(const r of [.25,.48,.72,1])for(let i=0;i<6;i++){const a=ray(i),b=ray(i+1);seg(a.map(v=>v*r),b.map(v=>v*r));}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  const m=new T.LineBasicMaterial({color:0xb3afa5,transparent:true,opacity:.39,depthWrite:false});mazeMaterials.push(m);g.add(new T.LineSegments(geo,m));
 }
 if(rest){
  const clutter=group(root,2.6,0,3.9);clutter.userData.fieldProp=true;urn(clutter,0,0,.7);urn(clutter,.52,.16,.47);
  const shelf=group(root,0,1.12,-4.93);shelf.userData.fieldProp=true;box(shelf,1.42,.09,.34,0x67503d,0,0,.16);for(const x of [-.53,.53])box(shelf,.08,.28,.10,0x4c4036,x,-.14,.12);
  book(shelf,-.32,.09,.14,.14,0x6b4847);book(shelf,-.28,.17,.15,-.2,0x5b6253);shelf.userData.flicker=candle(shelf,.46,.05,.17,true);
  web(-4.39,-4.93,2.27,0);brokenCrate(3.75,3.6,-.2);
 }
 if(boss){
  web(-13.9,-15.93,2.28,0);web(-13.96,15.1,2.28,Math.PI/2);
  brokenCrate(-12.5,11.8,.24);brokenCrate(12.5,12.2,-.32);
  if(hala){
   for(const x of [-11.6,11.6]){const g=group(root,x,0,-15.84);g.userData.fieldProp=true;
    box(g,.18,.23,.10,0x4e4540,0,2.04,0);for(let j=0;j<8;j++){const link=mesh(g,new T.TorusGeometry(.075,.014,5,10),0x5d5550,0,1.91-j*.12,.085);link.rotation.y=j%2?Math.PI/2:0;link.scale.y=1.25;}
   }
  }else{
   for(const x of [-6.2,6.2]){const g=group(root,x,0,-14.7);g.userData.fieldProp=true;box(g,.65,.22,.55,0x59483c,0,.11,0);book(g,0,.27,0,.2,0x4f454e);book(g,.16,.35,.02,-.3,0x6d4c3d);g.userData.flicker=candle(g,-.2,.22,-.12,true);}
  }
 }
 // Stable floor visibility mask: softly darken hidden geometry instead of cutting holes through it.
 const maskSize=128,maskExtent=17,maskData=maze?new Uint8Array(maskSize*maskSize*4):null;
 const mask=maze?new T.DataTexture(maskData,maskSize,maskSize,T.RGBAFormat):null;
 let lastSightX=Infinity,lastSightZ=Infinity;
 if(maze){
  mask.minFilter=mask.magFilter=T.LinearFilter;mask.needsUpdate=true;
  const materials=new Set(),clones=new Map();root.traverse(n=>{if(!n.isMesh)return;const clone=m=>{if(!clones.has(m)){const q=m.clone();clones.set(m,q);materials.add(q);mazeMaterials.push(q)}return clones.get(m)};n.material=Array.isArray(n.material)?n.material.map(clone):clone(n.material);});
  for(const m of materials){
   const prior=m.onBeforeCompile.bind(m),cache=m.customProgramCacheKey.bind(m);
   m.onBeforeCompile=shader=>{prior(shader);shader.uniforms.mazeSight={value:mask};
    shader.vertexShader='varying vec2 mazeXZ;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nmazeXZ=(modelMatrix*vec4(transformed,1.0)).xz;');
    shader.fragmentShader='uniform sampler2D mazeSight; varying vec2 mazeXZ;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>','#include <fog_fragment>\nfloat sight=texture2D(mazeSight,(mazeXZ+vec2(17.0))/34.0).r; gl_FragColor.rgb=mix(vec3(0.015,0.012,0.022),gl_FragColor.rgb,smoothstep(0.08,0.95,sight));');
   };m.customProgramCacheKey=()=>cache()+'-maze-sight-v2';m.needsUpdate=true;
  }
 }
 function sightClear(ax,az,bx,bz){
  const dx=bx-ax,dz=bz-az;
  for(const c of colliders){
   let lo=0,hi=1;
   for(const [p,d,min,max] of [[ax,dx,c.x-c.w,c.x+c.w],[az,dz,c.z-c.d,c.z+c.d]]){
    if(Math.abs(d)<1e-8){if(p<min||p>max){lo=2;break;}continue;}
    const t1=(min-p)/d,t2=(max-p)/d;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(lo>hi)break;
   }
   if(lo<=hi&&lo<.97&&hi>0&&Math.hypot(dx,dz)*(1-lo)>.42)return false;
  }return true;
 }
 function updateSight(p){
  if(!maze||Math.hypot(p.x-lastSightX,p.z-lastSightZ)<.16)return;
  lastSightX=p.x;lastSightZ=p.z;
  for(let z=0;z<maskSize;z++)for(let x=0;x<maskSize;x++){
   const wx=(x+.5)*2*maskExtent/maskSize-maskExtent,wz=(z+.5)*2*maskExtent/maskSize-maskExtent,d=Math.hypot(wx-p.x,wz-p.z);
   const visible=d<10&&sightClear(p.x,p.z,wx,wz),i=(z*maskSize+x)*4;
   maskData[i]=maskData[i+1]=maskData[i+2]=visible?Math.round(255*Math.min(1,(10-d)/2)):0;maskData[i+3]=255;
  }mask.needsUpdate=true;
 }
 const bases=new Set();asset.scene.traverse(n=>{if(n.isMesh)bases.add(n.geometry)});
 const readCooldown=id=>{if(preview)return 0;try{return Number(localStorage.getItem(storageKey+'.'+id))||0}catch{return 0}};
 const setCooldown=(id,ms)=>{if(preview)return;try{localStorage.setItem(storageKey+'.'+id,String(Date.now()+ms))}catch{}};
 const clear=(x,z)=>townWalkable(x,z)&&!colliders.some(c=>Math.abs(x-c.x)<c.w+.4&&Math.abs(z-c.z)<c.d+.4);
 const lineClear=(a,b)=>!colliders.some(c=>{for(let i=1;i<12;i++){const t=i/12;if(Math.abs(a.x+(b.x-a.x)*t-c.x)<c.w&&Math.abs(a.z+(b.z-a.z)*t-c.z)<c.d)return true}return false});
 function spawnCorrupt(i,anchor){
  const rig=asset.scene.clone(true),materials=new Map();rig.traverse(n=>{if(n.isMesh){const copy=m=>{if(!materials.has(m))materials.set(m,m.clone());return materials.get(m)};n.material=Array.isArray(n.material)?n.material.map(copy):copy(n.material)}});
  const look={...CORRUPT_VARIANTS[i%CORRUPT_VARIANTS.length].look},fields={};for(const [k,v] of Object.entries(look))fields[k]={value:v};for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:true};
  const cfg=configureWizardModel(T,{scene:rig},k=>fields[k]||(fields[k]={}));for(const f of Object.values(fields))f.oninput?.();corruptWizardModel(T,rig,cfg.staffNode,look.corruptStyle);
  const actor=group(actors);actor.add(rig);actor.position.set(anchor[0],0,anchor[1]);actor.rotation.y=i*1.7+Math.PI/2;
  const cone=new T.Mesh(new T.CircleGeometry(4.1,28,Math.PI/2-.55,1.10),new T.MeshBasicMaterial({color:0xbc69df,opacity:.15,transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3}));cone.rotation.x=Math.PI/2;cone.position.y=.17;cone.renderOrder=3;actor.add(cone);
  const mixer=new T.AnimationMixer(rig);let current=null,clip='';const play=name=>{if(clip===name)return;const next=mixer.clipAction(T.AnimationClip.findByName(asset.animations,name));next.reset().play();if(current)current.crossFadeTo(next,.18,false);current=next;clip=name};
  const id='corrupt'+(i+9);return {id,corrupt:true,actor,rig,cone,look,anchor:anchor.slice(),mixer,play,goal:null,wait:0,ready:readCooldown(id)};
 }
 for(let i=0;i<anchors.length;i++)rogues.push(spawnCorrupt(i,anchors[i]));
 for(let i=0;i<shadowAnchors.length;i++){
  const anchor=shadowAnchors[i],model=createShadowling(T),actor=group(actors);actor.add(model.root);actor.position.set(anchor[0],0,anchor[1]);actor.rotation.y=i*1.6;model.root.scale.setScalar(.82);
  const cone=new T.Mesh(new T.CircleGeometry(4.1,28,Math.PI/2-.55,1.10),new T.MeshBasicMaterial({color:0xbc69df,opacity:.15,transparent:true,side:T.DoubleSide,depthWrite:false}));cone.rotation.x=Math.PI/2;cone.position.y=.17;actor.add(cone);
  let kind='Idle',time=0;const id='shadowling'+i;
  rogues.push({id,corrupt:true,actor,rig:model.root,model,cone,look:{variant:'shadowling'},anchor:anchor.slice(),mixer:{update(dt){time+=dt;model.pose(kind,time)},stopAllAction(){}},play(name){if(kind!==name){kind=name;time=0}},goal:null,wait:0,ready:readCooldown(id)});
 }

 if(hala){const model=createHalaGhoul(T),actor=group(actors),cone=group(actor);actor.add(model.root);actor.position.set(0,0,-5);cone.visible=false;let time=0;rogues.unshift({id:'halaGhoul',actor,rig:model.root,model,cone,look:{variant:'halaGhoul'},anchor:[0,-5],mixer:{update(dt){time+=dt;model.pose('Idle',time)},stopAllAction(){}},play(){},ready:readCooldown('halaGhoul'),corrupt:true});}
  else if(boss){const rig=asset.scene.clone(true);rig.traverse(n=>{if(n.isMesh)n.material=Array.isArray(n.material)?n.material.map(m=>m.clone()):n.material.clone()});
  const look={...YELVIN_LOOK},fields={};for(const [k,v] of Object.entries(look))fields[k]={value:v};for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:true};
  const cfg=configureWizardModel(T,{scene:rig},k=>fields[k]||(fields[k]={}));for(const f of Object.values(fields))f.oninput?.();applyYelvinModel(T,rig,cfg.staffNode);
  const actor=group(actors);actor.add(rig);actor.position.set(0,0,-5);actor.rotation.y=0;rig.scale.setScalar(1.15);const cone=group(actor);cone.visible=false;
  const mixer=new T.AnimationMixer(rig);let clip='',current=null;const play=name=>{if(clip===name)return;const anim=T.AnimationClip.findByName(asset.animations,name)||T.AnimationClip.findByName(asset.animations,'Idle');const next=mixer.clipAction(anim);next.reset().play();if(current)current.crossFadeTo(next,.18,false);current=next;clip=name;};
  const y={id:'yelvin',actor,rig,cone,look,anchor:[0,-5],mixer,play,ready:readCooldown('yelvin'),corrupt:true};rogues.unshift(y);for(const r of rogues){r.cone.visible=false;r.play('Idle');}
 }
 function patrol(r,dt){
  const p=r.actor.position;r.wait-=dt;
  if(!r.goal||r.wait<0){const x=r.anchor[0]+(Math.random()-.5)*9,z=r.anchor[1]+(Math.random()-.5)*9;r.goal=clear(x,z)?[x,z]:r.anchor;r.wait=3+Math.random()*4}
  const dx=r.goal[0]-p.x,dz=r.goal[1]-p.z,d=Math.hypot(dx,dz);let walking=false;
  if(d>.15){const yaw=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(yaw-r.actor.rotation.y),Math.cos(yaw-r.actor.rotation.y));r.actor.rotation.y+=delta*Math.min(1,dt*5);const distance=Math.min(d,dt*.85),x=p.x+dx/d*distance,z=p.z+dz/d*distance;if(clear(x,z)){p.x=x;p.z=z;walking=true}else r.goal=null}
  r.play(walking?'Walk':'Idle');r.mixer.update(dt);
 }
 function update(dt,player,allow,detect){
  updateSight(player);
  if(boss){for(const r of rogues){r.actor.visible=Date.now()>=r.ready;r.cone.visible=false;r.mixer.update(dt);}return;}
  for(const r of rogues){r.actor.visible=Date.now()>=r.ready;r.cone.visible=true;if(!r.actor.visible)continue;patrol(r,dt);
   const p=r.actor.position,px=player.x-p.x,pz=player.z-p.z,dist=Math.hypot(px,pz),dot=(px*Math.sin(r.actor.rotation.y)+pz*Math.cos(r.actor.rotation.y))/Math.max(dist,.001);
   if(allow&&dist<4.1&&(dist<.65||dot>Math.cos(.55))&&lineClear(p,player)){detect(r);return}
  }
 }
 function fieldPatrol(dt,center,joined,admit){
  if(boss){for(const r of rogues)r.actor.visible=false;return;}
  for(const r of rogues){r.cone.visible=false;if(joined.has(r.id)){r.actor.visible=false;continue}r.actor.visible=Date.now()>=r.ready;if(!r.actor.visible)continue;patrol(r,dt);if(insideField(r.actor.position.x,r.actor.position.z,center)){admit(r);r.actor.visible=false}}
 }

 return {root,actors,colliders,points,rogues,loot,bounds,walkBounds:townWalkable,spawn:rest?[0,2.6]:maze?[-12,10.3]:boss?BOSS_ENTRY.slice():CHAPEL_ENTRY.slice(),title:rest?'Lokin Cathedral · Rest Chamber':maze?'Lokin Chapel · Catacombs':hala?'Lokin Cathedral · Hala’s Chamber':boss?'Lokin Chapel · Corrupt Yelvin':'Lokin Chapel · Nave',tick:()=>{},update,fieldPatrol,prepareBattle(center,camera,slots){clearer.begin(center,camera,slots)},fadeBattle(amount){clearer.fade(amount)},restoreBattle(rogue,won,joined){clearer.finish();for(const r of rogues){r.actor.position.set(r.anchor[0],0,r.anchor[1]);r.goal=null;r.wait=0;if(won&&(boss||joined?.has(r.id)||r===rogue)){r.ready=Date.now()+(boss?86400000:60000);setCooldown(r.id,boss?86400000:60000);}r.actor.visible=Date.now()>=r.ready;r.cone.visible=!boss;}},dispose(){mask?.dispose();for(const t of mazeTextures)t.dispose();for(const m of mazeMaterials)m.dispose();clearer.finish();for(const r of rogues)r.mixer.stopAllAction();}};
}
