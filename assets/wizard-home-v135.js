/* Wizardry home, local wizard saves, grimoire editor and link-based host lobbies. */
(function(){'use strict';
const api=window.WIZARDRY_ARENA_TEST,B=window.WizardryBuilds,cards=api.cards,portal=document.getElementById('portal'),KEY='wizardry.wizards.v135';

let saved=[],active=null,draft=null,step=0,view='home',previewFrame=0,joinCode=new URLSearchParams(location.search).get('lobby');
function withLegalDeck(profile){
 const current=Array.isArray(profile.deck)?profile.deck:[];
 const migrated=current.map(id=>id==='perfectdefense'?'sentinelfissure':id==='golem'?'rogginbowler':id);
 const level=profile.towerCleared&&profile.level===20?B.MAX_LEVEL:profile.level;
 const skills={...profile.skills},limit=B.baseline(level).points;
 // Legacy saves could have one extra creation point. Remove only excess,
 // never discard a character or change its level for an allocation mismatch.
 let used=Object.values(skills).reduce((sum,n)=>sum+(Number(n)||0),0);
 while(used>limit){const key=Object.keys(skills).filter(k=>skills[k]>0).sort((x,y)=>skills[y]-skills[x])[0];if(!key)break;skills[key]--;used--;}
 const mp=B.migrateRogue(cards,{...profile,level,skills,deck:migrated});return B.normalize({...mp,deck:B.fillOwned(cards,mp)},cards,true);
}
try{
 const profiles=JSON.parse(localStorage.getItem(KEY)||'[]');
 for(const profile of profiles){try{saved.push(withLegalDeck(profile));}catch{}}
}catch{}

const ACCOUNT_KEY='wizardry.account.v1',CACHE_KEY='wizardry.cloud.v1.',ACCOUNT_ENDPOINT='https://vocaddalptoghysgdkvh.supabase.co/functions/v1/wizardry-account';
let account=null,flight=null,conflict=null,expired=false,busyAccount=false,cloudMessage='';
function stored(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback;}catch{return fallback;}}
function legalCollection(rows){if(!Array.isArray(rows))throw Error('Invalid wizard collection.');return rows.map(withLegalDeck);}
function guestCollection(){return stored(KEY,[]).flatMap(p=>{try{return [withLegalDeck(p)];}catch{return [];}});}
function cloudStatus(message){cloudMessage=message;const n=el('cloudStatus');if(n)n.textContent=message;}
function cacheAccount(a=account,rows=saved){localStorage.setItem(CACHE_KEY+a.username,JSON.stringify({revision:a.revision,dirty:a.dirty,wizards:rows}));}
async function cloudRequest(action,body={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{const r=await fetch(ACCOUNT_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...body}),signal:controller.signal});const d=await r.json();if(!r.ok){const e=Error(d.error||'Account request failed.');e.status=r.status;e.data=d;throw e;}return d;}finally{clearTimeout(timer);}
}
function adoptCloud(d,token){
 const remote=legalCollection(d.wizards),cache=stored(CACHE_KEY+d.username,null);
 const next={username:d.username,token,revision:d.revision,dirty:false};let rows=remote;conflict=null;expired=false;
 if(cache?.dirty){rows=legalCollection(cache.wizards);next.dirty=true;next.revision=cache.revision;if(cache.revision!==d.revision)conflict={revision:d.revision,wizards:remote};}
 cacheAccount(next,rows);localStorage.setItem(ACCOUNT_KEY,JSON.stringify({username:next.username,token}));
 account=next;saved=rows;active=null;draft=null;onlineProfile=null;
 cloudStatus(conflict?'Cloud conflict · resolve in Account':next.dirty?'Changes pending sync':'Cloud saves up to date');
}
function saveCollection(next){
 if(!account){localStorage.setItem(KEY,JSON.stringify(next));saved=next;return;}
 if(next.length>100)throw Error('An account can hold up to 100 wizards.');
 const previous=account.dirty;account.dirty=true;try{cacheAccount(account,next);}catch(e){account.dirty=previous;throw e;}
 saved=next;cloudStatus(conflict?'Cloud conflict · changes saved on this device':'Saving to cloud…');void flushCloud();
}
function flushCloud(){
 if(flight)return flight;
 if(!account||!account.dirty)return Promise.resolve(true);
 if(conflict||expired)return Promise.resolve(false);
 const owner=account;
 flight=(async()=>{try{
  while(owner===account&&owner.dirty){
   const snapshot=JSON.stringify(saved),d=await cloudRequest('save',{token:owner.token,revision:owner.revision,wizards:JSON.parse(snapshot)});
   if(owner!==account)return false;
   owner.revision=d.revision;owner.dirty=JSON.stringify(saved)!==snapshot;
   try{cacheAccount(owner);}catch(e){owner.dirty=true;throw e;}
  }
  cloudStatus('Cloud saves up to date');return true;
 }catch(e){if(owner!==account)return false;
  if(e.status===409){conflict={revision:e.data.revision,wizards:legalCollection(e.data.wizards)};cloudStatus('Cloud conflict · resolve in Account');}
  else if(e.status===401){expired=true;cloudStatus('Session expired · sign in again');}
  else cloudStatus('Cloud unavailable · changes saved on this device');
  if(view==='account')render();return false;
 }finally{flight=null;}})();return flight;
}
async function accountLogin(mode,username,password){
 if(busyAccount)return;busyAccount=true;
 try{if(account&&username.trim().toLowerCase()!==account.username)throw Error('Sign back into the same account to recover pending changes.');
 if(flight)await flight;const d=await cloudRequest(mode,{username,password});adoptCloud(d,d.token);screen('account');void flushCloud();}
 finally{busyAccount=false;}
}
async function restoreAccount(){
 const session=stored(ACCOUNT_KEY,null);if(!session?.username||!session?.token)return;
 screen('accountLoading');
 try{const d=await cloudRequest('get',{token:session.token});adoptCloud(d,session.token);screen('home');void flushCloud();}
 catch(e){const cache=stored(CACHE_KEY+session.username,null);
  if(cache&&Array.isArray(cache.wizards)){account={username:session.username,token:session.token,revision:cache.revision,dirty:!!cache.dirty};saved=legalCollection(cache.wizards);expired=e.status===401;cloudStatus(expired?'Session expired · sign in again':'Offline · using account saves on this device');screen('home');}
  else{localStorage.removeItem(ACCOUNT_KEY);screen('home');error('Could not load your account. Sign in again. Guest saves are separate.');}}
}
async function signOutAccount(){
 if(!account||busyAccount)return;busyAccount=true;
 try{if(account.dirty&&!await flushCloud())throw Error('Your changes are still on this device. Resolve the sync issue before signing out.');
 try{await socialRequest('offline');}catch{}
 try{await cloudRequest('logout',{token:account.token});}catch(e){if(e.status!==401)throw Error('Unable to sign out safely. Try again when connected.');}
 localStorage.removeItem(ACCOUNT_KEY);localStorage.removeItem(CACHE_KEY+account.username);account=null;resetSocial();conflict=null;expired=false;cloudMessage='';saved=guestCollection();active=null;draft=null;onlineProfile=null;screen('home');}finally{busyAccount=false;}
}
function importGuest(){
 const additions=guestCollection().filter(p=>!saved.some(q=>q.id===p.id));if(!additions.length)throw Error('No new browser wizards to import.');saveCollection([...saved,...additions]);render();
}
function resolveCloud(keepDevice){
 if(!account||!conflict)return;
 if(!window.confirm(keepDevice?'Replace cloud saves with this device’s collection? Other-device progress may be overwritten.':'Use cloud saves instead? This device’s unsynced progress will be backed up locally.'))return;
 const other=conflict;localStorage.setItem(CACHE_KEY+account.username+'.conflictBackup',JSON.stringify({device:saved,cloud:other.wizards,date:Date.now()}));
 const next=keepDevice?saved:other.wizards,updated={...account,revision:other.revision,dirty:keepDevice};cacheAccount(updated,next);
 account=updated;saved=next;active=null;draft=null;onlineProfile=null;conflict=null;cloudStatus(keepDevice?'Changes pending sync':'Cloud saves up to date');render();void flushCloud();
}
function renderAccount(){
 const additions=guestCollection().filter(p=>!saved.some(q=>q.id===p.id)).length;
 shell('<section class="portal-hero"><h1>Wizardry Account</h1><p>Signed in as <strong>'+escape(account.username)+'</strong> · '+saved.length+' saved wizard(s)</p>'+(conflict?'<div class="network-notice"><p>Another device updated your collection. Choose which copy to keep. Both copies will be backed up locally.</p><div class="portal-actions">'+btn('Use cloud saves','cloudUseRemote')+btn('Keep this device’s saves','cloudUseLocal')+'</div></div>':'')+(additions?'<p>'+additions+' browser wizard(s) available to import. Original guest saves stay on this device.</p>':'')+'<div class="menu-stack">'+(additions?btn('Import browser wizards','cloudImport','primary'):'')+btn(expired?'Sign in again':'Retry cloud sync',expired?'cloudLogin':'cloudRetry')+btn('Sign Out','cloudLogout')+btn('Back to Main Menu','home','subtle')+'</div></section>');
}
function renderAccountLogin(signup){
 shell('<section class="portal-hero"><h1>'+(signup?'Create Account':'Log In')+'</h1><p>Save your wizards across devices.</p><form id="cloudForm" class="menu-stack"><label class="field"><span>Username</span><input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" pattern="[A-Za-z0-9_]{3,24}" minlength="3" maxlength="24" required value="'+escape(account?.username||'')+'" '+(account?'readonly':'')+'></label><label class="field"><span>Password</span><input name="password" type="password" autocomplete="'+(signup?'new-password':'current-password')+'" minlength="10" maxlength="72" required></label>'+(signup?'<label class="field"><span>Confirm password</span><input name="confirm" type="password" autocomplete="new-password" required></label><p class="portal-note">Username: 3–24 letters, numbers or underscores. Password: at least 10 characters. No password recovery is available yet.</p>':'')+'<button type="submit" class="portal-btn primary">'+(signup?'Create Account':'Log In')+'</button></form><div class="portal-actions">'+(!account?btn(signup?'Already have an account? Log in':'Create Account',signup?'cloudLogin':'cloudSignup','subtle'):'')+btn('Back',account?'cloudAccount':'home','subtle')+'</div></section>');
}


const SOCIAL_ENDPOINT='https://vocaddalptoghysgdkvh.supabase.co/functions/v1/wizardry-social';
let socialOwner=null,socialData={friends:[],invites:[]},socialFlight=null,socialAt=0,socialSignature='',socialBusy=false,pendingSocialInvite=null;
 let socialParties=[],partyDiscoveryFlight=null,partyDiscoveryAt=0,partyDiscoveryError='';
const socialDialog=()=>el('friendsDialog');
const socialError=message=>{const n=el('friendsStatus');if(n)n.textContent=message;};
async function socialRequest(action,payload={}){
 if(!account||expired)throw Error('Sign in to use friends.');
 const owner=account.token,controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{
  const r=await fetch(SOCIAL_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,token:owner,payload}),signal:controller.signal});
  const d=await r.json();if(account?.token!==owner)throw Error('Account changed.');
  if(!r.ok)throw Error(d.error||'Friends request failed.');return d;
 }finally{clearTimeout(timer);}
}
function updateFriendBadge(){
 const count=socialData.invites.length+socialData.friends.filter(f=>f.state==='incoming').length;
 const b=el('friendsMenuButton');if(b)b.textContent='Friends'+(count?' ('+count+')':'');
}
function resetSocial(){
 socialOwner=account?.token||null;socialData={friends:[],invites:[]};socialParties=[];partyDiscoveryAt=0;partyDiscoveryError='';socialAt=0;socialSignature='';pendingSocialInvite=null;
 updateFriendBadge();if(!account&&socialDialog()?.open)socialDialog().close();
}
function renderSocial(force=false){
 updateFriendBadge();
 if(!socialDialog()?.open)return;
 const canInvite=!!(session.isHost&&session.roomId&&session.lobby?.phase==='lobby'&&session.lobby.kind!=='match'&&(session.lobby.kind!=='party'||(session.lobby.matchmaking?.status||'idle')==='idle'));
 const signature=JSON.stringify([socialData,canInvite,socialParties,partyDiscoveryError,view,storyParty?.room]);if(!force&&socialSignature===signature)return;socialSignature=signature;
 const action=(label,kind,user,id)=>'<button type="button" class="portal-btn small'+(kind==='joinParty'?' join-party-green':'')+'" data-social-action="'+kind+'" '+(user?'data-social-user="'+escape(user)+'" ':'')+(id?'data-social-id="'+escape(id)+'"':'')+'>'+label+'</button>';
 const row=(name,status,buttons,online)=>'<div class="social-row"><div><strong>'+escape(name)+'</strong><small>'+(typeof online==='boolean'?'<span aria-hidden="true" class="friend-presence '+(online?'is-online':'is-offline')+'"></span> ':'')+escape(status)+'</small></div><div class="social-actions">'+buttons+'</div></div>';
  const openParty=f=>socialParties.find(p=>p.username.toLowerCase()===f.username.toLowerCase());
  const isOnline=f=>!!(f.online||openParty(f));
 const groups=[['Friends',socialData.friends.filter(f=>f.state==='friend').sort((a,b)=>Number(isOnline(b))-Number(isOnline(a))||a.username.localeCompare(b.username)),f=>{
   const party=openParty(f),online=isOnline(f),same=party&&party.room===storyParty?.room;
   const status=(online?'Online':'Offline')+(same?' · Your party':party?' · Open party '+party.count+'/4':'');
   return row(f.username,status,(party&&!same&&party.count<4?action('Join Party','joinParty',f.username,party.room):'')+(canInvite?action('Invite','invite',f.username):'')+action('Remove','remove',f.username),online);
  }],['Friend requests',socialData.friends.filter(f=>f.state==='incoming'),f=>row(f.username,'Wants to be your friend',action('Accept','accept',f.username)+action('Decline','remove',f.username))],['Sent requests',socialData.friends.filter(f=>f.state==='outgoing'),f=>row(f.username,'Pending',action('Cancel','remove',f.username))]];
 el('friendsList').innerHTML=(canInvite?'<p class="portal-note">Invite friends into your current '+(towerLobby?'Tower':'Online Battles')+' lobby.</p>':'')+(partyDiscoveryError?'<p class="portal-note">'+escape(partyDiscoveryError)+'</p>':'')+groups.map(([name,rows,html])=>'<section><h3>'+name+' · '+rows.length+'</h3>'+(rows.map(html).join('')||'<p class="portal-note">None yet.</p>')+'</section>').join('');
 el('friendsInvites').innerHTML='<h3>Game invitations · '+socialData.invites.length+'</h3>'+(socialData.invites.map(i=>row(i.username,i.tower?'Caglimot Tower':'Online Battles',action('Join','inviteAccept',null,i.id)+action('Decline','inviteDecline',null,i.id))).join('')||'<p class="portal-note">No pending invites.</p>');
}
function fillSocialWizards(){
 const select=el('friendsWizard'),old=select.value;
 select.innerHTML=saved.map(p=>'<option value="'+escape(p.id)+'">'+escape(p.name)+' · Lv '+p.level+'</option>').join('');
 const inGame=view==='story3d'||view==='battle';select.disabled=inGame;
  if(inGame&&active)select.value=active.id;else if(saved.some(p=>p.id===old))select.value=old;else if(active&&saved.some(p=>p.id===active.id))select.value=active.id;
 if(!saved.length)select.innerHTML='<option value="">Create a wizard first</option>';
}
async function pollSocial(force=false){
 if(socialOwner!==account?.token)resetSocial();
 if(!account||expired||document.hidden||(!force&&Date.now()-socialAt<10000))return;
 if(socialFlight)return socialFlight;
 const owner=account.token;socialAt=Date.now();
 socialFlight=(async()=>{try{const d=await socialRequest('list');if(account?.token!==owner)return;
 socialData={friends:Array.isArray(d.friends)?d.friends:[],invites:Array.isArray(d.invites)?d.invites:[]};renderSocial();
 }catch(e){if(account?.token===owner&&socialDialog()?.open)socialError(e.message);}finally{socialFlight=null;}})();
 return socialFlight;
}
async function pollOpenParties(force=false){
  if(!socialDialog()?.open||!account||expired||document.hidden||(!force&&Date.now()-partyDiscoveryAt<5000))return;
  if(partyDiscoveryFlight)return partyDiscoveryFlight;
  const owner=account.token;partyDiscoveryAt=Date.now();
  partyDiscoveryFlight=(async()=>{try{
   const parties=await discoverStoryParties();if(account?.token!==owner)return;
   socialParties=parties.filter(p=>typeof p.username==='string'&&/^[a-f0-9-]{36}$/i.test(p.room)&&Number(p.count)>0&&Number(p.count)<=4);partyDiscoveryError='';
  }catch(e){if(account?.token===owner){socialParties=[];partyDiscoveryError='Open parties are temporarily unavailable.';}}
  finally{partyDiscoveryFlight=null;if(account?.token===owner)renderSocial();}})();
  return partyDiscoveryFlight;
 }
 async function openFriends(){
 if(!account||expired){error('Sign in to use friends.');return;}
 if(socialOwner!==account.token)resetSocial();
 const dialog=socialDialog();if(!dialog)return;
 if(!dialog.open)dialog.showModal();fillSocialWizards();socialError('');renderSocial(true);await Promise.all([pollSocial(true),pollOpenParties(true)]);
}
window.WizardryOpenFriends=()=>{if(!account||expired)throw Error('Sign in to use friends.');return openFriends();};
 async function joinOpenFriendParty(username,room){
  if(view==='battle'||session.active||fieldEncounter)throw Error('Finish your current battle before joining a party.');
  if(storyParty&&!soloOpenParty(storyParty))throw Error('Leave your existing party before joining another.');
  const owner=account?.token;
  if(!owner||expired)throw Error('Sign in to join a friend party.');
  const wizard=view==='story3d'?active:saved.find(p=>p.id===el('friendsWizard').value);
  if(!wizard||!saved.some(p=>p.id===wizard.id))throw Error('Select a saved wizard first.');
  if(session.roomId&&!window.confirm('Leave your current lobby and join this friend?'))return;
  if(['create','towerDeck','spellDraft','wizardTester'].includes(view)&&!window.confirm('Leave the current editor and join this friend? Unsaved edits will be lost.'))return;
  socialError('Checking open party…');
  const latest=await discoverStoryParties();
  if(account?.token!==owner)throw Error('Account changed.');
  if(!latest.some(p=>typeof p.username==='string'&&p.username.toLowerCase()===username.toLowerCase()&&p.room===room&&p.count<4)){void pollOpenParties(true);throw Error('This party is no longer open or is full.');}
  if(view!=='story3d'){
   if(session.roomId)closeSession();
   active=wizard;onlineProfile=null;api.configureProfile(active);loadWorld();fillSocialWizards();
   socialError('Loading your wizard…');
   const frameId=storyFrameId,deadline=Date.now()+20000;
   while(!storyFrame()?.WizardryWorldPosition&&Date.now()<deadline){
    if(view!=='story3d'||storyFrameId!==frameId||account?.token!==owner||!socialDialog()?.open)throw Error('World changed before joining.');
    await new Promise(resolve=>setTimeout(resolve,100));
   }
   if(!storyFrame()?.WizardryWorldPosition)throw Error('World is still loading. Try joining again.');
  }
  if(account?.token!==owner||view!=='story3d'||active?.id!==wizard.id||!socialDialog()?.open)throw Error('Wizard or account changed.');
  socialError('Joining party…');
  await window.WizardryStoryPartyCommand('joinfriend',room);
  if(storyParty?.room!==room)throw Error('Could not join this party.');
  socialDialog().close();storyFrame()?.focus();
 }
 async function finishSocialJoin(invite){
 if(account?.token!==invite.owner)throw Error('Account changed.');
 try{const latest=await socialRequest('inviteAccept',{id:invite.id});if(latest.roomId!==invite.roomId||latest.tower!==invite.tower)throw Error('Invitation changed. Open Friends again.');
  if(await join(latest.roomId,latest.tower)){try{await socialRequest('inviteDecline',{id:invite.id});}catch{}void pollSocial(true);}
 }catch(e){error(e.message);}
}
async function acceptSocialInvite(id){
 if(document.body.dataset.screen==='battle'||session.active)throw Error('Finish your current battle before joining another.');
 const wizard=saved.find(p=>p.id===el('friendsWizard').value);if(!wizard)throw Error('Select a saved wizard first.');
 const d=await socialRequest('inviteAccept',{id});if(d.tower&&wizard.rogue?.pending)throw Error('Claim this wizard’s pending Tower spells before joining.');
 if(session.roomId&&!window.confirm('Leave your current lobby and join this friend?'))return;
 if(['create','towerDeck','spellDraft','wizardTester'].includes(view)&&!window.confirm('Leave the current editor and join this friend? Unsaved edits will be lost.'))return;
 if(session.roomId)closeSession();active=wizard;onlineProfile=null;towerMessage='';api.configureProfile(active);
 socialDialog().close();const invite={id,owner:account.token,roomId:d.roomId,tower:d.tower};
 if(!d.tower)onlineProfile=active;await finishSocialJoin(invite);
}
async function onSocialAction(button){
 if(socialBusy)return;socialBusy=true;button.disabled=true;
 try{
  const action=button.dataset.socialAction,username=button.dataset.socialUser,id=button.dataset.socialId;
  if(action==='joinParty'){await joinOpenFriendParty(username,id);return;}
   if(action==='inviteAccept'){await acceptSocialInvite(id);return;}
  if(action==='remove'&&socialData.friends.some(f=>f.username===username&&f.state==='friend')&&!window.confirm('Remove '+username+' from your friends?'))return;
  if(action==='invite'&&(!session.isHost||session.lobby?.phase!=='lobby'))throw Error('Host an open lobby first.');
  await socialRequest(action,action==='invite'?{username,roomId:session.roomId,lobbyToken:session.token}:id?{id}:{username});
  socialError(action==='invite'?'Invitation sent.':action==='accept'?'Friend added.':'Updated.');await pollSocial(true);
 }catch(e){socialError(e.message);}finally{socialBusy=false;button.disabled=false;}
}

let newWizardFlow=false,storyStage='',storyTest=false,quizSession=[],masteryMode='',masteryCount=0,manualPick=[],quizAnswers=[],quizTies=[];
function resetMasteryFlow(){masteryMode='';masteryCount=0;manualPick=[];quizAnswers=[];quizTies=[];quizSession=window.WizardryMasteryQuiz.createQuiz();}
let onlineDraft=false,onlineProfile=null,towerLobby=false,towerMessage='';
let libraryTestProfile=null;
let binderElement='',deckDraft=null,deckReturn='progression',draftReturn='tower',offerChoices={};
let lastResult=null,startingFloor=false,submittingReady=false;
let sanctuaryPreview=null,sanctuaryReturn='tests',sanctuaryRestockTimer=0,sanctuaryTravelFrame=0,sanctuaryEncounter=false;
const incomingTower=new URLSearchParams(location.search).get('tower')==='1';
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const el=id=>document.getElementById(id),title=e=>B.names[e],btn=(text,action,cls='')=>`<button class="portal-btn ${cls}" data-action="${action}">${text}</button>`;
function error(message){let n=el('portalError');if(!n){n=document.createElement('div');n.id='portalError';n.className='portal-error';n.setAttribute('role','alert');portal.prepend(n);}n.textContent=String(message);}
function shell(content){portal.innerHTML=`<div class="portal-shell${view==='sanctuaryPreview'&&sanctuaryPreview?.page==='hub'?' san-scene-first':''}"><header class="portal-top"><div class="wordmark studio-credit"><span aria-hidden="true">✦</span> Wafflinyo Studio Presents</div><button type="button" class="portal-btn small menu-music" data-menu-music aria-label="Menu music" aria-pressed="true">Music On</button><button type="button" class="portal-btn small" data-audio-settings>Audio</button>${account?'<button type="button" id="friendsMenuButton" class="portal-btn small" data-friends-open>Friends</button>':''}</header>${account?`<p id="cloudStatus" class="portal-note" role="status">${escape(cloudMessage)}</p>`:''}${content}</div>`;window.WizardryMenuMusic?.sync();if(account){updateFriendBadge();void pollSocial();}}
function runSanctuaryTravel(){
 let last=performance.now();
 function paint(){const j=sanctuaryPreview?.travel;if(!j)return;const mask=el('san-trail-mask'),path=el('san-travel-path'),dot=el('san-traveler'),fill=el('san-travel-fill'),pct=el('san-travel-percent');if(mask)mask.setAttribute('stroke-dashoffset',100-100*j.progress);if(path&&dot){const pt=path.getPointAtLength(path.getTotalLength()*j.progress);dot.setAttribute('cx',pt.x);dot.setAttribute('cy',pt.y);}if(fill){fill.style.width=j.progress*100+'%';fill.parentElement.setAttribute('aria-valuenow',Math.round(j.progress*100));}if(pct)pct.textContent=Math.round(j.progress*100)+'%';}
 paint();if(sanctuaryPreview.travel.paused)return;
 function frame(now){if(view!=='sanctuaryPreview'||sanctuaryPreview?.page!=='map'||!sanctuaryPreview.travel)return;const dt=Math.min(100,Math.max(0,now-last));last=now;const changed=window.WizardrySanctuary.travelTick(sanctuaryPreview,dt);if(changed){if(sanctuaryPreview.worldTravel&&sanctuaryPreview.page==='hub'){returnToWorld();return}render();return;}paint();sanctuaryTravelFrame=requestAnimationFrame(frame);}
 sanctuaryTravelFrame=requestAnimationFrame(frame);
}
function screen(next){if(townBattlePreview&&next!=='story3d'&&next!=='battle'){townBattlePreview=null;previewVitals=null;active=null;storyWizardId='';}if(storyParty&&next!=='story3d'&&next!=='battle')stopStoryParty();delete document.body.dataset.fieldBattle;delete document.body.dataset.fieldSelecting;deleteId=null;view=next;document.body.dataset.portalView=next;document.body.dataset.screen='home';cancelAnimationFrame(previewFrame);render();}
function summary(p){const s=B.stats(p);return `<div class="stats-strip"><span><b>${s.hp.toLocaleString()}</b>HP</span><span><b>${s.mana}</b>Mana</span><span><b>${p.level}</b>Level</span></div>`;}

