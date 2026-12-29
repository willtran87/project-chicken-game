// Concept 3. The morning wagon to County has two seats. The top two are up on
// the hay, the middle of the table walks behind, and the bottom two are stuck
// in the ford at the turning for Backyard.
(() => {
'use strict';
const {W,H,hash,noise,rng,box,oval,stroke,clamp,mix,smooth,ink,hex,etch,frame,straw,beast,put,league}=RD;
const {sin,cos,PI,abs,floor,min,max,round,hypot,exp,atan2}=Math;
const HY=236,ROAD=354,seats=[[98,214,150],[196,222,138]],walk=[330,402,474,546],mire=[620,686];
const looks={
  mid:{sky:hex('3a4a86 5a62a0 7f7ab2 a88fba cda3b4 ebb7a4 fbd0a0 ffe6b0 fff7d4'),sun:60,power:.86,soil:hex('24344e 2f4a5a 3f6660 568268 78a06c a4bd74 d2d688 f4eaa8'),back:0x8a84a8,front:0x54668a,edge:0xffe2a4,tint:[.78,.72,.86],rim:0xffe2a0,shade:[.7,.66,.88],light:[1.04,.98,.92],dirt:hex('4a3444 6b4a4c 8f6552 b5835c d6a56c f0c888 ffe6b2'),mist:.8},
  end:{sky:hex('3f86b8 5ea0c6 86b9cf aecfd2 d4dfcc f0e6bc fdeaae fff3c6 fffbe6'),sun:60,power:.84,soil:hex('2c4a3c 386244 4c7e48 6a9a4e 90b558 b8cc68 dede84 fbf2ae'),back:0x6aa08c,front:0x3f7a64,edge:0xfff2b4,tint:[.92,.98,.92],rim:0xfff3bd,shade:[.76,.74,.9],light:[1.06,1.02,.94],dirt:hex('5a3a30 80543c a87548 cb9758 e6b870 f8d592 fff0c0'),mist:.25}
};
const red=hex('34101c 5c1a24 8c2a2c b8402f dc6238 f29150 ffc98a'),oak=hex('2a1420 4c2628 7a4230 a9663a d2934c f0c070 ffe6a8'),gilt=hex('6a3012 b0641a e89a28 ffc83e ffe47e fff6c4'),iron=hex('16121f 2c2738 4d465a 847b8a c8bcb8');
function wheel(g,x,y,r,turn,k){
  const s=r*2+6;
  g.drawImage(etch(s,s,(i,j)=>{
    const u=i-s/2+.5,v=j-s/2+.5,d=hypot(u,v),a=atan2(v,u);if(d>r)return -1;
    const lit=.55-.24*(u/r)-.24*(v/r);
    if(d>r-2.5)return ink(iron,clamp(lit+.1),i,j,.6);
    if(d>r-8)return ink(red,clamp(lit+.12-(d<r-7?.2:0)),i,j,.6);
    if(d<6)return ink(gilt,clamp(.8-d*.08-u*.05),i,j,.5);
    const n=10,q=((a+turn)/(2*PI)*n+n*4)%1,w=abs(q-.5)*2*PI*d/n;if(w<2.3)return ink(gilt,clamp(.42+lit*.5-(w>1.4?.2:0)),i,j,.6);
    return -1;
  }),round(x-s/2),round(y-s/2));
}
function wagon(g,k,roll){
  const L=30,R=268,T=262,B=298;
  // Far wheels, axles and shafts.
  g.save();g.globalAlpha=1;for(const [x,r] of [[84,27],[226,34]])g.drawImage(etch(r*2+6,r*2+6,(i,j)=>{const d=hypot(i-r-3,j-r-3);return d<r&&d>r-5?0x3a1c28:-1}),x+8-r,ROAD-r*2-6);g.restore();
  g.drawImage(etch(W,16,(x,j)=>x<L+8&&abs(j-8+(L-x)*.02)<3?ink(oak,clamp(.6-j*.03),x,j,.6):-1),0,300);
  box(g,'#24101a',L+14,B-2,R-L-28,9);
  // The load: a big loose heap with a seat trodden in at each end.
  const crest=x=>{const u=(x-150)/136;if(abs(u)>1)return 999;let y=T-1-52*(1-abs(u)**2.6)**.7;for(const [sx,,n] of seats)y+=7*exp(-(((x-sx)/(n*.17))**2));return y+3*(noise(x,1,9,4)-.5)};
  g.drawImage(etch(300,80,(x,j)=>{const y=j+190,c=crest(x);if(y<c||y>T+8)return -1;const d=y-c;
    let v=.78-.36*smooth(0,52,d)-.22*smooth(120,290,x)+(noise(x*1.1,y*2.2,4,6)-.5)*.42;if(d<3)v+=.16;if(hash(x,y,3)>.95)v+=.22;return ink(hex('4d2716 7a421c a5651f cb8a2b e6ac40 f6c95c ffdf85 fff1b8'),clamp(v),x,y,.8)}),0,190);
  straw(g,150,T-6,132,46,150,9,(x,y)=>.86-(x/620)-(y-210)/160,17);
  // Side boards, painted, with a name rail.
  g.drawImage(etch(R-L+16,B-T+8,(i,j)=>{
    const flare=(B-T-j)*.16,x=i-8;if(x<-flare+2||x>R-L+flare-2||j>B-T)return -1;
    const board=j%12,post=x%47<5||x>R-L-5,rail=j<4||j>B-T-4;
    const v=.66-.26*(x/(R-L))-.12*(j/36)+(noise(i*.3,j*2.5,6,2)-.5)*.18-(board<1?.24:0);
    if(rail)return ink(gilt,clamp(v+(j<1||j===B-T-3?.2:0)),i,j,.6);
    return ink(post?oak:red,clamp(v+(post&&x%47===0?.2:0)),i,j,.7);
  }),L-8,T);
  wheel(g,78,ROAD-29,30,roll,k);wheel(g,218,ROAD-37,38,roll*.8,k);
}
function sign(g,x,y,k){
  g.drawImage(etch(7,96,(i,j)=>ink(oak,clamp(.72-i*.09+(noise(i,j*.4,6,3)-.5)*.2),i,j,.7)),x-3,y-92);
  g.drawImage(etch(84,24,(i,j)=>{const tip=84-abs(j-11.5)*.9;if(i>tip||j>23)return -1;const e=j<2||j>21||i<2||i>tip-3;return ink(e?oak:hex('d9b98a f0dcb0 fff2d2'),clamp((e?.3:.7)-(i/84)*.2+(noise(i*.3,j*2,5,8)-.5)*.3),i,j,.6)}),x-12,y-88);
}
function page(key){
  const t=league.tables[key],k=looks[key],g=frame(),end=key==='end';
  league.sky(g,HY,k.sky,{sun:k.sun,power:k.power,glow:.56,reach:210,base:.68,cloud:.55,seed:47});
  // The sun itself, just clear of the hedge on the County side.
  const sy=end?104:HY-16,sr=end?15:22;league.halo(g,k.sun,sy,sr*4.4,0xffe7a0,.9);g.drawImage(etch(sr*2+2,sr*2+2,(i,j)=>{const d=hypot(i-sr,j-sr)/sr;return d>1?-1:0xfffdee}),k.sun-sr,sy-sr);
  league.skyline(g,HY,{back:k.back,front:k.front,edge:k.edge,sun:120,tint:k.tint,glow:k.tint,barn:528,fair:null});
  league.rows(g,HY,k.soil,(x,y)=>.42+.3*exp(-(y-HY)/22)+.16*exp(-x/220)-.12*smooth(HY,H,y)+(noise(x*.3,y*1.6,34,6)-.5)*.2,200);
  // Mist lying in the low ground.
  g.save();g.globalAlpha=.55;g.drawImage(etch(W,60,(x,j)=>{const v=exp(-(((j-20)/15)**2))*(noise(x*.35,j*2,40,12)*1.3-.1)*k.mist;return RD.grain(x,j)<v*1.1?(j<14?0xffeccb:0xe9d6dc):-1}),0,HY-6);g.restore();
  // The lane, with two ruts and a wet place where it dips.
  g.drawImage(etch(W,62,(x,j)=>{
    const y=j+ROAD-34,a=ROAD-24+3*noise(x,2,40,3)+2*noise(x,8,7,3),b=ROAD+14+4*noise(x,5,50,4)+3*noise(x,9,6,4);if(y<a||y>b)return -1;
    const rut=min(abs(y-ROAD+5-2*sin(x/60)),abs(y-ROAD-6-2*sin(x/50+1)));
    let v=.62+.2*exp(-x/260)+(noise(x*.6,y*2,8,9)-.5)*.4-(rut<2.2?.24:rut<3.6?-.12:0)-(y-a<2?.24:0)-(b-y<2?.2:0);
    const pu=(x-652)/72,pv=(y-ROAD-1)/11,p=hypot(pu,pv)+.12*(noise(x,y,12,5)-.5);
    if(p<1)return p>.9?ink(k.dirt,.12,x,y,.4):ink(hex(end?'3c6a80 5f95a4 93bfc0 cfe4d0 fff6d2':'41486e 6a6c96 a08fb0 dcb4b0 ffe0b4'),clamp(.3+.5*noise(x*.4,y*3,14,3)+(sin(hypot((x-620)/1,(y-ROAD-2)*4)/3.4)>.8&&abs(x-620)<34?.3:0)),x,y,.7);
    if(p<1.25)v-=.26;
    return ink(k.dirt,clamp(v),x,y,.75);
  }),0,ROAD-34);
  const S={lean:.55,long:-.2,alpha:.42,color:'#2a1c3c'};
  const look={shade:k.shade,light:k.light,rim:[{from:[-1,-.3],color:k.rim,width:3,power:.95,inner:.5},{from:[-.1,-1],color:k.rim,width:2,power:.55,inner:.3}]};
  wagon(g,k,end?.5:.1);
  sign(g,584,ROAD-6,k);
  t.rows.forEach(([id],i)=>{
    if(i<2){const [x,y,n]=seats[i],b=beast('f'+id,n,{yaw:i?.5:-.5,elevation:.03,action:'emote',frame:i?2:3,expression:'happy'},look);put(g,b,x,y+4);straw(g,x,y+5,n*.2,5,34,i+31,()=>.86,13);return}
    if(i<6){const x=walk[i-2],b=beast('f'+id,112,{yaw:1.3,elevation:.04,action:'walk',frame:(i*3)%8,frames:8,expression:i===2?'focused':undefined},{...look,rim:look.rim.map(r=>({...r,from:[-r.from[0],r.from[1]]}))});
      g.save();g.globalAlpha=.4;oval(g,'#2e1a3c',x+8,ROAD+1,28,4);g.restore();put(g,b,x,ROAD,true);return}
    const x=mire[i-6],b=beast('f'+id,112,end?{yaw:1.2,elevation:.04,action:'walk',frame:i*2%8,frames:8,expression:'sad'}:{yaw:i>6?.35:-.5,elevation:.04,action:'idle',frame:1,expression:'sad'},look);
    put(g,b,x,ROAD+4+(i-6)*2);
    // Water in front of their feet.
    g.drawImage(etch(48,9,(p,q)=>{const d=hypot((p-24)/24,(q-4)/4.5);return d<1&&(d>.7||RD.grain(p,q)>.3)?(d>.78?0xffeccf:end?0x7fb0b4:0x8a80a8):-1}),x-24,ROAD-1+(i-6)*2);
  });
  // Grass along the near side.
  const r=rng(9);for(let n=0;n<900;n++){const x=r()*W,y=ROAD+18+r()**1.4*70,l=5+r()*8,v=r();stroke(g,'#'+k.soil[clamp(floor(v*4)+(x<200?2:1),0,7)].toString(16).padStart(6,'0'),x,y,x+(r()-.5)*5,y-l,1)}
  const xs=[...seats.map(s=>s[0]-(s[0]>150?-14:20)),...walk,...mire.map((x,i)=>x+(i?-2:-6))];
  RD.page(g,league.title(t)+league.top+`<div class="paint at" style="left:298px;top:540px">County</div><div class="arm at" style="left:1158px;top:533px">Backyard</div>`+league.move(true,end?'Going up':'2 seats going up',300,174)
    +t.rows.map((r,i)=>league.tag(i,r,xs[i]*2,756,i<2?150:134)).join(''),league.css+`
#concept .farm{font-size:18px;padding:6px 4px 8px}#concept .farm small{font-size:16px;margin-top:4px}#concept .farm b{font-size:28px}
#concept .paint{font:400 44px/1 var(--display);color:#ffe9a8;text-shadow:0 3px #5c1a24;transform:translateX(-50%)}
#concept .arm{font:400 24px/1 var(--display);color:#4a2424}`);
}
Object.assign(RD.shots,{'3-mid':()=>page('mid'),'3-end':()=>page('end')});
})();
