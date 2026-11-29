const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const a=fs.readFileSync("arena.js","utf8");
assert.ok(a.includes('id:"shadowpuppeteer",name:"Shadow Puppeteer",school:"dark",cost:5'));
const caster={id:"c",team:0,hp:2000,statuses:[{kind:"puppet_curse",value:.25,cap:300,expiresRound:4,sourceId:"p"}]},target={id:"t",team:1,hp:2000,statuses:[]};
const ctx={state:{round:1},getUnit:()=>target,consumeStatus:(u,k)=>{const i=u.statuses.findIndex(s=>s.kind===k);return i>=0?u.statuses.splice(i,1)[0]:undefined;},loseHp:(s,t,n)=>{const lost=Math.min(t.hp,n);t.hp-=lost;return lost;},flash(){},recordBattleEvent(){}};
vm.createContext(ctx);vm.runInContext(a.slice(a.indexOf("  function applyPuppetCurse("),a.indexOf("  function applySpell(anim)")),ctx);
const spell={source:"c",runeResult:"success"};ctx.beginPuppetCurseDamage(caster,target,200,spell);assert.equal(caster.statuses.length,0);spell.puppetCurseTotal=800;assert.equal(ctx.finishPuppetCurse(spell,caster),200);assert.equal(ctx.finishPuppetCurse(spell,caster),0);
caster.statuses.push({kind:"puppet_curse",value:.25,cap:300,expiresRound:4,sourceId:"p"});const fail={source:"c",runeResult:"failed"};ctx.beginPuppetCurseDamage(caster,target,500,fail);assert.equal(caster.statuses.length,1);
const large={source:"c",runeResult:"success"};ctx.beginPuppetCurseDamage(caster,target,500,large);large.puppetCurseTotal=2000;assert.equal(ctx.finishPuppetCurse(large,caster),300);
const render={window:{},Image:class{},setTimeout,clearTimeout};vm.runInNewContext(fs.readFileSync("assets/shadow-puppeteer.js","utf8"),render);const art=render.window.ShadowPuppeteer;const frames=new Set();for(let i=0;i<3800;i++){const s=art.scene(caster,{x:800,y:550},i/3800);frames.add(s.frame);assert.equal(s.y,510);}assert.equal(frames.size,24);
for(const n of ["body","effects","smoke"])assert.ok(fs.existsSync("assets/shadow-puppeteer-"+n+".webp"));
const registered={window:{},Image:class{set src(v){this.complete=true;this.naturalWidth=1536;this.naturalHeight=v.includes("-body.")?576:v.includes("-smoke.")?192:768;this.onload?.();}},setTimeout,clearTimeout};
vm.runInNewContext(fs.readFileSync("assets/shadow-puppeteer.js","utf8"),registered);
(async()=>{const art=registered.window.ShadowPuppeteer;assert.ok(await art.ensure());const draws=[];const g={globalAlpha:1,save(){},restore(){},translate(){},scale(){},drawImage(...args){draws.push(args);}};for(let i=0;i<24;i++)art.actor(g,{p:.5,x:500,y:510,dir:1,frame:i});assert.ok(draws.every(a=>a[6]<-250&&a[6]>-265&&a[7]===300),"all hems registered to floor");art.smoke(g,{p:.15,x:500,y:510});assert.equal(draws.at(-1)[0].naturalHeight,192,"smoke uses clean dedicated atlas");})().catch(e=>{console.error(e);process.exitCode=1;});
console.log("Shadow Puppeteer: curse cast aggregation, cap, consumption, fizzle and body placement verified.");

assert.ok(JSON.parse(fs.readFileSync("backend/cards.json","utf8")).some(c=>c.id==="shadowpuppeteer"&&!c.testOnly));