let storyFrameId='',storyWizardId='',storyOwner='',fieldEncounter=null;
let townBattlePreview=null,previewVitals=null;
window.WizardryReadTownBattlePreview=()=>townBattlePreview?.story||null;
function launchTownBattlePreview(){
 const masteries=['water','wind'],level=10;
 active=B.normalize({id:crypto.randomUUID(),name:'Lokin Test Wizard',level,masteries,skills:{hp:0,mana:0,...Object.fromEntries(B.elements.map(e=>[e,0]))},deck:B.progressionDeck(cards,masteries,level),robeColor:B.colors[0],hatColor:B.colors[0],skinColor:B.skins[0]},cards,true);
 storyFrameId=crypto.randomUUID();storyWizardId=active.id;storyOwner='town-battle-preview';
 townBattlePreview={story:{...legacyWorldStory(active),frame:storyFrameId,quest:'accepted',phase:'upstairs',resumeLocation:{inside:'lokinTown',x:0,z:-35,yaw:0}}};
 previewVitals=null;api.configureProfile(active);screen('story3d');
}
 let storyParty=null,storyPartyOpening=false,storyPartyBusy=false,storyPartyClock=performance.now(),storyPartyPlanSerial=0,storyPartyAcks={};
 const STORY_ENDPOINT='https://vocaddalptoghysgdkvh.supabase.co/functions/v1/wizardry-story';
 const storyFrame=()=>el('story3dFrame')?.contentWindow;
 function questKey(){return 'wizardry.lost-contact.'+encodeURIComponent(storyOwner)+'.'+storyWizardId}
 const invasionTargets=[4,6,8,12];
 window.WizardryHalaKey=action=>{if(!active||active.id!==storyWizardId||townBattlePreview)return false;const key=questKey()+'.halaKey';if(action==='has')return stored(key,false)===true;if(action==='collect'){if(stored(key,false)===true)return false;const c=inventoryContext();if(!c)return false;window.WizardrySanctuary.grantBossLoot(c,[{kind:'item',id:'oldCathedralKey',qty:1}],0);localStorage.setItem(key,'true');return true}return false};
 function shevaKey(){return questKey()+'.sheva'}
 function shevaStage(){return Number(stored(shevaKey(),0))||0}
 window.WizardryReadShevaQuest=()=>{if(!active||active.id!==storyWizardId)return null;const stage=shevaStage(),found=stage>=2||!!stored(shevaKey()+'.found',false),arrived=found||!!questProgress().arrived;const steps=[{label:'Travel to Lokin',done:arrived}];if(arrived)steps.push({label:'Find Sheva',done:found});if(found)steps.push({label:'Escort Sheva back to Saloz',done:stage>=3});if(stage>=3)steps.push({label:'Quest Complete',done:true});return {title:'A Husbands Plea',stage,xp:220,gold:200,steps,objective:steps.find(s=>!s.done)?.label||'Quest Complete'};};
 function fanaQuestKey(){return questKey()+'.fana'}
 // Construction advances only during active story play. Store separately from escort/quest flags.
 const LORENZO_BUILD_MS=12*60*1000;
 let lorenzoClock=performance.now(),lorenzoClockKey='';
 function lorenzoBuildKey(){return questKey()+'.lorenzo-workshop';}
 window.WizardryReadLorenzoWorkshop=()=>{if(!active||active.id!==storyWizardId||townBattlePreview||fanaQuestState().merchantStage!==3)return {stage:0,progress:0};const elapsed=Math.max(0,Math.min(LORENZO_BUILD_MS,Number(stored(lorenzoBuildKey(),0))||0));return {stage:Math.min(4,1+Math.floor(elapsed/(LORENZO_BUILD_MS/3))),progress:Math.floor(elapsed/LORENZO_BUILD_MS*100),elapsed};};
 setInterval(()=>{const now=performance.now(),key=lorenzoBuildKey(),dt=key===lorenzoClockKey?Math.min(6000,Math.max(0,now-lorenzoClock)):0;lorenzoClock=now;lorenzoClockKey=key;if(document.hidden||!(view==='story3d'||view==='battle'&&fieldEncounter)||!active||active.id!==storyWizardId||townBattlePreview)return;const q=window.WizardryReadLorenzoWorkshop();if(q.stage>0&&q.stage<4&&dt>0)localStorage.setItem(key,JSON.stringify(Math.min(LORENZO_BUILD_MS,q.elapsed+dt)));},5000);

 function fanaQuestState(){const q=stored(fanaQuestKey(),{});return {offered:!!q?.offered,accepted:!!q?.accepted,defeated:!!q?.defeated,favorOffered:!!q?.favorOffered,favorAccepted:!!q?.favorAccepted,amulet:!!q?.amulet,complete:!!q?.complete,reported:!!q?.reported,merchantUnlocked:!!q?.merchantUnlocked,merchantOffered:!!q?.merchantOffered,merchantStage:q?.amulet?3:Math.max(0,Math.min(2,Number(q?.merchantStage)||0))};}
 const FANA_QUEST_TITLE='An Unlikely Ally';
 window.WizardryReadFanaQuest=()=>{if(!active||active.id!==storyWizardId||townBattlePreview||questProgress().stage!==4)return null;const q=fanaQuestState();return {...q,title:FANA_QUEST_TITLE,stage:q.reported?3:q.complete?2:q.accepted?1:0,xp:550,gold:350,steps:[{label:'Travel to Fana’s Manor',done:q.defeated},{label:'Convince Fana',done:q.complete},...(q.complete?[{label:'Head back to Dai-diara to give her the news',done:q.reported}]:[])],objective:q.reported?'Quest Complete':q.complete?'Head back to Dai-diara to give her the news':q.defeated?'Convince Fana':'Travel to Fana’s Manor'};};
 window.WizardryReadFanaFavor=()=>{const q=window.WizardryReadFanaQuest?.();if(!q?.defeated)return null;return {...q,title:'A Favor for Fana',stage:q.complete?3:q.amulet?2:q.favorAccepted?1:0,steps:[{label:'Find the amulet store in Verto Pico',done:q.merchantUnlocked||q.amulet},{label:'Retrieve the Golden Amulet',done:q.amulet},{label:'Return to Fana',done:q.complete}],objective:q.complete?'Quest Complete':q.amulet?'Return to Fana':q.merchantUnlocked?'Retrieve the Golden Amulet':'Find the amulet store in Verto Pico'};};
 window.WizardryFanaFavorAction=action=>{if(!active||active.id!==storyWizardId||townBattlePreview)return false;const q=fanaQuestState();if(!q.accepted||q.complete)return false;const save=patch=>{localStorage.setItem(fanaQuestKey(),JSON.stringify({...q,...patch}));return true};if(action==='defeat')return save({defeated:true});if(!q.defeated)return false;if(action==='offer'||action==='decline')return !q.favorAccepted&&save({favorOffered:true});if(action==='accept')return !q.favorAccepted&&save({favorOffered:true,favorAccepted:true});if(action==='complete')return q.amulet&&save({complete:true});return false;};
 window.WizardryReadMerchantQuest=()=>{const q=window.WizardryReadFanaQuest?.();if(!q?.favorAccepted)return null;return {title:'A Merchant’s Escape',unlocked:q.merchantUnlocked,offered:q.merchantOffered,stage:q.merchantStage,xp:320,gold:250,steps:[{label:'Find Lorenzo',done:q.merchantStage>=2||!!stored(fanaQuestKey()+'.merchantFound',false)},{label:'Escort Lorenzo to Lupen’s Sanctuary',done:q.merchantStage===3}],objective:q.merchantStage===3?'Quest Complete':q.merchantStage>=2||stored(fanaQuestKey()+'.merchantFound',false)?'Escort Lorenzo to Lupen’s Sanctuary':'Find Lorenzo in Verto Pico'};};
 window.WizardryMerchantAction=action=>{if(!active||active.id!==storyWizardId||townBattlePreview)return false;const q=fanaQuestState();if(!q.favorAccepted||q.amulet)return false;const save=patch=>{localStorage.setItem(fanaQuestKey(),JSON.stringify({...q,...patch}));return true;};if(action==='unlock')return save({merchantUnlocked:true});if(!q.merchantUnlocked)return false;if(action==='offer'||action==='decline')return q.merchantStage<2&&save({merchantOffered:true,merchantStage:1});if(action==='accept'){if(q.merchantStage===2)return false;if(Object.entries(storyParty?.data?.members||{}).some(([id,m])=>id!==storyParty.peer&&m.pos?.merchant===2))return false;localStorage.setItem(fanaQuestKey()+'.merchantFound','true');return save({merchantOffered:true,merchantStage:2});}if(action==='reset')return q.merchantStage===2&&save({merchantStage:1});if(!((action==='claim'&&q.merchantStage===2&&storyFrame()?.WizardryWorldPosition?.()?.zone==='sanctuary')||(action==='sharedClaim'&&(q.merchantStage===1||q.merchantStage===2))))return false;const ctx=inventoryContext();if(!ctx)return false;const pending=new Set(active.rogue?.pending?.groups?.flatMap(g=>g.ids)||[]),tier=cards.filter(c=>B.spellTier(cards,c)===2),pool=tier.filter(c=>!active.rogue?.owned?.[c.id]&&!pending.has(c.id)),eligible=pool.length?pool:tier,own=eligible.filter(c=>active.masteries.includes(c.school)),other=eligible.filter(c=>!active.masteries.includes(c.school)),choices=own.length&&other.length?(Math.random()<.8?own:other):eligible,card=choices[Math.floor(Math.random()*choices.length)];let next=B.awardFieldXp(cards,active,320);if(card)next=B.grantSpell(cards,next,card.id);const prior=readWorldVitals();window.WizardrySanctuary.addWorldGold(ctx,250);persistProfile(B.normalize(next,cards,true));api.configureProfile(active);window.WizardryStoreFieldVitals({...prior,xp:active.xp,xpToNext:B.fieldXpToNext(active.level)});save({merchantStage:3,amulet:true});return {xp:320,gold:250,card:card?.name||null};};
 window.WizardryTailorSave=look=>{if(!active||active.id!==storyWizardId||shevaStage()!==3||townBattlePreview)return false;const key='wizardry.story3d.'+encodeURIComponent(storyOwner)+'.'+storyWizardId,prior=stored(key,null)||legacyWorldStory(active);const changes={};for(const k of ['robe','trim','boots','hatColor','hatTrim','bootTrim'])if(/^#[0-9a-f]{6}$/i.test(look?.[k]||''))changes[k]=look[k];if(['None','Pointed','Top','Hood'].includes(look?.hatStyle))changes.hatStyle=look.hatStyle;const next={...prior,look:{...prior.look,...changes}};localStorage.setItem(key,JSON.stringify(next));try{const current=JSON.parse(sessionStorage.getItem('wizardry.story3d.session'));if(current?.id===storyWizardId)sessionStorage.setItem('wizardry.story3d.session',JSON.stringify({...current,look:next.look}));}catch{}return next.look;};
 window.WizardryTurnInFanaQuest=()=>{if(!active||active.id!==storyWizardId||townBattlePreview)return false;const q=fanaQuestState();if(!q.accepted||!q.complete||q.reported)return false;const c=inventoryContext();if(!c)return false;const prior=readWorldVitals(),next=B.awardFieldXp(cards,active,550);window.WizardrySanctuary.addWorldGold(c,350);persistProfile(B.normalize(next,cards,true));api.configureProfile(active);window.WizardryStoreFieldVitals({...prior,xp:active.xp,xpToNext:B.fieldXpToNext(active.level)});localStorage.setItem(fanaQuestKey(),JSON.stringify({...q,reported:true}));return true;};
 window.WizardryFanaQuestAction=action=>{if(!active||active.id!==storyWizardId||townBattlePreview||questProgress().stage!==4)return false;const q=fanaQuestState();if(q.accepted)return false;if(action==='offer'||action==='decline'){localStorage.setItem(fanaQuestKey(),JSON.stringify({...q,offered:true}));return true;}if(action==='accept'){localStorage.setItem(fanaQuestKey(),JSON.stringify({offered:true,accepted:true}));return true;}return false;};
 function availableStoryQuests(){if(!active||active.id!==storyWizardId||townBattlePreview)return [];const mainAccepted=acceptedQuest();return [...(!mainAccepted?[{id:'lostCommunication',giver:'dai',title:'Lost Communication',location:'Speak to Dai-diara in the Library'}]:[]),...(questProgress().stage===4&&!fanaQuestState().accepted?[{id:'fanaAid',giver:'dai',title:FANA_QUEST_TITLE,location:'Speak to Dai-diara in the Library'}]:[]),...(mainAccepted&&shevaStage()===0?[{id:'findSheva',giver:'saloz',title:'A Husbands Plea',location:'Speak to Saloz by the teleportation shrine'}]:[])];}
 window.WizardryAvailableQuests=availableStoryQuests;
 window.WizardryShevaAction=action=>{if(!active||active.id!==storyWizardId||townBattlePreview)return false;const stage=shevaStage();if(action==='accept'&&stage===0&&availableStoryQuests().some(q=>q.id==='findSheva')){localStorage.setItem(shevaKey(),'1');return true}if(action==='reset'&&stage===2){localStorage.setItem(shevaKey(),'1');return true}if(action==='find'&&stage===1){localStorage.setItem(shevaKey()+'.found','true');localStorage.setItem(shevaKey(),'2');return true}if(!((action==='claim'&&stage===2)||(action==='sharedClaim'&&(stage===1||stage===2))))return false;const ctx=inventoryContext();if(!ctx)return false;const pending=new Set(active.rogue?.pending?.groups?.flatMap(g=>g.ids)||[]),pool=cards.filter(c=>B.spellTier(cards,c)===1&&!active.rogue?.owned?.[c.id]&&!pending.has(c.id)),own=pool.filter(c=>active.masteries.includes(c.school)),other=pool.filter(c=>!active.masteries.includes(c.school)),eligible=own.length&&other.length?(Math.random()<.8?own:other):pool,card=eligible[Math.floor(Math.random()*eligible.length)];let next=B.awardFieldXp(cards,active,220);if(card)next=B.grantSpell(cards,next,card.id);next=B.normalize(next,cards,true);const prior=readWorldVitals();window.WizardrySanctuary.grantBossLoot(ctx,[{kind:'item',id:'strength',qty:1}],200);persistProfile(next);api.configureProfile(active);window.WizardryStoreFieldVitals({...prior,xp:active.xp,xpToNext:B.fieldXpToNext(active.level)});localStorage.setItem(shevaKey(),'3');return {card:card?.name||null,xp:220,gold:200}};
 function questProgress(){const q=stored(questKey(),{stage:0,target:4,kills:[]});const legacyTarget={16:12,12:8,8:6};const target=q.targetVersion===2?q.target:(legacyTarget[q.target]||q.target||4);return {...q,target,targetVersion:2,stage:q.stage===2&&(q.kills||[]).length>=target?3:q.stage,arrived:!!q.arrived,shrine:!!q.shrine,cathedral:!!q.cathedral}}
 function saveQuest(q){localStorage.setItem(questKey(),JSON.stringify(q));try{storyFrame()?.WizardryQuestChanged?.(q)}catch{}return q}
 function acceptedQuest(){const s=stored('wizardry.story3d.'+encodeURIComponent(storyOwner)+'.'+storyWizardId,null);return !!questProgress().stage||s?.quest==='accepted'}
 function mergeQuest(q){const old=questProgress();if(!q||!Number.isInteger(q.stage)||q.stage<0||q.stage>4||!acceptedQuest()||old.stage===4)return;const target=Math.max(old.target||4,Math.min(12,q.targetVersion===2?q.target||4:({16:12,12:8,8:6}[q.target]||q.target||4))),kills=[...new Set([...(old.kills||[]),...(Array.isArray(q.kills)?q.kills:[]).filter(k=>/^invasion(?:[0-9]|1[0-5])$/.test(k))])];const stage=Math.max(old.stage,Math.min(2,q.stage),Math.max(old.stage,q.stage)>=1&&kills.length>=target?3:0);const merged={...old,stage:stage>=2&&kills.length>=target?3:stage,target,targetVersion:2,kills,arrived:old.arrived||!!q.arrived,shrine:old.shrine||!!q.shrine,cathedral:old.cathedral||!!q.cathedral};if(JSON.stringify(old)!==JSON.stringify(merged))saveQuest(merged);if(q.stage===4&&merged.stage===3&&merged.shrine){queueSharedCompletion('main');flushSharedCompletions();}}
 window.WizardryReadQuest=()=>{if(!active||active.id!==storyWizardId||!acceptedQuest())return null;const q=questProgress(),done=q.stage>=1,steps=[{label:'Arrive at Lokin Town',done:q.arrived||done},{label:'Repair Shrine',done:q.shrine},{label:'Look for Cathedral',done:q.cathedral||done},{label:'Find Yelvin',done},{label:'Rush back to Lupen Sanctuary',done:q.stage>=2},{label:'Defeat ('+Math.min(q.kills.length,q.target)+'/'+q.target+') Shadowlings',done:q.stage>=3},{label:'Speak with Dai-diara',done:q.stage===4},{label:'Quest Complete',done:q.stage===4}];return {...q,title:'Lost Communication',steps,objective:steps.find(s=>!s.done)?.label||'Quest Complete'}}
 window.WizardryQuestMilestone=key=>{if(!['arrived','shrine','cathedral'].includes(key)||!acceptedQuest())return questProgress();const q=questProgress();if(!q[key])saveQuest({...q,[key]:true,...(key==='shrine'||key==='cathedral'?{arrived:true}:{})});return questProgress()}
 window.WizardryShrineRepaired=()=>questProgress().shrine;
 window.WizardryQuestArrive=()=>{const q=questProgress();if(q.stage===1)saveQuest({...q,stage:2});return questProgress()}
 function completeQuest(){const q=questProgress();if(q.stage!==3||!q.shrine||!active||active.id!==storyWizardId)return false;const c=inventoryContext();if(!c)return false;const prior=readWorldVitals(),next=B.awardFieldXp(cards,active,450);window.WizardrySanctuary.grantBossLoot(c,[{kind:'item',id:'health',qty:4},{kind:'item',id:'mana',qty:4}],300);persistProfile(B.normalize(next,cards,true));api.configureProfile(active);window.WizardryStoreFieldVitals({...prior,xp:active.xp,xpToNext:B.fieldXpToNext(active.level)});saveQuest({...q,stage:4});return true}
 window.WizardryTurnInQuest=()=>{const ok=completeQuest();if(ok&&storyParty)void pollStoryParty();return ok};
 function storyPos(){const frame=storyFrame(),pos=frame?.WizardryWorldPosition?.();if(!pos)throw Error('World is still loading');const vitals=readWorldVitals();const wirePos=pos.zone==='chapelRest'?{...pos,zone:'chapelBasement',x:pos.x+22}:pos;return {...wirePos,battle:!!(view==='battle'||fieldEncounter||pos.battle),bossReady:storyParty?.readyBoss||null,scene:storyParty?.scene&&Date.now()-storyParty.scene.localAt<30000?storyParty.scene:null,hp:vitals?.hp,mana:vitals?.mana,level:active?.level,quest:window.WizardryReadQuest?.()?questProgress():null,sheva:shevaStage(),shevaFound:!!stored(shevaKey()+'.found',false),merchant:fanaQuestState().merchantStage,fana:fanaQuestState()};}
 async function partyRequest(action,payload={},party=storyParty){
  if(!party)throw Error('Join or create a story party first');
  const profileActions=['tick','sync','finish','start','joinbattle','bossvote','bossreply'];const canSend=active&&active.id===storyWizardId&&profileActions.includes(action)&&['story3d','battle'].includes(view);if(canSend&&party.profileRef!==active){party.profileRef=active;party.profileKey=JSON.stringify(active);}const profileKey=canSend?party.profileKey:null;const sendProfile=canSend&&(party.sentProfile!==profileKey||['start','joinbattle','bossvote','bossreply'].includes(action));if(sendProfile)payload={...payload,profile:active};
  const serial=party.serial=(party.serial||0)+1,controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),8000);
  try{const r=await fetch(STORY_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,room:party.room,token:party.token,payload,accountToken:account&&!expired?account.token:null}),signal:controller.signal});const data=await r.json();if(!r.ok||data.error)throw Error(data.error||'Story party connection failed');if(sendProfile&&data.members?.[data.peer]?.profile?.level===active?.level&&Object.entries(active.skills||{}).every(([k,v])=>data.members[data.peer].profile.skills?.[k]===v)&&serial>=(party.profileSerial||0)){party.sentProfile=profileKey;party.profileSerial=serial;}return {...data,clientSerial:serial}}finally{clearTimeout(timeout)}
 }
 window.WizardryStoryStats=p=>B.stats(p);
 window.WizardryPreloadBattle3D=()=>api.preloadBattle3D();
 let battlePartyHudAt=0,battlePartyHudKey='';
 function partyDisplay(data){try{const frame=storyFrame();frame?.WizardryPartyUpdate?.(data);const key=JSON.stringify(Object.entries(data?.members||{}).map(([id,m])=>[id,m.profile?.level,m.pos?.level,m.profile?.skills]));if(view==='battle'&&(!data||key!==battlePartyHudKey||performance.now()-battlePartyHudAt>=450)){battlePartyHudKey=key;battlePartyHudAt=performance.now();window.WizardryPartyHud.draw(el('battlePartyHud'),data,(id,look)=>frame?.WizardryPartyPortrait?.(id,look),p=>B.stats(p));}}catch(e){console.warn('Party HUD:',e)}}
 let bossPrompt=null,bossEntering=null,bossPromptId=null,bossWaiting=null;
 window.WizardryBossPromptOpen=()=>!!bossPrompt?.open;
 window.WizardryBossArrivalLocked=()=>{const p=storyParty,b=p?.data?.encounter;return !!(b?.status==='vote'&&b.accepted?.[p.peer]&&Object.keys(b.members||{}).every(id=>b.accepted?.[id]));};
 window.WizardryPartyBossPending=()=>storyParty?.data?.encounter?.status==='vote';
 function yelvinDialogue(portrait,lines,bossName='Corrupt Yelvin'){
  return new Promise(resolve=>{const d=document.createElement('dialog');d.className='world-inventory';d.style.cssText='width:min(720px,92vw);max-height:85dvh;padding:24px;';document.body.append(d);bossPrompt=d;d.oncancel=e=>e.preventDefault();let i=0;
   function paint(){d.replaceChildren();if(portrait){const img=document.createElement('img');img.src=portrait;img.alt=bossName;img.style.cssText='width:150px;height:150px;object-fit:contain;float:left;margin:0 18px 8px 0;';d.append(img);}const name=document.createElement('h2');name.textContent=bossName;const line=document.createElement('p');line.textContent=lines[i];line.style.cssText='font:19px Georgia;line-height:1.5;min-height:90px';const b=document.createElement('button');b.textContent='Continue';b.className='portal-btn primary';b.onclick=()=>{if(++i<lines.length)paint();else{d.close();d.remove();if(bossPrompt===d)bossPrompt=null;resolve();}};d.append(name,line,b);}
   paint();d.showModal();});
 }
 window.WizardryRequestYelvin=async()=>{
  if(view!=='story3d'||fieldEncounter||bossEntering||bossPrompt?.open||questProgress().stage>=1)return;
  if(!storyParty){bossEntering='solo';if(!await storyFrame()?.WizardryEnterYelvin?.(null))bossEntering=null;return;}
  const data=await partyRequest('bossvote',{pos:storyPos()});applyParty(data);
 };
 window.WizardryRequestHala=async()=>{if(view!=='story3d'||fieldEncounter||bossEntering||bossPrompt?.open||!window.WizardryHalaKey('has'))return;if(!storyParty){const d=document.createElement('dialog');d.className='world-inventory';document.body.append(d);bossPrompt=d;const p=document.createElement('h2');p.textContent='Enter Hala Ghoul’s boss chamber?';d.append(p);for(const [label,yes] of [['Enter',true],['Cancel',false]]){const b=document.createElement('button');b.textContent=label;b.onclick=async()=>{d.close();d.remove();bossPrompt=null;if(yes){bossEntering='solo';if(!await storyFrame()?.WizardryEnterHala?.(null))bossEntering=null}};d.append(b)}d.oncancel=()=>{bossPrompt=null;d.remove()};d.showModal();return;}applyParty(await partyRequest('bossvote',{pos:storyPos(),boss:'halaGhoul'}));};
 window.WizardryRequestFana=async()=>{
  if(view!=='story3d'||fieldEncounter||bossEntering||bossPrompt?.open||fanaQuestState().defeated)return false;
  if(!storyParty){bossEntering='solo';if(!await storyFrame()?.WizardryEnterFana?.(null))bossEntering=null;return true;}
  if(['vote','active'].includes(storyParty.data?.encounter?.status))return false;
  applyParty(await partyRequest('bossvote',{pos:storyPos(),boss:'fana'}));return true;
 };
 const bossTitles={yelvin:'Corrupt Yelvin',halaGhoul:'Hala Ghoul',fana:'Fana'};
 function clearBossPrompt(){if(bossPromptId){bossPrompt?.close();bossPrompt?.remove();bossPrompt=null;bossPromptId=null;}bossWaiting?.remove();bossWaiting=null;}
 function handleBossVote(data){
  const b=data.encounter,party=storyParty;
  if(!bossTitles[b?.rogue]||!['vote','active'].includes(b.status)){clearBossPrompt();if(!fieldEncounter&&bossEntering!=='solo')bossEntering=null;return;}
  if(bossPromptId&&bossPromptId!==b.id)clearBossPrompt();
  if(!b.members?.[data.peer]||view!=='story3d'||fieldEncounter)return;
  if(b.status==='vote'){
   const frame=storyFrame(),pos=frame?.WizardryWorldPosition?.();
   if(!b.accepted?.[data.peer]&&bossPromptId!==b.id&&pos&&!pos.cutscene&&!pos.battle&&!bossPrompt?.open){
    bossPromptId=b.id;const d=document.createElement('dialog');bossPrompt=d;d.className='world-inventory';document.body.append(d);
    const p=document.createElement('h2');p.textContent='Join '+bossTitles[b.rogue]+' Boss Fight?';d.append(p);
    const hint=document.createElement('p');hint.textContent='Accept to teleport to the boss chamber once everyone agrees. The cutscene starts when the entire party has loaded in.';d.append(hint);d.oncancel=e=>e.preventDefault();
    for(const [label,accept] of [['Accept',true],['Deny',false]]){const button=document.createElement('button');button.textContent=label;button.onclick=async()=>{for(const btn of d.querySelectorAll('button'))btn.disabled=true;try{const next=await partyRequest('bossreply',{accept,pos:storyPos()});d.close();d.remove();if(bossPrompt===d)bossPrompt=null;applyParty(next);storyFrame()?.focus();}catch(e){for(const btn of d.querySelectorAll('button'))btn.disabled=false;p.textContent=e.message;}};d.append(button);}d.showModal();
   }
   if(b.accepted?.[data.peer]){
    if(bossPrompt?.open&&bossPromptId===b.id){bossPrompt.close();bossPrompt.remove();bossPrompt=null;}
    if(!bossWaiting){bossWaiting=document.createElement('aside');bossWaiting.setAttribute('role','status');bossWaiting.style.cssText='position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:9999;padding:9px 14px;background:#152431ee;color:#f4e7c9;border:1px solid #b79a61;border-radius:10px;max-width:90vw;display:flex;align-items:center;gap:12px;font:13px system-ui;';const status=document.createElement('span');bossWaiting.append(status);const cancel=document.createElement('button');cancel.textContent='Cancel';cancel.onclick=async()=>{try{applyParty(await partyRequest('bossreply',{accept:false,pos:storyPos()}));storyFrame()?.focus();}catch(e){status.textContent=e.message;}};bossWaiting.append(cancel);document.body.append(bossWaiting);}
    const total=Object.keys(b.members||{}).length,accepted=Object.keys(b.accepted||{}).length,arrived=Object.keys(b.arrived||{}).length;
    bossWaiting.firstChild.textContent=bossTitles[b.rogue]+' · '+accepted+'/'+total+' accepted · '+arrived+'/'+total+' arrived'+(accepted<total?' · Waiting for approval':b.arrived?.[data.peer]?' · Waiting for party to load':' · Teleporting to chamber');
    if(accepted===total&&!b.arrived?.[data.peer]&&!party.bossArrivalLoading&&pos&&!pos.cutscene&&!pos.battle){party.bossArrivalLoading=b.id;void Promise.resolve(frame?.WizardryPrepareBossArrival?.(b)).catch(e=>console.warn('Boss teleport',e)).finally(()=>{if(party.bossArrivalLoading===b.id)party.bossArrivalLoading=null;if(storyParty===party&&!storyPartyBusy)void pollStoryParty();});}
   }
   return;
  }
  if(b.status==='active'&&bossEntering!==b.id){
   clearBossPrompt();bossEntering=b.id;
   const start=()=>{if(storyParty!==party||party.data?.encounter?.id!==b.id||party.data.encounter.status!=='active'||view!=='story3d'||fieldEncounter){if(bossEntering===b.id)bossEntering=null;return;}
    const frame=storyFrame();const enter=b.rogue==='fana'?frame?.WizardryEnterFana:b.rogue==='halaGhoul'?frame?.WizardryEnterHala:frame?.WizardryEnterYelvin;
    void Promise.resolve(enter?.(b)).then(ok=>{if(!ok&&bossEntering===b.id)bossEntering=null;}).catch(e=>{console.warn('Boss entrance',e);if(bossEntering===b.id)bossEntering=null;});};
   setTimeout(start,Math.max(0,Math.min(1800,(b.startAt||0)-(data.members?.[data.peer]?.seen||Date.now()))));
  }
 }
 async function waitForBossParty(party,b){
  if(!party||!b||!bossTitles[b.rogue])return true;
  party.readyBoss=b.id;const deadline=Date.now()+300000;
  while(storyParty===party&&party.data?.encounter?.id===b.id&&party.data.encounter.status==='active'&&Date.now()<deadline){
   const members=Object.keys(b.members||{});if(members.every(id=>party.data.members?.[id]?.pos?.bossReady===b.id))return true;
   if(!storyPartyBusy)void pollStoryParty();await new Promise(resolve=>setTimeout(resolve,220));
  }return false;
 }
 function notifySharedQuest(){try{storyFrame()?.WizardrySharedQuestChanged?.();if(view==='story3d'&&!fieldEncounter){storyFrame()?.WizardryRefreshWorldVitals?.();storyFrame()?.WizardryRefreshGold?.();}}catch(e){console.warn('Shared quest refresh',e)}}
 function queueSharedCompletion(type){const key=questKey()+'.sharedClaims',pending=stored(key,{});if(!pending[type])localStorage.setItem(key,JSON.stringify({...pending,[type]:true}));}
 let flushingShared=false;
 function flushSharedCompletions(){
  if(flushingShared||view!=='story3d'||fieldEncounter||!active||active.id!==storyWizardId||townBattlePreview)return false;
  const key=questKey()+'.sharedClaims',pending=stored(key,{});if(!Object.keys(pending).length)return false;
  let changed=false;flushingShared=true;
  try{
   for(const [type,done,action] of [
    ['main',()=>questProgress().stage===4,()=>completeQuest()],
    ['sheva',()=>shevaStage()===3,()=>window.WizardryShevaAction('sharedClaim')],
    ['merchant',()=>fanaQuestState().amulet,()=>window.WizardryMerchantAction('sharedClaim')],
    ['fanaComplete',()=>fanaQuestState().complete,()=>window.WizardryFanaFavorAction('complete')],
    ['fanaReport',()=>fanaQuestState().reported,()=>window.WizardryTurnInFanaQuest()]
   ])if(pending[type]&&(done()||action())){delete pending[type];changed=true;}
   if(changed){localStorage.setItem(key,JSON.stringify(pending));notifySharedQuest();}
  }finally{flushingShared=false;}return changed;
 }
 setInterval(()=>{try{flushSharedCompletions();}catch(e){console.warn('Shared quest claim',e)}},700);
 function shareQuestProgress(pos,prior){
  if(!pos||!acceptedQuest()||!active||active.id!==storyWizardId||townBattlePreview)return;
  let changed=false;
  const sheva=shevaStage();
  if(pos.sheva>=1&&pos.sheva<3&&sheva===0){localStorage.setItem(shevaKey(),'1');changed=true;}
  if((pos.sheva===2||pos.shevaFound)&&shevaStage()>0&&shevaStage()<3&&!stored(shevaKey()+'.found',false)){localStorage.setItem(shevaKey()+'.found','true');changed=true;}
  if(prior&&prior.sheva<3&&pos.sheva===3&&shevaStage()>0&&shevaStage()<3){queueSharedCompletion('sheva');changed=true;}
  const remote=pos.fana;
  if(remote&&questProgress().stage===4){
   let q=fanaQuestState();const patch={};
   if(remote.accepted&&!remote.reported&&!q.accepted)Object.assign(patch,{offered:true,accepted:true});
   if((q.accepted||patch.accepted)&&(!remote.reported||prior&&!prior.fana?.reported)){
    for(const k of ['defeated','favorOffered','favorAccepted','merchantUnlocked','merchantOffered'])if(remote[k]&&!q[k])patch[k]=true;
    if(remote.merchantStage>=1&&q.merchantStage===0&&remote.merchantStage<3)patch.merchantStage=1;
   }
   if(Object.keys(patch).length){localStorage.setItem(fanaQuestKey(),JSON.stringify({...q,...patch}));changed=true;q=fanaQuestState();}
   if(remote.merchantStage===2&&q.favorAccepted&&!stored(fanaQuestKey()+'.merchantFound',false)){localStorage.setItem(fanaQuestKey()+'.merchantFound','true');changed=true;}
   if(prior&&prior.fana?.merchantStage<3&&remote.merchantStage===3&&q.favorAccepted&&!q.amulet){
    if(q.merchantStage===0){localStorage.setItem(fanaQuestKey(),JSON.stringify({...q,merchantUnlocked:true,merchantOffered:true,merchantStage:1}));q=fanaQuestState();}
    queueSharedCompletion('merchant');changed=true;
   }
   q=fanaQuestState();
   if(remote.complete&&(q.amulet||prior&&prior.fana?.merchantStage<3&&remote.merchantStage===3)&&!q.complete){queueSharedCompletion('fanaComplete');changed=true;}
   if(prior&&!prior.fana?.reported&&remote.reported&&!q.reported&&q.accepted){queueSharedCompletion('fanaComplete');queueSharedCompletion('fanaReport');changed=true;}
  }
  if(changed){flushSharedCompletions();notifySharedQuest();}
 }
 window.WizardryPublishStoryScene=kind=>{
  const p=storyParty;if(!p||!['lorenzo','shevaReunion'].includes(kind)||view!=='story3d'||fieldEncounter)return false;
  const pos=storyPos(),now=Date.now(),serverNow=p.data?.members?.[p.peer]?.seen||now,enc=p.data?.encounter;
  const viewers=Object.entries(p.data?.members||{}).filter(([id,m])=>id!==p.peer&&m.pos?.zone===pos.zone&&!m.pos.cutscene&&!m.pos.battle&&!(enc?.status==='active'&&enc.members?.[id])&&serverNow-(m.seen||0)<6000&&Math.hypot(m.pos.x-pos.x,m.pos.z-pos.z)<=8).map(([id])=>id);
  p.scene={id:crypto.randomUUID(),kind,zone:pos.zone,x:pos.x,z:pos.z,at:serverNow,localAt:now,viewers};
  if(!storyPartyBusy)void pollStoryParty();return true;
 };
 function receivePartyScene(pos,party){
  const scene=pos?.scene;if(!scene)return;party.seenScenes??=new Set();if(party.seenScenes.has(scene.id))return;party.seenScenes.add(scene.id);
  if(party.seenScenes.size>128)party.seenScenes.delete(party.seenScenes.values().next().value);
  if(view!=='story3d'||fieldEncounter||bossPrompt?.open||!scene.viewers?.includes(party.peer)||Math.abs((party.data?.members?.[party.peer]?.seen||Date.now())-scene.at)>10000)return;
  try{storyFrame()?.WizardryPlayPartyScene?.(scene);}catch(e){console.warn('Shared cutscene',e)}
 }
 function applyParty(data,party=storyParty){if(!party||party!==storyParty||(data.clientSerial||0)<(party.appliedSerial||0))return false;party.appliedSerial=data.clientSerial||0;party.room=data.room;party.peer=data.peer;party.data=data;if(shevaStage()===2&&data.members?.[data.peer]?.pos?.sheva===1&&Object.entries(data.members||{}).some(([id,m])=>id!==data.peer&&m.pos?.sheva===2)){window.WizardryShevaAction?.('reset');notifySharedQuest();}if(fanaQuestState().merchantStage===2&&data.members?.[data.peer]?.pos?.merchant===1&&Object.entries(data.members||{}).some(([id,m])=>id!==data.peer&&m.pos?.merchant===2)){window.WizardryMerchantAction?.('reset');notifySharedQuest();}if(Object.keys(data.members||{}).length>1)party.autoOpen=false;party.questPeers??=new Map();for(const [id,m] of Object.entries(data.members||{}))if(id!==data.peer){const prior=party.questPeers.get(id);if(m.pos?.quest)mergeQuest(m.pos.quest);shareQuestProgress(m.pos,prior);party.questPeers.set(id,m.pos||{});receivePartyScene(m.pos,party);}partyDisplay({...data,waitingForFriends:soloOpenParty(party)&&data.open});handleBossVote(data);return true}
 function stopStoryParty(){const old=storyParty;if(!old)return;clearBossPrompt();if(!fieldEncounter)bossEntering=null;storyParty=null;storyPartyAcks={};partyDisplay(null);renderSocial();return partyRequest('leave',{},old).catch(()=>{});}
 function soloOpenParty(p=storyParty){return !!(p?.autoOpen&&p.data?.leader===p.peer&&Object.keys(p.data?.members||{}).length===1&&!['active','vote'].includes(p.data?.encounter?.status));}
 async function discoverStoryParties(){if(!account||expired)throw Error('Sign in to find friends');const temp={token:Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join(''),room:null};return (await partyRequest('discover',{},temp)).parties||[];}
 window.WizardryStoryPartyCommand=async(action,code='',open=false)=>{
  if(view!=='story3d'||!active||active.id!==storyWizardId)throw Error('Load a saved wizard first');
  
  if(action==='leave'){stopStoryParty();return}
  if(action==='discover')return discoverStoryParties();
  if(action==='privacy'){const party=storyParty;if(!party){if(!open){partyDisplay(null);return;}if(!account||expired)throw Error('Sign in to open your party to friends.');return window.WizardryStoryPartyCommand('openauto','',true);}const d=await partyRequest('privacy',{open,pos:storyPos()},party);if(party!==storyParty)return;applyParty(d,party);if(!open&&soloOpenParty(party))await stopStoryParty();return;}
  if(action==='joinbattle'){
   if(!storyParty||fieldEncounter)throw Error('You are not able to join right now');
   const pos=storyPos();if(pos.cutscene||pos.battle)throw Error('Finish your current activity first');if(pos.hp<=0)throw Error('Recover some HP before joining');
   const party=storyParty,data=await partyRequest('joinbattle',{pos},party);if(party!==storyParty||view!=='story3d')return;applyParty(data,party);
   if(!storyFrame()?.WizardryJoinRemoteField?.(party.data?.encounter?.id===data.encounter?.id?party.data.encounter:data.encounter))throw Error('Could not enter battle. Move into the circle again.');
   return;
  }
  if(!['create','openauto','join','joinfriend'].includes(action))throw Error('Invalid party action');
  const creating=action==='create'||action==='openauto';
  if(!creating&&!/^[a-f0-9-]{36}$/i.test(code))throw Error('Paste the full party code');
  if(storyPartyOpening)throw Error('A party connection is already in progress.');
  storyPartyOpening=true;
  const frameId=storyFrameId,owner=account?.token;
  try{
   if(storyParty){
    if(creating||!soloOpenParty())throw Error('Leave your existing party first');
    const old=storyParty,d=await partyRequest('privacy',{open:false,pos:storyPos()},old);
    if(storyParty!==old)throw Error('Party changed');
    applyParty(d,old);
    if(!soloOpenParty(old)){const reopened=await partyRequest('privacy',{open:true,pos:storyPos()},old);applyParty(reopened,old);throw Error('A friend joined your party. Leave it before joining another.');}
    await stopStoryParty();
   }
   if(view!=='story3d'||storyFrameId!==frameId||account?.token!==owner)throw Error('World changed before connecting.');
   const party={token:Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join(''),room:creating?null:code,peer:null,data:null,autoOpen:action==='openauto'};
   const s=stored('wizardry.story3d.'+encodeURIComponent(storyOwner)+'.'+storyWizardId,null)||legacyWorldStory(active);
   const data=await partyRequest(creating?'create':action,{profile:active,look:s.look,pos:storyPos(),open},party);
   if(view!=='story3d'||storyParty||storyFrameId!==frameId||account?.token!==owner){void partyRequest('leave',{}, {...party,room:data.room}).catch(()=>{});return}
   storyParty=party;applyParty(data,party);renderSocial();
  }finally{storyPartyOpening=false;}
 };
 function makeStoryBattleSession(party,battle,isHost){
  storyPartyClock=performance.now();storyPartyAcks={};
  const transport={active:true,isHost,peerId:party.peer,pendingPlan:null,clockAt:storyPartyClock,snapshotSerial:0,lastSnapshot:null,
   plan(p){const state=api.getState(),u=state.units.find(v=>v.peerId===this.peerId);if(!u||state.phase!=='planning'||this.pendingPlan)return false;
    if(!p.cancel&&u.discardedRound===p.round)p={...p,discardId:u.discardedCard};p={...p,requestId:p.round+':'+(++storyPartyPlanSerial)};
    if(this.isHost)return api.submitRemotePlan(this.peerId,p);
    this.pendingPlan=p;api.previewPendingPlan(p);void partyRequest('plan',{plan:p},party).catch(e=>{if(this.pendingPlan?.requestId===p.requestId){this.pendingPlan=null;api.rejectPendingPlan(p);}});return true;
   }};
  window.WizardrySession=transport;return transport;
 }
 function handleStoryCombat(data){
  const party=storyParty,b=data.encounter,entry=fieldEncounter;if(!entry?.partyId||!party||entry.bossIntro)return;
  const transport=window.WizardrySession;if(!transport?.active)return;
  if(!b||b.id!==entry.partyId){lastResult=api.getState();leaveMatch();return}
  if(!transport.isHost){if(b.state){const mine=b.state.units?.find(u=>u.peerId===party.peer);for(const receipt of mine?.potionReceipts||[]){const receiptKey=b.id+':'+receipt.round+':'+receipt.id;entry.potionReceipts??=new Set();if(!entry.potionReceipts.has(receiptKey)){entry.potionReceipts.add(receiptKey);window.WizardryConsumePotion?.(receipt.id,'battle');}}if(mine&&!mine.fieldPotionStrength&&localStorage.getItem(strengthKey())==='1'&&(mine.potionReceipts||[]).some(r=>r.id==='strength'))localStorage.removeItem(strengthKey());const key=b.state.fieldSnapshotSerial;if(key==null||transport.lastSnapshot!==key||b.status==='finished'){transport.lastSnapshot=key;api.receiveSnapshot(b.state);}if(b.status==='finished'&&b.state.phase==='finished')showMatchResults(b.state);}return;}
  if(b.status!=='active'||entry.finishing)return;
  const state=api.getState();
  for(const [peerId] of Object.entries(b.members||{})){
   if(peerId===party.peer||!data.members[peerId])continue;
   const m=data.members[peerId],v=m.pos||{};
   if(state.units.some(u=>u.peerId===peerId)||state.fieldJoinQueue?.some(u=>u.peerId===peerId))continue;api.queueFieldJoin({team:0,key:peerId,peerId,profile:m.profile,look:m.look,vitals:Number.isFinite(v.hp)&&Number.isFinite(v.mana)?{hp:v.hp,mana:v.mana}:null});
  }
  if(state.fieldJoinQueue)state.fieldJoinQueue=state.fieldJoinQueue.filter(e=>!e.peerId||!!data.members[e.peerId]);
  for(const u of state.units)if(u.isHuman&&u.peerId!==party.peer&&!data.members[u.peerId]){u.isHuman=false;u.peerId=null}
  for(const [peerId,plan] of Object.entries(b.plans||{})){if(transport.handledPlans?.[peerId]!==plan.requestId){transport.handledPlans??={};transport.handledPlans[peerId]=plan.requestId;api.submitRemotePlan(peerId,plan,true);}storyPartyAcks[peerId]=plan.requestId}
  api.runResolution();if(Object.keys(b.plans||{}).length)api.refreshUI();
 }
 async function pollStoryParty(){
  if(!storyParty||storyPartyBusy||!['story3d','battle'].includes(view))return;
  const party=storyParty,entry=fieldEncounter,transport=window.WizardrySession;
  if(entry?.finishing)return;storyPartyBusy=true;
  try{
   const host=view==='battle'&&entry?.partyId&&transport?.active&&transport.isHost;
   const ack={...storyPartyAcks},pos=storyPos(),state=host?api.getState():null;const signature=host?JSON.stringify([state.phase,state.round,state.plans,state.units.map(u=>[u.id,u.hp,u.mana,u.statuses,u.hand,u.fieldJoinKey,u.stagger]),state.fieldJoinQueue?.map(e=>e.key)]):null;const now=performance.now();const sendState=host&&(state.phase!=='planning'||signature!==transport.lastSentSignature||now-(transport.lastFullSync||0)>=1500||Object.keys(ack).length>0);const payload=sendState?{pos,state:{...api.onlineSnapshot(),fieldSnapshotSerial:++transport.snapshotSerial},acks:ack}:{pos};
   const data=await partyRequest(sendState?'sync':'tick',payload,party);if(sendState){transport.lastSentSignature=signature;transport.lastFullSync=now;for(const [id,request] of Object.entries(ack))if(storyPartyAcks[id]===request)delete storyPartyAcks[id];}
   if(applyParty(data,party))handleStoryCombat(data);
  }catch(e){if(party===storyParty&&!entry?.finishing&&fieldEncounter===entry&&/expired|not a member|only the encounter host/i.test(e.message)){if(fieldEncounter?.partyId){lastResult=api.getState();leaveMatch()}stopStoryParty()}}
  finally{storyPartyBusy=false}
 }
 // Serialize HTTP requests; faster updates only while a party is active.
 let storyPollAt=0;setInterval(()=>{if(!storyParty||storyPartyBusy)return;const now=performance.now(),members=Object.values(storyParty.data?.members||{}),own=storyParty.data?.members?.[storyParty.peer],localPos=view==='story3d'?storyFrame()?.WizardryWorldPosition?.():null,nearby=members.some(m=>m!==own&&m.pos?.zone===(localPos?.zone||own?.pos?.zone)),moving=!!localPos?.walking||members.some(m=>m.pos?.walking),dirty=storyParty.sentProfile!==storyParty.profileKey||storyParty.profileRef!==active,gap=view==='battle'?(api.getState()?.phase==='planning'?240:300):storyParty.data?.encounter?.status==='active'||dirty?220:storyParty.data?.encounter?.status==='vote'?240:nearby?(moving?200:420):members.length>1?500:900;if(now-storyPollAt>=gap){storyPollAt=now;void pollStoryParty()}},40);
 setInterval(()=>{const now=performance.now(),transport=window.WizardrySession;if(fieldEncounter?.partyId&&view==='battle'&&transport?.active&&transport.isHost&&!fieldEncounter.finishing){api.advanceBackground(now-storyPartyClock);transport.clockAt=now;}storyPartyClock=now;},40);
 async function openStoryField(m,source){
  if(fieldEncounter||!active||active.id!==storyWizardId)return;
  const party=storyParty;
  let b=null;
  const entry={zone:source.WizardryWorldPosition?.()?.zone||m.zone||null,portrait:m.portrait,boss:['yelvin','halaGhoul','fana'].includes(m.rogue),partySize:Math.max(1,Math.min(4,Object.keys(party?.data?.members||{}).length||1)),rogue:m.rogue,live:typeof source.WizardryFieldBackdrop==='function'?source.WizardryFieldBackdrop:null,actorFrame:typeof source.WizardryFieldActorFrame==='function'?source.WizardryFieldActorFrame:null,background:typeof m.background==='string'&&m.background.startsWith('data:image/jpeg;base64,')?m.background:'',look:m.look,playerLook:m.playerLook,vitals:readWorldVitals()};
  if(party){
   try{
    const data=m.remote?await partyRequest('tick',{pos:storyPos()},party):await partyRequest('start',{pos:storyPos(),center:m.center,rogue:m.rogue,look:m.look},party);
    if(party!==storyParty||view!=='story3d')throw Error('Party changed');
    applyParty(data,party);
    b=party.data?.encounter?.id===data.encounter?.id?party.data.encounter:data.encounter;if(!b||b.status!=='active'||(m.remote&&b.id!==m.remote)||!b.members?.[party.peer])throw Error('Encounter ended');
    entry.partyId=b.id;entry.peerId=b.host===party.peer?party.peer:null;entry.look=b.look||entry.look;entry.zone=b.zone||entry.zone;
    makeStoryBattleSession(party,b,b.host===party.peer);
   }catch(e){try{source.WizardryResumeField?.(false,readWorldVitals())}catch{}return}
  }
  fieldEncounter=entry;entry.bossIntro=entry.boss; 
   if(entry.boss&&party&&(!await waitForBossParty(party,b))){fieldEncounter=null;bossEntering=null;party.readyBoss=null;window.WizardrySession=session;source.WizardryResumeField?.(false,readWorldVitals());return;}
   entry.bossIntro=false;towerLobby=false;api.configureProfile(active);api.startFieldBattle(entry);
  if(b&&b.host!==party.peer){api.prepareRemoteField();const latest=party.data?.encounter?.id===b.id?party.data.encounter:b;if(latest.state)api.receiveSnapshot(latest.state);}
  if(b&&b.host===party.peer)handleStoryCombat({...party.data,encounter:party.data?.encounter?.id===b.id?party.data.encounter:b});
  showBattle();if(b?.state?.phase==='finished')showMatchResults(b.state);else if(b&&b.host===party.peer)void pollStoryParty();
 }

 window.WizardryWorldFieldAdmission=(id,look)=>{
  if(!fieldEncounter||fieldEncounter.boss||view!=='battle'||!/^(?:rogue[0-2]|corrupt(?:[0-9]|1[0-2])|shadowling[0-3]|invasion(?:[0-9]|1[0-5])|magma[0-2]|spirit[GST][0-2])$/.test(id)||id===fieldEncounter.rogue||(fieldEncounter.partyId&&!window.WizardrySession?.isHost))return false;
  return api.queueFieldJoin({team:1,key:id,look})!==null;
 };
 el('fieldJoinTest').onclick=()=>{
  if(!fieldEncounter||!new URLSearchParams(location.search).has('fieldJoinTest'))return;
  const capacity=api.fieldJoinCapacity();if(!capacity||capacity.allies>=4)return;
  const source=fieldEncounter.playerLook||{},look={...source,robe:['#426f61','#6d517d','#8a6245'][capacity.allies-1],trim:'#c4ab76'};
  api.queueFieldJoin({team:0,key:'test-ally-'+capacity.allies,look});api.refreshUI();
 };
 function worldVitalsKey(owner,id){return 'wizardry.world.vitals.v1.'+encodeURIComponent(owner)+'.'+encodeURIComponent(id)}
 function readWorldVitals(){if(!active)return null;const stats=B.stats(active);let raw=townBattlePreview?previewVitals:stored(worldVitalsKey(storyOwner,active.id),null);
 if(raw&&Number.isFinite(raw.maxHp)&&Number.isFinite(raw.maxMana))raw={...raw,hp:Math.max(0,raw.hp+(raw.hp>0?stats.hp-raw.maxHp:0)),mana:Math.max(0,raw.mana+stats.mana-raw.maxMana)};
 return window.WizardryWorldVitals.normalize(raw,stats,active.level,{xp:active.level>=B.MAX_LEVEL?0:active.xp,xpToNext:B.fieldXpToNext(active.level)})}
 window.WizardryReadWorldVitals=()=>active?.id===storyWizardId?readWorldVitals():null;
 window.WizardryStoreFieldVitals=v=>{if(!active||active.id!==storyWizardId||!v)return null;if(townBattlePreview){previewVitals=window.WizardryWorldVitals.normalize({...readWorldVitals(),...v},B.stats(active),active.level,{xp:0,xpToNext:B.fieldXpToNext(active.level)});return previewVitals;}const value=window.WizardryWorldVitals.normalize({...stored(worldVitalsKey(storyOwner,active.id),null),...v},B.stats(active),active.level,{xp:active.level>=B.MAX_LEVEL?0:active.xp,xpToNext:B.fieldXpToNext(active.level)});try{localStorage.setItem(worldVitalsKey(storyOwner,active.id),JSON.stringify(value))}catch{}return value};
 const potionValues={health:{hp:250},majorHealth:{hp:500},mana:{mana:3},majorMana:{mana:6},strength:{strength:true}};
 window.WizardryReadSkills=()=>{
 if(view!=='story3d'||!active||active.id!==storyWizardId||townBattlePreview)return null;
 const stats=B.stats(active),base=B.baseline(active.level);
 return {level:active.level,points:base.points,remaining:stats.remaining,hp:stats.hp,mana:stats.mana,nodes:[{key:'hp',name:'Vitality',value:active.skills.hp||0,detail:'+100 max HP per point',total:'+'+(active.skills.hp||0)*100+' HP'},{key:'mana',name:'Mana',value:active.skills.mana||0,detail:'+1 max mana per point',total:'+'+(active.skills.mana||0)+' mana'},...active.masteries.map(e=>({key:e,name:title(e)+' mastery',value:active.skills[e]||0,detail:'+1.5% damaging spells per point',total:'+'+B.masteryBonusPercent(active,e)+'% damage'}))]};
};
window.WizardryAllocateSkill=key=>{
 try{
  const tree=window.WizardryReadSkills();if(!tree||!tree.remaining||!tree.nodes.some(n=>n.key===key&&n.value<20))throw Error('No available skill point.');
  const prior=readWorldVitals(),old=B.stats(active),next=B.normalize({...active,skills:{...active.skills,[key]:(active.skills[key]||0)+1}},cards,true);
  persistProfile(next);onlineProfile=null;api.configureProfile(active);const stats=B.stats(active);
  const vitals=window.WizardryStoreFieldVitals({hp:prior.hp>0?prior.hp+stats.hp-old.hp:0,mana:prior.mana+stats.mana-old.mana});
  return {ok:true,vitals,message:'Skill point allocated.'};
 }catch(e){return {ok:false,message:e.message};}
};
window.WizardryReadGrimoire=()=>{
 if(!window.WizardryReadSkills())return null;
 return {deck:[...active.deck],masteries:[...active.masteries],elements:[...active.masteries,...B.elements.filter(e=>!active.masteries.includes(e))],cards:cards.filter(c=>active.rogue?.owned?.[c.id]>0).map(c=>({id:c.id,name:c.name,school:c.school,tier:B.spellTier(cards,c),cost:c.cost,owned:active.rogue.owned[c.id],eligible:active.masteries.includes(c.school),face:binderFace(c,active)}))};
};
window.WizardryDrawGrimoireArt=container=>api.drawCardArts(container);
window.WizardrySaveGrimoire=deck=>{
 try{if(!window.WizardryReadSkills())throw Error('Grimoire unavailable.');const next=B.normalize({...active,deck},cards,true);persistProfile(next);onlineProfile=null;api.configureProfile(active);return {ok:true,message:'Grimoire saved.'};}catch(e){return {ok:false,message:e.message};}
};
const inventoryContext=()=>!townBattlePreview&&active?.id===storyWizardId?window.WizardrySanctuary.open(localStorage,storyOwner,active):null;
 const strengthKey=()=>worldVitalsKey(storyOwner,storyWizardId)+'.strength';
 const bossDropKey=()=>worldLocationKey(storyOwner,storyWizardId)+'.bossDrops';
 function pendingBossDrops(){return stored(bossDropKey(),[])||[]}
 function stageBossDrops(loot,zone){
  const pending=pendingBossDrops(),drops=loot.filter(d=>d.kind==='card'||d.kind==='item');
  const labels=drops.map((d,j)=>{const item=d.kind==='card'?cards.find(c=>c.id===d.id):window.WizardrySanctuary.items.find(i=>i.id===d.id);const theta=-Math.PI/2+j*Math.PI*2/Math.max(1,drops.length)+(pending.filter(p=>p.zone===zone).length*.37);const spot=storyFrame()?.WizardryLootPlacement?.(theta,j)||{x:Math.cos(theta)*2.5,z:Math.sin(theta)*2.5};return {...d,node:'boss-'+crypto.randomUUID(),zone,x:spot.x,z:spot.z,label:item?.name||d.id};});
  localStorage.setItem(bossDropKey(),JSON.stringify([...pending,...labels]));return labels;
 }
 window.WizardryPersonalBossDrops=zone=>active?.id===storyWizardId&&!townBattlePreview?pendingBossDrops().filter(d=>d.zone===zone):[];
 window.WizardryCollectBossDrop=node=>{
  if(view!=='story3d'||fieldEncounter||!active||active.id!==storyWizardId)return false;
  const pending=pendingBossDrops(),drop=pending.find(d=>d.node===node);if(!drop)return false;
  const p=storyFrame()?.WizardryWorldPosition?.();if(!p||p.zone!==drop.zone||Math.hypot(p.x-drop.x,p.z-drop.z)>2.5)return false;
  const ctx=inventoryContext();if(!ctx)return false;
  if(drop.kind==='card'){persistProfile(B.normalize(B.grantSpell(cards,active,drop.id,drop.qty),cards,true));onlineProfile=null;api.configureProfile(active);}
  else window.WizardrySanctuary.grantBossLoot(ctx,[drop],0);
  localStorage.setItem(bossDropKey(),JSON.stringify(pending.filter(d=>d.node!==node)));return true;
 };
 window.WizardryReadShop=()=>{const c=inventoryContext();if(!c||view!=='story3d')return null;const S=window.WizardrySanctuary;return {level:active.level,gold:c.data.gold,stock:S.potionStock.map(p=>({...p,unlock:S.potionUnlockLevel(p.id),owned:c.data.items[p.id]||0,recipe:Object.entries(p.ingredients).map(([id,n])=>({name:S.items.find(i=>i.id===id)?.name||id,need:n,have:c.data.items[id]||0}))}))}};
 window.WizardryShopPurchase=(id,mode)=>{const c=inventoryContext();if(!c||view!=='story3d')return {ok:false,message:'Return to Elora.'};try{return window.WizardrySanctuary.shopPurchase(c,id,mode)}catch(e){return {ok:false,message:e.message}}};
 window.WizardryReadInventory=()=>{const c=inventoryContext();if(!c)return null;return {gold:c.data.gold,items:window.WizardrySanctuary.items.filter(i=>c.data.items[i.id]>0).map(i=>({...i,quantity:c.data.items[i.id],locked:!!i.school&&!active.masteries.includes(i.school),equipped:active.lootHat===i.id})).concat(fanaQuestState().amulet&&!fanaQuestState().complete?[{id:'goldenAmulet',name:'Golden Amulet',type:'keys',rarity:2,icon:'key',quantity:1,desc:'The gold amulet promised to Fana.'}]:[]),strength:localStorage.getItem(strengthKey())==='1'}};
 window.WizardryEquipLootHat=id=>{const c=inventoryContext(),h=B.LOOT_HATS.find(x=>x.id===id);if(!c||view!=='story3d'||fieldEncounter||!h||!c.data.items[id]||!active.masteries.includes(h.school))return {ok:false,message:'Hat unavailable or affinity locked.'};const prior=readWorldVitals(),remove=active.lootHat===id;persistProfile(B.normalize({...active,lootHat:remove?null:id},cards,true));onlineProfile=null;api.configureProfile(active);const vitals=window.WizardryStoreFieldVitals(prior);return {ok:true,message:remove?'Hat unequipped.':h.name+' equipped.',vitals};};
 window.WizardryConsumePotion=(id,mode)=>{
  const c=inventoryContext(),effect=potionValues[id];if(!c||!effect||!(mode==='battle'?view==='battle'&&fieldEncounter:view==='story3d'))return null;
  if(effect.strength&&localStorage.getItem(strengthKey())==='1')return null;
  if(!window.WizardrySanctuary.consumePotion(c,id))return null;
  if(effect.strength)localStorage.setItem(strengthKey(),'1');
  if(mode==='world'){const v=readWorldVitals();if(effect.hp)v.hp=Math.min(v.maxHp,v.hp+effect.hp);if(effect.mana)v.mana=Math.min(v.maxMana,v.mana+effect.mana);window.WizardryStoreFieldVitals(v);return {...effect,vitals:v}}
  return effect;
 };
 window.WizardryUseStrength=()=>{if(localStorage.getItem(strengthKey())!=='1')return false;localStorage.removeItem(strengthKey());return true};
 function worldLocationKey(owner,id){return 'wizardry.world.location.v1.'+encodeURIComponent(owner)+'.'+encodeURIComponent(id)}
 function openWorldTravel(foot=false){
  sanctuaryReturn='world';sanctuaryPreview=window.WizardrySanctuary.open(localStorage,account?.username||'guest',active,{cards,price:B.libraryPrice,face:card=>binderFace(card,active)});
  sanctuaryPreview.worldTravel=true;sanctuaryPreview.footOnly=foot;return sanctuaryPreview;
 }
 function legacyWorldStory(profile){
  const hex=(v,fallback)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:fallback;
  return {id:profile.id,name:profile.name,masteries:profile.masteries,phase:'upstairs',help:true,look:{robe:hex(profile.robeColor,'#514885'),trim:'#d9ac58',crystal:'#5ab8da',boots:'#614b39',staffColor:'#735138',sculptColor:'#d9ac58',skin:hex(profile.skinColor,'#e0b18b'),hairColor:'#554033',beardColor:'#554033',hairStyle:({none:'None',medium:'Medium',long:'Long',curlyMedium:'CurlyMedium',curlyLong:'CurlyLong'})[profile.headHair]||'Medium',beardStyle:profile.facialHair==='none'?'None':'Short',hatStyle:({hood:'Hood',top:'Top',pointed:'Pointed'})[profile.hat]||'Pointed',staffSculpt:'none'}};
 }
 function loadWorld(){
  sanctuaryPreview=null;launch3DStory(true);if(active?.rogue?.pending)showFieldGrimoire();
 }
 function returnToWorld(){
  if(sanctuaryPreview?.data.current!=='sanctuary'){sanctuaryPreview.page='destination';screen('sanctuaryPreview');return}
  sanctuaryPreview=null;launch3DStory(true);
 }
