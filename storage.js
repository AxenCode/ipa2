const fs=require('fs'),{DATA,all,run,cfg}=require('./database');
const TMP=DATA+'/tmp',OUT=DATA+'/signed';
fs.rmSync(TMP,{recursive:true,force:true});for(const d of [TMP,OUT])fs.mkdirSync(d,{recursive:true,mode:0o700});
const out=id=>`${OUT}/${id}.ipa`,drop=p=>fs.rmSync(p,{recursive:true,force:true});
function cleanup(){const before=Date.now()-cfg().keep_hours*36e5;
for(const j of all("SELECT id FROM jobs WHERE status='done' AND created<?",before)){drop(out(j.id));run("UPDATE jobs SET status='expired',msg='انتهت صلاحية الملف' WHERE id=?",j.id)}}
setInterval(cleanup,6e5).unref();
module.exports={TMP,out,drop};
