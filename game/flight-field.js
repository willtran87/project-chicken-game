// A jump seen from the air is a straight line down the strip, so watch her
// shadow. The further it runs from her, the higher she is. The ramp, metre
// lines and bird all use the metres in the simulated flight.
(() => {
'use strict';
const C=CTL,M=C.mown,{clamp,mix,smooth}=M,{sin,cos,exp,PI,abs,round,floor,min,max}=Math;
// Keep the simulated coordinates, but give the ten wingbeat samples a
// longer share of screen time. All cues use the same takeoff and touchdown.
const touchdown=.76;
const runShare=v=>v.replay?(v.plan.sprint ? .15 : .2):0;
function strokeWindow(shot){
  const n=shot.path.length-1,b=shot.beat,count=min(10,n-b);
  return {n,b,count,start:.78*b/n,end:.78*(b+count)/n+.22};
}
function flightStep(shot,t){
  const {n,b,count,start,end}=strokeWindow(shot);
  if(t<start)return t*n/.78;
  if(t<end)return b+(t-start)/(end-start)*count;
  return min(n,(t-.22)*n/.78);
}

// ---- The strip. `line` is where a jump is measured from.
const wide={line:134,row:250,r:36,size:140,room:540,scales:[27,18,12],tall:118,ramp:1.6,run:94,
  pace:[[70,364],[160,364]],angle:[[288,364],[372,364],[456,364]],go:[606,358,60],cues:[[150,354],[360,354],[570,354]],most:60,pick:[34,42],gate:[92,134,176],
  sock:[642,202,1.8],props:[['bales',330,56,1.5,0,2],['oak',706,96,2.3],['oak',724,440,2.2]],
  few:[[218,318,0],[520,316,3],[688,310,2]],
  many:M.flock(332,52,692,13)};
const tall={edge:384,line:84,row:300,r:29,size:98,room:304,scales:[15.2,10.1,6.7],tall:86,ramp:1.05,run:48,
  pace:[[128,408],[272,408]],angle:[[70,506],[200,506],[330,506]],go:[200,622,70],cues:[[94,436],[200,560],[306,436]],most:84,pick:[37,45],gate:[54,84,112],
  sock:[362,262,1.15],props:[['oak',398,716,1.5],['oak',2,734,1.7]],
  few:[[22,370,0,40],[378,370,3,40]],
  many:M.flock(372,24,376,9,{rows:3,size:44})};
const squat={...tall,row:322,pace:[[128,420],[272,420]],angle:[[70,510],[200,510],[330,510]],go:[200,612,62],cues:[[94,452],[200,560],[306,452]],most:76,
  sock:[362,286,1.15],few:[[22,392,0,40],[378,392,3,40]]};
const layout=canvas=>{const v=M.view(canvas);return v.tall?v.small?squat:tall:wide};
const scaleFor=(l,far)=>l.scales.find(s=>far*s<=l.room)||l.scales.at(-1);
// How far off her shadow falls. The first few metres count for the most.
const gapOf=(l,metres)=>l.tall*(1-exp(-max(0,metres)/4.4));
const cueSize=(l,options)=>{
  const best=max(...C.flight.cues.map(c=>options[c].distance));
  return C.flight.cues.map(c=>round(l.most*max(.68,1-1.9*(1-options[c].distance/best))));
};
function scene(l,px,{mode,weather,plan,options,sprintReady}){
  const {line,row,r}=l,cut=[['strip',line-74*(l===wide?1:.62),row,min(line+l.room+22,l===wide?690:388),row,r]],chalk=[];
  const go=(x,y,size,to,on)=>{
    cut.push(['spot',x,y,size]);
    if(to)cut.push(['strip',x,y,...to,l===wide?6:5]);
    if(on)chalk.push(['ring','1389b0',l===wide?3:2.4,x,y+4,size-8]);
  };
  if(mode==='setup'){
    [false,true].forEach((sprint,i)=>{
      const on=plan.sprint===sprint;
      if(!sprint||sprintReady)go(...l.pace[i],l.pick[+on],on&&[l.gate[i?1:0]-10,row+r-4],on);
    });
    C.flight.angles.forEach((a,i)=>{const on=plan.angle===a,[x]=l.angle[i];go(...l.angle[i],l.pick[+on],on&&[l===wide?mix(x,l.gate[2]+40*i,.3):x,row+r-4],on)});
    const [x,y,size]=l.go;
    go(x,y,size,l===wide?[x,row]:l.angle[C.flight.angles.indexOf(plan.angle)]);
  }else if(mode==='cue')cueSize(l,options).forEach((size,i)=>go(...l.cues[i],size,[l===wide?mix(l.cues[i][0],360,.12):l.cues[i][0],row+r-4]));
  for(let m=0;m*px<=l.room+4;m++){
    const x=line+m*px,five=m%5===0;
    if(!five&&px<9)continue;
    chalk.push(['line',m?'fffbea':'d8362c',five?m?2.4:3.4:1,x,row+(five?-r+5:r*.5),x,row+r]);
  }
  const lip=gapOf(l,weather.height)/(50.3*l.ramp);
  return {cut,chalk,crowd:mode==='run'||mode==='air'?l.many:l.few,
    props:[['ramp',line-l.ramp*32,row+l.r*.3,l.ramp,0,+lip.toFixed(2)],['sock',...l.sock,0,weather.wind],...l.props]};
}
const scenes=new Map();
function sceneOf(l,px,look){
  const {mode,weather,plan,options,sprintReady}=look,played=mode==='run'||mode==='air';
  const key=[l.size,px,played?'play':mode,weather.wind,weather.height,...(mode==='setup'?[plan.sprint,plan.angle,sprintReady]:mode==='cue'?cueSize(l,options):[])].join();
  if(!scenes.has(key)){if(scenes.size>30)scenes.clear();scenes.set(key,scene(l,px,look))}
  return scenes.get(key);
}
// ---- How she holds herself. The sun sees her wings as a fan of feathers.
function poseOf(action,i){
  if(['run','idle','emote'].includes(action))return {pose:{action,frame:i,yaw:1.4},beat:0};
  const t=i/10,wave=sin(i*PI/4),flap=['early','crest','flare'].includes(action);
  const down=sin(PI*t),touch=action==='land'||action==='stumble',fall=action==='stumble';
  const pitch=flap?({early:-.4,crest:.12,flare:-.49}[action])*down:touch?(fall?.86:.19)*down:action==='climb'?-.28:.18;
  const spread=touch?.16+(fall?1.52:1)*(1-t):flap?1.38+1.13*sin(PI*(2*t+.05)):1.7+.5*wave;
  const motion={pitch,rise:touch?-8*down:0,feet:touch?0:action==='flare'?9*(1-t):10,spread,
    bank:fall?.56*down:.14*wave,dip:-pitch*.6,look:-.08,tuck:touch?4*down:1,gape:flap||fall?2:0};
  return {pose:{action,frame:i,yaw:1.4,motion,...(fall?{expression:'surprised'}:{})},beat:clamp((spread-.2)/2.3),motion};
}
function flag(f,l,x){
  const y=l.row-l.r*.35,h=l.size*.22;
  f.fall('plain',(g,{X,Y,u})=>{
    g.fillRect(X(x),Y(y-h*2.35),max(1,round(1.6*u)),round(h*2.35*u));
    g.beginPath();g.moveTo(X(x),Y(y-h*2.35));g.lineTo(X(x+h*.8),Y(y-h*1.9));g.lineTo(X(x),Y(y-h*1.4));g.fill();
  });
  f.put(y,(g,{X,Y,u})=>{
    f.box('#6c3e28',X(x),Y(y-h),2*u,h*u);
    for(let j=0;j<h*.8;j+=1/u)f.box(j<3?'#f0665a':'#c4312c',X(x+2+j),Y(y-h+j*.3),1,(h*.52-j*.6)*u);
  });
}
function paint(canvas,look){
  const {field,weather,shot,plan,phase,time,mode,leader,places,index=0,options}=look,still=!!C.ui.prefs.calm;
  if(places)return void M.podium(canvas,{time,places,teams:field.map(b=>[b.id])});
  if(mode==='selection')return void M.waiting(canvas,{time,ids:[field[0].id]});
  const l=layout(canvas),flying=mode==='air',running=mode==='run',ready=mode==='cue',{line,row}=l;
  const px=scaleFor(l,max(shot.distance,leader)/10),f=M.begin(canvas,sceneOf(l,px,look),time);
  if(!running&&!flying&&!ready)M.soon(canvas,sceneOf(l,px,{...look,mode:'run'}));
  if(!f)return null;
  const {box,X,Y,u}=f,b=C.ui.s.birds[field[index].id];
  const points=shot.path,progress=clamp(phase/touchdown),step=flightStep(shot,progress);
  const at=floor(step),p=points[at],next=points[at+1]||p;
  const dist=p.x+(next.x-p.x)*(step-at),run=running?phase*(.38+.62*phase):ready?1:0;
  const altitude=flying?p.y+(next.y-p.y)*(step-at):weather.height*clamp((run*l.run-4)/(l.run-4));
  const x=flying?line+dist*px:line-l.run*(1-run),gap=gapOf(l,altitude),up=gap*.3,y=row;
  const cue=plan.cue,strokeTime=step-shot.beat,landed=flying&&progress>=1,beating=flying&&!landed&&strokeTime>=0&&strokeTime<10;
  // The wind, in bits of straw.
  if(weather.wind&&!still)f.put(-1e4,g=>{
    const dir=Math.sign(weather.wind),W=l===wide?720:400;
    g.globalAlpha=.5;
    for(let j=0;j<9;j++){
      const s=(j*137+time*(26+20*abs(weather.wind)))%(W+60)-30,w=12+7*abs(weather.wind)+j%3*6;
      box('#fff3c8',X(dir>0?s:W-s),Y(row-150+(j*61%178)+sin(time*1.3+j)*4),w*u,1.5*u);
    }
    g.globalAlpha=1;
  });
  // Where her shadow has run, or will if she flaps at the top.
  const track=points.filter((q,i)=>i%5===0&&(!flying||i<=at));
  f.put(-9e3,()=>{for(const q of track){
    const a=X(line+q.x*px),c=Y(row-gapOf(l,q.y)),n=max(2,round(2.6*u));
    box('#5b321f',a-1,c-1,n+2,n+2);box(flying?'#ffda44':'#fffbe1',a,c,n,n);
  }});
  if(!flying){
    const to=line+shot.distance*px/10;
    f.ring('#1389b0',to,row,l.r*.74,2.6);f.ring('#1389b0',to,row,l.r*.3,2.2);
  }
  if(leader)flag(f,l,line+leader*px/10);
  const settle=clamp((phase-touchdown)/(1-touchdown));
  const action=running?'run':!flying?'idle':landed?(shot.tumble?'stumble':'land'):beating?cue:next.y>p.y?'climb':'glide';
  const frame=running?floor(run*(plan.sprint?32:25))%8:beating?round(strokeTime):
    landed?round(min(1,settle*1.35)*10):still?0:flying?floor(time*6)%8:floor(time*1.7)%4*2;
  const {pose,beat,motion}=poseOf(action,frame),air=flying?smooth(0,1.3,altitude):0,lift=gap/l.tall;
  f.bird(b,x,y,{size:l.size,up,away:gap,long:mix(1,.6,air),drift:l.size*.16*air,side:index?'theirs':'mine',slot:'flight',pose,
    shade:motion&&air>.2?{motion:{...motion,spread:.2,bank:.1}}:undefined});
  if(air>.2)f.wings(index?'theirs':'mine',x+l.size*.12,row-gap,l.size*mix(.6,1,air),beat);
  if((running&&plan.sprint||running&&run>.5)&&!still)f.over(()=>M.chaff(box,f.v,x-l.size*.12,y-up+4,{time,n:plan.sprint?13:6,wide:l.size*.32,seed:2}));
  if(flying&&!landed&&!still)f.put(-8e3,g=>{
    // The air she has just been through.
    for(let i=0;i<8;i++){const k=i/8,w=l.size*(.09+k*.13);g.globalAlpha=.7*(1-k);box('#fffbe6',X(x-l.size*(.42+i*.13)-w),Y(y-up-l.size*(.2-.3*k*k)+(i%3-1)*l.size*.05),w*u,max(1,1.8*u))}
    g.globalAlpha=1;
  });
  for(let m=0;m*px<=l.room+4;m+=px<9?10:5)f.say('m'+m,m+' m',min(line+m*px,l.edge??1e4),row+l.r+l.size*.075,'mwMetre');
  if(flying){
    const side=x-l.size*.5>l.size*.42?-1:1,mark=line+shot.mark*px/10,markX=x+(mark-x)*clamp((settle-.12)/.55);
    if(landed){
      f.over(()=>{for(let j=0;j<22;j++)box(j%2?'#ffe897':'#c67436',X(x+cos(3*j)*settle*l.size*.44),Y(row-sin(settle*PI)*(5+j)*l.size/90),2*u,2*u)});
      f.put(-7e3,()=>{
        if(shot.tumble)box('#a5402e',X(markX),Y(row+l.r*.62),(x-markX)*u,3*u);
        box('#1a4f86',X(markX)-2*u,Y(row-l.r*.86),4*u,l.r*1.72*u);box('#fffee9',X(markX)-u,Y(row-l.r*.86),2*u,l.r*1.72*u);
      });
    }
    f.say('metres',landed?shot.tumble&&settle<.58?'Tumble':(shot.mark/10).toFixed(1)+' m':dist.toFixed(1)+' m',x+side*l.size*.72,y-up-l.size*.2,'mwBig');
    if(beating)f.say('beat',({early:'Lift',crest:'Push',flare:'Brake'})[cue],x+side*l.size*.72,y-up+l.size*.02,'');
  }
  f.show({cheer:landed&&!shot.tumble&&settle>.1,calm:still});
  if(mode==='setup')M.pin(canvas,[...['steady','sprint'].map((k,i)=>['[data-do="flightPace:'+k+'"]',...l.pace[i],l.pick[+(plan.sprint===!!i)]]),
    ...C.flight.angles.map((a,i)=>['[data-do="flightAngle:'+a+'"]',...l.angle[i],l.pick[+(plan.angle===a)]]),['[data-do="flightRun"]',...l.go]]);
  if(ready)M.pin(canvas,cueSize(l,options).map((r,i)=>['[data-do="flightCue:'+C.flight.cues[i]+'"]',...l.cues[i],r]));
  return {x:round(x),y:round(y-up),line,shadow:round(row-gap),action,metres:flying?round(dist*10)/10:0,altitude:round(altitude*10)/10,
    wingbeat:beating,mark:landed?shot.mark/10:undefined};
}
C.flightField={paint,strokeWindow,touchdown,runShare};
})();
