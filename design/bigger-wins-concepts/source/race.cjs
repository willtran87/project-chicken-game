// node pack.cjs <url> <state.json> <out> name:WxH:mode[:day] …   mode: gate | run | line | four | fourline
const {chromium}=require('playwright'),fs=require('fs');
const [url,state,out,...jobs]=process.argv.slice(2);
(async()=>{
  const b=await chromium.launch();fs.mkdirSync(out,{recursive:true});
  await Promise.all(jobs.map(async job=>{
    const [name,size,mode]=job.split(':'),[width,height]=size.split('x').map(Number),p=await b.newPage({viewport:{width,height}});
    p.setDefaultTimeout(40000);p.on('pageerror',e=>console.log(name,'ERR',e.message));await p.route(/\.(mp3|wav)$/,r=>r.abort());
    await p.goto(url+'#/play');await p.waitForFunction(()=>window.CTL?.ui?.s&&!CTL.ui.busy&&CTL.racing.geo);
    const info=await p.evaluate(async({mode,raw})=>{
      const C=CTL,s=JSON.parse(raw),u=C.ui;s.revision=u.s.revision;u.s=s;
      if(s.phase==='yard')C.transact(s,{type:'lock',plan:{bird:s.owners[0].roster[0],bank:[],drill:null}});
      C.transact(s,{type:'compete',tactic:-1});
      const div=s.owners[0].div,ids=s.divisions[div],today=s.matches.filter(m=>m.season===s.season&&m.day===s.day&&ids.includes(m.a)&&(s.day<8));
      const mine=today.find(m=>!m.a||!m.b),rest=today.filter(m=>m!==mine),tier=Math.floor(div/2);
      const birds=[s.birds[mine.x],s.birds[mine.y]],n=mine.b===0?1:0,four=mode.startsWith('four');
      const upright=innerWidth<innerHeight;
      const others=(four?rest.slice(0,1):rest).flatMap(m=>[0,1].map(j=>({bird:s.birds[j?m.y:m.x],owner:j?m.b:m.a,won:m.heats[0]===(j?m.b:m.a),m})));
      const F=innerWidth/innerHeight>1.2?1:.8,near=C.racing.geo.near,far=C.racing.geo.far;
      Object.assign(near,four?{y:112,size:196*F}:{y:98,size:172*F});Object.assign(far,four?{y:62,size:172*F}:{y:64,size:152*F});
      const rows=four?[[.86,34,160,1.05],[.07,142,218,.62]]:upright?[[.84,14,112],[.15,30,122],[.9,48,130],[.12,82,150],[.8,122,176],[.3,146,190]]:[[.46,12,116],[.86,24,122],[.07,36,130],[.9,122,172],[.09,134,182],[.42,148,192]];
      const gate=four?[[.6,34,150],[.27,146,214]]:[[.62,12,112],[.57,27,122],[.52,44,132],[.33,118,172],[.28,136,184],[.23,154,196]];
      const line=four?[[.52,30,150],[.12,142,214]]:[[.52,14,112],[.2,28,122],[.36,42,130],[.1,86,152],[.93,116,172],[.18,146,190]];
      const spot=mode.includes('line')?line:mode.includes('gate')?gate:rows;
      const list=others.map((o,i)=>({...o,i:i+1,x:spot[i][0],y:spot[i][1],size:spot[i][2]*F,shade:spot[i][3],scarf:s.owners[o.owner].scarf??o.owner%8,still:mode.includes('gate')}));
      C.racing.pack=list;
      document.querySelectorAll('dialog[open]').forEach(d=>d.close());
      const el=document.createElement('div');el.id='shot';el.style.cssText='position:fixed;inset:0;z-index:99999;overflow:hidden';
      el.innerHTML=C.racing.markup();el.firstChild.style.cssText='position:absolute;inset:0';document.body.append(el);
      await new Promise(done=>{if(C.racing.prepare(mine.course,tier,s.day,false,done))done()});
      const lead=mine.heats[0]===mine.a?0:1,[pct,rx,t,stage]=mode.includes('line')?[1,.05,1500,'heat']:mode.includes('gate')?[0,0,300,'intro']:[.74,0,1000,'heat'],k=mode.includes('run')||mode==='four'?2:0;
      window.requestAnimationFrame=()=>0;
      C.studio.exact(()=>C.racing.paint(el.firstChild,mine,birds,tier,s.day,k,k?(mine.heats[2]===mine.a?0:1):lead,pct,rx,t,stage));
      const H=n=>mine.heats.slice(0,k).filter(h=>h===(n?mine.b:mine.a)).length,score=m=>[m.a,m.b].map(o=>m.heats.slice(0,k).filter(h=>h===o).length).join(' – ');
      const css='.pq{position:absolute;font:400 26px/1 var(--display);color:#fff6da;background:#2a1230ee;white-space:nowrap}.pq b{font-weight:400;color:#ffd75e}.pqTop{left:50%;top:20px;transform:translateX(-50%);display:flex;gap:44px;align-items:center;padding:13px 26px 15px;font-size:30px;border-bottom:3px solid #ffdf9a;border-left:8px solid #13a5c8;border-right:8px solid #8a5ad0}.pqTop b{font-size:38px}.pqRow{left:50%;top:92px;transform:translateX(-50%);display:flex;gap:10px;background:none}.pqRow span{background:#2a1230d8;padding:8px 14px 10px;font-size:19px;color:#ecdcc8}.pqRow b{margin:0 8px}.pqTag{transform:translate(-50%,-100%);padding:7px 14px 9px;font-size:24px;border-left:6px solid var(--c)}.pqSkip{right:20px;bottom:20px;padding:14px 26px 16px;font-size:24px}.pqPl{left:50%;top:20px;transform:translateX(-50%);display:flex;background:none;gap:8px}.pqPl span{background:#2a1230ee;padding:11px 18px 13px;font-size:26px;display:flex;gap:14px;align-items:baseline;border-bottom:3px solid transparent}.pqPl span.me{background:#ffcf4a;color:#33140f;border-color:#a8590f}.pqPl span.me b{color:#33140f}.pqPl i{font-style:normal;font-size:19px;opacity:.85}@media(max-width:600px){.pqTop{font-size:22px;gap:20px;padding:10px 14px 12px}.pqTop b{font-size:28px}.pqRow{top:74px;gap:5px;width:100%;justify-content:center}.pqRow span{font-size:12.5px;padding:6px 7px}.pqRow b{margin:0 3px}.pqTag{font-size:19px;padding:5px 10px 7px}}';
      const tagAt=j=>{const t=el.firstChild.children[1+j];return [parseFloat(t.style.left),parseFloat(t.style.top)]},tall=(j,f)=>f*innerHeight/450*(innerWidth/innerHeight>1.2?1:.8)*.7;
      let html='<style>'+css+'</style>';
      if(four){const pts=[['1st',others[0].bird.name,5],['2nd','Mabel',3,1],['3rd','Treacle',3],['4th',others[1].bird.name,1]];html+='<div class="pq pqPl">'+pts.map(([p,n,v,me])=>'<span'+(me?' class="me"':'')+'><i>'+p+'</i>'+n+'<b>'+v+'</b></span>').join('')+'</div>'}
      else html+='<div class="pq pqTop"><span>'+birds[0].name+'</span><b>'+H(0)+' – '+H(1)+'</b><span>'+birds[1].name+'</span></div><div class="pq pqRow">'+rest.map(m=>'<span>'+m.names[0]+'<b>'+score(m)+'</b>'+m.names[1]+'</span>').join('')+'</div>';
      const say=(j,text,c)=>{const [x,y]=tagAt(j);html+='<div class="pq pqTag" style="--c:'+c+';left:'+x+'%;top:calc('+y+'% - '+Math.round(tall(j,j===n?near.size:far.size))+'px)">'+text+'</div>'};
      if(!mode.includes('gate')||1){say(n,birds[n].name,"#13a5c8");say(1-n,birds[1-n].name,"#8a5ad0")}
      html+='<div class="pq pqSkip">Skip</div>';const w=document.createElement('div');w.innerHTML=html;w.style.cssText='position:absolute;inset:0;z-index:3';el.append(w);
      return {day:s.day,tier,course:C.courses[mine.course].name,you:n,birds:birds.map(b=>b.name),farms:mine.farms,heats:today.map(m=>[m.names,m.heats.map(h=>h===m.a?0:1),m.score])};
    },{mode,raw:fs.readFileSync(state,'utf8')});
    await p.waitForTimeout(100);await p.screenshot({path:out+'/'+name+'.png'});console.log(name,JSON.stringify(info));await p.close();
  }));
  await b.close();
})().catch(e=>{console.error(String(e).slice(0,500));process.exit(1)});
