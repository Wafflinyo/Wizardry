/* Eye of the Storm: authored 32-frame heavy-gale atlas, square sprite sampling.
   Multiple independently traveling gusts cover the battlefield without stretching. */
(()=>{
"use strict";
const CELL=192,COUNT=32,COLS=8,wind=new Image(),C=x=>Math.max(0,Math.min(1,x)),E=x=>{x=C(x);return x*x*(3-2*x);};
let pending=null,listeners=[];
const ready=()=>wind.complete&&wind.naturalWidth===1536&&wind.naturalHeight===768;
function ensure(){if(ready())return Promise.resolve(true);if(!pending)pending=new Promise(resolve=>{let timer;const done=v=>{clearTimeout(timer);wind.onload=wind.onerror=null;resolve(v);};timer=setTimeout(()=>done(false),12000);wind.onload=()=>done(ready());wind.onerror=()=>done(false);wind.src="./assets/eye-storm-heavy-gusts.webp?v=1";}).then(ok=>{if(ok)listeners.splice(0).forEach(fn=>fn());return ok;}).finally(()=>pending=null);return pending;}
function onReady(fn){if(typeof fn!=="function")return;if(ready())fn();else{listeners.push(fn);ensure();}}
function tile(g,i,x,y,size){if(ready())g.drawImage(wind,i%COLS*CELL,Math.floor(i/COLS)*CELL,CELL,CELL,x,y,size,size);}
function draw(g,{width:w,height:h,progress:p=0,dir=1,layer="back"}={}){
 if(!w||!h||p<=0||p>=1)return;if(!ready()){ensure();return;}
 const intensity=E(p/.09)*(1-E((p-.82)/.18));
 // All sprite dimensions are square, based on viewport height rather than width.
 // Three background streams and two foreground streams cross with staggered timing.
 const lanes=layer==="front"?[[.82,.68,.10,.82],[.56,.60,.23,.72]]:[[.18,.76,0,.85],[.36,.66,.14,.90],[.61,.57,.04,.78]];
 g.save();g.translate(dir<0?w:0,0);g.scale(dir,1);
 for(let j=0;j<lanes.length;j++){
  const [y,scale,delay,travel]=lanes[j],q=(p-delay)/travel;if(q<=0||q>=1)continue;
  const size=Math.min(h*scale,w*.70);
  const x=-size+(w+size)*q,yy=h*y-size/2;
  const frame=Math.min(COUNT-1,Math.floor(q*COUNT));
  const alpha=intensity*E(q/.08)*(1-E((q-.90)/.10));
  g.save();g.globalAlpha*=alpha*(layer==="front"?.72:.94);tile(g,frame,x,yy,size);g.restore();
 }
 g.restore();
}
function portrait(g,w,h){if(!ready()){ensure();return;}const size=Math.min(w,h)*.98;g.save();tile(g,18,(w-size)/2,(h-size)/2,size);g.restore();}
window.EyeOfTheStorm={frameCount:COUNT,ensure,ready,onReady,draw,portrait};
})();
