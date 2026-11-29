const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const a=fs.readFileSync("arena.js","utf8");
const card={kind:"phantomcavalry",testOnly:false,damage:380,hit:.48,scourgeChance:.25,school:"dark"};
const caster={id:"c",team:0,hp:2000},enemies=Array.from({length:4},(_,i)=>({id:"e"+i,team:1,hp:2000,x:750,y:350+i*60,statuses:[]}));
const all=[caster,...enemies],ctx={TEST_PHANTOM_CAVALRY:card,state:{mode:"cpu"},sideUnits:t=>all.filter(u=>u.team===t),getUnit:id=>all.find(u=>u.id===id),damage:(c,t,n)=>{t.hp-=n;return n;},preventsHitEffects:()=>false,canReceiveDebuff:()=>true,addStatus:(u,k)=>u.statuses.push(k),flash(){},recordBattleEvent(){},paintUI(){}};
vm.createContext(ctx);vm.runInContext(a.slice(a.indexOf("  function cavalryTargets("),a.indexOf("  function hellhoundTargets(")),ctx);
assert.deepEqual(Array.from(ctx.cavalryTargets(enemies[1],caster),u=>u.id),["e0","e1","e2"]);
assert.deepEqual(Array.from(ctx.cavalryTargets(enemies[0],caster),u=>u.id),["e0","e1"]);
const action={card,source:"c",runeResult:"success"};
const targets=ctx.cavalryTargets(enemies[1],caster);
for(const t of targets){assert.equal(ctx.applyCavalryHit(action,t,.1),true);assert.equal(ctx.applyCavalryHit(action,t,.1),false);}
assert.deepEqual(enemies.map(e=>e.hp),[1620,1620,1620,2000]);assert.deepEqual(enemies.map(e=>e.statuses.length),[1,1,1,0]);
enemies[1].hp=0;assert.deepEqual(Array.from(ctx.cavalryTargets(enemies[2],caster),u=>u.id),["e0","e2","e3"]);
const render={window:{},Image:class{constructor(){this.complete=true;this.naturalWidth=1536;this.naturalHeight=768;}},setTimeout,clearTimeout};
vm.runInNewContext(fs.readFileSync("assets/phantom-cavalry.js","utf8"),render);
const art=render.window.PhantomCavalry,frames=new Set();
for(let i=0;i<3200;i++){const s=art.scene(caster,targets[0],i/3200);frames.add(s.frame);assert.equal(s.y,targets[0].y);}
assert.equal(frames.size,32);
for(const team of [0,1]){const s=art.scene({team},targets[0],.48);assert.equal(s.x,targets[0].x-(team===0?1:-1)*38);}
const start=art.scene(caster,targets[0],.20),mid=art.scene(caster,targets[0],.34),end=art.scene(caster,targets[0],.48);
assert.ok(mid.x-start.x>(end.x-start.x)*.5,"charge starts at speed");
const draws=[],positions=[];const g={globalAlpha:1,save(){},restore(){},translate(x,y){positions.push([x,y]);},scale(){},drawImage(...args){draws.push(args);}};
for(const p of [.25,.34,.45]){const s=art.scene(caster,targets[0],p);art.aura(g,s);assert.deepEqual(positions.at(-1),[s.x,s.y-36]);assert.equal(draws.at(-1)[2],576,"charging aura uses impact atlas row");}
const count=draws.length;art.aura(g,{...start,p:.10});art.aura(g,art.scene(caster,targets[0],.8));assert.equal(draws.length,count);
console.log("Phantom Cavalry: unique adjacent targets, damage, Mana Scourge and 32 authored pose indices verified.");

assert.ok(JSON.parse(fs.readFileSync("backend/cards.json","utf8")).some(c=>c.id==="phantomcavalry"&&!c.testOnly));
