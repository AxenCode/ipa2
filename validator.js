const {execFile}=require('child_process'),fs=require('fs'),plist=require('plist'),bplist=require('bplist-parser');
const sh=(c,a,o={})=>new Promise((ok,no)=>execFile(c,a,{maxBuffer:5e7,encoding:'buffer',...o},(e,out)=>e?no(e):ok(out)));
const fail=m=>{throw Object.assign(Error(m),{public:true})};
async function ipa(file){const size=/(\d+) bytes uncompressed/.exec(await sh('unzip',['-Z','-t',file]));
if(!size||+size[1]>6e9)fail('ملف IPA غير صالح');
const n=String(await sh('unzip',['-Z1',file])).split('\n').find(x=>/^Payload\/[^/]+\.app\/Info\.plist$/.test(x));if(!n)fail('ملف IPA لا يحتوي تطبيقاً');
const b=await sh('unzip',['-p',file,n.replace(/[[\]*?\\]/g,'\\$&')]);
const p=b.subarray(0,6).toString()==='bplist'?bplist.parseBuffer(b)[0]:plist.parse(b.toString());
return{name:p.CFBundleDisplayName||p.CFBundleName||'App',bundle:p.CFBundleIdentifier}}
async function cert(file,pw){const a=['pkcs12','-in',file,'-noout','-passin','env:P12PW'],o={env:{...process.env,P12PW:pw}};
await sh('openssl',a,o).catch(()=>sh('openssl',[...a,'-legacy'],o)).catch(()=>fail('كلمة مرور الشهادة أو ملف P12 غير صحيح'))}
function profile(file){const m=/<plist[\s\S]*<\/plist>/.exec(fs.readFileSync(file,'latin1'));if(!m)fail('ملف Provisioning غير صالح');
if(!(plist.parse(Buffer.from(m[0],'latin1').toString()).ExpirationDate>new Date()))fail('ملف Provisioning منتهي الصلاحية')}
module.exports={sh,ipa,cert,profile,fail};
