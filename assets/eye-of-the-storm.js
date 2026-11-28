/* Eye of the Storm: one-shot field clearing gale using the existing low-poly Wind Blast impact artwork. No persistent sky or floor overlay. */
(()=>{
"use strict";
const CELL=192,COUNT=16,wind=new Image(),C=x=>Math.max(0,Math.min(1,x)),E=x=>{x=C(x);return x*x*(3-2*x);};
let pending=null,listeners=[];
const ready=()=>wind.complete&&wind.naturalWidth===768&&wind.naturalHeight===768;
function ensure(){if(ready())return Promise.resolve(true);if(!pending)pending=new Promise(resolve=>{let timer;const done=v=>{clearTimeout(timer);wind.onload=wind.onerror=null;resolve(v);};timer=setTimeout(()=>done(false),12000);wind.onload=()=>done(ready());wind.onerror=()=>done(false);wind.src="./assets/wind-blast-frames.webp?v=0.284.10";}).then(ok=>{if(ok)listeners.splice(0).forEach(fn=>fn());return ok;}).finally(()=>pending=null);return pending;}
function onReady(fn){if(typeof fn!=="function")return;if(ready())fn();else{listeners.push(fn);ensure();}}
function tile(g,i,x,y,w,h){if(ready())g.drawImage(wind,i%4*CELL,Math.floor(i/4)*CELL,CELL,CELL,x,y,w,h);}
function draw(g,{width:w,height:h,progress:p=0,dir=1,layer="back"}={}){
 if(!w||!h||p<=0||p>=1)return;if(!ready()){ensure();return;}
 const intensity=E(p/.10)*(1-E((p-.77)/.23));
 const lanes=layer==="front"?[[.79,.16,.03,.67],[.60,.14,.25,.79]]:[[.21,.25,0,.76],[.39,.20,.12,.65],[.53,.14,.31,.72]];
 g.save();g.translate(dir<0?w:0,0);g.scale(dir,1);
 for(let j=0;j<lanes.length;j++){
  const [y,height,delay,length]=lanes[j],q=(p-delay)/.69;if(q<=0||q>=1)continue;
  const width=w*length,x=-width+(w+width)*q;
  const frame=12+Math.floor((q*9+j)%2),alpha=intensity*E(q/.09)*(1-E((q-.85)/.15));
  g.save();g.globalAlpha*=alpha*(layer==="front"?.58:.83);
  tile(g,frame,x,h*y-h*height/2,width,h*height);
  g.restore();
 }
 g.restore();
}
function portrait(g,w,h){if(!ready()){ensure();return;}g.save();tile(g,12,w*.02,h*.07,w*.96,h*.76);g.globalAlpha=.72;tile(g,13,w*.09,h*.44,w*.83,h*.44);g.restore();}
window.EyeOfTheStorm={frameCount:COUNT,ensure,ready,onReady,draw,portrait};
})();
