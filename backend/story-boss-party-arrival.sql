CREATE OR REPLACE FUNCTION public.wizardry_story_action(action_name text, room_id uuid, actor_key text, payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare r public.wizardry_story_rooms%rowtype; me text; k text; m jsonb; public_members jsonb; e jsonb; t bigint:=floor(extract(epoch from clock_timestamp())*1000); pos jsonb; participants jsonb; n int;
begin
 if actor_key !~ '^[a-f0-9]{64}$' then raise exception 'Invalid session'; end if;
 if action_name='create' then
  delete from public.wizardry_story_rooms where updated_at < now()-interval '2 hours';
  me:=gen_random_uuid()::text;
  insert into public.wizardry_story_rooms(members) values(jsonb_build_object(me,jsonb_build_object('key',actor_key,'seen',t,'profile',payload->'profile','look',payload->'look','pos',payload->'pos'))) returning * into r;
 else
  select * into r from public.wizardry_story_rooms where id=room_id for update;
  if not found or r.updated_at < now()-interval '2 hours' then raise exception 'Story party expired'; end if;
  select key into me from jsonb_each(r.members) where value->>'key'=actor_key limit 1;
  -- Stale participants expire; a lost encounter host cancels the fight.
  for k,m in select key,value from jsonb_each(r.members) loop
   if k<>coalesce(me,'') and (m->>'seen')::bigint<t-45000 then r.members:=r.members-k; end if;
  end loop;
  if r.encounter is not null and not (r.members ? (r.encounter->>'host')) then r.encounter:=null; end if;
  if r.encounter->>'status'='vote' and ((r.encounter->>'expiresAt')::bigint<t or exists(select 1 from jsonb_each(r.encounter->'members') v where not (r.members ? v.key))) then r.encounter:=null; end if;
  if r.encounter->>'status'='active' and r.encounter->>'rogue' in ('yelvin','halaGhoul','fana') and coalesce(r.encounter->'state','null'::jsonb)='null'::jsonb and (coalesce((r.encounter->>'introDeadline')::bigint,t+1)<t or exists(select 1 from jsonb_each(r.encounter->'members') v where not (r.members ? v.key))) then r.encounter:=null; end if;
  if action_name='join' and me is null then
   if r.encounter->>'status'='vote' or (r.encounter->>'status'='active' and r.encounter->>'rogue' in ('yelvin','halaGhoul','fana')) then raise exception 'Boss party is locked';end if;
   if (select count(*) from jsonb_each(r.members))>=4 then raise exception 'Story party is full (4 players)'; end if;
   me:=gen_random_uuid()::text;
   r.members:=r.members||jsonb_build_object(me,jsonb_build_object('key',actor_key,'seen',t,'profile',payload->'profile','look',payload->'look','pos',payload->'pos'));
  elsif me is null then raise exception 'Not a member of this story party';
  end if;
 end if;
 if action_name='leave' then
  r.members:=r.members-me;
  if r.encounter->>'host'=me or (r.encounter->'members' ? me and (r.encounter->>'status'='vote' or (r.encounter->>'rogue' in ('yelvin','halaGhoul','fana') and coalesce(r.encounter->'state','null'::jsonb)='null'::jsonb))) then r.encounter:=null; end if;
 elsif action_name in ('create','join','tick','start','joinbattle','plan','sync','finish','bossvote','bossreply') then
  m:=r.members->me;
  m:=m||jsonb_build_object('seen',t);
  if payload ? 'pos' then
   pos:=payload->'pos';
   if coalesce((pos->>'merchant')::int,0)=2 and exists(select 1 from jsonb_each(r.members) as v where v.key<>me and coalesce((v.value->'pos'->>'merchant')::int,0)=2 and coalesce((v.value->>'seen')::bigint,0)>t-45000) then
    pos:=jsonb_set(pos,'{merchant}','1'::jsonb,true);
   end if;
   if coalesce((pos->>'sheva')::int,0)=2 and exists(select 1 from jsonb_each(r.members) v where v.key<>me and coalesce((v.value->'pos'->>'sheva')::int,0)=2 and coalesce((v.value->>'seen')::bigint,0)>t-45000) then
    pos:=jsonb_set(pos,'{sheva}','1'::jsonb,true);
   end if;
   m:=m||jsonb_build_object('pos',pos);
  end if;
  -- Only the authenticated party member may refresh their own saved wizard.
  if payload ? 'profile' and action_name in ('tick','sync','finish','start','joinbattle','bossvote','bossreply') and payload->'profile'->>'id'=m->'profile'->>'id' and coalesce((payload->'profile'->>'level')::int,0)>=coalesce((m->'profile'->>'level')::int,0) and (r.encounter->>'status' is distinct from 'active' or not (coalesce(r.encounter->'members','{}'::jsonb) ? me) or r.encounter->'state' is null or r.encounter->'state'='null'::jsonb or coalesce((payload->'profile'->>'level')::int,0)>coalesce((m->'profile'->>'level')::int,0)) then
   m:=jsonb_set(m,'{profile}',payload->'profile');
  end if;
  r.members:=jsonb_set(r.members,array[me],m);
  e:=r.encounter;
  if action_name='bossvote' then
   if e->>'status'='active' then raise exception 'A party member is currently in a battle. Please wait.';end if;
   if e->>'status'='vote' then raise exception 'Waiting for party approval.';end if;
   if coalesce((m->'pos'->>'hp')::int,0)<=0 or coalesce((m->'pos'->>'cutscene')::boolean,false) or coalesce((m->'pos'->>'battle')::boolean,false) then raise exception 'Finish your current activity first.';end if;
   if payload->>'boss'='fana' then
    if m->'pos'->>'zone' is distinct from 'manorThird' or coalesce((m->'pos'->>'z')::float,100)>=-1.35 or abs(coalesce((m->'pos'->>'x')::float,100))>=9.8 then raise exception 'Find Fana in the manor first.';end if;
   elsif m->'pos'->>'zone' is distinct from 'chapelBasement' or abs((m->'pos'->>'x')::float-(case when payload->>'boss'='halaGhoul' then -7.2 else 12 end))>2 or abs((m->'pos'->>'z')::float-(case when payload->>'boss'='halaGhoul' then -7.2 else -12 end))>2 then raise exception 'Find the boss chamber entrance first.';end if;
   select jsonb_object_agg(key,true) into participants from jsonb_each(r.members);
   e:=jsonb_build_object('id',gen_random_uuid(),'host',me,'status','vote','zone',case when payload->>'boss'='fana' then 'manorThird' when payload->>'boss'='halaGhoul' then 'halaChamber' else 'chapelBoss' end,'center',jsonb_build_object('x',0,'z',case when payload->>'boss'='fana' then -6 else 0 end),'rogue',case when payload->>'boss' in ('fana','halaGhoul') then payload->>'boss' else 'yelvin' end,'look',jsonb_build_object('variant',case when payload->>'boss' in ('fana','halaGhoul') then payload->>'boss' else 'yelvin' end),'members',participants,'accepted','{}'::jsonb,'expiresAt',t+300000,'state',null,'plans','{}'::jsonb);
  elsif action_name='bossreply' then
   if e->>'status' is distinct from 'vote' or not (e->'members' ? me) then raise exception 'Boss invitation expired';end if;
   if not coalesce((payload->>'accept')::boolean,false) then e:=null;
   else
    e:=jsonb_set(e,array['accepted',me],'true'::jsonb,true);

   end if;
  elsif action_name='start' then
   if e is not null and e->>'status' in ('active','vote') then raise exception 'A story encounter is already active';end if;
   if payload->>'rogue'='fana' and (select count(*) from jsonb_each(r.members))>1 then raise exception 'Fana requires party approval and arrival';end if;
   if m->'pos'->>'zone' not in ('sanctuary','forest','lokinRoad','lokinTown','chapel','vertoPico','manorApproach','manorGround','manorSecond','manorThird') or (payload->>'rogue'='fana' and m->'pos'->>'zone'<>'manorThird') then raise exception 'Invalid encounter zone';end if;
   e:=jsonb_build_object('id',gen_random_uuid(),'host',me,'status','active','zone',m->'pos'->>'zone','center',payload->'center','rogue',payload->'rogue','look',payload->'look','members',jsonb_build_object(me,true),'state',null,'plans','{}'::jsonb);
  elsif action_name='joinbattle' then
   if e is null or e->>'status'<>'active' then raise exception 'No active encounter'; end if;
   if e->>'rogue' in ('yelvin','halaGhoul','fana') then raise exception 'Boss encounter requires unanimous approval';end if;
   if m->'pos'->>'zone'<>coalesce(e->>'zone','forest') or coalesce((m->'pos'->>'cutscene')::boolean,false) or coalesce((m->'pos'->>'hp')::integer,0)<=0 or power((((m->'pos'->>'x')::double precision-(e->'center'->>'x')::double precision)*0.92847669-((m->'pos'->>'z')::double precision-(e->'center'->>'z')::double precision)*0.37139068)/8.8,2)+power((((m->'pos'->>'x')::double precision-(e->'center'->>'x')::double precision)*0.37139068+((m->'pos'->>'z')::double precision-(e->'center'->>'z')::double precision)*0.92847669-4.7*(33.0/sqrt(33.0^2+63.0^2))/(14.0/sqrt(8.0^2+14.0^2+20.0^2)))/(8.8*(33.0/sqrt(33.0^2+63.0^2))/(14.0/sqrt(8.0^2+14.0^2+20.0^2))),2)>1 then raise exception 'Move closer to the battle circle';end if;
   if coalesce(e->'state'->>'phase','') in ('ending','finished') then raise exception 'Encounter is ending';end if;
   if not (e->'members' ? me) and (select count(*) from jsonb_each(e->'members'))>=4 then raise exception 'Battle is full';end if;
   e:=jsonb_set(e,array['members',me],'true'::jsonb,true);
  elsif action_name='plan' then
   if e is null or e->>'status'<>'active' or not (e->'members' ? me) then raise exception 'Not in this battle';end if;
   if coalesce(e->'state'->>'phase','')<>'planning' or (payload->'plan'->>'round') is distinct from (e->'state'->>'round') then raise exception 'Round has changed';end if;
   e:=jsonb_set(e,array['plans',me],payload->'plan',true);
  elsif action_name in ('sync','finish') then
   if e is null or e->>'host'<>me or e->>'status'<>'active' then raise exception 'Only the encounter host can update combat';end if;
   if e ? 'startAt' and coalesce(e->'state','null'::jsonb)='null'::jsonb and exists(select 1 from jsonb_each(e->'members') v where (r.members->v.key->'pos'->>'bossReady') is distinct from (e->>'id')) then raise exception 'Wait until every party member finishes the boss cutscene';end if;
   if payload ? 'state' then
    if coalesce(payload->'state'->>'fieldBattle','false')<>'true' or jsonb_array_length(payload->'state'->'units')>8 or exists(select 1 from jsonb_array_elements(payload->'state'->'units') u where (u->>'team' not in ('0','1')) or ((u->>'team')='1' and coalesce(u->>'isHuman','false')='true') or ((u->>'team')='0' and coalesce(u->>'isHuman','false')='true' and not (e->'members' ? coalesce(u->>'peerId','')))) then raise exception 'Invalid PvE state';end if;
    e:=jsonb_set(e,'{state}',payload->'state');
   end if;
   for k,m in select key,value from jsonb_each(coalesce(payload->'acks','{}')) loop
    if e->'plans'->k->>'requestId'=m#>>'{}' then e:=jsonb_set(e,'{plans}',(e->'plans')-k);end if;
   end loop;
   if action_name='finish' then e:=e||jsonb_build_object('status','finished','finishedAt',t);end if;
  end if;
  if e->>'status'='vote' then
   select coalesce(jsonb_object_agg(v.key,true),'{}'::jsonb) into participants
   from jsonb_each(r.members) v
   where e->'members' ? v.key
     and coalesce((v.value->>'seen')::bigint,0)>=t-6000
     and coalesce((v.value->'pos'->>'hp')::int,0)>0
     and not coalesce((v.value->'pos'->>'cutscene')::boolean,false)
     and not coalesce((v.value->'pos'->>'battle')::boolean,false)
     and (case when e->>'rogue'='fana' then
      v.value->'pos'->>'zone'='manorThird' and (v.value->'pos'->>'z')::float< -1.35 and abs((v.value->'pos'->>'x')::float)<9.8
      else v.value->'pos'->>'zone'='chapelBasement' and
       abs((v.value->'pos'->>'x')::float-(case when e->>'rogue'='halaGhoul' then -7.2 else 12 end))<=3 and
       abs((v.value->'pos'->>'z')::float-(case when e->>'rogue'='halaGhoul' then -7.2 else -12 end))<=3 end);
   e:=e||jsonb_build_object('arrived',participants);
   if not exists(select 1 from jsonb_each(e->'members') v where not (e->'accepted' ? v.key) or not (participants ? v.key)) then
    e:=e||jsonb_build_object('status','active','startAt',t+1800,'introDeadline',t+300000);
   end if;
  end if;
  r.encounter:=e;
 else raise exception 'Invalid story action';
 end if;
 if r.encounter->>'status'='finished' and coalesce((r.encounter->>'finishedAt')::bigint,0)<t-60000 then r.encounter:=null;end if;
 update public.wizardry_story_rooms set members=r.members, encounter=r.encounter,updated_at=now() where id=r.id;
 select coalesce(jsonb_object_agg(key,value-'key'),'{}'::jsonb) into public_members from jsonb_each(r.members);
 return jsonb_build_object('room',r.id,'peer',me,'members',public_members,'encounter',r.encounter);
end;$function$
