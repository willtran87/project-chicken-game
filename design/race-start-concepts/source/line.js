// Concept 1. You plan the race standing on its start line. The washing is the
// plan: one sheet for each heat, and the bigger shadow on it is the favourite.
(() => {
'use strict';
const {C,A,L,P,W,H,B,race,real,page,ui,hash,noise,rng,surface,box,oval,stroke,clamp,mix,smooth,grain,etch,relight}=RD,{world}=A;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot}=Math;
const LONG=1240,TALL=300,ROOM=110,EL=.14,TOP=246,WIDE=190,DROP=165;
const spots=[128,360,592]; // the middle of each sheet
// ---- Washing in folds, the way the village yard hangs it.
function cloth(s,w,h,dye,seed,fold=1.6,cell=7){
  const n=round(w/cell),m=round(h/cell);
  for(let i=0;i<n;i++){
    const sway=fold*sin(i*.31+seed)+fold*.5*sin(i*.12+seed*2),turn=.075*fold*cos(i*.31+seed);
    for(let j=0,from=0;j<m;j++)if(j===m-1||dye(i,j,n,m)!==dye(i,j+1,n,m)){
      s.box(dye(i,j,n,m),(i+.5)*cell-w/2,-(from+j+1)/2*cell-1,sway,cell+2.4,(j+1-from)*cell+.2,2.2,.1,0,0,turn,.3);from=j+1;
    }
  }
  for(let x=-w/2+5;x<w/2;x+=24)s.box(P.wood,x,1.5,2.6,2,7,3,.4);
}
// The hem is the odds: as much of it is teal as she is likely to win.
const hem=odds=>(i,j,n,m)=>j>=m-5&&j<m-1?(i<round(n*odds/100)?P.teal:P.wine):P.white;
function yard(sheets){
  const model=world(W+ROOM*2,TALL,{scale:1,elevation:EL}),put=(x,h=0)=>model.at(x+ROOM,TALL,0,1,h),tree=(x,k,seed,fruit)=>A.tree(put(x).sub(0,0,-96,0,k),seed,false,fruit);
  tree(12,3.2,4);tree(244,2.9,5);tree(476,3.1,7,true);tree(716,3.4,3);
  C.farmArt.barn(put(700).sub(-6,0,-120,-.62,1.7));
  for(let i=-6;i<62;i++){const t=100-20*hash(i,1,3);put(i*14+7).box([P.wood,P.wood,P.oak,P.wheat][floor(hash(i,1,5)*4)],0,t/2,0,13.1,t,4,.8,0,0,0,(hash(i,1,9)-.5)*1.1)}
  for(const y of [28,70])put(W/2).box(P.oak,0,y,3,W+180,6,3,.6);
  for(const x of [18,W-18]){const s=put(x);s.drum(P.oak,0,(TOP+9)/2,22,TOP+9,3.6);s.box(P.wood,0,TOP+3,22,32,4.6,4.6);s.beam(P.oak,[-10,TOP-11,22],[0,TOP+2,22],2.4);s.beam(P.oak,[10,TOP-11,22],[0,TOP+2,22],2.4)}
  put(W/2).beam(P.cream,[18-W/2,TOP,22],[W/2-18,TOP,22],1.1);
  for(const q of sheets)cloth(put(q.x,TOP).sub(0,0,22),q.w||WIDE,q.h||DROP,hem(q.odds),q.seed,q.fold);
  for(let i=0;i<9;i++)A.flower(put(24+i*84+hash(i,2,2)*30).sub(0,0,20,0,1.5+hash(i,3,2)*.8),[P.hay,P.pink,P.white,P.pumpkin][i%4]);
  A.hay(put(682).sub(0,0,16,.3,1.9));A.barrel(put(38).sub(0,0,18,0,1.8));
  const light=B.scenes.dawn,whole=model.draw({light,sun:C.daylight.sunAt(-2.25,light.high,EL)}),g=surface(LONG,whole.height);
  g.drawImage(whole,-ROOM,0);
  // The birds go to look before the shadows fall, so they stay behind the wash.
  return g;
}
// Two shadows on one sheet. She comes from the left and he from the right.
const kinds=['horse','fox','peacock'],high={horse:105,fox:77,peacock:142};
function shade(g,kind,x,y,s,flip,color){
  const im=surface(ceil((B.box.left+B.box.right)*3),ceil((B.box.top+B.box.foot)*3)).canvas,k=im.getContext('2d');
  if(kind==='peacock')k.drawImage(B.shade('fan',2,3),0,0);k.drawImage(B.shade(kind,-1,3),0,0);
  const {left,right,top,foot}=B.box,t=surface(ceil((left+right)*s),ceil((top+foot)*s));
  t.imageSmoothingEnabled=true;t.imageSmoothingQuality='high';if(flip){t.translate(t.canvas.width,0);t.scale(-1,1)}
  t.drawImage(im,0,0,t.canvas.width,t.canvas.height);t.setTransform(1,0,0,1,0,0);t.globalCompositeOperation='source-in';t.fillStyle=color;t.fillRect(0,0,t.canvas.width,t.canvas.height);
  g.drawImage(t.canvas,round(x-(flip?right:left)*s),round(y-top*s));
}
const size=(kind,n)=>(kind==='peacock'?.135:.19)*n**.72*.92;
function shadows(g,plan,gust=0){
  const base=g.canvas.height;
  race.heats.forEach((h,i)=>{
    const kind=kinds[h.skill],[a,b]=race[plan].score[i],lit=plan==='whistle'&&i===1,y=base-(TOP-DROP)-34,x=spots[i],foot=y-6;
    const wide=kind==='peacock'?236:168,fit=min(1,206/(wide*(size(kind,a)+size(kind,b)))),sa=size(kind,a)*fit,sb=size(kind,b)*fit,big=a>b; // two fans have to share one sheet
    g.save();g.beginPath();g.rect(x-WIDE/2+2,base-TOP+4,WIDE-4,DROP-39);g.clip();g.globalCompositeOperation='multiply';
    const reach=kind==='peacock'?118:84,ax=x-WIDE/2+reach*sa+3,bx=x+WIDE/2-reach*sb-3;
    if(lit){L.glow(g,ax,foot-60*sa,120,0xffd060,.5)}
    const mine=['#4c7f9c','#a45468'],one=()=>shade(g,kind,ax,foot,sa,false,mine[0]),two=()=>shade(g,kind,bx,foot,sb,true,mine[1]);
    big?(two(),one()):(one(),two());g.restore();
  });
}
// Let the game paint its own first frame, with this washing in place of its own.
function start(sheets,after,view){
  C.venues.seats[3].splice(0,99,...[[244,.6,2],[476,.6,7]].map(([x,size,look])=>({x,foot:60,size,rail:31,look})));
  const g=yard(sheets);after?.(g);
  B.paints.track=()=>g.canvas;const shadeOf=B.paints.shade;
  B.paints.shade=(kind,...a)=>kind==='folk'||view?.animals?shadeOf(kind,...a):surface(4,4).canvas;
  const racer=B.paints.racer;if(view?.pose)B.paints.racer=(like,...a)=>racer(like,...view.pose(like,...a));
  return real(view);
}
const sheets=(plan,over={})=>spots.map((x,i)=>({x,odds:race[plan].odds[i],seed:[1,3,6][i],fold:1.2,...over[i]}));
const numbers=plan=>race[plan].score.map(([a,b],i)=>[[a,-1],[b,1]].map(([n,s])=>`<span class="n" style="left:${spots[i]*2+s*150}px;top:397px">${n}</span>`).join('')).join('');
const tags=plan=>spots.map((x,i)=>ui.tag(plan,i,`left:${x*2-WIDE+4}px;top:120px;width:${WIDE*2-8}px`)).join('');
const names=ui.who('Mabel',222,716,true)+ui.who('Kipper',862,622,false);
Object.assign(RD.shots,{
  '1-plan'(){page(start(sheets('coast'),g=>shadows(g,'coast')),ui.top()+tags('coast')+numbers('coast')+names+ui.bar('coast','sheet'))},
  '1-whistle'(){
    const g=start(sheets('whistle',{1:{fold:2.8}}),g=>shadows(g,'whistle'),{pose:(b,pose,f,...a)=>b.color===0?['hop',2,...a]:[pose,f,...a]});
    L.glow(g,322,132,120,0xffcf60,.5);L.vignette(g,W,H,.12);
    page(g,ui.top()+tags('whistle')+numbers('whistle')+names+ui.bar('whistle','sheet'));
  },
  // The same place a moment later. Their shadows have left the sheet to race.
  '1-start'(){page(start(sheets('coast'),null,{stage:'heat',pct:.105,time:2600,animals:true}),ui.plaque(),false)}
});
RD.line={yard,start,sheets,shadows,shade,spots};
})();
