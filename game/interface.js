// Pixel cloth for the menus. These tiles are local to the interface, and
// never advance the league RNG or require a texture download.
(() => {
'use strict';
const C=CTL;
const rand=C.countyArt.makeRng(95082);
const root=document.documentElement.style;
function tile(name,w,h,draw){
  const surface=document.createElement('canvas');
  surface.width=w;surface.height=h;
  const ctx=surface.getContext('2d');
  if(!ctx)return;
  function rect(color,x,y,width=1,height=1){
    ctx.fillStyle=color;
    ctx.fillRect(x,y,width,height);
  }
  draw(rect);
  root.setProperty('--'+name,'url('+surface.toDataURL()+')');
}
// Cap cloth: a dark twill, with a thread catching the light here and there.
tile('grain',32,32,rect=>{
  for(let y=0;y<32;y++)for(let x=0;x<32;x++)if((x+y)%4===0)rect('#ffffff0b',x,y);
  for(let i=0;i<14;i++)rect('#ffe6a814',Math.floor(rand()*32),Math.floor(rand()*32),2);
});
// Linen: an open weave with a few slubs, quiet enough to read over.
tile('fibre',32,32,rect=>{
  for(let y=0;y<32;y+=2)for(let x=y%4?0:2;x<32;x+=4)rect('#8a6a2e0c',x,y,2);
  for(let i=0;i<9;i++)rect('#8a6a2e14',Math.floor(rand()*32),Math.floor(rand()*32),3+Math.floor(rand()*3));
});
tile('shade',4,4,rect=>{
  rect('#17102044',0,0,2,2);rect('#17102044',2,2,2,2);
});
// Gold piping round a cap. Nine-slice keeps it two pixels wide at any size.
tile('brassTrim',32,32,rect=>{
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const u=Math.min(x,31-x),v=Math.min(y,31-y),dist=Math.min(u,v);
    if(u+v<2)continue;
    if(dist<2||u+v<5)rect('#231c2e',x,y);
    else if(dist<4||u+v<9)rect(y>15&&v<=u||x>15&&u<v?'#dba02c':'#ffcf4a',x,y);
  }
});
// Bunting: a row of small flags to hang under a cap.
tile('bunting',48,14,rect=>{
  ['#ffcf4a','#1c6f8c','#fff9ec','#ad2b20'].forEach((color,i)=>{
    for(let y=0;y<11;y++){
      const w=11-y;
      rect('#231c2e',i*12+Math.floor((12-w)/2)-(y?1:0),y,w+(y?2:1));
      if(w>2&&y<9)rect(color,i*12+Math.floor((12-w)/2)+1,y,w-2);
    }
  });
  rect('#231c2e',0,0,48,2);
});
// Leafy crowns around the phone race, where the field is shorter than the
// screen. Clumps wrap at the edges, back to front, lit from the upper left.
tile('canopy',128,128,rect=>{
  rect('#123129',0,0,128,128);
  const clumps=Array.from({length:62},(_,i)=>[Math.floor(rand()*128),Math.floor(i*128/62),8+Math.floor(rand()*7)]);
  const dab=(color,cx,cy,r)=>{
    for(let j=-r;j<=r;j++){
      const w=Math.round(Math.sqrt(r*r-j*j));
      for(const oy of [-128,0,128])for(const ox of [-128,0,128])
        rect(color,cx-w+ox,cy+j+oy,w*2+1,1);
    }
  };
  for(const [x,y,r] of clumps){
    dab('#0f2a26',x+1,y+3,r);dab('#1b4a36',x,y,r);dab('#24603b',x-1,y-2,r-3);
    dab('#30753f',x-3,y-4,Math.max(2,r-7));
    for(let i=0;i<5;i++)rect(i%2?'#4a9448':'#1b4a36',x-6+Math.floor(rand()*12),y-7+Math.floor(rand()*11),2,1);
  }
});
tile('caret',12,8,b=>{
  for(let y=0;y<5;y++)b('#231c2e',1+y,1+y,10-y*2,2);
});
tile('money',18,18,b=>{
  for(let y=0;y<18;y++)for(let x=0;x<18;x++){
    const i=x-8.5,j=y-8.5,r=Math.hypot(i,j);
    if(r<8.9)b(r>7.6?'#823412':r>=6.1?(i+j<0?'#fff399':'#e8841f'):r>5.3?'#cc6515':i+j>0?'#ffbb26':'#ffdb4c',x,y);
  }
  b('#9c4814',8,4,2,10);b('#9c4814',7,5,5,2);b('#9c4814',6,7,2,4);b('#9c4814',7,11,5,2);
  b('#fff7c0',4,3,3);b('#fff7c0',4,4);
});
})();
