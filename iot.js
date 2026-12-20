'use strict';
// U04 · Pair by QR or eight letters. One owner controls invitations. Pending
// grants give no access. Recheck accepted permissions on every device action.
const samplePlugQR='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALkAAAC5CAYAAAB0rZ5cAAAFR0lEQVR4Ae3BQZIbgQ0EwWoE///lss6wDxMMUruGOjP+QdVhQ9VxQ9VxQ9VxQ9VxQ9VxQ9VxQ9VxQ9VxQ9VxQ9VxQ9VxQ9VxQ9VxQ9VxQ9VxQ9VxQ9VxQ9VxQ9VxLz4sCb+Fym+WhCdUnkjCpvJEEn4LlU8aqo4bqo4bqo4bqo578ReofFsSPikJ71J5QuWJJGwqm8onqXxbEr5tqDpuqDpuqDpuqDruxQ9JwrtU3pWETeUJlS0JTyRhU9mSsKlsSXhC5ZOS8C6VnzBUHTdUHTdUHTdUHfei/gqVb1PZkrCp/EuGquOGquOGquOGquNe1P+k8oTKloR3qWxJeCIJm8q/bqg6bqg6bqg6bqg67sUPUfktkvCEyrcl4QmVn6Dy/2aoOm6oOm6oOm6oOu7FX5CE30xlS8ITSdhUtiRsKlsSNpUtCZvKloRN5YkkXDBUHTdUHTdUHTdUHRf/4B+ShE3liSS8S2VLwqayJeEJlfpvQ9VxQ9VxQ9VxQ9VxLz4sCZvKloRvU9lUtiS8S+WJJLxL5YkkPKGyJeHbVH7CUHXcUHXcUHXcUHVc/IMfkIRNZUvCpvJEEjaVT0rCpvJEEp5Q2ZLwhMqWhE1lS8K7VH6Loeq4oeq4oeq4oeq4F39BEp5IwruS8EQSnlB5QuVdKp+k8kkqFwxVxw1Vxw1Vxw1Vx734P5SETWVLwhMqWxI2lXclYVPZkrCpbCpPJGFTeSIJT6j8ZkPVcUPVcUPVcUPVcS8+LAmbyruS8EQSnlDZkrCpPJGETWVT+aQkbCo/IQnvUvm2oeq4oeq4oeq4oeq4F39BEt6lsiVhU9mSsCXhk1S2JLxLZUvCprIlYVP5NpUtCb/FUHXcUHXcUHXcUHXci79AZUvCprIlYVPZkrCpfFISvi0J71LZkrCp/ASVnzBUHTdUHTdUHTdUHffiw1S2JHybyhNJeELlk1S2JGwqWxK2JGwqTyRhU9lU3qXyWwxVxw1Vxw1Vxw1Vx734ISpPqDyRhCdUnkjCprIlYVPZkvAulSeSsKl8UhI+SeXbhqrjhqrjhqrjhqrjXnxYEjaVJ5LwLpXfTGVLwpaETWVLwruSsKlsSXhC5Ykk/ISh6rih6rih6rih6rj4Bx+UhE1lS8Km8q4kfJvKb5GETeXbkvCEym8xVB03VB03VB03VB334pdLwqayqXxbEp5Q2ZKwqWxJ2FQ2lW9LwhMq70rCpvJJQ9VxQ9VxQ9VxQ9VxL36IypaETWVLwhMqTyThCZV3qXxSEjaVLQnfloR3qXzbUHXcUHXcUHXcUHVc/IN/SBJ+M5UtCZvKloQnVN6VhE1lS8Km8hOGquOGquOGquOGquNefFgSfguVTeWJJDyhsiXhXUl4l8qWhCeSsKlcMFQdN1QdN1QdN1Qd9+IvUPm2JDyRhE1lU/kklS0Jm8qWhC0Jn6TyriRsKk8kYVP5pKHquKHquKHquKHquBc/JAnvUvmkJGwqWxKeUNmS8C6VdyVhS8InqbxL5duGquOGquOGquOGquNeFCpbEj5JZUvCloRNZUvCJ6lsSbhgqDpuqDpuqDpuqDruRT2m8q4kbCqfpPKuJLwrCZvKloRN5duGquOGquOGquOGquNe/BCVn6CyJWFT+QlJ2FQ2lS0Jm8qWhHepbEn4zYaq44aq44aq44aq4178BUn4LZKwqXybyicl4dtUtiRsKk+o/ISh6rih6rih6rih6rj4B1WHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXHDVXH/Qe1FCZyx4UeXgAAAABJRU5ErkJggg==';

