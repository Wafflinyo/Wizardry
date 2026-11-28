const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const a=fs.readFileSync('arena.js','utf8');
const definition=a.split('\n').find(l=>l.includes('const TEST_EYE_STORM='));
assert.ok(definition.includes('cost:5,target:"team"'));assert.ok(definition.includes('accuracy:.85'));assert.ok(definition.includes('accuracyBoost:.10'));assert.ok(!definition.includes('fieldRounds'));assert.ok(!definition.includes('fieldBoost'));
assert.ok(a.includes('applyEyeOfTheStorm(c,card)'));assert.ok(!JSON.parse(fs.readFileSync('backend/cards.json','utf8')).some(c=>c.id==='eyeofthestorm'));
const u={hp:2000,team:0,statuses:[]},v={hp:1000,team:0,statuses:[{kind:'tailwind',value:.20}]},full={hp:1000,team:0,statuses:[{kind:'a'},{kind:'b'},{kind:'c'},{kind:'d'}]},enemy={hp:2000,team:1,statuses:[]},dead={hp:0,team:0,statuses:[]};
const ctx={state:{environment:{id:'furnace'}},BY_ID:{furnace:{name:'Furnace'}},alive:team=>[u,v,full,enemy,dead].filter(x=>x.team===team&&x.hp>0),recordBattleEvent(){},clearEnvironment(){ctx.state.environment=null;},applyTailwind(c,t,card){if(t.statuses.length>=4)return false;t.statuses.push({kind:'tailwind',value:card.accuracyBoost,school:card.school});return true;},window:{},setTimeout,clearTimeout,Image:class{constructor(){this.complete=false;}set src(v){this.path=v;this.complete=true;this.naturalWidth=768;this.naturalHeight=768;this.onload?.();}}};
vm.runInNewContext(a.slice(a.indexOf('  function applyEyeOfTheStorm('),a.indexOf('  function applyWintersEmbrace(')),ctx);
const card={school:'wind',accuracyBoost:.10};
assert.equal(ctx.applyEyeOfTheStorm(u,card),true);assert.equal(ctx.state.environment,null);assert.equal(u.statuses[0].value,.10);assert.equal(u.statuses[0].school,'wind');assert.equal(v.statuses[0].value,.20);assert.equal(full.statuses.length,4);assert.equal(enemy.statuses.length,0);assert.equal(dead.statuses.length,0);
u.statuses=[];assert.equal(ctx.applyEyeOfTheStorm(u,card),true);assert.equal(u.statuses.length,1);
vm.runInNewContext(fs.readFileSync('assets/eye-of-the-storm.js','utf8'),ctx);
(async()=>{const art=ctx.window.EyeOfTheStorm;assert.ok(await art.ensure());const positions=[];const g={globalAlpha:1,save(){},restore(){},translate(){},scale(){},drawImage(im,x,y,w,h,dx,dy,dw,dh){assert.ok(x+w<=768&&y+h<=768);positions.push(dx);}};
for(let i=1;i<100;i++){art.draw(g,{width:1000,height:620,progress:i/100,layer:'back'});art.draw(g,{width:1000,height:620,progress:i/100,layer:'front'});}
assert.ok(Math.min(...positions)<0&&Math.max(...positions)>700);const count=positions.length;art.draw(g,{width:1000,height:620,progress:1});assert.equal(positions.length,count);assert.ok(fs.existsSync('assets/wind-blast-frames.webp'));console.log('Eye of the Storm clears fields, grants team Tailwind without stacking, and sweeps wind across arena only during cast.');
})().catch(e=>{console.error(e);process.exitCode=1;});
