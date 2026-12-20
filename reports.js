'use strict';
// Demo recipients are resolved from known machine IDs or the current Market context.
// Keep report payloads separate from payment, delivery and account details.
const reportTopics={
 Water:['No water or slow flow','Wrong water volume','Water taste or smell','Leaking machine','Filter needs attention'],
 Coffee:['No drink dispensed','Drink quality or temperature','Missing cup','Out of ingredients'],
 Ice:['No ice dispensed','Wrong amount of ice','Ice quality','Leaking machine'],
 Laundry:['Cycle did not start','Cycle stopped early','Door will not open','Clothes still wet','Leaking machine'],
 EV:['Charging will not start','Charging interrupted','Cable or connector damaged','Charging space blocked'],
 Vending:['Item not dispensed','Wrong item dispensed','Damaged or expired item','Cooling issue','Incorrect price or stock'],
 Market:['Incorrect price or stock','Product information','Product quality','Customer service','Delivery issue'],
 Order:['Delivery issue','Wrong or missing items','Damaged or expired item','Refund request','Customer service']
};
const reportForms=new WeakMap();
function reportTarget(source){
 if(source==='market'||source==='product'||source==='order'){
   if(page!==source)return;
   const order=source==='order'?shopOrder():null;
   const product=source==='product'?goods[arg]:null;
   if((source==='order'&&!order)||(source==='product'&&!product))return;
   return {inbox:'market-'+country,type:order?'Order':'Market',name:product?.[0]||'SAAT Market',
     reference:order?.id||'',product:product?Number(arg):null};
 }
 const receipt=s.usage.find(r=>r.ref===source);
 const id=receipt?.id||source;
 if(!Object.hasOwn(publicMachines,id))return;
 if(!receipt&&(!['station','vmMenu'].includes(page)||(stationCodes[arg]||arg)!==id))return;
 const i=publicMachines[id],type=stations[i][2];
 const owner=waterMachines[id]?.owner|| (type==='Vending'?vendingMachine.owner:null);
 return {inbox:id,type,name:stationIdentity(id).name,recipient:owner?.[country]||'',
   place:stations[i][7],zone:receipt?.zone??s.area,reference:receipt?.ref||''};
}
function reportChoices(type){
 const extra=type==='Market'||type==='Order'?[]:['Machine unresponsive','Machine damaged','Needs cleaning','Wrong location'];
 return [...reportTopics[type],...extra,'Payment issue','Other'];
}
function reportDestination(target){
 const {inbox,name,place,zone,reference,recipient,product}=target;
 const photo=place?stationPhoto(inbox):product!=null?img(goods[product][1]):tile('Store','#1264e8',23);
 const to=place?(recipient?tr('Machine owner')+' · '+recipient:tr('Machine operator')):tr('Market operator')+' · '+tr(m.name);
 const context=place?[inbox,tr(place),tr(m.areas[zone])]:[];
 if(reference)context.push(reference);
 return `<div class="reportTarget inline">${photo}<div class="grow">
   <b>${esc(tr(name))}</b><small>${esc(context.join(' · '))}</small>
   <span class="reportTo">${icon('Send',14)}${esc(to)}</span>
 </div></div>`;
}
function reportForm(source){
 const target=reportTarget(source);
 if(!target)return;
 const choices=reportChoices(target.type);
 sheet('Report issue',`<form id="issueReport" data-raw>
   ${reportDestination(target)}
   <label>${tr('Topic')}<select name="topic" required>
     <option value="" disabled selected>${tr('Choose a topic')}</option>
     ${choices.map(t=>`<option value="${esc(t)}">${tr(t)}</option>`).join('')}
   </select></label>
   <label><span class="between"><span id="reportMessageLabel">${tr('Message (optional)')}</span><small id="reportLength">0 / 500</small></span>
     <textarea name="message" rows="3" maxlength="500" placeholder="${tr('What happened?')}"></textarea>
   </label>
   <div id="reportAttachment"></div>
   <small class="reportDemo">${tr('Demo only. Reports stay on this device.')}</small>
   <p class="reportError" role="alert"></p>
   <button class="primary" type="submit">${icon('Send',18)}${tr('Send report')}</button>
 </form>`);
 const form=dlg.querySelector('#issueReport');
 const draft={target,source,account:key(),state:s,photo:'',loading:false};
 reportForms.set(form,draft);
 form.elements.topic.onchange=()=>{
   const other=form.elements.topic.value==='Other';
   form.elements.message.required=other;
   form.querySelector('#reportMessageLabel').textContent=tr(other?'Message':'Message (optional)');
 };
 form.elements.message.oninput=()=>{form.querySelector('#reportLength').textContent=form.elements.message.value.length+' / 500'};
 reportAttachment(form,draft);
}
function reportAttachment(form,draft){
 const host=form.querySelector('#reportAttachment');
 const {photo,loading}=draft;
 host.innerHTML=`<label class="reportUpload">
   ${photo?`<img src="${photo}" alt="${tr('Attached photo')}">`:icon('Images',25)}
   <span class="grow">${tr(loading?'Preparing photo…':photo?'Replace image':'Add one photo (optional)')}
     <small>JPG, PNG, WebP · 5 MB</small>
   </span>
   <input type="file" accept="image/jpeg,image/png,image/webp" ${loading?'disabled':''}>
  </label>${photo?`<button type="button" class="reportRemove" aria-label="${tr('Remove')}">${icon('Trash2',20)}</button>`:''}`;
 host.querySelector('input').onchange=e=>reportAttach(form,e.target.files[0]);
 const remove=host.querySelector('button');
 if(remove){
   remove.disabled=loading;
   remove.onclick=()=>{draft.photo='';form.querySelector('.reportError').textContent='';reportAttachment(form,draft)};
 }
 form.querySelector('[type=submit]').disabled=loading;
}
function activeReport(form,draft){
 return draft&&dlg.open&&dlg.querySelector('#issueReport')===form&&draft.account===key()&&draft.state===s;
}
async function reportAttach(form,file){
 const draft=reportForms.get(form);
 if(!file||!activeReport(form,draft)||draft.loading)return;
 const error=form.querySelector('.reportError');
 error.textContent='';draft.loading=true;reportAttachment(form,draft);
 try{
   draft.photo=await compressedPhoto(file,960);
 }catch{
   error.textContent=tr('Choose a JPG, PNG or WebP up to 5 MB.');
 }finally{
   draft.loading=false;
   if(activeReport(form,draft))reportAttachment(form,draft);
 }
}
function sendReport(form){
 const draft=reportForms.get(form);
 if(!activeReport(form,draft)||draft.loading)return;
 const {target,source,photo}=draft;
 const topic=form.elements.topic.value,message=form.elements.message.value.trim();
 const error=form.querySelector('.reportError');
 if(!reportChoices(target.type).includes(topic))return error.textContent=tr('Choose a topic');
 if((topic==='Other'&&!message)||message.length>500)return error.textContent=tr('Describe the issue in 1–500 characters.');
 if(JSON.stringify(reportTarget(source))!==JSON.stringify(target))return error.textContent=tr('Reopen the report and try again.');
 const at=Date.now(),ref='RP-'+country+'-'+at.toString(36).toUpperCase()+'-'+(s.activity.length+1);
 const report={ref,at,target,topic,message,photo};
 // Write the operator's demo inbox and the customer's activity reference together.
 const boxes=s.reportInboxes,previous=boxes?.[target.inbox]||[];
 const oldRead=s.read;
 s.reportInboxes={...boxes,[target.inbox]:[report,...previous]};
 const label=target.place?target.inbox:'SAAT Market';
 s.activity.unshift(['Report sent',label+' · '+topic,new Date(at).toISOString(),ref]);
 s.read=false;
 if(!save()){
   if(boxes)s.reportInboxes=boxes;else delete s.reportInboxes;
   s.activity.shift();s.read=oldRead;
   return error.textContent=tr('Report not saved. Free up space or remove the photo and try again.');
 }
 reportForms.delete(form);
 sheet('Report sent',`<div class="reportSuccess" data-raw>
  <div role="status"><span class="reportTick">${icon('CheckCheck',34)}</span>
   <h2>${tr('Thank you!')}</h2><p>${tr('Your report was sent to the operator’s demo inbox.')}</p></div>
  ${reportDestination(target)}
  <small>${ref}</small>
  ${reportBusinessLink(report)}
  ${primary('close',tr('Done'))}${btn('reportView:'+ref,tr('View report'),'link')}
 </div>`);
}
function reportView(ref){
 const report=Object.values(s.reportInboxes||{}).flat().find(r=>r.ref===ref);
 if(!report)return;
 const {target,topic,message,photo,at}=report;
 sheet('Report sent',`<div class="reportCopy" data-raw>
   ${reportDestination(target)}<b>${esc(tr(topic))}</b>
   <p>${esc(message)}</p>
   ${photo?.startsWith('data:image/jpeg;base64,')?`<img src="${esc(photo)}" alt="${tr('Attached photo')}">`:''}
   <small>${usageDay(at)} · ${usageTime(at)} · ${esc(ref)}</small>
   <small>${tr('Demo only. Reports stay on this device.')}</small>
   ${reportBusinessLink(report)}
   ${sdgReportAction(report)}
   ${primary('close',tr('Done'))}
 </div>`);
}

