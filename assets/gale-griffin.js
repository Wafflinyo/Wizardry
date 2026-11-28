/* Gale Griffin — 40 authored body poses, 48 gust poses and 32 impact poses.
   Independent transparent atlases; the world renderer owns travel and facing. */
(()=>{
"use strict";
const CELL=192,COLS=8,RELEASE=.49,C=x=>Math.max(0,Math.min(1,x)),E=x=>{x=C(x);return x*x*(3-2*x);};
const body=new Image(),gust=new Image(),impactArt=new Image(),sheets=[[body,960,"body"],[gust,1152,"gust"],[impactArt,768,"impact"]];
const ok=(im,h)=>im.complete&&im.naturalWidth===1536&&im.naturalHeight===h;
let pending=null,listeners=[];
function load(im,h,name){if(ok(im,h))return Promise.resolve(true);return new Promise(resolve=>{let timer;const done=v=>{clearTimeout(timer);im.onload=im.onerror=null;resolve(v);};timer=setTimeout(()=>done(false),12000);im.onload=()=>done(ok(im,h));im.onerror=()=>done(false);im.src="./assets/gale-griffin-"+(name==="body"?"body-v2.webp?v=2":name+".webp?v=1");});}
function ready(){return sheets.every(([im,h])=>ok(im,h));}
function ensure(){if(ready())return Promise.resolve(true);if(!pending)pending=Promise.all(sheets.map(args=>load(...args))).then(results=>{if(results.every(Boolean)){listeners.splice(0).forEach(fn=>fn());return true;}return false;}).finally(()=>pending=null);return pending;}
function onReady(fn){if(typeof fn!=="function")return;if(ready())fn();else{listeners.push(fn);ensure();}}
function tile(g,im,i,x,y,size){if(im.complete&&im.naturalWidth===1536)g.drawImage(im,i%COLS*CELL,Math.floor(i/COLS)*CELL,CELL,CELL,x,y,size,size);}
// Authored poses: crouch/open 0–7, wings up 8–14, powerful downstroke
// 15–18, recovery 19–31, upward departure 32–39. Release on downstroke.
function pose(p,start,end,first,last){return first+Math.min(last-first,Math.floor(C((p-start)/(end-start))*(last-first+1)));}
function bodyFrame(p){return p<.20?pose(p,0,.20,0,7):p<RELEASE?pose(p,.20,RELEASE,8,14):p<.545?pose(p,RELEASE,.545,15,18):p<.78?pose(p,.545,.78,19,31):pose(p,.78,1,32,39);}
function scene(source,targets,p){p=C(p);return{x:500,y:510-720*E((p-.78)/.22),dir:source.team===0?1:-1,p,frame:bodyFrame(p),targets};}
// Body registration measured against the authored source, not the moving
// wing silhouette. Undo the per-cell packing scale and align actual paws.
const BODY_REGISTRATION=[[98.5,151,1],[96.5,151,1],[93.5,151,1],[93.5,151,1],[97.5,150,1],[98.5,151,1],[97.5,151,1],[96.5,151,1],[96.5,150,1],[97.5,150,1],[97.5,150,1],[97.11,150,1.0046],[96.82,150,1.0586],[90.5,151,1],[62.45,147,1.3978],[73.57,145,1.1036],[56.75,143,1.3684],[56.4,140,1.3542],[57.33,145,1.2015],[57.78,139,1.0726],[58.24,137,1.1861],[92.5,141,1],[97.5,151,1],[96.5,151,1],[95.5,150,1],[96.5,150,1],[95.5,150,1],[96.5,150,1],[95.5,150,1],[96.5,150,1],[95.5,150,1],[95.5,150,1],[94.5,150,1],[95.5,151,1],[99.5,149,1],[100.5,149,1],[101.5,150,1],[102.5,150,1],[100.5,150,1],[94.5,149,1]];
function bodyPlacement(frame,size=440){
 const [ax,ay,correction]=BODY_REGISTRATION[frame],w=size*correction;
 return {x:-ax*w/CELL,y:-ay*w/CELL,size:w,anchorX:ax,anchorY:ay,correction};
}
function actor(g,s){if(!ok(body,960)){ensure();return;}const alpha=E(s.p/.05)*(1-E((s.p-.94)/.06));if(!alpha)return;const b=bodyPlacement(s.frame);g.save();g.translate(s.x,s.y);g.scale(s.dir,1);g.globalAlpha*=alpha;tile(g,body,s.frame,b.x,b.y,b.size);g.restore();}
// Fixed chest/wing-root origin relative to the registered body, mirrored by facing.
function launchOrigin(s){return {x:s.x+s.dir*24,y:s.y-63};}
function travel(g,s,t,k=1){const q=(s.p-RELEASE)/(t.hitAt-RELEASE);if(q<0||q>=1||!ok(gust,1152))return;
 const origin=launchOrigin(s),fromX=origin.x,fromY=origin.y,tx=t.x,ty=t.y-80*k,dx=tx-fromX,dy=ty-fromY;
 const size=(105+150*E(q/.20))*Math.min(1.3,k),frame=8+Math.min(23,Math.floor(q*24));
 g.save();g.translate(fromX+dx*q,fromY+dy*q);g.scale(s.dir,1);g.rotate(Math.atan2(dy,Math.abs(dx)));g.globalAlpha*=E(q/.025);tile(g,gust,frame,-size/2,-size/2,size);g.restore();}
function impact(g,s,t,k=1){const q=(s.p-t.hitAt)/.25;if(q<0||q>=1)return;const size=(245+110*E(q/.12))*k;
 g.save();g.translate(t.x,t.y-80*k);g.globalAlpha*=1-E((q-.82)/.18);tile(g,impactArt,Math.min(31,Math.floor(q*32)),-size/2,-size/2,size);
 if(q<.55){const n=32+Math.min(15,Math.floor(q/.55*16));g.save();g.scale(s.dir,1);tile(g,gust,n,-size/2,-size/2,size);g.restore();}g.restore();}
// Brief camera kick on the actual damage impact; no change to body registration.
function shake(p,targets){
 const hit=targets?.[0]?.hitAt;
 if(hit==null)return null;
 const q=(p-hit)/.075;
 if(q<0||q>=1)return null;
 const power=9*(1-q)*(1-q);
 return {x:Math.cos(q*35)*power,y:Math.sin(q*49)*power*.66};
}
function portrait(g,w,h){if(!ok(body,960)){ensure();return;}const size=Math.min(w*1.14,h*1.75);tile(g,body,10,(w-size)/2,(h-size)/2-size*.14,size);}
window.GaleGriffin={frameCount:40,gustFrameCount:48,impactFrameCount:32,ensure,ready,onReady,scene,bodyPlacement,launchOrigin,actor,travel,impact,shake,portrait};
})();
