const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const a=fs.readFileSync('arena.js','utf8');
assert.ok(a.includes('cost:6,target:"enemy",kind:"galegriffin",damage:620,turbulenceChance:.25,accuracy:.85'));
assert.ok(JSON.parse(fs.readFileSync('backend/cards.json','utf8')).some(c=>c.id==='galegriffin'&&!c.testOnly));
const caster={id:'s',team:0,hp:2000}, enemies=[{id:'a',team:1,hp:2000,x:800,y:400,statuses:[]},{id:'b',team:1,hp:2000,x:800,y:500,statuses:[]},{id:'dead',team:1,hp:0,x:800,y:500,statuses:[]}];
let rolls=[.24,.25],hits=0;
const ctx={state:{mode:'cpu'},alive:team=>enemies.filter(u=>u.team===team&&u.hp>0),getUnit:id=>[caster,...enemies].find(u=>u.id===id),Math:Object.create(Math),damage:(s,t,n)=>{hits++;t.hp-=n;return n;},preventsHitEffects:()=>false,addStatus:(t,kind,_,value,school)=>{t.statuses.push({kind,value,school});},flash(){},recordBattleEvent(){},paintUI(){},window:{},setTimeout,clearTimeout,Image:class{constructor(){this.complete=false;}set src(s){this.complete=true;this.naturalWidth=1536;this.naturalHeight=s.includes('body')?960:s.includes('gust')?1152:768;this.path=s;this.onload?.();}}};
ctx.Math.random=()=>rolls.shift()??.9;
vm.runInNewContext(a.slice(a.indexOf('  function griffinTargets('),a.indexOf('  function colossusTargets(')),ctx);
const cast={source:'s',card:{testOnly:false,school:'wind',damage:620,turbulenceChance:.25},runeResult:'success'};
const targets=ctx.griffinTargets(caster,enemies[0]);assert.equal(targets.length,1);const previousFlight=.13+Math.min(.10,Math.hypot(enemies[0].x-524,enemies[0].y-447)/480*.10);assert.ok(Math.abs((targets[0].hitAt-.49)/previousFlight-.60)<1e-10);assert.equal(ctx.griffinTargets(caster,enemies[2]).length,0);assert.equal(ctx.griffinTargets(caster,caster).length,0);assert.equal(ctx.griffinTargets(caster).length,0);for(const t of targets){assert.equal(ctx.applyGriffinHit(cast,t),true);assert.equal(ctx.applyGriffinHit(cast,t),false);}
assert.equal(hits,1);assert.equal(enemies[0].hp,1380);assert.equal(enemies[1].hp,2000);assert.equal(enemies[0].statuses[0].kind,'turbulence');assert.equal(enemies[0].statuses[0].school,'wind');assert.equal(enemies[1].statuses.length,0);
vm.runInNewContext(fs.readFileSync('assets/gale-griffin.js','utf8'),ctx);
(async()=>{const art=ctx.window.GaleGriffin;assert.ok(await art.ensure());const seen=new Set(),fx=new Set();const g={globalAlpha:1,save(){},restore(){},translate(){},scale(){},rotate(){},drawImage(im,x,y,w,h,dx,dy,dw,dh){assert.ok(x+w<=im.naturalWidth&&y+h<=im.naturalHeight);assert.equal(dw,dh);if(im.path.includes('body'))seen.add(y/192*8+x/192);else fx.add(im.path);}};
for(let i=1;i<4600;i++){const s=art.scene(caster,targets,i/4600);art.actor(g,s);for(const t of targets){art.travel(g,s,t);art.impact(g,s,t);}}
assert.equal(seen.size,40);assert.equal(fx.size,2);
// Verify body registration throughout the downstroke, including the formerly
// mispacked poses whose low wing tips were mistaken for paw position.
const packedScale=[.65,.65,.65,.65,.65,.65,.65,.65,.65,.65,.65,.647,.614,.65,.465,.589,.475,.48,.541,.606,.548,.65,.65,.65,.65,.65,.65,.65,.65,.65,.65,.65,.65,.65,.65,.65,.65,.65,.65,.65];
for(let frame=0;frame<40;frame++){
 const b=art.bodyPlacement(frame);
 assert.ok(Math.abs(b.correction*packedScale[frame]-.65)<.0001);
 assert.ok(Math.abs(b.x+b.anchorX*b.size/192)<1e-8);
 assert.ok(Math.abs(b.y+b.anchorY*b.size/192)<1e-8);
}
assert.ok(art.bodyPlacement(14).size>600);
assert.ok(art.bodyPlacement(16).anchorX<65);
for(const n of ['body-v2','gust','impact'])assert.ok(fs.existsSync('assets/gale-griffin-'+n+'.webp'));
for(const team of [0,1]){
 for(const p of [0,.1,.2,.35,.49,.58,.70,.78]){const s=art.scene({team},targets,p);assert.equal(s.x,500);assert.equal(s.y,510);assert.equal(s.dir,team?-1:1);}
 assert.equal(art.scene({team},targets,.49).frame,15);
 const origin=art.launchOrigin(art.scene({team},targets,.49));assert.equal(origin.x,500+(team?-24:24));assert.equal(origin.y,447);
 assert.equal(art.scene({team},targets,.544).frame,18);
 assert.equal(art.scene({team},targets,.545).frame,19);
 assert.equal(art.shake(targets[0].hitAt-.01,targets),null);
 assert.ok(Math.abs(art.shake(targets[0].hitAt,targets).x)>=8);
 assert.equal(art.shake(targets[0].hitAt+.08,targets),null);
 assert.ok(art.scene({team},targets,.58).frame>=18);
 assert.ok(art.scene({team},targets,.99).y<0);
}console.log('Gale Griffin: separate atlas playback and individual enemy hits verified.');
})().catch(e=>{console.error(e);process.exitCode=1;});
