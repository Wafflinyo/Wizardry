const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const a=fs.readFileSync('arena.js','utf8');
assert.ok(a.includes('id:"skyserpent",name:"Sky Serpent",school:"wind",cost:8'));
assert.ok(a.includes('damage:800,decayChance:.30,spellDamageReduction:.25,accuracy:.80'));
assert.ok(!a.includes('reductionPierce'));
assert.ok(a.includes('raw*=1-solidity'));
assert.ok(a.includes('raw*=1-shield.value'));
const start=a.indexOf('  function applySkySerpentDecay('),end=a.indexOf('  function applyShatterpointRune(',start);
const test={preventsHitEffects:s=>!!s.blocked,addStatus(t,k,_,v,school){if(t.statuses.length===4&&!t.statuses.some(s=>s.kind===k))return false;const old=t.statuses.find(s=>s.kind===k);if(old)old.value=v;else t.statuses.push({kind:k,value:v,school});},flash(){}};
vm.runInNewContext(a.slice(start,end),test);
const card={school:"wind",decayChance:.30,spellDamageReduction:.25},target={hp:1000,statuses:[]};
assert.equal(test.applySkySerpentDecay(target,card,{},.30),false);
assert.equal(test.applySkySerpentDecay(target,card,{blocked:true},.1),false);
assert.equal(test.applySkySerpentDecay(target,card,{},.299),true);
assert.equal(target.statuses[0].kind,'pressure_drop');assert.equal(target.statuses[0].value,.25);assert.equal(target.statuses[0].school,'wind');
assert.equal(test.applySkySerpentDecay(target,card,{},0),true);assert.equal(target.statuses.length,1);
assert.equal(test.applySkySerpentDecay({hp:0,statuses:[]},card,{},0),false);
assert.equal(test.applySkySerpentDecay({hp:1000,statuses:[{kind:'a'},{kind:'b'},{kind:'c'},{kind:'d'}]},card,{},0),false);
assert.ok(a.includes('const TEST_ONLY_CARDS=[...ICE_TEST_CARDS,TEST_SKY_SERPENT,TEST_TAILWIND]'));
assert.ok(!JSON.parse(fs.readFileSync('backend/cards.json','utf8')).some(c=>c.id==='skyserpent'));
const ctx={window:{},setTimeout,clearTimeout,Image:class{constructor(){this.complete=false;}set src(s){this.path=s;this.complete=true;this.naturalWidth=s.includes('sky-serpent-body')?1536:768;this.naturalHeight=768;this.onload?.();}}};
vm.runInNewContext(fs.readFileSync('assets/sky-serpent.js','utf8'),ctx);
(async()=>{const art=ctx.window.SkySerpent;assert.ok(await art.ensure());assert.equal(art.frameCount,32);
for(const team of [0,1]){
 const target={x:team?200:800,y:450},seen=new Set(),effects=new Set();
 const g={globalAlpha:1,save(){},restore(){},translate(){},scale(){},rotate(){},beginPath(){},rect(){},moveTo(){},lineTo(){},closePath(){},clip(){},drawImage(im,x,y,w,h){assert.ok(x+w<=im.naturalWidth&&y+h<=im.naturalHeight);(im.path.includes('sky-serpent-body')?seen:effects).add(y/192*(im.path.includes('sky-serpent-body')?8:4)+x/192);}};
 for(let i=1;i<4000;i++){const s=art.scene({team},target,i/4000);assert.equal(s.dir,team?-1:1);art.actor(g,s);art.drill(g,s,"back");art.drill(g,s,"front");art.impact(g,s);}
 assert.equal(seen.size,32);assert.equal(effects.size,4);
 let before=0;const widths=[];const probe={...g,drawImage(im,x,y,w,h,dx,dy,dw,dh){before++;widths.push([dw,dh,x,y]);}};
 const windup=art.scene({team},target,.39),diving=art.scene({team},target,.49);
 art.drill(probe,windup,"back");art.drill(probe,windup,"front");assert.equal(before,0);
 art.drill(probe,diving,"back");art.drill(probe,diving,"front");assert.ok(before>=2&&before<=4);assert.ok(widths.every(([w,h,x,y])=>w>450&&w/h>1.7&&y===576&&(x===0||x===192)));
 const hit=art.scene({team},target,.56);assert.ok(Math.abs(hit.x-(target.x-hit.dir*335*.30))<1e-6);
 assert.ok(a.includes("duration:4000,hit:.56"));assert.ok(a.includes("sky-serpent-drill-front"));
}
assert.ok(fs.existsSync('assets/sky-serpent-body.webp'));
console.log('Sky Serpent: 32 poses, independent impact, mirrored dive, test-only registration.');
})().catch(e=>{console.error(e);process.exitCode=1;});
