import * as T from 'three';
const mats=new Map();
export function mesh(p,g,c,x=0,y=0,z=0,glow=false){if(!mats.has(c+':'+glow))mats.set(c+':'+glow,new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.9,emissive:glow?c:0,emissiveIntensity:glow?.55:0,side:T.DoubleSide}));const m=new T.Mesh(g,mats.get(c+':'+glow));m.position.set(x,y,z);p.add(m);return m}
export const box=(p,w,h,d,c,x=0,y=0,z=0,g=false)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z,g);
export const cyl=(p,a,b,h,c,x=0,y=0,z=0,n=8)=>mesh(p,new T.CylinderGeometry(a,b,h,n),c,x,y,z);
export function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
export function rock(p,x,z,s=.8){const r=mesh(p,new T.DodecahedronGeometry(s,0),0x657477,x,s*.4,z);r.scale.set(1.15,.7,.9);r.rotation.y=x;return r}
export function tree(p,x,z,s=1){const g=group(p,x,0,z);g.scale.setScalar(s);cyl(g,.18,.27,1.7,0x58413a,0,.85,0,6);for(let i=0;i<3;i++){const m=cyl(g,0,1.3-i*.24,1.85,[0x244c48,0x316151,0x48775b][i],0,1.8+i*.8,0,7);m.rotation.y=i*.42}return g}
export function lantern(p,x,z){const g=group(p,x,0,z);box(g,.13,2.15,.13,0x574034,0,1.075,0);box(g,.48,.46,.48,0xffc376,0,1.94,0,true);box(g,.62,.11,.62,0x574034,0,2.22,0);box(g,.62,.1,.62,0x574034,0,1.68,0);return g}
export function roof(p,w,d,h,y,c){const shape=new T.Shape();shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,h);shape.closePath();const g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false});g.translate(0,y,-d/2);return mesh(p,g,c)}
export function house(p,x,z,w,d,h,wall,roofColor,library=false){const g=group(p,x,0,z);box(g,w+.4,.32,d+.4,0x737c76,0,.16,0);box(g,w,h,d,wall,0,h/2+.25,0);roof(g,w+.65,d+.65,library?1.65:1.4,h+.25,roofColor);
 for(const s of [-1,1]){box(g,.17,h,.19,0x64493b,s*(w/2-.1),h/2+.25,d/2+.04);box(g,1.05,1.12,.09,0x59443a,s*w*.30,1.8,d/2+.06);box(g,.82,.85,.09,0xffcc82,s*w*.30,1.8,d/2+.12,true);box(g,.07,.87,.10,0x654c3c,s*w*.30,1.8,d/2+.18);box(g,.85,.07,.10,0x654c3c,s*w*.30,1.8,d/2+.18)}
 box(g,1.16,1.9,.17,0x53382d,0,1.2,d/2+.08);box(g,1.5,.18,.56,0x747c75,0,.1,d/2+.4);box(g,.08,.1,.08,0xc9a55f,.37,1.05,d/2+.2);if(!library)box(g,.65,1.4,.65,0x75635d,w*.28,h+.8,-.4);else for(const s of [-1,1])box(g,.22,h,.23,0xc2b297,s*w*.22,h/2+.25,d/2+.03);return g}
export function potion(p,x,y,z,c){const g=group(p,x,y,z);cyl(g,.12,.16,.28,c,0,.14,0,7);cyl(g,.065,.065,.16,c,0,.34,0,6);cyl(g,.08,.08,.07,0xa68765,0,.43,0,6);return g}
export function board(p,x,z){const g=group(p,x,0,z);for(const s of [-1,1])box(g,.15,2.2,.15,0x62452e,s*.72,1.1,0);box(g,1.9,1.16,.19,0x75523a,0,1.58,0);for(let i=0;i<3;i++){box(g,.43,.64,.03,0xe3c89a,(i-1)*.51,1.6,.12);for(let j=0;j<4;j++)box(g,.28,.022,.035,0x92714c,(i-1)*.51,1.79-j*.11,.15)}box(g,2.1,.15,.43,0x503b2f,0,2.2,0)}
export function bookshelf(p,x,z,rot=0){const g=group(p,x,0,z);g.rotation.y=rot;box(g,2.3,2.8,.38,0x60412d,0,1.4,0);for(let i=0;i<4;i++){box(g,2.3,.1,.65,0xa17b50,0,.18+i*.7,.2);for(let j=0;j<8;j++){const h=.32+((i+3*j)%4)*.075;box(g,.22,h,.36,[0x743a50,0x37675d,0x9d7542,0x465f87][(i+j)%4],-.91+j*.26,.24+i*.7+h/2,.25)}}}