// Only fictional identifiers. The demo validates device keys locally.
const keyDevices={SAATBIKE:['GPS-2003','gps'],SAATLOCK:['SL-4921','lock'],SAATPURE:['WF-7216','filter'],SAATPLUG:['SP-4826','plug']};
const demoMembers={
 KH:[['demo','Dara','010100001'],['012345678','Sokha','012345678'],['demo2','Sreymom','098765432'],['demo3','Vanna','077123456'],['demo4','Sophea','010100005'],['demo5','Lim Soklin','010100006'],['demo6','Keo Soklin','010100007']],
 VN:[['demo','Dara','0901000001'],['012345678','Minh','012345678'],['demo2','Linh','0901000002'],['demo3','An','0901000003'],['demo4','Hương','0901000005'],['demo5','Nguyễn Bảo','0901000006'],['demo6','Võ Bảo','0901000007']],
 LA:[['demo','Dara','02055550001'],['012345678','Kham','012345678'],['demo2','Noy','02055550002'],['demo3','Mali','02055550003'],['demo4','Kanya','02055550005'],['demo5','Nida Phomma','02055550006'],['demo6','Nida Phanouvong','02055550007']]
};
const sessionMembers={KH:[],VN:[],LA:[]},deviceBooks={};
let inventory=[],pairCandidate=null,inviteCandidate=null;
const memberList=()=>demoMembers[country].concat(sessionMembers[country]);
const member=id=>memberList().find(row=>row[0]===id);
const localNumber=value=>{
 let n=String(value).trim().replace(/[\s().-]/g,'');
 if(!/^\+?\d{8,15}$/.test(n))return '';
 if(n.startsWith(m.code))n=n.slice(m.code.length);
 else if(n.startsWith(m.code.slice(1))&&n.length>10)n=n.slice(m.code.length-1);
 if(n.startsWith('+'))return '';
 return n.replace(/^0/,'');
};
function lookupMember(number){
 const normalized=localNumber(number);
 if(!normalized)return null;
 return memberList().find(row=>localNumber(row[2])===normalized)||null;
}
const bookKey=()=> 'saat.iot.v1.'+country;
const roleName=role=>tr(({owner:'Owner',manage:'Manage',view:'View only'})[role]);
const grantFor=(d,id=phone)=>d?.shares?.find(a=>a.id===id);
function deviceRole(d,id=phone){
 if(!d)return '';
 if(d.owner===id)return 'owner';
 const a=grantFor(d,id);
 return a?.state==='accepted'?a.role:'';
}
const canOperate=d=>['owner','manage'].includes(deviceRole(d));
const inbox=()=>inventory.filter(d=>grantFor(d)?.state==='pending');
const visibleDevices=()=>inventory.filter(d=>deviceRole(d));
function projectDevices(){
 s.devices=visibleDevices();
}
function openDeviceBook(){
 pairCandidate=inviteCandidate=null;
 if(!deviceBooks[country]){
   let saved;
   try{saved=JSON.parse(localStorage.getItem(bookKey()))}catch{}
   const legacy=phone==='demo'&&s.devices?s.devices:seed().devices;
   deviceBooks[country]=Array.isArray(saved)?saved:legacy.map(d=>({...d,owner:'demo',shares:[]}));
 }
 inventory=deviceBooks[country];projectDevices();
}
function storeDeviceBook(){
 // Disposable sign-ups never persist. Trial and sample accounts can replay invitations.
 const known=id=>demoMembers[country].some(row=>row[0]===id);
 const data=inventory.filter(d=>known(d.owner)).map(d=>({...d,shares:d.shares.filter(a=>known(a.id))}));
 try{localStorage.setItem(bookKey(),JSON.stringify(data))}catch{toast('Temporary session. Changes may disappear on reload.')}
}
// Keep two demo tabs in the same browser in sync without exposing session sign-ups.
function syncDeviceBook(event){
 if(!event.newValue||!event.key?.startsWith('saat.iot.v1.'))return;
 const market=event.key.slice('saat.iot.v1.'.length);
 const previous=deviceBooks[market];if(!previous)return;
 let next;try{next=JSON.parse(event.newValue)}catch{return}
 if(!Array.isArray(next))return;
 const sample=id=>demoMembers[market].some(p=>p[0]===id);
 for(const d of previous){
   const current=next.find(x=>x.id===d.id);
   if(!sample(d.owner)){if(!current)next.push(d)}
   else if(current&&current.owner===d.owner)current.shares.push(...d.shares.filter(a=>!sample(a.id)));
 }
 deviceBooks[market]=next;
 if(market!==country||authPages.includes(page))return;
 inventory=next;projectDevices();
 if(['device','devices','access','gps','activity','home'].includes(page)){
   if(dlg.open&&['device','access'].includes(page))dlg.close();
   render();
 }
}
window.addEventListener('storage',syncDeviceBook);
function saveDevices(){
 projectDevices();storeDeviceBook();save();
}
function resetDevices(){
 const rest=inventory.filter(d=>d.owner!==phone);
 for(const d of rest)d.shares=d.shares.filter(a=>a.id!==phone);
 if(phone==='demo')for(const d of seed().devices)if(!rest.some(x=>x.id===d.id))rest.push({...d,owner:phone,shares:[]});
 inventory=deviceBooks[country]=rest;saveDevices();
}
function keyDevice(raw){
 const key=String(raw).trim();
 if(!/^[a-zA-Z]{8}$/.test(key))return {error:'Enter exactly 8 letters.'};
 const match=keyDevices[key.toUpperCase()];
 return match?{id:match[0],type:match[1]}:{error:'Unknown secret key. Try a demo key.'};
}
function claimDevice(candidate,name){
 if(!candidate||candidate.account!==key()||!name.trim())return 'Enter a device name.';
 if(inventory.some(d=>d.id===candidate.id))return 'Already linked. Ask the owner to share.';
 const {id,type}=candidate;
 inventory.push({id,type,owner:phone,shares:[],custom:true,name:name.trim().slice(0,32),online:true,battery:100,life:100,active:true,point:s.area,trips:[area()]});
 return '';
}
function inviteDevice(d,id,role){
 if(!d||deviceRole(d)!=='owner'||!member(id)||id===phone||!['view','manage'].includes(role))return false;
 const a=grantFor(d,id);
 if(a&&a.state!=='rejected')return false;
 if(a)Object.assign(a,{state:'pending',role});
 else d.shares.push({id,role,state:'pending'});
 return true;
}
function answerInvite(d,answer){
 const a=grantFor(d);
 if(!a||a.state!=='pending'||!['accepted','rejected'].includes(answer))return false;
 a.state=answer;return true;
}
function changeGrant(d,id,choice){
 if(deviceRole(d)!=='owner')return false;
 const a=grantFor(d,id);
 if(!a)return false;
 if(choice==='remove')d.shares=d.shares.filter(x=>x.id!==id);
 else if(['view','manage'].includes(choice)&&a.role!==choice&&a.state==='accepted'){
   a.role=choice;
   if(choice==='manage')a.state='pending';
 }else return false;
 return true;
}
function dropDevice(d){
 if(deviceRole(d)!=='owner')return false;
 const i=inventory.indexOf(d);if(i<0)return false;
 inventory.splice(i,1);return true;
}
function addDevice(result){
 pairCandidate=null;
 if(result){
   const existing=inventory.find(d=>d.id===result.id);
   if(existing){
     if(deviceRole(existing)){dlg.close();return go('device',existing.id)}
     return sheet('Add device',`<p>${tr('Already linked. Ask the owner to share.')}</p>`+primary('close','Done'));
   }
   const type=result.kind==='activate'?'linked':result.type;
   if(!Object.hasOwn(gear,type)&&type!=='linked')return;
   pairCandidate={id:result.id,type,account:key()};
   const title=type==='linked'?result.id:tr(gear[type][0]);
   return sheet('Add device',`<form id="pair">
    <div class="row">${tile(gear[type]?.[1]||'Cpu','#1769ed')}<div class="grow"><b>${esc(title)}</b><small>${esc(result.id)}</small></div></div>
    <label>Device name<input name="title" maxlength="32" required value="${esc(title)}"></label>
    <label class="consent"><input type="checkbox" required>I own this device or have permission to pair it.</label>
    <button class="primary">Register device</button></form>`);
 }
 sheet('Add device',`<div class="iotPair">
   ${primary('iotScan','Scan device QR','ScanLine')}
   <div class="iotOr"><span>${tr('or')}</span></div>
   <form id="iotKey" autocomplete="off">
    <label>Secret key<input name="secret" inputmode="text" autocapitalize="characters" spellcheck="false" autocomplete="off" placeholder="${tr('8 letters')}" required></label>
    <button class="secondary">${tr('Check key')}</button>
   </form>
   <details><summary>${tr('Demo keys')} · SAATBIKE</summary>${Object.entries(keyDevices).map(([k,[id,type]])=>btn('iotSample:'+k,`<span class="grow">${tr(gear[type][0])}</span><b>${k}</b>${icon('ChevronRight',16)}`,'row')).join('')}</details>
 </div>`);
}
function memberRow(row,tail=''){
 const [id,name,num]=row;
 return `<span class="avatar">${esc(name[0])}</span><span class="grow" data-raw><b>${esc(name)}</b><small>${esc(num)}</small></span>${tail}`;
}
function switchPanel(){
 const p=member(phone);
 if(!p)return '';
 return btn('iotAccounts',memberRow(p,`<span class="link">${tr('Switch demo account')} ${icon('ChevronDown',15)}</span>`),'row iotUser');
}
function invitations(){
 return inbox().map(d=>{
   const owner=member(d.owner);
   return `<article class="iotInvite" data-raw>
   <div class="row">${tile('UsersRound','#1769ed')}<div class="grow"><b>${esc(owner[1])} · ${owner[2]}</b><small>${tr('Device invitation')}</small></div></div>
   <h2>${esc(d.custom?d.name:tr(d.name))}</h2><small>${d.id} · ${roleName(grantFor(d).role)}</small>
   <div class="between">${btn('iotReject:'+d.id,tr('Reject'),'secondary')}${btn('iotAccept:'+d.id,tr('Accept'),'primary')}</div></article>`;
 }).join('');
}
function deviceList(){
 const list=s.devices.filter(d=>page==='devices'||d.type==='gps');
 const group=(label,rows)=>rows.length?heading(label)+`<div class="box">${rows.map(deviceRow).join('')}</div>`:'';
 return switchPanel()+invitations()+group('My devices',list.filter(d=>d.owner===phone))+group('Shared with me',list.filter(d=>d.owner!==phone))+
   (!list.length&&!inbox().length?empty('No paired devices here.'):'')+primary('add','Add device','Plus');
}
function deviceAccess(d){
 if(d.owner!==phone)return `<div class="iotRole">${icon('UsersRound',18)} ${roleName(deviceRole(d))} · ${tr('Owner')} · <b data-raw>${esc(member(d.owner)[1])}</b></div>`;
 return `<div class="box">${item('iotShare:'+d.id,'UsersRound','Share device',tr('Owner')+' · '+d.shares.filter(a=>a.state==='accepted').length+' '+tr('with access'))}</div>`;
}
function accessPage(d){
 if(deviceRole(d)!=='owner')return empty('Owner access required.','devices','My devices');
 const group=(state,title)=>{
   const rows=d.shares.filter(a=>a.state===state);
   return rows.length?heading(title)+`<div class="box">${rows.map(a=>btn('iotGrant:'+a.id,memberRow(member(a.id),`<span class="iotTag">${roleName(a.role)}</span>${icon('ChevronRight',16)}`),'row')).join('')}</div>`:'';
 };
 return switchPanel()+`<div class="iotShare">
  <div class="row">${tile(gear[d.type]?.[1]||'Cpu','#145ddd')}<div class="grow"><b data-raw>${esc(d.custom?d.name:tr(d.name))}</b><small>${d.id} · ${tr('Owner')}</small></div></div>
  <form id="iotSearch">
   <label for="iotPhone">Mobile number</label><div class="iotSearch"><input id="iotPhone" aria-label="Mobile number" required type="tel" name="number" autocomplete="off" placeholder="${m.code}"><button class="primary">${icon('Search',18)}${tr('Search')}</button></div>
  </form>
  <small>${tr('Try a demo number')}</small>
  <div class="iotExamples">${demoMembers[country].filter(r=>r[0]!==phone).map(r=>btn('iotNumber:'+r[0],r[2])).join('')}</div>
 </div>`+group('accepted','People with access')+group('pending','Pending invitations')+group('rejected','Rejected')+
 `<p class="note">${tr('Only the owner can change sharing.')}</p>`;
}
function showMember(d,number){
 inviteCandidate=null;
 if(deviceRole(d)!=='owner')return;
 const p=lookupMember(number);
 if(!p)return fail('No SAAT account found.');
 if(p[0]===phone)return fail('This is your own account.');
 const a=grantFor(d,p[0]);
 if(a&&a.state!=='rejected')return fail('Already invited or shared.');
 inviteCandidate={device:d,account:key(),id:p[0]};
 sheet('Confirm recipient',`<div class="row">${memberRow(p,icon('BadgeCheck',20))}</div>
  <form id="iotInvite">
   ${[['view','Eye','View only','See status and history'],['manage','SlidersHorizontal','Manage','View and control the device']].map(([v,i,name,sub])=>`<label class="iotOption">${icon(i,20)}<span class="grow"><b>${tr(name)}</b><small>${tr(sub)}</small></span><input type="radio" name="role" value="${v}" ${v==='view'?'checked':''}></label>`).join('')}
   <button class="primary">${tr('Send invitation')}</button>
  </form>`);
}

