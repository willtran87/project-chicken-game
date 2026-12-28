// Side view of the county fairground. The launch platform, runway markings
// and the animated bird all use the metres in the simulated flight.
(() => {
'use strict';
const C=CTL,A=C.countyArt,{P}=A,{sin,cos,PI,round,floor,min,max}=Math;
const width=480,height=202,ground=162,line=110;
const clamp=t=>max(0,min(1,t));
function box(g,c,x,y,w,h){
  g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h));
}
function oval(g,c,x,y,w,h){
  g.fillStyle=c;
  for(let j=-floor(h);j<=floor(h);j++){
    const r=round(w*Math.sqrt(1-(j/h)**2));
    g.fillRect(round(x)-r,round(y)+j,r*2+1,1);
  }
}
function stroke(g,color,x,y,a,b,d=1){
  const n=max(1,Math.ceil(Math.hypot(a-x,b-y)));
  for(let i=0;i<=n;i++)box(g,color,x+(a-x)*i/n,y+(b-y)*i/n,d,d);
}
function label(g,text,x,y,bg='#422034'){
  g.font='12px Coop, sans-serif';g.textAlign='center';
  const w=Math.ceil(g.measureText(text).width/2)+5;
  x=max(w+2,min(width-w-2,round(x)));y=round(y);
  box(g,'#371d1e',x-w-1,y-13,2*w+2,18);box(g,bg,x-w,y-12,2*w,15);
  g.fillStyle='#fff6cd';g.fillText(text,x,y);
}
function cloud(g,x,y,k){
  for(const [color,dy] of [['#c0e7ef',3],['#fffcde',0]]){
    for(const [a,b,r] of [[0,0,19],[19,1,12],[-9,-6,12],[4,-8,8],[-21,0,10]]){
      oval(g,color,x+a*k,y+(b+dy)*k,r*k,(r*.53)*k);
    }
  }
}
let scenery;
function landscape(){
  const cv=document.createElement('canvas');cv.width=width*2;cv.height=height*2;
  const g=cv.getContext('2d'),rand=A.makeRng(87);
  g.scale(2,2);
  for(let y=0;y<=125;y+=3){
    const v=y/125;
    box(g,'rgb('+round(73+167*v)+','+round(168+76*v)+','+round(226-22*v)+')',0,y,width,3);
  }
  for(const [r,c] of [[29,'#fff9b326'],[23,'#fff9b348'],[18,'#ffe893'],[16,'#fffbcd']])oval(g,c,370,41,r,r);
  cloud(g,329,55,.86);cloud(g,215,26,.56);cloud(g,459,40,1.47);cloud(g,70,53,1.3);
  for(const [j,color] of ['#88babe','#579da4','#438c7c','#70aa5a','#a0c543'].entries()){
    for(let x=0;x<width;x++){
      const h=round(92+j*10-(20-3*j)*sin(x*.019+j*4)-10*sin(.047*x+j)-A.noise(x,j*77,8)*7);
      box(g,color,x,h,1,155-h);
      if(j>1&&rand()<.23)box(g,color,x,h-2,2,3);
    }
  }
  for(const [y,h,c] of [[130,13,'#b4d14b'],[143,9,'#84b23c'],[152,21,'#e3a759'],[173,13,'#a0c93d'],[186,17,'#69922c']])box(g,c,0,y,width,h);
  for(let i=0;i<2400;i++){
    const x=rand()*width,y=131+rand()*70;
    box(g,rand()<.55?'#fff68b4a':'#69341c25',x,y,rand()*5,1);
  }
  const world=A.world(width,height,{scale:2,elevation:.22}),{at}=world;
  C.farmArt.windmill(at(419,124,-.25,.52));
  C.farmArt.rotor(at(415,92,-.25,.52),.32);
  C.farmArt.barn(at(350,126,-.55,.53));
  for(let i=0;i<25;i++){
    const x=i*20;
    if(x<323||x>447)A.tree(at(x,129,0,.27+rand()*.53),100+i,i%3===0);
    A.hedge(at(x,133,0,.68+rand()*.47),i+7);
  }
  A.fence(at(0,145,0,.72),30,22.3);
  for(let j=0;j<4;j++){
    const x=j*133;
    for(let i=0;i<4;i++)A.spectator(at(x+6+i*17,140,0,.6),i+j*5);
    A.hay(at(x+84,145,.15,.85));
    A.flower(at(x+102,147,0,.76),P.hay);
  }
  for(let j=0;j<44;j++){
    const x=j*11;
    A.hedge(at(x,203,0,.86),j+53);
    if(j%2)A.flower(at(x,204,0,.75+rand()*.35),[P.hay,P.cream,P.pink][j%3]);
  }
  g.drawImage(world.draw(),0,0,width,height);
  return cv;
}
function windsock(g,t,wind){
  const x=55,y=30,direction=wind<0?-1:1;
  box(g,'#47313c',x-2,y,4,107);box(g,'#eee1ba',x-1,y,2,107);
  oval(g,'#945031',x,y,4,4);oval(g,'#ffd451',x,y-1,3,3);
  for(let i=0;i<32;i++){
    const k=i/32,h=7-4*k,wave=sin(t*5-k*5);
    const u=x+direction*(4+i*(wind?1:.54)),v=y+k*((wind?10-2*Math.abs(wind):28)+wave*2);
    const red=floor(i/6)%2===0;
    box(g,red?'#982e32':'#b99983',u,v-h,2,2*h+1);
    box(g,red?'#ef4e31':'#fff4cc',u,v-h+1,2,1.36*h);
  }
}
function runway(g,lip,scale,leader){
  const foot=x=>lip+11*(1-x/line);
  for(let x=6;x<line;x+=24){
    const y=foot(x);
    box(g,'#593021',x-1,y,8,ground+8-y);
    box(g,'#a3562a',x,y,4,ground+7-y);
    stroke(g,'#743b27',x,y+5,x+18,ground+4,4);
    stroke(g,'#f0a34e',x,y+4,x+18,ground+3,1);
  }
  for(let x=0;x<=line;x++){
    const y=foot(x);
    box(g,'#552624',x,y-3,1,12);box(g,'#99542e',x,y+2,1,5);
    box(g,x%13?'#f8bd64':'#ab6836',x,y-2,1,4);
  }
  for(let j=0;j<8;j++)for(let k=0;k<2;k++)box(g,(j+k)%2?'#36253a':'#fffacc',line-8+k*4,lip+j*4-4,4,4);
  box(g,'#fffedc',line,ground-11,width-line,1);
  box(g,'#ffedc2',line,ground+10,width-line,2);
  for(let j=0;j*scale<width-line-5;j++){
    const x=line+j*scale;
    box(g,'#fff0c8',x,ground+(j%5?5:-10),2,j%5?6:22);
    if(j%5===0)label(g,j+'m',x,185,'#7a3b25');
  }
  if(leader){
    const x=line+leader*scale/10;
    box(g,'#6c3e28',x,ground-29,2,29);
    for(let j=0;j<16;j++)box(g,'#c4312c',x+2+j,ground-29+floor(j/3),1,11-floor(j/3)*2);
  }
}
// Render articulated poses once per bird, then reuse them across attempts.
const frames=new WeakMap();
function pose(b,action,i){
  const key=action+i;
  if(!frames.has(b))frames.set(b,new Map());
  const cache=frames.get(b);
  if(cache.has(key))return cache.get(key);
  const opt={action,frame:i,shadow:false,yaw:1.17,elevation:.16,resolution:134,span:133,pivot:.8};
  if(!['run','idle','emote'].includes(action)){
    const t=i/10,wave=sin(i*PI/4),flap=['early','crest','flare'].includes(action);
    const down=sin(PI*t),touch=action==='land'||action==='stumble',fall=action==='stumble';
    const pitch=flap?({early:-.4,crest:.12,flare:-.49}[action])*down:
      touch?(fall?.86:.19)*down:action==='climb'?-.28:.18;
    opt.motion={pitch,rise:touch?-8*down:0,feet:touch?0:action==='flare'?9*(1-t):10,
      spread:touch?.16+(fall?1.52:1)*(1-t):flap?1.38+1.13*sin(PI*(2*t+.05)):1.33+.23*wave,
      bank:fall?.56*down:.14*wave,dip:-pitch*.6,look:-.08,tuck:touch?4*down:1,gape:flap||fall?2:0};
    if(fall)opt.expression='surprised';
  }
  const sprite=C.sprite(b,opt);cache.set(key,sprite);return sprite;
}
function bird(g,b,x,y,action,frame,size=81){
  g.drawImage(pose(b,action,frame),round(x-size/2),round(y-size*.8),size,size);
}
function podium(g,field,places,t){
  const order=[0,1,2,3].sort((a,b)=>places[a]-places[b]);
  for(const [j,i] of order.entries()){
    const x=[222,132,312,399][j],rank=places[i],h=[0,48,33,20,0][rank],y=ground-h;
    if(h){
      box(g,'#613026',x-44,y-2,89,h+11);box(g,['','#ffc52c','#cedfe5','#d78149'][rank],x-42,y,85,h+7);
      box(g,'#fff4c1',x-42,y,85,4);
      g.textAlign='center';g.font='19px Coop, sans-serif';g.fillStyle='#633623';g.fillText(rank,x,y+15+h/2);
    }
    oval(g,'#40243155',x,y,24,3);
    bird(g,C.ui.s.birds[field[i].id],x,y,rank===1?'emote':'idle',floor(t*5+i)%8,103);
    label(g,i?'#'+(i+1):'YOU',x,y-63,i?'#683a24':'#185d91');
  }
  for(let j=0;j<60;j++)box(g,['#fffac4','#ffc314','#d84328','#6ee0db'][j%4],(j*73+10*sin(j+t))%width,(j*47+t*33)%height,3,2);
}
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
function gusts(g,t,wind){
  if(!wind)return;
  const dir=Math.sign(wind);
  for(let j=0;j<6;j++){
    const x=102+((j*131+t*(27+15*Math.abs(wind)))%348),y=17+j*11;
    const u=dir>0?x:565-x;
    stroke(g,'#f8ffffa0',u,y,u-dir*(9+4*Math.abs(wind)),y);
    stroke(g,'#f8ffffa0',u,y,u-dir*3,y-2);
  }
}
function paint(canvas,{field,weather,shot,plan,phase,time,mode,leader,places,index=0}){
  const g=canvas.getContext('2d'),b=C.ui.s.birds[field[index].id];
  g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=false;
  scenery??=landscape();g.drawImage(scenery,0,0,width,height);
  if(places){podium(g,field,places,time);return null}
  const flying=mode==='air',running=mode==='run',ready=mode==='cue';
  const scale=min(17,330/Math.max(shot.distance/10,leader/10),98/shot.apex);
  const lip=ground-weather.height*scale;
  gusts(g,time,weather.wind);windsock(g,time,weather.wind);runway(g,lip,scale,leader);
  const points=shot.path,progress=clamp(phase/touchdown),step=flightStep(shot,progress);
  const at=floor(step),end=flying?at:points.length-1;
  const p=points[at],next=points[at+1]||p;
  const dist=p.x+(next.x-p.x)*(step-at),altitude=p.y+(next.y-p.y)*(step-at);
  const start=38,run=running?phase*(.38+.62*phase):ready?1:0;
  const x=flying?line+dist*scale:start+(line-start)*run;
  const y=flying?ground-altitude*scale:lip+11*(1-x/line);
  const cue=plan.cue,strokeTime=step-shot.beat,landed=flying&&progress>=1;
  const beating=flying&&!landed&&strokeTime>=0&&strokeTime<10;
  for(let j=0;j<=end;j+=4){
    const dot=points[j],u=line+dot.x*scale,v=ground-dot.y*scale;
    box(g,'#51313b91',u-1,v-1,4,4);box(g,flying?'#ffda44':'#fffbe1',u,v,2,2);
  }
  if(!flying){
    const target=line+shot.distance*scale/10;
    oval(g,'#a53e28',target,ground,13,5);oval(g,'#fff5ce',target,ground,10,4);oval(g,'#d34022',target,ground,5,2);
  }
  if(running){
    const a=plan.angle*PI/180;
    for(let d=4;d<52;d+=5)box(g,'#fff951',line+d*cos(a),lip-d*sin(a),3,3);
    label(g,plan.angle+'°',line+58*cos(a),lip-58*sin(a)-6,'#165b9d');
    if(plan.sprint)for(let j=0;j<9;j++){
      const u=(phase*3+j/9)%1;
      box(g,j%2?'#ffea90':'#fffad6',x-u*47,y-3-sin(u*PI)*(4+j*1.45),6,2);
    }
  }
  const settle=clamp((phase-touchdown)/(1-touchdown));
  const action=running?'run':!flying?'idle':landed?(shot.tumble?'stumble':'land'):
    beating?cue:next.y>p.y?'climb':'glide';
  const frame=running?floor(run*(plan.sprint?32:25))%10:beating?round(strokeTime):
    landed?round(min(1,settle*1.35)*10):floor(time*6)%8;
  oval(g,'#42253959',x,flying?ground:y,max(8,22-(flying?altitude*2:0)),3.2);
  bird(g,b,x,y,action,frame,88);
  if(flying&&strokeTime>=0){
    const beat=points[shot.beat],bx=line+beat.x*scale,by=ground-beat.y*scale;
    if(beating){
      const k=strokeTime/10;
      // Air displaced by lift, forward thrust or braking.
      const angle=cue==='early'?PI*.58:cue==='crest'?PI*.96:PI*.32;
      for(let i=-3;i<=3;i++){
        const a=angle+i*.14,dx=cos(a),dy=sin(a),r=25+k*23;
        stroke(g,'#32889a',x+r*dx,y-23+r*dy,x+(r+10)*dx,y-23+(r+10)*dy,3);
        stroke(g,'#fffbd2',x+r*dx,y-23+r*dy,x+(r+10)*dx,y-23+(r+10)*dy,2);
      }
      label(g,({early:'Lift',crest:'Push',flare:'Brake'})[cue],x+(x>370?-66:66),max(17,y-39),'#155788');
    }
    if(!landed||!shot.tumble){
      oval(g,'#184c81',bx,by,5,5);oval(g,'#fff3a5',bx,by,3,3);
    }
  }
  if(landed){
    for(let j=0;j<22;j++)box(g,j%2?'#ffe897':'#c67436',x+cos(3*j)*settle*39,ground-sin(settle*PI)*(5+j),2,2);
    const marked=line+shot.mark*scale/10;
    const markX=x+(marked-x)*clamp((settle-.12)/.55);
    if(shot.tumble){
      box(g,'#85291c',markX,ground+3,x-markX,6);
      for(let j=markX;j<x-3;j+=6)box(g,'#ffad63',j,ground+4,3,3);
    }
    box(g,'#fffee9',markX-2,ground-9,4,20);box(g,'#184c81',markX-1,ground-8,2,18);
    label(g,shot.tumble&&settle<.58?'Tumble':(shot.mark/10).toFixed(1)+' m',markX,y-59,shot.tumble?'#9b3825':'#1b7046');
  }
  return {x:round(x),y:round(y),action,metres:flying?round(dist*10)/10:0,altitude:flying?round(altitude*10)/10:weather.height,
    wingbeat:beating,mark:landed?shot.mark/10:undefined};
}
C.flightField={width,height,paint,strokeWindow,touchdown,runShare,backdrop:()=>scenery??=landscape()};
})();
