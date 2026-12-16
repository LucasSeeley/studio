const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();for(const [w,h,n] of [[390,844,'phone'],[1400,900,'desktop']]){const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});await p.goto('http://localhost:8000/dashshot/harness.html');await p.waitForSelector('body[data-ready]');await p.waitForTimeout(500);await p.screenshot({path:'out/'+n+'.png',fullPage:true});
 const ov=await p.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth);if(n==='phone'){await p.evaluate(()=>{const d=document.querySelectorAll('details');if(d[0])d[0].open=true;});await p.screenshot({path:'out/phone_open.png'});}
 require('fs').writeFileSync('out/'+n+'.txt',JSON.stringify({errs,overflowX:ov}));}
await b.close();})();
