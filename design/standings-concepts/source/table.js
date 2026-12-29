// Concept 1. The league table is a real table. The whole league sits down to
// supper in place order: the leaders in the good chairs, the bottom two on
// buckets, and one pie on your plate for every race you've won.
(() => {
'use strict';
const {C,W,H,hash,noise,rng,box,oval,stroke,clamp,mix,smooth,ink,hex,etch,frame,straw,beast,put,league}=RD;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,exp}=Math;
const HY=226,BACK=297,EDGE=312,HEM=402,at=i=>52+i*88;
const looks={
  mid:{sky:hex('1d1840 2c2256 46306e 6d417e 9a527f c5687c e58768 f7ac5e ffcf7a ffe7a8'),sun:360,power:.95,stars:.0004,soil:hex('121530 1a2140 223049 2c4650 3b5f50 5a7a4e 8f8f4c cfa850 f2ca66'),back:0x5a4270,front:0x2d2550,edge:0xffbd68,tint:[.5,.34,.52],fair:[.86,.5,.52],lamp:.72,shade:[.62,.46,.72],light:[1.08,.95,.82]},
  end:{sky:hex('0e0d28 171439 231d4e 352762 513273 78417c a85678 d37a68 eda05f f9c67c'),sun:360,power:.7,stars:.0016,soil:hex('0a0c20 11152e 182239 203440 2c4a44 45633f 7c7a42 c0973f ecc058'),back:0x3d2f5c,front:0x1c1840,edge:0xd98a5c,tint:[.34,.25,.46],fair:[.85,.48,.5],lamp:1,shade:[.5,.38,.68],light:[1.12,.96,.78]}
};
const wood=hex('1c0f1e 351a26 552a2c 7d4031 a75f36 cf8a42 edb75d ffdc90'),gilt=hex('5a2413 8f3f17 c56a1c eb9927 ffc03e ffd862 fff0a4'),cloth=hex('3d2c50 66496c 93707f bf9a8f dfbf9f f1dab2 fbecca fff8e2'),runner=hex('7a3114 ae561b dc8526 f7ae36 ffc84c ffda70 ffeb9e');
const poles=[8,360,712],hang=x=>{const n=x<360?0:1,u=(x-poles[n])/(poles[n+1]-poles[n]);return 70+4*u*(1-u)*30};
const bulbs=[...Array(7)].flatMap((_,i)=>[8+(i+1)*44,360+(i+1)*44]).filter(x=>x!==360);
const lampAt=(x,y)=>bulbs.reduce((v,b)=>v+exp(-hypot(x-b,(y-hang(b)-9)*.8)/62),0);
// The better your place, the better your chair.
function chair(g,i,k){
  const x=at(i);if(i>5)return;
  const good=i<2,w=good?64:50,top=good?[178,198][i]:236,h=BACK-top+6,inks=i===0?gilt:wood;
  g.drawImage(etch(w+8,h+10,(a,b)=>{
    const u=(a-4-w/2)/(w/2),v=b-10,arch=good?10*(1-u*u*.8):3*(1-u*u);
    if(good){const kx=min(hypot(a-8,b-9),hypot(a-w,b-9))<5;if(kx)return ink(inks,clamp(.62+(a%6)/20),a,b,.6);
      const crest=hypot((a-4-w/2)/11,(b-3)/6)<1;if(crest)return ink(i?gilt:hex('8f3f17 dc8526 ffd862 fff6c4'),clamp(.9-abs(a-w/2-7)/16),a,b,.6)}
    if(abs(u)>1||v<9-arch)return -1;
    const rim=abs(u)>1-(good?.2:.17),rail=good?v<17-arch*.9:((v+9)%15<8);
    if(!rim&&!rail){if(!good)return -1;const tuft=hypot((a%14)-7,(v%14)-7)<1.6;return ink(i?hex('241a4a 3b2a68 57408a 7a5fa8'):hex('5a1526 8a2030 b53440 d85a54'),clamp(.62-.35*abs(u)-.002*v+(tuft?-.3:0)+.2*k),a,b,.7)}
    return ink(inks,clamp((rim?.5:.6)+(rim?(u<0?.1:-.12):.05)-(v/h)*.18+.16*k+(noise(a*.6,b*2.4,6,i)-.5)*.16),a,b,.7);
  }),round(x-w/2-4),top-10);
}
function pie(g,x,y,topmost){
  const w=27,h=8;
  g.drawImage(etch(w,h+7,(i,j)=>{
    const u=(i-w/2+.5)/(w/2),lid=4*Math.sqrt(max(0,1-u*u));
    if(abs(u)>1)return -1;
    if(topmost&&j<7){if(j<6-lid)return -1;const lattice=(i+j*2)%7<2||(i-j*2+70)%7<2;return ink(hex('6b1c1c 9d3325 d98a3a f3b95a ffe08c'),clamp(lattice?.85-.25*abs(u+.2):.24+.1*(hash(i,j,3)>.7)),i,j,.5)}
    if(j<6)return -1;
    const v=j-6,crimp=v<3;if(!crimp&&abs(u)>.86)return -1;
    return v>h-1?-1:v>h-3?0x3f1620:ink(hex('6a2c18 96501f c47a30 e6a850 f7cd80 ffe9b0'),clamp(crimp?.72+(i%3===0?-.22:.08)-.2*max(0,u):.42-.24*u-(v>h-3?.16:0)),i,j,.5);
  }),round(x-w/2),y-h-6);
}
function plate(g,x,y){g.drawImage(etch(36,9,(i,j)=>{const d=hypot((i-17.5)/18,(j-4)/4.4);return d>1?-1:ink(hex('5c4a78 a493ad ded0cf fff6e2'),clamp(d>.72?.95-.3*(j/9):.55+.2*(i/36)),i,j,.5)}),x-18,y-5)}
function jar(g,x,y,k){
  const r=rng(x);for(let i=0;i<3;i++){const a=-PI/2+(i-1)*.42,l=15+r()*7,X=x+cos(a)*l*.8,Y=y-17+sin(a)*l;stroke(g,'#2f5a38',x,y-15,X,Y,2);
    g.drawImage(etch(15,15,(p,q)=>{const d=hypot(p-7,q-7),n=cos(Math.atan2(q-7,p-7)*8+i);return d<2.8?0x4a1f1a:d<5.4+n*1.7?ink(hex('c05a14 ec9420 ffc438 ffe67e'),clamp(.85-d/12+k*.2-(q-7)*.03),p,q,.5):-1}),round(X-7),round(Y-7))}
  g.drawImage(etch(14,19,(i,j)=>{const e=abs(i-6.5)/7;return e>1-(j<4?.18:0)?-1:ink(hex('24405a 3d6f86 6ba4ae a9d6cf f0fff0'),clamp((i===3?1:.42)-e*.24-(j>15?.2:0)+(j<2?.3:0)),i,j,.6)}),x-7,y-18);
}
function page(key){
  const t=league.tables[key],k=looks[key],g=frame();
  league.sky(g,HY,k.sky,{sun:k.sun,power:k.power,stars:k.stars,glow:.52,reach:210});
  league.skyline(g,HY,{back:k.back,front:k.front,edge:k.edge,tint:k.tint,glow:k.fair,barn:-6,fair:584});
  const pool=(x,y)=>smooth(420,300,y)*.0+k.lamp*.5*exp(-abs(y-420)/60)*(.6+.4*sin(x/57)**2);
  league.rows(g,HY,k.soil,(x,y)=>.2+.36*exp(-(y-HY)/26)+pool(x,y));
  // Poles and a string of lamps down the length of the table.
  for(const x of poles)g.drawImage(etch(9,250,(i,j)=>ink(wood,clamp(.36-abs(i-3)*.06+.5*lampAt(x+i,62+j)*k.lamp*.6),i,j,.7)),x-4,62);
  for(let x=8;x<712;x++)box(g,'#1a0f22',x,hang(x),1,2);
  for(const b of bulbs){const y=round(hang(b));league.halo(g,b,y+9,46*(.75+.4*k.lamp),0xffc25e,.62*k.lamp);
    box(g,'#2a1426',b-2,y+1,5,4);oval(g,'#ff9d36',b+.5,y+10,5.4,6.4);oval(g,'#ffd566',b+.5,y+9.6,4,5);oval(g,'#fffbe0',b,y+9,2,2.8)}
  // Chairs, then everyone in them.
  t.rows.forEach((r,i)=>chair(g,i,lampAt(at(i),210)*k.lamp*.5));
  t.rows.forEach(([id],i)=>{
    const place=i<1?'top':i<2?'high':i<6?'mid':'low',down=i>5,glow=.92+.14*k.lamp;
    const b=beast('f'+id,i<2?150:138,{yaw:i<1?.12:down?-.5:i%2?.34:-.34,elevation:.04,action:'idle',frame:i%4,expression:i<2?'happy':down?'sad':undefined},
      {shade:k.shade,light:k.light.map(v=>v*glow),rim:[{from:[-.3,-.9],color:0xffd27a,width:3,power:.8*k.lamp+.15,inner:.4},{from:[.8,-.1],color:0xff9a6a,width:2,power:.4,inner:.2}]});
    put(g,b,at(i)-(down?0:3),{top:306,high:312,mid:322,low:348}[place]);
  });
  // The table, its cloth and the hem.
  g.drawImage(etch(W,H-BACK,(x,j)=>{
    const y=j+BACK,seat=floor((x-8)/88),p=(x-8)/88-seat,inside=x>=8&&x<712,you=seat===0,list=you?runner:cloth;
    if(!inside)return -1;
    const light=lampAt(x,y-90)*k.lamp;
    if(y<EDGE)return ink(list,clamp(.6+.2*light+(y===BACK?.2:0)-(p<.015?.2:0)-.18*exp(-abs((p-.46)*88)/22)*(1-j/16)),x,y,.7);
    const hem=HEM-7*abs(sin(p*PI))**.6*-1-6;if(y>hem)return -1;
    const fold=sin(p*PI*2*3+noise(seat,y*.2,9,3)*2)*.05*smooth(EDGE,HEM,y)+(noise(x*1.4,y*.12,8,5)-.5)*.1,edge=p<.02||p>.985;
    return ink(list,clamp((you?.72:.76)+.1*light-.16*smooth(EDGE,HEM+20,y)+fold-(y<EDGE+3?-.12:0)-(y<EDGE+5&&y>=EDGE+3?.24:0)-(edge?.24:0)-(y>hem-4?.12:0)),x,y,.75);
  }),0,BACK);
  g.drawImage(etch(W,30,(x,j)=>{const d=smooth(24,0,j);return x>14&&x<706&&RD.grain(x,j)<d*.8?0x0c0a1e:-1}),0,HEM+2);
  t.rows.forEach(([,wins],i)=>{const x=at(i)+31,y=EDGE-3;plate(g,x,y+1);for(let n=0;n<wins;n++)pie(g,x,y-n*8,n===wins-1)});
  jar(g,at(1)+44+9,EDGE-1,k.lamp);jar(g,at(5)+44+9,EDGE-1,k.lamp);
  RD.page(g,league.title(t)+league.top+league.move(true,key==='end'?'Going up to County':'Top 2 go up',at(.5)*2,274)+league.move(false,key==='end'?'Down to Backyard':'Bottom 2 go down',at(6.5)*2,436)
    +t.rows.map((r,i)=>league.tag(i,r,at(i)*2,636,168,'sewn',`<br>Prize ${league.prizes[i]}`)).join(''),league.css+`
#concept .sewn{color:#3a1a2c;padding:0}#concept .sewn small{color:#6a3b40}#concept .sewn b{color:#8d2432}#concept .sewn.you,#concept .sewn.you b{color:#33140f}#concept .sewn.you small{color:#5c2616}`);
}
Object.assign(RD.shots,{'1-mid':()=>page('mid'),'1-end':()=>page('end')});
})();
