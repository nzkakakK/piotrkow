// Izolowany pomiar rozpakowania i złożenia sieci, bez rysowania i ruchu.
const {chromium}=require('playwright'),path=require('path');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
  try{
    const p=await b.newPage();
    await p.route('http://test/**',r=>{
      const url=new URL(r.request().url()).pathname;
      if(url==='/')return r.fulfill({contentType:'text/html',body:'<body></body>'});
      if(!/^\/(src\/(siec|kafelDane)\.js|data\/w\/(siec.bin|wiadukty.json)\.gz)$/.test(url))return r.abort();
      return r.fulfill({path:path.join(__dirname,'..',url)});
    });
    await p.goto('http://test/');
    const wynik=await p.evaluate(async()=>{
      const {createSiec}=await import('/src/siec.js');
      const nodes=Array.from({length:5105},()=>[0,0]),edges=[],adj=nodes.map(()=>[]);
      const siec=createSiec({nodes,edges,adj,rules:{nowyWezel(){}},bounds:[-2800,-4000,10400,5200],
        wpiszBliskie(){},nowyKor:c=>({b:[1e9,1e9,1e9,1e9]}),podnies(){}});
      const t=performance.now(),czasy=[];let pocz=t;
      const timer=setInterval(()=>{let a=performance.now();czasy.push(a-pocz);pocz=a;},1);
      await siec.wez();czasy.push(performance.now()-pocz);clearInterval(timer);
      if(!siec.gotowa||!edges.length||edges.some(e=>!adj[e.a].includes(e)||!adj[e.b].includes(e)))throw Error('Niekompletna sieć');
      return {ms:performance.now()-t,max:Math.max(...czasy),ponad16:czasy.filter(v=>v>16.67).length,wezly:nodes.length-5105,odcinki:edges.length};
    });
    console.log(wynik);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
