// Lay each concept's pictures out on one board, and all three side by side.
(() => {
'use strict';
const {surface,shots}=RW,INK='#1a121f';
const load=n=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('missing '+n));i.src='design/richer-world-concepts/source/out/'+n+'.png?'+Date.now()});
const say=(g,s,x,y,size,color='#fff3da',font='Coop')=>{g.font=(font==='Coop'?'':'500 ')+size+'px '+font;g.fillStyle=color;g.textBaseline='alphabetic';g.fillText(s,x,y);return g.measureText(s).width};
const tag=(g,s,x,y)=>{g.font='26px Coop';const w=g.measureText(s).width;g.fillStyle='#1c0e22e0';g.fillRect(x,y-32,w+24,42);say(g,s,x+12,y-2,26)};
const books=[
  {n:1,name:'The Long Day',ink:'#ffb35c',line:'A season is one day: dawn on day 1, lamplight on Fair night. Retired birds turn to copper on the roof, and their shadows cross the yard.',
    tags:['Day 7, dusk','Day 1 at League Square','Rain at the market','Backyard, day 1','County, day 5','Crown, Fair night']},
  {n:2,name:'Patchwork',ink:'#ff9ec0',line:'The land is a quilt. Each finished season is planted as a new block of flowers, and the retired champion looks after it.',
    tags:['Season 12, noon','The Nest in evening light','Rain on the blocks','County, sewn from your seasons','Backyard, one quilt','Crown, in silk']},
  {n:3,name:'The Lantern Tree',ink:'#ffdf6e',line:'Every win hangs a lantern in the old tree, and none of them goes out. Morning to plan, dusk to race, and home by your own light.',
    tags:['64 wins, after rain','League Square at night','The market in the rain','Crown, a sky of lanterns','Backyard, five lanterns','Market, in the rain']}
];
const cell=(g,im,x,y,w,h)=>{g.imageSmoothingEnabled=false;g.drawImage(im,(im.width-w)>>1,(im.height-h)>>1,w,h,x,y,w,h)};
for(const b of books)shots['board-'+b.n]=async()=>{
  const [yard,place,wet,strip,race,race2,race3]=await Promise.all(['yard','place','wet','strip','race','race2','race3'].map(k=>load(b.n+'-'+k)));
  const M=24,G=16,W=1920+2*M,top=124,g=surface(W,top+800+G+250+G+800+M);
  g.fillStyle=INK;g.fillRect(0,0,W,g.canvas.height);
  say(g,b.n+' · '+b.name,M,66,56,b.ink);say(g,b.line,M,104,25,'#f2e2cf','CoopText');
  const R=M+1280+G,row=top+800+G+250+G;
  cell(g,yard,M,top,1280,800);cell(g,place,R,top,624,392);cell(g,wet,R,top+408,624,392);
  cell(g,strip,M,top+816,1920,250);
  cell(g,race,M,row,1280,800);cell(g,race2,R,row,624,392);cell(g,race3,R,row+408,624,392);
  [[M,top+800],[R,top+392],[R,top+800],[M,row+800],[R,row+392],[R,row+800]].forEach(([x,y],i)=>tag(g,b.tags[i],x+12,y-20));
  return g.canvas;
};
shots['board-compare']=async()=>{
  const w=720,h=450,M=24,top=96,g=surface(3*w+4*M,top+2*h+M*2+18),all=await Promise.all(books.map(b=>Promise.all(['yard','race'].map(k=>load(b.n+'-'+k)))));
  g.fillStyle=INK;g.fillRect(0,0,g.canvas.width,g.canvas.height);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  books.forEach((b,i)=>{const x=M+i*(w+M);say(g,b.n+' · '+b.name,x,66,48,b.ink);all[i].forEach((im,j)=>g.drawImage(im,x,top+j*(h+M),w,h))});
  return g.canvas;
};
})();
