/* Vacuum Burst: 48 authored transparent frames, original artwork proportions. */
(()=>{
"use strict";
const CELL=192,COUNT=48,COLS=8,im=new Image(),C=x=>Math.max(0,Math.min(1,x)),E=x=>{x=C(x);return x*x*(3-2*x);};
let pending=null,listeners=[];
const ready=()=>im.complete&&im.naturalWidth===1536&&im.naturalHeight===1152;
function ensure(){if(ready())return Promise.resolve(true);if(!pending)pending=new Promise(resolve=>{let timer;const done=v=>{clearTimeout(timer);im.onload=im.onerror=null;resolve(v);};timer=setTimeout(()=>done(false),12000);im.onload=()=>done(ready());im.onerror=()=>done(false);im.src="./assets/vacuum-burst-v5.webp?v=5";}).then(ok=>{if(ok)listeners.splice(0).forEach(fn=>fn());return ok;}).finally(()=>pending=null);return pending;}
function onReady(fn){if(typeof fn!=="function")return;if(ready())fn();else{listeners.push(fn);ensure();}}
function tile(g,i,x,y,size){if(ready())g.drawImage(im,i%COLS*CELL,Math.floor(i/COLS)*CELL,CELL,CELL,x,y,size,size);}
function scene(source,target,p,hit=.62,k=1){
 p=C(p);const dir=source.x<=target.x?1:-1;
 const frame=p<hit?Math.min(23,Math.floor(p/hit*24)):Math.min(47,24+Math.floor((p-hit)/(1-hit)*24));
 const q=C((p-hit)/(1-hit));
 const x=target.x-dir*42*k*(1-E(q/.22)),y=target.y-91*k;
 // The open vortex contracts hard just before contact, then snaps outward.
 const charge=C(p/hit),compression=E((charge-.70)/.30);
 const size=(p<hit?365-170*compression:195+390*E(q/.19)+105*E(q/.75))*k;
 return {p,hit,x,y,size,dir,frame,alpha:E(p/.065)*(1-E((p-.87)/.13))};
}
function draw(g,s){if(!ready()){ensure();return;}if(s.alpha<=0)return;g.save();g.translate(s.x,s.y);g.scale(s.dir,1);g.globalAlpha*=s.alpha;tile(g,s.frame,-s.size/2,-s.size/2,s.size);g.restore();}
function portrait(g,w,h){if(!ready()){ensure();return;}const size=Math.min(w*1.08,h*1.9);g.save();tile(g,18,(w-size)/2,(h-size)/2,size);g.restore();}
function shake(p,hit=.62){
 const q=(p-hit)/.14;if(q<0||q>=1)return null;
 const a=1-E(q);return {x:7*a*Math.sin(q*45),y:5*a*Math.cos(q*39)};
}
window.VacuumBurst={frameCount:COUNT,ensure,ready,onReady,scene,draw,portrait,shake};
})();
