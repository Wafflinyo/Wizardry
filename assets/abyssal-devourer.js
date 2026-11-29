/* Abyssal Devourer: independently packed, authored transparent body, portal,
   beam and impact atlases. 48 body poses and redesigned effects, with fixed paw, portal, mouth and projectile-tip registration. */
(()=>{
"use strict";
const CELL=192,COLS=8,BODY_SIZE=330,RELEASE=.53,C=x=>Math.max(0,Math.min(1,x)),E=x=>{x=C(x);return x*x*(3-2*x);};
const sheets=Object.fromEntries(Object.entries({body:48,portal:29,beam:32,impact:32}).map(([name,count])=>[name,{im:new Image(),count,h:Math.ceil(count/8)*CELL}]));
const ok=s=>s.im.complete&&s.im.naturalWidth===1536&&s.im.naturalHeight===s.h;
const ready=()=>Object.values(sheets).every(ok);
let pending=null,listeners=[];
function load(name,s){if(ok(s))return Promise.resolve(true);return new Promise(resolve=>{let timer;const done=v=>{clearTimeout(timer);s.im.onload=s.im.onerror=null;resolve(v);};timer=setTimeout(()=>done(false),12000);s.im.onload=()=>done(ok(s));s.im.onerror=()=>done(false);s.im.src="./assets/abyssal-devourer-"+name+"-v3.webp?v=3";});}
function ensure(){if(ready())return Promise.resolve(true);if(!pending)pending=Promise.all(Object.entries(sheets).map(([n,s])=>load(n,s))).then(rs=>{if(rs.every(Boolean)){listeners.splice(0).forEach(fn=>fn());return true;}return false;}).finally(()=>pending=null);return pending;}
function onReady(fn){if(typeof fn!=="function")return;if(ready())fn();else{listeners.push(fn);ensure();}}
function tile(g,name,i,x,y,size){const s=sheets[name];if(!ok(s)){ensure();return;}i=Math.max(0,Math.min(s.count-1,Math.floor(i)));g.drawImage(s.im,i%COLS*CELL,Math.floor(i/COLS)*CELL,CELL,CELL,x,y,size,size);}
function pose(p,a,b,first,last){return Math.round(first+(last-first)*C((p-a)/(b-a)));}
function bodyFrame(p){return p<.28?pose(p,.09,.28,0,7):p<RELEASE?pose(p,.28,RELEASE,8,22):p<.66?pose(p,RELEASE,.66,24,30):p<.69?31:p<.71?23:p<.80?pose(p,.71,.80,32,39):pose(p,.80,.95,40,47);}
function scene(source,target,p,hit=.66,k=1){p=C(p);return {p,hit,k,x:500,y:480,dir:source.team===0?1:-1,tx:target.x,ty:target.y-80*k,frame:bodyFrame(p)};}
// Ground reference is shared by the portal and the creature's paw baseline.
function portal(g,s){const p=s.p;const i=p<.28?pose(p,0,.28,0,14):p<.94?14+Math.floor((p-.28)*12)%4:pose(p,.94,1,18,28);const size=350;g.save();g.translate(s.x,s.y);g.globalAlpha*=E(p/.04)*(1-E((p-.985)/.015));tile(g,"portal",i,-size/2,-size*130/CELL,size);g.restore();}
function bodyY(s){return s.y+115*(1-E((s.p-.09)/.19))+125*E((s.p-.80)/.15);}
function actor(g,s){if(s.p<.09||s.p>=.95)return;const size=BODY_SIZE;g.save();g.beginPath();g.rect(s.x-size,s.y-size*2,size*2,size*2+3);g.clip();g.translate(s.x,bodyY(s));g.scale(s.dir,1);tile(g,"body",s.frame,-size/2,-size*160/CELL,size);g.restore();}
// Mouth positions measured from the actual packed body frames.
const MOUTH=[[130,72],[129,71],[128,66],[124,66],[124,65],[130,78],[137,94],[141,105],[141,115],[143,117],[143,119],[143,117],[143,114],[143,114],[144,108],[144,107]];
function mouth(s){const [x,y]=MOUTH[Math.max(0,Math.min(15,s.frame-16))];return {x:s.x+s.dir*(x-96)*BODY_SIZE/CELL,y:bodyY(s)+(y-160)*BODY_SIZE/CELL};}
function launchOrigin(s){return mouth({...s,p:RELEASE,frame:24});}
function charge(g,s){if(s.p<.445||s.p>=RELEASE)return;const q=(s.p-.445)/(RELEASE-.445),m=mouth(s),size=68;g.save();g.translate(m.x,m.y);g.scale(s.dir,1);g.globalAlpha*=E(q/.14);tile(g,"beam",pose(q,0,1,0,8),-size/2,-size/2,size);g.restore();}
function travel(g,s){const q=(s.p-RELEASE)/(s.hit-RELEASE);if(q<0||q>=1)return;const m=launchOrigin(s),dx=s.tx-m.x,dy=s.ty-m.y,distance=Math.hypot(dx,dy),size=Math.min(125+110*E(q/.35),Math.max(12,(distance*q+8)*CELL/163));g.save();g.translate(m.x+dx*q,m.y+dy*q);g.scale(s.dir,1);g.rotate(Math.atan2(dy,Math.abs(dx)));g.globalAlpha*=E(q/.05);tile(g,"beam",pose(q,0,1,12,23),-size*163/CELL,-size/2,size);g.restore();}
function impact(g,s){const q=(s.p-s.hit)/.30;if(q<0||q>=1)return;const size=310*s.k;g.save();g.translate(s.tx,s.ty);g.globalAlpha*=1-E((q-.87)/.13);tile(g,"impact",pose(q,0,1,2,31),-size/2,-size*126/CELL,size);g.restore();}
function shake(p,hit=.66){const q=(p-hit)/.10;if(q<0||q>=1)return null;const power=10*(1-q)*(1-q);return{x:Math.cos(q*45)*power,y:Math.sin(q*38)*power*.65};}
function portrait(g,w,h){if(!ready()){ensure();return;}const size=Math.min(w*1.20,h*1.9);tile(g,"body",26,(w-size)/2,(h-size)/2-size*.12,size);}
window.AbyssalDevourer={frameCount:48,portalFrameCount:29,beamFrameCount:32,impactFrameCount:32,ready,ensure,onReady,scene,bodyY,mouth,launchOrigin,actor,portal,charge,travel,impact,shake,portrait};
})();