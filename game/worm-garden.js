// The garden uses the county's ground projection, scenery and walking rig.
(() => {
'use strict';
const C=CTL,A=C.countyArt,{P,world,hash,noise,makeRng}=A;
const {sin,cos,PI,floor,round,min,max,hypot}=Math;
const width=440,height=198,cx=220,cy=117;
const shirts=['#1468ac','#a93432','#6d429e','#08704d'];
const home=[[95,158],[95,83],[345,83],[345,158]];
const centers=home.map(([x,y])=>[x<cx?150:290,y]);
const baskets=home.map(([x,y])=>[x<cx?47:393,y]);
const teams=[P.lake,P.tile,P.violet,P.teal];
const snap=x=>round(2*x)/2;
function ground(x,z){
  const grain=hash(floor(x),floor(z),33),a=noise(x,z,27),b=noise(x,z,6);
  const y=z/2;
  const distance=hypot(Math.abs(x-cx)-70,(Math.abs(y-120.5)-37.5)*1.55);
  const middle=hypot(x-cx,(y-cy)*1.7);
  const rim=min(distance-31,middle-44)+b*4;
  if(rim<0)return P.dirt[rim>-2?2:floor(1.3+grain*.84+b*1.65+a)];
  if(rim<1.6)return P.wheat[5];
  const path=min(Math.abs(Math.abs(y-120)-37),Math.abs(x-cx)*.55+Math.abs(y-cy)*.27);
  if(path<10+b*7&&Math.abs(x-cx)<181)return A.iso.path[floor(3+a+b+grain)];
  return A.iso.grass[floor(2+2*a+b*1.7+grain*.61)+Number(floor((x+y*2)/33)%2===0)];
}
function basket(s,m){
  s.drum(P.wood,6,5,0,10,10,13);
  for(let k=0;k<4;k++)s.drum(k===1?m:P.hay,6,2+k*3,0,1.7,11+k,11+k);
  s.drum(P.oak,6,12,0,1.2,12);
  for(let k=0;k<18;k++)s.ball(P.wood,6+12*cos(k*PI/17),12+12*sin(k*PI/17),0,1.5);
  s.box(m,6,7,12.5,12,9,1.3);
  s.ball(P.white,6,7,13.1,2,2,.9,2);
}
function build(){
  const g=world(width,height,{ground,scale:2,hero:true}),{at}=g,r=makeRng(385);
  for(let i=0;i<19;i++){
    const x=i*25;
    A.hedge(at(x,15,0,1.55),i+1,i%3?P.leaf:P.moss);
    if(i%2)A.flower(at(x-6,22),i%3?P.hay:P.pink);
  }
  A.fence(at(0,32),20,22);
  for(let x=12;x<=430;x+=104){
    const p=at(x,31);
    p.drum(P.wood,0,14,0,28,1.6);
    p.ball(P.amber,0,29,0,2.4);
    if(x<420)A.bunting(p.sub(0,27,0),9,104,P.violet);
  }
  for(const side of [1,-1]){
    const x=side===1?12:428;
    A.fence(at(x,31,-PI/2),13,26,P.wood,P.cream);
    A.hay(at(x+side*22,45,side*.25,1.48));
    A.barrel(at(x+side*43,46,.38,1.28));
    for(let j=0;j<11;j++)A.flower(at(x+side*(4+r()*10),53+j*13,0,.55+r()*.5),[P.pink,P.cream,P.amber][j%3]);
    for(let j=0;j<4;j++)A.hedge(at(x+side*13*j,201,0,1.27),12+j);
    for(let j=0;j<10;j++){
      const p=at(x+side*(25+j*17),192+r()*6,0,.8+r()*.45);
      p.ball(j%2?P.pumpkin:P.wine,0,2,0,5,5,5);
      for(let i=-1;i<=1;i++)p.ball(i?P.leaf:P.lime,i*3.8,7,0,2.6,6,2.8,.6,-.8*i);
    }
    for(let j=0;j<9;j++)A.flower(at(x+side*(30+j*14),123+r()*6,0,.46+r()*.38),j%2?P.hay:P.cream);
  }
  A.fence(at(0,208,0,1.05),18,24);
  baskets.forEach(([x,y],i)=>basket(at(x-6,y,x<cx?.28:-.28,1.11),teams[i]));
  for(const [x,y] of centers.concat([[cx,cy]])){
    const rad=x===cx?39:25;
    for(let j=0;j<48;j++){
      const theta=j*2.4,d=(.26+.74*r())*rad;
      at(x+d*cos(theta),y+d*sin(theta)*.57).ball(P.dirt,0,0,0,1+r()*2,1+r()*2,1+r(),-1.1);
    }
    for(const k of [-1,1]){
      const q=at(x+k*rad*.78,y-rad*.4);
      q.ball(P.pumpkin,0,2,0,3,4,3);
      for(let j=-1;j<=1;j++)q.ball(P.moss,2*j,6,0,1.5,4,1.9,1,-.7*j);
    }
  }
  return g.draw();
}
const garden=C.venues.field.daylit(build);
function worm(ctx,x,y,t,gold=false,size=1){
  const palette=gold?['#8c4114','#fabc19','#fff48b']:['#791e3c','#ff6e86','#ffc3ac'];
  ctx.save();ctx.translate(snap(x),snap(y));ctx.scale(size,size);
  ctx.fillStyle='#58233485';ctx.beginPath();ctx.ellipse(0,0,8,2,0,0,PI*2);ctx.fill();
  for(let j=0;j<=10;j++){
    const u=j/10,xx=snap(-7+12*u+1.45*sin(t*3+5*u)),yy=snap(-1-5*u+sin(t*4+u*6)*1.5-2*u**4);
    for(let k=0;k<3;k++){
      ctx.fillStyle=palette[k];ctx.beginPath();
      ctx.arc(xx,yy-(k===2?.7:0),[2.1,1.46,.6][k]*(j===10?1.6:1),0,2*PI);ctx.fill();
    }
    if(j===10){ctx.fillStyle='#401831';ctx.fillRect(xx+1,yy-1,1,1.5);ctx.fillRect(xx-1.5,yy-1,1,1.5)}
  }
  if(gold)for(let j=0;j<4;j++){
    const a=j*1.58+.21+t*.37,u=round(cos(a)*12),v=round(sin(a)*8)-4,h=1+round(1.3*sin(t*6+j*2));
    ctx.fillStyle='#fffca4';ctx.fillRect(u-h,v,1+2*h,1);ctx.fillRect(u,v-h,1,1+2*h);
  }
  ctx.restore();
}
// Reserve separate approaches for thieves converging on the same bird. A
// blocked raid stops short of the basket, leaving the depositing bird visible.
function stop(i,turn){
  const p=turn.plays[i],[x,y]=home[i],side=Math.sign(x-cx);
  if(p.action==='dig')return [centers[i][0]+15*side,y];
  if(p.action==='bank')return [baskets[i][0]-side*18,y];
  if(p.action==='tug')return [cx+side*(y<cy?26:40),cy+Math.sign(y-cy)*22];
  const j=p.target,mark=turn.plays[j];
  const [mx,my]=mark.action==='steal'?home[j]:stop(j,turn);
  const group=turn.plays.flatMap((q,k)=>q.target===j?[k]:[]);
  const lane=group.indexOf(i),inward=Math.sign(cx-mx);
  const offset=group.length===1?0:[-25,25,0][lane];
  return [mx+inward*(lane===2?85:52),max(60,min(167,my+offset))];
}
const tween=t=>min(1,max(0,t));
function position(i,turn,phase){
  const [x,y]=home[i],p=turn?.plays[i];
  const actor={x,y,yaw:x<cx?1.04:-1.04,action:'idle',travel:0};
  if(!p||phase>=1)return actor;
  const tug=p.action==='tug';
  const [tx,ty]=stop(i,turn);
  const outgoing=phase<.72,dir=outgoing?1:-1;
  const f=tween(outgoing?phase/.31:(1-phase)/.28),u=f*f*(3-2*f);
  actor.x=snap(x+u*(tx-x));actor.y=snap(y+u*(ty-y));
  if(u<1){
    actor.yaw=Math.atan2((tx-x)*dir,2*(ty-y)*dir);
    actor.travel=hypot(tx-x,2*(ty-y))*(outgoing?u:2-u)/1.4;
    actor.action='walk';
  }else{
    const lean=tween((phase-.31)/.41),reach=sin(PI*lean);
    actor.action=tug?'emote':phase>.6?'idle':'interact';
    actor.yaw=tug?Math.atan2(cx-tx,2*(cy-ty)):
      (p.action==='steal'?Math.sign(home[p.target][0]-cx):Math.sign(tx-x||1))*1.44;
    const pull=tug?(sin(lean*PI*5)*3-7*lean):p.action==='steal'?(p.blocked?-9:10):2;
    actor.x+=sin(actor.yaw)*reach*pull;
    actor.y+=cos(actor.yaw)*reach*pull/2;
    // Sync the lowest point of the peck with the pickup.
    actor.time=lean*(p.action==='dig'?12:6)/8.6;
  }
  return actor;
}
function arc(ctx,from,to,u,time,gold,size=1.2){
  const x=from[0]+(to[0]-from[0])*u,y=from[1]+(to[1]-from[1])*u-22*sin(PI*u);
  worm(ctx,x,y,time,gold,size);
}
function beak(a){
  return [a.x+sin(a.yaw)*17,a.y-18+cos(a.yaw)*8];
}
function guard(ctx,x,y){
  for(let j=0;j<20;j++){
    const r=min(10,20-j);
    ctx.fillStyle='#164469';ctx.fillRect(x-r-2,y+j-1,2*r+4,2);
    if(j>0&&j<19){
      ctx.fillStyle=j<3?'#fffad2':'#46c7fd';ctx.fillRect(x-r,y+j-1,2*r,1);
    }
  }
  ctx.strokeStyle='#164469';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(x-6,y+7);ctx.lineTo(x-1,y+12);ctx.lineTo(x+6,y+4);ctx.stroke();
}
function tag(ctx,x,y,color,text){
  const w=6+text.length*7;
  ctx.fillStyle='#412134';ctx.fillRect(x-w/2-1,y-1,w+2,14);
  ctx.fillStyle=color;ctx.fillRect(x-w/2,y,w,11);
  ctx.fillStyle='#fffbe0';ctx.textAlign='center';ctx.font='11px Coop, sans-serif';ctx.fillText(text,x,y+9);
}
function paint(canvas,field,value,turn,phase,time,places,table){
  const ctx=canvas.getContext('2d');
  if(!ctx)return [];
  ctx.setTransform(1,0,0,1,0,0);
  ctx.drawImage(garden(),0,0);
  ctx.scale(2,2);ctx.imageSmoothingEnabled=false;
  const actors=field.map((b,i)=>({i,time:time+i*.34,...position(i,turn,phase)}));
  for(const [i,[x,y]] of baskets.entries()){
    const bank=turn&&phase<.94?turn.before[i].bank+(phase>=.65?turn.plays[i].deposit:0):table[i].bank;
    if(bank)worm(ctx,x,y-10,time+i,false,.9);
    if(bank>=5)worm(ctx,x-4,y-12,time+i+1,false,.68);
  }
  centers.forEach(([x,y],i)=>{
    worm(ctx,x+4,y+1,time+i,false,1.15);
    worm(ctx,x-9,y+6,time+i+3,false,.74);
  });
  const gold=value===5;
  if(!places){
    A.ring(ctx,cx,cy,42,gold?'#ffe94c':'#ffbe9c');
    if(turn?.tug.length&&phase>.31&&phase<.555){
      for(const i of turn.tug){
        const a=actors[i];
        const [x,y]=beak(a);
        for(const [d,c] of [[6,'#693321'],[4,gold?'#ffcf18':'#ff849d'],[1,'#fff2a0']]){
          ctx.lineWidth=d;ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(cx,cy-5);
          ctx.quadraticCurveTo((x+cx)/2,(y+cy)/2+sin(phase*50+i)*4,x,y);ctx.stroke();
        }
      }
    }
    if(!turn?.tug.length||phase<=.55)worm(ctx,cx,cy+6,time,gold,2.15);
    if(turn&&phase<.38){
      const [x,y]=stop(0,turn),[ox,oy]=home[0];
      for(let j=1;j<11;j++){
        const u=j/11;
        if(u<phase/.31)continue;
        const px=round(ox+(x-ox)*u),py=round(oy+(y-oy)*u);
        ctx.fillStyle=shirts[0];ctx.fillRect(px-3,py-2,6,5);
        ctx.fillStyle='#fff691';ctx.fillRect(px-2,py-1,4,2);
      }
    }
  }else{
    const sorted=[0,1,2,3].sort((a,b)=>places[a]-places[b]);
    for(const [j,i] of sorted.entries()){
      const a=actors[i],rank=places[i],x=[220,155,285,350][j],h=[0,46,32,21,0][rank];
      const m=['','#f8ba28','#c9d7e0','#d48248'][rank];
      if(m){
        ctx.fillStyle='#643729';ctx.fillRect(x-32,155-h,64,h+16);
        ctx.fillStyle='#ffe9a2';ctx.fillRect(x-30,157-h,60,11);
        ctx.fillStyle='rgba(93,48,17,.24)';ctx.fillRect(x-18,160-h,36,6);
        ctx.fillStyle=m;ctx.fillRect(x-30,169-h,60,h-1);
        ctx.fillStyle='#ffefb7';ctx.fillRect(x-30,169-h,60,2);
        ctx.font='15px Coop, sans-serif';ctx.fillStyle='#502417';ctx.textAlign='center';ctx.fillText(rank,x,168-h/2+6);
      }
      Object.assign(a,{x,y:162-h,yaw:j===1?.64:-.43,action:rank===1?'emote':'idle'});
    }
    for(let j=0;j<53;j++){
      ctx.fillStyle=['#d43535','#65cbff','#fcdf43','#fffde9'][j%4];
      ctx.fillRect((j*103+17*sin(time+j))%width,(j*43+time*26)%height,3,2);
    }
  }
  for(const a of [...actors].sort((a,b)=>a.y-b.y)){
    const {x,y,i}=a,p=turn?.plays[i];
    if(!places){
      A.ring(ctx,x,y,21,shirts[i]);A.ring(ctx,x,y-1,20,i?'#ffecd2':'#fff047');
    }
    const pic=C.yardScene.sprite(C.ui.s.birds[field[i].id],a),k=places?1.8:1.47;
    ctx.drawImage(pic,snap(x-22*k),snap(y-37*k),pic.width*k/2,pic.height*k/2);
    if(p&&phase>.35&&phase<.63&&p.action==='dig'){
      for(let j=0;j<10;j++){
        const f=(phase*8+j*.21)%1;
        ctx.fillStyle=j%2?'#ffcf74':'#824028';
        ctx.fillRect(x+Math.sin(a.yaw)*13+f*(j-5)*4,y-2-sin(f*PI)*(j+7),2,2);
      }
    }
  }
  for(const a of actors){
    const {i,x,y}=a,p=turn?.plays[i],mouth=beak(a);
    if(!places&&!turn&&table[i].load)worm(ctx,...mouth,time,false,.9);
    if(!p)continue;
    if(turn.before[i].load&&phase<.37)worm(ctx,...mouth,time,false,1);
    if(phase>=.37&&phase<.65){
      const u=tween((phase-.37)/.28);
      if(p.deposit){
        const [bx,by]=baskets[i];
        arc(ctx,mouth,[bx,by-9],u,time,false,1.25);
        if(turn.plays.some(q=>q.target===i))guard(ctx,x+Math.sign(cx-x)*21,y-35);
      }
      if(p.action==='dig')arc(ctx,centers[i],mouth,u,time,false,.75+u*.5);
      if(p.action==='tug'&&p.gain&&phase>.55){
        const f=tween((phase-.55)/.1);
        arc(ctx,[cx,cy+6],mouth,f,time,gold,2.15-f);
      }
      if(p.action==='steal'&&p.gain)arc(ctx,beak(actors[p.target]),mouth,u,time,false);
    }
    const auto=table[i].bank-turn.before[i].bank-p.deposit;
    if(phase>=.65&&(auto||table[i].load)){
      const prize=p.action==='tug'&&gold&&!!p.gain;
      if(!auto||phase<.75)worm(ctx,...mouth,time,prize,1.12);
      else if(phase<.94)arc(ctx,mouth,[baskets[i][0],baskets[i][1]-10],(phase-.75)/.19,time,prize,1.12);
    }
    if(!i){
      // Keep the home bird visible when two or more chickens converge.
      const top=round(y-55);
      ctx.fillStyle='#ffef64';
      for(let j=0;j<5;j++)ctx.fillRect(round(x)-6+j,top+j,13-2*j,1);
    }
  }
  for(const {i,x,y} of [...actors].reverse()){
    const p=turn?.plays[i],net=p&&p.gain-p.lost;
    const text=!p||phase<.65?String(i+1):p.deposit?'Bank +'+p.deposit:p.blocked?'Blocked':
      net?(net>0?'+':'')+net:p.gain?'Even':p.action==='steal'?'Miss':p.action==='tug'?'Lost':'0';
    tag(ctx,round(x),round(y)-(places?56:47),shirts[i],text);
  }
  return actors.map(({i,x,y,action})=>({seat:i+1,x,y,action,call:turn?.plays[i].action}));
}
C.wormGarden={paint,shirts,width,height,worm,backdrop:garden};
})();
