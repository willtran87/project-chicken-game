// Five cuts. All motion follows a local clock, including sprite cycles,
// camera motion, flags, dust, the breakaway tape and the finish freeze.
(() => {
'use strict';
const C=CTL,{box,stroke,oval,gleam,paste,clamp,build,model,bird,panorama,motes,surface}=C.openingArt;
const {sin,cos,PI,floor,min,max,round}=Math;
const {makeRng:rng}=C.countyArt;
const cuts=[0,3.15,5.25,6.94,10.4,11.65];
const names=['Daybreak','The Golden Egg','On your marks','Crown sprint','Photo finish'];
const shot=t=>names[cuts.findIndex(v=>v>t)-1]||'Title';
const smooth=n=>clamp(n)**2*(3-2*clamp(n));
// These arena accents are also the fallback when the stereo mix cannot load.
const sounds=[
  [.82,'cluck-low'],[3.37,'crowd'],[4.18,'bell'],[5.32,'thud'],[5.87,'cluck-high'],
  [6.51,'whistle'],[6.77,'rattle'],[6.96,'step'],[7.3,'crowd'],
  [7.78,'step'],[8.55,'gasp'],[8.84,'step'],[9.48,'cluck'],[9.99,'step'],
  [10.4,'flash'],[10.55,'cheer']
];
function flag(g,x,y,k,t,side,foot=y+k*7){
  const n=round(k*5);
  for(let i=0;i<n;i++){
    const dx=i*side,dy=round(sin(6*t-i/k)*k*.25*i/n);
    for(let j=0;j<3;j++)box(g,(floor(i/k)+j)%2?'#fffad0':'#35233b',x+dx,y+dy+j*k,1,k+1);
  }
  box(g,'#683433',x-2,y-2,4,foot-y+2);box(g,'#ffb943',x-1,y-2,1,foot-y+2);oval(g,'#ffe568',x,y-2,3);
}
function confetti(g,w,h,t,n){
  const r=rng(604);
  for(let i=0;i<n;i++){
    const x=(r()*w+sin(t*4+i)*10+55*t)%(w+18);
    const y=(h*r()+t*(r()*80+110))%h;
    const c=['#ffbf1f','#fff7c2','#fe4735','#008d99','#ff6598'][i%5];
    stroke(g,c,x,y,x+cos(t*9+i)*5,y+sin(t*7+i)*6,i%3+1);
  }
}
function trophy(g,w,h,t){
  const x=round(w*.5),y=h*.81,d=min(w*.0069,h*.00455)*(1+.22*t);
  const r=rng(42);
  box(g,'#271732',0,0,w,h);
  // Footlights and a packed stand, looking up at the cup.
  for(let j=0;j<15;j++){
    const Y=h*.2+j*h*.044;
    box(g,j%2?'#7c3844':'#5d2e48',0,Y,w,17);
    for(let i=1-j%2*4;i<w;i+=8){
      const color=['#f48b51','#be4d36','#fbd782','#cb7191','#839fbd','#ffcca9'][floor(r()*6)];
      const f=Y+4+sin(i+t*9)*2;
      oval(g,color,i,f,3,4);box(g,'#f13c38',i-1,f-4,3,2);box(g,'#46233d',i+1,f,1,1);box(g,'#ffbc42',i+2,f+1,2,1);
      box(g,'#49223d',i-4,Y+9,8,2);
    }
  }
  box(g,'#2111337d',0,0,w,h);
  const range=round(min(w*.427,h*.54));
  for(const s of [-1,1])flag(g,x+s*range,h*.25,round(range*.091),t,-s,y);
  // Flat fans of light. Filling each wedge once avoids flickering overlaps.
  const radius=Math.hypot(w,h)*.6;
  g.save();g.translate(x,round(h*.49));g.rotate(.06*t);
  for(let j=0;j<23;j++){
    const width=radius*(j%2?.045:.068);
    g.rotate(PI*2/23);
    g.fillStyle=j%2?'#fff29829':'#ffd24240';
    g.beginPath();g.moveTo(0,0);g.lineTo(-width,radius);g.lineTo(width,radius);g.fill();
  }
  g.restore();
  box(g,'#48192b',0,y-2,w,h-y+3);
  for(let i=0;i<w;i+=20)box(g,'#6f1a27',i,y,9,h-y);
  box(g,'#ffd464',0,y,w,5);box(g,'#a84525',0,y+5,w,5);
  for(let j=0;j<8;j++)oval(g,'#ffbf3b18',x,y-80*d,(17+j*6)*d);
  build(g,'cup',x,y,d);
  gleam(g,x-d*15,y-d*91,16*max(0,1-Math.abs(t-.95)*2));
  gleam(g,x+d*29,y-d*64,9*max(0,1-Math.abs(t-1.47)*3));
  motes(g,w,h,t,110);
}
function staging(w,h){
  const g=surface(w,h),r=rng(42);
  paste(g,C.openingArt.sky(w,h,w*.74,h*.28),0,0,w,h*.94);
  for(let i=0;i<w+15;i+=2){
    const y=h*(.39+.018*sin(i*.04)+.016*sin(.017*i))+r()*3;
    box(g,'#797299',i,y,2,h*.1);
    oval(g,'#405975',i,y+18,6,7);
    oval(g,'#508354',i,y+24,8,7);
  }
  box(g,'#578536',0,h*.45,w,h*.2);
  for(let i=0;i<w;i+=8){
    const y=h*.48+r()*5;
    box(g,'#ffbe4b',i,y,5,4);box(g,'#da4a32',i+1,y-2,2,3);
    if(i%24===0)box(g,'#fff3c5',i,y-12,3,36);
  }
  for(const y of [h*.46,h*.485])box(g,'#ffdc86',0,y,w,4);
  const track=['#a95a35','#efab57','#ffcb6f','#ffc66b','#fbbc60','#eb9f4b','#d88138','#b85d34'];
  for(let i=0;i<8;i++)box(g,track[i],0,h*(.53+i*.05),w,h*.051);
  for(let i=0;i<w*3;i++)box(g,i%2?'#fdde8777':'#ae5d374d',r()*w,h*(.54+.35*r()),1+r()*15,1+r()*2);
  for(const y of [.625,.76,.875])box(g,'#fff4b7',0,y*h,w,3);
  box(g,'#51823d',0,h*.91,w,h*.09);
  return g.canvas;
}
function ready(g,w,h,t,track){
  paste(g,track,0,0);
  flag(g,w*.86,h*.21,round(min(h,w)*.039),t,-1,h*.52);
  const eye=t<.4?2:t<.74?0:1;
  const scale=min(h*1.54,w*1.36)*(1+.09*t+(t>.74?.17:0));
  const f=bird(0,'ready',eye);
  paste(g,f,w*.47-scale*.61,h*.423-scale*.39,scale,scale);
  // Starting barrier drops at the whistle.
  const base=round(h*(.68+smooth((t-1.38)/.25)*.42));
  box(g,'#622431',0,base,w,h*.19);box(g,'#ffd16b',0,base+3,w,5);
  for(let i=-20;i<w+25;i+=24)for(let y=0;y<3;y++)box(g,((i+20)/24+y)%2?'#fff4d6':'#2d243c',i,base+9+y*14,24,14);
  box(g,'#ffa439',0,base+51,w,5);
}
function race(g,w,h,t,track){
  const r=rng(55),dash=cuts[4]-cuts[3],finish=t>=dash,post=max(0,t-dash);
  const run=min(t,dash)+post*.13;
  const lead=clamp((run-1.68)/1.66),zoom=1+post*.12;
  const heroX=w*(.18+.37*smooth(lead))+post*26;
  const size=min(h*.59,w*.51);
  const tape=w*.55+size*.298+(dash-run)*w*1.36;
  g.save();g.translate(w*.57,h*.5);g.scale(zoom,zoom);g.translate(-w*.57,-h*.5);
  paste(g,track,0,0);
  // Carry the dirt with the racers, leaving the horizon on its slower plane.
  const laneY=round(h*.535),laneH=round(h*.368),shift=round(run*w*1.36)%w;
  g.drawImage(track,0,laneY,w,laneH,-shift,laneY,w,laneH);
  g.drawImage(track,0,laneY,w,laneH,w-shift,laneY,w,laneH);
  for(let X=179-(run*282)%179-100;X<w+100;X+=179){
    build(g,'tent',X,h*.48,1.05);
    flag(g,X-55,h*.305,7,run,1,h*.5);
    for(let i=0;i<10;i++){
      const u=X+36+i*8,v=h*.488+sin(i*2+run*12)*2;
      oval(g,['#ff9952','#ffe4bc','#ea6953'][i%3],u,v,3,5);
      box(g,'#e33d22',u-1,v-6,3,3);box(g,'#502036',u+1,v-1);
    }
  }
  for(let i=0;i<145;i++){
    const y=h*(r()*.48+.41);
    const x=(r()*w+(36-run)*(w*.8+r()*180))%(w+50)-50;
    box(g,i%2?'#fff3b1ad':'#a559354d',x,y,r()*53,1+r()*2);
  }
  if(tape<w+20){
    box(g,'#673026',tape,h*.32,6,h*.39);
    flag(g,tape+3,h*.258,8,run,1,h*.54);
    box(g,'#fff6dd',tape-6,h*.54,12,h*.386);
  }
  for(const id of [2,0,1]){
    const x=[heroX,w*(.36-.26*lead),w*(.61-.36*lead)][id]+sin(run*5+id)*3;
    const y=[.745,.878,.628][id]*h;
    const d=size*[1,1.06,.85][id];
    oval(g,'#812c3466',x,y,d*.25,d*.047);
    for(let j=0;j<14;j++){
      const v=(run*3+r())%1;
      oval(g,['#ffec9e','#ffda78','#fff1c5'][j%3],x-d*(.17+v*.6),y-v*r()*d*.19,1+sin(v*PI)*4);
    }
    if(id===2)for(let j=0;j<34;j++){
      const v=(run*3.4+r())%1;
      box(g,j%2?'#ff5726':'#ffe230',x-d*(.26+v*.74),y-d*(.34+r()*.3),v*12,3);
    }
    const f=bird(id,'run',floor(run*(id===0?27:23)+id*3)%10);
    paste(g,f,x-d*.5,y-d*.846,d,d);
  }
  if(tape<w+22){
    const rip=smooth(post/.58);
    for(let i=0;i<2;i++){
      const y=(.39+i*.29)*h;
      for(let j=0;j<65;j++){
        const v=j/65,X=tape+v*size*.09+rip*(i===0?80:-86)*v;
        const Y=y+v*h*.29+rip*(i===0?-1:1)*h*.16+sin(v*10+run*9)*rip*10;
        box(g,'#aa2432',X,Y,8,5);box(g,'#f94730',X+1,Y,4,4);
      }
    }
  }
  // Foreground rail flashes past the camera.
  for(let i=0;i<8;i++)box(g,'#733029',(i*184+(11-run)*w*1.94)%(w+160)-40,h*.87,11,h*.14);
  box(g,'#ffc56b',0,h*.912,w,6);
  g.restore();
  if(finish){
    confetti(g,w,h,post,85);
    if(post<.18)box(g,'rgba(255,246,200,'+(.66*(1-post/.18))+')',0,0,w,h);
  }
}
function film(w,h){
  const padding=round(w*.20);
  const draw=panorama(w+padding,h,false,true),track=staging(w,h);
  return (g,t)=>{
    if(t<cuts[1]){
      const v=t/cuts[1],light=smooth(v);
      g.save();
      const z=1+.19*light;
      g.translate(w*.5*(1-z),h*.55*(1-z));g.scale(z,z);
      draw(g,t,padding*(.15+.76*v));
      g.restore();
      box(g,'rgba(29,18,74,'+(.65*(1-light))+')',0,0,w,h);
      const r=rng(119);
      for(let i=0;i<66;i++)gleam(g,w*r(),h*.32*r(),(1-light)*(1.3+sin(t*3+i)));
      motes(g,w,h,t,70);
    }else if(t<cuts[2])trophy(g,w,h,t-cuts[1]);
    else if(t<cuts[3])ready(g,w,h,t-cuts[2],track);
    else race(g,w,h,t-cuts[3],track);
    const shutter=h*.085;
    box(g,'#160f21',0,0,w,shutter);box(g,'#160f21',0,h-shutter,w,shutter+1);
    if(t>11.36){
      const bars=round((t-11.36)/.29*h*.52);
      box(g,'#160f21',0,0,w,bars);box(g,'#160f21',0,h-bars,w,bars+1);
    }
  };
}
C.openingFilm={film,shot,sounds,duration:cuts.at(-1)};
})();
