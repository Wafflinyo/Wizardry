import {nameLists} from './wizard-story-names.mjs?v=0.355.135';
export const KEY='wizardry.story3d.session';
export const QUEST={name:'Lost Communication',description:'Travel to Lokin Town, repair its Teleportation Shrine, find Yelvin in the Cathedral, and return to Dai-diara.',xp:100,gold:150,health:2,mana:2};
const elements=['fire','water','earth','wind','ice','lightning','nature','dark'],title=s=>s[0].toUpperCase()+s.slice(1);
export function readStory(){try{return JSON.parse(sessionStorage.getItem(KEY)||'null')}catch{return null}}
export function writeStory(s){sessionStorage.setItem(KEY,JSON.stringify(s))}
export function storyUI(state,{save,accept,travel,depart,close,transfer,gift,library,quest,turnIn,fanaQuest,fanaAction,fanaTurnIn}){
 const d=document.getElementById('storyDialog'),words=document.getElementById('storyWords'),opts=document.getElementById('storyChoices'),heading=document.getElementById('storyHeading'),Q=window.WizardryMasteryQuiz;
 let stage='',parts=['','',''],mode='',count=0,selected=[],answers=[],ties=[],quiz=[],busy=false;
 function say(s){heading.textContent='Dai-diara';words.textContent=s;opts.replaceChildren();if(!d.open)d.showModal()}
 function button(label,fn,container=opts){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;container.append(b);return b}
 const next=(label,to)=>button(label,()=>render(to));
 function affinity(list){state.masteries=[...list];writeStory(state);render('help')}
 async function decide(yes,upstairs=false){if(busy)return;busy=true;const old=state.help,phase=state.phase;try{state.help=yes;state.phase='upstairs';await save();writeStory(state);if(upstairs){say('Great!');next('Continue','questLine')}else render(yes?'yes':'maybe')}catch(e){state.help=old;state.phase=phase;say('Could not save: '+e.message);button('Retry',()=>decide(yes,upstairs))}finally{busy=false}}
 function render(s){stage=s;
 if(s==='wake1'){say('Take it easy. You’re safe here, we found you passed out just beyond our sanctuaries entrance…');next('Continue','wake2');next('Skip dialogue','name')}
 else if(s==='wake2'){say('I’m surprised to see a surviving wizard outside of the sanctuaries… We thought us and Lokin were the only ones left with the remaining wizards.');next('Continue','name');next('Skip dialogue','name')}
 else if(s==='name'){say('What’s your name?');const wrap=document.createElement('div');wrap.className='story-name';opts.append(wrap);nameLists.forEach((list,i)=>{const l=document.createElement('label');l.textContent=['First name','Surname beginning','Surname ending'][i];const select=document.createElement('select');select.add(new Option('Choose…',''));for(const n of [...list].sort())select.add(new Option(n,n));select.value=parts[i];select.onchange=()=>parts[i]=select.value;l.append(select);wrap.append(l)});button('Randomize name',()=>{parts=nameLists.map(l=>l[Math.floor(Math.random()*l.length)]);render('name')});button('Confirm name',()=>{if(!parts.every(Boolean)){words.textContent='Choose all three name parts.';return}state.name=parts[0]+' '+parts[1]+parts[2];writeStory(state);render('affinity')})}
 else if(s==='affinity'){say(state.name+', that’s a strong name. Do you know your elemental affinity?');button('Choose my affinity',()=>{mode='manual';render('count')});button('Take the affinity test',()=>{mode='quiz';render('count')})}
 else if(s==='count'){say('Are you a solo or dual elemental affinity wizard?');for(const n of [1,2])button(n===1?'Solo affinity':'Dual affinity',()=>{count=n;selected=[];answers=[];ties=[];quiz=Q.createQuiz();render(mode==='quiz'?'quiz':'manual')});next('Back','affinity')}
 else if(s==='manual'){say('Choose '+(count===1?'one elemental affinity.':'two elemental affinities.'));const grid=document.createElement('div');grid.className='story-elements';opts.append(grid);for(const e of elements){const b=button(title(e),()=>{if(selected.includes(e))selected=selected.filter(x=>x!==e);else if(selected.length<count)selected.push(e);render('manual')},grid);b.setAttribute('aria-pressed',String(selected.includes(e)))}if(selected.length===count)button('Confirm affinity',()=>affinity(selected));next('Back','count')}
 else if(s==='quiz'){if(answers.length<quiz.length){const [q,a]=quiz[answers.length];say('Affinity Test · '+(answers.length+1)+' / '+quiz.length+' — '+q);a.forEach(([e,l],i)=>button(l,()=>{answers.push(i);ties=[];render('quiz')}));button('Back',()=>{if(answers.length){answers.pop();render('quiz')}else render('count')})}else{const r=Q.resolve(answers,count,ties,quiz);if(r.tied.length){say('Which statement feels most like you?');r.tied.forEach(e=>button(Q.descriptions[e],()=>{ties.push(e);render('quiz')}))}else{say('Your elemental affinity is '+r.selected.map(title).join(' and ')+'.');button('Accept affinity',()=>affinity(r.selected));next('Choose again','affinity')}}}
 else if(s==='help'){const aff=state.masteries.map(title).join(' and ');say((/^[aeiou]/i.test(aff)?'An':'A')+' '+aff+' wizard I see, well '+state.name+' not many wizards can go out on their own and survive. We could use a strong wizard like you on our side if you’re willing');button('Yes',()=>decide(true));button('I’ll think about it',()=>decide(false))}
 else if(s==='yes'||s==='maybe'){say(s==='yes'?'That’s great to hear! Once you’re all healed up head upstairs to the library and I’ll give you your first quest.':'Well once you heal up head on up and let me know if you’re willing to help.');button('Continue',()=>{d.close();depart()})}
 else if(s==='upstairs'){
  const q=quest?.(),f=fanaQuest?.();
  if(f?.complete&&!f.reported){render('fanaReport');return;}
  say(q?.stage===4?'Lupen is safe thanks to you.':q?.stage===3?'You have returned.':('How can I help you, '+state.name+'?'));
  if(!q||q.stage!==4||f)button('Quest',()=>render('questMenu'));
  button('Browse spell library',()=>{d.close();library?.()});
  button('Transfer spell cards',()=>{d.close();transfer?.()});
  button('Close',()=>d.close());
 }
 else if(s==='questMenu'){
  const q=quest?.(),f=fanaQuest?.();
  if(q?.stage===3){say('Thank you, '+state.name+'. You saved Lupen Sanctuary from the Shadowlings. Please accept double your promised reward.');button('Claim rewards',()=>{if(turnIn?.())render('fanaIntro1');else{say('Your quest reward is not available yet.');next('Back','upstairs')}});}
  else if(q?.stage===4){
   if(f?.reported){say('Thank you for bringing us Fana’s aid.');next('Back','upstairs');}
   else if(f?.complete)render('fanaReport');
   else if(f?.accepted){say(f.defeated?'Please convince Fana to help us.':'Please travel to Fana’s Manor and request her aid in restoring Lupen.');next('Back','upstairs');}
   else if(f?.offered)render('fanaReminder');
   else if(f)render('fanaIntro1');
   else{say('Lupen is safe thanks to you.');next('Back','upstairs');}
  }
  else if(q?.stage===2){say('The Shadowlings are still outside. Please clear them out before you return.');next('Back','upstairs');}
  else if(q?.stage===1){say('Return to Lupen Sanctuary.');next('Back','upstairs');}
  else if(q||state.quest==='accepted'){say('Be careful on your way to Lokin, '+state.name+'. Follow the road south out of Sanctuary and return to me with what you discover.');next('Back','upstairs');}
  else if(!state.help){say('Are you willing to help us, '+state.name+'?');button('Yes',()=>decide(true,true));next('I’ll think about it','upstairs');}
  else render('questLine');
 }
 else if(s==='fanaReport'){const f=fanaQuest?.();if(!f?.complete||f.reported){render('upstairs');return;}say('Fana agreed to help? That is wonderful news. Thank you, '+state.name+'.');button('Claim rewards',()=>{if(fanaTurnIn?.()){say('An Unlikely Ally · Quest Complete');const rewards=document.createElement('div');rewards.className='story-rewards';rewards.textContent='Received: '+f.xp+' XP · '+f.gold+' Gold';opts.append(rewards);button('Close',()=>d.close());}else{say('Your quest reward is not available yet.');next('Back','upstairs');}});}
 else if(s==='fanaIntro1'){say('I can’t believe Lokin Sanctuary is gone and Yelvin with it… Oh old friend rest in peace… I hate to ask this but we’re going to need more help… Do you think you could travel to Fana’s Manor and request her aid in restoring Lupen?');next('Continue','fanaIntro2');}
 else if(s==='fanaIntro2'){say('She was banished from Lupen Kingdom for trying to wield the Corrupt Grimoire like Grelus is now. But she was only trying to revive her Mother…');next('Continue','fanaIntro3');}
 else if(s==='fanaIntro3'){say('I doubt she cares about what’s happening to Lupen Kingdom but we have to try and convince her..');next('Continue','fanaOffer');}
 else if(s==='fanaReminder'){say('Will you try to convince Fana to help Lupen?');next('View quest','fanaOffer');}
 else if(s==='fanaOffer'){
  const q=fanaQuest?.();if(!q||q.accepted){render('upstairs');return;}
  fanaAction?.('offer');say('Travel to Fana’s Manor and request her aid in restoring Lupen.');heading.textContent=q.title;const reward=document.createElement('div');reward.className='story-rewards';reward.textContent=q.xp+' XP · '+q.gold+' Gold';opts.append(reward);
  button('Accept quest',()=>{if(fanaAction?.('accept')){say('Thank you.');button('Close',()=>d.close());}else{say('This quest is not available right now.');next('Back','upstairs');}});
  button('Decline',()=>{fanaAction?.('decline');d.close();});
 }
 else if(s==='questLine'){say('Our other Sanctuary in Lokin has gone silent. I fear the corrupt have gotten to them. I need you to head to Lokin and investigate what happened. You’ll be rewarded of course.');next('View quest','quest');next('Skip dialogue','quest')}
 else if(s==='quest'){say(QUEST.description);heading.textContent=QUEST.name;const r=document.createElement('div');r.className='story-rewards';r.textContent=QUEST.xp+' XP · '+QUEST.gold+' Gold · '+QUEST.health+' × Minor Health Potion · '+QUEST.mana+' × Minor Mana Potion';opts.append(r);button('Accept quest',async()=>{if(busy)return;busy=true;try{await accept();state.quest='accepted';writeStory(state);say('Here you may need these for your journey');const supplies=document.createElement('div');supplies.className='story-rewards';supplies.textContent='Received: 3 × Minor Health Potion · 3 × Minor Mana Potion';opts.append(supplies);gift?.();button('Continue',()=>{say('You might want to repair their teleportation shrine as well while you’re there. It seems we can’t use ours to teleport there you’ll have to travel by foot. Yelvin usually stays in the Cathedral… Goodluck…');button('Continue',()=>d.close())})}catch(e){say(e.message);next('Try again','quest')}finally{busy=false}});button('Decline',()=>{state.quest='declined';writeStory(state);d.close()})}
 }
 d.addEventListener('cancel',e=>{if(state.phase==='intro'||['yes','maybe'].includes(stage))e.preventDefault()});d.addEventListener('close',close);
 return {start:()=>render('wake1'),upstairs:()=>render('upstairs'),get open(){return d.open}};
}
