(function(root){
 const count=(units,queue,team)=>units.filter(u=>u.team===team).length+queue.filter(u=>u.team===team).length;
 function reserve(units,queue,entry){
  if(!entry||![0,1].includes(entry.team)||typeof entry.key!=='string'||!entry.key)return null;
  if(units.some(u=>u.fieldJoinKey===entry.key)||queue.some(u=>u.key===entry.key))return null;
  if(count(units,queue,entry.team)>=4)return null;
  if(entry.team===1&&count(units,queue,1)>=count(units,queue,0))return null;
  const used=new Set([...units,...queue].filter(u=>u.team===entry.team).map(u=>u.index));
  const index=[0,1,2,3].find(i=>!used.has(i));return index===undefined?null:{...entry,index};
 }
 root.WizardryFieldJoin={reserve,count};
})(globalThis);