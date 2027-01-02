// Po zbudowaniu gry: node tools/kafle_tlo.cjs
const {chromium}=require('playwright');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const {join}=require('node:path');
const pakiet=require('esbuild').buildSync({entryPoints:[join(__dirname,'../src/kafelTlo.js')],bundle:true,format:'esm',write:false,nodePaths:[join(__dirname,'node_modules')]}).outputFiles[0].text;
const server=createServer(async(req,res)=>{
  if(req.url==='/'){res.setHeader('Content-Type','text/html');return res.end('<body></body>');}
  if(!/^\/(watek\.js|src\/kafel(Tlo|Dane)\.js|data\/c\/-?\d+_-?\d+\.bin)$/.test(req.url)){
    res.writeHead(404);return res.end();
  }
  try{
    res.setHeader('Content-Type',req.url.endsWith('.js')?'application/javascript':'application/octet-stream');
    if(req.url==='/src/kafelTlo.js')return res.end(pakiet);
    res.end(await readFile(join(__dirname,'..',req.url)));
  }catch{res.writeHead(404);res.end();}
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
  try{
    const p=await b.newPage();
    await p.goto('http://127.0.0.1:'+server.address().port);
    // Opcjonalny pomiar łącznego czasu zadań głównego wątku dla czterech kafli.
    // Pomijamy pierwszą parę (rozgrzewka). To nie jest pomiar FPS ani opóźnienia sieci.
    if(process.argv.includes('--czas')){
      const c=await p.context().newCDPSession(p);
      await c.send('Performance.enable');
      const czas=async()=> (await c.send('Performance.getMetrics')).metrics.find(x=>x.name==='TaskDuration').value;
      const wyniki=[[],[]];
      for(const tryb of [0,1,1,0,0,1,1,0,0,1,1,0,0,1]){
        const t=await czas();
        await p.evaluate(async t=>{
          const f=t?(await import('/src/kafelTlo.js')).loadTile:(await import('/src/kafelDane.js')).daneKafla;
          await Promise.all(['3_1','4_2','5_2','10_2'].map(k=>f('data/c/'+k+'.bin',512,400)));
        },tryb);
        wyniki[tryb].push((await czas()-t)*1000);
      }
      for(const [i,w] of wyniki.entries()){
        w.shift();
        w.sort((a,b)=>a-b);
        console.log(i?'W tle':'Lokalnie','mediana TaskDuration (ms)',((w[2]+w[3])/2).toFixed(1),w.map(v=>v.toFixed(1)));
      }
    }
    console.log(await p.evaluate(async()=>{
      const {loadTile,wyprzedzenie}=await import('/src/kafelTlo.js');
      const {daneKafla}=await import('/src/kafelDane.js');
      const fetch0=window.fetch;
      let lokalne=0;
      window.fetch=(...args)=>{lokalne++;return fetch0(...args)};
      const pliki=['3_1','4_2','5_2','10_2'].map(k=>'data/c/'+k+'.bin');
      const wyniki=await Promise.all(pliki.map(url=>loadTile(url,512,400)));
      if(lokalne)throw Error('Nieoczekiwany powrót na główny wątek');
      function porownaj(a,b,k){
        if(a===b)return;
        if(!a||!b||a.length!==b.length)throw Error(k+' rozmiar');
        for(let i=0;i<a.length;i++)if(a[i]!==b[i])throw Error(k+' '+i+' '+a[i]+' '+b[i]);
      }
      for(let i=0;i<pliki.length;i++){
        const a=wyniki[i],b=await daneKafla(pliki[i],512,400);
        for(const k of ['ids','light','lak','brzeg'])porownaj(a[k],b[k],k);
        if(JSON.stringify(a.bin.head)!==JSON.stringify(b.bin.head))throw Error('nagłówek');
        for(const k of ['a','n'])porownaj(a.bud?.[k],b.bud?.[k],'bud.'+k);
        b.grunt.forEach((g,j)=>{
          for(const k of ['a','n','ix','la'])porownaj(a.grunt[j][k],g[k],k);
          if(a.grunt[j].ix.buffer!==a.bin.buf)throw Error('kopia indeksów');
        });
      }
      let pobrano=0;
      const kolejka=wyprzedzenie(async(i,j)=>{pobrano++;return i+j;});
      kolejka.zamow(1,2,3);kolejka.zamow(1,2,3);kolejka.zamow(2,3,4);kolejka.zamow(3,5,6);
      if(pobrano!==2||await kolejka.wez(1,2,3)!==5||pobrano!==2)throw Error('Limit lub powtórne wczytanie');
      window.Worker=undefined;
      const awaryjny=await import('/src/kafelTlo.js#bez');
      porownaj((await awaryjny.loadTile(pliki[0],512,400)).light,wyniki[0].light,'bez Worker');
      return 'OK '+pliki.join(', ')+' oraz ścieżka rezerwowa';
    }));
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
