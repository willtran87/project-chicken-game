// Concept 3. Broad daylight, two close-ups. The white rail between the lanes is
// the lead: whoever is winning presses it down on the other.
(() => {
'use strict';
const {C,L,O,W,H,hash,noise,rng,surface,box,oval,stroke,clamp,mix,smooth,grain,ink,hex,etch,run,bird,stand,frame,show,text}=RD;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,sqrt}=Math;
const THICK=30;
const noon={shade:[.94,.84,.94],light:[1.08,1.03,.95],rim:[{from:[.35,-.94],color:0xfffbe0,width:4,power:.75}]};
const under={shade:[.62,.44,.62],light:[1,.82,.8],rim:[{from:[-.9,.3],color:0xffb070,width:3,power:.6}]};
// ---- Behind Mabel: a wide sky and sunflowers going by.
const cloud=['#8fc6d8','#bfe3e6','#e9f6ec','#fffdf0'];
function heaven(g,y0,cool=1){
  g.drawImage(L.gradient(W,H,[[0,cool?0x1f86b8:0xb8432e],[y0/H*.55,cool?0x4db7d4:0xdc6a3a],[y0/H,cool?0xb4e6de:0xffc27a],[1,cool?0xe8f4d0:0xffdca0]]),0,0);
}
function clouds(g,y0){L.cumulus(g,120,y0-62,1.35,cloud,5);L.cumulus(g,392,y0-96,.8,cloud,8);L.cumulus(g,640,y0-46,1.5,cloud,12);L.cumulus(g,30,y0-128,.6,cloud,15)}
function hedge(g,y0,tones=['#2f6b4b','#458a4b','#6aa84c']){
  for(let x=0;x<W;x++){const v=8+noise(x+9,2,30,4)*15+noise(x,1,8,2)*8;box(g,tones[0],x,y0-v,1,v+3);box(g,tones[1],x,y0-v,1,v*.55);if(hash(x,3,2)>.4)box(g,tones[2],x,y0-v,1,2)}
}
const mill=(g,x,y,k)=>{g.drawImage(O.model('mill'),x,y,152*k,150*k);g.drawImage(O.model('rotor'),x,y-18*k,152*k,150*k)};
const smear=(g,c,x,y,w,h)=>{g.fillStyle=c;for(let j=0;j<h;j++){const e=abs((j+.5)/h*2-1),q=round(w*(1-e*e*.55)*(.86+.14*hash(floor(x),floor(y)+j,3)));g.fillRect(round(x-q/2+hash(j,floor(x),5)*3),round(y+j),q,1)}};
function sunflowers(g,y0,y1,speed=1){
  g.drawImage(etch(W,ceil(y1-y0),(x,y)=>{const v=noise(x/(8+speed*10),y*1.2,2,4)*.6+noise(x/3,y,3,9)*.4;return ink(hex('1d5a45 2b7448 45913f 6fae41 9cc84a'),v*.8+.05,x,y)}),0,y0);
  for(let row=0;row<9;row++){
    const u=row/8,s=mix(2.2,17,u**1.5),y=mix(y0+1,y1-26,u**1.35),r=rng(row+40),gap=s*mix(2.3,2.7,u);
    for(let x=-20+r()*gap;x<W+30;x+=gap*(.75+r()*.5)){
      const Y=y+(r()-.5)*s*1.1,w=s*2+s*1.5*speed*(.4+u);
      if(s>5)smear(g,'#2b6d42',x-s*.5,Y+s*.7,w*.7,s*1.5);
      smear(g,'#c9731c',x,Y-s*.82,w*1.04,s*1.76);smear(g,r()<.5?'#ffc524':'#ffd63d',x,Y-s*.95,w,s*1.72);if(s>4)smear(g,'#ffee86',x-s*.1,Y-s*.86,w*.72,s*.5);
      smear(g,'#6b2f1c',x,Y-s*.42,w*.48,s*.86);if(s>6)smear(g,'#9a5224',x,Y-s*.36,w*.32,s*.3);
    }
  }
}
// ---- Behind Admiral: red barn boards streaming past.
function boards(g,y0){
  const inks=hex('4a1428 6b1d2c 8c2a2e ac3a2f c94f33 e06b3d f08c50');
  g.drawImage(etch(W,H,(x,y)=>{
    const n=floor((y-x*0)/19),q=((y%19)+19)%19;
    let v=.46+(hash(n,2,4)-.5)*.22+(noise(x/42+n*13,y,2,6)-.5)*.3+(noise(x/120,y/3,2,3)-.5)*.24;
    if(q<1)v-=.4;else if(q<3)v+=.14;
    return ink(inks,v,x,y,.9);
  }),0,0);
  for(let i=0;i<4;i++){const x=70+i*196;for(let k=0;k<44;k++){const a=.5-abs(k-22)/44;g.globalAlpha=clamp(a*1.5);box(g,'#ffe2b0',x+k,0,1,H)}g.globalAlpha=1}
}
function corn(g,y0,seed,shade=0){
  const r=rng(seed),greens=shade?['#1a3a30','#28543a','#3d6e3c','#668b40']:['#1f5a3a','#2f7a3e','#55a044','#93c44c'];
  box(g,greens[0],0,y0-70,W,H);
  for(let layer=0;layer<3;layer++)for(let x=-20+r()*20;x<W+30;x+=15+r()*10-layer*1){
    const base=H,top=y0-120+layer*26+r()*34,c=greens[layer+1],d=greens[layer];
    for(let y=top;y<base;y+=1)box(g,(y>>2)%6?c:d,x+sin(y/70+x)*3,y,3+layer,1);
    for(let k=0;k<7;k++){const y=top+22+k*34+r()*14,e=(k+layer)%2?1:-1,len=34+r()*26;for(let i=0;i<len;i++){const u=i/len,X=x+e*i,Y=y-sin(u*PI*.8)*20+u*u*18,w=5*sin(PI*min(1,u*.85+.12));box(g,d,X,Y-w/2,1.6,w+2);box(g,c,X,Y-w/2,1.6,w)}}
    if(layer>0&&r()<.62){const y=top+66+r()*70,e=r()<.5?1:-1;for(let i=0;i<32;i++){const w=6.4*sin(PI*clamp(.14+i/32*.86));box(g,'#a35a14',x+e*8-w,y+i,w*2+1,1);for(let q=-w+1;q<w-1;q+=3)box(g,(i%3)?'#ffc92e':'#e99a1e',x+e*8+q,y+i,2,1);if(i%3===1)box(g,'#fff0a0',x+e*8-w*.4,y+i,2,1)}for(let i=0;i<18;i++)box(g,d,x+e*8-7+i*.2,y+16+i,3,1),box(g,d,x+e*8+6-i*.2,y+16+i,3,1)}
    for(let k=0;k<5;k++)stroke(g,'#e6c65c',x+1,top,x+(k-2)*5,top-13+abs(k-2)*3,1);
  }
}
function fair(g,y0,warm=0,shift=0){
  heaven(g,y0,!warm);if(!warm)clouds(g,y0);hedge(g,y0+4);
  g.drawImage(etch(W,H-y0,(x,y)=>ink(warm?hex('8a4a34 a8603a c98a4a dda55c efc27a'):hex('2f7a46 4a9648 6fb04c 98c957 c0dd70'),.3+noise(x/22,y*1.3,2,5)*.5+y/900,x,y)),0,y0);
  const cols=[['#e8452f','#fff3d2'],['#1aa39a','#fff3d2'],['#ffbf2e','#fff3d2'],['#d6456f','#fff3d2']];
  [[70,1.5,0],[262,1.15,1],[430,1.6,2],[604,1.2,3],[742,1.45,0]].forEach(([x,k,c])=>{x-=shift;c=(c+(warm?2:0))%4;
    const h=70*k,w=64*k,b=y0+16;
    for(let i=-w;i<=w;i++){const u=abs(i)/w,s=floor((i+w)/(w*2)*8)%2,sh=i>w*.3;box(g,cols[c][s],x+i,b-h*.62,1,h*.62);if(sh){g.globalAlpha=.25;box(g,'#4a1a3a',x+i,b-h*.62,1,h*.62);g.globalAlpha=1}
      const top=b-h*.62-(1-u)**1.35*h*.9;box(g,cols[c][s],x+i,top,1,b-h*.62-top+5);if(sh){g.globalAlpha=.25;box(g,'#4a1a3a',x+i,top,1,b-h*.62-top+5);g.globalAlpha=1}}
    for(let i=-w;i<w;i+=w/6){oval(g,cols[c][1],x+i+w/12,b-h*.62+4,w/13,4)}
    stroke(g,'#6b2f3a',x,b-h*1.52,x,b-h*1.52-16,1);for(let i=0;i<9;i++)box(g,cols[c][0],x+1,b-h*1.52-16+i*.8,12-i*1.3,1);
  });
}
// ---- The rail: a painted timber, laid across the picture at a slope.
const line=(r,x)=>r.y+(x-W/2)*r.tilt;
function rail(g,r,{crack=0,posts=1}={}){
  const paint=hex('6b5568 94808a bba9a4 d9ccbc f0e7d3 fffaec fffef8'),T=r.thick||THICK;
  // Its shade falls on the lane below.
  for(let x=0;x<W;x++){const y=round(line(r,x))+T;for(let i=0;i<26;i++){g.globalAlpha=.5*(1-i/26);box(g,'#2a0d26',x,y+i,1,1)}}g.globalAlpha=1;
  for(let x=0;x<W;x++){
    const y=round(line(r,x));
    for(let j=-1;j<=T;j++){
      let v=j<0||j===T?-1:j<3?.96:j<T*.6?.8-(j/T)*.14:.52-(j/T)*.16;
      if(v>=0){v+=(noise(x/26+3,j,1.7,4)-.5)*.2;if(noise(x/9,j,4,14)>.86)v-=.3;if(j===floor(T*.6))v-=.3}
      box(g,v<0?'#2b1428':'#'+ink(paint,v,x,j,.7).toString(16).padStart(6,'0'),x,y+j,1,1);
    }
  }
  if(posts)for(const X of [96,336,576]){
    const y=round(line(r,X)),n=26;
    for(let i=-n/2;i<n/2;i++){const u=(i+n/2)/n,c=u<.12?'#8b2430':u<.5?'#ef4a35':u<.8?'#cf3430':'#96242f';box(g,'#2b1428',X+i,y-13,1,T+26);box(g,c,X+i,y-12,1,T+24);box(g,u<.5?'#fff6e0':'#d9c6bd',X+i,y+4,1,T-8)}
    box(g,'#ffb09a',X-n/2+3,y-12,n-8,2);oval(g,'#5e4a5e',X,y+T/2,4);oval(g,'#e8e0d8',X-1,y+T/2-1,2);
  }
  if(crack){const r2=rng(7);let X=crack,Y=line(r,crack)-1;for(let i=0;i<T+2;i+=2){const nx=X+(r2()-.5)*11;stroke(g,'#2b1428',X,Y+i,nx,Y+i+2,3);X=nx}
    for(let k=0;k<5;k++){let a=crack,b=line(r,crack)+4+k*5,e=k%2?1:-1;for(let i=0;i<5;i++){const n=a+e*(5+r2()*9),m=b+(r2()-.5)*5;stroke(g,'#5e4a5e',a,b,n,m,1);a=n;b=m}}}
}
// Fill one side of the rail from another picture.
function side(g,src,r,top){
  for(let x=0;x<W;x++){const y=clamp(round(line(r,x))+(top?3:(r.thick||THICK)-3),0,H);if(top)g.drawImage(src,x,0,1,y,x,0,1,y);else if(y<H)g.drawImage(src,x,y,1,H-y,x,y,1,H-y)}
}
function whoosh(g,n,seed,cols,y0,y1){const r=rng(seed);for(let i=0;i<n;i++){const y=y0+r()*(y1-y0),x=r()*W,w=40+r()*150;g.globalAlpha=.35+r()*.5;box(g,cols[i%cols.length],x,y,w,r()<.3?2:1)}g.globalAlpha=1}
function feathers(g,x,y,sx,sy,n,seed,pale='#fff3c4',shade='#ee9a34'){const r=rng(seed);for(let i=0;i<n;i++)L.feather(g,x+(r()-.5)*sx,y+(r()-.5)*sy,6+floor(r()*6),r()*6,pale,shade)}
function straw(g,n,seed,y0,y1){const r=rng(seed);for(let i=0;i<n;i++){const x=r()*W,y=y0+r()*(y1-y0),a=(r()-.5)*1.1;stroke(g,i%3?'#ffd64e':'#fff2b4',x,y,x+cos(a)*(5+r()*9),y+sin(a)*8,1)}}
const worlds={
  dash:[g=>{heaven(g,150);clouds(g,150);hedge(g,152);g.drawImage(O.model('barn'),92,38,128,126);mill(g,532,44,.74);sunflowers(g,150,400,1)},g=>boards(g)],
  forage:[g=>{heaven(g,150);clouds(g,150);corn(g,170,5)},g=>{box(g,'#22443a',0,0,W,H);corn(g,250,9,1)}],
  flair:[g=>{fair(g,214);pennants(g,64,30);pennants(g,98,110)},g=>{fair(g,392,1,96)}]
};
function pennants(g,y,phase,cols=['#e8472f','#ffc83c','#fff3cf','#1fa596']){
  let px,py;for(let x=-20;x<=W+20;x++){const u=((x+phase)%240+240)%240/240,Y=y+34*4*u*(1-u);if(px!==undefined)stroke(g,'#3a2140',px,py,x,Y,1);px=x;py=Y;
    if((x+phase)%22===0){const c=cols[floor((x+phase)/22+400)%4];for(let i=0;i<17;i++){box(g,c,x-8+i*.5,Y+1+i,17-i,1);if(i<2)box(g,'#fffbe8',x-8+i*.5,Y+1+i,17-i,1)}}}
}
function race({skill='dash',r={y:262,tilt:-.05},mabel,admiral,m=[330,356,486],a=[250,590,440],after,before,opt}={}){
  const g=frame(),up=frame(),low=frame();
  worlds[skill][0](up);whoosh(up,skill==='flair'?14:26,3,['#fffbe0','#ffe89a'],60,300);
  worlds[skill][1](low);whoosh(low,26,8,['#ffd9a0','#ff9a60'],250,450);
  before?.(up,low);
  stand(up,bird('mabel',mabel,m[2],noon),m[0],m[1]);
  stand(low,bird('admiral',admiral,a[2],under),a[0],a[1]);
  after?.(up,low);
  side(g,low.canvas,r,false);side(g,up.canvas,r,true);rail(g,r,opt);
  return g;
}
const S={span:140,elevation:.05};
Object.assign(RD.shots,{
  's3-race'(){const g=race({mabel:{...run(2,{lean:.24,open:.7,soar:.22}),yaw:.98,...S},admiral:{...run(5,{lean:.2,open:0,wing:.4,look:-.1}),yaw:.86,...S},m:[384,350,500],a:[222,556,452]});straw(g,34,3,190,440);feathers(g,180,200,240,120,7,2);L.vignette(g,W,H,.3);return show(g,q=>RD.hud(q))},
  's3-forage'(){const g=race({skill:'forage',r:{y:240,tilt:.045},mabel:{...run(1,{lean:.5,open:0,wing:.3,duck:12,thrust:8}),yaw:.98,...S},admiral:{...run(5,{lean:.3,open:0,wing:.4,duck:8}),yaw:.86,...S},m:[372,316,480],a:[214,532,452]});const r=rng(5);for(let i=0;i<60;i++){const x=r()*W,y=150+r()*280;box(g,'#a8621a',x,y+1,4,4);box(g,'#ffcf38',x,y,4,3);box(g,'#fff3b0',x,y,2,1)}L.vignette(g,W,H,.3);return show(g,q=>RD.hud(q,1,1))},
  's3-flair'(){const g=race({skill:'flair',r:{y:276,tilt:-.06},mabel:{...run(4,{lean:-.04,open:1,soar:.9,beat:.05}),yaw:.7,...S},admiral:{...run(1,{lean:0,open:.7,soar:.6}),yaw:.7,...S},m:[378,366,480],a:[206,562,440]});feathers(g,300,180,420,150,8,6);L.vignette(g,W,H,.3);return show(g,q=>RD.hud(q,1,0))},
  's3-whistle'(){
    const g=race({r:{y:356,tilt:-.035,thick:32},mabel:{...run(2,{lean:.22,open:1.05,soar:.5,beat:.05,thrust:5,gape:6}),yaw:.72,...S},admiral:{action:'idle',frame:0,expression:'surprised',yaw:.55,elevation:.05,span:140},m:[362,364,560],a:[236,640,450],opt:{crack:362,posts:0},
      before(up){const c=[362,210];L.rays(up,...c,470,0,0xfff6c0,.75,22,.07);L.glow(up,...c,260,0xffffff,.5)}});
    const r=rng(9);for(let i=0;i<34;i++){const x=362+(r()-.5)*560,y=352-(x-362)*.035-r()*46*(1-abs(x-362)/320);L.dust(g,[0x8a5a48,0xb98660,0xe2b684,0xf8dca8,0xfff3cf,0xffffff],x,y+4,16+r()*28,.2+r()*.5,i)}
    for(let i=0;i<20;i++){const a=PI+r()*PI,d=50+r()*190,x=362+cos(a)*d*1.5,y=352+sin(a)*d*.62;stroke(g,'#5e4a5e',x,y+1,x+cos(a)*(8+r()*16),y+1+sin(a)*10,3);stroke(g,'#fffaec',x,y,x+cos(a)*(8+r()*16),y+sin(a)*10,2)}
    feathers(g,362,190,640,260,13,4);L.vignette(g,W,H,.28);return show(g,q=>RD.hud(q,1,1,1));
  },
  's3-win'(){
    const g=frame(),up=frame(),low=frame(),r={y:338,tilt:-.012,thick:30};
    heaven(up,216);clouds(up,206);L.cumulus(up,540,70,1.1,cloud,21);hedge(up,226);up.drawImage(O.model('barn'),332,96,146,144);mill(up,616,112,.78);sunflowers(up,224,420,0);
    boards(low);stand(low,bird('admiral',{action:'idle',frame:0,expression:'sad',yaw:-.5,elevation:.05,span:140},300,under),622,552);
    side(g,low.canvas,r,false);side(g,up.canvas,r,true);rail(g,r,{posts:0});
    const on=(who,x,n,pose)=>stand(g,bird(who,{span:140,elevation:.04,...pose},n,noon),x,line(r,x)+5);
    on('white',384,214,{action:'emote',frame:3,yaw:.8,expression:'happy'});on('red',604,218,{action:'emote',frame:4,yaw:-.9,expression:'happy'});on('dark',684,184,{action:'emote',frame:2,yaw:-.8,expression:'happy'});on('mabel',556,112,{action:'emote',frame:5,yaw:-.7,expression:'happy'});
    on('mabel',492,330,{action:'emote',frame:4,yaw:.3,expression:'happy',motion:{rise:7,feet:3,pitch:-.08,spread:1.2,bank:.06,dip:-.18,look:0,tilt:.06,tuck:0,gape:3,soar:.72,reach:.62}});
    straw(g,26,9,60,340);feathers(g,500,150,420,240,12,6,'#fffaf0','#e8b46a');L.vignette(g,W,H,.28);
    return show(g,q=>RD.verdict(q,{fade:'#0d3352',wide:740,name:'#ffd84a',strong:.86,link:'#e6f6ff'}));
  }
});
RD.rail={race,rail,sunflowers,boards,corn,fair,worlds};
})();
