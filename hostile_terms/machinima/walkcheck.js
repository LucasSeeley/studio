const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const n=process.argv[2];const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--allow-file-access-from-files','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1600,height:900}});await p.goto('file://'+__dirname+'/web/rig.html?n='+n);await p.waitForFunction('window.done',null,{timeout:300000});
const T=[];const TT=process.env.TT?JSON.parse(process.env.TT):null;if(TT)TT.forEach(x=>T.push(x));else for(const ang of [0,Math.PI/2])for(let i=0;i<6;i++)T.push(['Walk',i*0.18,0,ang]);
if(process.argv[3])await p.evaluate(()=>dbgColor());const imgs=await p.evaluate(t=>check(t),T);imgs.forEach((im,i)=>fs.writeFileSync('/tmp/wk_'+i+'.jpg',Buffer.from(im.split(',')[1],'base64')));await b.close();})();
