/* Phantom Cavalry: one authored rider per assigned target; two separate sprite atlases. */
(()=>{
"use strict";
const CELL=192,COLS=8,COUNT=32,C=x=>Math.max(0,Math.min(1,x)),E=x=>{x=C(x);return x*x*(3-2*x);};
const sheets={body:new Image(),effects:new Image()};
const ok=im=>im.complete&&im.naturalWidth===1536&&im.naturalHeight===768;
const ready=()=>Object.values(sheets).every(ok);
let pending=null,listeners=[];
function ensure(){if(ready())return Promise.resolve(true);if(!pending)pending=Promise.all(Object.entries(sheets).map(([n,im])=>new Promise(resolve=>{if(ok(im)){resolve(true);return;}let timer;const done=v=>{clearTimeout(timer);im.onload=im.onerror=null;resolve(v);};timer=setTimeout(()=>done(false),10000);im.onload=()=>done(ok(im));im.onerror=()=>done(false);im.src="./assets/phantom-cavalry-"+n+".webp?v=1";}))).then(rs=>{if(rs.every(Boolean)){listeners.splice(0).forEach(fn=>fn());return true;}return false;}).finally(()=>pending=null);return pending;}
function onReady(fn){if(ready())fn();else{listeners.push(fn);ensure();}}
function tile(g,n,i,x,y,size){const im=sheets[n];if(ok(im))g.drawImage(im,i%COLS*CELL,Math.floor(i/COLS)*CELL,CELL,CELL,x,y,size,size);}
function scene(source,target,p,k=1){
 p=C(p);const dir=source.team===0?1:-1,hit=target.hitAt??.48,charge=.20,swing=hit-.12;
 const from=target.x-dir*430,contact=target.x-dir*38*k,to=target.x+dir*500;
 const q=C((p-charge)/(hit-charge));
 const x=p<charge?from:p<hit?from+(contact-from)*q*(1.35-.35*q):contact+(to-contact)*C((p-hit)/(1-hit));
 const frame=p<charge?Math.min(7,Math.floor(p/charge*8)):p<swing?8+Math.min(7,Math.floor((p-charge)/(swing-charge)*8)):p<hit+.09?16+Math.min(7,Math.floor((p-swing)/(hit+.09-swing)*8)):24+Math.min(7,Math.floor((p-hit-.09)/(1-hit-.09)*8));
 return {p,k,dir,x,y:target.y,tx:target.x,ty:target.y,from,hit,frame};
}
function actor(g,s){if(s.p>=1)return;const size=238;g.save();g.translate(s.x,s.y);g.scale(s.dir,1);g.globalAlpha*=E(s.p/.08)*(1-E((s.p-.91)/.09));tile(g,"body",s.frame,-size/2,-size*176/CELL,size);g.restore();}
function fx(g,s,row,q,x,y,size,anchor=.72,flip=false){if(q<0||q>=1)return;g.save();g.translate(x,y);if(flip)g.scale(s.dir,1);g.globalAlpha*=E(q/.10)*(1-E((q-.83)/.17));tile(g,"effects",row*8+Math.min(7,Math.floor(q*8)),-size/2,-size*anchor,size);g.restore();}
function mist(g,s){fx(g,s,0,s.p/.27,s.from,s.y,245,.82);if(s.p>.23&&s.p<.92)fx(g,s,1,((s.p-.23)*4)%1,s.x-s.dir*75,s.y,170,.78,true);fx(g,s,0,(s.p-.81)/.19,s.x,s.y,205,.83);}
// Reuse the authored impact aura, independently attached to each galloping rider.
function aura(g,s){if(s.p<.20||s.p>=s.hit+.055)return;const t=(s.p-.20)*32,step=Math.floor(t)%6,i=2+(step<=3?step:6-step),size=266;g.save();g.translate(s.x,s.y-36);g.scale(s.dir,1);g.globalAlpha*=.88*E((s.p-.20)/.025)*(1-E((s.p-s.hit+.015)/.07));tile(g,"effects",24+i,-size/2,-size*.67,size);g.restore();}
function slash(g,s){fx(g,s,2,(s.p-s.hit+.075)/.17,s.tx-s.dir*12,s.ty-73*s.k,215*s.k,.5,true);}
function impact(g,s){fx(g,s,3,(s.p-s.hit)/.24,s.tx,s.ty-37*s.k,190*s.k,.65);}
function portrait(g,w,h){if(!ready())return;const size=Math.min(w,h)*.97;tile(g,"body",20,(w-size)/2,(h-size)/2,size);}
window.PhantomCavalry={frameCount:COUNT,effectFrameCount:COUNT,ready,ensure,onReady,scene,actor,mist,aura,slash,impact,portrait,error:()=>"Phantom Cavalry sprite atlases unavailable"};
})();