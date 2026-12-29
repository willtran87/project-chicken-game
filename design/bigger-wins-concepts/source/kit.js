// Shared by the three victory concepts: one real result, a metal relief of any
// bird, and the words a win says. Mabel took gold in Worm Rush in the career
// "County-v4zq843an", season 1, with 1,206 points.
(() => {
'use strict';
const {C,W,H,surface,etch,clamp,mix,smooth,ink,hex,noise,hash,finishAll,shape}=RD;
const {floor,ceil,round,hypot,max,min,abs,sqrt,exp,sin,cos,PI,atan2}=Math;
Object.assign(RD.cast,{
  mabel:{owner:0,scarf:0,sex:'H',mist:1,color:0,comb:0,tail:0,stripe:1},
  tilly:{owner:30,scarf:6,sex:'H',mist:1,color:2,comb:1,tail:1,stripe:1},
  daisy:{owner:61,scarf:5,sex:'H',mist:1,color:0,comb:2,tail:1,stripe:1},
  relish:{owner:17,scarf:1,sex:'R',mist:1,color:1,comb:2,tail:2,stripe:0}
});
const metals={
  gold:hex('3a140c 6b2a10 9c4a12 cf7a1a f0a52a ffc93f ffe06a fff3ae fffdf0'),
  silver:hex('1d2136 353d5c 57648a 8290b0 a9b8d0 cad8e6 e4eff6 f6fcff ffffff'),
  bronze:hex('2c0f12 55201a 813622 ae5530 d07a45 e79c63 f6bf8c ffdfbc fff4e4'),
  iron:hex('0d0a12 1b1722 2d2733 453d49 625965 847a84 a89ea4 cdc4c4 f0e8e0')
};
// A bird pressed into metal. It keeps the real shape's slopes, so the light
// falls across it as it would across a coin.
function relief(who,n,pose={}){
  n=ceil(n/2)*2;const opt={span:140,pivot:.8,elevation:.06,yaw:.95,action:'idle',frame:0,frames:8,shadow:false,dither:0,fluff:0,...pose,resolution:n};
  const f=finishAll(C.sdf.bake(C.sculpt(RD.cast[who]||who,opt),opt));
  return {n,on:(x,y)=>x>=0&&y>=0&&x<n&&y<n&&f.raw[y*n+x]!==0,at:(x,y)=>{
    const p=y*n+x,c=f.raw[p],lum=((c&255)*.32+(c>>>8&255)*.56+(c>>>16&255)*.12)/255;
    return {nx:f.nx[p],ny:f.ny[p],lum,z:f.z[p]};
  }};
}
// A struck medal. `words` run round the rim.
function medal(r,who,list,{words='',pose={},size=1.5,dx=0,dy=0,heat=0}={}){
  const n=r*2+2,rim=surface(n,n),bird=relief(who,r*size,pose);
  rim.font=`${round(r*.135)}px Coop`;rim.textAlign='center';rim.textBaseline='middle';rim.fillStyle='#fff';
  const span=[...words].map(c=>rim.measureText(c).width+r*.012),long=span.reduce((a,b)=>a+b,0);let a=-long/2/(r*.84);
  for(const [i,c] of [...words].entries()){const m=a+span[i]/2/(r*.84);rim.save();rim.translate(r+1,r+1);rim.rotate(m);rim.fillText(c,0,-r*.835);rim.restore();a+=span[i]/(r*.84)}
  const ringed=rim.getImageData(0,0,n,n).data,word=(x,y)=>x<0||y<0||x>=n||y>=n?0:ringed[(y*n+x)*4+3]/255;
  const B=bird.n,X=x=>round(x-r-1+B/2-dx*r),Y=y=>round(y-r-1+B*.6-dy*r),on=(x,y)=>bird.on(X(x),Y(y));
  return etch(n,n,(x,y)=>{
    const u=(x-r-1)/r,v=(y-r-1)/r,d=hypot(u,v),t=atan2(v,u);
    if(d>1+(cos(t*96)>0?0:-.012))return -1;
    const lit=(gx,gy,k=1)=>clamp(.5+(gx*-.62+gy*-.72)*k);  // light from the upper left
    let w;
    if(d>.965)w=lit(cos(t),sin(t),.42)-(cos(t*96)>0?0:.16);
    else if(d>.93)w=lit(-cos(t),-sin(t),.3)+.06;
    else{
      w=.52-.1*(u+v)+.06*sin((u*.8+v)*7)+(noise(x,y,3,5)-.5)*.08;               // a dished, brushed field
      if(d>.705&&d<.73)w=lit(d<.717?-cos(t):cos(t),d<.717?-sin(t):sin(t),.36);
      const q=word(x,y),e=word(x+1,y+1)-word(x-1,y-1);
      if(d>.73){if(q>.5)w=.78+e*.1;else if(word(x-1,y-1)>.5||word(x-2,y-2)>.5)w-=.26;
        const dots=abs(((t/PI*180+360+90)%360)-180)<62&&abs(d-.835)<.03;
        if(dots&&!words.length)w+=0;else if(dots){const k=(t*20/PI*3.2);w+=cos(k*2)>.55?.28:-.05}}
      if(d<.7){
        const seen=on(x,y)&&d<.695;
        if(seen){const b=bird.at(X(x),Y(y));w=clamp(.44-b.nx*.36+b.ny*.3+(b.lum-.55)*.4);
          if(!on(x-1,y)||!on(x,y-1))w=min(1,w+.2);if(!on(x+1,y)||!on(x,y+1))w-=.22}
        else{let s=0;for(let i=1;i<7;i++)if(on(x-i,y-i))s=max(s,1-i/7);w-=.34*s;
          const ray=cos(t*30);w+=.045*ray}
      }
    }
    const shine=exp(-(((u*.8+v)*1.0+.34)**2)*22)*.16+exp(-hypot(u+.45,v+.5)*4)*.18;
    w+=shine;
    return ink(list,clamp(w),x,y,.6);
  });
}
const css=`
#concept .win{left:76px;width:600px;white-space:normal;color:#fff3d2}
#concept .win h1{font:400 var(--t,112px)/.9 var(--display);margin:0;color:var(--m,#ffd34f);text-shadow:0 7px #1c0a18}
#concept .win h2{font:400 46px/1.04 var(--display);margin:14px 0 0;color:#fff6da;text-shadow:0 4px #1c0a18}
#concept .win p{font:400 28px/1.22 var(--display);margin:16px 0 0;text-shadow:0 3px #1c0a18}
#concept .win .got{display:flex;gap:26px;align-items:center;font-size:36px;color:#ffd75e;margin-top:22px}
#concept .win .got span{display:flex;gap:10px;align-items:center}
#concept .win .beat{color:#f0d9bd}
#app #concept .win button{min-height:72px;padding:12px 30px;font-size:32px;margin-top:28px}
#concept .win u{display:block;font:400 25px/1 var(--display);margin-top:24px;color:#ffe2a4;text-underline-offset:6px;text-shadow:0 3px #1c0a18}
#concept .coin{width:34px;height:34px;border-radius:50%;background:#ffc83c;border:4px solid #a8590f;box-shadow:inset 5px 5px #fff0a8;display:inline-block}`;
const win=(title,line,{y=150,color='#ffd34f',size=128,got='<span><i class="coin"></i>+24</span><span>+5 prestige</span>',beat='Tilly was 17 points behind.',next='Next: Cloud Cruise'}={})=>
  `<div class="win at" style="top:${y}px;--m:${color};--t:${size}px"><h1>${title}</h1><h2>${line}</h2><p class="got">${got}</p><p class="beat">${beat}</p><button class="gold">${next}</button><u>Scores and training</u></div>`;
// Darken one side so words can be read on it.
const veil=(g,to=330,ink='#160712',a=.86)=>{const f=g.createLinearGradient(0,0,to,0),h=v=>ink+round(v*255).toString(16).padStart(2,'0');f.addColorStop(0,h(a));f.addColorStop(.6,h(a*.7));f.addColorStop(1,h(0));g.fillStyle=f;g.fillRect(0,0,to,H)};
Object.assign(RD,{metals,relief,medal,win,veil,winCss:css});
})();
