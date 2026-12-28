// Shared by the three Auction concepts: one real lot, played by the game's own
// rules. Baxter is a white rooster, and ten other farms want him.
(() => {
'use strict';
const {surface,etch,ink,hex,clamp,noise,hash,rng,stroke,box,oval,text}=RD,{sin,cos,PI,abs,floor,ceil,max,min,round,hypot,sqrt,exp}=Math;
const farm=(name,max,scarf,color,sex,comb,tail)=>({name,max,who:{color,owner:1,scarf,sex,comb,tail}});
const lot={
  name:'Baxter',opens:100,won:155,lost:150,yours:255,short:135,
  rivals:[
    farm('Tin Horn Flyers',150,6,0,'R',0,1),farm('Grandstand Glory',150,6,2,'R',0,0),
    farm('Wildfire Perch',140,6,1,'R',2,0),farm('Hearthstone Fowl',140,3,0,'H',2,2),
    farm('Brass Band Runners',135,4,3,'H',2,1),farm('Appleblossom Hatch',130,7,1,'R',1,1),
    farm('Wagonwheel Poultry',125,2,2,'H',1,1),farm('Crossroads Trading',125,6,1,'R',1,0),
    farm('Fairground Exchange',125,0,0,'H',2,1),farm('Lean-To Poultry',120,2,0,'R',1,0)]
};
Object.assign(RD.cast,{
  mabel:{color:0,owner:1,scarf:0,sex:'H',comb:1,tail:1},barnaby:{color:2,owner:1,scarf:0,sex:'R',comb:1,tail:1},
  baxter:{color:3,owner:1,scarf:0,sex:'R',comb:1,tail:1},taken:{color:3,owner:1,scarf:6,sex:'R',comb:1,tail:1},
  cobble:{color:0,owner:1,scarf:6,sex:'R',comb:1,tail:1},rosie:{color:0,owner:1,scarf:6,sex:'H',comb:1,tail:1}
});
// A coin on the picture's own pixels, drawn to sit beside a number.
function coin(q,x,y,r){
  const n=round(r),cv=etch(n+3,n+3,(i,j)=>{const u=i-n/2,v=j-n/2,R=n/2,d=hypot(u,v),e=hypot(u,v-1.4);if(d>R)return e<=R?0x6d3410:-1;if(d>R*.8)return u+v<0?0xffe48a:0xffc83c;if(d>R*.66)return 0xc9771c;return hypot(u+R*.24,v+R*.26)<R*.2?0xfff3b8:u+v<R*.1?0xffd968:0xf6b536});
  q.imageSmoothingEnabled=false;q.drawImage(cv,round(x-n),round(y-n),cv.width*2,cv.height*2);
}
function price(q,n,x,y,{size=96,color='#ffd75e',edge='#1a0a14',thick=0,align='center'}={}){
  q.font=`${size}px Coop`;const w=q.measureText(String(n)).width,r=size*.34,gap=size*.2,all=r*2+gap+w,X=align==='center'?x-all/2:x;
  coin(q,X+r,y-size*.31,r);text(q,String(n),X+r*2+gap,y,{size,color,edge,thick,drop:Math.max(3,round(size/20))});return all;
}
Object.assign(RD,{lot,coin,price});
})();
