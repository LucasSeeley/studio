// node rig.js s_brick  -> web/chars/s_brick.glb + check image
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const n=process.argv[2];const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--allow-file-access-from-files','--enable-unsafe-swiftshader','--js-flags=--max-old-space-size=6000']});
const p=await b.newPage({viewport:{width:1600,height:900}});p.on('console',m=>{if(/STAGE/.test(m.text()))console.log(m.text())});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(!/GL Driver|GPU stall/.test(m.text()))console.log(m.text())});
await p.goto('file://'+__dirname+'/web/rig.html?n='+n+(process.env.RIGQ||''));await p.waitForFunction('window.done',null,{timeout:900000});
console.log(JSON.stringify(await p.evaluate(()=>window.info)));
const imgs=await p.evaluate(()=>check([['bind',0,0],['Idle',1.2,0],['Walk',0.3,0],['Walk',0.8,0],['TPose',0,0]]));
imgs.forEach((im,i)=>fs.writeFileSync('/tmp/claude-0/s/979662946243/scratchpad/rig_'+n+'_'+i+'.jpg',Buffer.from(im.split(',')[1],'base64')));
if(process.argv[3]==='export'){const g=await p.evaluate(()=>exportGLB());fs.writeFileSync(__dirname+'/web/chars/'+n+'.glb',Buffer.from(g,'base64'));console.log('exported');}
await b.close();})();
