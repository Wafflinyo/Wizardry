/* Soul Exchange: independently authored body, mist, crimson drain and blue mana atlases. */
(()=>{
"use strict";
const CELL=192,COLS=8,C=x=>Math.max(0,Math.min(1,x)),E=x=>{x=C(x);return x*x*(3-2*x);};
const sheets=Object.fromEntries(["body","mist","drain","mana"].map(n=>[n,new Image()]));
const ok=im=>im.complete&&im.naturalWidth===1536&&im.naturalHeight===768;
const ready=()=>Object.values(sheets).every(ok);
let pending=null,listeners=[];
function ensure(){if(ready())return Promise.resolve(true);if(!pending)pending=Promise.all(Object.entries(sheets).map(([n,im])=>new Promise(resolve=>{if(ok(im)){resolve(true);return;}let timer;const done=v=>{clearTimeout(timer);im.onload=im.onerror=null;resolve(v);};timer=setTimeout(()=>done(false),7000);im.onload=()=>done(ok(im));im.onerror=()=>done(false);im.src="./assets/soul-exchange-"+n+".webp?v=1";}))).then(rs=>{if(rs.every(Boolean)){listeners.splice(0).forEach(fn=>fn());return true;}return false;}).finally(()=>pending=null);return pending;}
function onReady(fn){if(ready())fn();else{listeners.push(fn);ensure();}}
function tile(g,n,i,x,y,size){const im=sheets[n];if(ok(im))g.drawImage(im,i%COLS*CELL,Math.floor(i/COLS)*CELL,CELL,CELL,x,y,size,size);}
function pose(p,a,b,first,last){return Math.round(first+(last-first)*C((p-a)/(b-a)));}
function scene(source,p,k=1){p=C(p);const dir=source.x>=500?1:-1;return {p,k,dir,x:500,y:475,cx:source.x,cy:source.y-80*k,frame:p<.25?pose(p,.06,.25,0,7):p<.40?pose(p,.25,.40,8,15):p<.74?pose(p,.40,.74,16,23):pose(p,.74,.96,24,31)};}
function mist(g,s){const p=s.p,size=300,i=p<.25?pose(p,0,.25,0,15):p<.75?14+Math.floor((p-.25)*12)%4:pose(p,.75,1,18,29);g.save();g.translate(s.x,s.y);g.globalAlpha*=E(p/.04)*(1-E((p-.94)/.06));tile(g,"mist",i,-size/2,-size*164/CELL,size);g.restore();}
function actor(g,s){if(s.p<.06||s.p>=.97)return;const size=325;g.save();g.translate(s.x,s.y);g.scale(s.dir,1);g.globalAlpha*=E((s.p-.06)/.09)*(1-E((s.p-.89)/.08));tile(g,"body",s.frame,-size/2,-size*176/CELL,size);g.restore();}
// Staff socket coordinates measured on the packed, authored poses.
const STAFF=[[125,74],[127,64],[118,55],[118,41],[118,38],[118,35],[115,35],[116,35],[116,35],[116,35],[115,42],[119,54],[127,67],[131,81],[134,94],[132,112]];
function staff(s){const [x,y]=STAFF[Math.max(0,Math.min(STAFF.length-1,s.frame-12))];return {x:s.x+s.dir*(x-96)*325/CELL,y:s.y+(y-176)*325/CELL};}
function stream(g,s,n,from,to,q,first,last){if(q<0||q>=1)return;const size=160,dx=to.x-from.x,dy=to.y-from.y;g.save();g.translate(from.x+dx*E(q),from.y+dy*E(q));g.rotate(Math.atan2(dy,dx)+Math.PI/4);g.globalAlpha*=E(q/.06)*(1-E((q-.90)/.10));tile(g,n,pose(q,0,1,first,last),-size/2,-size/2,size);g.restore();}
function drain(g,s){stream(g,s,"drain",{x:s.cx,y:s.cy},staff(s),(s.p-.37)/.18,4,23);}
function mana(g,s){const m=staff(s);if(s.p>=.53&&s.p<.60){const q=(s.p-.53)/.07,size=125;g.save();g.translate(m.x,m.y);tile(g,"mana",pose(q,0,1,0,7),-size/2,-size/2,size);g.restore();}stream(g,s,"mana",m,{x:s.cx,y:s.cy},(s.p-.60)/.13,9,23);if(s.p>=.73&&s.p<.87){const q=(s.p-.73)/.14,size=145*s.k;g.save();g.translate(s.cx,s.cy);tile(g,"mana",pose(q,0,1,24,31),-size/2,-size/2,size);g.restore();}}
function portrait(g,w,h){if(!ready())return;const size=Math.min(w*1.7,h*1.55);tile(g,"body",18,(w-size)/2,(h-size)/2,size);}
window.SoulExchange={frameCount:32,mistFrameCount:30,drainFrameCount:32,manaFrameCount:32,ensure,ready,onReady,scene,staff,actor,mist,drain,mana,portrait};
})();