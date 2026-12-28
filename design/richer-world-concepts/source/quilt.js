// Concept 2. The land is a quilt. Each finished season is planted as a new block.
(() => {
'use strict';
const {C,A,P,Q,yard,view,relight,rain,race,surface,capture,shots,L,hash,noise,stand,fan,poses,mabel}=RW;
const {floor,abs,min,max,SQRT1_2,sin,cos}=Math;
const SIZE=112,N=11,CELL=SIZE/N; // eleven plants by eleven to a block
const inks=[[P.violet,P.cream,P.hay],[P.wine,P.cream,P.hay],[P.hay,P.pumpkin,P.wine],[P.pink,P.white,P.violet],[P.slate,P.white,P.amber],[P.pumpkin,P.cream,P.lime],[P.white,P.pink,P.amber]];
const grass=new Set(A.iso.grass);
const turn=(x,v)=>[(x+v)*SQRT1_2+400,(v-x)*SQRT1_2+400];
const back=(a,b)=>[((a-400)-(b-400))*SQRT1_2,((a-400)+(b-400))*SQRT1_2];
const block=(a,b)=>[floor(a/SIZE),floor(b/SIZE)];
function motif(bi,bj,i,j){
  // Four old quilt patterns, with grass left bare between their shapes.
  const [a,b]=inks[((bi*3+bj*5)%7+7)%7],k=((bi+bj*2)%4+4)%4,x=Math.abs(i-5),y=Math.abs(j-5),d=x+y;
  if(max(x,y)===5)return null;
  return k===0?(d<=1?b:d>=3&&d<=5&&min(x,y)<4?a:null):k===1?(d<=1?b:(x===y||x===0||y===0)?a:null):k===2?(max(x,y)===4?a:max(x,y)<=1?b:max(x,y)===2?null:null):(d<=1?b:d===2?null:d<=5&&(x===0||y===0||x===y||d===5)?a:null);
}
// Blocks further from the barn come later, so the quilt grows outward.
const age=(bi,bj)=>{const [x,v]=back((bi+.5)*SIZE,(bj+.5)*SIZE);return Math.hypot(x+20,(v-90)*.8)/52};
function plant(frame,seasons){
  const open=yard(null,{birds:false,frame}),{W,H,scale,px,py,colors,part}=open,s=.5;
  const clear=(x,v)=>{const X=Math.round(x*scale+px),Y=Math.round(v*s*scale+py);if(X<2||Y<2||X>=W-2||Y>=H-2)return false;for(const [a,b] of [[0,0],[-9,0],[9,0],[0,-6],[0,6]]){const X2=X+a,Y2=Y+b;if(X2<0||Y2<0||X2>=W||Y2>=H)continue;const p=Y2*W+X2;if(!grass.has(colors[p]))return false}return true};
  const spots=[],full=new Set();
  const span=frame.width/2+20,mid=frame.origin;
  const corners=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>turn(mid[0]+a*span,mid[2]+b*(frame.height+40))),a0=min(...corners.map(c=>c[0])),a1=max(...corners.map(c=>c[0])),b0=min(...corners.map(c=>c[1])),b1=max(...corners.map(c=>c[1]));
  for(let bi=floor(a0/SIZE);bi<=a1/SIZE;bi++)for(let bj=floor(b0/SIZE);bj<=b1/SIZE;bj++){
    if(age(bi,bj)>seasons)continue;
    full.add(bi+'/'+bj);
    for(let i=0;i<N;i++)for(let j=0;j<N;j++){
      const m=motif(bi,bj,i,j),[x,v]=back((bi+(i+.5)/N)*SIZE,(bj+(j+.5)/N)*SIZE);
      if(m&&clear(x,v))spots.push([x,v,m,i,j]);
    }
  }
  return {spots,full,open};
}
function bloom(at,[x,v,m,i,j]){
  const s=at(x,v/2),r=.85+.3*hash(i,j,floor(x));
  s.ball(P.leaf,0,1.6,0,4.2,2.4,4.2,.6);
  for(const [a,b,h] of [[-2.2,1.2,4.4],[2,1.8,4.8],[.2,-1.8,5.6]]){s.ball(m,a*r,h,b*r,2.5*r,1.8*r,2.5*r,1.1);s.ball(m===P.hay||m===P.amber?P.oak:P.hay,a*r,h+1.5,b*r,.9,.7,.9,1.6)}
}
// Between the blocks runs a line of pale stones, like stitching.
const soil=full=>(x,v,color)=>{
  if(!grass.has(color))return;
  const [a,b]=turn(x,v),[bi,bj]=block(a,b);
  const u=a/SIZE-bi,w=b/SIZE-bj,edge=min(u,1-u,w,1-w)*SIZE,here=full.has(bi+'/'+bj);
  const near=here||[[1,0],[-1,0],[0,1],[0,-1]].some(([p,q])=>full.has((bi+p)+'/'+(bj+q))&&(p===1?1-u:p===-1?u:q===1?1-w:w)*SIZE<2);
  if(!near)return;
  if(edge<1.5){const along=min(u,1-u)<min(w,1-w)?b:a;return along%6.5<4?A.P.cream[7]:A.iso.grass[2]}
  if(edge<3.4)return A.iso.grass[2];
  if(here)return A.iso.grass[(floor(a/(CELL*.5))%2)?4:3];
};
function farm(frame,seasons,o={}){
  const {spots,full}=plant(frame,seasons);
  const G=yard((at,model)=>{for(const p of spots)bloom(at,p);
    if(o.keepers)for(const [x,y,n,t] of [[-60,84,2,.4],[96,18,11,-.8],[8,-84,14,.9]]){
      // A retired champion keeps the block her season earned.
      stand(at,x,y,fan(n,{owner:0,sex:'H'}),poses.cheer,t,.44);
      const s=at(x+17,y+3);s.drum(P.wood,0,8,0,16,1.1);s.box(P.cream,0,16,0,17,9,1.6,.6);s.box(P.wine,0,18.6,1,15,2,1);s.box(P.oak,0,14.6,1,11,1.2,1);
    }},{birds:o.birds!==false,frame});
  return {G,paint:soil(full)};
}
const clouds=(x,v)=>noise(x*.8+90,v*.8,190,44)*.7+noise(x,v,70,45)*.3>.6?.75:0;
shots['2-yard']=()=>{const {G,paint}=farm(view,99,{keepers:1}),{ctx}=relight(G,'noon',{paint,cloud:clouds});L.vignette(ctx,1280,800,.22);return ctx.canvas};
shots['2-strip']=()=>{
  const W=1920,H=250,g=surface(W,H),w=480,labels=['Season 1','Season 3','Season 6','Season 12'],need=[1.1,2.2,3.4,99],time=['dawn','noon','gold','dusk'];
  for(let i=0;i<4;i++){const {G,paint}=farm({width:240,height:125,origin:[-6,0,60]},need[i],{birds:true}),{ctx}=relight(G,time[i],{paint});g.drawImage(ctx.canvas,i*w,0)}
  g.fillStyle='#ffe9b0';for(let i=1;i<4;i++)g.fillRect(i*w-1,0,3,H);
  g.font='28px Coop';for(let i=0;i<4;i++){const x=i*w+14;g.fillStyle='#1c0e22cc';g.fillRect(x-4,H-40,g.measureText(labels[i]).width+20,34);g.fillStyle='#fff3cf';g.fillText(labels[i],x+6,H-14)}
  return g.canvas;
};
const place=(x,y,name,o={})=>{const {G,paint}=farm({width:312,height:196,origin:[x,0,y*2]},99,{birds:false}),{ctx}=relight(G,name,{paint,...o});if(/rain/.test(name))rain(ctx,{power:.8});return ctx.canvas};
shots['2-place']=()=>place(-250,-262,'gold');
shots['2-wet']=()=>place(-20,40,'rain');
const two=(a,b)=>({run:[{who:'admiral',x:a,y:26,n:166,frame:5},{who:'mabel',x:b,y:84,n:196,frame:2,lift:8}]});
shots['2-race']=()=>race('gold','county',{...two(150,410),parts:{quilt:1},cast:[['horse',3,130,.75],['horse',8,430,1.12]],depth:.84});
shots['2-race2']=()=>race('rain','backyard',{...two(130,372),hud:null,parts:{quilt:1},cast:[['fox',2,110,.8],['fox',7,390,1.2]]});
shots['2-race3']=()=>race('night','crown',{...two(150,400),hud:null,parts:{quilt:1},cast:[['fan',2,440,1],['peacock',2,440,1],['horse',3,130,.75]]});
})();
