const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const a=fs.readFileSync("arena.js","utf8");
assert.ok(a.includes('cost:0,target:"ally",selfOnly:true,kind:"soulexchange",hpCost:350,manaRestore:5,accuracy:1'));
assert.ok(!JSON.parse(fs.readFileSync("backend/cards.json","utf8")).some(c=>c.id==="soulexchange"));
const ctx={state:{mode:"tester"},MAX_MANA:20,flash(){},recordBattleEvent(){},paintUI(){}};
vm.createContext(ctx);vm.runInContext(a.slice(a.indexOf("  function restoreTidalMana("),a.indexOf("  function applySpell(anim)")),ctx);
const card={hpCost:350,manaRestore:5};
for(const [hp,mana,expectedHp,expectedMana] of [[351,0,1,5],[1000,18,650,20],[350,0,350,0],[349,0,349,0]]){
 const c={hp,mana,maxMana:20},anim={card,runeResult:"success"};
 ctx.applySoulExchange(anim,c);ctx.applySoulExchange(anim,c);
 assert.equal(c.hp,expectedHp);assert.equal(c.mana,expectedMana);
}
const c={hp:1000,mana:0,maxMana:20},anim={card,runeResult:"failed"};assert.equal(ctx.applySoulExchange(anim,c),false);assert.equal(c.hp,1000);assert.equal(c.mana,0);
console.log("Soul Exchange: HP sacrifice, mana cap, failed cast and duplicate prevention verified.");