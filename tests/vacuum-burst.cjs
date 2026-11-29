const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const a=fs.readFileSync('arena.js','utf8');
const d=a.split('\n').find(l=>l.includes('const TEST_VACUUM_BURST='));
assert.ok(d.includes('cost:4'));assert.ok(d.includes('damage:360,runeBonus:60,accuracy:.85'));assert.ok(!d.includes('testOnly:true'));
const ctx={state:{auras:[null,null]},window:{},setTimeout,clearTimeout,Image:class{constructor(){this.complete=false;}set src(v){this.complete=true;this.naturalWidth=1536;this.naturalHeight=1152;this.onload?.();}}};
vm.runInNewContext(a.slice(a.indexOf('  const BENEFICIAL_RUNES='),a.indexOf('  function zenRunes(')),ctx);
const card={damage:360,runeBonus:60},positive=['tailwind','growth','solidity','flow_state'];
for(let n=0;n<=4;n++){const target={team:1,statuses:positive.slice(0,n).map(kind=>({kind}))};target.statuses.push({kind:'burn'},{kind:'turbulence'});assert.equal(ctx.vacuumBurstBase(card,target),360+60*n);}
ctx.state.auras[1]={value:.2};assert.equal(ctx.vacuumBurstBase(card,{team:1,statuses:[]}),420);assert.equal(ctx.vacuumBurstBase(card,{team:1,statuses:positive.map(kind=>({kind}))}),600);
assert.ok(a.includes('damage(c,t,base,card,anim)'));assert.ok(a.includes('card.id==="vacuumburst"?vacuumBurstBase(card,t):card.damage'));
assert.ok(JSON.parse(fs.readFileSync('backend/cards.json','utf8')).some(c=>c.id==='vacuumburst'&&!c.testOnly));
vm.runInNewContext(fs.readFileSync('assets/vacuum-burst.js','utf8'),ctx);
(async()=>{const art=ctx.window.VacuumBurst;assert.ok(await art.ensure());const seen=new Set(),g={globalAlpha:1,save(){},restore(){},translate(){},scale(){},drawImage(im,x,y,w,h,dx,dy,dw,dh){assert.ok(x+w<=1536&&y+h<=1152);assert.equal(dw,dh);seen.add(y/192*8+x/192);}};
for(let i=1;i<3400;i++){const s=art.scene({x:200},{x:800,y:400},i/3400,.62,1);art.draw(g,s);}
const source={x:200},target={x:800,y:400};
assert.ok(art.scene(source,target,.61).size<art.scene(source,target,.35).size);
assert.ok(art.scene(source,target,.70).size>art.scene(source,target,.62).size*2.5);
assert.equal(art.shake(.5),null);assert.ok(art.shake(.64));assert.equal(art.shake(.9),null);
assert.equal(seen.size,48);assert.equal(art.scene({x:200},{x:800,y:400},.62).frame,24);assert.ok(fs.existsSync('assets/vacuum-burst-v5.webp'));assert.ok(fs.readFileSync('assets/vacuum-burst.js','utf8').includes('vacuum-burst-v5.webp?v=5'));console.log('Vacuum Burst: 48 frames, hit timing, +60 per beneficial rune capped at 600.');
})().catch(e=>{console.error(e);process.exitCode=1;});
