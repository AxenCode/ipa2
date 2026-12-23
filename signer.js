const fs=require('fs'),{run}=require('./database'),{out,drop}=require('./storage'),v=require('./validator'),work=require('./worker');
run("UPDATE jobs SET status='failed',msg='توقف الخادم أثناء العملية' WHERE status IN('queued','running')");
const queue=[];let busy=false;
const step=(id,p,msg,s='running')=>run('UPDATE jobs SET progress=?,msg=?,status=? WHERE id=?',p,msg,s,id);
async function next(){if(busy||!queue.length)return;busy=true;const j=queue.shift();
try{step(j.id,20,'فحص الملفات');const d=j.dir;const info=await v.ipa(d+'/app.ipa');await v.cert(d+'/cert.p12',j.pw);v.profile(d+'/profile.mobileprovision');
run('UPDATE jobs SET name=?,bundle=? WHERE id=?',String(info.name),String(j.bundle||info.bundle),j.id);
step(j.id,50,'جارٍ التوقيع');await work({dir:d,out:out(j.id),pw:j.pw,bundle:j.bundle});
if(!fs.existsSync(out(j.id)))v.fail('لم يُنتج ملف موقّع');step(j.id,100,'اكتمل التوقيع','done')}
catch(e){drop(out(j.id));step(j.id,100,e.public?e.message:'فشل التوقيع: تأكد من تطابق الشهادة مع ملف Provisioning','failed')}
finally{drop(j.dir);busy=false;next()}}
module.exports=j=>{queue.push(j);next()};
