const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const a=fs.readFileSync("arena.js","utf8");
assert.ok(a.includes('cost:6,target:"enemy",kind:"damage",damage:580,runeBonus:80,accuracy:.80'));
assert.ok(a.includes("const TEST_ONLY_CARDS=[...ICE_TEST_CARDS]"));
assert.ok(JSON.parse(fs.readFileSync("backend/cards.json","utf8")).some(c=>c.id==="abyssaldevourer"&&!c.testOnly));
const ctx={window:{},setTimeout,clearTimeout,Image:class{set src(v){this.path=v;this.complete=true;this.naturalWidth=1536;this.naturalHeight=v.includes("body-v3")?1152:768;this.onload?.();}}};
vm.createContext(ctx);
vm.runInContext(a.slice(a.indexOf("  const BENEFICIAL_RUNES="),a.indexOf("  function vacuumBurstBase(")),ctx);
const card={damage:580,runeBonus:80};
for(let n=0;n<=5;n++){const kinds=["burn","mana_scourge","soulless","turbulence","soul_drain"].slice(0,n);assert.equal(ctx.abyssalDevourerBase(card,{statuses:kinds.map(kind=>({kind}))}),580+Math.min(n,4)*80);}
assert.equal(ctx.abyssalDevourerBase(card,{statuses:[{kind:"bubble_shield"},{kind:"raging_waters"},{kind:"cursed_hold"},{kind:"healing_seed"},{kind:"environment_rune"}]}),580);
vm.runInContext(fs.readFileSync("assets/abyssal-devourer.js","utf8"),ctx);
(async()=>{const art=ctx.window.AbyssalDevourer;assert.ok(await art.ensure());const seen=new Set(),bodyFrames=new Set();const g={globalAlpha:1,save(){},restore(){},beginPath(){},rect(){},clip(){},translate(){},scale(){},rotate(){},drawImage(im,x,y,w,h){assert.ok(x+w<=im.naturalWidth&&y+h<=im.naturalHeight);seen.add(im.path);if(im.path.includes('body-v3'))bodyFrames.add(y/192*8+x/192);}};
for(const team of [0,1])for(let i=0;i<4800;i++){const s=art.scene({team},{x:team?200:800,y:450},i/4800);for(const fn of ["portal","actor","charge","travel","impact"])art[fn](g,s);}
assert.equal(seen.size,4);assert.equal(art.frameCount,48);assert.equal(art.portalFrameCount,29);
for(const team of [0,1]){const s=art.scene({team},{x:team?200:800,y:450},.53);const m=art.launchOrigin(s);assert.ok(Math.abs(m.x-(500+(team?-1:1)*(141-96)*330/192))<1e-8);assert.ok(Math.abs(m.y-(480+(115-160)*330/192))<1e-8);assert.equal(art.bodyY(s),480);assert.ok(art.bodyY({...s,p:.94})>590);assert.equal(art.launchOrigin({...s,p:.64,frame:30}).x,m.x);}assert.equal(bodyFrames.size,48);assert.equal(art.shake(.65),null);assert.ok(art.shake(.66));for(const n of ["body-v3","portal-v3","beam-v3","impact-v3"])assert.ok(fs.existsSync("assets/abyssal-devourer-"+n+".webp"));console.log("Abyssal Devourer: rune scaling and four independent atlases verified.");
})().catch(e=>{console.error(e);process.exitCode=1;});