const {sh}=require('./validator');
module.exports=async({dir,out,pw,bundle})=>{const o={timeout:18e5,env:{...process.env,P12PW:pw,BUNDLE:bundle}};
if(process.platform==='darwin')await sh('bash',[__dirname+'/scripts/sign-app.sh',dir,out],o);
else await sh('zsign',['-k',dir+'/cert.p12','-p',pw,'-m',dir+'/profile.mobileprovision',...(bundle?['-b',bundle]:[]),'-o',out,dir+'/app.ipa'],o);
await sh('bash',[__dirname+'/scripts/verify.sh',out],o)};
