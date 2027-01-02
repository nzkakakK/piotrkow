const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const audio=process.argv.includes('--audio');
const js=require('esbuild').buildSync({entryPoints:[__dirname+(audio?'/para_audio.mjs':'/para_kadr.mjs')],bundle:true,write:false,nodePaths:[__dirname+'/node_modules']}).outputFiles[0].text;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 for(const k of ['mondeo5','wrxsti']){
 const p=await b.newPage();
 p.on('console',m=>console.log(m.text().slice(0,480)));
 p.on('pageerror',console.error);
 await p.route('http://test/**',r=>{
   const url=new URL(r.request().url()).pathname;
   if(url==='/watek.js')return r.fulfill({path:path.join(__dirname,'../watek.js')});
   if(url==='/')return r.fulfill({contentType:'text/html',body:'<body></body>'});
   if(!/^\/(assets|data)\/(auta|dzwieki)\/[\w.-]+$/.test(url))return r.abort();
   return r.fulfill({path:path.join(__dirname,'..',url)});
 });
 await p.goto('http://test/');
 await p.exposeFunction('zapis',(name,url)=>{if(process.argv[2])fs.writeFileSync(path.join(process.argv[2],name+'.png'),Buffer.from(url.split(',')[1],'base64'));});
 if(process.env.KADRY)await p.evaluate(ids=>window.kadry=ids,process.env.KADRY.split(',').map(Number));
 await p.addScriptTag({content:js});
 if(audio){
   const n=process.argv.includes('--gama')?(k==='mondeo5'?5:3):1;
   for(let i=0;i<n;i++){
   const pcm=await p.evaluate(([k,i])=>window.probaAudio(k,i),[k,i]);
   if(process.argv[2]!=='--audio')fs.writeFileSync(path.join(process.argv[2],k+(i?'-'+i:'')+'.pcm'),Buffer.from(pcm,'base64'));
   }
 }else await p.evaluate(k=>window.test(k),k);
 await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