function launch3DStory(resume=false){
 storyFrameId=crypto.randomUUID();storyWizardId=resume?active.id:crypto.randomUUID();storyOwner=account?.username||'guest';
 if(resume&&active.level<B.MAX_LEVEL&&Number(active.xp)>=B.fieldXpToNext(active.level)){persistProfile(B.normalize(B.awardFieldXp(cards,active,0),cards,true));api.configureProfile(active);}
 const key='wizardry.story3d.session',local='wizardry.story3d.'+encodeURIComponent(storyOwner)+'.'+storyWizardId,prior=resume?(stored(local,null)||legacyWorldStory(active)):null;
 const locationKey=worldLocationKey(storyOwner,storyWizardId);
 sessionStorage.setItem(key,JSON.stringify(prior?{...prior,frame:storyFrameId,id:storyWizardId,phase:'upstairs',locationKey,resumeLocation:stored(locationKey,null)}:{frame:storyFrameId,id:storyWizardId,phase:'appearance',locationKey}));screen('story3d');
}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==el('story3dFrame')?.contentWindow)return;
 const m=e.data;if(!m||m.frame!==storyFrameId)return;
 if(view==='battle'&&fieldEncounter){if(m.type==='wizardry-story-exit')leaveMatch();return}
 if(view!=='story3d')return;
 const reply=(ok,error='')=>e.source.postMessage({type:'wizardry-story-ack',request:m.request,ok,error},location.origin);
 try{
 if(townBattlePreview&&!['wizardry-world-encounter','wizardry-story-exit'].includes(m.type)){reply(false,'Unavailable in combat preview.');return;}
 if(m.type==='wizardry-world-loot'){
  if(!active||active.id!==storyWizardId)throw Error('Load a wizard first.');
  const nodes=['huliburRoot','redRooSap','picoRoot','blueRooSap','huliburRoot','redRooSap'];const i=Number(String(m.node).replace(/^loot/,''));if(!/^loot[0-5]$/.test(m.node)||nodes[i]!==m.item)throw Error('Invalid ground loot.');
  const key=worldLocationKey(storyOwner,storyWizardId)+'.'+m.node;if(Number(localStorage.getItem(key))>Date.now())throw Error('This material has not respawned yet.');
  const c=window.WizardrySanctuary.open(localStorage,storyOwner,active);window.WizardrySanctuary.grantGroundLoot(c,m.item);localStorage.setItem(key,String(Date.now()+45000));reply(true);return;
 }
 if(m.type==='wizardry-world-encounter'){
  if(!active||active.id!==storyWizardId||!/^(?:yelvin|halaGhoul|fana|rogue[0-2]|corrupt(?:[0-9]|1[0-2])|shadowling[0-3]|invasion(?:[0-9]|1[0-5])|magma[0-2]|spirit[GS][0-2])$/.test(m.rogue)||fieldEncounter)return;
  void openStoryField(m,e.source);return;
 }
 if(m.type==='wizardry-story-exit'){screen(m.mainMenu?'home':active?'hub':'home');return}
 if(m.type==='wizardry-story-travel'){if(!active||active.id!==storyWizardId)return;if(window.WizardryReadShevaQuest?.()?.stage===2||window.WizardryReadMerchantQuest?.()?.stage===2){alert('You can’t teleport with an escort.');return;}const c=openWorldTravel(m.foot===true);c.page='map';if(c.data.current==='sanctuary'&&c.footOnly)window.WizardrySanctuary.act(c,'region','lokin');screen('sanctuaryPreview');return}
 if(!['wizardry-story-save','wizardry-story-quest'].includes(m.type))return;
 const s=m.state;if(!s||s.id!==storyWizardId||s.frame!==storyFrameId||!Array.isArray(s.masteries)||![1,2].includes(s.masteries.length)||new Set(s.masteries).size!==s.masteries.length||!s.masteries.every(x=>B.elements.includes(x))||typeof s.name!=='string'||!loadNameParts(s.name).every(Boolean))throw Error('Invalid name or affinity.');
 const local='wizardry.story3d.'+encodeURIComponent(storyOwner)+'.'+storyWizardId;
 if(m.type==='wizardry-story-save'){
  const l=s.look||{},existing=saved.find(p=>p.id===storyWizardId),nearest=(v,allowed,fallback)=>{if(allowed.includes(v))return v;if(!/^#[0-9a-f]{6}$/i.test(v||''))return fallback;const n=parseInt(v.slice(1),16),rgb=x=>[x>>16&255,x>>8&255,x&255],a=rgb(n);let best=fallback,d=Infinity;for(const c of allowed){if(!/^#[0-9a-f]{6}$/i.test(c))continue;const b=rgb(parseInt(c.slice(1),16)),dist=a.reduce((s,x,i)=>s+(x-b[i])**2,0);if(dist<d){d=dist;best=c}}return best};
  const profile=existing||B.normalize({id:storyWizardId,name:s.name,level:1,masteries:s.masteries,skills:{hp:0,mana:0,...Object.fromEntries(B.elements.map(x=>[x,0]))},...B.rogueStarter(cards,s.masteries),robeColor:nearest(l.robe,B.colors,B.colors[0]),hatColor:nearest(l.robe,B.colors,B.colors[0]),skinColor:nearest(l.skin,B.skins,B.skins[0]),hat:({Hood:'hood',Top:'top',Pointed:'pointed'})[l.hatStyle]||'pointed',headHair:({None:'none',Short:'medium',Medium:'medium',Long:'long',CurlyMedium:'curlyMedium',CurlyLong:'curlyLong'})[l.hairStyle]||'none',facialHair:l.beardStyle==='None'?'none':'original'},cards,true);
  if(profile.deck.length!==24)throw Error('Starter grimoire must contain 24 cards.');
  persistProfile(profile);api.configureProfile(profile);localStorage.setItem(local,JSON.stringify(s));
  window.WizardrySanctuary.grantStarter(window.WizardrySanctuary.open(localStorage,storyOwner,profile));
 }else{if(!active||active.id!==storyWizardId)throw Error('Save the wizard first.');window.WizardrySanctuary.grantJourneySupplies(window.WizardrySanctuary.open(localStorage,storyOwner,active));localStorage.setItem(local,JSON.stringify({...s,quest:'accepted'}));saveQuest(questProgress())}
 reply(true);
 }catch(err){reply(false,err.message)}
});

