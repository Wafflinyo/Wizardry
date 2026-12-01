/* Shared build rules. No DOM, storage or transport dependencies. */
(function(root){'use strict';
const elements=['water','earth','lightning','nature','wind','dark','fire','ice'];
const clothingColors=Object.freeze({"#6f4ab4":"Amethyst","#3269c1":"Royal Blue","#128e9e":"Ocean Teal","#2c8a64":"Emerald","#b83a55":"Crimson","#d08a34":"Amber","#ad5c9d":"Rose","#44526b":"Slate","#dfd8c7":"Ivory","#30293c":"Midnight","#322c33":"Raven","#694839":"Chestnut","#ae6045":"Copper","#d6b06e":"Honey","#eee2d2":"Pearl","#84919e":"Silver","#645486":"Violet","#297c80":"Teal","#aa394e":"Ruby","#3176ad":"Sapphire","#459366":"Soft Emerald"});
const colors=Object.keys(clothingColors);
const clothingOptions=Object.freeze({original:"Original",...clothingColors});
const skins=['#cca084','#f1cfad','#e7b081','#c7885b','#a96b4a','#805036','#58382f','#81b9c8','#b197c5','#f8e0cc','#dfb798','#be906e','#995e43','#684332','#432b26','#899e81'];
const dyes={"#322c33":"Raven","#694839":"Chestnut","#ae6045":"Copper","#d6b06e":"Honey","#eee2d2":"Pearl","#84919e":"Silver","#645486":"Violet","#297c80":"Teal","#aa394e":"Ruby","#3176ad":"Sapphire","#459366":"Emerald"};
const dyeOptions={original:"Original",...dyes};
const gear={
 hairColor:{label:"Hair color",options:dyeOptions},beardColor:{label:"Facial hair color",options:dyeOptions},
 crystalColor:{label:"Staff crystal",options:dyeOptions},bootColor:{label:"Boot color",options:clothingOptions},
 robeTrim:{label:"Robe trim",options:clothingOptions},hatTrim:{label:"Hat band",options:clothingOptions},
 staffWood:{label:"Staff wood color",options:{original:"Original oak","#7b4a30":"Walnut","#633636":"Redwood","#bc8a54":"Honey maple","#c7b8a1":"Pale ash","#413a49":"Ebony","#516744":"Mosswood","#52637a":"Stormwood","#79507f":"Witchwood"}},
 staffSculpt:{label:"Staff sculpt",options:{original:"Smooth wood",spiral:"Spiral ridges",rings:"Raised rings",collared:"Wide collars",vcut:"Raised V",circle:"Raised circles",dots:"Raised dots",xcut:"Raised X"}}
};
function gearLook(p){return Object.fromEntries(Object.entries(gear).map(([key,field])=>[key,Object.hasOwn(field.options,p?.[key])?p[key]:"original"]));}
const names={water:'Water',earth:'Earth',lightning:'Lightning',nature:'Nature',wind:'Wind',dark:'Dark',fire:'Fire',ice:'Ice'};
const MAX_LEVEL=21;
function baseline(level=MAX_LEVEL){level=Math.max(1,Math.min(MAX_LEVEL,Math.floor(level)));return {level,hp:2000+(level>=2?150+75*(level-2):0),mana:15+level-1,points:level-1};}
function orderedSpells(cards,school){
 return cards.filter(c=>c.school===school).sort((a,b)=>a.cost-b.cost||(a.id<b.id?-1:a.id>b.id?1:0));
}
// Explicit balance tiers. Within each tier, order is used for starter and NPC decks.
const SPELL_TIERS=Object.freeze(Object.fromEntries(Object.entries({
 water:["waterblast crabgiant calming ragingwaters flowstate bubbleshield hydrocannon octo ripcurrent hightide","waterprison undertow tidalexchange shark","fountainofyouth sirensmelody croc","whale hydroserpent poseidon"],
 earth:["rockblast scorpion bender solidity sandwarrior landray giantarmadillo boulderweight quicksilver rogginbowler","kineticsand cyclops faultlinebulwark quicksand","earthquake petrify crystalcavern","tectoniccrush sentinelfissure meteorshower"],
 lightning:["shockblast volt electrodisc electricalcharge static livewire rod claritystrike magneticpulse shortcircuit","lightningball chainedjavelin electriceel thundermine","thunder thunderbirds lightningfield","stormlizard thundergoddrums zeus"],
 nature:["solarblast bulletseed venustrap growth thornyhug killerbees photosynthesis briarremedy bloom guardianroots","thornwrap centaur estel lifevine","drowzyflowers groveland stampede","tree healingaura mothernature"],
 wind:["windblast razorang zen winddome tailwind turbulence scaldingair pressuredrop aromatherapy ronin","wind acidair vacuumburst windfist","sticksandstones windrazor galegriffin","eyeofthestorm skyserpent wynzor"],
 dark:["darkblast undead soul decaystrength manascourge jack blooddebt cursedhold soulexchange wickedwitch","soulghoul vampire gravekeeper shadowpuppeteer","soulharvest abyssaldevourer darkgrounds","darksorcerer phantomcavalry reaper"],
 fire:["blazingembers devil arrows rage gunpowderkiss flamewheel backdraft ringoffire grillmaster flashover","kamikaze flamingflamingo reikel dragon","furnace hellhound sunfire","volcaniceruption infernotitan burningpheonix"],
 ice:["iceblast totallyrad penguins frozentouch coldstorage wintersembrace shatterpoint glacierlance frosty doublepick","freezing reflectiveice yeti bear","crystalicemirrors permafrost mammothiceshard","blizzard heizmann frostboundcolossus"],
}).map(([school,tiers])=>[school,Object.freeze(tiers.map(t=>Object.freeze(t.split(" "))))])));
const UNLOCK_ORDER=Object.fromEntries(Object.entries(SPELL_TIERS).map(([school,tiers])=>[school,tiers.flat()]));
function unlockOrder(cards,school){
 const order=UNLOCK_ORDER[school]||[];
 const byId=new Map(orderedSpells(cards,school).map(card=>[card.id,card]));
 const ranked=order.map(id=>byId.get(id)).filter(Boolean);
 return [...ranked,...Array.from(byId.values()).filter(card=>!order.includes(card.id))];
}
const MAX_COPIES=4;
const GRIMOIRE_LEVELS=Object.freeze([2,5,8,10,15,21]);
function spellTier(cards,card){const i=SPELL_TIERS[card.school]?.findIndex(t=>t.includes(card.id))??-1;return i<0?4:i+1;}
function levelTier(level){return Math.max(1,Math.min(4,Math.ceil(level/5)));}
// Per-target stagger on a successful damaging cast, not each animation hit.
const STAGGER_WEIGHT={earth:.16,lightning:.145,ice:.115,wind:.105,fire:.09,water:.085,dark:.075,nature:.065};
const STAGGER_OVERRIDES=Object.freeze({
 // water
 waterblast:7,crabgiant:28,hydrocannon:36,octo:44,ripcurrent:20,waterprison:12,undertow:26,shark:48,croc:68,whale:34,hydroserpent:38,poseidon:85,
 // earth
 rockblast:16,scorpion:52,bender:76,landray:62,giantarmadillo:60,boulderweight:0,quicksilver:64,rogginbowler:90,kineticsand:88,cyclops:105,faultlinebulwark:28,quicksand:25,earthquake:75,tectoniccrush:120,sentinelfissure:95,meteorshower:90,
 // lightning
 shockblast:14,volt:48,electrodisc:54,static:18,magneticpulse:24,shortcircuit:60,lightningball:45,chainedjavelin:55,electriceel:75,thundermine:30,thunder:92,thunderbirds:90,stormlizard:115,thundergoddrums:72,zeus:150,
 // nature
 solarblast:6,bulletseed:16,thornyhug:16,killerbees:24,bloom:10,venustrap:34,guardianroots:12,thornwrap:12,centaur:44,stampede:36,tree:60,
 // wind
 windblast:9,razorang:40,scaldingair:16,pressuredrop:42,ronin:48,wind:30,acidair:10,vacuumburst:55,windfist:65,sticksandstones:36,windrazor:72,galegriffin:70,skyserpent:92,wynzor:100,
 // dark
 darkblast:7,undead:25,soul:10,jack:26,blooddebt:26,cursedhold:30,wickedwitch:35,soulghoul:30,gravekeeper:34,shadowpuppeteer:38,vampire:42,soulharvest:45,abyssaldevourer:58,phantomcavalry:35,darksorcerer:40,reaper:82,
 // fire
 blazingembers:8,devil:24,arrows:14,gunpowderkiss:15,flamewheel:24,backdraft:22,ringoffire:8,grillmaster:45,flashover:42,flamingflamingo:30,kamikaze:58,reikel:65,dragon:70,hellhound:43,sunfire:70,volcaniceruption:48,infernotitan:90,burningpheonix:110,
 // ice
 iceblast:10,totallyrad:40,penguins:36,shatterpoint:48,doublepick:55,glacierlance:50,frosty:52,reflectiveice:20,yeti:72,bear:78,crystalicemirrors:20,mammothiceshard:95,blizzard:22,frostboundcolossus:68,heizmann:100,
});
function staggerAmount(card){
 if(Object.hasOwn(STAGGER_OVERRIDES,card.id))return STAGGER_OVERRIDES[card.id];
 const hitTotal=(card.id==='penguins'||card.id==='ronin')?(card.damage||0)*3:(card.hitDamage||0)*(card.hits||1);
 const base=Math.max(card.damage||0,hitTotal,card.coatDamage||0,card.water_prisonDamage||0,card.seedDamage||0,card.burnDamage||0,card.poisonDamage||0,card.frostDamage||0,card.curseDamage||0,card.retaliation||0,card.sinkDamage||0,card.mineDamage||0);
 if(!base)return 0;
 return Math.max(5,Math.round((base*(STAGGER_WEIGHT[card.school]||.09)+(card.stunChance||card.flinchChance||card.freezeChance||0)*25)*(card.target==='all_enemies'?.82:1)/2)*2);
}
const YELVIN_EPIC_CARDS=Object.freeze(['waterprison','undertow','faultlinebulwark','quicksand','chainedjavelin','thundermine','thornwrap','centaur','acidair','windfist','soulghoul','gravekeeper','flamingflamingo','reikel','reflectiveice','yeti']);
function fanaDeck(cards,rng=Math.random){const counts={"blazingembers":3,"shockblast":3,"devil":2,"arrows":2,"rage":2,"flamewheel":2,"volt":2,"electrodisc":2,"shortcircuit":2,"flamingflamingo":1,"reikel":1,"chainedjavelin":1,"electriceel":1},deck=[];for(const [id,n] of Object.entries(counts)){const c=cards.find(c=>c.id===id);if(!c||!['fire','lightning'].includes(c.school)||spellTier(cards,c)>2)throw Error('Invalid Fana card: '+id);for(let i=0;i<n;i++)deck.push(id);}return shuffle(deck,rng);}
function yelvinDeck(cards,rng=Math.random){
 const counts={"winddome":2,"jack":2,"ronin":2,"darkblast":4,"vampire":2,"soulghoul":2,"turbulence":2,"pressuredrop":2,"darksorcerer":1,"darkgrounds":1,"windfist":2,"aromatherapy":2},result=[];
 for(const [id,count] of Object.entries(counts)){if(!cards.some(c=>c.id===id))throw Error('Missing Yelvin card: '+id);for(let i=0;i<count;i++)result.push(id);}
 return shuffle(result,rng);
}
function yelvinMinionDeck(cards,masteries,rng=Math.random){
 const counts={"manascourge":3,"soul":3,"undead":3,"jack":3,"decaystrength":3,"soulghoul":2,"phantomcavalry":1,"wickedwitch":1,"darkgrounds":1,"darkblast":4},deck=[];
 for(const [id,count] of Object.entries(counts)){if(!cards.some(c=>c.id===id&&c.school==='dark'))throw Error('Missing minion card: '+id);for(let i=0;i<count;i++)deck.push(id);}
 return shuffle(deck,rng);
}
const LOOT_HATS=Object.freeze([{"id":"calmWatersHat","name":"Calming Waters Hat","school":"water","model":"pointed","hp":175,"mana":3,"damage":0,"heal":0,"reduction":0,"burn":0,"accuracy":0,"deathHeal":0,"siphonHeal":0},{"id":"flamingHat","name":"Flaming Hat","school":"fire","model":"pointed","hp":50,"mana":0,"damage":0.05,"heal":0,"reduction":0,"burn":0.05,"accuracy":0,"deathHeal":0,"siphonHeal":0},{"id":"blessingsHat","name":"Blessing Hat","school":"nature","model":"pointed","hp":250,"mana":0,"damage":0,"heal":0.05,"reduction":0,"burn":0,"accuracy":0,"deathHeal":0,"siphonHeal":0},{"id":"stoneCap","name":"Stone Cap","school":"earth","model":"top","hp":125,"mana":0,"damage":0,"heal":0,"reduction":0.05,"burn":0,"accuracy":0,"deathHeal":0,"siphonHeal":0},{"id":"voltHat","name":"Volt Cap","school":"lightning","model":"top","hp":50,"mana":0,"damage":0.05,"heal":0,"reduction":0,"burn":0,"accuracy":0.05,"deathHeal":0,"siphonHeal":0},{"id":"turbineHat","name":"Turbine Hat","school":"wind","model":"pointed","hp":75,"mana":2,"damage":0.03,"heal":0,"reduction":0,"burn":0,"accuracy":0,"deathHeal":0,"siphonHeal":0},{"id":"iglooHat","name":"Igloo Hood","school":"ice","model":"hood","hp":75,"mana":2,"damage":0,"heal":0,"reduction":0.03,"burn":0,"accuracy":0,"deathHeal":0,"siphonHeal":0},{"id":"darkHood","name":"Dark Hood","school":"dark","model":"hood","hp":150,"mana":0,"damage":0,"heal":0,"reduction":0,"burn":0,"accuracy":0,"deathHeal":0.05,"siphonHeal":0.03}]);
function equippedLootHat(p){return LOOT_HATS.find(h=>h.id===p?.lootHat&&p.masteries?.includes(h.school))||null;}
function rollHat(profile,rng,rarity,biased,affinityChance=.8){const pool=biased?affinityDropPool(LOOT_HATS,profile,rng,affinityChance):LOOT_HATS;return {kind:'item',id:pool[Math.min(pool.length-1,Math.floor(rng()*pool.length))].id,qty:1,rarity};}
function affinityDropPool(pool,profile,rng,affinityChance=.8){const own=pool.filter(c=>profile?.masteries?.includes(c.school)),other=pool.filter(c=>!profile?.masteries?.includes(c.school));return own.length&&other.length?(rng()<affinityChance?own:other):pool;}
function rollYelvinLoot(cards,profile,rng=Math.random){
 const pick=arr=>arr[Math.min(arr.length-1,Math.floor(rng()*arr.length))],range=(lo,hi)=>lo+Math.floor(rng()*(hi-lo+1)),rolls=range(2,5),loot=[],owned={...profile?.rogue?.owned};let gold=range(180,300);
 const items=(ids,rarity)=>({kind:'item',id:pick(ids),rarity,qty:1});
 function cardDrop(tier,rarity){const pool=cards.filter(c=>spellTier(cards,c)===tier&&(tier!==2||YELVIN_EPIC_CARDS.includes(c.id))&&(owned[c.id]||0)<MAX_COPIES);if(!pool.length)return null;const card=pick(affinityDropPool(pool,profile,rng));owned[card.id]=(owned[card.id]||0)+1;return {kind:'card',id:card.id,rarity,qty:1};}
 for(let i=0;i<rolls;i++){
  const rarity=rollLootRarity(rng);let drop;
  if(rarity==='common')drop=items(['huliburRoot','picoRoot','redRooSap','blueRooSap','orangeRooSap'],'common');
  else if(rarity==='uncommon'){drop=rng()<.5?items(['health','mana'],'uncommon'):cardDrop(1,'uncommon');if(!drop)drop=items(['health','mana'],'uncommon');}
  else if(rarity==='rare'){const v=rng();drop=v<.30?items(['majorHealth','majorMana'],'rare'):v<.55?items(['caballLeaves'],'rare'):v<.70?items(['raidKeyWhite'],'rare'):{kind:'gold',qty:range(60,120),rarity:'rare'};}
  else if(rarity==='epic'){drop=rng()<.75?cardDrop(2,'epic'):null;if(!drop)drop={kind:'gold',qty:range(200,400),rarity:'epic'};}
  else drop=rollHat(profile,rng,'legendary',true);
  if(drop.kind==='gold')gold+=drop.qty;loot.push(drop);
 }return {gold,loot,rolls};
}

// Shared rarity policy for any loot table with a Legendary reward pool.
const LEGENDARY_DROP_CHANCE=.05;
const LOOT_RARITY_CHANCES=Object.freeze({common:.40,uncommon:.25,rare:.20,epic:.10,legendary:LEGENDARY_DROP_CHANCE});
function rollLootRarity(rng=Math.random){const p=rng(),r=LOOT_RARITY_CHANCES;if(p>=1-r.legendary)return 'legendary';if(p<r.common)return 'common';if(p<r.common+r.uncommon)return 'uncommon';if(p<r.common+r.uncommon+r.rare)return 'rare';return 'epic';}
function rollHalaLoot(cards,profile,rng=Math.random){
 const range=(lo,hi)=>lo+Math.floor(rng()*(hi-lo+1)),pick=arr=>arr[Math.min(arr.length-1,Math.floor(rng()*arr.length))],rolls=range(2,5),loot=[],owned={...profile?.rogue?.owned};
 let gold=range(140,240);
 const item=(id,lo,hi,rarity)=>({kind:'item',id,qty:range(lo,hi),rarity});
 const bonus=(lo,hi,rarity)=>({kind:'gold',qty:range(lo,hi),rarity});
 function card(tier,rarity,biased){
   const pool=cards.filter(c=>spellTier(cards,c)===tier&&(owned[c.id]||0)<MAX_COPIES);
   if(!pool.length)return null;
   const schools=[...new Set(pool.map(c=>c.school))];
   const pickSchool=biased?null:pick(schools);
   const chosen=pick(biased?affinityDropPool(pool,profile,rng):pool.filter(c=>c.school===pickSchool));
   owned[chosen.id]=(owned[chosen.id]||0)+1;return {kind:'card',id:chosen.id,qty:1,rarity};
 }
 for(let i=0;i<rolls;i++){
   const rarity=rollLootRarity(rng);let drop;
   if(rarity==='common')drop=pick([()=>card(1,'common',false),()=>item('caballLeaves',1,3,'common'),()=>item('blueRooSap',3,5,'common')])()||item('caballLeaves',1,3,'common');
   else if(rarity==='uncommon')drop=pick([()=>item('health',1,2,'uncommon'),()=>item('mana',1,2,'uncommon'),()=>bonus(30,70,'uncommon')])();
   else if(rarity==='rare')drop=pick([()=>item('raidKeyWhite',1,1,'rare'),()=>bonus(90,170,'rare'),()=>item('huliburRoot',8,15,'rare'),()=>item('picoRoot',8,15,'rare'),()=>item('majorHealth',1,2,'rare')])();
   else if(rarity==='epic')drop=pick([()=>item('majorMana',2,3,'epic'),()=>bonus(220,380,'epic'),()=>card(2,'epic',true)])()||bonus(220,380,'epic');
   else drop=pick([()=>bonus(600,1000,'legendary'),()=>card(3,'legendary',false),()=>rollHat(profile,rng,'legendary',true,.70)])()||bonus(600,1000,'legendary');
   if(drop.kind==='gold')gold+=drop.qty;loot.push(drop);
 }return {gold,loot,rolls};
}

function unlockLevel(index,masteryCount){
 const single=masteryCount===1;
 const starters=single?7:5;
 if(index<starters)return 1;
 return Math.min(15,5*(1+Math.floor((index-starters)/(single?1:2))));
}
function unlockedSpells(cards,masteries,level){
 return masteries.flatMap(school=>unlockOrder(cards,school).filter((_,i)=>unlockLevel(i,masteries.length)<=level));
}
function deckSize(available){return Math.min(24,MAX_COPIES*available.length);}
function progressionDeck(cards,masteries,level,current=[]){
 const available=unlockedSpells(cards,masteries,level),limit=deckSize(available);
 const legal=new Set(available.map(c=>c.id)),counts=new Map(),deck=[];
 function add(id){
  const copies=counts.get(id)||0;
  if(deck.length>=limit||copies>=MAX_COPIES||!legal.has(id))return;
  deck.push(id);counts.set(id,copies+1);
 }
 current.forEach(add);
 const choices=shuffle(available);
 for(let pass=1;pass<=MAX_COPIES;pass++)for(const card of choices)if((counts.get(card.id)||0)<pass)add(card.id);
 return deck;
}
function rogueSchedule(cards,masteries,seen,start=1){return GRIMOIRE_LEVELS.filter(n=>n>start);}
function rogueStarter(cards,masteries){
 const single=masteries.length===1,owned={},deck=[];
 for(const school of masteries)for(const card of unlockOrder(cards,school).slice(0,single?6:4)){
  owned[card.id]=single?4:3;for(let i=0;i<owned[card.id];i++)deck.push(card.id);
 }
 return {deck,rogue:{version:4,owned,seen:Object.keys(owned),schedule:rogueSchedule(cards,masteries,Object.keys(owned)),pending:null,gold:0,replayFloor:1}};
}
function cleanRogue(raw,cards,masteries){
 const legal=new Set(cards.map(c=>c.id)),owned={};
 for(const [id,n] of Object.entries(raw?.owned||{}))if(legal.has(id)&&Number.isInteger(n)&&n>0)owned[id]=Math.min(4,n);
 const seen=[...new Set([...Object.keys(owned),...(Array.isArray(raw?.seen)?raw.seen.filter(id=>legal.has(id)):[])])];
 const schedule=[...new Set((Array.isArray(raw?.schedule)?raw.schedule:[]).filter(n=>Number.isInteger(n)&&n>=2&&n<=MAX_LEVEL))].sort((a,b)=>a-b);
 let pending=null;
 if(raw?.pending&&Array.isArray(raw.pending.groups)){
  const groups=raw.pending.groups.filter(g=>masteries.includes(g.school)&&Array.isArray(g.ids)).map(g=>({school:g.school,ids:[...new Set(g.ids.filter(id=>legal.has(id)&&!owned[id]&&cards.find(c=>c.id===id)?.school===g.school))].slice(0,masteries.length===1?3:2)})).filter(g=>g.ids.length);
  if(groups.length)pending={level:Math.max(2,Math.min(MAX_LEVEL,Number(raw.pending.level)||2)),groups};
 }
 return {version:raw?.version===4?4:raw?.version===3?3:raw?.version===2?2:1,owned,seen,schedule,pending,gold:Math.max(0,Math.min(100000000,Math.floor(Number(raw?.gold)||0))),replayFloor:Math.max(1,Math.min(21,Math.floor(Number(raw?.replayFloor)||1)))};
}
function availableSpells(cards,p){return p.rogue?cards.filter(c=>p.masteries.includes(c.school)&&p.rogue.owned[c.id]>0):unlockedSpells(cards,p.masteries,p.level);}
function copyLimit(p,id){return p.rogue?(p.rogue.owned[id]||0):MAX_COPIES;}
function fillOwned(cards,p){
 if(!p.rogue)return progressionDeck(cards,p.masteries,p.level,p.deck);
 const deck=[],counts={},available=availableSpells(cards,p),legal=new Set(available.map(c=>c.id));
 const add=id=>{if(legal.has(id)&&deck.length<24&&(counts[id]||0)<copyLimit(p,id)){deck.push(id);counts[id]=(counts[id]||0)+1;}};
 (p.deck||[]).forEach(add);for(let i=0;i<4;i++)for(const c of available)add(c.id);return deck;
}
function migrateRogue(cards,p){
 if(p.rogue){const r=cleanRogue(p.rogue,cards,p.masteries);if(r.version!==4){
  const oldVersion=r.version,oldPending=r.pending?.level;
  r.version=4;
  r.schedule=oldVersion>=2?[...new Set(r.schedule.map(n=>n===20?21:n).filter(n=>GRIMOIRE_LEVELS.includes(n)))]:rogueSchedule(cards,p.masteries,r.seen,p.level);
  if(oldPending===20){r.pending=null;if(!r.schedule.includes(21))r.schedule.push(21);r.schedule.sort((a,b)=>a-b);}
  if(oldPending&&oldPending!==20){r.pending=null;if(GRIMOIRE_LEVELS.includes(oldPending)){r.pending=makeOffer(cards,{...p,rogue:r},oldPending);if(r.pending)r.seen=[...new Set([...r.seen,...r.pending.groups.flatMap(g=>g.ids)])];}}
 }return queueReachedOffers(cards,{...p,rogue:r});}
 if(p.level===1&&!p.finalBossUnlocked&&!p.towerCleared)return {...p,...rogueStarter(cards,p.masteries)};
 const owned={};for(const id of p.deck||[])if(cards.some(c=>c.id===id&&p.masteries.includes(c.school)))owned[id]=Math.min(4,(owned[id]||0)+1);
 for(const [id,n] of Object.entries(rogueStarter(cards,p.masteries).rogue.owned))if(!owned[id])owned[id]=n;
 return {...p,rogue:{version:4,owned,seen:Object.keys(owned),schedule:p.towerCleared?[]:rogueSchedule(cards,p.masteries,Object.keys(owned),p.level),pending:null,gold:0,replayFloor:1}};
}
function rogueFloor(p){return p.towerCleared?(p.rogue?.replayFloor||1):p.level>=20&&p.finalBossUnlocked?21:Math.min(21,p.level);}
function goldReward(floor){return 50+10*floor;}
function libraryPrice(card){return 100+40*card.cost;}
function makeOffer(cards,p,level,rng=Math.random){
 const r=p.rogue,width=p.masteries.length===1?3:2,groups=[],tier=levelTier(level);
 for(const school of p.masteries){
  const missing=unlockOrder(cards,school).filter(c=>spellTier(cards,c)===tier&&!r.owned[c.id]);
  const fresh=shuffle(missing.filter(c=>!r.seen.includes(c.id)),rng);
  const repeated=shuffle(missing.filter(c=>r.seen.includes(c.id)),rng);
  const ids=[...fresh,...repeated].slice(0,width).map(c=>c.id);
  if(ids.length)groups.push({school,ids});
 }
 return groups.length?{level,groups}:null;
}
function queueReachedOffers(cards,p,rng=Math.random){
 const r=p.rogue;if(!r||r.pending)return p;
 while(r.schedule.some(n=>n<=p.level)){
  const reached=r.schedule.find(n=>n<=p.level);r.schedule=r.schedule.filter(n=>n!==reached);
  r.pending=makeOffer(cards,p,reached,rng);
  if(r.pending){r.seen=[...new Set([...r.seen,...r.pending.groups.flatMap(g=>g.ids)])];break;}
 }
 return p;
}
function grantSpell(cards,p,id,qty=1){
 if(!cards.some(c=>c.id===id)||!Number.isInteger(qty)||qty<1)throw Error('Invalid card reward.');
 const r=cleanRogue(p.rogue,cards,p.masteries);r.owned[id]=Math.min(MAX_COPIES,(r.owned[id]||0)+qty);r.seen=[...new Set([...r.seen,id])];return {...p,rogue:r};
}
function rollCardDrop(cards,p,level,boss=false,rng=Math.random){
 if(!boss&&rng()>=.20)return null;const tier=levelTier(level),offered=new Set(p.rogue?.pending?.groups.flatMap(g=>g.ids)||[]);
 const pool=cards.filter(c=>spellTier(cards,c)===tier&&(p.rogue?.owned[c.id]||0)<MAX_COPIES&&!offered.has(c.id));
 const preferred=affinityDropPool(pool,p,rng);return preferred.length?preferred[Math.min(preferred.length-1,Math.floor(rng()*preferred.length))].id:null;
}
function awardFloor(cards,profile,floor,winId,rng=Math.random){
 if(profile.lastTowerWin===winId)return profile;
 const p={...profile,rogue:cleanRogue(profile.rogue,cards,profile.masteries),lastTowerWin:winId};p.rogue.gold+=goldReward(floor);
 if(rogueFloor(profile)!==floor)return p;
 if(p.towerCleared){p.rogue.replayFloor=floor===21?1:floor+1;return p;}
 const next=awardFieldXp(cards,p,towerXpReward(floor));Object.assign(p,next);p.finalBossUnlocked=!!p.finalBossUnlocked||(floor>=20&&p.level>=MAX_LEVEL)||floor===21;p.towerCleared=floor===21;
 if(p.towerCleared){p.rogue.replayFloor=1;return queueReachedOffers(cards,p,rng);}
 return queueReachedOffers(cards,p,rng);
}
function chooseOffer(cards,p,choices){
 const r=cleanRogue(p.rogue,cards,p.masteries),pending=r.pending;
 if(!pending||pending.groups.some(g=>!g.ids.includes(choices[g.school])))throw Error('Choose one spell from each offered element.');
 for(const g of pending.groups)r.owned[choices[g.school]]=3;
 r.pending=null;return queueReachedOffers(cards,{...p,rogue:r});
}
function buySpell(cards,p,id){
 const card=cards.find(c=>c.id===id);
 if(!p.towerCleared||!card||spellTier(cards,card)>levelTier(p.level)||p.rogue.owned[id])throw Error('This spell is not available for purchase.');
 const price=libraryPrice(card);if(p.rogue.gold<price)throw Error('Not enough gold.');
 return {...p,rogue:{...p.rogue,gold:p.rogue.gold-price,owned:{...p.rogue.owned,[id]:3},seen:[...new Set([...p.rogue.seen,id])]}};
}
function normalize(input,cards,progression=false){
 const p=input||{},masteries=[...new Set((Array.isArray(p.masteries)?p.masteries:[]).filter(e=>elements.includes(e)))];
 if(masteries.length<1||masteries.length>2)throw Error('Choose one or two mastery elements.');
 const level=Math.max(1,Math.min(MAX_LEVEL,Math.floor(Number(p.level)||MAX_LEVEL))),skills=Object.fromEntries(['hp','mana',...elements].map(k=>[k,Math.max(0,Math.floor(Number(p.skills?.[k])||0))]));
 for(const e of elements)if(!masteries.includes(e))skills[e]=0;
 if(Object.values(skills).reduce((a,b)=>a+b,0)>baseline(level).points)throw Error('You have allocated more skill points than your level allows.');
 const rogue=p.rogue?cleanRogue(p.rogue,cards,masteries):null;
 const available=rogue?cards.filter(c=>masteries.includes(c.school)&&rogue.owned[c.id]):progression?unlockedSpells(cards,masteries,level):cards.filter(c=>masteries.includes(c.school));
 const legal=available.map(c=>c.id),deck=(Array.isArray(p.deck)?p.deck:[]).filter(id=>legal.includes(id));
 const required=rogue?24:progression?deckSize(available):24;
 if(deck.length!==required||(progression&&deck.length!==p.deck?.length))throw Error('Your grimoire must contain exactly '+required+' unlocked cards from your selected mastery elements.');
 const counts={};for(const id of deck){counts[id]=(counts[id]||0)+1;if(counts[id]>(rogue?rogue.owned[id]:MAX_COPIES))throw Error('Your grimoire contains more copies than are owned.');}
 const name=String(p.name||'').trim().replace(/[\u0000-\u001f]/g,'').slice(0,24);if(name.length<2)throw Error('Choose a wizard name with 2–24 characters.');
 return {...gearLook(p),lootHat:equippedLootHat({...p,masteries})?.id||null,...(rogue?{rogue}:{}),id:typeof p.id==='string'?p.id.slice(0,60):'',name,level,masteries,skills,deck,...(Number.isFinite(p.xp)?{xp:level>=MAX_LEVEL?0:Math.max(0,Math.floor(p.xp)),xpToNext:fieldXpToNext(level)}:{}),finalBossUnlocked:level>=20&&(p.finalBossUnlocked===true||p.towerCleared===true||level===MAX_LEVEL),towerCleared:level>=20&&p.finalBossUnlocked===true&&p.towerCleared===true,lastTowerWin:typeof p.lastTowerWin==='string'?p.lastTowerWin.slice(0,60):'',hat:['hood','top','round','wide','scholar'].includes(p.hat)?p.hat:'pointed',robe:'classic',headHair:["medium","long","curlyMedium","curlyLong"].includes(p.headHair)?p.headHair:"none",facialHair:p.facialHair==='none'?'none':'original',robeColor:Object.hasOwn(clothingOptions,p.robeColor)?p.robeColor:colors[0],hatColor:Object.hasOwn(clothingOptions,p.hatColor)?p.hatColor:colors[0],skinColor:skins.includes(p.skinColor)?p.skinColor:skins[0]};
}
const FIELD_XP_THRESHOLDS=Object.freeze([100,157,238,343,650,900,1200,1500,1900,2600,3300,4100,5000,6000,7800,9500,11500,13800,16400,19500]);
function fieldXpToNext(level){const n=Math.max(1,Math.floor(Number(level)||1))-1;return n>=MAX_LEVEL-1?0:FIELD_XP_THRESHOLDS[n]}
function towerXpReward(floor){const n=Math.max(1,Math.min(MAX_LEVEL,Math.floor(Number(floor)||1)));return n<5?fieldXpToNext(n):300+35*n;}
function fieldReward(level,kind){const l=Math.max(1,Math.min(MAX_LEVEL,Math.floor(level)||1)),factor=kind==='shadowling'?1.15:kind==='corrupt'?1.10:1;return {xp:Math.round((25+5*l)*factor),gold:Math.round((18+5*l)*factor)}}
function awardFieldXp(cards,profile,amount){
 const p={...profile};let xp=Math.max(0,Math.floor(Number(p.xp)||0))+Math.max(0,Math.floor(Number(amount)||0));
 if(p.rogue)p.rogue=cleanRogue(p.rogue,cards,p.masteries);
 while(p.level<MAX_LEVEL&&xp>=fieldXpToNext(p.level)){
  xp-=fieldXpToNext(p.level);p.level++;
  queueReachedOffers(cards,p);
 }
 p.xp=p.level>=MAX_LEVEL?0:xp;p.xpToNext=fieldXpToNext(p.level);return queueReachedOffers(cards,p);
}
function fieldEnemyBalance(partySize=1){const n=Math.max(1,Math.min(4,Math.floor(partySize)||1));return {hp:.85+.12*(n-1),damage:.85+.03*(n-1)}}
function stats(p){const b=baseline(p.level),h=equippedLootHat(p);return {hp:b.hp+100*(p.skills.hp||0)+(h?.hp||0),mana:b.mana+(p.skills.mana||0)+(h?.mana||0),remaining:b.points-Object.values(p.skills).reduce((a,b)=>a+b,0)};}
const masteryPercentPerPoint=1.5;
function masteryBonusPercent(p,school){return masteryPercentPerPoint*(p?.skills?.[school]||0);}
function multiplier(p,school){return 1+masteryBonusPercent(p,school)/100;}
function healAmount(base,p,school){const h=equippedLootHat(p);return Math.floor(base*(1+(h?.school===school?h.heal:0))+1e-8);}
function healing(card,p){return healAmount(card.healPerTurn||card.heal||0,p,card.school)*(card.healPerTurn?(card.healTurns||1):1);}
function effectText(card,p){
 if(card.kind==='wickedwitch')return '';
 if(card.seedDamage)return Math.round(card.seedChance*100)+'% HEALING SEED · '+card.seedDamage+' HP × '+card.seedTurns+' ROUNDS';
 if(card.healPerTurn)return healAmount(card.healPerTurn,p,card.school)+' HP × '+card.healTurns+' TURNS · '+healing(card,p)+' TOTAL';
 if(card.heal)return 'RESTORE '+healing(card,p)+' HP';
 if(card.id==='rod')return Math.round(card.redirect*100)+'% LIGHTNING DAMAGE → SELF HEAL · '+card.rodTurns+' ROUNDS';
 return [[card.burnDamage,card.burnChance,card.burnTurns,'BURN'],[card.poisonDamage,card.poisonChance,card.poisonTurns,'POISON'],[card.frostDamage,card.frostChance,card.frostTurns,'FROSTBITE'],[card.curseDamage,card.curseChance,card.curseTurns,'CURSE']].filter(x=>x[0]).map(([base,chance,turns,label])=>Math.round(chance*100)+'% '+(base===100&&turns===5?'EXTREME ':'')+label+' · '+base+' × '+turns).join(' · ');
}
function rollVariant(r=Math.random()){return [.9,1,1.1][Math.min(2,Math.floor(Math.max(0,r)*3))];}
function range(card,p,total=true){let base=card.damage||card.coatDamage||(card.id==='thornwrap'?150:0);if(!(base>0))return null;if(['static','soul','gunpowderkiss','thornwrap'].includes(card.id))return {low:base,high:base};let hits=1;if(total&&(card.id==='windfist'||card.id==='bulletseed'||card.id==='electrodisc')){base=card.hitDamage;hits=card.hits;}if(total&&(card.id==='penguins'||card.id==='ronin'))hits=3;
 const boost=multiplier(p,card.school);return {low:Math.floor(base*boost*.9)*hits,high:Math.floor(base*boost*1.1)*hits};}
function shuffle(list,rng=Math.random){const out=[...list];for(let i=out.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
function makeDeck(cards,masteries,rng=Math.random){const legal=shuffle(cards.filter(c=>masteries.includes(c.school)),rng);if(legal.length<8)return [];const deck=legal.slice(0,12).flatMap(c=>[c.id,c.id]);for(const c of legal){if(deck.length>=24)break;deck.push(c.id);}return shuffle(deck,rng);}
function cpu(cards,index=0,rng=Math.random,level=MAX_LEVEL){const masteries=shuffle(elements,rng).slice(0,2),skills={hp:0,mana:0};for(const e of masteries)skills[e]=0;for(let i=0;i<baseline(level).points;i++){const keys=['hp','mana',...masteries];skills[keys[Math.floor(rng()*keys.length)]]++;}
 const bag=cards.filter(c=>masteries.includes(c.school)).flatMap(c=>[c.id,c.id,c.id]),deck=shuffle(bag,rng).slice(0,24);
 return normalize({name:['Ash','Mira','Rune','Vesper','Bram','Nyx','Sora','Rowan'][index%8]+' '+names[masteries[0]],level,masteries,skills,deck,robeColor:colors[Math.floor(rng()*colors.length)],hatColor:colors[Math.floor(rng()*colors.length)],skinColor:skins[Math.floor(rng()*skins.length)]},cards);}
root.WizardryBuilds={LEGENDARY_DROP_CHANCE,LOOT_RARITY_CHANCES,rollLootRarity,LOOT_HATS,equippedLootHat,MAX_LEVEL,GRIMOIRE_LEVELS,YELVIN_EPIC_CARDS,fanaDeck,yelvinDeck,yelvinMinionDeck,rollYelvinLoot,rollHalaLoot,spellTier,levelTier,staggerAmount,grantSpell,rollCardDrop,queueReachedOffers,elements,names,colors,clothingColors,clothingOptions,skins,gear,gearLook,baseline,normalize,stats,fieldXpToNext,towerXpReward,fieldReward,awardFieldXp,fieldEnemyBalance,masteryPercentPerPoint,masteryBonusPercent,multiplier,healAmount,healing,effectText,rollVariant,range,MAX_COPIES,orderedSpells,unlockOrder,unlockLevel,unlockedSpells,deckSize,progressionDeck,makeDeck,cpu,rogueStarter,rogueSchedule,migrateRogue,availableSpells,copyLimit,fillOwned,rogueFloor,goldReward,libraryPrice,awardFloor,chooseOffer,buySpell,shuffle};
})(typeof window!=='undefined'?window:globalThis);
