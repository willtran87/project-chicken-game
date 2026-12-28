// Read the saved orders, including an already revealed rival call. No new rolls.
(()=>{
'use strict';
const C=CTL,{abs,sin,cos,PI,round,min,max}=Math;
const clamp=x=>max(0,min(1,x));
const intro=900,heat=2600,final=1800,launch=.06,run=.64,finish=.72;
function call(m,lane,k,birds){
  const home=(lane?m.b:m.a)===0,at=lane?m.wb:m.wa,other=lane?m.wa:m.wb;
  if(!(at>=0)||k<at||k>at+1)return null;
  const mode=(home?m.signal:m.rivalSignal)||0,carry=k!==at;
  const c=C.courses[m.course];
  let value=home?m.boosts?.[k]:undefined;
  if(value==null){
    const bird=mode===5&&birds?.[lane]?{...birds[lane],run:m.runs?.[lane]??birds[lane].run}:null;
    value=C.boost(mode,k,at,other,bird,c.heats[k],c.ground,birds?.[1-lane],m.rules||1);
  }
  if(!value)return null;
  const name=(C.signals[mode]||C.signals[0])[0],matched=mode===4&&at===other;
  const style=carry?(value<0?'tired':'steady'):matched?'parry':name.toLowerCase();
  const label=carry?(value<0?'Fatigue':'Focus carry'):name;
  return {name,style,value,carry,matched,home,label:label+' '+(value>0?'+'+value:'−'+abs(value))};
}
// Only Sprint and Focus change the following heat. Keep the rival's
// recorded bonus and the original cap on the odds when removing that point.
function carryImpact(m,orders,impact){
  if(!impact)return null;
  const k=impact.heat+1,j=Number(m.a!==0);
  if(!orders[k]?.[j]?.carry)return null;
  const other=m.ratings[1-j][k]+(orders[k][1-j]?.value||0);
  const coast=C.heatChance(m.ratings[j][k],other,m.runs[j],m.runs[1-j],m.rules||1);
  const roll=j?101-m.rolls[k]:m.rolls[k],boost=j?100-m.p[k]:m.p[k];
  return {heat:k,coast,boost,roll,flipped:roll>coast&&roll<=boost,lost:roll<=coast&&roll>boost};
}
// Fractions of a leg at sixths of running time. Monotone, even on a miss.
// The score only sets the gap at the line. A sprint can be overtaken, a
// matched counter gives ground first, and a tired runner has to catch up.
const paths={
  whistle:[0,.115,.398,.569,.713,.854,1],
  sprint:[0,.294,.492,.616,.738,.862,1],
  pace:[0,.174,.349,.521,.685,.845,1],
  focus:[0,.147,.308,.52,.729,.86,1],
  counter:[0,.114,.271,.528,.682,.842,1],
  parry:[0,.114,.243,.589,.776,.898,1],
  signature:[0,.139,.406,.567,.745,.875,1],
  tired:[0,.083,.228,.421,.619,.814,1],
  steady:[0,.211,.381,.546,.7,.853,1]
};
function travel(m,k,lane,won,pct,reaction,order){
  pct=clamp(pct);
  const margin=abs(m.rolls[k]-m.p[k]),gap=margin<=2?.009:min(.118,.046+margin*.0013);
  const path=paths[order?.style];
  let u=pct;
  if(path){
    const n=min(5,Math.floor(6*pct));
    u=path[n]+(path[n+1]-path[n])*(6*pct-n);
  }else u+=pct*(1-pct)*.065*sin(10*pct+2.9*lane);
  if(!won)u*=1-gap*(1-clamp((reaction-.28)/.72));
  if(C.courses[m.course].heats[k]===1&&abs(u-.5)<.18)u-=.033*sin((u-.5)*PI/.18);
  return clamp(u);
}
// 3D joint controls for the same runner used by the yard and opening race.
const gaits={
  drive:{bob:5.6,lean:.19,lift:12,air:4.5,reach:19,wing:.46,beat:.58,thrust:4,duck:2,soar:.28,open:.7},
  kick:{bob:4.6,lean:.14,lift:11,air:3,reach:17,wing:.54,beat:.55,thrust:4,duck:1,gape:2},
  even:{bob:2.2,lean:-.04,lift:7,air:0,reach:13,wing:.16,beat:.17,thrust:0,duck:0},
  low:{bob:2,lean:.13,lift:7,air:0,reach:12,wing:.18,beat:.19,thrust:2,duck:4},
  winded:{bob:2,lean:.11,lift:5,air:0,reach:10,wing:-.14,beat:.24,thrust:2,duck:7,gape:4}
};
function gait(style,t){
  switch(style){
    case 'sprint':return t<.56?'drive':'kick';
    case 'whistle':return t<.14?'low':t<.46?'kick':'';
    case 'tired':return t<.6?'winded':'';
    case 'pace':return 'even';
    case 'steady':return t<.34?'kick':'even';
    case 'focus':return t<.34?'low':t<.7?'kick':'even';
    case 'counter':case 'parry':return t<.32?'low':t<.63?(style==='parry'?'drive':'kick'):'';
    case 'signature':return t<.15?'low':'drive';
    default:return '';
  }
}
// The trail follows the curve of the lane, including the runner's jump.
// Stamped pixels are sampled from distance and time, so reverse seeks work.
function draw(ctx,p,k,t,style){
  if(!style||t<=0||t>=1)return;
  const {leg,position}=C.trackArt,side=p.lane,dist=p.progress*leg;
  const ink=side?'#9b2b22':'#075678',light=side?'#ff7752':'#23dffd';
  const gold='#ffcd2a',cream='#fffddb';
  const xy=(behind,lateral,h)=>{
    const q=position(k,clamp((dist-behind)/leg),side);
    return [round(q.x+cos(q.yaw)*lateral),round(q.y-.5*sin(q.yaw)*lateral-h)];
  };
  function dot(x,y,r,fill){
    ctx.fillStyle=fill;ctx.fillRect(round(x)-r,round(y)-r,r*2+1,r*2+1);
  }
  function spark(x,y,r){
    ctx.fillStyle=cream;ctx.fillRect(x-r,y,2*r+1,1);ctx.fillRect(x,y-r,1,2*r+1);
    dot(x,y,1,gold);
  }
  ctx.save();
  ctx.globalAlpha=clamp((1-t)*10);
  const fast=style==='sprint',tired=style==='tired',even=style==='pace';
  const focused=style==='focus'||style==='steady',hit=style==='parry',counter=hit||style==='counter';
  if(even||tired){
    // A measured pair of prints or a short, uneven scuff with sweat drops.
    const interval=even?18:13;
    for(let i=Math.floor(dist/interval);i>0&&dist-i*interval<70;i--){
      const d=dist-i*interval;
      const [x,y]=xy(d,i%2?6:-6,0);
      ctx.globalAlpha=clamp(1-d/70)*clamp((1-t)*5);
      dot(x,y,2,even?ink:'#914424');dot(x,y,1,even?light:'#edbf72');
      if(even)spark(x,y-3,2);
      else dot(x+3,y+1,1,'#ad7650');
    }
    if(tired)for(let i=0;i<3;i++){
      const z=(t*4+i/3)%1,[x,y]=xy(5+z*19,9*(i%2?1:-1),21+8*sin(PI*z)-z*13);
      ctx.globalAlpha=clamp((.8-t)*4)*(1-z);
      dot(x,y,2,'#247db0');dot(x,y-1,1,'#7cf6ff');dot(x,y-3,0,cream);
    }
  }else{
    const start=counter?.31:focused&&style!=='steady'?.28:fast||style==='steady'?0:.13;
    const strength=clamp((t-start)*9)*clamp(((fast||style==='signature'?.95:.76)-t)*4);
    const length=min(dist,fast?78:hit?65:focused?40:52);
    for(let i=-1;i<=1&&strength>0;i++){
      const reach=length*(i===0?1:.7);
      for(let d=reach;d>5;d-=1.5){
        const u=d/reach,[x,y]=xy(d,i*(focused?4+u*12:7),9+i*5+p.lift*(1-u));
        ctx.globalAlpha=strength*(1-u)*.93;
        dot(x,y,2,ink);
        dot(x,y,1,i===0?gold:light);
        if(i===0||d%10<3)dot(x,y,0,cream);
      }
    }
    if(focused||style==='signature'){
      for(let i=0;i<8;i++){
        const u=(i/8+t*2)%1,[x,y]=xy(u*min(50,dist),sin(i*4)*14,5+15*sin(i+PI*u)**2+p.lift);
        ctx.globalAlpha=sin(PI*u)*clamp((1-t)*10);spark(x,y,i%2?2:4);
      }
    }
    // Pulses run outward on the whistle and converge on Focus. A matched
    // counter and its impact sound both break at the end of the crouch.
    const pulse=(t-(counter?.31:focused&&style==='focus'?.04:start))/.27;
    if(pulse>0&&pulse<1){
      const r=focused?33-23*pulse:12+25*pulse;
      for(let i=0;i<32;i++){
        const a=PI*i/16+2*t,x=round(p.x+cos(a)*r),y=round(p.y-p.lift-9+sin(a)*r*.65);
        ctx.globalAlpha=sin(PI*pulse)**.6;
        if((i%4===0&&hit)||style==='signature'&&i%8===0)spark(x,y,5);
        else{dot(x,y,1,i%2?light:gold);dot(x,y,0,cream)}
      }
    }
  }
  ctx.restore();
}
// Time on screen runs slower than the race in two places: while everyone holds
// their breath for a whistle, and as a close heat comes to the line. `shown` is
// how much time has passed for the player, so the sound can follow.
function clock(m,orders,start,end){
  const slow=[];
  orders.forEach((calls,k)=>{
    const base=intro+k*heat;
    if(calls.some(o=>o&&!o.carry))slow.push([base,base+launch*heat,.26]);
    if(abs(m.p[k]-m.rolls[k])<=2)slow.push([base+(launch+.84*run)*heat,base+(launch+run)*heat+50,.4]);
  });
  const rate=t=>slow.find(([a,b])=>t>=a&&t<b)?.[2]||1;
  const shown=t=>slow.reduce((sum,[a,b,r])=>sum+max(0,min(t,b)-max(start,a))*(1/r-1),t-start);
  const length=shown(end);
  return {rate,shown,length,cues:list=>list.map(cue=>({...cue,at:shown(start+cue.at*(end-start))/length}))};
}
C.leagueMotion={intro,heat,final,launch,run,finish,call,carryImpact,travel,gaits,gait,draw,clock};
})();