function render(){
 clearTimeout(sanctuaryRestockTimer);cancelAnimationFrame(sanctuaryTravelFrame);if(view==='sanctuaryPreview'&&sanctuaryPreview){shell(window.WizardrySanctuary.render(sanctuaryPreview));if(sanctuaryPreview.fadeIn){portal.querySelector('.san-hub-page')?.classList.add('san-story-fade');sanctuaryPreview.fadeIn=false;}if(sanctuaryPreview.page==='hub'&&sanctuaryPreview.profile)animatePreview(sanctuaryPreview.profile);if(sanctuaryPreview.page==='map'&&sanctuaryPreview.travel)runSanctuaryTravel();if(sanctuaryPreview.page==='library'){requestAnimationFrame(()=>api.drawCardArts());const {next}=window.WizardrySanctuary.libraryRotation(cards);sanctuaryRestockTimer=setTimeout(()=>{if(view==='sanctuaryPreview'&&sanctuaryPreview?.page==='library')render();},Math.max(1,next-Date.now()+50));}return;}
 if(view==='story3d'){portal.innerHTML='<iframe id="story3dFrame" title="Wizardry story" style="position:fixed;inset:0;width:100%;height:100dvh;border:0;z-index:1000;background:#101822" src="'+(townBattlePreview?'./sanctuary-3d.html?v=0.355.291&battlePreview=1':JSON.parse(sessionStorage.getItem('wizardry.story3d.session')).phase==='appearance'?'./wizard-3d-preview.html?v=0.355.159&create=story':'./sanctuary-3d.html?v=0.355.291&story=1')+'"></iframe>';const frame=el('story3dFrame');frame?.addEventListener('load',()=>{if(view==='story3d')try{frame.contentWindow.focus()}catch{}},{once:true});return;}
 if(view==='home')shell(`<section class="portal-hero game-menu"><h1>Wizardry : <span>The Fall of Lupen’s Kingdom</span></h1><nav class="menu-stack" aria-label="Main menu">${account?btn('Account · '+escape(account.username),'cloudAccount'):btn('Log In','cloudLogin','primary')+btn('Create Account','cloudSignup')}${btn('New Wizard','create',account?'primary':'')}${btn('Load Wizard','load')}${saved.some(p=>p.towerCleared)?btn('Weilei’s Library of Spells','librarySelect'):''}${btn('Test Mode','tests')}</nav>${!account?'<p class="portal-note">Guest mode · progress stays in this browser until imported into an account.</p>':''}${joinCode?'<p class="network-notice">Load or create a wizard to use your lobby invite.</p>':''}</section>`);
 if(view==='accountLoading')shell('<section class="portal-hero"><h1>Loading account…</h1></section>');
 if(view==='account'&&account)renderAccount();
 if(view==='login'||view==='signup')renderAccountLogin(view==='signup');
 if(view==='tests')shell(`<section class="portal-hero game-menu"><h1>Test Mode</h1><nav class="menu-stack" aria-label="Test Mode">${btn('New Card Tester','cardTester','primary')}<a class="portal-btn" href="./card-3d-tester-v289.html">3D Card Tester</a><a class="portal-btn" href="./wizard-rpg-tester-v290.html?v=0.355.292">Wizard RPG Tester</a>${btn('Back to Main Menu','home','subtle')}</nav></section>`);
 if(view==='load'){shell(`<div class="portal-heading"><div><p class="portal-eyebrow">YOUR WIZARDS</p><h1>Load a wizard</h1></div>${btn('Back','home','subtle')}</div><div class="saved-list">${saved.length?saved.map(p=>`<article class="portal-panel saved-card"><p class="portal-eyebrow">${p.masteries.map(title).join(' + ')} MASTER</p><h2>${escape(p.name)}</h2>${summary(p)}<p class="portal-note">${p.deck.length} cards · ${B.baseline(p.level).points-B.stats(p).remaining} skill points allocated</p><div class="portal-actions"><button class="portal-btn primary" data-load="${escape(p.id)}">Load</button><button class="portal-btn subtle" data-edit="${escape(p.id)}">Edit build</button><button class="portal-btn subtle" data-delete-wizard="${escape(p.id)}">Delete</button></div>${deleteId===p.id?`<div class="network-notice"><p>Delete ${escape(p.name)} ${account?'from your account on all devices':'from this browser'}?</p><div class="portal-actions"><button class="portal-btn" data-confirm-wizard="${escape(p.id)}">Delete wizard</button><button class="portal-btn subtle" data-cancel-delete>Cancel</button></div></div>`:''}</article>`).join(''):'<p>No saved wizards yet. Create your first wizard to begin.</p>'}</div>`);}
 if(view==='create'||view==='wizardTester')renderCreator();
 if(view==='hub'&&active){
   shell(`<div class="portal-heading"><h1>${escape(active.name)}</h1></div><div class="create-grid"><aside class="portal-panel">${summary(active)}${btn('Edit Wizard & Grimoire','edit','subtle')}</aside><nav class="portal-panel menu-stack" aria-label="Wizard menu">${btn('Resume Adventure','resume3d','primary')}${btn('CPU Battles','cpu','primary')}${btn('Caglimot Tower','tower')}${active.towerCleared?btn('Weilei’s Library of Spells','library'):''}${btn('Battlegrounds','online')}${joinCode?btn('Join Invited Lobby','invited'):''}${btn('Back to Main Menu','home','subtle')}</nav></div>`);
   
 }
 if(view==='cpu')shell(`<section class="portal-hero"><h1>CPU Battles</h1><div class="practice-sizes">${[1,2,3,4].map(n=>`<button class="portal-btn" data-practice="${n}">${n}v${n}</button>`).join('')}</div>${btn('Back','hub','subtle')}</section>`);
 if(view==='tower'&&active)renderTower();
 if(view==='progression'&&active)renderProgression();
 if(view==='towerDeck'&&deckDraft)renderTowerDeck();
 if(view==='spellDraft'&&active)renderSpellDraft();
 if(view==='librarySelect')renderLibrarySelect();
 if(view==='library'&&active)renderLibrary();
 if(view==='libraryTester'&&libraryTestProfile)renderLibrary(libraryTestProfile,true);
 if(view==='online'&&active)renderOnline();
 if(view==='custom'&&active)renderCustom();
 if(view==='lobby')renderLobby();
}
const nameLists=[
 "Alden Althea Amara Ansel Arden Aster Audra Bastian Briar Calla Caspian Cedric Celia Cleo Dahlia Dorian Edric Elara Elian Elowen Emrys Esme Estel Evander Faye Felix Flora Galen Gideon Hazel Idris Iona Isolde Jasper Juniper Kellan Kestrel Liora Lucan Lyra Maelis Maren Milo Mira Nadia Nessa Nolan Nyra Orin Orla Perrin Petra Quill Rafe Rhea Rowan Sable Selene Silas Sorrel Sylvie Talia Tamsin Thane Torin Una Vesper Violet Wren Yara Zev Acacia Ada Aella Alaric Alina Anika Arlen Astor Aurelia Avra Blythe Brann Brisa Calder Carys Cato Cerys Corin Cosima Cyra Dalia Dara Darian Delia Eira Elise Ember Enid Eren Etta Fenna Finn Freya Griffin Harlan Haven Iden Ilara Imani Iris Iriska Jaina Jorah Jules Keira Kit Kora Laszlo Leona Lyle Malin Maris Merrin Minna Neri Niall Nova Odessa Oona Orion Oren Pasha Pippa Quinn Remy Riven Romy Saffron Seren Soren Tabin Tessa Thalia Tova Ursa Vanya Viola Wystan Xara Ysolde Zora",
 "Amber Ash Birch Bloom Bramble Bright Brook Cinder Coral Dawn Dew Dusk Elm Ember Fern Flint Fog Frost Gale Glimmer Glow Gold Grove Hail Hearth Holly Ivory Jade Lark Leaf Lumen Mist Moon Moss Night Oak Onyx Pearl Pine Rain Reed River Rune Sage Shade Silver Sky Snow Spark Star Stone Storm Sun Thorn Tide Vale Wave Wind Winter Acorn Alder Alpine Aspen Azure Badger Bay Beacon Berry Bronze Burrow Candle Cedar Chalk Cliff Cloud Clover Coal Copper Cove Crow Crystal Cypress Finch Fir Fox Fable Glade Granite Grey Hawthorn Heron Honey Ice Iris Lake Linden Lotus Maple Marsh Meadow Mirth Mulberry Oriel Orchid Otter Owl Pebble Quartz Raven Rook Rose Rowan Sable Sand Shell Slate Sleet Smoke Sorrel Spruce Squirrel Swan Swift Timber Umber Velvet Violet Wasp Wheat Willow Wolf Yarrow Yew",
 "bark beam bell bend blaze bloom brook chime crest dancer drift fall feather field fin flare flight forge frost glen glow grove guard harbor haven helm hill hollow keeper lace leaf light lock mantle mark mere mill path peak petal quill reach ridge rise root runner shade shard shine song spire spring step thorn thread tide trail vale veil walker ward watch weaver well whisper wing wood woven arch ash awn badge bank bloomlet bolt bone branch braid bridge brim brush bud burn cairn coast crown dale dapple dash dawn dells dome down draw dream fen flick flow flute foam gleam gold grace grain gull gust hearth horn isle lamp latch loom marsh mast mound nest nook oath plume pool rain reed rill roost rush scent scroll shell shore skein sky sleet smoke spirelet spray stone strand surf sweep talon tarn torch tuft valelet vane vault vine wake wane warp wisp wold wreathe"
].map(list=>list.split(' '));
const sortedNameLists=nameLists.map(list=>[...list].sort());
const nameLabels=['First name','Surname beginning','Surname ending'];
let nameParts=['','',''],originalDraftName='',deleteId=null;
function nameFields(){
 return `<div class="portal-actions">${btn('Randomize name','randomName','small subtle')}</div><div class="field-grid">${sortedNameLists.map((list,i)=>`<div class="field"><label for="namePart${i}">${nameLabels[i]}</label><div class="name-part-row"><select id="namePart${i}" data-name-part="${i}"><option value="">Choose ${nameLabels[i].toLowerCase()}</option>${list.map(name=>`<option value="${name}" ${name===nameParts[i]?'selected':''}>${name}</option>`).join('')}</select><button type="button" class="portal-btn name-refresh" data-random-name-part="${i}" aria-label="Randomize ${nameLabels[i].toLowerCase()}" title="Randomize ${nameLabels[i].toLowerCase()}"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/></svg></button></div></div>`).join('')}</div>`;
}
function loadNameParts(name){
 const [given,surname]=name.split(' ');
 const prefix=nameLists[1].find(part=>surname?.startsWith(part)&&nameLists[2].includes(surname.slice(part.length)));
 return prefix&&nameLists[0].includes(given)&&name===given+' '+surname?[given,prefix,surname.slice(prefix.length)]:['','',''];
}
function syncNamePreview(){
 draft.name=nameParts.every(Boolean)?nameParts[0]+' '+nameParts[1]+nameParts[2]:originalDraftName;
 const preview=el('previewName');if(preview)preview.textContent=nameParts.some(Boolean)&&!nameParts.every(Boolean)?'Your wizard':draft.name||'Your wizard';
}
function randomizeNamePart(i){
 if(!Number.isInteger(i)||i<0||i>=nameLists.length)return;
 const choices=nameLists[i].filter(part=>part!==nameParts[i]);if(!choices.length)return;
 nameParts[i]=choices[Math.floor(Math.random()*choices.length)];
 const select=el('namePart'+i);if(select)select.value=nameParts[i];
 syncNamePreview();
}
function requireName(){
 if(!draft.name||(nameParts.some(Boolean)&&!nameParts.every(Boolean)))throw Error('Choose all three name parts.');
}
function create(test=false,quizOnly=false,fullStoryTest=false){storyStage=test?'':'wake';storyTest=fullStoryTest;newWizardFlow=!test||quizOnly;resetMasteryFlow();onlineDraft=false;binderElement='';nameParts=['','',''];originalDraftName=test?'Test Wizard':'';draft={id:crypto.randomUUID(),name:'',level:test?B.MAX_LEVEL:1,masteries:['water','wind'],skills:{hp:0,mana:0,...Object.fromEntries(B.elements.map(e=>[e,0]))},...(!test?B.rogueStarter(cards,['water','wind']):{deck:B.progressionDeck(cards,['water','wind'],20)}),robeColor:B.colors[0],hatColor:B.colors[0],skinColor:B.skins[0]};step=0;if(test){draft.name='Test Wizard';const params=new URLSearchParams(location.search),hair=params.get('hair');if(['hood','top'].includes(params.get('hat')))draft.hat=params.get('hat');if(B.skins.includes(params.get('skin')))draft.skinColor=params.get('skin');if(Object.hasOwn(B.gear.bootColor.options,params.get('boots')))draft.bootColor=params.get('boots');if(['curlyMedium','curlyLong'].includes(hair))draft.headHair=hair;}if(quizOnly)step=1;screen(test?'wizardTester':'create');}
function selectOptions(values,value){return values.map(v=>`<option value="${v}" ${value===v?'selected':''}>${escape((window.WizardryPalettes?.robeColors?.[v]||window.WizardryPalettes?.skinColors?.[v]||v))}</option>`).join('');}
function gearField(key){const field=B.gear[key];return `<div class="field"><label for="gear-${key}">${field.label.toUpperCase()}</label><select id="gear-${key}" data-gear="${key}">${Object.entries(field.options).map(([value,label])=>`<option value="${value}" ${(draft[key]||"original")===value?"selected":""}>${label}</option>`).join("")}</select></div>`;}
function masteryChoiceUI(){
 const Q=window.WizardryMasteryQuiz,action=(label,key,value='',extra='')=>'<button type="button" class="portal-btn '+extra+'" data-wizard-mastery="'+key+'" data-value="'+value+'">'+label+'</button>';
 const grid=selected=>'<div class="mastery-grid">'+B.elements.map(e=>'<button type="button" class="mastery-tile '+(selected.includes(e)?'selected':'')+'" data-wizard-mastery="pick" data-value="'+e+'" aria-pressed="'+selected.includes(e)+'"><i>'+window.WIZARDRY_ELEMENT_TRACE_V45.svgFor(e)+'</i>'+title(e)+'<small>'+cards.filter(c=>c.school===e).length+' spells</small></button>').join('')+'</div>';
 const modeButtons='<div class="mastery-quiz-options">'+action('Take the Wizard Quiz','mode','quiz','primary')+action('Choose my own masteries','mode','manual')+'</div>';
 if(!masteryMode)return '<h2>Discover your elemental masteries</h2><p>Will you discover your affinity through the Wizard Quiz, or choose your elements yourself?</p>'+modeButtons;
 if(!masteryCount)return '<h2>Are you a Solo Elemental Mastery Wizard or Dual Elemental Mastery Wizard?</h2><p>Solo specializes in one element. Dual combines two elements in a single grimoire.</p><div class="mastery-quiz-options">'+action('Solo Elemental Mastery Wizard','count','1','primary')+action('Dual Elemental Mastery Wizard','count','2','primary')+'</div>'+action('Back','restart');
 if(masteryMode==='manual')return '<h2>Choose '+(masteryCount===1?'one element':'two elements')+'</h2><p>'+manualPick.length+' / '+masteryCount+' selected.</p>'+grid(manualPick)+'<div class="mastery-quiz-options">'+(manualPick.length===masteryCount?action(view==='wizardTester'?'Finish test':storyStage?'Confirm affinity':'Create wizard','finish','','primary'):'')+action('Change mastery type','restart')+'</div>';
 if(quizAnswers.length<quizSession.length){const i=quizAnswers.length,[question,options]=quizSession[i];return '<p class="portal-eyebrow">WIZARD QUIZ · QUESTION '+(i+1)+' / '+quizSession.length+'</p><div class="mastery-quiz-progress"><span style="width:'+i/quizSession.length*100+'%"></span></div><h2>'+question+'</h2><p>Choose the answer that feels most natural to you.</p><div class="mastery-quiz-options">'+options.map(([e,label],j)=>action(label,'answer',String(j))).join('')+'</div>'+action(i?'Previous question':'Change mastery type',i?'backQuestion':'restart');}
 const result=Q.resolve(quizAnswers,masteryCount,quizTies,quizSession);
 if(result.tied.length)return '<p class="portal-eyebrow">WIZARD QUIZ · TIEBREAKER</p><h2>Which approach feels more natural?</h2><p>Your affinities are tied. Choose the statement that best describes you.</p><div class="mastery-quiz-options">'+result.tied.map(e=>action(Q.descriptions[e],'tie',e)).join('')+'</div>'+action('Previous question','backQuestion');
 return '<p class="portal-eyebrow">YOUR ELEMENTAL AFFINITY</p><h2>'+result.selected.map(title).join(' + ')+'</h2><div class="mastery-quiz-result">'+result.selected.map(e=>'<article class="mastery-tile selected"><i>'+window.WIZARDRY_ELEMENT_TRACE_V45.svgFor(e)+'</i><strong>'+title(e)+'</strong><small>'+Q.descriptions[e]+'</small></article>').join('')+'</div><p>Your starter grimoire will be built around '+(masteryCount===1?'this mastery.':'these masteries.')+'</p><div class="mastery-quiz-options">'+action(view==='wizardTester'?'Finish test':storyStage?'Accept affinity':'Accept masteries & create wizard','finish','','primary')+action('Retake quiz','restart')+action('Choose manually instead','mode','manual')+'</div>';
}
function handleMasteryChoice(key,value){
 const Q=window.WizardryMasteryQuiz;
 if(key==='restart'){resetMasteryFlow();if(storyStage){storyStage='affinity';step=1;}render();return;}
 if(key==='mode'&&['manual','quiz'].includes(value)){resetMasteryFlow();masteryMode=value;render();return;}
 if(key==='count'&&masteryMode&&['1','2'].includes(value)){masteryCount=Number(value);manualPick=[];quizAnswers=[];quizTies=[];render();return;}
 if(key==='pick'&&masteryMode==='manual'&&B.elements.includes(value)){if(manualPick.includes(value))manualPick=manualPick.filter(e=>e!==value);else if(manualPick.length<masteryCount)manualPick.push(value);render();return;}
 if(key==='answer'&&masteryMode==='quiz'&&masteryCount&&quizAnswers.length<quizSession.length){const a=Number(value);if(Number.isInteger(a)&&quizSession[quizAnswers.length][1][a]){quizAnswers.push(a);quizTies=[];render();}return;}
 if(key==='backQuestion'&&masteryMode==='quiz'){quizAnswers.pop();quizTies=[];render();return;}
 if(key==='tie'&&masteryMode==='quiz'&&quizAnswers.length===quizSession.length&&Q.resolve(quizAnswers,masteryCount,quizTies,quizSession).tied.includes(value)){quizTies.push(value);render();return;}
 if(key==='finish'){
  let selected=manualPick;
  if(masteryMode==='quiz'){if(quizAnswers.length!==quizSession.length)return;const result=Q.resolve(quizAnswers,masteryCount,quizTies,quizSession);if(result.tied.length)return;selected=result.selected;}
  if(![1,2].includes(masteryCount)||selected.length!==masteryCount)return;
  requireName();draft.masteries=[...selected];for(const e of B.elements)if(!selected.includes(e))draft.skills[e]=0;
  if(draft.rogue)Object.assign(draft,B.rogueStarter(cards,selected));else draft.deck=B.progressionDeck(cards,selected,draft.level);
  if(storyStage){B.normalize(draft,cards,true);storyStage='help';render();return;}if(view==='wizardTester'){B.normalize(draft,cards,true);screen('tests');}else save();return;
 }
}

