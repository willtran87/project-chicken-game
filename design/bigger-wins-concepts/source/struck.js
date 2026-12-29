// Concept 1. Every medal is struck in front of you at the village forge. A
// white-hot blank, one blow of the drop hammer, and the metal's own colour as
// it cools is what tells you where you came.
(() => {
'use strict';
const {C,L,W,H,hash,noise,rng,surface,box,oval,stroke,clamp,mix,smooth,ink,hex,etch,frame,beast,put,outline,under,sparks,relight,metals,medal,win,veil,winCss,page,league}=RD;
const {sin,cos,PI,abs,floor,min,max,round,hypot,exp,sqrt}=Math;
const wood=hex('07040c 0e0712 190c18 28121c 3d1c1f 582a21 7a3f25 9f5a2a c37c36 e2a24c f7c76c'),iron=hex('08060c 130f19 221b26 372c35 544248 7a5f58 a5836a d3ad7c f7dca0'),hot=hex('7a1c0c b93612 e9611a ff9630 ffc85a ffeea0 fffce8');
function shop(cx,cy,reach,power,shade,floorY=350){
  return etch(W,H,(x,y)=>{
    const n=floor(x/30),u=x-n*30,d=hypot((x-cx)/1.15,y-cy)/reach;let v=power*exp(-d*d*1.1)+.025;
    if(y<floorY){v*=1+(noise(x*2.2+n*50,y/13,2,4)-.5)*.3+(noise(x*1.1+n*31,y/40,3,9)-.5)*.26+(hash(n,3,5)-.5)*.22;if(u<1.4)v*=.3;else if(u<2.6)v*=1.2;
      if(abs(y-92)<8)v*=abs(y-92)===7?.45:1.18}
    else{const k=(y-floorY)/(H-floorY);v*=(.66+.5*k)*(1+(noise(x/8,y*1.4,2,5)-.5)*.7)}
    v*=1-.84*(shade?shade(x,y):0);
    return ink(wood,clamp(v),x,y,.95);
  });
}
// Tools on nails, so the wall belongs to a working forge.
function tools(g,k){
  const c=['#0d0810','#2c1a1e','#5f3a2a'];
  for(const [x,y,l] of [[60,112,70],[92,112,54],[640,112,64],[676,112,78]]){box(g,c[0],x-2,y,6,l);box(g,c[1+k],x-1,y,3,l);oval(g,c[0],x+1,y+l,8,9);oval(g,c[1+k],x+1,y+l,5,6);oval(g,c[0],x+1,y+l,3,4)}
}
// A plain cast block with worn edges, lit from (lx,ly).
const block=(g,x,y,w,h,lx,ly,power=1,slope=0)=>g.drawImage(etch(w,h,(i,j)=>{
  const s=slope*abs(j/h-.5);if(i<s||i>=w-s)return -1;
  const X=x+i,Y=y+j,d=hypot(X-lx,Y-ly),edge=min(i-s,w-s-i,j,h-j);
  let v=.12+power*.72*exp(-d/120)+(noise(X,Y,4,3)-.5)*.14+(hash(X,Y,8)>.985?-.12:0);if(edge<2)v+=.16;else if(edge<4)v-=.08;
  return ink(iron,clamp(v),X,Y,.8);
}),x,y);
const flame=(p=1)=>({shade:[.36*p,.2*p,.26*p],light:[1.36*p,.96*p,.62*p]});
RD.shots['1-a']=()=>{
  const g=frame(),X=360,Y=322;
  // Four birds round the anvil, all looking at the same disc.
  const who=[['mabel',214,408,178,false,.95],['tilly',106,398,150,false,.8],['daisy',508,406,166,true,.95],['relish',622,398,158,true,.8]];
  const birds=who.map(([w,x,y,n,flip,yaw])=>{const far=(X-x)/abs(X-x);return {b:beast(w,n,{yaw,elevation:.05,action:'idle',frame:2,expression:w==='mabel'?'alert':undefined},{...flame(.92),rim:[{from:[flip?-1:1,-.1].map((v,i)=>i?v:(flip?1:1)*1),color:0xffc25a,width:4,power:1,inner:.7}]}),x,y,flip,far}});
  // Their shadows climb the walls behind them.
  const big=birds.map(o=>({...o,s:outline(o.b,2.5,3)}));
  g.drawImage(shop(X,Y-40,330,.98,(x,y)=>y>352?0:big.reduce((m,o)=>max(m,under(o.s,x,y,o.x-o.far*50,398,o.flip)),0)*smooth(96,150,abs(x-X))),0,0);
  tools(g,0);
  // The press: two rails, the weight coming down between them, and the anvil.
  for(const x of [268,436])block(g,x,0,16,Y+20,X,Y,.8);
  block(g,276,0,168,40,X,Y,.35);
  g.globalAlpha=.34;for(let i=0;i<4;i++)block(g,292,78+i*13,136,52,X,Y,.5);g.globalAlpha=1;
  block(g,284,126,152,96,X,Y,1.0);block(g,308,222,104,26,X,Y,1.35);
  for(const x of [296,424])oval(g,'#0d0810',x,150,5);for(const x of [296,424])oval(g,'#7a5f58',x-1,149,3);
  block(g,300,Y+44,120,46,X,Y,.62);block(g,274,Y+88,172,40,X,Y+20,.5);block(g,254,Y+10,212,38,X,Y,1.3);
  league.halo(g,X,Y-6,210,0xff8a2a,.6,1.3);league.halo(g,X,Y-6,96,0xffd27a,.9,1.5);
  g.drawImage(etch(116,30,(i,j)=>{const u=(i-57.5)/57,v=(j-11)/10.5,d=hypot(u,v);if(d<=1)return ink(hot,clamp(1.02-.3*d**4+(noise(i,j,4,3)-.5)*.12),i,j,.5);const w=(j-18)/10.5;return j>11&&hypot(u,w)<=1?ink(hot,.42-.1*u,i,j,.6):-1}),X-58,Y-10);
  // Sparks that were already flying from the last blow.
  const r=rng(8);for(let i=0;i<210;i++){const a=-PI*(.02+.96*r()),d=30+r()**.6*260,x=X+cos(a)*d*1.15,y=Y+sin(a)*d*.72+d*d*.0011,l=3+r()*11;stroke(g,['#fff6c8','#ffd45c','#ff9a34','#e2561c'][min(3,floor(d/80))],x,y,x+cos(a)*l,y+sin(a)*l*.7+l*.12,r()<.3?2:1)}
  for(const o of [birds[1],birds[3],birds[0],birds[2]])put(g,o.b,o.x,o.y,o.flip);
  L.vignette(g,W,H,.5);
  page(g,`<div class="line at" style="left:720px;top:36px">One blow. Nobody knows the colour yet.</div><div class="skip at cap">Skip</div>`,winCss);
};
RD.shots['1-b']=()=>{
  const g=frame(),X=500,Y=214,R=182;
  const hen=beast('mabel',164,{yaw:.7,elevation:.04,action:'emote',frame:2,expression:'happy'},{shade:[.62,.5,.6],light:[1.22,1.04,.8],rim:[{from:[.7,-.8],color:0xffe08a,width:4,power:1,inner:.6}]});
  const s=outline(hen,3.1,4);
  g.drawImage(shop(X-20,Y-10,330,1.02,(x,y)=>.62*under(s,x,y,250,470)),0,0);
  tools(g,1);
  // The two it beat are already on their nails.
  const hang=(x,y,r,who,m,cloth)=>{for(const k of [-1,1])for(let j=0;j<y-r+6;j++){const c=x+k*(1-j/(y-r+6))*r*.55;box(g,'#1c0a18',c-r*.17-1,j,r*.34+2,1);box(g,k<0?cloth[0]:cloth[1],c-r*.17,j,r*.34,1)}
    g.globalAlpha=.5;oval(g,'#0d0410',x+9,y+12,r+2);g.globalAlpha=1;g.drawImage(medal(r,who,metals[m],{size:2.05,dy:.3}),x-r-1,y-r-1)};
  hang(306,118,46,'tilly','silver',['#2f6d86','#22526b']);
  hang(690,150,42,'daisy','bronze',['#8a4326','#6b311d']);
  league.halo(g,X,Y,330,0xffa03c,.62);
  // The ribbon, then the medal itself.
  for(const k of [-1,1])for(let j=0;j<70;j++){const c=X+k*(1-j/70)*78,w=54;for(let i=0;i<w;i++){const q=i/w,x=round(c-w/2+i);box(g,q<.05||q>.95?'#3a0d1c':q<.2||q>.8?'#ffd35a':q<.34||q>.66?(k<0?'#c22a3c':'#8e1c30'):(k<0?'#e5434a':'#ad2538'),x,j,1,1)}}
  oval(g,'#5a2410',X,Y-R+2,20);oval(g,'#ffc93f',X,Y-R+1,17);oval(g,'#5a2410',X,Y-R,10);
  g.globalAlpha=.55;oval(g,'#0d0410',X+22,Y+26,R+3);g.globalAlpha=1;
  g.drawImage(medal(R,'mabel',metals.gold,{words:'WORM RUSH  1206',size:2.05,dy:.3,dx:.03}),X-R-1,Y-R-1);
  // The last heat is still in the lower edge.
  const img=g.getImageData(X-R,Y-R,R*2,R*2),px=img.data;for(let j=0,p=0;j<R*2;j++)for(let i=0;i<R*2;i++,p+=4){const u=(i-R)/R,v=(j-R)/R,d=hypot(u,v);if(d>.995)continue;const k=smooth(.35,1.05,v*.8+u*.35)*smooth(.3,1,d)*.8;if(k<=0)continue;px[p]+=(255-px[p])*k*.8;px[p+1]=mix(px[p+1],132,k*.72);px[p+2]=mix(px[p+2],40,k*.8)}g.putImageData(img,X-R,Y-R);
  const r=rng(3);for(let i=0;i<120;i++){const a=PI*(.05+.9*r()),d=R*(.96+r()*.42),x=X+cos(a)*d,y=Y+sin(a)*d*.98-r()*30;box(g,['#fff3b0','#ffc84a','#ff8f2e'][i%3],x,y,r()<.2?2:1,r()<.2?2:1)}
  veil(g,420,'#14060e',.82);
  put(g,hen,392,436);
  L.vignette(g,W,H,.36);
  page(g,win('Gold','Mabel wins Worm Rush',{y:196,size:150}),winCss);
};
})();
