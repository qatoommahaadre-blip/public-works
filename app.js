const $=s=>document.querySelector(s);
const db=JSON.parse(localStorage.getItem('pw')||'{"workers":[],"att":{}}');
const persist=()=>localStorage.setItem('pw',JSON.stringify(db));
const SITE='الجدار التحويلي وادي جد';
const CUR={YER:'ريال يمني',USD:'دولار'};
const DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const num=n=>Number(n).toLocaleString('en',{maximumFractionDigits:2});
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
let tab='workers',editId=null,showForm=false,photo='',logo='';
let attDate=iso(new Date()),repType='week',repDate=iso(new Date()),repWorker='all';

(()=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);logo=c.toDataURL('image/png')};i.src='logo.png'})();

function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>t.style.display='none',3500)}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('on',x===b));render()});

function render(){({workers:vWorkers,att:vAtt,rep:vRep})[tab]()}

/* ---------- العمال ---------- */
function vWorkers(){
  const w=db.workers.find(x=>x.id===editId)||{};
  let h=`<button class="p" onclick="openForm(null)">+ إضافة عامل</button>`;
  if(showForm){h+=`<div class="card">
    <div class="w"><img id="pimg" src="${photo||''}" style="${photo?'':'visibility:hidden'}"><div class="ph" style="${photo?'display:none':''}"></div>
    <button class="s" onclick="$('#pf').click()">الصورة الشخصية</button></div>
    <input type="file" id="pf" accept="image/*" hidden onchange="pickPhoto(this)">
    <input id="n" placeholder="اسم العامل" value="${esc(w.name)}">
    <input id="ph" type="tel" placeholder="رقم الهاتف" value="${esc(w.phone)}">
    <input id="j" placeholder="العمل / المهنة" value="${esc(w.job)}">
    <input id="idn" placeholder="رقم الهوية" value="${esc(w.idno)}">
    <div class="row"><input id="am" type="number" inputmode="decimal" placeholder="المبلغ اليومي" value="${w.amount??''}">
    <select id="cu"><option value="YER" ${w.cur==='YER'?'selected':''}>ريال يمني</option><option value="USD" ${w.cur==='USD'?'selected':''}>دولار</option></select></div>
    <button class="p" onclick="saveWorker()">حفظ</button><button class="s" onclick="showForm=false;render()">إلغاء</button></div>`}
  h+=db.workers.map(x=>`<div class="card w">${x.photo?`<img src="${x.photo}">`:'<div class="ph"></div>'}
    <div><b>${esc(x.name)}</b><small>${esc(x.job)} • ${esc(x.phone)}<br>هوية: ${esc(x.idno)} • ${num(x.amount)} ${CUR[x.cur]}</small></div>
    <div class="pa"><button onclick="openForm('${x.id}')">تعديل</button><button onclick="delWorker('${x.id}')">حذف</button></div></div>`).join('')||'<p style="text-align:center;color:#777">لا يوجد عمال بعد</p>';
  $('#view').innerHTML=h;
}
function openForm(id){editId=id;showForm=true;photo=(db.workers.find(x=>x.id===id)||{}).photo||'';render();scrollTo(0,0)}
function pickPhoto(inp){const f=inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>{const s=300/Math.max(i.width,i.height,300),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);photo=c.toDataURL('image/jpeg',.75);const p=$('#pimg');p.src=photo;p.style.visibility='visible';p.nextElementSibling.style.display='none'};i.src=r.result};r.readAsDataURL(f)}
function saveWorker(){
  const name=$('#n').value.trim();if(!name)return toast('أدخل اسم العامل');
  const o={name,phone:$('#ph').value.trim(),job:$('#j').value.trim(),idno:$('#idn').value.trim(),amount:parseFloat($('#am').value)||0,cur:$('#cu').value,photo};
  if(editId)Object.assign(db.workers.find(x=>x.id===editId),o);else db.workers.push({id:'w'+Date.now(),...o});
  persist();showForm=false;editId=null;photo='';render();toast('تم الحفظ');
}
function delWorker(id){if(!confirm('حذف العامل وكل سجلاته؟'))return;db.workers=db.workers.filter(x=>x.id!==id);Object.values(db.att).forEach(d=>delete d[id]);persist();render()}

