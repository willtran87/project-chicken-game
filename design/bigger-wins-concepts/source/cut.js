// Concept 2. The Olympics happen in one wheat field, seen from the air. When
// you win, the whole field is cut into a picture of your bird.
(() => {
'use strict';
const {C,A,L,W,H,hash,noise,rng,surface,box,oval,stroke,clamp,mix,smooth,ink,hex,etch,frame,relight,shape,beast,put,relief,win,veil,winCss,page}=RD;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,exp}=Math;
const crop=hex('4a2620 6f3d22 95591f bb7c26 d79a34 ebb345 f8ca5c ffdf7c fff0a6'),stub=hex('7d5136 a4764c c49a68 dbb783 ecd09c f6e2b4 fdf0cc fffbe8'),ABOVE=1.08,LONG=2.35,CROP=7;
const mabel=(n,yaw)=>relief('mabel',n,{yaw,elevation:.05,action:'idle',frame:0});
// Where the reaper has been. 1 is short stubble, 0 is standing wheat.
function plan(X,Y,n,done){
  const b=mabel(n,.95),mown=new Float32Array(W*H),tone=new Float32Array(W*H);
  const at=(x,y)=>[round(x-X+n/2),round(y-Y+n*.6)];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const [i,j]=at(x,y),p=y*W+x;let m=0,t=.5;
    if(b.on(i,j)){
      const q=b.at(i,j),lx=clamp(.5-q.nx*.42+q.ny*.34),edge=!b.on(i-3,j)||!b.on(i+3,j)||!b.on(i,j-3)||!b.on(i,j+3);
      // Dark parts of the bird are left standing. The rest is cut short.
      let z=0,near=999;for(const [a,c] of [[3,0],[-3,0],[0,3],[0,-3]])if(b.on(i+a,j+c)){const o=b.at(i+a,j+c).z;if(o-q.z>7)z=1}
      m=q.lum<.25||z?0:1;t=.5+(lx-.5)*1.5+(q.lum-.6)*.5;if(edge)t-=.1;
    }else{
      const d=hypot((x-X)/(n*.47),(y-Y+n*.03)/(n*.47));if(d>.985&&d<1.05){m=1;t=.72}
    }
    if(!done(x,y))m=0;
    mown[p]=m;tone[p]=t;
  }
  const M=(x,y)=>x<0||y<0||x>=W||y>=H?0:mown[y*W+x];
  return {M,T:(x,y)=>tone[y*W+x]};
}
function field({M,T},{busy}={}){
  return etch(W,H,(x,y)=>{
    if(M(x,y)){
      let k=0;while(k<CROP&&M(x,y-k))k++;
      if(k<CROP)return ink(crop,.5-.42*(k/CROP)+(hash(x,floor(y/3),8)-.5)*.4,x,y,.9);
      const row=floor((x*.94+y*.34)/7)%2,shade=!M(x,y+5)?-.16:0;
      return ink(stub,clamp(T(x,y)+(row?.09:-.09)+(noise(x,y,6,5)-.5)*.16+(hash(floor(x+y*.2),floor(y/2),6)-.5)*.16+shade),x,y,.8);
    }
    const r=x*.94+y*.34,swell=noise(x*.6+y*.8,y*1.5-x*.5,70,2)*.64+noise(x*.8+y*.3,y*1.3,31,4)*.36,ear=noise(x*.55-y*.2,y*1.9+x*.35,5,7),tip=hash(floor((x+y*.4)/2),floor(y/3),7);
    let v=.17+.33*smooth(.15,.88,swell)+(ear-.5)*.24+.05*sin(r*.9)+(tip>.88?.14:tip<.1?-.12:0);
    const t=((r-46)%236+236)%236;if(t<3||t>12&&t<15)v-=.24;
    return ink(crop,clamp(v),x,y,.55);
  });
}
const day={shade:[.74,.62,.82],light:[1.14,1.04,.86],rim:[{from:[0,.95],color:0xffe6a0,width:1,power:.8,inner:.3}]};
const layer=()=>surface(W,H);
function shade(g,b,x,y,k=1){g.save();g.translate(x,y);g.scale(k,k*LONG);g.imageSmoothingEnabled=true;g.drawImage(b.cv,-b.n/2+b.x,-b.n*b.pivot+b.y);g.restore()}
function hen(l,who,x,y,n,pose={}){const top=beast(who,n,{elevation:ABOVE,...pose},day),side=beast(who,n*2,{...pose,elevation:.06},{});shade(l,side,x,y,.5);return {x,y,top}}
const looks=[{color:1,scarf:3,sex:'H',comb:1,tail:0},{color:3,scarf:4,sex:'H',comb:0,tail:1},{color:0,scarf:6,sex:'R',comb:2,tail:1},{color:2,scarf:2,sex:'H',comb:1,tail:1},{color:1,scarf:7,sex:'R',comb:0,tail:1}];
const props=new Map();
function thing(key,k,make){const id=key+k;if(!props.has(id)){const draw=e=>{const w=A.world(220,220,{scale:1,elevation:e});make(w.at(110,150,0,k));return w.draw()};props.set(id,{top:draw(ABOVE),side:draw(.06)})}return props.get(id)}
const oak=n=>thing('oak',n,s=>A.tree(s,3,false,true)),bale=()=>thing('bale',.62,s=>{RD.bale(s);RD.bale(s.sub(19,0,2,.12))});
function dress(g,plan,birds,things){
  const l=layer(),stand=birds.map(([who,x,y,n,pose])=>hen(l,who,x,y,n,pose));
  for(const [t,x,y] of things){l.save();l.translate(x,y);l.scale(1,LONG);l.drawImage(t.side,-110,-150);l.restore()}
  const s=shape(l.canvas,1,1);
  relight(g,(x,y)=>{const v=s.at(x+s.pad,y+s.pad-(plan.M(x,y)?0:4));return v>0?[mix(1,.36,v),mix(1,.28,v),mix(1,.5,v)]:[1,1,1]});
  for(const o of [...things.map(([t,x,y])=>({y,d:()=>g.drawImage(t.top,round(x-110),round(y-150))})),...stand.map(b=>({y:b.y,d:()=>put(g,b.top,b.x,b.y)}))].sort((a,b)=>a.y-b.y))o.d();
}
const crowd=(y,x0,x1,n,size=24)=>Array.from({length:n},(_,i)=>[{owner:1,...looks[(i*3+floor(i/4))%5]},x0+i*(x1-x0)/(n-1),y+5*sin(i*1.7),size,{yaw:PI+(i%3-1)*.4,frame:i%4}]);
RD.shots['2-a']=()=>{
  const X=478,Y=232,n=470,g=frame(),front=x=>236+14*sin(x/50),p=plan(X,Y,n,(x,y)=>y<front(x)&&!(y>front(x)-22&&x>560));
  g.drawImage(field(p),0,0);
  const at=[556,round(front(556))-8];
  dress(g,p,[...crowd(428,30,330,12),['mabel',96,330,46,{yaw:1.2}],['tilly',142,338,42,{yaw:1.2}],['daisy',186,344,42,{yaw:1.1}],['relish',230,348,42,{yaw:1.1}]],
    [[oak(1.5),40,130],[oak(1.1),704,420],[bale(),660,96]]);
  // The reaper, and the swath of straw it throws.
  const r=rng(4);for(let i=0;i<190;i++){const a=r(),x=at[0]-10+(r()-.5)*56-a*30,y=at[1]-6-a*42+(r()-.5)*20;box(g,['#fff0c4','#f0cf90','#d9ae6c'][i%3],x,y,1+(r()<.4),1)}
  g.drawImage(etch(58,34,(i,j)=>{const u=i-29,v=j-17;if(abs(u)<21&&abs(v)<4.5)return ink(hex('4a1016 8c1f24 c8352e ef5a3a ff8f60'),clamp(.6-v/12),i,j,.5);if(u>4&&u<20&&abs(v)<11)return ink(hex('4a1016 8c1f24 c8352e ef5a3a ff8f60'),clamp(.7-v/20),i,j,.5);if((abs(u-8)<5||abs(u-18)<4)&&abs(v)<15)return 0x1c1420;if(u<-16&&abs(v)<15)return ((j%4)<2)?0xd8c7a0:0x6a4a38;return -1}),at[0]-29,at[1]-17);
  L.vignette(g,W,H,.3);
  page(g,`<div class="line at" style="left:720px;top:36px">The reaper starts at the top. Whose comb is that?</div><div class="skip at cap">Skip</div>`,winCss);
};
RD.shots['2-b']=()=>{
  const X=508,Y=246,n=560,g=frame(),p=plan(X,Y,n,()=>true);
  g.drawImage(field(p),0,0);
  dress(g,p,[...crowd(436,300,700,16),['mabel',300,392,40,{yaw:.5,action:'emote',frame:2,expression:'happy'}]],[[oak(1.3),700,92],[bale(),690,300]]);
  relight(g,(x,y)=>{const v=smooth(0,450,y);return [mix(.92,1.06,v),mix(.88,1,v),mix(.94,.9,v)]});
  veil(g,390,'#2a1012',.9);L.vignette(g,W,H,.34);
  page(g,win('Gold','Mabel wins Worm Rush',{y:196,size:150}),winCss);
};
})();
