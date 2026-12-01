import * as T from 'three';
import {mesh,box,cyl,group,batchStatic} from './sanctuary-3d-props.mjs?v=0.355.135';
function ring(p,r,t,color,y,glow=false){const m=mesh(p,new T.TorusGeometry(r,t,4,48),color,0,y,0,glow);m.rotation.x=-Math.PI/2;return m}
function radial(p,r,a,y,w,h,d,color,glow=false){const m=box(p,w,h,d,color,Math.sin(a)*r,y,Math.cos(a)*r,glow);m.rotation.y=a;return m}
function rune(p,x,y,z,a,c){const g=group(p,x,y,z);g.rotation.y=a;const b=box(g,.055,.018,.30,c,0,0,0,true);b.rotation.y=.45;const q=box(g,.055,.018,.30,c,0,0,0,true);q.rotation.y=-.45;box(g,.19,.019,.044,c,0,0,.11,true);}
export function buildShrine(root,colliders,points,x=12,z=-4,id='shrine'){
 const g=group(root,x,0,z),base=group(g);
 const slate=0x546a77,stone=0x8b9f9b,edge=0xb4b6a4,gold=0x9a936e,magic=0x69d8ed;
 cyl(base,2.27,2.36,.18,slate,0,.09,0,12);cyl(base,2.03,2.20,.16,stone,0,.26,0,12);
 cyl(base,1.87,1.96,.06,0x465c70,0,.37,0,12);
 ring(base,1.68,.032,gold,.417);ring(base,1.47,.024,magic,.418,true);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;radial(base,2.12,a,.34,.48,.055,.19,edge);rune(base,Math.sin(a)*1.58,.429,Math.cos(a)*1.58,a,magic)}
 // Tiered crystal pedestal and four short, carved focusing pillars.
 cyl(base,.78,.91,.17,edge,0,.48,0,8);cyl(base,.49,.61,.57,slate,0,.85,0,8);cyl(base,.68,.51,.15,gold,0,1.17,0,8);cyl(base,.45,.62,.10,0x3d6879,0,1.29,0,8);
 for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2,px=Math.sin(a)*1.25,pz=Math.cos(a)*1.25;
  cyl(base,.27,.37,.16,edge,px,.48,pz,6);cyl(base,.18,.25,.71,slate,px,.91,pz,6);cyl(base,.25,.18,.11,gold,px,1.31,pz,6);
  mesh(base,new T.OctahedronGeometry(.19),magic,px,1.56,pz,true);colliders.push({x:x+px,z:z+pz,w:.24,d:.24});
 }
 // Tall broken-circle portal arch at the rear, assembled from stone voussoirs.
 const arch=group(base,0,0,-1.43);for(const s of [-1,1]){box(arch,.50,.24,.58,edge,s*1.02,.45,0);box(arch,.32,1.38,.43,slate,s*1.02,1.24,0);box(arch,.44,.17,.50,gold,s*1.02,1.94,0);}
 for(let i=0;i<9;i++){const a=i*Math.PI/8,m=box(arch,.48,.35,.48,i%2?stone:slate,Math.cos(a)*1.02,1.99+Math.sin(a)*1.02,0);m.rotation.z=a-Math.PI/2;}
 mesh(arch,new T.OctahedronGeometry(.19),magic,0,3.18,.02,true);
 for(const s of [-1,1])colliders.push({x:x+s*1.02,z:z-1.43,w:.30,d:.28});
 // Front approach steps, low enough to walk up, with matching trim.
 box(base,1.34,.10,.45,slate,0,.05,2.24);box(base,1.23,.20,.34,stone,0,.10,2.05);
 batchStatic(base);
 const crystal=group(g,0,1.91,0);
 const gem=mesh(crystal,new T.OctahedronGeometry(.66),0x54c5e8,0,0,0,true);gem.scale.set(.77,1.18,.77);
 const halo=ring(crystal,.78,.018,magic,0,true);halo.rotation.x=-Math.PI/2+.23;
 const motes=[];for(let i=0;i<6;i++)motes.push(mesh(g,new T.OctahedronGeometry(.045),0xafe8f2,0,0,0,true));
 colliders.push({x,z,w:.80,d:.80});
 points.push({id,label:'Teleportation Shrine',x,z:z+1.37,r:1.25});
 return t=>{crystal.position.y=1.93+Math.sin(t*1.6)*.12;crystal.rotation.y=t*.52;halo.rotation.z=t*.7;for(let i=0;i<motes.length;i++){const a=t*.55+i*Math.PI/3;motes[i].position.set(Math.sin(a)*(.87+i%2*.20),1.38+i*.18+.13*Math.sin(t*2+i),Math.cos(a)*(.87+i%2*.20))}};
}
export function buildBattleground(root,colliders,points){
 const x=8.5,z=7.2,g=group(root,x,0,z),stone=0x929b97,slate=0x59676e,gold=0xb49a6b,blue=0x405f85;
 cyl(g,4.48,4.64,.14,stone,0,.07,0,16);cyl(g,4.04,4.12,.10,slate,0,.19,0,16);
 // Distinct stone slabs around the perimeter and a carved circular floor.
 ring(g,3.65,.036,0x9ca7a4,.245);ring(g,3.40,.024,gold,.247);ring(g,1.72,.024,0x91a1a3,.248);
 for(let i=0;i<16;i++){const a=i*Math.PI/8;radial(g,4.20,a,.18,.91,.12,.42,i%2?0x9aa49e:0x7e8a86);if(i%4===0)rune(g,Math.sin(a)*3.54,.261,Math.cos(a)*3.54,a,0xa9bfc4)}
 // Low walls with carved caps; open north/west approaches are clear.
 for(let i=0;i<16;i++){if([0,1,7,8,11,12,13].includes(i))continue;const a=i*Math.PI/8;radial(g,4.28,a,.39,1.20,.46,.35,slate);radial(g,4.28,a,.66,1.27,.10,.43,stone);const px=x+Math.sin(a)*4.28,pz=z+Math.cos(a)*4.28;colliders.push({x:px,z:pz,w:.45,d:.45})}
 for(const s of [-1,1]){
  const px=s*2.75,pz=-2.7;const pole=group(g,px,.24,pz);cyl(pole,.13,.24,.16,stone,0,.08,0,6);cyl(pole,.065,.095,2.45,0x594739,0,1.35,0,8);box(pole,1.05,.07,.09,gold,0,2.48,0);box(pole,.90,1.28,.07,blue,0,1.77,.02);box(pole,.9,.09,.08,gold,0,1.13,.03);const emblem=box(pole,.30,.30,.09,0xd0bd91,0,1.79,.075);emblem.rotation.z=Math.PI/4;mesh(pole,new T.OctahedronGeometry(.13),gold,0,2.68,0);colliders.push({x:x+px,z:z+pz,w:.22,d:.22});
 }
 // Registration table: a physical interactable with a ledger, ink, scrolls and banner.
 const desk=group(g,0,.24,0);
 for(const px of [-.83,.83])for(const pz of [-.36,.36])box(desk,.15,.84,.15,0x5d4331,px,.42,pz);
 box(desk,1.84,.14,.86,0x674b37,0,.71,0);box(desk,2.08,.15,1.06,0xae8958,0,.91,0);box(desk,1.28,.51,.075,blue,0,.51,.46);box(desk,1.3,.075,.085,gold,0,.27,.47);
 const crest=box(desk,.24,.24,.085,gold,0,.53,.51);crest.rotation.z=Math.PI/4;
 for(const s of [-1,1]){box(desk,.31,.045,.46,0xeee1bc,s*.16,1.015,0);for(let i=0;i<5;i++)box(desk,.23,.008,.015,0x9c835c,s*.16,1.044,-.16+i*.07);}
 box(desk,.045,.035,.46,0x79563a,0,1.024,0);
 const ink=cyl(desk,.11,.13,.13,0x2b3e48,.70,1.04,-.17,6);const quill=box(desk,.03,.35,.06,0xe6d9b8,.70,1.25,-.17);quill.rotation.z=-.4;
 for(const pz of [-.18,.15]){const scroll=cyl(desk,.065,.065,.39,0xddc79c,-.72,1.04,pz,8);scroll.rotation.z=Math.PI/2;}
 // Small sign on the back edge of the table, visible from the approach.
 box(desk,.065,.46,.075,0x6b4a35,0,1.21,-.46);box(desk,.99,.33,.09,0x715338,0,1.49,-.46);
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=80;const ctx=canvas.getContext('2d');ctx.fillStyle='#e8d6ad';ctx.font='bold 25px Georgia';ctx.textAlign='center';ctx.fillText('BATTLE',128,30);ctx.fillText('REGISTRATION',128,59);
 const tex=new T.CanvasTexture(canvas);const label=new T.Mesh(new T.PlaneGeometry(.92,.29),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));label.position.set(0,1.49,-.405);desk.add(label);
 colliders.push({x,z,w:1.06,d:.54});points.push({id:'battle',label:'Battle Registration Table',x,z:z+.93,r:1.18});
 // Keep the UV-bearing sign out of static geometry batching.
 desk.remove(label);batchStatic(g);desk.add(label);label.userData.ownedTexture=tex;
}
