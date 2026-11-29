/* Abyssal Devourer: independently packed, authored transparent body, portal,
   beam and impact atlases. 48 clean low-poly body poses, registered to a fixed paw baseline; no baked effects. */
(()=>{
"use strict";
const CELL=192,COLS=8,RELEASE=.53,C=x=>Math.max(0,Math.min(1,x)),E=x=>{x=C(x);return x*x*(3-2*x);};
const sheets=Object.fromEntries(Object.entries({body:48,portal:30,beam:32,impact:32}).map(([name,count])=>[name,{im:new Image(),count,h:Math.ceil(count/8)*CELL}]));
const ok=s=>s.im.complete&&s.im.naturalWidth===1536&&s.im.naturalHeight===s.h;
const ready=()=>Object.values(sheets).every(ok);
let pending=null,listeners=[];
function load(name,s){if(ok(s))return Promise.resolve(true);return new Promise(resolve=>{let timer;const done=v=>{clearTimeout(timer);s.im.onload=s.im.onerror=null;resolve(v);};timer=setTimeout(()=>done(false),12000);s.im.onload=()=>done(ok(s));s.im.onerror=()=>done(false);s.im.src="./assets/abyssal-devourer-"+(name==="body"?"body-v2.webp?v=2":name+".webp?v=1");});}
function ensure(){if(ready())return Promise.resolve(true);if(!pending)pending=Promise.all(Object.entries(sheets).map(([n,s])=>load(n,s))).then(rs=>{if(rs.every(Boolean)){listeners.splice(0).forEach(fn=>fn());return true;}return false;}).finally(()=>pending=null);return pending;}
function onReady(fn){if(typeof fn!=="function")return;if(ready())fn();else{listeners.push(fn);ensure();}}
function tile(g,name,i,x,y,size){const s=sheets[name];if(!ok(s)){ensure();return;}i=Math.max(0,Math.min(s.count-1,Math.floor(i)));g.drawImage(s.im,i%COLS*CELL,Math.floor(i/COLS)*CELL,CELL,CELL,x,y,size,size);}
function pose(p,a,b,first,last){return Math.round(first+(last-first)*C((p-a)/(b-a)));}
function bodyFrame(p){return p<.28?pose(p,.09,.28,0,7):p<RELEASE?pose(p,.28,RELEASE,8,23):p<.66?pose(p,RELEASE,.66,24,31):p<.80?pose(p,.66,.80,32,39):pose(p,.80,.95,40,47);}
function scene(source,target,p,hit=.66,k=1){p=C(p);return {p,hit,k,x:500,y:480,dir:source.team===0?1:-1,tx:target.x,ty:target.y-80*k,frame:bodyFrame(p)};}
function portal(g,s){const p=s.p;const i=p<.25?pose(p,0,.25,0,13):p<.77?14+Math.floor((p-.25)*12)%5:pose(p,.77,1,19,29);const size=490;g.save();g.translate(s.x,s.y-55);g.globalAlpha*=E(p/.04)*(1-E((p-.92)/.08));tile(g,"portal",i,-size/2,-size*.58,size);g.restore();}
function actor(g,s){if(s.p<.09||s.p>=.95)return;const size=510,alpha=E((s.p-.09)/.10)*(1-E((s.p-.80)/.15));g.save();g.translate(s.x,s.y+70*(1-E((s.p-.09)/.19))+70*E((s.p-.80)/.15));g.scale(s.dir,1);g.globalAlpha*=alpha;tile(g,"body",s.frame,-size/2,-size*161/192,size);g.restore();}
function mouth(s){const lift=s.p<RELEASE?E((s.p-.33)/.11)*(1-E((s.p-.45)/.08)):0;return {x:s.x+s.dir*(154-27*lift),y:s.y-160-65*lift};}
function charge(g,s){if(s.p<.33||s.p>=RELEASE)return;const q=(s.p-.33)/(RELEASE-.33),m=mouth(s),size=115+95*E(q);g.save();g.translate(m.x,m.y);g.scale(s.dir,1);g.globalAlpha*=E(q/.2);tile(g,"beam",pose(q,0,1,0,5),-size/2,-size/2,size);g.restore();}
function travel(g,s){const q=(s.p-RELEASE)/(s.hit-RELEASE);if(q<0||q>=1)return;const m=mouth(s),dx=s.tx-m.x,dy=s.ty-m.y,size=210+120*E(q/.24);g.save();g.translate(m.x+dx*q,m.y+dy*q);g.scale(s.dir,1);g.rotate(Math.atan2(dy,Math.abs(dx)));g.globalAlpha*=E(q/.07);tile(g,"beam",pose(q,0,1,8,23),-size*.76,-size/2,size);g.restore();}
function impact(g,s){const q=(s.p-s.hit)/.30;if(q<0||q>=1)return;const size=(270+95*E(q/.15))*s.k;g.save();g.translate(s.tx,s.ty+45*s.k);g.globalAlpha*=1-E((q-.85)/.15);tile(g,"impact",pose(q,0,1,3,31),-size/2,-size*.65,size);g.restore();}
function shake(p,hit=.66){const q=(p-hit)/.10;if(q<0||q>=1)return null;const power=10*(1-q)*(1-q);return{x:Math.cos(q*45)*power,y:Math.sin(q*38)*power*.65};}
function portrait(g,w,h){if(!ready()){ensure();return;}const size=Math.min(w*1.20,h*1.9);tile(g,"body",26,(w-size)/2,(h-size)/2-size*.12,size);}
window.AbyssalDevourer={frameCount:48,portalFrameCount:30,beamFrameCount:32,impactFrameCount:32,ready,ensure,onReady,scene,actor,portal,charge,travel,impact,shake,portrait};
})();