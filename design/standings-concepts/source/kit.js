// Shared by the three standings concepts: one real league table on two days,
// and the game's own caps and buttons. Both days come from the sample career
// "Podium4", season 3, in Market B. Each farm is shown by the first bird in
// its flock.
(() => {
'use strict';
const {C,A,W,H,hash,noise,surface,etch,clamp,mix,smooth,ink,hex,prop,lit,beast,put,grain}=RD;
const {exp,abs,hypot,round,ceil,sin,PI}=Math;
const farms={
  0:{name:'Pennyroyal Farm',bird:{color:0,comb:0,tail:0,sex:'H',mist:1,stripe:1}},
  35:{name:'Moonfeather Hall',bird:{color:1,comb:1,tail:0,sex:'H',mist:1,stripe:1}},
  31:{name:'Checkered Fence',bird:{color:2,comb:1,tail:0,sex:'R',mist:1,stripe:0}},
  3:{name:'Bellweather',bird:{color:1,comb:2,tail:0,sex:'H',mist:1,stripe:1}},
  20:{name:'Double or Cluck',bird:{color:1,comb:0,tail:0,sex:'H',mist:1,stripe:1}},
  24:{name:'Mended Fence',bird:{color:3,comb:2,tail:1,sex:'R',mist:1,stripe:0}},
  13:{name:'Clockwork Coop',bird:{color:0,comb:1,tail:2,sex:'H',mist:1,stripe:1}},
  49:{name:'Ledger & Latch',bird:{color:3,comb:1,tail:1,sex:'H',mist:1,stripe:1}}
};
for(const [id,f] of Object.entries(farms))RD.cast['f'+id]={owner:+id,...f.bird};
// Farm, wins, losses, heats won.
const tables={
  mid:{when:'Season 3, day 5',line:'You’re 1st. The top 2 move up to County after day 7.',rows:[[0,4,0,9],[35,3,1,9],[31,3,1,6],[3,2,2,7],[20,2,2,5],[24,1,3,5],[13,1,3,4],[49,0,4,3]]},
  end:{when:'Season 3, after day 7',line:'You won every race. You’re going up to County.',rows:[[0,7,0,16],[35,4,3,13],[13,4,3,13],[20,4,3,9],[3,3,4,10],[31,3,4,8],[49,2,5,9],[24,1,6,6]]}
};
const css=`
#concept .sub{left:20px;top:84px;padding:9px 16px 11px;font:400 21px/1.1 var(--display)}
#concept .top{right:20px;top:14px;display:flex;gap:10px}
#app #concept .top button{min-height:52px;padding:8px 18px;font-size:20px;display:flex;gap:10px;align-items:center}
#concept .farm{transform:translateX(-50%);text-align:center;font:400 20px/1.08 var(--display);white-space:normal;box-sizing:border-box;padding:8px 6px 10px}
#concept .farm b{display:block;font:400 34px/1 var(--display);margin-bottom:3px}
#concept .farm small{display:block;font:400 18px/1.15 var(--display);margin-top:6px;color:var(--pale)}
#concept .farm.cap b{color:var(--gold)}
#concept .farm.cap.you{background:var(--gold);color:#33140f}#concept .farm.cap.you b{color:#33140f}#concept .farm.cap.you small{color:#5c2616}
#concept .move{transform:translateX(-50%);padding:9px 16px 11px;font:400 22px/1.1 var(--display)}
#concept .move.up{color:var(--gold)}`;
const title=t=>`<div class="title at cap"><b>Market B</b><span>${t.when}</span></div><div class="sub at cap">${t.line}</div>`;
const top='<div class="top at"><button class="outline">Other leagues</button><button class="outline" aria-label="Close">✕</button></div>';
const score=(w,l,h)=>`${w} won, ${l} lost<br>${h} heats`;
const prizes=[40,30,20,18,16,12,10,8];
const tag=(i,[id,w,l,h],x,y,wide,look='cap',more='')=>`<div class="farm at ${look} ${id?'':'you'}" style="left:${x}px;top:${y}px;width:${wide}px"><b>${i+1}</b>${farms[id].name}<small>${score(w,l,h)}${more}</small></div>`;
const move=(up,words,x,y)=>`<div class="move at cap ${up?'up':'down'}" style="left:${x}px;top:${y}px">${words}</div>`;
// A sky lit from low down at `sun`, with long banks of cloud that catch it.
function sky(g,HY,list,{sun=360,reach=170,base=.62,glow=.5,stars=0,cloud=.56,seed=21,power=.9}={}){
  g.drawImage(etch(W,HY+4,(x,y)=>{
    const d=hypot(x-sun,(y-HY+8)*1.25),h=y/HY;
    let v=(.03+base*h*h)*power+glow*exp(-d/reach);
    const bank=Y=>noise(x*.2+40,Y*1.5,36,seed)*.74+noise(x*.5,Y*2.2,13,seed+1)*.26,c=bank(y);
    if(c>cloud){let deep=0;while(deep<9&&bank(y+deep+1)>cloud)deep++;v+=(.2*(1-deep/9)**1.6-.05)*(.3+.8*exp(-d/260)+.3*h)*min1((c-cloud)*22+.35)}
    if(stars&&hash(x,y,7)>1-stars&&h<.6)return list[list.length-2];
    return ink(list,clamp(v),x,y,.85);
  }),0,0);
}
const min1=v=>Math.min(1,v);
// Low hedges, home on one side and the fair on the other.
function skyline(g,HY,{back,front,edge,sun=360,tint=[.8,.9,.9],glow=tint,barn=92,fair=466}){
  g.drawImage(etch(W,30,(x,y)=>{
    const a=22-6*noise(x,3,46,5)-5*noise(x,9,9,6)*(noise(x,1,60,8)>.46?1:.2);
    if(y<a||y>25)return -1;
    return y-a<1.4&&smooth(230,40,abs(x-sun))>.05?edge:y-a<3+4*hash(Math.floor(x/3),1,2)?back:front;
  }),0,HY-23);
  g.save();g.imageSmoothingEnabled=false;
  if(barn!=null)g.drawImage(lit(prop('homestead',240,190,w=>{C.farmArt.barn(w.at(96,150,.5,.62));C.farmArt.silo?.(w.at(150,146,0,.62));A.tree(w.at(28,152,0,1),2);A.tree(w.at(196,152,0,1.1),5)},{elevation:.1}),()=>tint),0,0,240,190,barn,HY-86,132,104);
  const {tent}=C.trackArt;
  if(fair!=null)g.drawImage(lit(prop('fair',300,170,w=>{const {at}=w,flag=(x,z,h,m)=>{const s=at(x,z,0,1);s.drum(A.P.oak,0,h/2,0,h,1.2);s.box(m,8,h-5,0,15,9,1)};
    A.tree(at(276,132,0,1.1),4);tent(at(74,134,.2,.9),A.P.teal);tent(at(222,134,.3,.9),A.P.wine);tent(at(148,138,0,1.42),A.P.tile);flag(148,138,92,A.P.amber);flag(74,134,60,A.P.amber);flag(222,134,60,A.P.amber);
    for(const [x,z] of [[22,142],[108,144],[190,144],[262,142]]){const s=at(x,z,0,1);s.drum(A.P.oak,0,15,0,30,1.3)}A.bunting(at(22,142).sub(0,30,0),11,86,A.P.wine);A.bunting(at(190,144).sub(0,30,0),10,72,A.P.teal)},{elevation:.1}),()=>glow),0,0,300,170,fair,HY-73,150,85);
  g.restore();
}
// A field in rows that run to one point on the skyline.
function rows(g,HY,list,shade,cx=360){
  g.drawImage(etch(W,H-HY,(x,j)=>{
    const d=j+5,dx=x-cx,u=dx/d*4.6+400,plain=1-smooth(.15,.44,4.6*hypot(1/d,dx/d/d)),row=Math.floor(u),p=u-row,side=dx<0?p:1-p;
    const crest=side>.62?1:side>.36?.35:0,leaf=noise(x*(1+20/d),j*(1+46/d),5,11+row%5);
    return ink(list,clamp(shade(x,j+HY)+((crest-.45)*.2*plain)+(leaf-.5)*.26*smooth(2,40,j)*(.4+.6*plain)),x,j+HY,.8);
  }),0,HY);
}
// Lay the shadow of anything drawn along the ground.
function cast(g,cv,x,y,{lean=.5,long=.35,color='#241433',alpha=.5,flip=false}={}){
  const s=surface(cv.width,cv.height);s.drawImage(cv,0,0);s.globalCompositeOperation='source-in';s.fillStyle=color;s.fillRect(0,0,cv.width,cv.height);
  g.save();g.globalAlpha=alpha;g.imageSmoothingEnabled=false;g.transform(flip?-1:1,0,-lean,long,x,y);g.drawImage(s.canvas,-cv.width/2,-cv.height);g.restore();
}
// Light added to whatever is already drawn, in a few dithered steps.
function halo(g,x,y,r,color,power=.7,squash=1){
  const X=round(x-r),Y=round(y-r/squash),w=ceil(r*2),h=ceil(r*2/squash),img=g.getImageData(X,Y,w,h),px=img.data,[R,G,B]=RD.rgb(color);
  for(let j=0,p=0;j<h;j++)for(let i=0;i<w;i++,p+=4){const d=hypot(i-r,(j-r/squash)*squash)/r;if(d>=1||!px[p+3])continue;
    const a=Math.floor((1-d)**2*power*7+grain(i+X,j+Y))/7;px[p]+=(255-px[p])*a*R/255;px[p+1]+=(255-px[p+1])*a*G/255;px[p+2]+=(255-px[p+2])*a*B/255}
  g.putImageData(img,X,Y);
}
Object.assign(RD,{league:{farms,prizes,tables,css,title,top,tag,move,sky,skyline,rows,cast,halo}});
})();
