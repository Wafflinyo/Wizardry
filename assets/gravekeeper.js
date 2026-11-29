/* Gravekeeper: separate authored character and effect atlases, registered to the arena floor. */
(()=>{
"use strict";
const CELL=192,COLS=8,C=x=>Math.max(0,Math.min(1,x)),E=x=>{x=C(x);return x*x*(3-2*x);};
const sheets={body:new Image(),effects:new Image()};
const BODY_SIZE=260,BASE_MS=4100,DIRT_DELAY=500,TOTAL_MS=BASE_MS+DIRT_DELAY;
let crispBody=null;
// Sharpen only opaque interior pixels, once, keeping the original sprite alpha and avoiding bright outlines.
function sharpenBody(){
 if(crispBody||typeof document==="undefined"||!ok(sheets.body))return;
 try{
  const c=document.createElement("canvas");c.width=sheets.body.naturalWidth;c.height=sheets.body.naturalHeight;
  const g=c.getContext("2d",{willReadFrequently:true});if(!g)return;g.drawImage(sheets.body,0,0);
  const image=g.getImageData(0,0,c.width,c.height),src=new Uint8ClampedArray(image.data),dst=image.data,stride=c.width*4;
  for(let y=1;y<c.height-1;y++)for(let x=1;x<c.width-1;x++){
   if(x%CELL<2||x%CELL>CELL-3||y%CELL<2||y%CELL>CELL-3)continue;
   const i=y*stride+x*4;
   if(Math.min(src[i+3],src[i-1],src[i+7],src[i-stride+3],src[i+stride+3])<220)continue;
   for(let k=0;k<3;k++){const j=i+k,avg=(src[j-4]+src[j+4]+src[j-stride]+src[j+stride])/4;dst[j]=Math.max(0,Math.min(255,src[j]+Math.max(-18,Math.min(18,(src[j]-avg)*.65))));}
  }
  g.putImageData(image,0,0);crispBody=c;
 }catch(e){/* Original atlas is a safe fallback. */}
}
const ok=im=>im.complete&&im.naturalWidth===1536&&im.naturalHeight===768;
const ready=()=>Object.values(sheets).every(ok);
let pending=null,listeners=[];
function ensure(){if(ready()){sharpenBody();return Promise.resolve(true);}if(!pending)pending=Promise.all(Object.entries(sheets).map(([n,im])=>new Promise(resolve=>{if(ok(im)){resolve(true);return;}let timer;const done=v=>{clearTimeout(timer);im.onload=im.onerror=null;resolve(v);};timer=setTimeout(()=>done(false),10000);im.onload=()=>done(ok(im));im.onerror=()=>done(false);im.src="./assets/gravekeeper-"+n+".webp?v="+(n==="body"?2:1);}))).then(rs=>{if(rs.every(Boolean)){sharpenBody();listeners.splice(0).forEach(fn=>fn());return true;}return false;}).finally(()=>pending=null);return pending;}
function onReady(fn){if(ready())fn();else{listeners.push(fn);ensure();}}
function tile(g,n,i,x,y,w,h=w){const im=sheets[n];if(ok(im))g.drawImage(n==="body"&&crispBody?crispBody:im,i%COLS*CELL,Math.floor(i/COLS)*CELL,CELL,CELL,x,y,w,h);}
function pose(q,a,b){return a+Math.round(C(q)*(b-a));}
function scene(source,target,progress,k=1){
 const elapsed=C(progress)*TOTAL_MS,hold=.79*BASE_MS;
 const p=C((elapsed<=hold?elapsed:elapsed<=hold+DIRT_DELAY?hold:elapsed-DIRT_DELAY)/BASE_MS);
 const effectP=C((elapsed-DIRT_DELAY)/BASE_MS);
 const dir=target.x>=500?1:-1,x=500,y=510,hit=.68,slam=.44,arrive=.57,q=C((effectP-slam)/(arrive-slam)),from=x+dir*62*BODY_SIZE/312,energyX=from+(target.x-from)*q,energyY=y+(target.y-y)*q;
// New authored poses: lower shovel into soil, lever and scoop, lift, then return to idle.
const frame=p<.18?0:p<slam?pose((p-.18)/(slam-.18),0,7):p<.61?pose((p-slam)/(.61-slam),8,17):p<.79?pose((p-.61)/.18,18,23):pose((p-.79)/.21,24,31);
return {p,effectP,k,dir,x,y,tx:target.x,ty:target.y,hit,slam,arrive,energyX,energyY,frame};}
function actor(g,s){const size=BODY_SIZE;g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";g.translate(s.x,s.y);g.scale(s.dir,1);g.globalAlpha*=E((s.p-.025)/.14)*(1-E((s.p-.88)/.12));tile(g,"body",s.frame,-size/2,-size*176/CELL,size);g.restore();}
function fx(g,row,i,x,y,size,alpha=1,dir=1,anchor=176/CELL){g.save();g.translate(x,y);g.scale(dir,1);g.globalAlpha*=alpha;tile(g,"effects",row*8+i,-size/2,-size*anchor,size);g.restore();}
function smoke(g,s){if(s.p<.28){const q=s.p/.28;fx(g,0,pose(q,0,7),s.x,s.y,245,E(q/.15)*(1-E((q-.74)/.26)));}if(s.p>.82){const q=(s.p-.82)/.18;fx(g,0,pose(q,7,0),s.x,s.y,236,E(q/.18)*(1-E((q-.84)/.16)));}}
function travel(g,s){if(s.effectP<s.slam||s.effectP>=s.arrive)return;const q=(s.effectP-s.slam)/(s.arrive-s.slam);fx(g,1,pose(q,0,7),s.energyX,s.energyY,205,E(q/.08)*(1-E((q-.9)/.1)),s.dir);}
function hands(g,s){const q=(s.effectP-s.arrive)/.26;if(q<0||q>=1)return;const i=q<.46?pose(q/.46,0,4):pose((q-.46)/.54,5,7),alpha=E(q/.08)*(1-E((q-.85)/.15));for(const d of [-1,1])fx(g,2,i,s.tx+d*29*s.k,s.ty+3,166*s.k,alpha,d);}
function mark(g,s){const q=(s.effectP-.72)/.25;if(q<0||q>=1)return;fx(g,3,pose(q,0,7),s.tx,s.ty-82*s.k,130*s.k,E(q/.12)*(1-E((q-.82)/.18)),1,.5);}
function portrait(g,w,h){if(!ready())return;const size=Math.min(w,h)*1.2;tile(g,"body",0,(w-size)/2,(h-size)/2,size);}
window.Gravekeeper={frameCount:32,effectFrameCount:32,ready,ensure,onReady,scene,actor,smoke,travel,hands,mark,portrait,error:()=>"Gravekeeper sprite atlases unavailable"};
})();