// Concept 2. The wait before the race, inside the dark barn. There is a pair of
// doors for each heat, and they stand open as far as your chances do.
(() => {
'use strict';
const {C,A,L,O,P,W,H,B,race,real,page,ui,hash,noise,rng,surface,box,oval,clamp,mix,smooth,grain,ink,hex,etch,bird,stand,frame,straw,sparks}=RD;
const {abs,floor,ceil,min,max,round,hypot,exp}=Math;
// ---- A simple camera: x across, y up, z away, in rough bird-heights.
const F=520,EYE=.92,Y0=208,FAR=5.2,TALL=2.2,HALF=.9,mids=[-2.16,0,2.16];
const at=(x,y,z)=>({x:360+F*x/z,y:Y0+F*(EYE-y)/z,k:F/z});
const raw=hex('07040b 0f0812 1c0f18 30191e 4c2823 6f3d2a 995a34 c48344 e6b25e fbdc92 fff3c8');
const teal=hex('050a12 08131c 0d212b 123440 184c58 1f6a74 2f9094 62bdb0 a8e2c4 e4f8d8 fffbe6');
const red=hex('0a0410 160712 2a0c17 45121b 681a20 922a28 bd4434 de6d48 f3a06a fcd49c fff1cc');
const dirt=hex('08050c 120a12 21131a 362020 523126 78482e a4683a cd9049 ecbe66 fde39c fff6d0');
function barn(open){
  const gaps=mids.map((x,i)=>[x-HALF*open[i],x+HALF*open[i]]),slope=.13;
  // Is a point in the barn in the light of a door?
  const sun=(x,y,z)=>{const up=y+slope*(FAR-z);if(up>TALL)return 0;for(const [a,b] of gaps)if(x>a&&x<b)return 1;return 0};
  const glow=(x,y,z)=>{let e=0;for(const [a,b] of gaps){const d=max(a-x,x-b,0),w=b-a;e+=w*.2/(.16+d*d*2.2+(FAR-z)**2*.3+max(0,y-TALL)**2)}return e};
  return etch(W,H,(i,j)=>{
    const u=(i+.5-360)/F,v=(Y0-j-.5)/F,floorAt=v<0?-EYE/v:1e9,z=min(FAR,floorAt),x=u*z,y=EYE+v*z;
    // Dust in the air catches each beam between here and there.
    let haze=0;for(let n=1;n<=14;n++){const t=z*(n-.5+grain(i,j)*.9)/14.4;if(t>1.1)haze+=sun(u*t,EYE+v*t,t)}haze*=.021;
    if(z<FAR){
      const s=sun(x,0,z),r=(noise(x*7+60,z*9,2,3)-.5)*.3+(noise(x*34+90,z*24,2,8)-.5)*.26;
      return ink(dirt,clamp((.055+glow(x,0,z)*.2+s*(.5+.3*exp(-(FAR-z)*.5)))*(1+r)+haze),i,j,.9);
    }
    for(const [n,[a,b]] of gaps.entries()){
      const m=mids[n];
      if(y<TALL&&abs(x-m)<HALF){
        if(x>a&&x<b)return -1;
        // Her door is on the left of each pair and his is on the right.
        const left=x<m,edge=left?a-x:x-b,plank=(x+9)/.15,q=plank-floor(plank),h=y/TALL,dx=(left?(x-(a-HALF)):(x-b))/HALF;
        const brace=h<.07||h>.9||abs(h-.5)<.035||abs(dx-(h<.5?h*2:2-h*2))<.05;
        let e=.15+.32*exp(-edge*5)+glow(x,y,FAR)*.1+(noise(x*16+9,y*3,2,5)-.5)*.1+(hash(floor(plank),n,4)-.5)*.05;
        if(q<.08)e*=.6;if(brace)e=e*1.3+.05;if(edge<.022)e=.97;
        return ink(left?teal:red,clamp(e+haze),i,j,.8);
      }
      if(abs(x-m)<HALF+.07&&y<TALL+.07){const e=.2+glow(x,y,FAR)*.13;return ink(raw,clamp(e+haze),i,j,.8)}
    }
    const plank=(x+9)/.21,q=plank-floor(plank),beam=y>2.62&&y<2.84||abs(y-3.6)<.1;
    let e=.055+glow(x,y,FAR)*.085+(noise(x*11+40,y*2.4,2,5)-.5)*.05+(hash(floor(plank),3,4)-.5)*.03;
    if(q<.07)e*=.45;if(beam)e*=1.5;
    return ink(raw,clamp(e+haze),i,j,.9);
  });
}
// What waits behind each door: the morning, and the thing that heat is about.
function outside(){
  // Low morning sun, straight ahead, so everything out there is half light.
  const g=frame(),far=C.venues.field&&B.draw(['far',246,1,'dawn']);
  g.drawImage(L.gradient(W,246,[[0,0x9a78b4],[.3,0xe79a9c],[.56,0xffc088],[.8,0xffe2a0],[1,0xfff4cc]]),0,0);
  g.save();g.beginPath();g.rect(0,0,W,236);g.clip();for(let x=0;x<W;x+=far.width)g.drawImage(far,x,84);g.restore();
  L.veil(g,'#ffc98a',.3,W,H);L.glow(g,360,176,330,0xffe9a0,.8);
  oval(g,'#fff0b4',360,176,37,37);oval(g,'#fffbe2',360,176,31,31);
  g.drawImage(B.draw(['earth',214,W,1,'dawn',3]),0,0,W,214,0,236,W,214);
  race.heats.forEach((h,i)=>{
    const p=at(mids[i],0,FAR),cv=C.daylight.within(B.scenes.dawn,()=>C.trackArt.obstacle(h.prop,-.35,false,1.15,{scale:1.75,elevation:.2}).draw()),k=cv.width/108;
    oval(g,'#5a2a3a',p.x+4,p.y-5,34,5);g.drawImage(cv,round(p.x-48*k),round(p.y-6-70*k));
  });
  L.veil(g,'#ffd9a0',.1,W,H);return g;
}
const back=(k,warm=1)=>({shade:[.17*k,.12*k,.22*k],light:[.62*k,.46*k,.44*k],rim:[{from:[.9,-.36],color:0xffdc96,width:4,power:.95*warm,inner:.45},{from:[-.86,-.42],color:0xffb566,width:3,power:.75,inner:.35}]});
const flip=l=>({...l,rim:l.rim.map(r=>({...r,from:[-r.from[0],r.from[1]]}))});
const cast=(g,x,y,w,to)=>{g.save();g.globalAlpha=.55;g.fillStyle='#05020a';g.beginPath();g.moveTo(x-w,y);g.lineTo(x+w,y);g.lineTo(x+w*1.7+to,H);g.lineTo(x-w*1.7+to,H);g.fill();g.restore();oval(g,'#05020a',x,y,w*1.15,w*.24)};
function wait(plan){
  const lit=plan==='whistle',odds=race[plan].odds,g=outside();
  g.drawImage(barn(odds.map(n=>n/100)),0,0);
  mids.forEach((x,i)=>{const p=at(x,.9,FAR);L.glow(g,p.x,p.y,70+odds[i]*1.5,0xffc878,lit&&i===1?.62:.3)});
  const me=at(-.8,0,2.75),him=at(.8,0,2.75);
  cast(g,me.x,me.y,42,-60);cast(g,him.x,him.y,42,60);
  // She throws her wings up and the middle doors jump open.
  stand(g,bird('mabel',lit?{span:140,elevation:.04,yaw:1.7,action:'emote',frame:4,expression:'happy'}:{span:140,elevation:.04,yaw:1.92,action:'idle',frame:0},316,back(lit?1.35:1.1)),me.x,me.y);
  stand(g,bird('kipper',{span:140,elevation:.04,yaw:lit?-1.62:-1.92,action:'idle',frame:3,expression:lit?'surprised':undefined},330,flip(back(lit?1.3:1.12))),him.x,him.y);
  sparks(g,360,250,300,120,90,5,['#fff0c0','#ffd488','#ffb45c']);L.vignette(g,W,H,.4);
  const words=mids.map((x,i)=>{const p=at(x,TALL,FAR),w=HALF*F/FAR*2;return ui.tag(plan,i,`left:${round(p.x*2-w-6)}px;top:${round(p.y*2-62)}px;width:${round(w*2+12)}px`)
    +race[plan].score[i].map((n,s)=>`<span class="n" style="left:${round(p.x*2+(s?1:-1)*w*(1+odds[i]/100)/2)}px;top:${round(p.y*2+74)}px">${n}</span>`).join('')}).join('');
  page(g,ui.top()+words+ui.who('Mabel',150,748,true)+ui.who('Kipper',1022,748,false)+ui.bar(plan,'door'));
}
// All of them fly open on the start line. The frame slides past and they're off.
function burst(){
  const g=real({time:1200}),k=surface(W,H);
  L.veil(g,'#ffe2a6',.16,W,H);
  k.drawImage(etch(W,H,(i,j)=>{
    // Her door and his are still sliding apart, close enough to touch.
    const side=i<360?i:W-1-i,edge=92-side,top=30-j;if(edge<0&&top<0)return -1;
    if(top>=0){const e=top<3?.9:.1+.16*exp(-top*.12)+(noise(i*.06,j*.5,2,5)-.5)*.08;return ink(raw,clamp(e),i,j,.85)}
    const plank=side/23,q=plank-floor(plank),h=(j-30)/520,brace=h<.045||abs(h-.42)<.028||abs(side/92-(h<.42?h/.42:1-(h-.42)/.42))<.075&&h<.84;
    let e=.2+.42*exp(-edge*.035)+(noise(i*.5,j*.07,2,5)-.5)*.1;if(q<.07)e*=.6;if(brace)e=e*1.28+.05;if(edge<3)e=.97;
    return ink(i<360?teal:red,clamp(e),i,j,.85);
  }),0,0);
  g.drawImage(k.canvas,0,0);for(const x of [92,W-92])L.glow(g,x,250,130,0xffd890,.42);
  L.rays(g,360,40,520,1.4,0xfff0c4,.16,14,.05,3);sparks(g,360,300,330,120,70,8,['#fff6d8','#ffe08a','#fff3c0']);
  page(g,ui.plaque(),false);
}
Object.assign(RD.shots,{'2-plan':()=>wait('coast'),'2-whistle':()=>wait('whistle'),'2-start':burst});
})();
