const $=s=>document.querySelector(s),page=document.body.dataset.page;
const e=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
async function api(u,body,method){const r=await fetch('/api/'+u,{method:method||(body?'POST':'GET'),headers:{'X-App':'1',...(body&&{'Content-Type':'application/json'})},body:body&&JSON.stringify(body)});const d=await r.json();if(!r.ok)throw Error(d.error);return d}
const safe=f=>f().catch(x=>alert(x.message));
const card=j=>`<div class="row"><b>${e(j.name)}</b><br>${e(j.bundle)}<br>${e(j.msg)} ${j.email?e(j.email)+' | '+e(j.cert):''}<br>${j.install?`<a class="b p" href="${e(j.install)}">تثبيت</a> `:''}${j.download?`<a class="b" href="${j.download}">تحميل</a> <button data-del="${j.id}">حذف</button>`:''}</div>`;
document.onclick=x=>{const id=x.target.dataset.del;if(id&&confirm('حذف الملف؟'))safe(async()=>{await api('jobs/'+id,null,'DELETE');location.reload()})};
const box=m=>$('#out').innerHTML=`<div class="g">${m}</div>`,bar=(p,m)=>box(`${e(m)} ${Math.round(p)}%<progress max="100" value="${p}"></progress>`);
function poll(id){setTimeout(()=>safe(async()=>{const j=(await api('jobs')).find(x=>x.id===id);if(j.status==='queued'||j.status==='running'){bar(j.progress,j.msg);return poll(id)}box(card(j));$('.big').disabled=false}),1500)}
safe(async()=>{const {site:s,user:u}=await api('me');
$('#nav').innerHTML=`<a href="index.html">⌂<br>الرئيسية</a><a href="dashboard.html">◉<br>حسابي</a><a href="index.html#sign">✎<br>التوقيع</a><a href="${e(s.telegram)}">➤<br>تيليجرام</a>`;
if(!u&&(page==='dashboard'||page==='admin'))return location.href='login.html';
if(page==='login')$('#login').onsubmit=x=>{x.preventDefault();safe(async()=>{await api(x.submitter.value,Object.fromEntries(new FormData(x.target)));location.href='dashboard.html'})};
if(page==='index'){const f=$('#sign');$('#chg').onchange=x=>$('#bundle').disabled=!x.target.checked;
f.onsubmit=x=>{x.preventDefault();if(!u)return location.href='login.html';$('.big').disabled=true;const r=new XMLHttpRequest;r.open('POST','/api/sign');r.setRequestHeader('X-App','1');
r.upload.onprogress=p=>bar(p.loaded/p.total*100,'رفع الملفات');const no=m=>{box(e(m));$('.big').disabled=false};r.onerror=()=>no('انقطع الاتصال');
r.onload=()=>{let d={};try{d=JSON.parse(r.response)}catch{}r.status===200?poll(d.id):no(d.error||'تعذّر الرفع')};r.send(new FormData(f))}}
if(page==='dashboard'){$('#me').innerHTML=`<h3>${e(u.email)}</h3>الباقة: ${e(u.plan)}<br>${u.admin?'<a class="b p" href="admin.html">لوحة الإدارة</a> ':''}<button id="lo">خروج</button>`;
$('#lo').onclick=()=>safe(async()=>{await api('logout',{});location.href='index.html'});$('#jobs').innerHTML='<h3>تطبيقاتك</h3>'+((await api('jobs')).map(card).join('')||'لا توجد عمليات بعد.')}
if(page==='admin'){const d=await api('admin'),sec=(t,c)=>`<details class="g"><summary>${t}</summary>${c}</details>`;
const opt=(a,v)=>a.map(([k,n])=>`<option value="${k}" ${k==v?'selected':''}>${e(n)}</option>`).join(''),inp=(n,v,l)=>`<label>${l}<input name="${n}" value="${e(v)}"></label>`;
const L={site_name:'اسم الموقع',telegram:'رابط تيليجرام',max_mb:'أقصى حجم للملف MB',keep_hours:'ساعات حفظ الملف',signing:'تشغيل التوقيع 1/0',registration:'فتح التسجيل 1/0',allow_bundle:'تغيير Bundle ID 1/0'};
$('#admin').innerHTML=sec('المستخدمون',d.users.map(x=>`<form class="row" data-w="user" data-id="${x.id}">${e(x.email)}<select name="active">${opt([[1,'مفعّل'],[0,'موقوف']],x.active)}</select><select name="plan">${opt(d.plans.map(p=>[p.id,p.name]),x.plan)}</select>${inp('days','','تمديد بالأيام')}<button>حفظ</button></form>`).join(''))
+sec('الباقات',[...d.plans,{}].map(p=>`<form class="row" data-w="plan" data-id="${p.id||''}">${inp('name',p.name,'الاسم')}${inp('daily',p.daily,'عمليات يومياً')}${inp('price',p.price,'السعر')}<button>حفظ</button></form>`).join(''))
+sec('الإعدادات',`<form data-w="settings">${Object.keys(L).map(k=>inp(k,d.settings[k],L[k])).join('')}<button>حفظ</button></form>`)+sec('التطبيقات والشهادات والسجل',d.jobs.map(card).join(''));
document.querySelectorAll('form').forEach(f=>f.onsubmit=x=>{x.preventDefault();safe(async()=>{const b=Object.fromEntries(new FormData(f));if(f.dataset.id)b.id=f.dataset.id;await api('admin/'+f.dataset.w,b);location.reload()})})}});
