import * as T from 'three';
import {configureWizardModel} from './wizard-3d-model.mjs?v=0.355.135';
// Elora's fixed portrait-inspired appearance, independent of player customization.
export const ELORA_GREETING='Welcome to my shop, traveler! I brew a variety of potions to keep you ready for whatever Lupen throws your way.';
export function createElora(asset){
 const rig=asset.scene.clone(true),materials=new Map();
 rig.traverse(n=>{if(n.isMesh){const clone=m=>{if(!materials.has(m))materials.set(m,m.clone());return materials.get(m)};n.material=Array.isArray(n.material)?n.material.map(clone):clone(n.material)}});
 const fields={};for(const [k,v] of Object.entries({robe:'#67396f',trim:'#e3bd72',crystal:'#67a47b',boots:'#382641',staffColor:'#69435e',sculptColor:'#d8b16a',skin:'#e9b995',hairColor:'#a63c6c',beardColor:'#6d2d4e',hairStyle:'Long',beardStyle:'None',hatStyle:'Pointed',staffSculpt:'none'}))fields[k]={value:v};
 for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:true};
 const cfg=configureWizardModel(T,{scene:rig},k=>fields[k]||(fields[k]={}));for(const f of Object.values(fields))f.oninput?.();if(cfg.staffNode)cfg.staffNode.visible=false;
 const find=n=>rig.getObjectByName(n);
 const head=find('Head'),spine=find('Spine');if(!head||!spine)throw Error('Elora rig anchors missing');
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.82,flatShading:true,side:T.DoubleSide});
 const gold=mat(0xdcb66a),cream=mat(0xf1ddbf),wine=mat(0x70254e),rose=mat(0xc84e7e),pink=mat(0xe492b3),green=mat(0x509b73),leaf=mat(0x577b4d),skin=mat(0xe9b995),lip=mat(0xa85c70),purple=mat(0x88529f);
 function add(p,g,m,x=0,y=0,z=0){const n=new T.Mesh(g,m);n.position.set(x,y,z);p.add(n);return n}
 function rod(p,a,b,r,m){const v=new T.Vector3(...b).sub(new T.Vector3(...a));const n=add(p,new T.CylinderGeometry(r,r,v.length(),6),m);n.position.copy(new T.Vector3(...a).lerp(new T.Vector3(...b),.5));n.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return n}
 function jewel(p,x,y,z,s,m){const n=add(p,new T.OctahedronGeometry(s),m,x,y,z);n.scale.set(.8,1.2,.52);return n}
 function ribbon(p,centers,widths,depth,m){const verts=[],indices=[];for(let i=0;i<centers.length;i++){const [x,y,z]=centers[i],w=widths[i];verts.push(x-w,y,z,x,y,z+depth,x+w,y,z,x,y,z-depth)}for(let i=0;i<centers.length-1;i++)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4,c=a+4,d=b+4;indices.push(a,c,b,b,c,d)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();return add(p,g,m)}
 const face=find('Face');if(face?.isMesh){const g=face.geometry.clone(),p=g.getAttribute('position');for(let i=0;i<p.count;i++){const f=T.MathUtils.smoothstep(p.getY(i),-.055,.17);p.setX(i,p.getX(i)*(.86+.14*f))}g.computeVertexNormals();g.computeBoundingSphere();face.geometry=g}
 const nose=find('Nose');if(nose)nose.scale.set(.8,1,.85);
 ribbon(head,[[-.045,.065,.172],[0,.058,.186],[.045,.071,.172]],[.005,.007,.005],.004,lip);
 for(const s of [-1,1]){
  rod(head,[s*.054,.181,.201],[s*.100,.185,.186],.005,wine);
  const ear=add(head,new T.ConeGeometry(.052,.18,5),skin,s*.231,.155,.005);ear.rotation.z=-s*1.04;
  const e=add(head,new T.TorusGeometry(.038,.009,5,12),gold,s*.232,.078,.055);e.scale.set(.68,1.1,1);jewel(head,s*.232,.017,.06,.026,gold);
 }
 // Long magenta locks and a chunky side braid read clearly from the overhead camera.
 const locks=[
 [[-.02,.35,.12],[-.13,.30,.20],[-.23,.18,.15],[-.25,.03,.15],[-.20,-.16,.18],[-.26,-.35,.13]],
 [[.07,.35,.11],[.18,.29,.17],[.25,.13,.15],[.25,-.04,.15],[.30,-.21,.12],[.25,-.40,.07]]
 ];locks.forEach((l,i)=>ribbon(head,l,[.05,.062,.065,.055,.04,.009],.037,i?wine:rose));
 for(let i=0;i<8;i++){const y=.13-i*.071;for(const s of [-1,1]){const b=add(head,new T.IcosahedronGeometry(.067,0),((i+(s>0?1:0))%2)?rose:wine,-.23+s*.026-i*.002,y,.185+Math.sin(i*.6)*.018);b.scale.set(.78,.68,.66);b.rotation.z=s*.58;}}
 rod(head,[-.25,-.41,.18],[-.25,-.43,.18],.045,gold);
 // Tip only Elora's hat back slightly so its front brim reveals her face.
 const hat=find('Hat_attachment');
 if(hat)hat.rotation.x-=.14;
 const flower=new T.Group();flower.position.set(.17,.37,.13);head.add(flower);
 for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const p=add(flower,new T.IcosahedronGeometry(.046,0),pink,Math.cos(a)*.045,Math.sin(a)*.045,0);p.scale.set(1,.72,.48)}
 jewel(flower,0,0,.027,.025,gold);for(const s of [-1,1]){const l=add(flower,new T.OctahedronGeometry(.073),leaf,s*.066,-.035,-.01);l.scale.set(.55,1.15,.26);l.rotation.z=s*.65}
 rig.traverse(n=>{if(!n.isMesh)return;if(/sleeve/i.test(n.name)&&!/trim|cuff|connector/i.test(n.name))n.material=cream;if(/iris/i.test(n.name))n.material=purple;});
 for(const s of [-1,1])rod(spine,[s*.18,.39,.17],[0,.19,.25],.009,gold);
 jewel(spine,0,.18,.255,.069,gold);jewel(spine,0,.18,.285,.048,green);
 const root=new T.Group();root.name='Elora';root.add(rig);root.scale.setScalar(.96);
 const mixer=new T.AnimationMixer(rig);mixer.clipAction(T.AnimationClip.findByName(asset.animations,'Idle')).play();
 return {root,update(dt){mixer.update(dt)}};
}
