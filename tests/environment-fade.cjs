const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const a=fs.readFileSync('arena.js','utf8');
let now=1000,owner={id:'a',statuses:[]},messages=[];
const ids=['lightningfield','darkgrounds','groveland','furnace','crystalcavern','permafrost'];
const ctx={state:{environment:null},performance:{now:()=>now},BY_ID:Object.fromEntries(ids.map(id=>[id,{name:id}])),ENVIRONMENT_RUNE:'environment',getUnit:id=>id==='a'?owner:null,recordBattleEvent:s=>messages.push(s)};
vm.runInNewContext(a.slice(a.indexOf('  const FIELD_FADE_MS='),a.indexOf('  function gainElectricalChargeMana(')),ctx);
for(const id of ids){
 ctx.state={environment:{id,ownerId:'a'}};owner.statuses=[{kind:'environment'}];messages=[];
 ctx.clearEnvironment();assert.equal(ctx.state.environment,null);assert.equal(owner.statuses.length,0);assert.equal(messages.length,1);
 assert.equal(ctx.fadingEnvironments(now)[0].id,id);assert.equal(ctx.fadingEnvironments(now)[0].strength,1);
 assert.equal(ctx.fadingEnvironments(now+750)[0].strength,.5);assert.equal(ctx.fadingEnvironments(now+1500).length,0);
}
ctx.state={environment:{id:'groveland',ownerId:'a'}};owner.statuses=[{kind:'environment'}];ctx.consumeStatus(owner,'environment');assert.equal(ctx.state.environment,null);assert.equal(ctx.fadingEnvironments(now).length,1);
ctx.state.environment={id:'furnace',ownerId:'a'};assert.equal(ctx.fadingEnvironments(now+100)[0].id,'groveland');
ctx.state.environment={id:'groveland',ownerId:'a'};assert.equal(ctx.fadingEnvironments(now+100).length,0);
ctx.state={environment:{id:'darkgrounds',ownerId:'missing'}};ctx.clearEnvironment();assert.equal(ctx.state.environment,null);assert.equal(ctx.fadingEnvironments(now)[0].id,'darkgrounds');
assert.ok(a.includes('if(previous&&previous.id!==card.id)beginEnvironmentFade(previous.id)'));
assert.ok(a.includes('for(const layer of fieldLayers)paintFieldLandscape'));
assert.ok(a.includes('strength:layer.strength'));
console.log('All six environmental runes fade after removal, with gameplay state cleared immediately.');
