/* Gravekeeper: separate authored character and effect atlases, registered to the arena floor. */
(()=>{
"use strict";
const CELL=192,COLS=8,C=x=>Math.max(0,Math.min(1,x)),E=x=>{x=C(x);return x*x*(3-2*x);};
const sheets={body:new Image(),effects:new Image()};
const ok=im=>im.complete&&im.naturalWidth===1536&&im.naturalHeight===768;
const ready=()=>Object.values(sheets).every(ok);
let pending=null,listeners=[];
function ensure(){if(ready())return Promise.resolve(true);if(!pending)pending=Promise.all(Object.entries(sheets).map(([n,im])=>new Promise(resolve=>{if(ok(im)){resolve(true);return;}let timer;const done=v=>{clearTimeout(timer);im.onload=im.onerror=null;resolve(v);};timer=setTimeout(()=>done(false),10000);im.onload=()=>done(ok(im));im.onerror=()=>done(false);im.src="./assets/gravekeeper-"+n+".webp?v="+(n==="body"?2:1);}))).then(rs=>{if(rs.every(Boolean)){listeners.splice(0).forEach(fn=>fn());return true;}return false;}).finally(()=>pending=null);return pending;}
function onReady(fn){if(ready())fn();else{listeners.push(fn);ensure();}}
function tile(g,n,i,x,y,w,h=w){const im=sheets[n];if(ok(im))g.drawImage(im,i%COLS*CELL,Math.floor(i/COLS)*CELL,CELL,CELL,x,y,w,h);}
function pose(q,a,b){return a+Math.round(C(q)*(b-a));}
function scene(source,target,p,k=1){p=C(p);const dir=target.x>=500?1:-1,x=500,y=510,hit=.68,slam=.44,arrive=.57,q=C((p-slam)/(arrive-slam)),from=x+dir*62,energyX=from+(target.x-from)*q,energyY=y+(target.y-y)*q;
// New authored poses: lower shovel into soil, lever and scoop, lift, then return to idle.
const frame=p<.18?0:p<slam?pose((p-.18)/(slam-.18),0,7):p<.61?pose((p-slam)/(.61-slam),8,17):p<.79?pose((p-.61)/.18,18,23):pose((p-.79)/.21,24,31);
return {p,k,dir,x,y,tx:target.x,ty:target.y,hit,slam,arrive,energyX,energyY,frame};}
function actor(g,s){const size=312;g.save();g.translate(s.x,s.y);g.scale(s.dir,1);g.globalAlpha*=E((s.p-.025)/.14)*(1-E((s.p-.88)/.12));tile(g,"body",s.frame,-size/2,-size*176/CELL,size);g.restore();}
function fx(g,row,i,x,y,size,alpha=1,dir=1,anchor=176/CELL){g.save();g.translate(x,y);g.scale(dir,1);g.globalAlpha*=alpha;tile(g,"effects",row*8+i,-size/2,-size*anchor,size);g.restore();}
function smoke(g,s){if(s.p<.28){const q=s.p/.28;fx(g,0,pose(q,0,7),s.x,s.y,290,E(q/.15)*(1-E((q-.74)/.26)));}if(s.p>.82){const q=(s.p-.82)/.18;fx(g,0,pose(q,7,0),s.x,s.y,280,E(q/.18)*(1-E((q-.84)/.16)));}}
function travel(g,s){if(s.p<s.slam||s.p>=s.arrive)return;const q=(s.p-s.slam)/(s.arrive-s.slam);fx(g,1,pose(q,0,7),s.energyX,s.energyY,205,E(q/.08)*(1-E((q-.9)/.1)),s.dir);}
function hands(g,s){const q=(s.p-s.arrive)/.26;if(q<0||q>=1)return;const i=q<.46?pose(q/.46,0,4):pose((q-.46)/.54,5,7),alpha=E(q/.08)*(1-E((q-.85)/.15));for(const d of [-1,1])fx(g,2,i,s.tx+d*29*s.k,s.ty+3,166*s.k,alpha,d);}
function mark(g,s){const q=(s.p-.72)/.25;if(q<0||q>=1)return;fx(g,3,pose(q,0,7),s.tx,s.ty-82*s.k,130*s.k,E(q/.12)*(1-E((q-.82)/.18)),1,.5);}
function portrait(g,w,h){if(!ready())return;const size=Math.min(w,h)*1.2;tile(g,"body",0,(w-size)/2,(h-size)/2,size);}
window.Gravekeeper={frameCount:32,effectFrameCount:32,ready,ensure,onReady,scene,actor,smoke,travel,hands,mark,portrait,error:()=>"Gravekeeper sprite atlases unavailable"};
})();