function storyAppearance(){return `<div class="field-grid"><div class="field"><label for="createRobe">ROBE COLOR</label><select id="createRobe">${Object.entries(B.clothingOptions).map(([value,name])=>`<option value="${value}" ${value===draft.robeColor?'selected':''}>${escape(name)}</option>`).join('')}</select></div>${gearField("robeTrim")}<div class="field"><label for="createHat">HAT COLOR</label><select id="createHat">${Object.entries(B.clothingOptions).map(([value,name])=>`<option value="${value}" ${value===draft.hatColor?'selected':''}>${escape(name)}</option>`).join('')}</select></div>${gearField("hatTrim")}<div class="field"><label for="createHeadHair">HEAD HAIR STYLE</label><select id="createHeadHair">${Object.entries({none:'No hair',medium:'Medium hair',long:'Long hair',curlyMedium:'Curly medium',curlyLong:'Curly long'}).map(([value,label])=>`<option value="${value}" ${value===(draft.headHair||'none')?'selected':''}>${label}</option>`).join('')}</select></div>${gearField("hairColor")}<div class="field"><label for="createFacialHair">FACIAL HAIR</label><select id="createFacialHair"><option value="original">Original</option><option value="none" ${draft.facialHair==='none'?'selected':''}>Clean-shaven</option></select></div>${gearField("beardColor")}<div class="field"><label for="createSkin">SKIN COLOR</label><select id="createSkin">${selectOptions(B.skins,draft.skinColor)}</select></div>${gearField("bootColor")}${gearField("staffSculpt")}${gearField("staffWood")}${gearField("crystalColor")}</div>`;}
function storyCreator(){
 const action=(label,key,cls='')=>'<button type="button" class="portal-btn '+cls+'" data-story="'+key+'">'+label+'</button>';
 const stage=storyStage,aff=draft.masteries.map(title),name=escape(draft.name||'Your wizard');
 let words='',content='',header='SANCTUARY LIBRARY';
 if(stage==='wake'){words='Take it easy, you’ve been injured most likely from the corrupted ones…';content='<p class="portal-note">Dai-diara found you unconscious just beyond the sanctuary gates and carried you into the library.</p>'+action('Continue','wakeNext','primary');}
 if(stage==='name'){words='I’m surprised that there are still wizards outside of this sanctuary… What’s your name?';content='<div class="portal-panel story-name-popup" role="group" aria-label="Choose your wizard name"><h2>Choose your name</h2>'+nameFields()+'<details class="story-appearance"><summary>Customize your wizard’s appearance</summary><div class="preview-choices"><fieldset class="hair-choices"><legend>Hat style</legend>'+Object.entries({hood:'Hood',top:'Top hat',pointed:'Pointed'}).map(([v,label])=>'<button type="button" class="portal-btn small" data-hat-style="'+v+'" aria-pressed="'+(v===(draft.hat||'pointed'))+'">'+label+'</button>').join('')+'</fieldset></div><canvas id="wizardPreview" width="360" height="340"></canvas><p id="previewName">'+name+'</p>'+storyAppearance()+'</details>'+action('Confirm name','nameNext','primary')+'</div>';}
 if(stage==='affinity'){words=draft.name+'… ah, a strong name. Do you know your Elemental Affinity?';content='<div class="mastery-quiz-options">'+action('Yes, I know it','manual','primary')+action('No','offer')+'</div>';}
 if(stage==='offer'){words='That’s okay, you can take our Wizards Affinity Test to find out.';content='<div class="mastery-quiz-options">'+action('Take the Wizards Affinity Test','quiz','primary')+action('No, I know it actually','manual')+'</div>';}
 if(stage==='mastery'){words=masteryMode==='quiz'?'Answer the questions as truthfully as you can. Your elemental affinity will reveal itself.':'Tell me which element or elements you have an affinity for.';content='<section class="portal-panel">'+masteryChoiceUI()+'</section>';}
 if(stage==='help'){words=(aff.length===1?'A Pure '+aff[0]+' Wizard':'A '+aff.join(' and ')+' Wizard')+', we could use your help if you’re up for it.';content=action('Yes','helpNext','primary');}
 if(stage==='quest'){header='CHAPTER I · LOST CONTACT';words='We’ve lost contact with the Lokin Sanctuary, I’m worried something may have happened. Once we get your Grimoire Situated and you patched up, do you think you could travel over and scout the area?';content=action('Yes','questNext','primary');}
 if(stage==='grimoire'){words='Let’s get your Grimoire situated. These are the spells you can use with your affinity.';const owned=[...new Set(draft.deck)].map(id=>cards.find(c=>c.id===id)).filter(Boolean);content='<section class="portal-panel"><h2>Your starter grimoire</h2><p>'+draft.deck.length+' / 24 spells · '+owned.length+' unique spells · '+(aff.length===1?'4':'3')+' copies each</p><div class="binder-grid">'+owned.map(card=>'<article class="binder-slot"><div class="binder-card school-'+card.school+'">'+binderFace(card,draft)+'</div><strong>×'+draft.deck.filter(id=>id===card.id).length+'</strong></article>').join('')+'</div><p class="portal-note">Your starter grimoire is read-only during this introduction.</p>'+action('Confirm grimoire','grimoireNext','primary')+'</section>';}
 if(stage==='gift'){words='Here, take these to start off. They should help you on your journey. Be careful out there.';content='<section class="portal-panel story-supplies"><h2>Starter supplies</h2><div class="story-supply-row"><span class="san-potion-art san-potion-health"></span><strong>2 × Minor Health Potion</strong></div><div class="story-supply-row"><span class="san-potion-art san-potion-mana"></span><strong>2 × Minor Mana Potion</strong></div><div class="story-supply-row"><span class="story-gold">◈</span><strong>150 gold coins</strong></div>'+action('Accept supplies & enter Sanctuary','finish','primary')+'</section>';}
 shell('<main class="san-preview san-dai-scene story-creation"><p class="san-kicker">'+header+'</p><div class="san-dai-dialogue"><img src="./assets/dai-diara-portrait.webp" alt="Dai-diara"><div class="san-dai-text"><h2>Dai-diara</h2><p class="san-dai-role">Leader of Lupen Sanctuary</p><p>“'+escape(words)+'”</p></div></div>'+content+'<div class="portal-actions">'+action('Cancel creation','cancel','subtle')+'</div></main>');
 if(stage==='name')animatePreview(draft);if(stage==='grimoire')requestAnimationFrame(()=>api.drawCardArts());
}
function storyAction(key){
 if(key==='cancel'){storyStage='';newWizardFlow=false;screen(storyTest?'tests':'home');return;}
 if(storyStage==='wake'&&key==='wakeNext')storyStage='name';
 else if(storyStage==='name'&&key==='nameNext'){readDraft();requireName();step=1;storyStage='affinity';}
 else if(storyStage==='affinity'&&key==='offer')storyStage='offer';
 else if(['affinity','offer'].includes(storyStage)&&['manual','quiz'].includes(key)){resetMasteryFlow();masteryMode=key;storyStage='mastery';}
 else if(storyStage==='help'&&key==='helpNext')storyStage='quest';
 else if(storyStage==='quest'&&key==='questNext')storyStage='grimoire';
 else if(storyStage==='grimoire'&&key==='grimoireNext')storyStage='gift';
 else if(storyStage==='gift'&&key==='finish'){
   const profile=B.normalize(draft,cards,true);if(profile.deck.length!==24)throw Error('Starter grimoire must contain 24 spells.');
   if(!storyTest){persistProfile(profile);onlineProfile=null;api.configureProfile(profile);}
   sanctuaryReturn=storyTest?'tests':'hub';sanctuaryPreview=window.WizardrySanctuary.open(localStorage,storyTest?'dai-diara-story-test':(account?.username||'guest'),profile,{cards,price:B.libraryPrice,face:card=>binderFace(card,sanctuaryPreview?.profile||profile)});
   window.WizardrySanctuary.grantStarter(sanctuaryPreview);sanctuaryPreview.fadeIn=true;if(storyTest)sanctuaryPreview.profile=null;storyStage='';newWizardFlow=false;screen('sanctuaryPreview');return;
 }else return;render();
}
function renderCreator(){
 if(storyStage){storyCreator();return;}
 const testing=view==='wizardTester';
 const stats=B.stats(draft),steps=newWizardFlow?['Appearance','Masteries']:['Appearance','Masteries','Skill points','Grimoire'];
 let content='';
 if(step===0)content=`<h2>Give your wizard an identity</h2><p>This name appears in online lobbies and battles.</p>${nameFields()}<div class="field-grid"><div class="field"><label for="createRobe">ROBE COLOR</label><select id="createRobe">${Object.entries(B.clothingOptions).map(([value,name])=>`<option value="${value}" ${value===draft.robeColor?'selected':''}>${escape(name)}</option>`).join('')}</select></div>${gearField("robeTrim")}<div class="field"><label for="createHat">HAT COLOR</label><select id="createHat">${Object.entries(B.clothingOptions).map(([value,name])=>`<option value="${value}" ${value===draft.hatColor?'selected':''}>${escape(name)}</option>`).join('')}</select></div>${gearField("hatTrim")}<div class="field"><label for="createHeadHair">HEAD HAIR STYLE</label><select id="createHeadHair">${Object.entries({none:'No hair',medium:'Medium hair',long:'Long hair',curlyMedium:'Curly medium',curlyLong:'Curly long'}).map(([value,label])=>`<option value="${value}" ${value===(draft.headHair||'none')?'selected':''}>${label}</option>`).join('')}</select></div>${gearField("hairColor")}<div class="field"><label for="createFacialHair">FACIAL HAIR</label><select id="createFacialHair"><option value="original">Original</option><option value="none" ${draft.facialHair==='none'?'selected':''}>Clean-shaven</option></select></div>${gearField("beardColor")}<div class="field"><label for="createSkin">SKIN COLOR</label><select id="createSkin">${selectOptions(B.skins,draft.skinColor)}</select></div>${gearField("bootColor")}${gearField("staffSculpt")}${gearField("staffWood")}${gearField("crystalColor")}</div>`;
 if(step===1&&newWizardFlow)content=masteryChoiceUI();
 if(step===1&&!newWizardFlow)content=`<h2>Choose your elemental masteries</h2><p>Choose one or two elements. Your grimoire can contain only those elements. Changing masteries resets your grimoire and refunds points from a removed element.</p><div class="mastery-grid">${B.elements.map(e=>`<button class="mastery-tile ${draft.masteries.includes(e)?'selected':''}" data-mastery="${e}" aria-pressed="${draft.masteries.includes(e)}"><i>${window.WIZARDRY_ELEMENT_TRACE_V45.svgFor(e)}</i>${title(e)}<small>${cards.filter(c=>c.school===e).length} spells</small></button>`).join('')}</div>`;
 if(step===2)content=`<h2>Shape your build</h2><p>${onlineDraft?'Allocate all 20 skill points before saving.':'Allocate up to '+B.baseline(draft.level).points+' skill points at level '+draft.level+'.'} Mastery boosts apply only to that element’s damaging spells.</p><div class="points-left">${stats.remaining} / ${B.baseline(draft.level).points} points remaining</div>${['hp','mana',...draft.masteries].map(k=>`<div class="skill-row"><div><strong>${k==='hp'?'HP':k==='mana'?'Mana':title(k)+' mastery'}</strong><small>${k==='hp'?'+100 HP per point':k==='mana'?'+1 mana per point':'+'+B.masteryPercentPerPoint+'% '+title(k)+' damage per point'}</small></div><div class="skill-controls"><button data-skill="${k}" data-delta="-1" aria-label="Remove ${k} point" ${!draft.skills[k]?'disabled':''}>−</button><b>${draft.skills[k]||0}</b><button data-skill="${k}" data-delta="1" aria-label="Add ${k} point" ${!stats.remaining?'disabled':''}>+</button></div></div>`).join('')}<div class="portal-actions">${btn('Reset points','resetPoints','small subtle')}</div>`;
 if(step===3)content=renderBinder(draft);
 shell(`<div class="portal-heading"><div><p class="portal-eyebrow">${testing?'UNSAVED TEST BUILD':onlineDraft?'ONLINE BUILD · LEVEL 21':'WIZARD BUILD · LEVEL '+draft.level}</p><h1>${testing?'Wizard Creation Tester':onlineDraft?'Prepare for Online Battles':'Build Your Wizard'}</h1></div>${btn('Cancel','cancelBuild','subtle')}</div><div class="create-grid"><aside class="portal-panel wizard-display" data-creation-step="${step}">${testing||step===0?`<div class="preview-choices"><fieldset class="hair-choices"><legend>Hat style</legend>${Object.entries({hood:'Hood',top:'Top hat',pointed:'Pointed'}).map(([value,label])=>`<button type="button" class="portal-btn small" data-hat-style="${value}" aria-pressed="${value===(draft.hat||'pointed')}">${label}</button>`).join('')}</fieldset></div>`:''}<canvas id="wizardPreview" width="360" height="340"></canvas>${testing?'<label class="field">Preview animation<select id="previewPose"><option value="idle">Idle</option><option value="cast">Cast</option><option value="defeat">Defeat</option></select></label>':''}<h2 id="previewName">${escape(draft.name||'Your wizard')}</h2><p class="portal-note">${newWizardFlow?'Elemental mastery not yet chosen':draft.masteries.map(title).join(' + ')||'Choose your mastery'}</p>${summary(draft)}<p class="portal-note">${newWizardFlow?'':draft.masteries.map(e=>`${title(e)} damage +${B.masteryBonusPercent(draft,e)}%`).join(' · ')}</p></aside><section class="portal-panel"><nav class="step-nav" aria-label="Wizard creation steps">${steps.map((s,i)=>`<button data-step="${i}" ${onlineDraft&&i===0?'disabled':''} class="${step===i?'active':''}">${i+1}. ${s}</button>`).join('')}</nav><div class="build-step">${content}</div><div class="create-bottom">${btn(step>(onlineDraft?1:0)?'Previous':'Cancel',step>(onlineDraft?1:0)?'previous':'cancelBuild','subtle')}${newWizardFlow&&step===1?'':btn(step===3?(testing?'Finish test':'Save wizard'):'Continue',step===3?(testing?'home':'save'):'next','primary')}</div></section></div>`);animatePreview(draft);
 if(step===3)requestAnimationFrame(()=>api.drawCardArts());
}
function binderFace(card,profile,expanded=false){
 const info=api.cardInfo(card);
 const target=card.target==='team'||card.target==='all_enemies'?'Multi-target':'Single target';
 const range=card.heal||!info.base?null:B.range(card,profile);
 const amount=card.heal?`${B.healing(card,profile).toLocaleString()} healing`:range?`${range.low.toLocaleString()}–${range.high.toLocaleString()} damage`:'';
 const effect=info.effect===info.target?'':info.effect;
 const name=expanded?`<h2 id="binderCardTitle">${escape(card.name)}</h2>`:`<strong>${escape(card.name)}</strong>`;
 return `<span class="binder-card-top"><span class="binder-rune" aria-hidden="true">${window.WIZARDRY_ELEMENT_TRACE_V45.svgFor(card.school)}</span><span>Tier ${card.tier} · ${card.cost} mana</span></span><span class="binder-art" data-binder-art data-card="${card.id}"><canvas class="spell-art-canvas" width="240" height="196" aria-hidden="true"></canvas></span>${name}<span class="binder-meta">${escape(info.accuracy)}</span><span class="binder-effect"><b>${amount?amount+' · ':''}${target}</b>${effect?`<span>${escape(effect)}</span>`:''}</span>`;
}
function renderBinder(profile){
 if(!B.elements.includes(binderElement))binderElement=profile.masteries[0]||B.elements[0];
 const mastered=profile.masteries.includes(binderElement);
 const tabs=[...profile.masteries,...B.elements.filter(e=>!profile.masteries.includes(e))].map(e=>`<button class="portal-btn small" type="button" data-binder-element="${e}" aria-pressed="${e===binderElement}">${title(e)}</button>`).join('');
 const ordered=B.orderedSpells(cards,binderElement).filter(c=>!profile.rogue||profile.rogue.owned[c.id]>0);
 const required=profile.rogue?24:B.deckSize(B.unlockedSpells(cards,profile.masteries,profile.level));
 const unlocks=new Map(B.unlockOrder(cards,binderElement).map((card,index)=>[card.id,B.unlockLevel(index,profile.masteries.length)]));
 // Stable sort keeps the existing mana order within each unlock group.
 ordered.sort((a,b)=>Number(unlocks.get(a.id)>profile.level)-Number(unlocks.get(b.id)>profile.level));
 const page=ordered.map(card=>{
   const unlock=unlocks.get(card.id),locked=!profile.rogue&&profile.level<unlock;
   const count=profile.deck.filter(id=>id===card.id).length;
   return `<article class="binder-slot"><button type="button" class="binder-card school-${card.school}" data-binder-card="${card.id}" aria-label="View ${escape(card.name)}">${binderFace(card,profile)}${locked?`<span class="binder-unlock">Unlocks at level ${unlock}</span>`:''}</button><div class="deck-counter"><button type="button" data-deck="${card.id}" data-delta="-1" aria-label="Remove ${escape(card.name)}" ${!count?'disabled':''}>−</button><b aria-label="${count} copies">${count}${profile.rogue?"/"+B.copyLimit(profile,card.id):""}</b><button type="button" data-deck="${card.id}" data-delta="1" aria-label="Add ${escape(card.name)}" ${!mastered||locked||count>=B.copyLimit(profile,card.id)||profile.deck.length>=required?'disabled':''}>+</button></div></article>`;
 }).join('');
 return `<div class="binder-head"><h2>Grimoire binder</h2><p aria-live="polite">${profile.deck.length} / ${required} cards · ${profile.rogue?"Owned copies only":B.MAX_COPIES+" copies maximum"}</p></div><nav class="binder-tabs" aria-label="Grimoire elements">${tabs}</nav><div class="binder-tools">${btn('Fill deck','allCards','small subtle')}${btn('Clear deck','clearDeck','small subtle')}</div>${mastered?'':'<p class="portal-note">Choose this element as a mastery to add its cards.</p>'}<div class="binder-grid">${page}</div>`;
}
const cardDialog=el('binderCardDetail');
function inspectBinderCard(id){
 const card=cards.find(c=>c.id===id);
 if(!card)return;
 const profile=view==='libraryTester'?libraryTestProfile:['progression','library','spellDraft'].includes(view)?active:view==='towerDeck'?deckDraft:draft;
 cardDialog.innerHTML=`<button type="button" class="portal-btn small" data-close-binder autofocus>Close</button><div class="binder-card school-${card.school}">${binderFace(card,profile,true)}</div>`;
 if(!cardDialog.open)cardDialog.showModal();
 requestAnimationFrame(()=>api.drawCardArts());
}
cardDialog.addEventListener('click',e=>{if(e.target===cardDialog||e.target.closest('[data-close-binder]'))cardDialog.close();});
function renderTowerDeck(){
 shell(`<section class="portal-panel tower-deck"><h1>Edit Deck</h1>${renderBinder(deckDraft)}<div class="portal-actions">${btn('Save deck','saveTowerDeck','primary')}${btn('Cancel','cancelTowerDeck','subtle')}</div></section>`);
 requestAnimationFrame(()=>api.drawCardArts());
}
function editTowerDeck(destination='progression'){
 if(submittingReady||session.lobby?.players.some(p=>p.peerId===session.peerId&&p.ready&&session.lobby.phase==='lobby'))return;
 deckReturn=destination;deckDraft=structuredClone(active);binderElement=active.masteries[0];screen('towerDeck');
}
function saveTowerDeck(){
 const profile=B.normalize({... (deckReturn==='libraryTester'?libraryTestProfile:active),deck:deckDraft.deck},cards,true);
 if(deckReturn==='libraryTester')libraryTestProfile=profile;else{persistProfile(profile);onlineProfile=null;}deckDraft=null;screen(deckReturn);
}
function openSpellDraft(destination){draftReturn=destination;offerChoices={};screen('spellDraft');}
function renderSpellDraft(){
 const pending=active.rogue?.pending;if(!pending){screen(draftReturn);return;}
 const groups=pending.groups;
 shell(`<section class="portal-panel tower-draft"><p class="portal-eyebrow">LEVEL ${pending.level} · TIER ${B.levelTier(pending.level)} · GRIMOIRE AWAKENS</p><h1>Your grimoire is writing new spells</h1><p>Choose one spell from each offered element. Each grants three copies. Your deck stays at 24 cards.</p>${groups.map(g=>`<h2>${title(g.school)}</h2><div class="binder-grid draft-options">${g.ids.map(id=>{const card=cards.find(c=>c.id===id);return `<button type="button" class="binder-card school-${card.school} ${offerChoices[g.school]===id?'draft-picked':''}" data-draft-card="${id}" aria-pressed="${offerChoices[g.school]===id}">${binderFace(card,active)}<span class="draft-pick-label">${offerChoices[g.school]===id?'Selected':'Choose spell'}</span></button>`;}).join('')}</div>`).join('')}<div class="portal-actions"><button class="portal-btn primary" data-action="claimDraft" ${groups.every(g=>g.ids.includes(offerChoices[g.school]))?'':'disabled'}>Claim spells & edit deck</button></div></section>`);requestAnimationFrame(()=>api.drawCardArts());
}
function grimoireDialog(){
 let d=el('liveGrimoireDialog');if(!d){d=document.createElement('dialog');d.id='liveGrimoireDialog';d.style.cssText='width:min(900px,94vw);max-height:88dvh;overflow:auto;background:#152332;color:#f4e5c5;border:1px solid #ac8c55;border-radius:14px;padding:18px;';document.body.append(d);}return d;
}
function showFieldGrimoire(){
 const pending=active?.rogue?.pending;if(!pending||townBattlePreview)return;
 const d=grimoireDialog(),choices={};d.oncancel=e=>e.preventDefault();
 const draw=()=>{d.innerHTML='<div style="text-align:center;animation:grimoireInk .65s ease-out"><span style="font-size:28px">✦</span><p>LEVEL '+pending.level+' · TIER '+B.levelTier(pending.level)+'</p><h1>Your grimoire is writing new spells</h1><p>Choose one spell per affinity. Three copies are added to your collection.</p></div>'+pending.groups.map(g=>'<h2>'+title(g.school)+'</h2><div class="binder-grid draft-options">'+g.ids.map(id=>{const card=cards.find(c=>c.id===id);return '<button class="binder-card school-'+card.school+' '+(choices[g.school]===id?'draft-picked':'')+'" data-live-choice="'+id+'" aria-pressed="'+(choices[g.school]===id)+'">'+binderFace(card,active)+'</button>'}).join('')+'</div>').join('')+'<p role="status" id="liveGrimoireError"></p><button class="portal-btn primary" id="liveGrimoireClaim" '+(pending.groups.every(g=>g.ids.includes(choices[g.school]))?'':'disabled')+'>Inscribe spells</button>';
 d.querySelectorAll('[data-live-choice]').forEach(btn=>btn.onclick=()=>{const card=cards.find(c=>c.id===btn.dataset.liveChoice);choices[card.school]=card.id;draw()});
 d.querySelector('#liveGrimoireClaim').onclick=()=>{try{persistProfile(B.normalize(B.chooseOffer(cards,active,choices),cards,true));api.configureProfile(active);if(active.rogue.pending)showFieldGrimoire();else{d.close();storyFrame()?.focus();}}catch(e){d.querySelector('#liveGrimoireError').textContent=e.message;}};
 requestAnimationFrame(()=>api.drawCardArts());};draw();if(!d.open)d.showModal();
}
const TRANSFER_FEE=50;
function liveLibraryBuyPrice(card){return 150+50*B.spellTier(cards,card)+25*card.cost;}
function liveLibrarySellPrice(card){return Math.max(1,Math.floor(liveLibraryBuyPrice(card)*.15));}
function liveCollectionDialog(mode){
 if(view!=='story3d'||townBattlePreview||!active?.rogue)return false;
 const d=grimoireDialog();d.oncancel=null;
 function paint(message=''){
  const ctx=inventoryContext();if(!ctx)return;
  const stock=window.WizardrySanctuary.libraryRotation(cards,Date.now(),active.level).stock,transfer=mode==='transfer',selling=mode==='sell',others=saved.filter(p=>p.id!==active.id);
  d.replaceChildren();const heading=document.createElement('h2');heading.textContent=transfer?'Dai-diara · Transfer spell cards':'Sanctuary Library';d.append(heading);if(!transfer){for(const [label,value] of [['Buy cards','library'],['Sell cards','sell']]){const tab=document.createElement('button');tab.className='portal-btn';tab.textContent=label;tab.disabled=mode===value;tab.onclick=()=>{mode=value;paint()};d.append(tab);}}
  const info=document.createElement('p');info.textContent=ctx.data.gold+' gold · '+(transfer?'Transfer fee: '+TRANSFER_FEE+' gold per card. Cards in your equipped grimoire cannot be transferred.':selling?'Dai-diara offers 15% of her asking price. Equipped copies cannot be sold.':'Rotating stock · Tiers I–'+['I','II','III','IV'][B.levelTier(active.level)-1]+' · All affinities. Owned cards can be equipped at any level if they match your affinity.');d.append(info);
  const list=document.createElement('div');list.style.cssText='display:grid;gap:10px';d.append(list);
  const available=(transfer||selling)?cards.filter(c=>(active.rogue.owned[c.id]||0)>active.deck.filter(id=>id===c.id).length):stock;
  if(!available.length)list.textContent='No cards available.';
  for(const card of available){
   const row=document.createElement('div');row.style.cssText='display:flex;gap:10px;align-items:center;flex-wrap:wrap;border-bottom:1px solid #665b4c;padding:8px 0';
   const label=document.createElement('span');label.style.flex='1 1 180px';label.textContent=card.name+' · Tier '+card.tier+' · '+title(card.school)+' · Owned '+(active.rogue.owned[card.id]||0);row.append(label);
   const select=document.createElement('select');if(transfer){for(const p of others){const o=document.createElement('option');o.value=p.id;o.textContent=p.name;select.append(o);}row.append(select);}
   const buy=document.createElement('button');buy.className='portal-btn';const cost=transfer?TRANSFER_FEE:selling?liveLibrarySellPrice(card):liveLibraryBuyPrice(card);buy.textContent=(transfer?'Transfer':selling?'Sell 1':'Buy 1')+' · '+cost+'g';buy.disabled=selling?false:ctx.data.gold<cost||(transfer?!others.length:(active.rogue.owned[card.id]||0)>=4);
   buy.onclick=()=>{try{
    const c=inventoryContext();if(!c||(!selling&&c.data.gold<cost))throw Error('Not enough gold.');
    let next,rows;
    if(transfer){const recipient=saved.find(p=>p.id===select.value&&p.id!==active.id);if(!recipient||(recipient.rogue.owned[card.id]||0)>=4)throw Error('Recipient already owns four copies or is unavailable.');
     if((active.rogue.owned[card.id]||0)<=active.deck.filter(id=>id===card.id).length)throw Error('Remove a copy from your grimoire first.');
     next=B.normalize({...active,rogue:{...active.rogue,owned:{...active.rogue.owned,[card.id]:active.rogue.owned[card.id]-1}}},cards,true);
     const target=B.normalize(B.grantSpell(cards,recipient,card.id),cards,true);
     rows=saved.map(p=>p.id===active.id?next:p.id===target.id?target:p);
    }else if(selling){if((active.rogue.owned[card.id]||0)<=active.deck.filter(id=>id===card.id).length)throw Error('Remove a copy from your grimoire first.');next=B.normalize({...active,rogue:{...active.rogue,owned:{...active.rogue.owned,[card.id]:active.rogue.owned[card.id]-1}}},cards,true);rows=saved.map(p=>p.id===active.id?next:p);}else{if(!window.WizardrySanctuary.libraryRotation(cards,Date.now(),active.level).stock.some(x=>x.id===card.id)||(active.rogue.owned[card.id]||0)>=4)throw Error('This card is not available.');
     next=B.normalize(B.grantSpell(cards,active,card.id),cards,true);rows=saved.map(p=>p.id===active.id?next:p);}
    const old=c.storage.getItem(c.key);c.storage.setItem(c.key,JSON.stringify(window.WizardrySanctuary.normalize({...c.data,gold:c.data.gold+(selling?cost:-cost)})));
    try{saveCollection(rows);}catch(e){if(old===null)c.storage.removeItem(c.key);else c.storage.setItem(c.key,old);throw e;}active=next;api.configureProfile(active);paint((transfer?'Transferred ':selling?'Sold ':'Purchased ')+card.name+'.');storyFrame()?.WizardryRefreshGold?.();
   }catch(e){paint(e.message);}};row.append(buy);list.append(row);
  }
  const msg=document.createElement('p');msg.setAttribute('role','status');msg.textContent=message;d.append(msg);const close=document.createElement('button');close.className='portal-btn';close.textContent='Close';close.onclick=()=>{d.close();storyFrame()?.focus()};d.append(close);
 }
 paint();if(!d.open)d.showModal();return true;
}
window.WizardryOpenSpellLibrary=()=>liveCollectionDialog('library');
window.WizardryOpenCardTransfer=()=>liveCollectionDialog('transfer');
function renderLibrarySelect(){
 const eligible=saved.filter(p=>p.towerCleared);
 shell(`<section class="portal-panel"><h1>Weilei’s Library of Spells</h1><p>Choose a wizard who has defeated Grelus.</p><div class="menu-stack">${eligible.map(p=>`<button class="portal-btn" data-library-wizard="${escape(p.id)}">${escape(p.name)} · ${p.rogue.gold} gold</button>`).join('')}${btn('Back','home','subtle')}</div></section>`);
}
function startLibraryTester(masteries=['water','wind']){
 let profile={id:'library-test-only',name:'Library Tester',level:1,masteries,skills:{},...B.rogueStarter(cards,masteries)};
 for(let floor=1;floor<=21;floor++){
  profile=B.awardFloor(cards,profile,floor,'library-test-floor-'+floor,()=>.5);
  if(profile.rogue.pending)profile=B.chooseOffer(cards,profile,Object.fromEntries(profile.rogue.pending.groups.map(g=>[g.school,g.ids[0]])));
 }
 libraryTestProfile=B.normalize(profile,cards,true);binderElement=masteries[0];screen('libraryTester');
}
function renderLibrary(profile=active,testing=false){
 if(!profile?.towerCleared){screen('hub');return;}
 if(!B.elements.includes(binderElement))binderElement=profile.masteries[0];
 const missing=B.orderedSpells(cards,binderElement).filter(c=>c.tier<=B.levelTier(profile.level)&&!profile.rogue.owned[c.id]);
 const tabs=B.elements.map(e=>`<button class="portal-btn small" data-binder-element="${e}" aria-pressed="${e===binderElement}">${title(e)}</button>`).join('');
 shell(`<section class="portal-panel library">${testing?`<div class="network-notice"><strong>Library Tester · temporary collection</strong><p>Test purchases and deck editing without changing your saved wizards.</p><div class="portal-actions">${btn("Reset test library","resetLibraryTester","small subtle")}</div><div class="binder-tabs" aria-label="Test masteries">${B.elements.map(e=>`<button class="portal-btn small" data-test-mastery="${e}" aria-pressed="${profile.masteries.includes(e)}">${title(e)}</button>`).join("")}</div><p class="portal-note">Select one or two masteries to simulate a cleared Tower run.</p></div>`:""}<div class="library-heading"><div class="library-portrait"><img src="./assets/weilei-library-portrait.webp?v=0.335.0" alt="Weilei wearing his spell-bound eyepatch"></div><div><p class="portal-eyebrow">CAGLIMOT TOWER · SPELL ARCHIVE</p><h1>Weilei’s Library of Spells</h1><strong class="library-gold">${profile.rogue.gold.toLocaleString()} gold</strong></div></div><nav class="binder-tabs" aria-label="Library elements">${tabs}</nav><p class="portal-note">Unowned spells from every affinity are sold. Each purchase grants three copies; only mastered affinities can be equipped.</p><div class="binder-grid">${missing.map(card=>`<article class="binder-slot"><button type="button" class="binder-card school-${card.school}" data-binder-card="${card.id}">${binderFace(card,profile)}</button><button class="portal-btn small" data-buy-spell="${card.id}" ${profile.rogue.gold<B.libraryPrice(card)?'disabled':''}>Buy ×3 · ${B.libraryPrice(card)} gold</button></article>`).join('')||'<p>No unowned spells in this element.</p>'}</div><div class="portal-actions">${btn('Edit deck','libraryDeck','primary')}${testing?btn('Back to Test Mode','tests','subtle'):btn('Back to Main Menu','home','subtle')}</div></section>`);requestAnimationFrame(()=>api.drawCardArts());
}
function animatePreview(p){cancelAnimationFrame(previewFrame);let last=0;function frame(now){const canvas=el('wizardPreview');if(!canvas)return;if(now-last>50){api.drawWizardPreview(canvas,p,el('previewPose')?.value);last=now;}previewFrame=requestAnimationFrame(frame);}previewFrame=requestAnimationFrame(frame);}
function readDraft(){if(el('createRobe')){draft.robeColor=el('createRobe').value;draft.hatColor=el('createHat').value;draft.headHair=el('createHeadHair').value;draft.facialHair=el('createFacialHair').value;draft.skinColor=el('createSkin').value;}}
function persistProfile(profile){
 const next=saved.some(p=>p.id===profile.id)?saved.map(p=>p.id===profile.id?profile:p):[...saved,profile];
 saveCollection(next);active=profile;if(storyParty&&profile.id===storyWizardId){storyParty.sentProfile=null;storyParty.profileRef=null;}
}
function openSanctuaryIntro(profile=null){sanctuaryReturn=profile?'hub':'tests';sanctuaryPreview=window.WizardrySanctuary.open(localStorage,profile?(account?.username||'guest'):'dai-diara-intro-test',profile,{cards,price:B.libraryPrice,face:card=>binderFace(card,sanctuaryPreview?.profile||{masteries:[],skills:{},level:1})});sanctuaryPreview.page='welcome';screen('sanctuaryPreview');}
function save(){
 readDraft();requireName();
 if(onlineDraft&&B.stats(draft).remaining)throw Error('Allocate all 20 skill points for your online build.');
 const profile=B.normalize(draft,cards,true);
 if(onlineDraft){onlineProfile=profile;onlineDraft=false;screen('online');if(pendingSocialInvite){const invite=pendingSocialInvite;pendingSocialInvite=null;void finishSocialJoin(invite);}return;}
 persistProfile(profile);onlineProfile=null;api.configureProfile(profile);if(newWizardFlow){newWizardFlow=false;openSanctuaryIntro(profile);return;}screen('hub');
}
function editProfile(profile){
 storyStage='';newWizardFlow=false;onlineDraft=false;binderElement='';draft=structuredClone(profile);originalDraftName=draft.name;nameParts=loadNameParts(draft.name);
 step=0;screen('create');
}
function ownBuildReady(){return active?.level===B.MAX_LEVEL&&B.stats(active).remaining===0;}
function openOnline(){
 if(!active)return;
 towerLobby=false;
 onlineProfile=active;
 screen('online');
}
function buildOnline(){
 storyStage='';newWizardFlow=false;onlineDraft=true;binderElement='';draft=structuredClone(active);draft.level=B.MAX_LEVEL;delete draft.rogue;draft.deck=B.progressionDeck(cards,draft.masteries,20,draft.deck);
 for(const key in draft.skills)draft.skills[key]=0;
 originalDraftName=draft.name;nameParts=loadNameParts(draft.name);step=1;screen('create');
}
function renderOnline(){
 shell(`<section class="portal-hero"><h1>Battlegrounds</h1><p>Level ${active.level} · ${escape(active.name)}</p><div class="menu-stack"><button class="portal-btn primary" data-action="casual" ${active.level===B.MAX_LEVEL&&account&&!expired?'':'disabled'}>${active.level<B.MAX_LEVEL?'🔒 Casual Matchmaking · Level 21 required':!account||expired?'🔒 Casual Matchmaking · Sign in required':'Casual Matchmaking'}</button>${btn('Custom PvP','custom')}<button class="portal-btn" disabled>Boss Raids · Coming Soon</button><button class="portal-btn" disabled>Dungeons · Coming Soon</button>${btn('Back','hub','subtle')}</div>${joinCode&&!incomingTower?btn('Join Invited Lobby','join'):''}</section>`);
}
function renderCustom(){
 shell(`<section class="portal-hero"><h1>Custom Battles</h1><p>Invite up to eight players at any wizard level and choose your teams. Level ${active.level} · ${escape(active.name)}</p><div class="portal-actions">${btn('Create Custom Lobby','host','primary')}${joinCode&&!incomingTower?btn('Join Invited Lobby','join'):''}</div><label class="field"><span>Lobby link or code</span><input id="joinInput" autocomplete="off"></label>${btn('Join Lobby','joinInput')}${btn('Back','onlineMenu','subtle')}</section>`);
}
const wizardFloor=B.rogueFloor;
const partyFloor=players=>Math.min(21,...players.filter(p=>!p.isCpu).map(p=>wizardFloor(p.profile)));
function renderTower(){
 if(active.rogue?.pending){openSpellDraft('tower');return;}
 shell(`<section class="portal-hero"><h1>Caglimot Tower</h1><p>Floor ${wizardFloor(active)} of 21${active.towerCleared?' · Tower cleared · Replay':''}</p><p class="library-gold">${active.rogue.gold.toLocaleString()} gold</p><p>Four corrupted guardians stand between you and Grelus, master of Death and Lightning.</p><p>${active.level<B.MAX_LEVEL?(active.xp||0).toLocaleString()+' / '+B.fieldXpToNext(active.level).toLocaleString()+' XP to next level · '+B.towerXpReward(wizardFloor(active))+' XP per qualifying victory':'Maximum level reached'}</p>${towerMessage?`<p class="network-notice">${escape(towerMessage)}</p>`:''}<div class="menu-stack">${btn('Fight Floor '+wizardFloor(active),'soloTower','primary')}${btn('Host Co-op Tower','hostTower')}${joinCode&&incomingTower?btn('Join Tower Invite','joinTowerInvite'):''}${btn('Back','hub','subtle')}</div><label class="field"><span>Tower lobby link or code</span><input id="towerJoin" autocomplete="off"></label>${btn('Join Co-op Tower','joinTowerInput')}</section>`);
}
function recordTowerResult(state){
 const tower=state.tower;
 if(!tower||!active||state.phase!=='finished'||state.winner!==0||active.lastTowerWin===tower.id)return;
 if(tower.online&&!state.units.some(u=>u.peerId===session.peerId&&u.team===0))return;

 const wasCleared=active.towerCleared;
 const eligible=wizardFloor(active)===tower.floor&&!active.towerCleared,oldLevel=active.level;
 try{let next=B.awardFloor(cards,active,tower.floor,tower.id);for(const u of state.units.filter(u=>u.team===1&&u.hp<=0)){const id=B.rollCardDrop(cards,next,u.level||tower.floor,!!u.bossId);if(id)next=B.grantSpell(cards,next,id);}persistProfile(B.normalize(next,cards,true));onlineProfile=null;
 towerMessage='Floor '+tower.floor+' victory · +'+B.goldReward(tower.floor)+' gold'+(eligible&&oldLevel<B.MAX_LEVEL?' · +'+B.towerXpReward(tower.floor)+' XP':'')+(active.level>oldLevel?' · Level '+active.level+' reached':eligible&&active.level<B.MAX_LEVEL?' · '+(active.xp||0)+' / '+B.fieldXpToNext(active.level)+' XP':'')+(!wasCleared&&active.towerCleared?' · Weilei’s Library is now open.':active.rogue.pending?' · Choose your new spells.':'');
 }catch(err){error(err.message);}
}

