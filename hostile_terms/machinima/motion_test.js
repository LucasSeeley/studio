// node motion_test.js s2_brick out.mp4 : 5-second movement test video of a rigged soldier
const {chromium}=require('playwright'),{spawn}=require('child_process');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--allow-file-access-from-files','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:540,height:810}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+__dirname+'/web/motion.html?n='+process.argv[2]+(process.env.MQ||''));await p.waitForFunction('window.done',null,{timeout:120000});
const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','20',process.argv[3]],{stdio:['pipe','inherit','inherit']});
for(let i=0;i<150;i++){const d=await p.evaluate(t=>frame(t),i/30);ff.stdin.write(Buffer.from(d.split(',')[1],'base64'));}
ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();console.log('ok',process.argv[3]);})();
