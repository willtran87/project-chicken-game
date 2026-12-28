// Concept 3. The sale from inside the crate. You hear the price through the
// boards, eyes come to the gaps, and then somebody lifts the lid.
(() => {
'use strict';
const {C,A,L,O,P,W,H,hash,noise,rng,surface,box,oval,stroke,clamp,mix,smooth,grain,ink,hex,etch,bird,stand,frame,show,text,button,relight,straw,sparks,lot,price}=RD;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,sqrt,exp}=Math;
// ---- A crate, seen from the straw at the back of it, looking up and out.
const EYE=[0,.42,.12],F=380,BOX={w:1.16,h:1.42,d:2.1},SUN=[.34,.9,-.26];
const ray=(i,j,up)=>{const x=(i-360)/F,y=(210-j)/F,c=cos(up),s=sin(up);return [x,y*c+s,c-y*s]};
// Boards run across the lid and across each side, with daylight between them.
const lidGap=z=>{const u=(z-.02)/.36,n=floor(u),w=u-n,g=n===3?.26:.15;return w>1-g?1:0};
// The far side has a slot to look through.
const slot=y=>y>.85&&y<1.17,sideGap=(y,k)=>{if(k===3&&y>.72)return slot(y)?1:0;const u=y/.37,w=u-floor(u);return w>.9&&y<1.3?1:0};
const wood=hex('07040a 100810 1e0f16 34191c 542a22 7a4328 a26431 c98d42 e8b75e fbdc8e fff4c4');
function crate(open,up=.52){
  // Pixels over a gap stay empty, so whatever is outside shows through.
  return etch(W,H,(i,j)=>{
    const d=ray(i+.5,j+.5,up);let t=1e9,k=0;
    const hit=(v,n)=>{if(v>0&&v<t){t=v;k=n}};
    if(d[1]>0)hit((BOX.h-EYE[1])/d[1],1);else hit(-EYE[1]/d[1],2);
    if(d[2]>0)hit((BOX.d-EYE[2])/d[2],3);
    if(d[0]>0)hit((BOX.w-EYE[0])/d[0],4);else if(d[0]<0)hit((-BOX.w-EYE[0])/d[0],5);
    const x=EYE[0]+d[0]*t,y=EYE[1]+d[1]*t,z=EYE[2]+d[2]*t;
    let u,v,seam=0,face=1;
    if(k===1){if(open||lidGap(z))return -1;u=x;v=z;const q=(z-.02)/.36;seam=q-floor(q)<.04?1:0;face=.34}
    else if(k===2){u=x*3;v=z*3;face=1.05}
    else{if(sideGap(y,k))return -1;u=k===3?x:z+k*9;v=y;const q=y/.37-floor(y/.37);seam=q<.05||q>.85?1:0;if(k===3&&y>.72)seam=abs(y-.845)<.015||abs(y-1.18)<.012?-1:0;face=k===3?.8:k===4?.78:1;
      // Corner posts.
      if(k===3&&abs(x)>BOX.w-.12||k!==3&&z>BOX.d-.12){face*=.8;v=u;u=y;seam=0}
      if(y>BOX.h-.035)return ink(wood,open?.95:.4,i,j)}
    // Sunlight falls through the gaps, or over the rim once the lid is off.
    const a=(BOX.h-y)/SUN[1],X=x+SUN[0]*a,Z=z+SUN[2]*a,inside=abs(X)<BOX.w&&Z<BOX.d&&Z>-.5;
    let sun=k===1?0:inside&&(open||lidGap(Z))?1:0;if(k===4)sun=0;
    const grainy=(noise(u*5+k*40,v*46+9,2,4)-.5)*.42+(noise(u*22+80,v*90,2,8)-.5)*.2+(hash(floor((k===1?z-.02:y)/(k===1?.36:.37)),k,5)-.5)*.2;
    const depth=.6+.4*clamp(y/BOX.h);
    let e=(open?.38:.2)*face*depth+sun*(open?.42:.6)*face+(open?0:k===2?.2*exp(-((z-1.1)**2)*1.4):k===3?0:.12*exp(-((z-2)**2)*1.6));
    e*=1+grainy;if(seam)e=seam<0?e+.4:e*.6;
    return ink(wood,clamp(e),i,j,.9);
  });
}
const outside=g=>{
  g.drawImage(L.gradient(W,H,[[0,0x2a9ad6],[.3,0x6ac6e6],[.52,0xc4ecea],[.72,0xfff3cc],[1,0xffe09a]]),0,0);
  L.cumulus(g,150,170,1.5,['#a9d8e6','#d4eef0','#f4fbf2','#ffffff'],5);L.cumulus(g,560,128,1.1,['#a9d8e6','#d4eef0','#f4fbf2','#ffffff'],9);
};
// Faces leaning over the rim, with the sun behind them.
const above={shade:[.6,.46,.62],light:[1.02,.9,.82],rim:[{from:[.5,-.86],color:0xfff6c8,width:5,power:.95,inner:.4},{from:[-.6,-.8],color:0xffe7a0,width:4,power:.8,inner:.3}]};
const lean=(pitch,call=0)=>({accent:{rise:0,pitch,spread:0,tilt:0,call}});
const face=(g,who,x,y,n,pose,look=above)=>stand(g,bird(who,{span:140,elevation:-.16,action:'idle',frame:0,...pose},n,look),x,y);
// Baxter has his back to us. The light from above draws his outline.
const inside=(k=1)=>({shade:[.2*k,.14*k,.2*k],light:[.72*k,.56*k,.5*k],rim:[{from:[.2,-.98],color:0xfff0b8,width:5,power:.95,inner:.45},{from:[-.9,-.4],color:0xffc66a,width:3,power:.6,inner:.3}]});
const nest=(g,k,seed=5)=>straw(g,360,446,440,46,820,seed,(x,y)=>clamp(k*(1.05-hypot((x-360)/420,(y-430)/160)*.6)),30);
function peek(){
  const g=frame();outside(g);
  // Their eyes come level with the slot. Scarves show through the gap below.
  face(g,'mabel',196,348,392,{yaw:.3,elevation:.02});face(g,'cobble',524,352,400,{yaw:-.3,elevation:.02});
  g.drawImage(crate(false,.22),0,0);
  L.glow(g,196,186,120,0xffe2a0,.16);L.glow(g,524,186,120,0xffe2a0,.16);
  sparks(g,350,270,270,110,110,8,['#fff3c0','#ffd98a','#c9a070']);
  stand(g,bird('baxter',{span:140,elevation:-.02,action:'idle',frame:0,yaw:2.75,scarf:false},350,inside(1.15)),366,476);nest(g,.74);
  L.vignette(g,W,H,.42);
  return show(g,q=>{price(q,145,720,118,{size:112,thick:5});text(q,'You',392,460,{size:36,align:'center',color:'#7ff0ea',edge:'#14060e',thick:4,drop:0});text(q,'Tin Horn Flyers',1048,460,{size:36,align:'center',color:'#ffc9dc',edge:'#14060e',thick:4,drop:0})});
}
function lifted(who,two,scarf,title,sum,sad){
  const g=frame();outside(g);L.glow(g,360,120,300,0xfff3c0,.7);L.rays(g,360,96,420,2,0xfff3c0,.2,16,.05,3);
  face(g,two,556,372,440,{yaw:-.5,expression:'happy',...lean(.3)});face(g,who,166,376,476,{yaw:.46,expression:'happy',...lean(.34,2)});
  // The farm that missed out gets one last look through the slot.
  if(sad)face(g,'mabel',446,386,206,{yaw:-.3,elevation:.02,expression:'sad'});
  g.drawImage(crate(true,.5),0,0);
  stand(g,bird(scarf,{span:140,elevation:-.05,action:'emote',frame:sad?0:4,yaw:sad?2.5:2.8},330,inside(1.3)),364,478);nest(g,.86);
  sparks(g,360,260,300,150,60,8,['#fff8d8','#ffe08a','#fff3c0']);L.vignette(g,W,H,.3);
  return show(g,q=>{title(q)});
}
const won=()=>lifted('mabel','barnaby','baxter',q=>{text(q,'Baxter is yours',720,132,{size:112,align:'center',color:'#fffdf2',edge:'#5a2038',thick:6,drop:6});price(q,lot.won,720,212,{size:64,thick:4,edge:'#5a2038'});button(q,'See all sales',1040,784,{w:340})});
const lost=()=>lifted('cobble','rosie','taken',q=>{text(q,'Tin Horn Flyers took Baxter',720,120,{size:76,align:'center',color:'#fffdf2',edge:'#5a2038',thick:6,drop:6});price(q,lot.lost,720,200,{size:64,thick:4,edge:'#5a2038'});button(q,'See all sales',1040,784,{w:340})},0,1);
Object.assign(RD.shots,{'3-bid':peek,'3-won':won,'3-lost':lost});
})();
