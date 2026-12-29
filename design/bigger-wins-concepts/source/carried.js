// Concept 3. The bell goes, the crowd runs on, and the birds you beat carry you
// home across the stubble with the sun behind you. Come second and you carry.
(() => {
'use strict';
const {C,A,L,W,H,hash,noise,rng,box,oval,stroke,clamp,mix,smooth,ink,hex,etch,frame,beast,put,surface,league,win,veil,winCss,page,metals,medal}=RD;
const {sin,cos,PI,abs,floor,max,min,round,hypot,exp}=Math;
const HY=286,skyInk=hex('241a4c 3a2560 633474 984176 cf5768 f07a4c ffa548 ffcf62 ffe88e fffbd6'),soil=hex('1f1026 35182c 57283a 7f3f35 aa6133 d08b3a eeb54c ffd97a');
const back={shade:[.46,.32,.5],light:[.98,.72,.66]};
const looks=[{color:1,scarf:3,sex:'H',comb:1,tail:0},{color:3,scarf:4,sex:'H',comb:0,tail:1},{color:0,scarf:6,sex:'R',comb:2,tail:1},{color:2,scarf:2,sex:'H',comb:1,tail:1},{color:1,scarf:7,sex:'R',comb:0,tail:1},{color:0,scarf:2,sex:'H',comb:1,tail:0}];
function place(sun,power=1){
  const g=frame();
  league.sky(g,HY,skyInk,{sun,power:.78*power,glow:.66,reach:230,cloud:.55,seed:33});
  // The sun itself, resting on the hedges.
  g.drawImage(etch(260,200,(x,y)=>{const d=hypot(x-130,y-150);if(y+HY-168>HY-2)return -1;return d<112?ink(hex('ffb84c ffd76a fff0a4 fffbe2'),clamp(1.1-d/150),x,y,.5):-1}),sun-130,HY-168);
  league.skyline(g,HY,{back:0x4a2348,front:0x2a1434,edge:0xffd27a,sun,tint:[.72,.42,.5],glow:[.9,.5,.5],barn:-30,fair:600});
  league.rows(g,HY,soil,(x,y)=>.2+.5*exp(-abs(x-sun)/190)*(.5+.5*exp(-(y-HY)/90))+.1*exp(-(y-HY)/20),sun);
  return g;
}
const rim=(x,sun,p=1)=>[{from:[x<sun?1:-1,-.5],color:0xffe39a,width:4,power:p,inner:.4},{from:[0,-1],color:0xffc46a,width:2,power:p*.9,inner:.2}];
function person(sun,[who,x,y,n,pose={},flip,dark=1]){
  const b=beast(who,n,{elevation:.02,...pose},{shade:back.shade.map(v=>v*dark),light:back.light.map(v=>v*dark),rim:rim(flip?2*sun-x:x,sun)});
  return {b,x,y,flip};
}
const lay=(g,o,sun)=>{league.cast(g,o.b.cv,o.x,o.y-2,{lean:(o.x-sun)/-260,long:-.42,color:'#1c0a20',alpha:.55,flip:o.flip});put(g,o.b,o.x,o.y,o.flip)};
const kite=(g,x,y,c,k=1)=>{stroke(g,'#1c0a20',x,y,x,y-34*k,2);for(let i=0;i<26*k;i++){const w=sin(i/5)*2;box(g,c[0],x+1+i,y-34*k+w,1,14*k);box(g,c[1],x+1+i,y-34*k+w,1,4*k)}};
const hats=(g,seed,n,x0,x1,y0,y1)=>{const r=rng(seed);for(let i=0;i<n;i++){const x=x0+r()*(x1-x0),y=y0+r()*(y1-y0),a=r()*3;stroke(g,['#fff0c0','#ffd45c','#ffb043'][i%3],x,y,x+cos(a)*7,y+sin(a)*4,1)}};
RD.shots['3-a']=()=>{
  const sun=360,g=place(sun);
  const run=(i,x,y,n,flip)=>person(sun,[{owner:1,...looks[i%6]},x,y,n,{yaw:1.1,action:'run',frame:i*3%8,frames:8,gait:{bob:6,lean:.2,lift:12,air:6,reach:19,wing:.42,beat:.55,thrust:4,duck:2.4,soar:.3,open:.74}},flip,.8]);
  const far=[...Array(9)].flatMap((_,i)=>[run(i,30+i*34,316+(i%3)*5,58,false),run(i+2,690-i*34,316+((i+1)%3)*5,58,true)]);
  far.forEach(o=>lay(g,o,sun));
  const me=person(sun,['mabel',360,372,176,{yaw:.35,action:'emote',frame:2,expression:'happy'}]);
  lay(g,me,sun);
  [[0,96,424,150,false],[3,14,400,132,false],[1,214,410,120,false],[4,512,412,122,true],[5,626,424,150,true],[2,708,402,132,true]].forEach(([i,x,y,n,f])=>lay(g,run(i+1,x,y,n,f),sun));
  kite(g,150,340,['#c22a3c','#ff6a5a']);kite(g,584,336,['#1c8aa0','#5fd0c4']);
  hats(g,5,150,0,W,40,300);L.vignette(g,W,H,.42);
  page(g,`<div class="line at" style="left:720px;top:36px">The bell goes, and everyone runs on.</div><div class="skip at cap">Skip</div>`,winCss);
};
RD.shots['3-b']=()=>{
  const sun=486,g=place(sun);
  const fan=(i,x,y,n,flip)=>person(sun,[{owner:1,...looks[i%6]},x,y,n,{yaw:.75,action:i%2?'emote':'idle',frame:i%8,expression:'happy'},flip,.72]);
  [...Array(8)].forEach((_,i)=>{lay(g,fan(i,262+i*24,318+(i%3)*4,62,false),sun);lay(g,fan(i+3,716-i*22,318+(i%3)*4,62,true),sun)});
  // Tilly has the front, Daisy and Relish the back. The bale rides on two poles.
  const walk=(who,x,y,n,frame,yaw=1.2)=>person(sun,[who,x,y,n,{yaw,action:'walk',frame,frames:8,expression:'sad'}]);
  const bearers=[walk('daisy',420,392,150,1),walk('relish',372,404,156,5),walk('tilly',592,398,158,3)];
  const Y=290;
  lay(g,bearers[0],sun);
  g.drawImage(etch(330,9,(x,y)=>ink(hex('2a1018 5a2a1c 9a5a2c e0a050 ffe09a'),clamp(.75-y/11+(noise(x,y*3,6,2)-.5)*.3),x,y,.6)),340,Y+20);
  g.drawImage(etch(168,54,(x,y)=>{
    const e=min(x,167-x,y,53-y),tie=abs(x-46)<3||abs(x-122)<3;if(e<1&&hash(x,y,1)>.5)return -1;
    const s=noise(x*.5,y*2.6,4,8);return tie?ink(hex('3a1420 7a2a28 b8502e'),.7-y/80,x,y,.6):ink(hex('4a2020 7e431f b87428 e2a43a fdce5a ffe99a'),clamp((s-.5)*.9+.62-y/85+(y<5?.3:0)-.16*abs(x-84)/84),x,y,.8);
  }),402,Y-30);
  g.drawImage(etch(330,9,(x,y)=>ink(hex('2a1018 5a2a1c 9a5a2c e0a050 ffe09a'),clamp(.62-y/11+(noise(x,y*3,6,4)-.5)*.3),x,y,.6)),330,Y+30);
  const star=person(sun,['mabel',sun,Y-24,232,{yaw:.5,action:'emote',frame:2,expression:'happy'}]);
  put(g,star.b,star.x,star.y);
  // Her medal, on its ribbon.
  for(const k of [-1,1])for(let j=0;j<30;j++)box(g,k<0?'#e5434a':'#ad2538',sun+8+k*(20-j*.55)-3,Y-100+j,6,1);
  g.drawImage(medal(17,'mabel',metals.gold,{size:1.9,dy:.3}),sun+8-18,Y-76);
  lay(g,bearers[1],sun);lay(g,bearers[2],sun);
  [[2,688,440,168,true],[4,280,446,160,false]].forEach(([i,x,y,n,f])=>lay(g,fan(i,x,y,n,f),sun));
  kite(g,664,332,['#c22a3c','#ff6a5a'],1.2);kite(g,300,320,['#1c8aa0','#5fd0c4'],1.1);
  hats(g,9,210,250,W,20,330);
  veil(g,400,'#1a0818',.9);L.vignette(g,W,H,.36);
  page(g,win('Gold','Mabel wins Worm Rush',{y:196,size:150,beat:'Tilly was 17 points behind.'}),winCss);
};
})();
