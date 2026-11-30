import './builds.js';
import cards from './cards.json' with {type:'json'};
const allowed=['https://wafflinyo.github.io'];
const zones=['sanctuary','forest','shop','library','libraryBasement','lokinRoad','lokinTown','chapel','chapelBasement','chapelBoss'];
function pos(p:any){if(!p||!zones.includes(p.zone)||![p.x,p.z,p.yaw].every(Number.isFinite)||Math.abs(p.x)>(p.zone==='forest'?40:32)||Math.abs(p.z)>(p.zone==='lokinTown'?40:32))throw Error('Invalid world position');return {zone:p.zone,x:p.x,z:p.z,yaw:p.yaw,walking:p.walking===true,running:p.running===true,cutscene:p.cutscene===true,hp:Number.isFinite(p.hp)?Math.max(0,Math.min(100000,Math.floor(p.hp))):null,mana:Number.isFinite(p.mana)?Math.max(0,Math.min(10000,Math.floor(p.mana))):null};}
function look(v:any){const o:Record<string,string>={};for(const k of ['robe','trim','crystal','boots','staffColor','sculptColor','skin','hairColor','beardColor'])if(/^#[a-f0-9]{6}$/i.test(v?.[k]||''))o[k]=v[k];for(const [k,a] of Object.entries({hairStyle:['None','Short','Medium','Long','CurlyMedium','CurlyLong'],beardStyle:['None','Short','Long','Full','Goatee'],hatStyle:['None','Pointed','Hood','Top'],staffSculpt:['none','spiral','rings','vcut','circle','dots','xcut']}))if(a.includes(v?.[k]))o[k]=v[k];return o;}
Deno.serve(async(req:Request)=>{
 const origin=req.headers.get('origin')||'',accepted=allowed.includes(origin)||/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin);
 const cors={'Access-Control-Allow-Origin':accepted?origin:allowed[0],'Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Vary':'Origin'};
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 try{
 if(req.method!=='POST')throw Error('POST required');
 const raw=await req.text();if(raw.length>160000)throw Error('Request too large');const b=JSON.parse(raw);
 if(!/^[a-f0-9]{64}$/.test(b.token||''))throw Error('Invalid session');
 if(!['create','join','joinfriend','discover','privacy','tick','start','joinbattle','plan','sync','finish','leave','bossvote','bossreply'].includes(b.action))throw Error('Invalid action');
 if(!['create','discover'].includes(b.action)&&!/^[a-f0-9-]{36}$/i.test(b.room||''))throw Error('Invalid party code');
 const x=b.payload||{},p:any={};
 if(x.pos)p.pos=pos(x.pos);if(['create','privacy'].includes(b.action))p.open=x.open===true;
 if(['create','join','joinfriend'].includes(b.action)){if(!x.profile||x.profile.deck?.length!==24)throw Error('Saved wizard required');const B=(globalThis as any).WizardryBuilds;const w=B.normalize(x.profile,cards,true);p.profile=w;p.look=look(x.look);if(!p.pos)throw Error('Position required');}
 if(b.action==='start'){if(!p.pos||!['forest','lokinRoad','lokinTown','chapel'].includes(p.pos.zone)||!/^(rogue[0-2]|corrupt(?:[0-9]|1[0-2])|shadowling[0-3])$/.test(x.rogue)||![x.center?.x,x.center?.z].every(Number.isFinite)||Math.abs(x.center.x)>32||Math.abs(x.center.z)>39)throw Error('Invalid encounter');p.center={x:x.center.x,z:x.center.z};p.rogue=x.rogue;p.look=look(x.look);if(/^corrupt/.test(x.rogue)){p.look.variant='corrupt';p.look.corruptStyle=['shrouded','broken','masked'][Number(x.rogue.slice(7))%3];}if(/^shadowling/.test(x.rogue))p.look.variant='shadowling';}
 if(b.action==='bossreply')p.accept=x.accept===true;
 if(b.action==='joinbattle'&&!p.pos)throw Error('Position required');
 if(b.action==='plan'){if(!Number.isInteger(x.plan?.round)||typeof x.plan.requestId!=='string'||x.plan.requestId.length>80)throw Error('Invalid action');p.plan={round:x.plan.round,requestId:x.plan.requestId,pass:x.plan.pass===true,cancel:x.plan.cancel===true,cardId:x.plan.cardId,targetId:x.plan.targetId,runeKind:x.plan.runeKind,discardId:x.plan.discardId};}
 if(['sync','finish'].includes(b.action)){if(!x.state||JSON.stringify(x.state).length>120000)throw Error('Invalid snapshot');p.state=x.state;p.acks=x.acks||{};}
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(b.token)),hash=Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
 const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
 const result=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/wizardry_story_party_action',{method:'POST',headers:{'Content-Type':'application/json','apikey':key,'Authorization':'Bearer '+key},body:JSON.stringify({action_name:b.action,room_id:['create','discover'].includes(b.action)?null:b.room,actor_key:hash,payload:p,account_token:typeof b.accountToken==='string'&&/^[a-f0-9]{64}$/.test(b.accountToken)?b.accountToken:null})});
 const data=await result.json();if(!result.ok)throw Error(data.message||'Story connection failed');return Response.json(data,{headers:cors});
 }catch(e){return Response.json({error:e instanceof Error?e.message:'Story connection failed'},{status:400,headers:cors});}
});