// Original tile drawings for the UI. Both the 3D scenes and the 2D
// controls snap to a fixed raster. SVG is only the carrier for pixel runs.
(() => {
'use strict';
const C=CTL, symbols=new Map();
function store(name,grid){
  const n=grid.length,paths=new Map();
  for(let y=0;y<n;y++){
    const row=grid[y];
    for(let x=0;x<n;){
      const color=row[x],start=x;
      while(x<n&&row[x]===color)x++;
      if(!color)continue;
      const w=x-start;
      paths.set(color,(paths.get(color)||'')+'M'+start+' '+y+'h'+w+'v1h-'+w+'z');
    }
  }
  const art=Array.from(paths,([fill,path])=>'<path fill="'+fill+'" d="'+path+'"/>').join('');
  symbols.set(name,{n,art});
}

const ink='#321c2b',milk='#fff6d2',white='#ffffff',red='#e44322',rose='#ff8862',
      wine='#8f2325',umber='#8c4322',copper='#de7620',gold='#ffc139',glint='#ffed8b',
      steel='#495173',blue='#156ea7',sky='#48c8ef',silver='#98b7d0',ice='#dbf5fa',
      pine='#155c43',mint='#69da81',text='currentColor';

// Paint one icon once. Rectangles, integer lines and filled discs share a
// one-pixel keyline so that a symbol also reads on wood and on a moving lawn.
function draw(name,paint,edge=ink,n=16){
  const grid=Array.from({length:n},()=>Array(n).fill(null));
  function box(x,y,w=1,h=1,color=text){
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)
      if(i>=0&&j>=0&&i<n&&j<n)grid[j][i]=color;
  }
  function line(x,y,u,v,color=text,weight=1){
    const length=Math.max(1,Math.abs(x-u),Math.abs(y-v));
    for(let k=0;k<=length;k++)
      box(Math.round(x+(u-x)*k/length),Math.round(y+(v-y)*k/length),weight,weight,color);
  }
  function disc(x,y,r,color){
    for(let j=0;j<n;j++)for(let i=0;i<n;i++)
      if((i-x)**2+(j-y)**2<=r*r)grid[j][i]=color;
  }
  paint(box,line,disc);
  const outlined=grid.map((row,y)=>row.map((c,x)=>c||(
    grid[y-1]?.[x]||grid[y+1]?.[x]||row[x-1]||row[x+1]?edge:null)));
  store(name,outlined);
}

// Navigation retains its parent's text color, including selected/disabled states.
for(const side of [-1,1])draw(side<0?'chevron-left':'chevron-right',(b,l)=>{
  l(7-2*side,2,7+3*side,7,text,2);l(7+3*side,7,7-2*side,12,text,2);
},null);
draw('gavel',(b,l)=>{
  l(2,12,9,5,umber,3);l(2,12,9,5,copper);
  for(let i=0;i<5;i++)l(8-i,1+i,14-i,7+i,i<2?gold:umber);
  for(let i=0;i<2;i++){
    l(7+i,1+i,4+i,4+i,glint,2);
    l(12+i,6+i,9+i,9+i,gold,2);
  }
  b(8,13,7,2,umber);b(9,13,5,1,glint);
});
draw('arrow-right',(b,l)=>{
  b(1,7,12,2);l(8,2,13,7,text,2);l(8,12,13,7,text,2);
},null);
draw('check',(b,l)=>{l(1,7,5,11,text,2);l(5,11,13,3,text,2);b(5,10,2,2)},null);
draw('x',(b,l)=>{l(3,3,11,11,text,2);l(3,11,11,3,text,2)},null);
for(const expand of [true,false])draw(expand?'maximize':'minimize',b=>{
  for(const i of [0,1])for(const j of [0,1]){
    b(i?9:1,expand?1+j*12:5+j*4,6,2,glint);
    b(expand?1+i*12:5+i*4,j?9:1,2,6,milk);
  }
});
draw('settings',(b,l,d)=>{
  // Four dark channels between the eight teeth stay visible at 16px.
  for(const x of [2,11])for(const y of [2,11]){
    b(x,y,3,3,y<8?ice:silver);
    b(x,y,3,1,y<8?white:ice);
  }
  b(6,0,4,16,steel);b(6,0,4,14,silver);b(6,0,4,2,white);
  b(0,6,16,4,silver);b(0,6,16,1,white);
  d(7.5,7.5,5.5,ice);d(7.5,8,4.7,silver);
  d(7.5,7.5,3.1,ink);b(6,6,4,4,umber);b(7,7,3,3,gold);b(7,7,2,1,glint);
});
for(const mute of [true,false])draw(mute?'volume-x':'volume-2',(b,l)=>{
  b(1,6,4,5,gold);
  for(let i=0;i<5;i++)b(3+i,6-i,1,5+2*i,i===4?copper:gold);
  b(1,6,3,1,milk);l(3,6,6,3,glint);b(1,10,3,1,copper);
  if(mute){
    l(9,5,13,9,red,3);l(9,9,13,5,red,3);
    l(9,5,14,10,milk);l(9,10,14,5,milk);
  }else{
    b(9,6,2,5,milk);b(13,5,2,7,glint);b(12,3,2,2,glint);b(12,12,2,2,glint);
  }
});
draw('pencil-line',(b,l)=>{
  l(2,10,10,2,umber,3);l(3,10,10,3,gold,2);
  l(2,10,9,3,glint);b(1,11,3,3,milk);b(1,13,1,1,ink);
  l(9,2,12,5,steel,2);l(10,1,13,4,rose,2);b(7,13,7,1,milk);
});
function buttonDisc(d,base,light){
  d(7.5,7.5,7.1,base);d(7.5,7,6.1,light);d(7.5,8.4,5.5,base);
}
for(const key of ['info','circle-help','circle-play'])draw(key,(b,l,d)=>{
  buttonDisc(d,blue,sky);
  if(key==='info'){
    b(7,3,2,2,white);b(6,7,3,1,milk);b(7,7,2,5,milk);b(6,11,4,1,milk);
  }else if(key==='circle-help'){
    b(6,3,4,2,white);b(5,4,2,2,white);b(9,4,2,4,white);
    b(8,7,2,1,white);b(7,8,2,2,white);b(7,11,2,2,white);
  }else for(let i=0;i<5;i++)b(6+i,4+i,1,9-2*i,white);
});
draw('skip-forward',b=>{
  for(let i=0;i<8;i++)b(2+i,2+Math.floor(i*.75),1,12-2*Math.floor(i*.75),milk);
  b(12,2,2,12,glint);
});
draw('rotate-ccw',(b,l,d)=>{
  d(7.5,7.5,6.5,text);d(7.5,7.5,4.5,null);
  b(0,7,6,4,null);for(let i=0;i<6;i++)b(1+i,2+i,1,6-i);
},null);
draw('tug',b=>{
  b(1,5,14,4,umber);b(1,5,14,2,gold);
  for(let i=0;i<3;i++){b(1+i,5+i,2,1,milk);b(11+i,5+i,2,1,milk)}
  b(6,4,4,6,wine);b(5,8,6,5,red);b(6,5,2,7,rose);b(7,12,2,1,wine);
});
draw('repeat-2',b=>{
  b(2,3,10,2);b(1,4,2,4);b(4,11,10,2);b(13,8,2,4);
  for(let i=0;i<4;i++){b(10+i,1+i,1,7-2*i);b(5-i,8+i,1,7-2*i)}
},null);
for(const save of [true,false])draw(save?'download':'upload',b=>{
  b(1,11,14,3,umber);b(1,11,14,1,gold);b(1,10,2,2,gold);b(13,10,2,2,gold);
  const tone=save?mint:sky;
  b(7,1,2,9,tone);
  for(let k=0;k<4;k++)b(4+k,save?6+k:4-k,8-k*2,1,tone);
  b(7,save?1:3,1,4,white);
});
draw('eye',(b,l,d)=>{
  for(let x=1;x<15;x++){
    const y=Math.max(3,Math.abs(7.5-x)-.5+1);b(x,y,1,16-2*y,milk);
  }
  d(7.5,7.5,4.1,blue);d(7.5,7.5,2.5,ink);b(6,5,2,2,white);
});
for(const off of [false,true])draw(off?'pin-off':'pin',(b,l)=>{
  l(2,13,10,5,steel);l(4,12,11,5,silver);
  l(4,7,8,3,red,4);l(3,5,9,11,wine,2);l(8,1,13,6,red,2);
  l(5,6,8,3,rose);l(8,1,11,4,glint);
  if(off){l(1,1,12,12,ink,3);l(1,1,13,13,milk)}
});
draw('lock-keyhole',(b,l,d)=>{
  d(7.5,5,4.5,ice);d(7.5,5,2.5,null);
  b(2,6,12,8,copper);b(2,6,12,6,gold);b(2,6,12,1,glint);
  d(7.5,9,1.75,ink);b(7,10,2,2,ink);
});
draw('calendar-days',b=>{
  b(1,3,14,11,silver);b(1,4,14,9,milk);b(1,3,14,3,red);
  for(const x of [3,7,11]){b(x,1,2,4,steel);b(x,1,2,1,ice);b(x,7,2,2,umber);b(x,10,2,2,x===7?red:umber)}
});

draw('flag',b=>{
  b(2,2,2,13,umber);b(2,1,1,13,gold);b(2,1,2,1,glint);
  for(let y=0;y<3;y++)for(let x=0;x<5;x++)
    b(4+x*2,2+y*3+(x>1&&x<4?1:0),2,3,(x+y)%2?steel:milk);
});
function star(b,x,y,tone){
  const widths=[1,1,2,2,7,6,5,4,4,5,5,5,5];
  widths.forEach((w,j)=>{
    b(x-w,y+j,w*2,1,tone);
    if(j>=9)b(x-j+8,y+j,2*(j-8),1,null);
  });
}
draw('star',b=>{
  star(b,8,1,gold);b(2,5,11,1,milk);b(7,2,1,4,glint);
  b(10,9,2,2,copper);b(10,11,3,1,copper);
});
draw('moon',(b,l,d)=>{
  d(7,8,6.7,gold);d(10,5,6,null);b(10,3,1,5,milk);b(8,5,5,1,milk);
  b(3,5,1,5,glint);b(5,11,3,1,glint);
});
draw('cloud-rain',(b,l,d)=>{
  d(7,5,4,silver);d(4,6,3,silver);d(11,6,3,silver);b(3,6,10,4,steel);
  b(2,5,4,2,ice);b(5,2,5,2,ice);b(10,5,4,2,silver);
  for(const x of [4,8,12])l(x,11,x-1,13,sky,2);
});
draw('flame',(b,l,d)=>{
  d(7.5,9,5.6,wine);d(7.5,8,4.7,red);
  for(let j=0;j<6;j++)b(6+j%2,1+j,1+j,1,red);
  b(2,5,2,5,rose);b(12,4,1,4,red);
  d(7.5,10.5,3.5,gold);b(7,6,2,6,glint);b(6,10,4,3,glint);
});
draw('feather',(b,l,d)=>{
  for(let i=0;i<9;i++)d(4+i,11-i,i<3||i>6?2:3.2,mint);
  b(3,7,2,1,null);b(9,10,2,1,null);b(12,6,2,1,null);
  l(1,14,12,3,pine);l(1,13,11,3,milk);
});
draw('egg',(b,l,d)=>{
  d(7.5,9,5.7,copper);d(7.5,8,5.3,glint);d(7.5,5,4.3,milk);
  d(6,8,3.5,milk);b(5,4,2,4,white);
});
draw('warehouse',(b,l)=>{
  b(1,6,14,8,red);b(3,7,10,7,milk);b(4,8,8,6,umber);
  for(let j=0;j<3;j++)b(4,8+2*j,8,1,copper);
  for(let i=0;i<6;i++)b(2+i,6-i,12-2*i,1,red);
  l(1,6,7,1,steel,2);l(7,1,13,6,steel,2);b(7,4,2,2,gold);
});
draw('scroll-text',b=>{
  b(3,1,10,13,glint);b(4,2,8,10,milk);b(2,1,12,2,copper);b(1,12,12,2,copper);
  b(5,4,6,1,umber);b(5,7,6,1,umber);b(5,9,4,1,umber);
});
draw('crown',b=>{
  for(let i=0;i<14;i++){
    const y=2+Math.min(i,13-i,Math.abs(i-6),Math.abs(i-7))*2;
    b(i+1,y,1,13-y,gold);
  }
  b(2,10,12,2,copper);b(2,12,12,2,glint);b(7,7,2,3,red);
  for(const i of [1,7,13])b(i,2,2,2,milk);
});
draw('trophy',(b,l,d)=>{
  b(2,2,12,6,copper);b(1,3,14,4,gold);b(2,4,12,2,null);
  b(6,8,4,5,copper);b(7,9,2,4,gold);
  d(7.5,5.5,4.6,copper);b(4,2,8,5,gold);b(4,1,8,1,milk);
  b(5,3,2,4,glint);b(4,12,8,3,umber);b(5,12,6,1,glint);b(6,13,4,1,gold);
});
for(const name of ['ribbon','award','medal'])draw(name,(b,l,d)=>{
  const up=name==='medal',cy=up?9:6;
  for(const i of [0,1]){
    l(i?10:3,up?1:12,i?8:5,up?6:7,i?blue:red,3);
    l(i?10:3,up?1:12,i?8:5,up?6:7,i?sky:rose);
  }
  d(7.5,cy,5.1,copper);d(7.5,cy-1,4.4,glint);d(7.5,cy,3.7,gold);
  b(7,cy-2,2,5,copper);b(6,cy-1,2,1,umber);b(6,cy+2,4,1,umber);
});
draw('megaphone',(b,l)=>{
  b(3,6,3,8,umber);b(2,6,10,4,milk);
  for(let i=0;i<7;i++)b(6+i,6-Math.floor(i*.69),1,4+2*Math.floor(i*.69),i<4?milk:glint);
  b(12,2,2,12,red);b(1,6,2,4,red);b(6,7,6,2,white);
});
draw('heart-handshake',(b,l,d)=>{
  d(5,5,3.7,red);d(10,5,3.7,red);
  for(let i=0;i<7;i++)b(1+i,7+i,14-i*2,1,i<4?red:wine);
  b(3,3,3,2,rose);b(4,3,2,1,white);
});
draw('party-popper',(b,l)=>{
  for(let i=0;i<10;i++)b(1+Math.floor(i*.4),14-i,1+Math.min(i,9-i)*2,1,i%4<2?red:gold);
  l(6,1,7,4,mint);b(13,7,2,2,red);b(10,2,2,2,gold);b(12,11,2,1,sky);
});
draw('shield-check',(b,l)=>{
  for(let x=2;x<=13;x++){
    const side=Math.floor(Math.abs(x-7.5)/2);
    b(x,1+side,1,14-3*side,pine);b(x,2+side,1,11-3*side,mint);
  }
  l(4,7,6,9,ink,2);l(6,9,10,5,ink,2);
});
draw('triangle-alert',b=>{
  for(let i=0;i<7;i++)b(7-i,1+2*i,2+2*i,2,gold);
  b(7,5,2,5,ink);b(7,11,2,2,ink);
});

// Palette-indexed sprites for the common HUD items. Each screen uses the
// same icon for a given stat regardless of which farm owns the bird.
const palettes={
  wheat:['#632911','#aa4e16','#de8220','#ffc540','#fff19c'],
  wind:['#15314c','#14598e','#088ec0','#58ddef','#e4ffff'],
  sparkles:['#432255','#6a36a1','#9448e8','#d587ff','#fff1ff'],
  sun:['#612516','#bf501e','#ed8920','#ffc946','#fff99e'],
  dumbbell:['#2f1b26','#523439','#76534c','#c3905e','#fff1ad']
};
function sprite(name,n,paint){
  const palette=palettes[name];
  draw(name,box=>paint((x,y,w=1,h=1,index=3)=>box(x,y,w,h,palette[index])),palette[0],n);
}
sprite('wheat',16,b=>{
  for(let j=1;j<12;j++)b(j,14-j,2,1,1);
  for(let j=0;j<3;j++){
    const a=3+j*3,c=8-j*3;
    b(a,c,2,3,2);b(a,c,1,2,4);b(a+1,c+1,1,2);
    b(a+3,c+3,3,2,2);b(a+3,c+3,3);b(a+3,c+3,1,1,4);
  }
  b(12,1,3,3,2);b(12,1,2,2,4);b(13,2);
});
sprite('wind',16,b=>{
  for(const [x,y,k] of [[7,5,2],[13,10,1],[8,14,4]]){
    b(k,y-1,x-k,2,2);b(k,y-1,x-k);
    b(x,y-3,2,3,2);b(x,y-3,1,2,4);
    b(x-2,y-4,3);b(x-3,y-3,2,1,4);
  }
});
function gleam(b,x,y,n){
  for(let j=-n;j<=n;j++){
    const w=Math.floor((n-Math.abs(j))**2/n);
    b(x-w,y+j,w*2+1,1,j<0?3:2);
    if(Math.abs(j)<n/2)b(x,y+j,1,1,4);
  }
}
sprite('sparkles',16,b=>{gleam(b,6,9,5);gleam(b,12,3,2);b(13,12,2,2,3)});
sprite('sun',24,b=>{
  for(let y=0;y<24;y++)for(let x=0;x<24;x++){
    const i=x-11.5,j=y-11.5,r=Math.hypot(i,j);
    if(r<6.5)b(x,y,1,1,r>=5.5?1:j<-1?4:j<2?3:2);
    if(r>8&&r<11.5&&Math.abs(Math.sin(4*Math.atan2(i,j)))<.54)b(x,y,1,1,j>3?2:3);
  }
});
sprite('dumbbell',16,b=>{
  for(let i=2;i<14;i++)b(i,14-i,1,2,3);
  for(const [x,y,w] of [[1,8,5],[3,6,7],[6,3,7],[10,2,5]])
    for(let j=0;j<w;j++)b(x+j,y+j-1,2,2,j===1?4:j<3?3:2);
});

const escAttr=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
C.hudSymbol=(name,size=18,cl='')=>{
  const key=String(name??'');
  const {n,art}=symbols.get(key)||symbols.get('circle-help');
  const px=Number.isFinite(Number(size))&&Number(size)>0?Number(size):18;
  return '<svg class="ico '+escAttr(cl)+'" data-glyph="'+escAttr(key)+'" width="'+px+'" height="'+px+
    '" viewBox="0 0 '+n+' '+n+'" aria-hidden="true" focusable="false">'+art+'</svg>';
};
})();
