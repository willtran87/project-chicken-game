// Concept 2. Make hay while the sun shines. Every race you win puts another
// bale under your bird, so the table is a row of stacks you can read across a
// field.
(() => {
'use strict';
const {W,H,hash,noise,rng,box,stroke,clamp,mix,smooth,ink,hex,etch,frame,surface,straw,beast,put,league}=RD;
const {sin,cos,PI,abs,floor,min,max,round,hypot,exp}=Math;
const HY=246,FOOT=364,BW=66,BH=29,at=i=>50+i*88.5;
const looks={
  mid:{sky:hex('3388b4 4a9cbf 6fb3c9 96c9d0 bddbd0 dce8c8 f2eebb fff0b0 fff8d8'),sun:-30,power:.8,glow:.5,cloud:.53,soil:hex('4c3524 6e4b28 93682c b98a38 d9ab48 eec661 fadb80 ffeba6'),back:0x5f9b84,front:0x35705f,edge:0xfff0a8,tint:[.92,.98,.92],hay:0,rim:0xfff3bd,shade:[.74,.72,.9],light:[1.06,1.02,.94],dark:'#5a3a2c'},
  end:{sky:hex('35518c 5a66a0 8a7aac b98da6 dc9f96 f2b487 fdcb7c ffe08c fff2be'),sun:-10,power:.92,glow:.55,cloud:.53,soil:hex('43263a 653a38 8e5534 b97838 dd9c40 f3bb52 fdd471 ffe89a'),back:0x7a6f86,front:0x4a4a66,edge:0xffd27a,tint:[.95,.74,.68],hay:0,rim:0xffd68a,shade:[.72,.58,.78],light:[1.1,.98,.82],dark:'#4a2440'}
};
const hayInk=hex('4d2716 7a421c a5651f cb8a2b e6ac40 f6c95c ffdf85 fff1b8');
// One bale from the front: strings, loose ends, and light from the left.
const bales=new Map();
function bale(kind,seed,lidded){
  const id=[kind,seed,lidded].join();if(bales.has(id))return bales.get(id);
  const w=BW+6,h=BH+(lidded?8:0),oy=lidded?8:0;
  const cv=etch(w,h,(x,y)=>{
    const j=y-oy,i=x-3,half=kind?BW/2:BW,m=kind?floor(i/half):0,u=(i-m*half)/half,ragged=2.2*(noise(1,j*2,3,seed)-.5)*2;
    if(lidded&&j<0){const t=(j+8)/8,l=3+(1-t)*7;if(i<l||i>BW-l+(1-t)*2)return -1;return ink(hayInk,clamp(.86+.2*(noise(x*2,y*4,4,seed)-.5)-(kind&&abs(i-half)<1?.4:0)),x,y,.7)}
    if(i<-1+ragged||i>BW+ragged)return -1;
    const band=kind?abs(u-.5)<.03:min(abs(u-.24),abs(u-.76))<.017,near=kind?abs(u-.5):min(abs(u-.24),abs(u-.76));
    let v=.66-.34*u*(kind?.45:1)-.12*(kind?m:0)+(kind?(noise(x*1.6,j*1.6,3,seed)-.5)*.5:(noise(x*.5,j*2.4,3.2,seed)-.5)*.5);
    v+=j<3?.18:0;v-=smooth(BH-7,BH,j)*.42;v-=.14*exp(-(near*(kind?33:66))/2.2);if(u<.035||u>.975)v-=.2;
    if(hash(x,j,seed)>.965)v+=.3;
    return band?ink(hex('7d2f24 b34a30 dd7a4a'),clamp(.8-u*.5+(j<4?.3:0)),x,y,.5):ink(hayInk,clamp(v),x,y,.75);
  });
  bales.set(id,cv);return cv;
}
function page(key){
  const t=league.tables[key],k=looks[key],g=frame(),late=key==='end';
  league.sky(g,HY,k.sky,{sun:k.sun,power:k.power,glow:k.glow,reach:late?330:260,base:.7,cloud:k.cloud,seed:33});
  league.skyline(g,HY,{back:k.back,front:k.front,edge:k.edge,sun:80,tint:k.tint,glow:k.tint,barn:late?null:300,fair:late?570:436});
  league.rows(g,HY,k.soil,(x,y)=>.52+.2*exp(-(y-HY)/20)-.1*smooth(HY,H,y)+(x<240?.1*(1-x/240):0)+(noise(x*.4,y*1.5,30,4)-.5)*.16,300);
  // Cut stalks near your feet.
  const r=rng(5);for(let n=0;n<620;n++){const y=HY+34+r()**.7*(H-HY-34),x=r()*W,s=(y-HY)/90;stroke(g,r()<.5?'#fff0b0':r()<.5?'#a8702c':'#e8bd58',x,y,x+(r()-.5)*2*s,y-3*s,1)}
  const tops=t.rows.map(([,w],i)=>FOOT-w*BH-(w?3:0));
  // Long shadows first, so no stack is painted over by its neighbour's.
  const veil=surface(W,H);veil.fillStyle=k.dark;
  t.rows.forEach(([,w],i)=>{const x=at(i),L=BW/2,tall=w*BH+48,dx=tall*(late?.95:.62),dy=tall*.2;veil.beginPath();veil.moveTo(x-L+4,FOOT-2);veil.lineTo(x+L+2,FOOT+5);veil.lineTo(x+L+dx,FOOT+5-dy*.55);veil.lineTo(x+L+dx-26,FOOT-8-dy*.62);veil.lineTo(x+L-4,FOOT-14);veil.fill()});
  const sh=veil.getImageData(0,0,W,H).data;g.drawImage(etch(W,H,(x,y)=>sh[(y*W+x)*4+3]>120&&RD.grain(x,y)<(late?.66:.58)?parseInt(k.dark.slice(1),16):-1),0,0);
  t.rows.forEach(([id,wins],i)=>{
    const x=at(i);
    for(let n=0;n<wins;n++){const cv=bale((n+i)%2,(i*7+n*3)%11,n===wins-1),jog=n?round((hash(i,n,4)-.5)*7):0;g.drawImage(cv,round(x-BW/2-3+jog),FOOT-(n+1)*BH-(n===wins-1?8:0))}
    straw(g,x,FOOT+1,BW*.62,6,wins?46:80,i+3,()=>late?.72:.82,13);
    const up=i<2,down=i>5,b=beast('f'+id,i?118:132,{yaw:i?(i%2?.42:-.3):.2,elevation:.03,action:up?'emote':'idle',frame:up?3:i%4,expression:up?'happy':down?'sad':undefined},{shade:k.shade,light:k.light,rim:[{from:[-1,-.35],color:k.rim,width:3,power:.95,inner:.5},{from:[-.2,-1],color:k.rim,width:2,power:.6,inner:.3}]});
    put(g,b,x,tops[i]+(wins?1:3));
    if(wins)straw(g,x,tops[i]+1,20,3,14,i+17,()=>.9,9);
  });
  // The line that decides it: a flag before third, and one before seventh.
  RD.page(g,league.title(t)+league.top+league.move(true,late?'Going up to County':'Top 2 go up',late?300:at(.5)*2,late?292:262)+league.move(false,late?'Down to Backyard':'Bottom 2 go down',at(6.5)*2,late?350:476)
    +t.rows.map((r,i)=>league.tag(i,r,at(i)*2,748,170)).join(''),league.css+`
#concept .farm{font-size:19px;white-space:nowrap;padding:8px 0 10px}`);
}
Object.assign(RD.shots,{'2-mid':()=>page('mid'),'2-end':()=>page('end')});
})();
