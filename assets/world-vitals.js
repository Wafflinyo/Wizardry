(function(root){
 const clamp=(n,max)=>Math.max(0,Math.min(max,Math.floor(n)));
 function normalize(saved,stats,level){const maxHp=Math.max(1,Math.round(stats.hp)),maxMana=Math.max(1,Math.round(stats.mana));return {level:Math.max(1,Math.floor(level)||1),maxHp,maxMana,hp:clamp(Number.isFinite(saved?.hp)?saved.hp:maxHp,maxHp),mana:clamp(Number.isFinite(saved?.mana)?saved.mana:maxMana,maxMana)}}
 function heal(v,elapsed){if(elapsed<1000)return v;return {...v,hp:Math.min(v.maxHp,v.hp+10*Math.floor(elapsed/1000))}}
 function draw(v){if(!v)return;const el=id=>document.getElementById(id);const set=(id,n,max,base,span)=>{const r=el(id);if(!r)return;const h=span*clamp(n,max)/max;r.setAttribute('y',String(base-h));r.setAttribute('height',String(h));r.style.y=(base-h)+'px';r.style.height=h+'px'};
 set('fieldHpLiquid',v.hp,v.maxHp,113,90);set('fieldManaLiquid',v.mana,v.maxMana,113,89);
 if(el('fieldHpNumber'))el('fieldHpNumber').textContent=v.hp;if(el('fieldManaNumber'))el('fieldManaNumber').textContent=v.mana;if(el('worldLevel'))el('worldLevel').textContent='Lv. '+v.level;
 }
 function replenishMana(v,ticks=1){return {...v,mana:Math.min(v.maxMana,v.mana+Math.max(0,Math.floor(ticks)))}}
 root.WizardryWorldVitals={normalize,heal,replenishMana,draw};
})(globalThis);