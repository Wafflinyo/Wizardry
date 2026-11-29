const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const a=fs.readFileSync("arena.js","utf8");
assert.ok(a.includes('cost:0,target:"ally",selfOnly:true,kind:"soulexchange",hpCost:350,manaRestore:5,accuracy:1'));
assert.ok(JSON.parse(fs.readFileSync("backend/cards.json","utf8")).some(c=>c.id==="soulexchange"&&!c.testOnly));
const ctx={state:{mode:"cpu"},MAX_MANA:20,flash(){},recordBattleEvent(){},paintUI(){}};
vm.createContext(ctx);vm.runInContext(a.slice(a.indexOf("  function restoreTidalMana("),a.indexOf("  function applySpell(anim)")),ctx);
const card={hpCost:350,manaRestore:5};
for(const [hp,mana,expectedHp,expectedMana] of [[351,0,1,5],[1000,18,650,20],[350,0,350,0],[349,0,349,0]]){
 const c={hp,mana,maxMana:20},anim={card,runeResult:"success"};
 ctx.applySoulExchange(anim,c);ctx.applySoulExchange(anim,c);
 assert.equal(c.hp,expectedHp);assert.equal(c.mana,expectedMana);
}
const c={hp:1000,mana:0,maxMana:20},anim={card,runeResult:"failed"};assert.equal(ctx.applySoulExchange(anim,c),false);assert.equal(c.hp,1000);assert.equal(c.mana,0);
console.log("Soul Exchange: HP sacrifice, mana cap, failed cast and duplicate prevention verified.");
Object.assign(ctx,{window:{},setTimeout,clearTimeout,Image:class{set src(v){this.path=v;this.complete=true;this.naturalWidth=1536;this.naturalHeight=768;this.onload?.();}}});
vm.runInContext(fs.readFileSync("assets/soul-exchange.js","utf8"),ctx);
(async()=>{const art=ctx.window.SoulExchange;assert.ok(await art.ensure());const seen=new Set(),body=new Set();
const g={globalAlpha:1,save(){},restore(){},translate(){},scale(){},rotate(){},drawImage(im,x,y,w,h){assert.ok(x+w<=im.naturalWidth&&y+h<=im.naturalHeight);seen.add(im.path);if(im.path.includes("body"))body.add(y/192*8+x/192);}};
for(const x of [200,800])for(let i=0;i<4800;i++){const s=art.scene({x,y:480},i/4800);for(const fn of ["mist","actor","drain","mana"])art[fn](g,s);}
assert.equal(seen.size,4);assert.equal(body.size,32);
for(const x of [200,800])for(const p of [0,.25,.5,.75,1])assert.equal(art.scene({x,y:480},p).y,510,"Soul Exchange uses the center diamond floor");
const l=art.staff(art.scene({x:200,y:480},.5)),r=art.staff(art.scene({x:800,y:480},.5));assert.equal(l.x+r.x,1000);assert.equal(l.y,r.y);
for(const n of ["body","mist","drain","mana"])assert.ok(fs.existsSync("assets/soul-exchange-"+n+".webp"));
console.log("Soul Exchange: four separate atlases and both directions verified.");
})().catch(e=>{console.error(e);process.exitCode=1;});