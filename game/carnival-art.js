// The party games share the league's scenery and jointed chicken poses.
(()=>{
'use strict';
const C=CTL,D=C.carnival,{sin,cos,PI,round,floor,min,max,abs}=Math;
const colors=['#1559a4','#b02e22','#72349b','#086447'];
const ink='#361c23',paper='#fff4cb',gold='#ffce44';
const fields={worms:C.wormGarden,obstacles:C.obstacleField,flight:C.flightField,relayRace:C.relayField,tug:C.tugField};
function surface(cv,w,h){
  const g=cv.getContext('2d');
  g.setTransform(cv.width/w,0,0,cv.height/h,0,0);g.imageSmoothingEnabled=false;
  g.clearRect(0,0,w,h);
  return g;
}
function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))}
function disk(g,x,y,r,c,ry=r){
  g.fillStyle=c;g.beginPath();g.ellipse(round(x),round(y),r,ry,0,0,PI*2);g.fill();
}
function line(g,x,y,u,v,w,c){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.stroke();
}
function label(g,text,x,y,size=14,bg=ink,fg=paper){
  g.font=size+'px Coop, sans-serif';g.textAlign='center';g.textBaseline='middle';
  const w=g.measureText(text).width+9;
  rect(g,x-w/2-1,y-size/2-3,w+2,size+6,ink);
  rect(g,x-w/2,y-size/2-2,w,size+3,bg);
  g.fillStyle=fg;g.fillText(text,round(x),round(y));
}
function spark(g,x,y,t,s=1){
  for(let i=0;i<7;i++){
    const a=PI*2*i/7,r=(8+24*t)*s;
    rect(g,x+cos(a)*r,y+sin(a)*r-9*t,4*(1-t)+1,4*(1-t)+1,i%2?'#fffad0':gold);
  }
}
function bird(g,p,x,y,size,action='idle',frame=0,flip=false){
  const pic=C.obstacleField.sprite(p.bird,action,frame);
  g.save();g.translate(round(x),round(y));if(flip)g.scale(-1,1);
  g.drawImage(pic,-size/2,-size*.8,size,size);g.restore();
}
function feedback(g,p,t,x,y){
  const age=(t-p.flash)/29;
  if(age<0||age>=1)return;
  if(p.good&&!C.ui.prefs.calm)spark(g,x,y,age);
  label(g,p.effect,x,max(13,y-13*age),15,p.good?'#24642e':'#882516');
}
function garden(g,s,t){
  const c=D.cue(s),show=t>=c.show;
  for(const p of s.players){
    const i=p.id,left=i<2,x=left?150:290,y=i%2?159:84;
    const dir=left?-1:1,bx=x+dir*51,peck=t-p.last<10;
    disk(g,x,y,24,'#8b562f',10);disk(g,x,y-3,21,'#41201f',9);
    if(show&&p.spent!==c.start){
      if(c.trap){
        for(let j=0;j<8;j++)line(g,x,y-10,x+18*cos(PI*j/4),y-10+18*sin(PI*j/4),4,ink);
        disk(g,x,y-11,14,ink);disk(g,x,y-11,11,'#da291b');
        for(const k of [-1,1])line(g,x-6,y-11-6*k,x+6,y-11+6*k,3,paper);
      }else C.wormGarden.worm(g,x,y-4,t/12,c.gold,2.45);
    }else if(!show){
      for(let j=0;j<3;j++)disk(g,x-9+j*9,y-4+sin(t*.18+j)*2,2,'#f7ce80');
    }
    disk(g,bx,y+4,18,'#35112b60',5);
    bird(g,p,bx-(peck?dir*23:0),y+4,70,peck?'tuck':'idle',peck?4:0,!left);
    label(g,'P'+(i+1),bx+dir*34,y-16,16,colors[i]);
    if(p.chain>=2)label(g,'×'+p.chain,bx+dir*34,y+7,13,'#7c4410');
    feedback(g,p,t,x,y-31);
  }
  if(show)label(g,c.trap?'WAIT':c.gold?'×2':'PECK',220,111,16,c.trap?'#9e241d':'#1a693a');
}
function hurdles(g,s,t){
  const c=D.cue(s),x=92;
  for(const p of [...s.players].reverse()){
    const y=190-p.id*41,h=D.height(p,t);
    for(const gate of s.cues){
      const hx=x+(gate.hit-t)*3.55;
      if(hx>35&&hx<500)C.obstacleField.prop(g,gate.tall?'barrel':'hay',hx,y);
    }
    disk(g,x,y,16,'#461d265c',4);
    const stumble=t-p.flash<15&&!p.good;
    bird(g,p,x,y-h*.58,50,stumble?'stumble':h?'vault':'dash',stumble?floor((t-p.flash)/2):floor(t/4)%10);
    feedback(g,p,t,x+47,y-17);
  }
  if(c.hit-t>0&&c.hit-t<=31)label(g,c.tall?'HIGH JUMP':'JUMP',238,19,18,c.tall?'#99461b':'#245825');
}
function sky(g,s,t){
  const cy=D.band(t);
  const close=(89-t%90)/90;
  for(const p of s.players){
    const left=p.id*120,r=D.lane(p);
    rect(g,left,cy-r,120,2*r,'#ffd34280');
    for(const k of [-1,1]){
      rect(g,left,cy+k*r-2,120,4,'#944320');
      rect(g,left,cy+k*r-1,120,2,'#fffa91');
    }
    if(close<.64){
      g.beginPath();g.arc(left+60,cy,r+31*close,0,2*PI);
      g.strokeStyle='#a8500e';g.lineWidth=6;g.stroke();
      g.strokeStyle=close<.12?paper:gold;g.lineWidth=4;g.stroke();
    }
  }
  for(let j=0;j<13;j++){
    const u=(j*42+528-t*1.1+1056)%520;
    rect(g,u,cy+sin(j+t*.06)*14,5,3,'#fff9b3');
  }
  for(const p of s.players){
    const x=60+p.id*120,y=p.y,on=abs(y-cy)<=D.lane(p);
    disk(g,x,182,17,'#2e193a55',4);
    if(on){
      disk(g,x,y,25,'#ffe77880');
      if(!C.ui.prefs.calm)spark(g,x,y,t%25/25,1.12);
    }
    bird(g,p,x,y+14,67,'vault',floor(t/3)%10);
    label(g,'P'+(p.id+1),x-36,y,14,colors[p.id]);
    feedback(g,p,t,x+25,cy-25);
  }
}
function race(g,s,t){
  const c=D.cue(s),u=D.baton(c,t);
  for(const p of [...s.players].reverse()){
    const y=187-p.id*40,spent=p.spent===c.start;
    const x=100+300*max(0,min(1,u));
    rect(g,95,y-16,310,12,ink);rect(g,97,y-14,306,8,'#f2e4ba');
    const width=300*D.target(p),sweet=300*D.bull(p);
    rect(g,250-width,y-17,2*width,14,'#83bc58');rect(g,250-sweet,y-22,2*sweet,24,gold);rect(g,248,y-24,4,28,ink);
    if(p.chain>=2)label(g,'×'+p.chain,478,y-14,13,'#7c4410');
    for(const side of [0,1])bird(g,side&&p.partner?{bird:p.partner}:p,side?438:61,y,50,'dash',floor(t/4)%10,!!side);
    if(!spent){
      g.save();g.translate(x,y-10);g.rotate(c.reverse?-.28:.28);
      rect(g,-7,-18,14,36,ink);rect(g,-5,-16,10,32,colors[p.id]);
      for(const k of [-13,9])rect(g,-5,k,10,4,paper);
      g.restore();
    }else feedback(g,p,t,250,y-10);
  }
  label(g,'PASS '+(1+c.start/90)+'/8',250,18,16,'#754218');
}
function rope(g,s,t){
  const sums=[D.teamScore(s,0),D.teamScore(s,1)],diff=sums[1]-sums[0];
  const bonus=D.surge(t),cx=258+max(-63,min(63,diff*.4));
  for(const side of [0,1]){
    const dir=side?1:-1;
    label(g,(side?'RIGHT ':'LEFT ')+sums[side],258+dir*170,21,17,side?'#922512':'#144f84');
    s.players.filter(p=>p.team===side).forEach((p,j)=>{
      const x=cx+dir*(66+80*j),pull=p.held&&!p.locked;
      disk(g,x,147,24,'#36172b5f',6);
      bird(g,p,x+dir*(pull?6:0),149,85,pull?'turn':'idle',pull?floor(t/5)%10:0,!!side);
      label(g,'P'+(p.id+1),x,74,15,colors[p.id]);
      rect(g,x-31,155,62,10,ink);
      rect(g,x-29,157,58*p.grip/100,6,p.locked||p.grip<20?'#f95745':'#95ec61');
      if(p.locked)label(g,'Rest',x,183,14,'#aa2716');
    });
  }
  const y=130+sin(t/5)*2;
  line(g,cx-153,y,cx+153,y,9,ink);
  line(g,cx-153,y,cx+153,y,6,'#edb046');
  for(let j=-148;j<=148;j+=8)line(g,cx+j,y-3,cx+j+4,y+3,2,'#88432a');
  rect(g,cx-7,y-9,14,32,ink);rect(g,cx-5,y-7,10,28,bonus?gold:'#e5363a');
  label(g,bonus?'SURGE ×2':'TUG',258,21,18,bonus?'#854018':ink);
}
const scenes={worms:garden,obstacles:hurdles,flight:sky,relayRace:race,tug:rope};
function paint(cv,s){
  const f=fields[s.key],g=surface(cv,f.width,f.height);
  g.drawImage(f.backdrop(),0,0,f.width,f.height);
  scenes[s.key](g,s,s.tick);
}
function point(i){
  const k=i%D.slots;
  if(k<7)return [43+62*k,214];
  if(k<10)return [477,214-57*(k-7)];
  if(k<17)return [477-62*(k-10),43];
  return [43,43+57*(k-17)];
}
function board(cv,s,age){
  const g=surface(cv,520,258),rows=s.history.at(-1)?.rows;
  const moving=s.phase!=='brief'&&!C.ui.prefs.calm&&age<1700;
  for(const [w,c] of [[17,'#361621'],[12,'#fff19e'],[7,'#d38741']]){
    for(let i=0;i<20;i++)line(g,...point(i),...point(i+1),w,c);
  }
  for(let i=0;i<20;i++){
    const [x,y]=point(i),spring=D.spring(i),gift=s.round+1<s.order.length&&D.feather(i);
    disk(g,x,y+3,20,ink);disk(g,x,y,19,spring?'#b64e12':'#462320');
    disk(g,x,y,16,spring?gold:paper);disk(g,x,y,13,spring?'#ffde4a':gift?'#9336a4':'#216987');
    if(spring||i===0)label(g,i?'+2':'GO',x,y,14,i?'#8a350d':'#146344');
    else if(gift){
      g.save();g.translate(x,y);g.rotate(.74);
      disk(g,0,-2,5,'#ffe5fc',9);rect(g,0,-6,1.5,18,'#ffcb50');
      for(const k of [-3,1])line(g,1,k+3,6,k,1.5,'#9336a4');
      g.restore();
    }
    else{
      const d=i<7?[1,0]:i<10?[0,-1]:i<17?[-1,0]:[0,1];
      for(const k of [-1,1])line(g,x+d[0]*4,y+d[1]*4,x-d[0]*3+d[1]*6*k,y-d[1]*3+d[0]*6*k,3,paper);
    }
  }
  const tokens=s.players.map(p=>{
    const r=rows?.[p.id],n=moving?min(r.from+age/188,r.total):p.total,a=floor(n),u=n-a;
    const [x,y]=point(a),[b,c]=point(a+1);
    return {p,n,x:x+(b-x)*u,y:y+(c-y)*u-abs(sin(u*PI))*10};
  });
  for(const {p,n,x,y} of tokens){
    const r=rows?.[p.id];
    if(moving&&r&&(r.bounce||r.pickup)){
      const hit=(age-188*r.steps)/390;
      if(hit>=0&&hit<=1)spark(g,...point(r.from+r.steps),hit,1.6);
    }
    const stack=tokens.filter(k=>abs(k.n%D.slots-n%D.slots)<.2);
    const idx=stack.findIndex(k=>k.p===p),small=stack.length>1;
    const px=x+(small?idx%2*26-13:0),py=y+(stack.length>2?floor(idx/2)*25-13:0),radius=small?14:21;
    disk(g,px,py+2,radius+2,ink);disk(g,px,py,radius,colors[p.id]);
    if(!small)bird(g,p,px,py+8,46);
    label(g,''+(p.id+1),px+(small?0:15),py+(small?0:12),14,colors[p.id]);
  }
  if(s.phase==='final'&&!C.ui.prefs.calm){
    for(let i=0;i<46;i++)rect(g,(i*69+7*sin(i+age*.004))%520,(i*53+age*(.04+i%5*.013))%260,4,6,[gold,paper,'#65ffe9','#ff7771'][i%4]);
  }
}
C.carnivalArt={board,paint,colors};
})();