const resultsDialog=el('matchResults');
const versionPref='wizardry.hud.showVersion',runPref='wizardry.sanctuary.alwaysRun';
function syncFieldSettings(){let show=true,run=false;try{show=localStorage.getItem(versionPref)!=='false';run=localStorage.getItem(runPref)==='true'}catch{}el('fieldShowVersion').checked=show;el('fieldWorldVersion').hidden=!show;el('fieldAlwaysRun').checked=run}
el('fieldWorldGear').onclick=()=>{syncFieldSettings();if(!el('fieldWorldSettings').open)el('fieldWorldSettings').showModal()};
el('fieldSettingsResume').onclick=()=>el('fieldWorldSettings').close();
el('fieldShowVersion').onchange=()=>{const show=el('fieldShowVersion').checked;try{localStorage.setItem(versionPref,String(show));storyFrame()?.WizardryShowVersion?.(show)}catch{}el('fieldWorldVersion').hidden=!show};
el('fieldAlwaysRun').onchange=()=>{const run=el('fieldAlwaysRun').checked;try{localStorage.setItem(runPref,String(run));storyFrame()?.WizardrySetAlwaysRun?.(run)}catch{}};
el('fieldReturnMenu').onclick=()=>{if(!fieldEncounter||!confirm('Leave this encounter and return to the main menu?'))return;const fighter=api.getState()?.units.find(u=>u.team===0&&(fieldEncounter.partyId?u.peerId===window.WizardrySession?.peerId:u.index===0));if(fighter)window.WizardryStoreFieldVitals({hp:fighter.hp,mana:fighter.mana});if(fieldEncounter.partyId){window.WizardrySession=session;stopStoryParty()}fieldEncounter=null;api.clearFieldBattle();lastResult=null;el('fieldWorldSettings').close();screen('home')};

