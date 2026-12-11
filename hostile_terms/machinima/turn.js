const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--allow-file-access-from-files','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1600,height:900}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+__dirname+'/web/turn.html?n='+process.argv[2]);await p.waitForFunction('window.done',null,{timeout:120000});
const d=await p.evaluate(a=>shot(a),JSON.parse(process.argv[4]||'[0,1.5708,3.1416]'));
require('fs').writeFileSync(process.argv[3],Buffer.from(d.split(',')[1],'base64'));await b.close();})();