// Demo-only copy to the matching Business window. Never transfer Market or account records.
function reportBusinessLink(report){
 return report.target.place && Object.hasOwn(publicMachines,report.target.inbox)
   ?btn('reportBusiness:'+report.ref,icon('Send',17)+tr('Open in SAAT Business'),'secondary'):'';
}
function openReportBusiness(ref){
 const report=Object.values(s.reportInboxes||{}).flat().find(row=>row.ref===ref);
 if(!report||!reportBusinessLink(report))return;
 const {target,topic,message,photo,at}=report;
 const payload={id:ref,market:country,machineId:target.inbox,station:target.name,
   place:target.place+' · '+m.areas[target.zone],topic,message,createdAt:at,...photo?{photo}:{}};
 // U15 · Explicitly share one fictional report with the matching demo.
 // Require the exact destination and window. Never send account or wallet data.
 const pages=location.origin==='https://kangsotheara.github.io';
 const origin=pages?location.origin:'https://saat-business-super.kangsotheara.chatgpt.site';
 const tab=window.open(origin+(pages?'/saat-business-demo/':'/')+'?reportDemo=1&market='+country+'&lang='+lang+'#/user-reports','_blank');
 const error=()=>{const box=dlg.querySelector('.handoffError');if(box)box.remove();
   const note=document.createElement('p');note.className='handoffError reportError';note.role='alert';
   note.textContent=tr(tab?'Could not copy the report to Business. Try again.':'Allow pop-ups to open the Business demo.');
   dlg.append(note)};
 if(!tab)return error();
 const actor=key();
 const timeout=setTimeout(()=>finish(false),16000);
 function finish(ok){
   clearTimeout(timeout);
   window.removeEventListener('message',receive);
   if(!ok && dlg.open && actor===key() && dlg.querySelector('[data-do="reportBusiness:'+ref+'"]'))error();
 }
 function receive(event){
   if(event.source!==tab||event.origin!==origin)return;
   if(actor!==key())return finish(false);
   if(event.data?.type==='saat.report.ready')tab.postMessage({type:'saat.report.send',report:payload},origin);
   if(event.data?.type==='saat.report.result')finish(event.data.result==='received');
 }
 window.addEventListener('message',receive);
}
