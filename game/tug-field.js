// A rope joins the birds' projected beaks. Its centre follows the scored
// mark while the birds lean, strain, step and recover on either side.
(() => {
'use strict';
const C=CTL,T=C.tug;
const {sin,round,floor,abs,min,max,PI}=Math;
const clamp=x=>min(1,max(0,x));
const ease=x=>x*x*(3-2*x);
// ---- The coached pull, out in the wheat. The better a call's chance, the
// bigger the circle that has been mown for it. One you can't afford is uncut.
const M=C.mown;
const wide={mid:360,mark:25,row:250,lead:96,anchor:190,back:8,size:128,strip:[70,214,650,214,54],calls:[[150,350],[360,350],[570,350]],most:62,gate:[190,360,530],
  props:[['bales',412,48,1.5,0,2],['bales',676,384,1.5,0,1],['oak',704,118,2.5],['oak',12,440,1.9],['oak',724,214,2.1]],
  few:[[44,300,0],[82,306,1],[240,300,2],[272,304,3],[452,304,4],[484,300,1],[642,304,0],[678,300,3]],
  many:M.flock(322,54,684,15)};
const tall={mid:200,mark:14,row:290,lead:57,anchor:121,back:6,size:90,strip:[34,266,366,266,40],calls:[[94,444],[200,566],[306,444]],most:84,gate:[94,200,306],
  props:[['bales',350,170,1.1,0,1],['oak',398,716,1.5],['oak',2,734,1.7]],
  few:[[26,344,0,40],[134,338,1,40],[266,338,2,40],[376,344,3,40]],
  many:M.flock(350,24,376,9,{rows:3,size:44})};
const squat={...tall,row:318,strip:[34,294,366,294,38],calls:[[84,468],[200,588],[316,468]],most:84,least:.7,few:tall.few.map(([x,y,...a])=>[x,y+30,...a])};
const lines=l=>[-3,-2,-1,0,1,2,3].map(i=>['line',i===0?'fffbea':i===-3?'1389b0':i===3?'d8362c':'fff3cf',i%3?1:4,l.mid+i*l.mark,l.strip[1]-l.strip[4],l.mid+i*l.mark,l.strip[1]+l.strip[4]]);
const scenes=new Map();
function scene(l,mode,options){
  const radii=mode==='coach'?options.map(o=>o.legal?round(l.most*max(l.least||.55,.55+.45*clamp(o.chance/62))):0):[],key=[l.size,l.row,mode,radii].join();
  if(!scenes.has(key)){
    if(scenes.size>24)scenes.clear();
    const cut=[['strip',...l.strip.slice(0,4),l.strip[4]+(mode==='play'?6:0)]];
    radii.forEach((r,i)=>{const [x,y]=l.calls[i];if(r)cut.push(['spot',x,y,r],['strip',x,y,l.gate[i],l.row-14,6])});
    scenes.set(key,{cut,chalk:lines(l),props:l.props,crowd:mode==='play'?l.many:l.few});
  }
  return {scene:scenes.get(key),radii};
}
const haul=(lean,frame,plant)=>{
  const f=abs(lean)/5;
  return {action:frame?'walk':'idle',frame,yaw:1.5,motion:{pitch:-lean*.069,rise:-(plant?10:5)*f,tuck:f*4,spread:.16+f*(plant?.48:1.21),bank:.04,feet:0,dip:lean*.057,look:0,gape:2}};
};
function paint(canvas,v,phase){
  const at=M.view(canvas),l=at.tall?at.small?squat:tall:wide,t=v.elapsed/1000,m=v.match,mode=v.turn?'play':v.select?'pick':v.final?'done':'coach';
  if(v.final)return {marker:0,actors:M.podium(canvas,{time:t,places:v.r.places,teams:v.e.field.map(q=>q.runners.map(b=>b.id))}),position:m.after};
  if(mode==='pick'||mode==='coach')M.soon(canvas,scene(l,'play').scene);
  if(v.select)return {marker:0,actors:M.waiting(canvas,{time:t,ids:v.e.field[0].runners.map(b=>b.id),rope:true}),position:0};
  const {scene:now,radii}=scene(l,mode,m.options),f=M.begin(canvas,now,t);
  if(!f)return null;
  const push=clamp((phase-.34)/.42);
  const strain=ease(clamp(phase/.23))*(1-ease(clamp((phase-.73)/.2)));
  const start=m.position,change=v.turn?m.after-m.position:0;
  // A brace holds the line before rebounding, a heave commits in one
  // burst and a steady pull advances in two coordinated steps.
  const winningCall=change>0?m.a:m.b;
  const advance=winningCall===2?ease(clamp(push*1.7)):
    winningCall===0?ease(clamp((push-.31)/.69)):
    (ease(clamp(push*2.3))+ease(clamp((push-.56)*2.3)))/2;
  const travel=start+change*advance,k=l.size/106;
  const kick=winningCall===0?-6*sin(PI*clamp(push/.45)):winningCall===2?4*sin(PI*push):0;
  const knot=l.mid-l.mark*travel+(v.turn?k*strain*(1.5*sin(phase*39)-Math.sign(change)*kick):0);
  const actors=[],held=[];
  for(const i of [0,1]){
    const dir=i?1:-1,team=v.e.field[i?m.right:0],call=i?m.b:m.a,wins=change*dir<0;
    for(const j of [1,0]){
      const plant=v.turn&&call===0&&j===1;
      const heave=sin(PI*clamp((phase-.26-j*.045)/.44)),cycle=sin(4*PI*push-j*.22);
      const force=call===0?(plant?5:3):call===1?3+cycle:1+(j?3:4)*heave-2*sin(PI*clamp(phase/.32));
      // Between pulls they keep the rope just tight.
      const lean=v.turn?round(strain*force*(wins?1:1-2*advance)+(1-strain)*1.4):1.5;
      const stride=push>0&&push<1&&!plant?(floor(advance*16)*(wins?-1:1)+16)%8:0;
      const id=team.runners[j].id,drive=call===2?heave*7:call===0?(j?4:0):cycle*2;
      const x=knot+dir*(j?l.anchor:l.lead)+(v.turn?dir*k*(wins?1:-.4)*drive*strain:0),y=l.row-(j?l.back:0);
      const at=f.bird(C.ui.s.birds[id],x,y,{size:l.size,pose:haul(lean,stride,plant),flip:!!i,side:i?'theirs':'mine',scarf:i,slant:lean*.075,slot:'tug'+i+j});
      held.push({...at,i,j});
      if(v.turn&&push>0&&push<1&&(!wins||call!==0)||plant&&strain>.4)
        f.over(()=>M.chaff(f.box,f.v,x+dir*l.size*.12,y,{time:t,n:wins?6:12,dir,wide:30*k,seed:i*2+j}));
      actors.push({id,side:i,x:round(x),y,lean,call:v.turn?T.calls[call]:undefined,role:j?'anchor':'lead'});
    }
  }
  const [rear,lead,lead2,rear2]=held,tie={x:knot,y:(lead.sy+lead2.sy)/2+6},mid={x:knot,y:(lead.y+lead2.y)/2+3+3*(1-strain)};
  const laid=(side,a,b)=>f.fall(side,(g,q)=>M.strand(g,q,a,b,strain?3:8,5*k));
  const on=p=>({x:p.sx,y:p.sy});
  laid('mine',on(rear),on(lead));laid('mine',on(lead),tie);laid('theirs',tie,on(lead2));laid('theirs',on(lead2),on(rear2));
  f.fall('plain',(g,{X,Y,u})=>{
    const w=9*k*u,x=X(knot),y=Y(tie.y),sway=sin(t*2.4)*3*u;
    g.fillRect(round(x-w*.9),round(y-6*u),round(w*1.8),round(12*u));
    g.beginPath();g.moveTo(x-w,y);g.lineTo(x+w,y);g.lineTo(x+w+sway,y+46*k*u);g.lineTo(x+sway,y+36*k*u);g.lineTo(x-w+sway,y+46*k*u);g.fill();
  });
  f.over((g,{X,Y,u})=>{
    const px=p=>({x:X(p.x),y:Y(p.y)}),w=max(3,round(4*k*u)),sag=(1+2*(1-strain))*u;
    for(const [a,b] of [[rear,lead],[lead,mid],[mid,lead2],[lead2,rear2]])M.rope(g,px(a),px(b),sag,w);
    const x=X(knot),y=Y(mid.y),r=max(3,round(6*k*u)),h=round(17*k*u),sway=v.turn?sin(phase*30)*strain*u:0;
    for(let j=0;j<h;j++){
      const wide=j>h*.72&&!(j%2)?r-1:r,s=round(sway*j/h*3);
      f.box('#762433',x-wide-1+s,y+j-2,2*wide+2,1);f.box('#ef3027',x-wide+s,y+j-2,2*wide,1);f.box('#ff8252',x-wide+s,y+j-2,max(1,round(2*u)),1);
    }
    f.box('#762433',x-r-1,y-round(5*u),2*r+2,round(6*u)+1);f.box('#ffd35a',x-r,y-round(4*u),2*r,round(5*u));
  });
  if(mode==='coach')M.pin(canvas,l.calls.map(([x,y],i)=>['[data-do="tugCall:'+i+'"]',x,y,radii[i]||l.most*.72]));
  f.show({cheer:v.turn&&phase>.6&&change>0,calm:v.still});
  return {marker:round(l.mid-l.mark*travel),actors,position:round(travel),centre:l.mid,step:l.mark};
}
C.tugField={paint,haul};
})();
