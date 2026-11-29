/* Shadow Puppeteer: authored body poses and independently registered effect atlas. */
(()=>{
"use strict";
const CELL=192,COLS=8,C=x=>Math.max(0,Math.min(1,x)),E=x=>{x=C(x);return x*x*(3-2*x);};
const sheets={body:new Image(),effects:new Image(),smoke:new Image()};
// Measured lower-robe centers and hem positions for every original pose.
const BODY_X=[108,103,107,110,99,92,97,101,110,107,101,94,87,85,95,98,100,102,101,90,77,82,86,87];
const BODY_Y=[161,162,162,162,162,162,162,162,162,162,162,162,165,166,165,165,165,166,165,165,166,165,165,165];
const ok=(n,im)=>im.complete&&im.naturalWidth===1536&&im.naturalHeight===(n==="body"?576:n==="smoke"?192:768);
const ready=()=>Object.entries(sheets).every(([n,im])=>ok(n,im));
let pending=null,listeners=[];
function ensure(){if(ready())return Promise.resolve(true);if(!pending)pending=Promise.all(Object.entries(sheets).map(([n,im])=>new Promise(resolve=>{if(ok(n,im)){resolve(true);return;}let timer;const done=v=>{clearTimeout(timer);im.onload=im.onerror=null;resolve(v);};timer=setTimeout(()=>done(false),10000);im.onload=()=>done(ok(n,im));im.onerror=()=>done(false);im.src="./assets/shadow-puppeteer-"+n+".webp?v=1";}))).then(rs=>{if(rs.every(Boolean)){listeners.splice(0).forEach(fn=>fn());return true;}return false;}).finally(()=>pending=null);return pending;}
function onReady(fn){if(ready())fn();else{listeners.push(fn);ensure();}}
function tile(g,n,i,x,y,w,h=w){const im=sheets[n];if(ok(n,im))g.drawImage(im,i%COLS*CELL,Math.floor(i/COLS)*CELL,CELL,CELL,x,y,w,h);}
function frame(q,a,b){return a+Math.round(C(q)*(b-a));}
function scene(source,target,p,k=1){p=C(p);const dir=target.x>=500?1:-1,x=500,y=510,hit=.62,body=p<.25?frame(p/.25,0,6):p<.45?frame((p-.25)/.20,7,13):p<.72?frame((p-.45)/.27,14,21):frame((p-.72)/.28,22,23);return {p,k,dir,x,y,hit,frame:body,tx:target.x,ty:target.y};}
function actor(g,s){const size=335;g.save();g.translate(s.x,s.y);g.scale(s.dir,1);g.globalAlpha*=E(s.p/.14)*(1-E((s.p-.82)/.18));tile(g,"body",s.frame,-size*BODY_X[s.frame]/CELL,-size*BODY_Y[s.frame]/CELL,size);g.restore();}
function fx(g,s,row,q,x,y,size,anchor=.5){if(q<0||q>=1)return;g.save();g.globalAlpha*=E(q/.08)*(1-E((q-.86)/.14));tile(g,"effects",row*8+Math.min(7,Math.floor(q*8)),x-size/2,y-size*anchor,size);g.restore();}
function smokeFrame(g,s,q,size){if(q<0||q>=1)return;g.save();g.globalAlpha*=E(q/.08)*(1-E((q-.86)/.14));tile(g,"smoke",Math.min(7,Math.floor(q*8)),s.x-size/2,s.y-size*132/CELL,size);g.restore();}
function smoke(g,s){smokeFrame(g,s,s.p/.30,320);smokeFrame(g,s,(s.p-.76)/.24,300);}
function strings(g,s){const p=s.p;if(p<.28||p>.76)return;const q=(p-.28)/.48,reach=E((p-.28)/.13),fade=1-E((p-.66)/.10);const ax=s.x+s.dir*75,ay=s.y-190+(p>.54?Math.sin(C((p-.54)/.12)*Math.PI)*-25:0);for(const [dx,dy] of [[-18,-135],[18,-102],[0,-50]]){const bx=ax+(s.tx+dx*s.k-ax)*reach,by=ay+(s.ty+dy*s.k-ay)*reach;const len=Math.hypot(bx-ax,by-ay);if(len<1)continue;g.save();g.globalAlpha*=fade;g.translate(ax,ay);g.rotate(Math.atan2(by-ay,bx-ax));tile(g,"effects",8+frame(q,1,6),-len*.10,-48,len*1.20,96);g.restore();}}
function impact(g,s){fx(g,s,2,(s.p-s.hit)/.21,s.tx,s.ty-65*s.k,245*s.k,.54);}
function curse(g,s){fx(g,s,3,(s.p-.68)/.30,s.tx,s.ty-93*s.k,180*s.k,.5);}
function portrait(g,w,h){if(!ready())return;const size=Math.min(w,h)*1.2;tile(g,"body",10,(w-size)/2,(h-size)/2,size);}
window.ShadowPuppeteer={frameCount:24,effectFrameCount:32,smokeFrameCount:8,ready,ensure,onReady,scene,actor,smoke,strings,impact,curse,portrait,error:()=>"Shadow Puppeteer sprite atlases unavailable"};
})();