async function showMatchResults(combat){
 if(combat.phase!=='finished'||lastResult)return;
 el('battleLogPanel')?.close?.();
 lastResult=combat;
 if(combat.tower)recordTowerResult(combat);
 if(combat.fieldBattle&&fieldEncounter?.boss){
  if(fieldEncounter.partyId&&storyParty&&window.WizardrySession?.isHost){fieldEncounter.finishing=true;try{applyParty(await partyRequest('finish',{pos:storyPos(),state:api.onlineSnapshot(),acks:storyPartyAcks}));}catch(e){console.warn(e);}}
  // Boss epilogues run in the live world before rewards are staged.
 }else if(combat.fieldBattle&&fieldEncounter){if(fieldEncounter.partyId&&storyParty&&window.WizardrySession?.isHost){const entry=fieldEncounter;entry.finishing=true;void partyRequest('finish',{pos:storyPos(),state:api.onlineSnapshot(),acks:storyPartyAcks}).then(data=>applyParty(data)).catch(()=>{}).finally(()=>{if(fieldEncounter===entry)leaveMatch()});return;}leaveMatch();return;}
 const bossFight=combat.units.some(u=>u.team===1&&(!!u.bossId||u.yelvinBoss));
 if(!bossFight){
  resultsDialog.innerHTML='<h1 id="matchResultsTitle">'+(combat.winner==='draw'?'Draw':combat.winner===0?'Victory':'Defeat')+'</h1><button class="portal-btn primary" autofocus>Continue</button>';
  if(!resultsDialog.open)resultsDialog.showModal();return;
 }
 const columns=[['damage','Damage'],['healing','Healing'],['tanked','Damage Tanked'],['casts','Spells Cast'],['failed','Spells Failed'],['mana','Mana Used']];
 resultsDialog.innerHTML=`<h1 id="matchResultsTitle">${combat.winner==='draw'?'Draw':combat.winner===0?'Allies win':'Enemies win'}</h1><div class="match-table-scroll"><table><thead><tr><th scope="col">Wizard</th>${columns.map(([,label])=>`<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>${combat.units.map(u=>`<tr><th scope="row">${escape(u.name)}<small>${u.team?'Enemy':'Ally'}</small></th>${columns.map(([key])=>`<td>${(u.matchStats?.[key]||0).toLocaleString()}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="portal-note">Damage Tanked includes HP lost and damage stopped by the wizard’s defenses. Spells Cast counts successful spells only. Spells Failed counts fizzles and unavailable targets; skipped turns are not casts.</p><button class="portal-btn primary" autofocus>Continue</button>`;
 if(!resultsDialog.open)resultsDialog.showModal();
}
window.WizardryMatchResults={show:showMatchResults};
async function leaveMatch(){
 if(fieldEncounter?.epilogueRunning)return;
 bossEntering=null;el('fieldWorldSettings')?.close?.();resultsDialog.close();
 if(returnPartyId&&session.lobby?.kind==='match'&&lastResult?.phase==='finished'){void returnToParty();return;}
 if(session.roomId)closeSession();
 if(fieldEncounter&&townBattlePreview){
  const combat=api.getState(),win=lastResult?.phase==='finished'&&lastResult.winner===0,frame=el('story3dFrame');
  const fighter=combat?.units.find(u=>u.team===0&&u.index===0),keys=combat?.units.filter(u=>u.team===1).map(u=>u.fieldJoinKey).filter(Boolean)||[];
  previewVitals=null;let resumed=false;
  try{resumed=frame?.contentWindow?.WizardryResumeField?.(win,readWorldVitals(),keys,fighter?.index)===true}catch(e){console.warn('Preview return:',e)}
  fieldEncounter=null;lastResult=null;api.clearFieldBattle();
  if(resumed){view='story3d';document.body.dataset.portalView='story3d';document.body.dataset.screen='home';frame.contentWindow.focus();return;}
  screen('story3d');return;
 }
 if(fieldEncounter){
  const win=lastResult?.phase==='finished'&&lastResult.winner===0,key=worldLocationKey(account?.username||'guest',active.id);
  if(win&&!townBattlePreview)localStorage.setItem(key+'.'+fieldEncounter.rogue,String(Date.now()+60000));
  const frame=el('story3dFrame');let resumed=false;
   if(win&&['yelvin','fana'].includes(fieldEncounter.rogue)&&!fieldEncounter.epilogueShown){const entry=fieldEncounter;entry.epilogueRunning=true;entry.epilogueShown=true;try{document.body.dataset.portalView='story3d';document.body.dataset.screen='home';frame?.contentWindow?.focus();await frame?.contentWindow?.WizardryBossDefeat?.(entry.rogue);}catch(e){console.warn('Boss epilogue:',e);}finally{entry.epilogueRunning=false;}if(fieldEncounter!==entry)return;if(entry.rogue==='fana')window.WizardryFanaFavorAction?.('defeat');}
  const transport=window.WizardrySession,partyField=!!fieldEncounter.partyId,combat=api.getState();
  const fighter=combat?.units.find(u=>u.team===0&&(partyField?u.peerId===transport?.peerId:u.index===0));if(fighter)window.WizardryStoreFieldVitals({hp:fighter.hp,mana:fighter.mana});
  const rogueKeys=combat?.units.filter(u=>u.team===1).map(u=>u.fieldJoinKey).filter(Boolean)||[];
  if(!win||fighter?.hp<=0){window.WizardryShevaAction?.('reset');window.WizardryMerchantAction?.('reset');}let reward=null;if(win&&fighter&&!fieldEncounter.rewarded){fieldEncounter.rewarded=true;try{const defeated=combat.units.filter(u=>u.team===1&&u.hp<=0),total=defeated.reduce((r,u)=>{const gain=B.fieldReward(u.level,u.worldLook?.variant);return {xp:r.xp+gain.xp,gold:r.gold+gain.gold}},{xp:0,gold:0});total.xp=fieldEncounter.boss?400+75*(fieldEncounter.partySize-1):Math.min(150,total.xp);const oldLevel=active.level,prior=readWorldVitals(),next=B.awardFieldXp(cards,{...active,xp:active.xp??prior?.xp??0},total.xp);const drops=[];let awarded=next;const bossLoot=fieldEncounter.rogue==='yelvin'?B.rollYelvinLoot(cards,awarded):fieldEncounter.rogue==='halaGhoul'?B.rollHalaLoot(cards,awarded):null;
 if(bossLoot){total.gold=bossLoot.gold+(fieldEncounter.rogue==='yelvin'?350:0);stageBossDrops(bossLoot.loot,fieldEncounter.zone);}
 else {const ground=[];let reserved={...awarded,rogue:{...awarded.rogue,owned:{...awarded.rogue?.owned}}};for(const d of pendingBossDrops())if(d.kind==='card')reserved.rogue.owned[d.id]=(reserved.rogue.owned[d.id]||0)+d.qty;for(const u of defeated){const id=B.rollCardDrop(cards,reserved,u.level,!!u.bossId);if(id){const card=cards.find(c=>c.id===id),tier=B.spellTier(cards,card);ground.push({kind:'card',id,qty:1,rarity:['common','uncommon','rare','epic'][tier-1]||'common'});reserved.rogue.owned[id]=(reserved.rogue.owned[id]||0)+1;}}if(ground.length)stageBossDrops(ground,fieldEncounter.zone);}persistProfile(B.normalize(awarded,cards,true));onlineProfile=null;api.configureProfile(active);const c=inventoryContext();if(c)window.WizardrySanctuary.addWorldGold(c,total.gold);window.WizardryStoreFieldVitals({xp:active.xp,xpToNext:B.fieldXpToNext(active.level),hp:Math.min(B.stats(active).hp,(prior?.hp??fighter.hp)+Math.max(0,B.stats(active).hp-(prior?.maxHp??fighter.maxHp))),mana:Math.min(B.stats(active).mana,(prior?.mana??fighter.mana)+Math.max(0,B.stats(active).mana-(prior?.maxMana??fighter.maxMana)))});reward={...total,level:active.level,levels:active.level-oldLevel,drops};}catch(e){console.warn('Field reward:',e)}}
  if(win&&fighter){const q=questProgress();if(fieldEncounter.rogue==='yelvin'&&q.stage===0)saveQuest({...q,stage:1,arrived:true,cathedral:true,target:invasionTargets[Math.max(0,Math.min(3,(fieldEncounter.partySize||1)-1))],kills:[]});else if(fieldEncounter.zone==='sanctuary'&&q.stage===2){const kills=[...new Set([...q.kills,...rogueKeys.filter(k=>/^invasion(?:[0-9]|1[0-5])$/.test(k))])];saveQuest({...q,kills,stage:kills.length>=q.target?3:2});}}bossEntering=null;if(storyParty)storyParty.readyBoss=null;
  if(partyField){window.WizardrySession=session;if(lastResult?.phase!=='finished')stopStoryParty();}
  try{resumed=frame?.contentWindow?.WizardryResumeField?.(win,readWorldVitals(),rogueKeys,fighter?.index)===true}catch(e){console.warn('Field return fallback:',e)}
  fieldEncounter=null;api.clearFieldBattle();
  if(resumed){lastResult=null;view='story3d';document.body.dataset.portalView='story3d';document.body.dataset.screen='home';try{frame.contentWindow.focus();if(reward)frame.contentWindow.WizardryShowFieldReward?.(reward);frame.contentWindow.WizardryAfterBossDefeat?.()}catch{}if(storyParty)void pollStoryParty();if(active?.rogue?.pending)showFieldGrimoire();return;}
  if(!win){const loc=stored(key,null);if(loc?.inside==='forest'||loc?.inside==='lokinRoad')localStorage.setItem(key,JSON.stringify({...loc,...(loc.inside==='lokinRoad'?{x:26.5,z:-2.45,yaw:-Math.PI/2,lokinLayout:2}:{x:0,z:-19,yaw:0})}))}
  launch3DStory(true);if(active?.rogue?.pending)showFieldGrimoire();return;
 }
 if(lastResult?.sanctuaryBattle&&sanctuaryPreview){if(sanctuaryEncounter){sanctuaryEncounter=false;window.WizardrySanctuary.act(sanctuaryPreview,lastResult.phase==='finished'&&lastResult.winner===0?'resumeTravel':'travelLost');}else sanctuaryPreview.page='battles';screen('sanctuaryPreview');return;}
 screen(lastResult?.tower?'tower':lastResult?.mode==='tester'?'tests':active?'hub':'home');
}
resultsDialog.addEventListener('cancel',e=>e.preventDefault());
resultsDialog.addEventListener('click',e=>{
 if(!e.target.closest('button'))return;
 resultsDialog.close();
 if(lastResult?.tower){
  if(active?.rogue?.pending){openSpellDraft('progression');}
  else if(lastResult.winner===0&&lastResult.tower.floor===21&&active.towerCleared){if(session.roomId)closeSession();screen('home');}
  else screen('progression');
 }else leaveMatch();
});
function renderProgression(){
 const {tower,winner}=lastResult;
 const coOp=tower.online;
 const party=coOp?session.lobby?.players||[]:[];
 const ready=party.find(p=>p.peerId===session.peerId)?.ready;
 const waiting=coOp&&session.lobby?.phase!=='lobby';
 const cleared=winner===0&&tower.floor===21;
 const floor=coOp?(party.length?partyFloor(party):tower.floor):wizardFloor(active);
 const newCards=[],rewards='';
 const stats=B.stats(active),completed=winner===0&&tower.floor===21?21:wizardFloor(active)-1;
 const entries=[['hp','HP',stats.hp],['mana','Mana',stats.mana],...active.masteries.map(e=>[e,title(e),B.masteryBonusPercent(active,e)+'%'])];
 const canEdit=!ready&&!submittingReady;
 const status=winner===0?towerMessage:winner==='draw'?'Floor ended in a draw.':'Floor attempt ended in defeat.';
 shell(`<section class="portal-panel tower-progress">${rewards}<h1>Tower progression</h1><p>${escape(active.name)} · Level ${active.level}</p><label for="towerProgress">${completed} / 21 floors cleared</label><progress id="towerProgress" max="21" value="${completed}"></progress>${status?`<p class="network-notice">${escape(status)}</p>`:''}<h2>Stats & Masteries</h2><p>${stats.remaining} skill point${stats.remaining===1?'':'s'} available</p>${entries.map(([key,label,value])=>`<div class="skill-row"><span>${label} · ${value} · ${active.skills[key]||0}/20 SP</span><div class="skill-controls">${canEdit&&(active.skills[key]||0)>0?`<button class="portal-btn small" data-progress-skill="${key}" data-delta="-1" aria-label="Remove skill point from ${label}">−</button>`:''}${stats.remaining&&canEdit&&(active.skills[key]||0)<20?`<button class="portal-btn small" data-progress-skill="${key}" data-delta="1" aria-label="Add skill point to ${label}">+</button>`:''}</div></div>`).join('')}${canEdit&&entries.some(([key])=>active.skills[key]>0)?btn('Reset skill points','resetProgressPoints','small subtle'):''}${coOp?`<h2>Party readiness</h2>${party.map(p=>`<div class="skill-row"><span>${escape(p.profile.name)}</span><span>${!waiting&&p.ready?'Ready':'Waiting'}</span></div>`).join('')}`:''}<div class="portal-actions"><button class="portal-btn primary" data-action="nextFloor" ${waiting||ready||submittingReady||active.rogue?.pending?'disabled':''}>${cleared?'Finish':ready?'Waiting for party':'Next'}</button>${btn('Leave Tower','leaveProgress','subtle')}</div>${!ready&&!submittingReady?btn('Edit Deck','editTowerDeck','subtle'):''}${cleared?'':`<p class="portal-note">${winner===0?'Next encounter':'Retry'} · Floor ${floor}</p>`}</section>`);
 if(newCards.length)requestAnimationFrame(()=>api.drawCardArts());
}
function changeProgressPoints(key,delta){
 if(view!=='progression'||!active||submittingReady)return;
 if(lastResult?.tower.online&&session.lobby?.players.some(p=>p.peerId===session.peerId&&p.ready)&&session.lobby.phase==='lobby')return;
 const skills={...active.skills};
 if(key===null){for(const stat in skills)skills[stat]=0;}
 else {
   if(!['hp','mana',...active.masteries].includes(key)||![1,-1].includes(delta))return;
   const value=(skills[key]||0)+delta;
   if(value<0||value>20||(delta>0&&!B.stats(active).remaining))return;
   skills[key]=value;
 }
 persistProfile(B.normalize({...active,skills},cards,true));onlineProfile=null;render();
}
async function nextFloor(){
 if(!lastResult?.tower.online){
   if(active.rogue?.pending){openSpellDraft('progression');}else if(lastResult?.winner===0&&lastResult.tower.floor===21){screen('home');}else startSoloTower();
   return;
 }
 if(submittingReady||session.lobby?.phase!=='lobby')return;
 if(active.rogue?.pending){openSpellDraft(lastResult?.tower?'progression':'tower');return;}if(lastResult?.winner===0&&lastResult.tower.floor===21){closeSession();screen('home');return;}
 submittingReady=true;render();
 try{await command('ready',{ready:true,towerSkills:active.skills,towerDeck:active.deck,towerRogue:active.rogue});}
 finally{submittingReady=false;if(view==='progression')render();}
}
function startSoloTower(){
 if(active.rogue?.pending){openSpellDraft(lastResult?.tower?'progression':'tower');return;}
 towerLobby=false;towerMessage='';
 api.startTower([{profile:active}],wizardFloor(active));showBattle();
}
function showBattle(){
 syncFieldSettings();lastResult=null;view='battle';resultsDialog.close();
 document.body.dataset.screen='battle';
 el('battleHome').textContent=api.getState().tower?'Return to Tower':fieldEncounter?'Return to Road':api.getState().sanctuaryBattle?'Return to Sanctuary':'Home';
 cancelAnimationFrame(previewFrame);requestAnimationFrame(()=>api.drawCardArts());
}
function startBattle(size){towerLobby=false;api.configureProfile(active);api.startPractice(size);showBattle();}
function startCardTester(size=1){towerLobby=false;api.startCardTester(size);showBattle();}
// Shared lobby transport. Only the host can publish combat state.
const ENDPOINT='https://vocaddalptoghysgdkvh.supabase.co/functions/v1/wizardry-lobby';
const session=window.WizardrySession={active:false,isHost:false,peerId:null,lobby:null,roomId:null,token:null,version:-1,
 plan(p){const u=api.getState().units.find(u=>u.peerId===this.peerId);if(!u||api.getState().phase!=='planning'||this.pendingPlan)return false;if(!p.cancel&&u.discardedRound===p.round)p={...p,discardId:u.discardedCard};p={...p,requestId:p.round+':'+(++planSerial)};if(this.isHost){const ok=api.submitRemotePlan(this.peerId,p);void syncRoom();return ok;}this.pendingPlan=p;api.previewPendingPlan(p);const g=generation;command('plan',{plan:p,version:this.version}).catch(e=>{if(g===generation&&this.pendingPlan?.requestId===p.requestId){this.pendingPlan=null;api.rejectPendingPlan(p);error(e.message);}});return true;}};
let broadcastTimer=null,battleTimer=null,busy=false,lastState='',lastLobby='',acks=[],generation=0,failures=0,planSerial=0,lastClock=performance.now();
let returnPartyId=null,matchSwitching=false,startingMatch=false,matchmakingBusy=false,lastMatchCheck=0;
const randomToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
async function request(action,payload={},serializedState=''){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);try{let body=JSON.stringify({action,roomId:session.roomId,token:session.token,payload});if(serializedState)body=body.slice(0,-2)+',"state":'+serializedState+'}}';const r=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body,signal:controller.signal});const data=await r.json();if(!r.ok)throw Error(data.error||'Lobby request failed.');return data;}finally{clearTimeout(timer);}}
function closeSession(){const old={roomId:session.roomId,token:session.token};returnPartyId=null;matchSwitching=false;startingMatch=false;lastMatchCheck=0;generation++;clearInterval(broadcastTimer);clearInterval(battleTimer);session.active=false;session.lobby=null;session.peerId=null;session.isHost=false;session.roomId=null;session.token=null;session.version=-1;session.pendingPlan=null;busy=false;lastState='';lastLobby='';acks=[];
 if(old.roomId&&old.token)fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'leave',...old,payload:{}}),keepalive:true}).catch(()=>{});
}
function acceptRoom(data){if(session.roomId&&data.roomId!==session.roomId)return;if(data.roomId===session.roomId&&data.version<session.version)return;session.roomId=data.roomId;session.peerId=data.peerId;session.isHost=data.isHost;session.version=data.version;
 const signature=JSON.stringify(data.lobby);session.lobby=data.lobby;towerLobby=data.lobby.tower===true;
 if(data.lobby.kind==='party'&&data.lobby.matchmaking?.status==='matched'&&data.lobby.matchmaking.matchRoom){void enterMatchedRoom(data.lobby.matchmaking.matchRoom);return;}

 if(data.lobby.phase==='closed'){if(returnPartyId&&session.lobby?.kind==='match'){void returnToParty();return;}closeSession();screen(towerLobby?'tower':'online');error('The host closed this lobby.');return;}
 if(!session.isHost&&data.lobby.phase==='battle'&&data.state){
   session.active=true;api.receiveSnapshot(data.state);
   if(data.state.phase==='finished'){showMatchResults(data.state);}
   else if(document.body.dataset.screen!=='battle'||lastResult)showBattle();
 }
 if(towerLobby&&session.active&&data.lobby.phase==='lobby'&&data.state?.phase==='finished')showMatchResults(data.state);
 if(session.isHost&&session.active){const ids=new Set(data.lobby.players.map(p=>p.peerId));for(const u of api.getState().units)if(u.isHuman&&!ids.has(u.peerId)){u.isHuman=false;u.peerId=null;}const pending=Object.entries(data.pending||{}).sort((a,b)=>Number(!!b[1].cancel)-Number(!!a[1].cancel));for(const [peerId,plan] of pending){api.submitRemotePlan(peerId,plan,true);acks.push({peerId,round:plan.round,requestId:plan.requestId});}api.autoFill(0);api.autoFill(1);api.runResolution();if(pending.length)api.refreshUI();}
 if(session.active&&data.lobby.phase==='lobby'){
   if(towerLobby){
     const profile=data.lobby.players.find(p=>p.peerId===session.peerId)?.profile;
     if(profile?.lastTowerWin&&active?.lastTowerWin!==profile.lastTowerWin){
       try{if(data.state?.tower&&data.state.phase==='finished')recordTowerResult(data.state);else if(profile.rogue)persistProfile(B.normalize({...active,...profile},cards,true));onlineProfile=null;}catch(err){error(err.message);}
     }
   }
   session.active=false;if(!towerLobby||!lastResult)screen('lobby');
 }
 if(signature!==lastLobby&&!session.active){
   lastLobby=signature;if(view==='lobby'||view==='progression')render();
 }
 if(view==='progression'&&lastResult?.tower.online&&data.lobby.phase==='lobby'&&session.isHost&&
   data.lobby.players.every(p=>p.ready)&&!(lastResult?.tower.floor===21&&lastResult.winner===0))void startTowerLobby();
 if(data.lobby.kind==='match'&&data.lobby.phase==='lobby'&&session.isHost&&!startingMatch&&!session.active){void startOnline();}
}
async function command(action,payload={}){const g=generation,data=await request(action,payload);if(g===generation)acceptRoom(data);return data;}
async function syncRoom(){if(busy||matchSwitching||startingMatch||!session.token||!session.roomId)return;busy=true;const g=generation;try{let action='poll',payload={version:session.version},sendState='';if(session.isHost){action='sync';const serialized=session.active?JSON.stringify(api.onlineSnapshot()):'';if(serialized&&serialized!==lastState){sendState=serialized;lastState=serialized;}payload.ack=acks.splice(0);}if(session.lobby?.kind==='party'&&['queued','found'].includes(session.lobby.matchmaking?.status)&&Date.now()-lastMatchCheck>=1000){payload.matchmaking='status';lastMatchCheck=Date.now();}
 const data=await request(action,payload,sendState);if(g===generation){failures=0;acceptRoom(data);
 if(session.isHost&&session.active&&api.getState().tower?.online&&api.getState().phase==='finished'){
   const result=await request('towerNext');if(g===generation)acceptRoom(result);
 }}}catch(e){if(g===generation){lastState='';if(++failures===3)error('Connection interrupted. Reconnecting to the lobby…');if(/closed|expired|not a member|host disconnected/i.test(e.message)){if(returnPartyId&&session.lobby?.kind==='match'){void returnToParty();return;}closeSession();screen(towerLobby?'tower':'online');error(e.message);}}}finally{if(g===generation)busy=false;}}
function startPolling(){clearInterval(broadcastTimer);clearInterval(battleTimer);lastClock=performance.now();session.clockAt=lastClock;broadcastTimer=setInterval(syncRoom,400);battleTimer=setInterval(()=>{const now=performance.now();if(session.active&&session.isHost)api.advanceBackground(now-lastClock);lastClock=now;session.clockAt=now;},40);}
async function host(tower=false,casual=false){if(tower&&active?.rogue?.pending){openSpellDraft('tower');return;}const profile=active;if(!profile)return;if(casual){if(profile.level!==B.MAX_LEVEL||!account||expired)throw Error('Casual requires a saved level-21 wizard and a signed-in account.');if(!await flushCloud())throw Error('Sync your wizard before matchmaking.');}towerLobby=tower;closeSession();session.token=randomToken();screen('lobby');error('Opening your lobby…');try{const data=await request('create',{profile,tower,casual,...(casual?{accountToken:account.token}:{})});acceptRoom(data);render();startPolling();}catch(e){closeSession();screen(towerLobby?'tower':'online');error(e.message);}}
async function join(code,tower=false){if(tower&&active?.rogue?.pending){openSpellDraft('tower');return;}const profile=active;if(!profile)return;if(!tower&&account&&!expired&&account.dirty&&!await flushCloud())throw Error('Sync your wizard before joining.');towerLobby=tower;let id=String(code||'').trim();try{if(id.includes('://'))id=new URL(id).searchParams.get('lobby')||'';}catch{}if(!/^[a-f0-9-]{36}$/i.test(id)){error('Paste a valid lobby invitation link or code.');return;}closeSession();session.token=randomToken();session.roomId=id;screen('lobby');error('Joining lobby…');try{const data=await request('join',{profile,tower,...(!tower&&account&&!expired?{accountToken:account.token}:{})});acceptRoom(data);render();startPolling();return true;}catch(e){closeSession();screen(towerLobby?'tower':'online');error(e.message);return false;}}
function hostSeat(peerId,team,slot){command('seat',{team,slot}).catch(e=>error(e.message));}
function renderLobby(){if(towerLobby&&session.lobby){renderTowerLobby();return;}if(session.lobby?.kind==='party'){renderParty();return;}if(session.lobby?.kind==='match'){renderMatchedLobby();return;}const l=session.lobby;if(!l){shell(`<h1>Connecting to the colosseum…</h1>${btn('Back','hub')}`);return;}const mine=l.players.find(p=>p.peerId===session.peerId),link=new URL('arena.html',location.href);link.searchParams.set('lobby',l.hostId);link.searchParams.set('v','0.135.0');const ready=l.players.every(p=>p.isCpu||p.ready)&&[0,1].every(t=>l.players.some(p=>p.team===t));
 shell(`<div class="portal-heading"><div><p class="portal-eyebrow">CUSTOM BATTLE · ${l.players.filter(p=>!p.isCpu).length} PLAYERS · ${l.players.filter(p=>p.isCpu).length} CPUs</p><h1>Custom Battles</h1></div>${btn('Leave lobby','leave','subtle')}</div><div class="network-notice">Choose your team and seat, then ready up. The host can add randomized CPUs to any open seat. Both teams need at least one wizard. Empty seats stay empty. The host must keep the match open.</div><div class="share-link"><input id="lobbyLink" readonly value="${escape(link.href)}" aria-label="Lobby invitation link">${btn('Copy invite link','copy')}</div>${session.isHost?`<label class="field"><span>SEATS PER TEAM</span><select id="lobbySize">${[1,2,3,4].map(n=>`<option value="${n}" ${n===l.size?'selected':''}>${n} per team</option>`).join('')}</select></label>`:`<p>Up to ${l.size} per team</p>`}<div class="lobby-grid">${[0,1].map(team=>`<div class="portal-panel lobby-team"><h2>Team ${team?'Moon':'Sun'}</h2>${Array.from({length:l.size},(_,slot)=>{const p=l.players.find(p=>p.team===team&&p.slot===slot);return `<div class="lobby-seat ${p?.ready?'ready':''}"><div><strong>${p?escape(p.profile.name):'Open seat '+(slot+1)}</strong><small>${p?p.profile.masteries.map(title).join(' + ')+' · '+(p.isCpu?'CPU':p.ready?'Ready':'Not ready'):'Empty'}</small></div><div class="seat-actions">${p?.peerId===session.peerId?'<span>You</span>':p?.isCpu?(session.isHost?`<button class="portal-btn small" data-remove-cpu="${team},${slot}">Remove CPU</button>`:''):!p?`<button class="portal-btn small" data-seat="${team},${slot}">Sit here</button>${session.isHost?`<button class="portal-btn small" data-add-cpu="${team},${slot}">Add CPU</button>`:''}`:''}</div></div>`;}).join('')}</div>`).join('')}</div><div class="portal-actions">${btn(mine?.ready?'Not ready':'Ready','ready',mine?.ready?'':'primary')}${session.isHost?`<button class="portal-btn primary" data-action="startOnline" ${!ready?'disabled':''}>Start match</button>`:''}</div>`);}
function renderParty(){
 const l=session.lobby,m=l.matchmaking||{status:'idle'},mine=l.players.find(p=>p.peerId===session.peerId),idle=m.status==='idle',full=l.players.length===l.size&&l.players.every(p=>p.ready&&!p.isCpu);
 const link=new URL('arena.html',location.href);link.searchParams.set('lobby',l.hostId);
 const status=m.status==='queued'?'Searching for another complete '+l.size+'-player party…':m.status==='found'?'Match found! '+m.accepted+' / '+m.total+' accepted. Everyone has 30 seconds to accept.':m.status==='matched'?'Entering the arena…':'Invite friends, select your format and ready up.';
 const controls=m.status==='found'?`<div class="portal-actions">${m.myAccepted?'<span>Accepted · waiting for others</span>':btn('Accept Match','matchAccept','primary')}${btn('Decline','matchDecline')}</div>`:m.status==='queued'?(session.isHost?btn('Cancel Search','matchCancel'):'<p>Waiting for the party leader or an opponent…</p>'):idle?`<div class="portal-actions">${btn(mine?.ready?'Not Ready':'Ready','ready',mine?.ready?'':'primary')}${session.isHost?`<button class="portal-btn primary" data-action="matchQueue" ${full?'':'disabled'}>Find Match</button>`:''}</div>`:'';
 shell(`<div class="portal-heading"><div><p class="portal-eyebrow">CASUAL MATCHMAKING · ${l.size}v${l.size}</p><h1>Your Party · ${l.players.length}/${l.size}</h1></div>${btn('Leave Party','leave','subtle')}</div><div class="network-notice" role="status">${status}</div>${session.isHost&&idle?`<label class="field"><span>Battle Format</span><select id="lobbySize">${[1,2,3,4].map(n=>`<option value="${n}" ${n===l.size?'selected':''}>${n}v${n}</option>`).join('')}</select></label>`:''}${idle&&session.isHost?`<div class="share-link"><input id="lobbyLink" readonly value="${escape(link.href)}" aria-label="Party invitation link">${btn('Copy invite link','copy')}</div>${account?'<button class="portal-btn" data-friends-open>Invite Friends</button>':''}`:''}<div class="portal-panel lobby-team">${Array.from({length:l.size},(_,slot)=>{const p=l.players.find(p=>p.slot===slot);return `<div class="lobby-seat ${p?.ready?'ready':''}"><div><strong>${p?escape(p.profile.name):'Open seat '+(slot+1)}</strong><small>${p?(p.peerId===l.players[0]?.peerId?'Leader · ':'')+(p.ready?'Ready':'Not ready'):'Invite a friend'}</small></div><span>${p?.peerId===session.peerId?'You':''}</span></div>`}).join('')}</div>${controls}`);
}
function renderMatchedLobby(){const l=session.lobby;shell(`<section class="portal-hero"><h1>Match found · ${l.size}v${l.size}</h1><p>Both parties accepted. Preparing the arena…</p>${btn('Leave Match','leave','subtle')}<div class="lobby-grid">${[0,1].map(team=>`<div class="portal-panel"><h2>Team ${team?'Moon':'Sun'}</h2>${l.players.filter(p=>p.team===team).map(p=>`<p>${escape(p.profile.name)}</p>`).join('')}</div>`).join('')}</div></section>`);}
async function matchAction(action){
 if(matchmakingBusy||matchSwitching||session.lobby?.kind!=='party')return;
 matchmakingBusy=true;try{await command('poll',{version:session.version,matchmaking:action,proposalId:session.lobby.matchmaking?.proposalId});}finally{matchmakingBusy=false;}
}
async function enterMatchedRoom(id){
 if(matchSwitching||session.lobby?.kind!=='party'||!id)return;
 matchSwitching=true;const original=session.roomId;returnPartyId=original;
 generation++;busy=false;session.active=false;session.roomId=id;session.version=-1;session.pendingPlan=null;lastState='';lastLobby='';acks=[];
 const g=generation;
 try{const data=await request('poll',{version:-1});if(g!==generation)return;acceptRoom(data);if(!session.active)screen('lobby');}
 catch(e){if(g===generation){session.roomId=original;session.version=-1;returnPartyId=null;error(e.message);}}
 finally{if(g===generation)matchSwitching=false;}
}
async function returnToParty(){
 if(matchSwitching||!returnPartyId)return;
 matchSwitching=true;const matchId=session.roomId,original=returnPartyId,g=++generation;
 // Publish the final state before moving the host away from the battle.
 try{
  if(session.isHost&&api.getState().phase==='finished'){try{await request('sync',{state:api.onlineSnapshot(),ack:[]});}catch(e){if(!/closed|expired|not a member|host disconnected/i.test(e.message))throw e;}}
  session.roomId=original;const data=await request('poll',{version:-1,matchmaking:'return'});
  if(g!==generation)return;
  session.active=false;session.version=-1;session.pendingPlan=null;lastState='';lastLobby='';acks=[];lastResult=null;returnPartyId=null;lastMatchCheck=0;acceptRoom(data);screen('lobby');
 }catch(e){if(g===generation){session.roomId=matchId;error(e.message);if(lastResult&&!resultsDialog.open)resultsDialog.showModal();}}
 finally{if(g===generation){busy=false;matchSwitching=false;}}
}
function renderTowerLobby(){
 const l=session.lobby,mine=l.players.find(p=>p.peerId===session.peerId),floor=partyFloor(l.players);
 const link=new URL('arena.html',location.href);
 link.searchParams.set('lobby',l.hostId);link.searchParams.set('tower','1');
 shell(`<div class="portal-heading"><h1>Caglimot Tower · Floor ${floor}</h1>${btn('Leave Lobby','leave','subtle')}</div><div class="portal-panel"><p>All players fight together on the lowest-level wizard’s floor. A win grants XP to wizards whose current floor matches the fight. Earn enough XP to unlock the next level and floor.</p><div class="share-link"><input id="lobbyLink" readonly value="${escape(link.href)}" aria-label="Lobby invitation link">${btn('Copy invite link','copy')}</div>${l.players.map(p=>`<p>${escape(p.profile.name)} · Level ${p.profile.level} · ${p.ready?'Ready':'Not ready'}</p>`).join('')}<div class="portal-actions">${btn(mine?.ready?'Not ready':'Ready','ready','primary')}${session.isHost?`<button class="portal-btn" data-action="startTowerLobby" ${l.players.every(p=>p.ready)?'':'disabled'}>Fight Floor ${floor}</button>`:''}</div></div>`);
}
async function startTowerLobby(){
 const l=session.lobby;
 if(!session.isHost||startingFloor||l?.phase!=='lobby'||!l.players.every(p=>p.ready))return;
 startingFloor=true;
 try{
   towerMessage='';api.startTower(l.players,partyFloor(l.players),true);
   const combat=api.getState();await command('towerStart',{state:combat});
   session.active=true;lastState=JSON.stringify(combat);showBattle();
 }catch(err){error(err.message);}finally{startingFloor=false;}
}
async function startOnline(){const l=session.lobby;if(startingMatch||session.active||!session.isHost||!l?.players.every(p=>p.isCpu||p.ready)||![0,1].every(t=>l.players.some(p=>p.team===t)))return;startingMatch=true;try{session.active=true;api.startLobby(l.players,l.size);const state=api.getState();await command('start',{state});lastState=JSON.stringify(state);showBattle();}catch(e){session.active=false;error(e.message);}finally{startingMatch=false;}}
portal.addEventListener('change',async e=>{if(e.target.dataset.namePart!==undefined){
 nameParts[Number(e.target.dataset.namePart)]=e.target.value;
 syncNamePreview();
 return;
 }if(e.target.dataset.gear&&Object.hasOwn(B.gear,e.target.dataset.gear))draft[e.target.dataset.gear]=e.target.value;if(['createRobe','createHat','createSkin','createFacialHair','createHeadHair'].includes(e.target.id)){readDraft();}if(e.target.id==='lobbySize'&&session.isHost){const size=Number(e.target.value);if(session.lobby.players.some(p=>p.slot>=size)){error('Move players out of the higher seats before reducing match size.');e.target.value=session.lobby.size;return;}try{await command('size',{size});}catch(e){error(e.message);}}});
portal.addEventListener('submit',async e=>{
 if(e.target.id!=='cloudForm')return;e.preventDefault();if(busyAccount)return;
 const form=e.target,mode=view==='signup'?'signup':'login',fields=new FormData(form),username=String(fields.get('username')||''),password=String(fields.get('password')||'');
 if(mode==='signup'&&password!==fields.get('confirm')){error('Passwords do not match.');return;}
 if(new TextEncoder().encode(password).length>72){error('Password is too long.');return;}
 const submit=form.querySelector('button[type="submit"]');submit.disabled=true;
 try{await accountLogin(mode,username,password);}catch(err){error(err.message);}finally{submit.disabled=false;}
});
portal.addEventListener('click',async e=>{if(busyAccount)return;const button=e.target.closest('button');if(!button||button.disabled)return;try{
 if(button.dataset.randomNamePart!==undefined){if((view==='create'||view==='wizardTester')&&step===0)randomizeNamePart(Number(button.dataset.randomNamePart));return;}
 if(button.dataset.binderElement){binderElement=button.dataset.binderElement;render();portal.querySelector(`[data-binder-element="${binderElement}"]`)?.focus();return;}
 if(button.dataset.binderCard){inspectBinderCard(button.dataset.binderCard);return;}
 if(button.dataset.draftCard&&view==='spellDraft'){const card=cards.find(c=>c.id===button.dataset.draftCard);if(card){offerChoices[card.school]=card.id;render();}return;}
 if(button.dataset.libraryWizard){active=saved.find(p=>p.id===button.dataset.libraryWizard&&p.towerCleared);if(active){binderElement=active.masteries[0];screen('library');}return;}
 if(button.dataset.testMastery&&view==='libraryTester'){const e=button.dataset.testMastery,m=[...libraryTestProfile.masteries];if(!B.elements.includes(e))return;if(m.includes(e)){if(m.length===1)return;m.splice(m.indexOf(e),1);}else if(m.length<2)m.push(e);else{m.shift();m.push(e);}startLibraryTester(m);return;}
 if(button.dataset.buySpell&&['library','libraryTester'].includes(view)){const testing=view==='libraryTester',profile=testing?libraryTestProfile:active;const next=B.normalize(B.buySpell(cards,profile,button.dataset.buySpell),cards,true);if(testing)libraryTestProfile=next;else persistProfile(next);render();return;}
 if(button.dataset.progressSkill){changeProgressPoints(button.dataset.progressSkill,Number(button.dataset.delta));return;}
 if(button.dataset.action==='resetProgressPoints'){changeProgressPoints(null);return;}
 if(button.dataset.hatStyle){draft.hat=button.dataset.hatStyle;for(const choice of portal.querySelectorAll('[data-hat-style]'))choice.setAttribute('aria-pressed',String(choice===button));return;}
 if(button.dataset.story&&storyStage&&view==='create'){storyAction(button.dataset.story);return;}
 if(button.dataset.wizardMastery&&newWizardFlow&&step===1&&['create','wizardTester'].includes(view)){handleMasteryChoice(button.dataset.wizardMastery,button.dataset.value||'');return;}
 if(button.dataset.step!==undefined){readDraft();const next=Number(button.dataset.step);if(onlineDraft&&next===0)return;if(newWizardFlow){if(![0,1].includes(next))return;if(next===1)requireName();}step=next;render();return;}
 if(button.dataset.mastery){if(draft.rogue&&(draft.level>1||draft.towerCleared)){error('Masteries cannot change after a Tower run begins.');return;}const key=button.dataset.mastery;if(draft.masteries.includes(key)){draft.masteries=draft.masteries.filter(x=>x!==key);draft.skills[key]=0;draft.deck=draft.deck.filter(id=>cards.find(c=>c.id===id)?.school!==key);}else if(draft.masteries.length<2){draft.masteries.push(key);}else{error('Up to two mastery elements are allowed. Remove one before choosing another.');return;}if(draft.rogue)Object.assign(draft,B.rogueStarter(cards,draft.masteries));else draft.deck=B.progressionDeck(cards,draft.masteries,draft.level);render();return;}
 if(button.dataset.skill){const key=button.dataset.skill,delta=Number(button.dataset.delta);if(delta<0&&draft.skills[key]>0||delta>0&&B.stats(draft).remaining>0)draft.skills[key]+=delta;render();return;}
 if(button.dataset.deck){
   const profile=view==='towerDeck'?deckDraft:draft;
   const id=button.dataset.deck,delta=Number(button.dataset.delta);
   if(delta<0){const at=profile.deck.indexOf(id);if(at>=0)profile.deck.splice(at,1);}
   else {
     const available=B.availableSpells(cards,profile);
     if(profile.deck.length<(profile.rogue?24:B.deckSize(available))&&profile.deck.filter(x=>x===id).length<B.copyLimit(profile,id)&&available.some(c=>c.id===id))profile.deck.push(id);
   }
   render();portal.querySelector(`[data-deck="${id}"][data-delta="${delta}"]:not([disabled])`)?.focus({preventScroll:true});return;
 }
 if(button.dataset.deleteWizard){deleteId=button.dataset.deleteWizard;render();return;}
 if(button.hasAttribute('data-cancel-delete')){deleteId=null;render();return;}
 if(button.dataset.confirmWizard&&button.dataset.confirmWizard===deleteId){
   const next=saved.filter(p=>p.id!==deleteId);
   saveCollection(next);
   if(active?.id===deleteId)active=null;
   deleteId=null;render();return;
 }
 if(button.dataset.load){onlineProfile=null;towerMessage='';active=saved.find(p=>p.id===button.dataset.load);api.configureProfile(active);if(joinCode)screen('hub');else loadWorld();return;}
 if(button.dataset.edit){editProfile(saved.find(p=>p.id===button.dataset.edit));return;}
 if(button.dataset.practice){startBattle(Number(button.dataset.practice));return;}
 if(button.dataset.addCpu||button.dataset.removeCpu){const add=!!button.dataset.addCpu,[team,slot]=(button.dataset.addCpu||button.dataset.removeCpu).split(',').map(Number);await command(add?'cpuAdd':'cpuRemove',{team,slot,...(add?{profile:B.cpu(cards,team*4+slot)}:{})});return;}
 if(button.dataset.seat){const [team,slot]=button.dataset.seat.split(',').map(Number);hostSeat(session.peerId,team,slot);return;}
 const action=button.dataset.action;
 if(action==='sanctuaryIntroTester'){create(false,false,true);return;}
 if(action==='sanctuaryPreview'){
 sanctuaryReturn=view==='hub'&&active?'hub':'tests';
 sanctuaryPreview=window.WizardrySanctuary.open(localStorage,account?.username||'guest',sanctuaryReturn==='hub'?active:null,{cards,price:B.libraryPrice,face:card=>binderFace(card,sanctuaryPreview?.profile||{masteries:[],skills:{},level:1})});screen('sanctuaryPreview');return;
 }
 if(view==='sanctuaryPreview'&&sanctuaryPreview&&button.dataset.sanctuary){
 if(button.dataset.sanctuary==='exit'){if(sanctuaryPreview.worldTravel){returnToWorld();return}sanctuaryPreview=null;screen(sanctuaryReturn);return;}
 if(button.dataset.sanctuary==='existingTower'){if(active&&sanctuaryPreview.profile)screen('tower');return;}
 if(button.dataset.sanctuary==='travelFight'){if(!active||!sanctuaryPreview.profile||!sanctuaryPreview.travel?.paused)return;sanctuaryEncounter=true;towerLobby=false;api.configureProfile(active);api.startSanctuaryBattle(1,sanctuaryPreview.travel.enemy||'corruptedWizard',sanctuaryPreview.travel.affinity||null);showBattle();return;}
 if(button.dataset.sanctuary==='sanctuaryFight'){if(!active||!sanctuaryPreview.profile)return;const size=Number(button.dataset.value);if(![1,2,3,4].includes(size))return;towerLobby=false;api.configureProfile(active);api.startSanctuaryBattle(size);showBattle();return;}
 if(['existingOnline','existingCustom'].includes(button.dataset.sanctuary)){if(!active||!sanctuaryPreview.profile)return;const custom=button.dataset.sanctuary==='existingCustom';openOnline();if(custom)screen('custom');return;}
 window.WizardrySanctuary.act(sanctuaryPreview,button.dataset.sanctuary,button.dataset.value);if(sanctuaryPreview.worldTravel&&sanctuaryPreview.page==='hub'){returnToWorld();return}render();return;
 }
 if(action==='cloudAccount'){screen('account');return;}
 if(action==='cloudLogin'){screen('login');return;}
 if(action==='cloudSignup'){screen('signup');return;}
 if(action==='cloudLogout'){await signOutAccount();return;}
 if(action==='cloudImport'){importGuest();return;}
 if(action==='cloudRetry'){if(account.dirty)await flushCloud();else{try{const d=await cloudRequest('get',{token:account.token});adoptCloud(d,account.token);render();}catch(e){if(e.status===401){expired=true;cloudStatus('Session expired · sign in again');render();}else error(e.message);}}return;}
 if(action==='cloudUseRemote'||action==='cloudUseLocal'){resolveCloud(action==='cloudUseLocal');return;}
 if(action==='editTowerDeck'){editTowerDeck();return;}
 if(action==='libraryTester'){startLibraryTester();return;}
 if(action==='resetLibraryTester'){startLibraryTester(libraryTestProfile.masteries);return;}
 if(action==='libraryDeck'){if(view==='libraryTester'){deckReturn='libraryTester';deckDraft=structuredClone(libraryTestProfile);binderElement=deckDraft.masteries[0];screen('towerDeck');}else editTowerDeck('library');return;}
 if(action==='librarySelect'){screen('librarySelect');return;}
 if(action==='library'){binderElement=active.masteries[0];screen('library');return;}
 if(action==='claimDraft'){persistProfile(B.normalize(B.chooseOffer(cards,active,offerChoices),cards,true));offerChoices={};if(active.rogue.pending){render();return;}editTowerDeck(draftReturn);return;}
 if(action==='saveTowerDeck'){saveTowerDeck();return;}
 if(action==='cancelTowerDeck'){deckDraft=null;screen(deckReturn);return;}
 if(view==='towerDeck'&&action==='allCards'){deckDraft.deck=B.fillOwned(cards,deckDraft);render();return;}
 if(view==='towerDeck'&&action==='clearDeck'){deckDraft.deck=[];render();return;}
 if(action==='nextFloor'){await nextFloor();return;}
 if(action==='leaveProgress'){leaveMatch();return;}
 if(action==='randomName'){
   nameLists.forEach((_,i)=>randomizeNamePart(i));
   return;
 }
 if(action==='cardTester')startCardTester();else if(action==='wizardTester')create(true);else if(action==='wizardQuizTester')create(true,true);else if(action==='create')launch3DStory();else if(action==='resume3d')loadWorld();else if(action==='edit'){editProfile(active);}else if(action==='next'){readDraft();if(step===0)requireName();if(step===1&&!draft.masteries.length)throw Error('Choose one or two masteries.');step=Math.min(newWizardFlow?1:3,step+1);render();}else if(action==='previous'){readDraft();step=Math.max(0,step-1);render();}else if(action==='save')save();else if(action==='resetPoints'){for(const k in draft.skills)draft.skills[k]=0;render();}else if(action==='allCards'){draft.deck=B.fillOwned(cards,draft);render();}else if(action==='clearDeck'){draft.deck=[];render();}else if(action==='cancelBuild'){pendingSocialInvite=null;const back=onlineDraft?'online':view==='wizardTester'?'tests':active?'hub':'home';onlineDraft=false;if(back==='online'&&!onlineProfile){screen('hub');}else screen(back);}
 else if(action==='online')openOnline();
 else if(action==='onlineMenu')screen('online');
 else if(action==='custom')screen('custom');
 else if(action==='casual')await host(false,true);
 else if(action==='matchQueue')await matchAction('queue');
 else if(action==='matchCancel')await matchAction('cancel');
 else if(action==='matchAccept')await matchAction('accept');
 else if(action==='matchDecline')await matchAction('decline');
 else if(action==='buildOnline')buildOnline();
 else if(action==='useOwn'&&ownBuildReady()){onlineProfile=active;screen('online');}
 else if(action==='invited'){if(incomingTower)await join(joinCode,true);else openOnline();}
 else if(action==='soloTower')startSoloTower();
 else if(action==='hostTower')await host(true);
 else if(action==='joinTowerInput')await join(el('towerJoin').value,true);
 else if(action==='joinTowerInvite')await join(joinCode,true);
 else if(action==='startTowerLobby')await startTowerLobby();
 else if(action==='host')await host();else if(action==='join')await join(joinCode);else if(action==='joinInput')await join(el('joinInput').value);else if(action==='leave'){closeSession();screen(towerLobby?'tower':'online');}else if(action==='ready'){const p=session.lobby.players.find(p=>p.peerId===session.peerId);await command('ready',{ready:!p.ready});}else if(action==='copy'){const input=el('lobbyLink');try{await navigator.clipboard.writeText(input.value);button.textContent='Copied';}catch{input.focus();input.select();error('Select and copy the invitation link.');}}else if(action==='startOnline')await startOnline();else if(['home','load','hub','tests','cpu','tower'].includes(action))screen(action);
 }catch(err){error(err.message);}});
document.getElementById('battleHome').onclick=()=>{
 const combat=api.getState();
 if(combat.phase==='finished'){showMatchResults(combat);return;}
 lastResult=combat;leaveMatch();
};
document.getElementById('battleFullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{}};
// Keep practice reset tied to the saved build, never the retired duel.
document.getElementById('testerSize').onchange=e=>{
 const state=api.getState(),size=Number(e.target.value);
 if(state.mode==='tester'&&state.phase==='planning'&&[1,2,3,4].includes(size)&&size!==state.size)startCardTester(size);
};
document.getElementById('testerMinionPreview').onclick=()=>{if(api.previewTesterMinion())el('testerTools').open=false;};
for(const [button,mode] of [['Ray','ray'],['Barrier','barrier'],['Growth','growth'],['Reset','reset']])document.getElementById('testerYelvin'+button).onclick=()=>{if(api.previewYelvinMechanic(mode))el('testerTools').open=false;};
document.getElementById('testerDefeatPreview').onclick=()=>{if(api.previewTesterDefeat())el('testerTools').open=false;};
document.getElementById('testerOpponentMode').onchange=e=>api.switchTesterOpponentMode(e.target.value);
document.getElementById('testerTarget').onchange=e=>api.switchTesterTarget(e.target.value);
document.getElementById('resetTester').onclick=()=>startCardTester(api.getState().size);
document.getElementById('resetButton').onclick=()=>{if(!session.active){if(api.getState().mode==='tester')startCardTester(api.getState().size);else if(api.getState().tower)screen('tower');else if(fieldEncounter){api.startFieldBattle(fieldEncounter);showBattle();}else if(api.getState().sanctuaryBattle){api.startSanctuaryBattle(api.getState().size,api.getState().travelEnemy,api.getState().travelAffinity);showBattle();}else startBattle(api.getState().size);}};
if(typeof window.addEventListener==='function'){
 document.addEventListener('click',e=>{
  const opener=e.target.closest('[data-friends-open]');if(opener){if(el('fieldWorldSettings')?.open)el('fieldWorldSettings').close();void openFriends();return;}
  const button=e.target.closest('[data-social-action]');if(button&&!button.disabled)void onSocialAction(button);
 });
 el('friendsClose').addEventListener('click',()=>socialDialog().close());
 socialDialog().addEventListener('close',()=>{if(view==='story3d')storyFrame()?.focus();});
 el('friendsAddForm').addEventListener('submit',async e=>{
  e.preventDefault();if(socialBusy)return;socialBusy=true;const input=el('friendsUsername'),button=el('friendsAddButton');button.disabled=true;
  try{await socialRequest('request',{username:input.value.trim()});input.value='';socialError('Friend request sent.');await pollSocial(true);}
  catch(err){socialError(err.message);}finally{button.disabled=false;socialBusy=false;}
 });
 setInterval(()=>{if(account&&!expired){void pollSocial();if(socialDialog()?.open)void pollOpenParties();}},5000);
}
window.addEventListener?.('online',()=>{if(account?.dirty)void flushCloud();if(account)void pollSocial(true);});
 document.addEventListener?.('visibilitychange',()=>{if(document.visibilityState==='visible'&&account?.dirty)void flushCloud();});
 if(new URLSearchParams(location.search).get('tester')==='lokin-town'){launchTownBattlePreview();}
 else if(new URLSearchParams(location.search).get('tester')==='yelvin'){startCardTester();api.switchTesterTarget('yelvin');el('testerTools').open=true;}
 else if(new URLSearchParams(location.search).get('tester')==='3d-battle'){startCardTester();api.switchTesterTarget('wizard3d');}
 else if(stored(ACCOUNT_KEY,null)?.token)void restoreAccount();
 else if(new URLSearchParams(location.search).get('tester')==='wizard')create(true);
 else screen('home');
})();