function iotAction(action,id){
 const d=inventory.find(x=>x.id===arg),target=inventory.find(x=>x.id===id);
 switch(action){
 case 'iotScan':return scan('iot');
 case 'iotSample':{
   const sample=keyDevice(id);
   if(!sample.error)return addDevice(sample);
   return;
 }
 case 'iotShare':if(deviceRole(target)==='owner')go('access',id);return;
 case 'iotAccounts':
   return sheet('Switch demo account',`<p class="note">${tr('Invitations stay in this browser.')}</p>`+
    demoMembers[country].map(p=>btn('iotSwitch:'+p[0],memberRow(p,phone===p[0]?icon('Check'):`<span class="iotTag">${inventory.filter(x=>grantFor(x,p[0])?.state==='pending').length||''}</span>`),'row')).join(''));
 case 'iotSwitch':
   if(!demoMembers[country].some(p=>p[0]===id))return;
   enter(id);return go('devices');
 case 'iotNumber':{
   const input=$('#iotSearch input');if(!input||!member(id))return;
   input.value=member(id)[2];return showMember(d,input.value);
 }
 case 'iotAccept':case 'iotReject':{
   const accepted=action==='iotAccept';
   if(!answerInvite(target,accepted?'accepted':'rejected'))return;
   saveDevices();record(accepted?'Invitation accepted':'Invitation rejected',target.name);
   render();return toast(accepted?'Invitation accepted':'Invitation rejected');
 }
 case 'iotGrant':{
   if(deviceRole(d)!=='owner')return;
   const a=grantFor(d,id);if(!a)return;
   const next=a.role==='manage'?'view':'manage';
   return sheet('Device access',`<div class="row">${memberRow(member(id),roleName(a.role))}</div>`+
    (a.state==='accepted'?btn('iotChange:'+id,roleName(next),'secondary')+(next==='manage'?`<p class="note">${tr('Manage access requires a new acceptance.')}</p>`:''):'')+
    btn('iotRevoke:'+id,tr(a.state==='accepted'?'Remove access':a.state==='pending'?'Cancel invitation':'Dismiss'),'secondary iotDanger'));
 }
 case 'iotChange':case 'iotRevoke':{
   const a=grantFor(d,id);if(!a||deviceRole(d)!=='owner')return;
   const choice=action==='iotRevoke'?'remove':a.role==='manage'?'view':'manage';
   if(changeGrant(d,id,choice)){saveDevices();render();toast('Access updated')}
   return;
 }
 }
}
function iotForm(form,f){
 switch(form.id){
 case 'iotKey':{
   const result=keyDevice(f.secret);
   if(result.error)return fail(result.error);
   return addDevice(result);
 }
 case 'pair':{
   const error=claimDevice(pairCandidate,f.title);
   if(error)return fail(error);
   const id=pairCandidate.id;pairCandidate=null;
   saveDevices();record('Device paired',f.title.trim());dlg.close();return go('device',id);
 }
 case 'iotSearch':return showMember(inventory.find(d=>d.id===arg),f.number);
 case 'iotInvite':{
   const candidate=inviteCandidate;inviteCandidate=null;
   if(!candidate||candidate.account!==key()||candidate.device.id!==arg||!inventory.includes(candidate.device)||!inviteDevice(candidate.device,candidate.id,f.role))return fail('Already invited or shared.');
   saveDevices();dlg.close();render();
   const recipient=member(candidate.id);
   return sheet('Invitation sent',`<div class="row">${memberRow(recipient,roleName(f.role))}</div><p>${tr('Access starts after acceptance.')}</p>`+
     (demoMembers[country].includes(recipient)?primary('iotSwitch:'+recipient[0],tr('Preview recipient'),'UsersRound'):'')+
     btn('close',tr('Done'),'secondary'));
 }
 }
}

