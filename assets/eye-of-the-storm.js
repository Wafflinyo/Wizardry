/* Eye of the Storm — separate authored 32-frame cloud and gust atlases.
   Environmental layers preserve the arena geometry and combatant positions. */
(()=>{
"use strict";
const CELL=192,COUNT=32,cloud=new Image(),wind=new Image(),C=x=>Math.max(0,Math.min(1,x)),E=x=>{x=C(x);return x*x*(3-2*x);};
const readyImage=i=>i.complete&&i.naturalWidth===1536&&i.naturalHeight===768;
let pending=null,listeners=[];
function load(im,path){if(readyImage(im))return Promise.resolve(true);return new Promise(resolve=>{let timer;const done=v=>{clearTimeout(timer);im.onload=im.onerror=null;resolve(v);};timer=setTimeout(()=>done(false),12000);im.onload=()=>done(readyImage(im));im.onerror=()=>done(false);im.src=path;});}
function ensure(){if(readyImage(cloud)&&readyImage(wind))return Promise.resolve(true);if(!pending)pending=Promise.all([load(cloud,"./assets/eye-storm-clouds.webp?v=1"),load(wind,"./assets/eye-storm-gusts.webp?v=1")]).then(([a,b])=>{if(a&&b)listeners.splice(0).forEach(fn=>fn());return a&&b;}).finally(()=>pending=null);return pending;}
function onReady(fn){if(typeof fn!=="function")return;if(readyImage(cloud)&&readyImage(wind))fn();else{listeners.push(fn);ensure();}}
function tile(g,im,index,x,y,w,h){if(!readyImage(im))return;g.drawImage(im,index%8*CELL,Math.floor(index/8)*CELL,CELL,CELL,x,y,w,h);}
function frame(time,period,phase=0){return Math.floor(((time/period+phase)%1+1)%1*COUNT);}
function draw(g,{width:w,height:h,time=0,strength=1}={}){
 const s=E(strength);if(!s||!w||!h)return;
 if(!readyImage(cloud))ensure();
 g.save();
 // A full-width overhead storm; the eye remains in the sky, never on the floor.
 const shade=g.createLinearGradient(0,0,0,h);
 shade.addColorStop(0,"rgba(9,28,37,.50)");shade.addColorStop(.55,"rgba(13,43,48,.18)");shade.addColorStop(1,"rgba(13,43,48,0)");
 g.globalAlpha=s;g.fillStyle=shade;g.fillRect(0,0,w,h);
 g.globalAlpha=s*.94;tile(g,cloud,frame(time,5600),-w*.18,-h*.49,w*1.36,h*1.02);
 // Broad, translucent high-altitude gusts cover the entire width.
 g.globalAlpha=s*.32;tile(g,wind,frame(time,2300,.18),-w*.12,-h*.08,w*1.24,h*.53);
 g.restore();
}
function ground(g,{width:w,height:h,time=0,strength=1}={}){
 const s=E(strength);if(!s||!w||!h)return;
 if(!readyImage(wind))ensure();
 g.save();
 // Two wide loops follow the existing floor perspective rather than creating a platform.
 g.globalAlpha=s*.40;tile(g,wind,frame(time,2100),-w*.055,h*.43,w*1.11,h*.47);
 g.globalAlpha=s*.24;tile(g,wind,frame(time,2700,.48),w*.055,h*.49,w*.89,h*.36);
 g.restore();
}
function portrait(g,w,h){if(!readyImage(cloud)){ensure();return;}const s=Math.min(w,h)*.99;g.save();tile(g,cloud,15,(w-s)/2,(h-s)/2,s,s);g.globalAlpha=.72;tile(g,wind,17,w*.07,h*.49,w*.86,h*.43);g.restore();}
window.EyeOfTheStorm={frameCount:COUNT,cloudFrameCount:COUNT,gustFrameCount:COUNT,ensure,ready:()=>readyImage(cloud)&&readyImage(wind),onReady,draw,ground,portrait};
})();
