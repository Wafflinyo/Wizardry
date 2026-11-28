/* Eye of the Storm: isolated authored Wind Blast gusts. No rectangular haze textures or replacement arena. */
(()=>{
"use strict";
const CELL=192,COUNT=4,COLS=4,wind=new Image(),C=x=>Math.max(0,Math.min(1,x)),E=x=>{x=C(x);return x*x*(3-2*x);};
let pending=null,listeners=[];
const ready=()=>wind.complete&&wind.naturalWidth===768&&wind.naturalHeight===768;
function ensure(){if(ready())return Promise.resolve(true);if(!pending)pending=new Promise(resolve=>{let timer;const done=v=>{clearTimeout(timer);wind.onload=wind.onerror=null;resolve(v);};timer=setTimeout(()=>done(false),12000);wind.onload=()=>done(ready());wind.onerror=()=>done(false);wind.src="./assets/wind-blast-frames.webp?v=0.284.10";}).then(ok=>{if(ok)listeners.splice(0).forEach(fn=>fn());return ok;}).finally(()=>pending=null);return pending;}
function onReady(fn){if(typeof fn!=="function")return;if(ready())fn();else{listeners.push(fn);ensure();}}
function tile(g,i,x,y,size){if(ready())g.drawImage(wind,i%COLS*CELL,Math.floor(i/COLS)*CELL,CELL,CELL,x,y,size,size);}
function draw(g,{width:w,height:h,progress:p=0,dir=1,layer="back"}={}){
 if(!w||!h||p<=0||p>=1)return;if(!ready()){ensure();return;}
 const intensity=E(p/.10)*(1-E((p-.84)/.16));
 // Separate, fully transparent faceted gusts: never tile a fog rectangle.
 // Stagger their crossings across the sky, wizard height and near floor.
 // A second wave follows the first, so the full arena feels swept by wind.
 const lanes=layer==="front"?[[.77,.48,.08,.68,-.09],[.61,.43,.28,.70,-.16],[.87,.39,.39,.59,-.04]]:
 [[.20,.52,0,.69,-.12],[.42,.57,.05,.76,-.08],[.63,.48,.17,.71,-.13],[.26,.44,.31,.65,-.06],[.48,.49,.40,.57,-.12]];
 g.save();g.translate(dir<0?w:0,0);g.scale(dir,1);
 for(let j=0;j<lanes.length;j++){
  const [y,scale,delay,travel,angle]=lanes[j],q=(p-delay)/travel;if(q<=0||q>=1)continue;
  const size=Math.min(h*scale,w*.55);
  const x=-size*.55+(w+size*1.1)*q,yy=h*y+Math.sin(q*Math.PI)*h*.035;
  const fade=E(q/.10)*(1-E((q-.82)/.18));
  // The first two impact poses are substantial curved wind ribbons.
  // Crossfade between them, then use the isolated dispersal poses as
  // the gust leaves the battlefield. Keep the original aspect ratio.
  const pose=q<.80?(1-Math.cos(q*Math.PI*6))*.5:1+2*E((q-.80)/.20);
  const first=Math.floor(pose),next=Math.min(3,first+1),mix=pose-first;
  const alpha=intensity*fade*(layer==="front"?.80:.96);
  g.save();g.translate(x,yy);g.rotate(angle);
  g.save();g.globalAlpha*=alpha*(1-mix);tile(g,12+first,-size/2,-size/2,size);g.restore();
  if(mix>0){g.save();g.globalAlpha*=alpha*mix;tile(g,12+next,-size/2,-size/2,size);g.restore();}
  g.restore();
 }
 g.restore();
}
function portrait(g,w,h){if(!ready()){ensure();return;}const size=Math.min(w,h)*.98;g.save();tile(g,12,(w-size)/2,(h-size)/2,size);g.restore();}
window.EyeOfTheStorm={frameCount:COUNT,ensure,ready,onReady,draw,portrait};
})();
