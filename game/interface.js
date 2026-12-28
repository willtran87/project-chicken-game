// Pixel materials for the menus. These tiles are local to the interface, and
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
// Wood fibres with gently curved runs of darker grain and occasional knots.
tile('grain',160,64,rect=>{
  for(let i=0;i<125;i++){
    const x=Math.floor(rand()*160),y=Math.floor(rand()*64),length=2+Math.floor(rand()*43);
    const amp=rand()*1.7,angle=rand()*6;
    const cut=rand()<.5?'#ffc06b1a':'#39121725';
    for(let j=0;j<length;j++){
      const v=y+Math.round(amp*Math.sin(j*.15+angle));
      rect(cut,(x+j)%160,(v+64)%64);
      if(i%5===0)rect('#ffd78514',(x+j)%160,(v+65)%64);
    }
  }
  for(const [x,y] of [[43,15],[127,49]]){
    for(let i=-12;i<=12;i++){
      const k=Math.round(2.7*Math.sqrt(1-(i/12)**2));
      rect('#43172244',x+i,y-k);rect('#ffcf712d',x+i,y+k);
    }
    rect('#42151c52',x-5,y,10,2);
  }
});
tile('fibre',64,64,rect=>{
  for(let i=0;i<275;i++){
    const x=Math.floor(rand()*64),y=Math.floor(rand()*64);
    rect(i%3?'#cd782018':'#fffdda44',x,y,i%4===0?2:1);
  }
});
tile('shade',4,4,rect=>{
  rect('#1b101144',0,0,2,2);rect('#1b101144',2,2,2,2);
});
// Small detachable brass corner plates. Nine-slice keeps the hardware the
// same size on the league table, mobile ticket and live score.
tile('brassTrim',32,32,rect=>{
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const u=Math.min(x,31-x),v=Math.min(y,31-y),dist=Math.min(u,v);
    const bright=y<16&&v<=u||x<16&&u<v;
    const bevel=['#331820','#331820',bright?'#ffdd82':'#9e4820',bright?'#ed9a3e':'#bf6729','#743619','#49221c'];
    if(dist<bevel.length)rect(bevel[dist],x,y);
    if(u<9&&v<9&&u+v<=14){
      const d=Math.max(Math.abs(u-5),Math.abs(v-5));
      const edge=u+v>=13;
      if(dist>=2)rect(edge?'#552221':dist===2?'#fff1a0':u+v<10?'#ffbf47':'#c97726',x,y);
      if(d===2 && u!==v && u+v!==10)rect('#924122',x,y);
      if(d<=1)rect(d===0?'#fff8be':'#743216',x,y);
    }
  }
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
  for(let y=0;y<5;y++)b('#63301b',1+y,1+y,10-y*2,2);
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
