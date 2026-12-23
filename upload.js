const multer=require('multer'),crypto=require('crypto'),fs=require('fs'),{TMP}=require('./storage'),{cfg}=require('./database');
const names={ipa:'app.ipa',p12:'cert.p12',profile:'profile.mobileprovision'};
module.exports=(req,res,next)=>{req.jobId=crypto.randomUUID();req.dir=`${TMP}/${req.jobId}`;fs.mkdirSync(req.dir,{mode:0o700});
res.on('close',()=>{if(!req.queued)fs.rmSync(req.dir,{recursive:true,force:true})});
multer({storage:multer.diskStorage({destination:req.dir,filename:(r,f,cb)=>cb(null,names[f.fieldname])}),
limits:{fileSize:cfg().max_mb*1048576,files:3,fields:5},
fileFilter:(r,f,cb)=>{const ext=names[f.fieldname]?.split('.').pop();cb(null,!!ext&&f.originalname.toLowerCase().endsWith('.'+ext))}
}).fields(Object.keys(names).map(name=>({name,maxCount:1})))(req,res,e=>e?res.status(400).json({error:'تعذّر الرفع أو الملف أكبر من المسموح'}):next())};
