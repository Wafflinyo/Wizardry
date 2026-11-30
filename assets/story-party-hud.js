(function(root){
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const colors={fire:'#e98155',water:'#55b9eb',earth:'#c5a073',wind:'#9ad7cb',ice:'#a3d9f9',lightning:'#f4d06c',nature:'#8bc879',dark:'#c19bdf'};
 const staffs='<svg viewBox="0 0 24 24" width="17" height="17" role="img" aria-label="In battle"><path d="M5 20L18 5M19 20L6 5" stroke="#d5a96b" stroke-width="2.4" stroke-linecap="round"/><path d="M16 4L20 2L22 6L18 9Z M4 2L8 4L6 9L2 6Z" fill="#96d4ee" stroke="#f3e7c2" stroke-width=".8"/></svg>';
 function affinity(a){const c=colors[a]||'#d6c6a0',sh={fire:'M12 2Q18 7 16 11Q22 9 20 17Q16 25 7 20Q1 16 8 9Q7 14 12 15Q14 11 12 2Z',water:'M12 2Q23 15 19 19Q12 26 5 19Q1 15 12 2Z',earth:'M3 20L12 3L21 20Z M7 14H17',wind:'M2 7H15Q22 7 20 3 M2 12H20 M2 17H12Q20 17 18 22',ice:'M12 1V23M2 6L22 18M2 18L22 6M8 4L12 8L16 4M8 20L12 16L16 20',lightning:'M14 1L4 14H11L9 23L21 9H14Z',nature:'M4 20Q0 4 21 3Q24 23 4 20Z M4 20L17 8',dark:'M19 3Q8 6 9 14Q11 22 22 17Q16 27 6 20Q-2 10 9 4Z'}[a];return sh?'<svg viewBox="0 0 24 24" width="14" height="14" aria-label="'+esc(a)+'" role="img"><path d="'+sh+'" fill="'+(['wind','ice','earth'].includes(a)?'none':c)+'" stroke="'+c+'" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>':''}
 const pct=(n,max)=>Math.max(0,Math.min(100,100*n/Math.max(1,max)));
 const portraitCache=new Map();
 function draw(target,data,portrait,stats){if(!target)return;const members=Object.entries(data?.members||{}).filter(([id])=>id!==data.peer);target.hidden=!members.length;
 const used=new Set();for(const [id,m] of members){used.add(id);const profile=m.profile||{},u=data.encounter?.status==='active'?data.encounter?.state?.units?.find(x=>x.peerId===id):null,max=stats?.(profile)||{hp:1550,mana:12},hp=Math.max(0,u?.hp??m.pos?.hp??max.hp),mana=Math.max(0,u?.mana??m.pos?.mana??max.mana),hpMax=u?.maxHp??max.hp,manaMax=u?.maxMana??max.mana,battle=!!(data.encounter?.status==='active'&&data.encounter.members?.[id]),cut=!!m.pos?.cutscene;
 let row=Array.from(target.children).find(n=>n.dataset.peer===id);if(!row){row=document.createElement('div');row.className='party-mate';row.dataset.peer=id;row.innerHTML='<div class="party-head"><img alt=""></div><div class="party-detail"><div class="party-name"></div><div class="party-line"></div><div class="party-bar hp"><i></i><b></b></div><div class="party-bar mana"><i></i><b></b></div></div>';target.append(row)}
 const key=JSON.stringify(m.look||{});let cached=portraitCache.get(id);if(!cached||cached.key!==key){let url='';try{url=portrait?.(id,m.look)||''}catch{}if(url){cached={key,url};portraitCache.set(id,cached)}}
 const img=row.querySelector('img');if(cached?.url&&img.getAttribute('src')!==cached.url)img.src=cached.url;
 row.querySelector('.party-name').textContent=profile.name||'Wizard';const line='<span>Lv. '+esc(profile.level||1)+'</span>'+ (profile.masteries||[]).map(affinity).join('')+(battle?staffs:cut?'<span class="party-cut">Cutscene</span>':'');
 const lineNode=row.querySelector('.party-line');if(lineNode.innerHTML!==line)lineNode.innerHTML=line;
 for(const [selector,n,max] of [['.hp',hp,hpMax],['.mana',mana,manaMax]]){const bar=row.querySelector(selector);bar.querySelector('i').style.width=pct(n,max)+'%';bar.querySelector('b').textContent=n+' / '+max;}
 }for(const n of [...target.children])if(!used.has(n.dataset.peer))n.remove();for(const id of portraitCache.keys())if(!used.has(id))portraitCache.delete(id);
 }
 root.WizardryPartyHud={draw};
})(globalThis);