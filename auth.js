const crypto=require('crypto'),express=require('express'),{get,run,cfg}=require('./database');
const KEY=process.env.SECRET_KEY;if(!KEY)throw Error('SECRET_KEY مطلوب');
const mac=s=>crypto.createHmac('sha256',KEY).update(s).digest('hex');
const hash=(p,s=crypto.randomBytes(16).toString('hex'))=>s+':'+crypto.scryptSync(p,s,64).toString('hex');
const same=(a,b)=>a.length===b.length&&crypto.timingSafeEqual(Buffer.from(a),Buffer.from(b));
function user(req){const m=/(?:^|; )s=(\d+)\.(\d+)\.(\w+)/.exec(req.headers.cookie||'');
if(!m||+m[2]<Date.now()||!same(m[3],mac(m[1]+'.'+m[2])))return;return get('SELECT * FROM users WHERE id=? AND active=1',+m[1])}
const need=(admin)=>(req,res,next)=>{req.user=user(req);if(!req.user)return res.status(401).json({error:'سجّل الدخول أولاً'});
if(admin&&!req.user.admin)return res.status(403).json({error:'غير مصرّح'});next()};
const cookie=(res,v,age)=>res.setHeader('Set-Cookie',`s=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${/^https/.test(process.env.BASE_URL)?'; Secure':''}`);
const router=express.Router(),tries=new Map();
router.post('/:mode(login|register)',(req,res)=>{const email=String(req.body.email||'').trim().toLowerCase(),pw=String(req.body.password||'');
const bad=(e,c=400)=>res.status(c).json({error:e});
const t=(tries.get(req.ip)||[]).filter(x=>x>Date.now()-6e5);if(t.length>=20)return bad('محاولات كثيرة، انتظر قليلاً',429);tries.set(req.ip,[...t,Date.now()]);
if(req.params.mode==='register'){if(cfg().registration!=='1')return bad('التسجيل مغلق');
if(!/^[^@\s<>]+@[^@\s<>]+\.[a-z]+$/.test(email)||pw.length<8)return bad('بريد صحيح وكلمة مرور من 8 أحرف على الأقل');
if(get('SELECT 1 FROM users WHERE email=?',email))return bad('البريد مسجّل');run('INSERT INTO users(email,pw) VALUES(?,?)',email,hash(pw))}
const u=get('SELECT * FROM users WHERE email=?',email);
if(!u||!u.active||!same(hash(pw,u.pw.split(':')[0]),u.pw))return bad('بيانات الدخول غير صحيحة');
const v=u.id+'.'+(Date.now()+6048e5);cookie(res,v+'.'+mac(v),604800);res.json({ok:1})});
router.post('/logout',(req,res)=>{cookie(res,'',0);res.json({ok:1})});
const {ADMIN_EMAIL:ae,ADMIN_PASSWORD:ap}=process.env;
if(ae&&ap)run('INSERT OR IGNORE INTO users(email,pw,admin) VALUES(?,?,1)',ae.toLowerCase(),hash(ap));
module.exports={router,need,user};