for(const line of `Owner|ម្ចាស់|Chủ sở hữu|ເຈົ້າຂອງ
View only|មើលតែប៉ុណ្ណោះ|Chỉ xem|ເບິ່ງເທົ່ານັ້ນ
Enter exactly 8 letters.|សូមបញ្ចូលអក្សរឡាតាំង ៨ តួ។|Nhập đúng 8 chữ cái Latin.|ກະລຸນາໃສ່ຕົວອັກສອນລາຕິນ 8 ຕົວ.
Unknown secret key. Try a demo key.|សោសម្ងាត់មិនត្រឹមត្រូវ។ សូមសាកសោគំរូ។|Mã bí mật không đúng. Hãy thử mã mẫu.|ລະຫັດລັບບໍ່ຖືກຕ້ອງ. ລອງໃຊ້ລະຫັດຕົວຢ່າງ.
Enter a device name.|សូមបញ្ចូលឈ្មោះឧបករណ៍។|Nhập tên thiết bị.|ໃສ່ຊື່ອຸປະກອນ.
Already linked. Ask the owner to share.|បានភ្ជាប់រួច។ សូមស្នើម្ចាស់ឱ្យចែករំលែក។|Đã liên kết. Hãy nhờ chủ sở hữu chia sẻ.|ເຊື່ອມແລ້ວ. ຂໍໃຫ້ເຈົ້າຂອງແບ່ງປັນ.
Scan device QR|ស្កេន QR ឧបករណ៍|Quét QR thiết bị|ສະແກນ QR ອຸປະກອນ
Try demo QR|សាកល្បង QR|Thử QR mẫu|ລອງ QR ຕົວຢ່າງ
or|ឬ|hoặc|ຫຼື
Secret key|សោសម្ងាត់|Mã bí mật|ລະຫັດລັບ
8 letters|អក្សរឡាតាំង ៨ តួ|8 chữ cái Latin|ອັກສອນລາຕິນ 8 ຕົວ
Check key|ពិនិត្យសោ|Kiểm tra mã|ກວດລະຫັດ
Demo keys|សោគំរូ|Mã mẫu|ລະຫັດຕົວຢ່າງ
Switch demo account|ប្តូរគណនីសាកល្បង|Đổi tài khoản mẫu|ປ່ຽນບັນຊີທົດລອງ
Device invitation|ការអញ្ជើញប្រើឧបករណ៍|Lời mời dùng thiết bị|ຄຳເຊີນໃຊ້ອຸປະກອນ
Reject|បដិសេធ|Từ chối|ປະຕິເສດ
Accept|ទទួលយក|Chấp nhận|ຍອມຮັບ
Shared with me|បានចែករំលែកឱ្យខ្ញុំ|Được chia sẻ với tôi|ແບ່ງປັນໃຫ້ຂ້ອຍ
Share device|ចែករំលែកឧបករណ៍|Chia sẻ thiết bị|ແບ່ງປັນອຸປະກອນ
with access|នាក់មានសិទ្ធិ|người có quyền|ຄົນມີສິດ
Owner access required.|សម្រាប់ម្ចាស់តែប៉ុណ្ណោះ។|Chỉ dành cho chủ sở hữu.|ສຳລັບເຈົ້າຂອງເທົ່ານັ້ນ.
Try a demo number|សាកល្បងលេខគំរូ|Thử số mẫu|ລອງເບີຕົວຢ່າງ
People with access|អ្នកមានសិទ្ធិ|Người có quyền truy cập|ຜູ້ມີສິດເຂົ້າເຖິງ
Pending invitations|រង់ចាំការឆ្លើយតប|Lời mời đang chờ|ຄຳເຊີນລໍຖ້າ
Rejected|បានបដិសេធ|Đã từ chối|ປະຕິເສດແລ້ວ
Only the owner can change sharing.|មានតែម្ចាស់អាចកែសិទ្ធិចែករំលែកបាន។|Chỉ chủ sở hữu có thể thay đổi quyền chia sẻ.|ມີແຕ່ເຈົ້າຂອງທີ່ປ່ຽນສິດການແບ່ງປັນໄດ້.
No SAAT account found.|រកមិនឃើញគណនី SAAT។|Không tìm thấy tài khoản SAAT.|ບໍ່ພົບບັນຊີ SAAT.
This is your own account.|នេះជាគណនីរបស់អ្នក។|Đây là tài khoản của bạn.|ນີ້ແມ່ນບັນຊີຂອງທ່ານ.
Already invited or shared.|បានអញ្ជើញ ឬចែករំលែករួច។|Đã mời hoặc đã chia sẻ.|ເຊີນ ຫຼື ແບ່ງປັນແລ້ວ.
Confirm recipient|បញ្ជាក់អ្នកទទួល|Xác nhận người nhận|ຢືນຢັນຜູ້ຮັບ
See status and history|មើលស្ថានភាព និងប្រវត្តិ|Xem trạng thái và lịch sử|ເບິ່ງສະຖານະ ແລະ ປະຫວັດ
View and control the device|មើល និងបញ្ជាឧបករណ៍|Xem và điều khiển thiết bị|ເບິ່ງ ແລະ ຄວບຄຸມອຸປະກອນ
Send invitation|ផ្ញើការអញ្ជើញ|Gửi lời mời|ສົ່ງຄຳເຊີນ
Invitations stay in this browser.|ការអញ្ជើញមានតែក្នុងកម្មវិធីរុករកនេះ។|Lời mời chỉ có trong trình duyệt này.|ຄຳເຊີນຢູ່ໃນບຣາວເຊີນີ້ເທົ່ານັ້ນ.
Invitation accepted|បានទទួលការអញ្ជើញ|Đã chấp nhận lời mời|ຮັບຄຳເຊີນແລ້ວ
Invitation rejected|បានបដិសេធការអញ្ជើញ|Đã từ chối lời mời|ປະຕິເສດຄຳເຊີນແລ້ວ
Device access|សិទ្ធិប្រើឧបករណ៍|Quyền dùng thiết bị|ສິດໃຊ້ອຸປະກອນ
Manage access requires a new acceptance.|អ្នកទទួលត្រូវយល់ព្រមម្ដងទៀតដើម្បីគ្រប់គ្រង។|Cần chấp nhận lại để có quyền quản lý.|ຕ້ອງຍອມຮັບອີກຄັ້ງເພື່ອຈັດການ.
Remove access|ដកសិទ្ធិ|Thu hồi quyền|ຖອນສິດ
Cancel invitation|បោះបង់ការអញ្ជើញ|Hủy lời mời|ຍົກເລີກຄຳເຊີນ
Dismiss|បិទ|Bỏ qua|ປິດ
Access updated|បានកែសិទ្ធិ|Đã cập nhật quyền|ປ່ຽນສິດແລ້ວ
Invitation sent|បានផ្ញើការអញ្ជើញ|Đã gửi lời mời|ສົ່ງຄຳເຊີນແລ້ວ
Access starts after acceptance.|អាចប្រើបានបន្ទាប់ពីទទួលយក។|Quyền có hiệu lực sau khi chấp nhận.|ສິດຈະເລີ່ມຫຼັງຈາກຍອມຮັບ.
Preview recipient|មើលជាអ្នកទទួល|Xem phía người nhận|ເບິ່ງເປັນຜູ້ຮັບ
Removing this device ends all shared access.|ការលុបឧបករណ៍នេះនឹងដកសិទ្ធិដែលបានចែករំលែកទាំងអស់។|Gỡ thiết bị sẽ thu hồi mọi quyền đã chia sẻ.|ການລຶບອຸປະກອນຈະຖອນສິດທີ່ແບ່ງປັນທັງໝົດ.
Display name|ឈ្មោះបង្ហាញ|Tên hiển thị|ຊື່ສະແດງ`.split('\n')){
 const [key,km,vi,lo]=line.split('|');translations.set(key,{km,vi,lo});
}
