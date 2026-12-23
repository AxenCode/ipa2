const express=require('express'),crypto=require('crypto'),fs=require('fs'),plist=require('plist');
const {all,get,run,cfg,DEFAULTS}=require('./database'),auth=require('./auth'),upload=require('./upload'),{out,drop}=require('./storage'),enqueue=require('./signer');
const app=express(),BASE=(process.env.BASE_URL||'http://localhost:8000').replace(/\/$/,'');
app.set('trust proxy',1);app.use(express.json());
app.use((req,res,next)=>req.method!=='GET'&&req.get('X-App')!=='1'?res.sendStatus(403):next());
app.use(express.static(__dirname+'/public'));app.use('/api',auth.router);
const bad=(res,e)=>res.status(400).json({error:e});
const view=({token,...j})=>{if(j.status==='done'){j.download=`/d/${token}/app.ipa`;if(BASE.startsWith('https'))j.install=`itms-services://?action=download-manifest&url=${BASE}/d/${token}/manifest.plist`}return j};
app.get('/api/me',(req,res)=>{const u=auth.user(req);res.json({site:cfg(),user:u&&{email:u.email,admin:u.admin,plan:get('SELECT name FROM plans WHERE id=?',u.plan)?.name}})});
const allowed=(req,res,next)=>{const u=req.user,s=cfg(),plan=!u.expires||u.expires>Date.now()?u.plan:1;
if(s.signing!=='1')return bad(res,'التوقيع متوقف مؤقتاً');
if(get("SELECT 1 FROM jobs WHERE user=? AND status IN('queued','running')",u.id))return bad(res,'لديك عملية قيد التنفيذ');
if(get("SELECT COUNT(*) n FROM jobs WHERE user=? AND created>? AND status!='failed'",u.id,Date.now()-864e5).n>=(get('SELECT daily FROM plans WHERE id=?',plan)?.daily||0))return bad(res,'وصلت إلى حد باقتك اليومي');next()};
app.post('/api/sign',auth.need(),allowed,upload,(req,res)=>{const f=req.files||{};if(!f.ipa||!f.p12||!f.profile)return bad(res,'ارفع ملفات IPA و P12 و Provisioning');
const bundle=cfg().allow_bundle==='1'?String(req.body.bundle||'').trim():'';if(bundle&&!/^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(bundle))return bad(res,'Bundle ID غير صالح');
if(get("SELECT 1 FROM jobs WHERE user=? AND status IN('queued','running')",req.user.id))return bad(res,'لديك عملية قيد التنفيذ');
run('INSERT INTO jobs VALUES(?,?,?,?,?,?,?,?,?,?)',req.jobId,req.user.id,f.ipa[0].originalname,bundle,f.p12[0].originalname,'queued',10,'في قائمة الانتظار',crypto.randomBytes(24).toString('hex'),Date.now());
req.queued=true;enqueue({id:req.jobId,dir:req.dir,pw:String(req.body.password||''),bundle});res.json({id:req.jobId})});
app.get('/api/jobs',auth.need(),(req,res)=>res.json(all('SELECT * FROM jobs WHERE user=? ORDER BY created DESC LIMIT 30',req.user.id).map(view)));
app.delete('/api/jobs/:id',auth.need(),(req,res)=>{const j=get("SELECT * FROM jobs WHERE id=? AND status='done'",req.params.id);if(!j||(j.user!==req.user.id&&!req.user.admin))return res.sendStatus(404);
drop(out(j.id));run("UPDATE jobs SET status='deleted',msg='حُذف الملف' WHERE id=?",j.id);res.json({ok:1})});
app.get('/d/:token/:file',(req,res)=>{const j=get("SELECT * FROM jobs WHERE token=? AND status='done'",req.params.token);if(!j||!fs.existsSync(out(j.id)))return res.sendStatus(404);
if(req.params.file==='app.ipa')return res.download(out(j.id),'signed.ipa');
res.type('xml').send(plist.build({items:[{assets:[{kind:'software-package',url:`${BASE}/d/${j.token}/app.ipa`}],metadata:{'bundle-identifier':j.bundle,'bundle-version':'1.0',kind:'software',title:j.name}}]}))});
app.get('/api/admin',auth.need(true),(req,res)=>res.json({users:all('SELECT id,email,active,plan,expires FROM users'),plans:all('SELECT * FROM plans'),settings:cfg(),jobs:all('SELECT jobs.*,users.email FROM jobs LEFT JOIN users ON users.id=jobs.user ORDER BY created DESC LIMIT 200').map(view)}));
app.post('/api/admin/:what',auth.need(true),(req,res)=>{const d=req.body,w=req.params.what;
if(w==='settings')for(const k in DEFAULTS){if(d[k]!==undefined)run('UPDATE settings SET v=? WHERE k=?',String(d[k]),k)}
else if(w==='plan'){const a=[String(d.name),Number(d.daily)||0,String(d.price||'')];d.id?run('UPDATE plans SET name=?,daily=?,price=? WHERE id=?',...a,+d.id):run('INSERT INTO plans(name,daily,price) VALUES(?,?,?)',...a)}
else if(w==='user'){if(+d.id===req.user.id)return bad(res,'لا يمكنك تعديل حسابك');run('UPDATE users SET active=?,plan=?,expires=COALESCE(?,expires) WHERE id=?',+d.active,+d.plan,+d.days?Date.now()+d.days*864e5:null,+d.id)}
else return res.sendStatus(404);res.json({ok:1})});
app.listen(process.env.PORT||8000);
