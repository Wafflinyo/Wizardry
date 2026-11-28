/* Tailwind: 32 authored transparent low-poly wind-to-rune frames. */
(()=>{
"use strict";
const CELL=192,COUNT=32,im=new Image();
let pending=null,listeners=[],error="";
const C=p=>Math.max(0,Math.min(1,p));
function ready(){return im.complete&&im.naturalWidth===1536&&im.naturalHeight===768;}
function ensure(){
 if(ready())return Promise.resolve(true);
 if(!pending)pending=new Promise(resolve=>{
  let timer;const done=ok=>{clearTimeout(timer);im.onload=im.onerror=null;error=ok?"":"Tailwind artwork failed to load";resolve(ok);};
  timer=setTimeout(()=>done(false),12000);im.onload=()=>done(ready());im.onerror=()=>done(false);
  im.src="./assets/tailwind.webp?v=1";
 }).then(ok=>{if(ok)for(const fn of listeners)try{fn();}catch(_){}return ok;}).finally(()=>pending=null);
 return pending;
}
function onReady(fn){if(typeof fn!=="function")return;if(ready())fn();else{listeners.push(fn);ensure();}}
function tile(g,i,x,y,w,h=w){if(ready())g.drawImage(im,i%8*CELL,Math.floor(i/8)*CELL,CELL,CELL,x,y,w,h);}
function frame(p){return Math.min(31,Math.floor(C(p)*32));}
function cast(g,u,p,k=1,layer="front"){
 if(!ready())return;
 const i=frame(p),w=252*k,h=290*k,x=u.x-w/2,y=u.y-225*k;
 // During the final rune formation, keep the complete stone on the front.
 if(i>=24&&layer==="back")return;
 g.save();g.globalAlpha*=C(p/.045)*C((1-p)/.065)*(layer==="back"?.72:.96);
 if(i<24){g.beginPath();if(layer==="back")g.rect(x,y,w,h*.48);else g.rect(x,y+h*.48,w,h*.52);g.clip();}
 tile(g,i,x,y,w,h);g.restore();
}
function portrait(g,w,h){if(!ready()){ensure();return;}const size=Math.min(w,h)*.96;tile(g,23,(w-size)/2,(h-size)/2,size);}
window.Tailwind={frameCount:COUNT,ready,ensure,onReady,error:()=>error,frame,cast,portrait};
})();