/* ---------- الحضور ---------- */
function vAtt(){
  const d=db.att[attDate]||{};
  const fri=new Date(attDate+'T00:00').getDay()===5;
  $('#view').innerHTML=`<input type="date" value="${attDate}" onchange="attDate=this.value;render()"><div style="text-align:center;color:#5f9a1c;font-weight:bold;margin:4px">${DAYS[new Date(attDate+'T00:00').getDay()]}</div>`+
  (fri?'<p style="text-align:center;color:#777">الجمعة عطلة، الحضور من السبت إلى الخميس</p>':db.workers.map(x=>`<div class="card w">${x.photo?`<img src="${x.photo}">`:'<div class="ph"></div>'}<b>${esc(x.name)}</b>
   <div class="pa"><button class="P ${d[x.id]==='P'?'on':''}" onclick="mark('${x.id}','P')">حاضر</button><button class="A ${d[x.id]==='A'?'on':''}" onclick="mark('${x.id}','A')">غائب</button></div></div>`).join('')||'<p style="text-align:center;color:#777">أضف عمالاً أولاً</p>');
}
function mark(id,s){const d=db.att[attDate]=db.att[attDate]||{};if(d[id]===s)delete d[id];else d[id]=s;persist();render()}

/* ---------- التقارير ---------- */
function vRep(){
  $('#view').innerHTML=`<div class="card">
   <div class="row"><select onchange="repType=this.value;render()"><option value="week" ${repType==='week'?'selected':''}>أسبوعي</option><option value="month" ${repType==='month'?'selected':''}>شهري</option></select>
   <select onchange="repWorker=this.value;render()"><option value="all">كل العمال</option>${db.workers.map(x=>`<option value="${x.id}" ${repWorker===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div>
   ${repType==='week'?`<input type="date" value="${repDate}" onchange="repDate=this.value;render()">`:`<input type="month" value="${repDate.slice(0,7)}" onchange="repDate=this.value+'-01';render()">`}
   <div class="row"><button class="p" onclick="exportRep('pdf')">حفظ PDF</button><button class="s" onclick="exportRep('doc')">حفظ Word</button></div></div>
   <div class="prev">${buildHTML()}</div>`;
}
function range(){
  const d=new Date(repDate+'T00:00'),out=[];
  if(repType==='week'){d.setDate(d.getDate()-((d.getDay()+1)%7));for(let i=0;i<6;i++){out.push(iso(d));d.setDate(d.getDate()+1)}}
  else{const m=d.getMonth();d.setDate(1);while(d.getMonth()===m){if(d.getDay()!==5)out.push(iso(d));d.setDate(d.getDate()+1)}}
  return out;
}
function stats(w,dates){let p=0,a=0;dates.forEach(t=>{const s=(db.att[t]||{})[w.id];if(s==='P')p++;else if(s==='A')a++});
  return{p,a,due:(p+a)*w.amount,ded:a*w.amount,net:p*w.amount}}
const TH='style="background:#7dbb2f;color:#fff;padding:6px;border:1px solid #fff;font-size:12px"',TD='style="padding:6px;border:1px solid #ccc;text-align:center;font-size:12px"';
function buildHTML(){
  const dates=range(),title=repType==='week'?'التقرير الأسبوعي':'التقرير الشهري';
  const ws=repWorker==='all'?db.workers:db.workers.filter(x=>x.id===repWorker);
  let h=`<div dir="rtl" style="font-family:Arial,sans-serif;color:#3a3f44;width:100%;padding:6px">
  <div style="text-align:center;font-size:17px;font-weight:bold;color:#3a3f44;border-bottom:2px solid #7dbb2f;padding-bottom:6px;margin-bottom:8px">${SITE}</div>
  <div style="text-align:center"><img src="${logo||'logo.png'}" width="90" style="display:block;margin:0 auto"><div style="font-size:20px;font-weight:bold;margin-top:4px">مشروع الأشغال العامة</div>
  <div style="font-size:15px;color:#5f9a1c;font-weight:bold">${title}${repWorker!=='all'&&ws[0]?' الفردي':''}</div>
  <div style="font-size:12px">من ${dates[0]} إلى ${dates[dates.length-1]}</div><hr style="border:2px solid #7dbb2f"></div>`;
  if(!ws.length)return h+'<p style="text-align:center">لا توجد بيانات</p></div>';
  if(repWorker!=='all'){const w=ws[0],s=stats(w,dates);
    h+=`<table width="100%" style="margin-bottom:8px"><tr><td width="80">${w.photo?`<img src="${w.photo}" width="70" height="70" style="border-radius:35px">`:''}</td>
    <td style="font-size:13px;line-height:1.7"><b>${esc(w.name)}</b><br>العمل: ${esc(w.job)} | الهاتف: ${esc(w.phone)}<br>الهوية: ${esc(w.idno)} | المبلغ اليومي: ${num(w.amount)} ${CUR[w.cur]}</td></tr></table>
    <table width="100%" style="border-collapse:collapse"><tr><th ${TH}>التاريخ</th><th ${TH}>اليوم</th><th ${TH}>الحالة</th><th ${TH}>المبلغ (${CUR[w.cur]})</th></tr>`+
    dates.map(t=>{const st=(db.att[t]||{})[w.id];return `<tr><td ${TD}>${t}</td><td ${TD}>${DAYS[new Date(t+'T00:00').getDay()]}</td><td ${TD}><span style="color:${st==='A'?'#c0392b':'#3a3f44'}">${st==='P'?'حاضر':st==='A'?'غائب':'—'}</span></td><td ${TD}>${st==='P'?num(w.amount):st==='A'?'-'+num(w.amount):'—'}</td></tr>`}).join('')+
    `</table><p style="font-size:13px;line-height:1.8">أيام الحضور: <b>${s.p}</b> | أيام الغياب: <b>${s.a}</b><br>المبلغ المخصص: ${num(s.due)} | الخصم: <span style="color:#c0392b">${num(s.ded)}</span><br><b style="font-size:15px">الصافي: ${num(s.net)} ${CUR[w.cur]}</b></p></div>`;
    return h;}
  h+=`<table width="100%" style="border-collapse:collapse"><tr><th ${TH}>#</th><th ${TH}>الاسم</th><th ${TH}>العمل</th><th ${TH}>حضور</th><th ${TH}>غياب</th><th ${TH}>المخصص</th><th ${TH}>الخصم</th><th ${TH}>الصافي</th><th ${TH}>العملة</th></tr>`;
  const tot={};
  ws.forEach((w,i)=>{const s=stats(w,dates);const t=tot[w.cur]=tot[w.cur]||{due:0,ded:0,net:0};t.due+=s.due;t.ded+=s.ded;t.net+=s.net;
    h+=`<tr><td ${TD}>${i+1}</td><td ${TD}>${esc(w.name)}</td><td ${TD}>${esc(w.job)}</td><td ${TD}>${s.p}</td><td ${TD}>${s.a}</td><td ${TD}>${num(s.due)}</td><td ${TD}>${num(s.ded)}</td><td ${TD}><b>${num(s.net)}</b></td><td ${TD}>${w.cur==='USD'?'$':'ر.ي'}</td></tr>`});
  h+=`</table><div style="margin-top:10px;font-size:13px">`+Object.entries(tot).map(([c,t])=>`<b>الإجمالي (${CUR[c]}):</b> المخصص ${num(t.due)} | الخصم ${num(t.ded)} | الصافي <b>${num(t.net)}</b><br>`).join('')+`</div></div>`;
  return h;
}

/* ---------- التصدير ---------- */
const u8=d=>{const b=atob(d.split(',')[1]),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a};
const imgSize=d=>new Promise(r=>{const i=new Image();i.onload=()=>r([i.width||1,i.height||1]);i.onerror=()=>r([1,1]);i.src=d});
async function buildDocx(){
  const D=docx,C=D.AlignmentType.CENTER,dates=range();
  const ws=repWorker==='all'?db.workers:db.workers.filter(x=>x.id===repWorker);
  const title=(repType==='week'?'التقرير الأسبوعي':'التقرير الشهري')+(repWorker!=='all'?' الفردي':'');
  const R=(t,o={})=>new D.TextRun({text:String(t),rightToLeft:true,font:'Arial',...o});
  const P=(t,o={},po={})=>new D.Paragraph({bidirectional:true,spacing:{after:80},...po,children:[R(t,o)]});
  const cell=(t,h,o={})=>new D.TableCell({shading:h?{type:D.ShadingType.CLEAR,fill:'7DBB2F',color:'auto'}:undefined,children:[P(t,{bold:h,color:h?'FFFFFF':(o.color||'3A3F44'),size:20},{alignment:C})]});
  const table=(head,rows)=>new D.Table({visuallyRightToLeft:true,width:{size:100,type:D.WidthType.PERCENTAGE},rows:[new D.TableRow({tableHeader:true,children:head.map(h=>cell(h,true))}),...rows.map(r=>new D.TableRow({children:r.map(c=>cell(c,false))}))]});
  const kids=[];
  kids.push(P(SITE,{bold:true,size:30},{alignment:C}));
  if(logo){const[w,h]=await imgSize(logo);kids.push(new D.Paragraph({alignment:C,children:[new D.ImageRun({data:u8(logo),transformation:{width:90,height:Math.round(90*h/w)}})]}))}
  kids.push(P('مشروع الأشغال العامة',{bold:true,size:36},{alignment:C}));
  kids.push(P(title,{bold:true,size:28,color:'5F9A1C'},{alignment:C}));
  kids.push(P(`من ${dates[0]} إلى ${dates[dates.length-1]}`,{size:22},{alignment:C}));
  if(!ws.length){kids.push(P('لا توجد بيانات'));}
  else if(repWorker!=='all'){
    const w=ws[0],s=stats(w,dates);
    if(w.photo){const[pw,ph]=await imgSize(w.photo);kids.push(new D.Paragraph({bidirectional:true,children:[new D.ImageRun({data:u8(w.photo),transformation:{width:80,height:Math.round(80*ph/pw)}})]}))}
    kids.push(P(w.name,{bold:true,size:28}));
    kids.push(P(`العمل: ${w.job||'-'}   |   الهاتف: ${w.phone||'-'}`,{size:22}));
    kids.push(P(`الهوية: ${w.idno||'-'}   |   المبلغ اليومي: ${num(w.amount)} ${CUR[w.cur]}`,{size:22}));
    kids.push(table(['التاريخ','اليوم','الحالة',`المبلغ (${CUR[w.cur]})`],dates.map(t=>{const st=(db.att[t]||{})[w.id];return[t,DAYS[new Date(t+'T00:00').getDay()],st==='P'?'حاضر':st==='A'?'غائب':'—',st==='P'?num(w.amount):st==='A'?'-'+num(w.amount):'—']})));
    kids.push(P(`أيام الحضور: ${s.p}   |   أيام الغياب: ${s.a}`,{size:22},{spacing:{before:200,after:80}}));
    kids.push(P(`المبلغ المخصص: ${num(s.due)}   |   الخصم: ${num(s.ded)}`,{size:22}));
    kids.push(P(`الصافي: ${num(s.net)} ${CUR[w.cur]}`,{bold:true,size:26}));
  }else{
    const tot={};
    kids.push(table(['#','الاسم','العمل','حضور','غياب','المخصص','الخصم','الصافي','العملة'],ws.map((w,i)=>{const s=stats(w,dates),t=tot[w.cur]=tot[w.cur]||{due:0,ded:0,net:0};t.due+=s.due;t.ded+=s.ded;t.net+=s.net;return[i+1,w.name,w.job||'',s.p,s.a,num(s.due),num(s.ded),num(s.net),w.cur==='USD'?'$':'ر.ي']})));
    Object.entries(tot).forEach(([c,t],i)=>kids.push(P(`الإجمالي (${CUR[c]}): المخصص ${num(t.due)} | الخصم ${num(t.ded)} | الصافي ${num(t.net)}`,{bold:true,size:22},i===0?{spacing:{before:200,after:80}}:{})));
  }
  return new D.Document({sections:[{properties:{page:{margin:{top:700,bottom:700,left:700,right:700}}},children:kids}]});
}
async function exportRep(kind){
  const P=window.Capacitor&&Capacitor.Plugins;
  const ws=repWorker==='all'?null:db.workers.find(x=>x.id===repWorker);
  const base=`${repType==='week'?'اسبوعي':'شهري'}_${ws?ws.name.replace(/[\\/:*?"<>|\s]+/g,'_')+'_':''}${range()[0]}`;
  const fname=`${base}.${kind==='doc'?'docx':'pdf'}`;
  try{
    let b64;
    if(kind==='pdf'){
      const html='<div dir="rtl" style="width:700px;background:#fff">'+buildHTML()+'</div>';
      const u=await html2pdf().set({margin:8,image:{type:'jpeg',quality:.95},html2canvas:{scale:2,useCORS:true,backgroundColor:'#ffffff'},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'},pagebreak:{mode:['css','legacy'],avoid:'tr'}}).from(html,'string').outputPdf('datauristring');
      b64=u.split('base64,')[1];
    }else{
      b64=await docx.Packer.toBase64String(await buildDocx());
    }
    if(!P||!P.Filesystem){const a=document.createElement('a');a.href=(kind==='pdf'?'data:application/pdf;base64,':'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,')+b64;a.download=fname;a.click();return toast('تم الحفظ');}
    try{await P.Filesystem.requestPermissions()}catch(e){}
    const r=await P.Filesystem.writeFile({path:'PublicWorks/'+fname,data:b64,directory:'DOCUMENTS',recursive:true});
    toast('تم الحفظ في: Documents/PublicWorks/'+fname);
    try{await P.Share.share({url:r.uri,dialogTitle:'مشاركة التقرير'})}catch(e){}
  }catch(e){toast('تعذر الحفظ: '+(e.message||e))}
}
render();
