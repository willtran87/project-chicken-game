// The opening is drawn in a separate pixel buffer. Its seed, models and time
// never use a career, the county camera or any league random draws.
(() => {
'use strict';
const C=CTL,A=C.countyArt,F=C.farmArt,{P,makeRng:rng}=A;
const {floor,round,abs,cos,sin,sqrt,min,max,PI}=Math;
const clamp=(n,a=0,b=1)=>max(a,min(b,n));
function surface(w,h=w){
  const c=document.createElement('canvas');
  c.width=round(w);c.height=round(h);
  // These small buffers use many individual pixel writes and readbacks.
  const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;return g;
}
function box(g,c,x,y,w=1,h=1){
  g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h));
}
function oval(g,c,x,y,w,h=w){
  const r=max(1,round(h));
  g.fillStyle=c;
  for(let i=-r;i<=r;i++){
    const d=round(w*sqrt(1-i*i/(r*r)));
    g.fillRect(round(x)-d,round(y)+i,2*d+1,1);
  }
}
function stroke(g,c,x,y,X,Y,k=1){
  const n=max(1,abs(round(X-x)),abs(round(Y-y)));
  g.fillStyle=c;
  for(let i=0;i<=n;i++)g.fillRect(round(x+(X-x)*i/n),round(y+(Y-y)*i/n),k,k);
}
function gleam(g,x,y,r){
  if(r<1)return;
  const n=round(r);
  box(g,'#fffdd9',x-n*.7,y,n*1.4+1,1);box(g,'#fffdd9',x,y-n,1,n*2+1);
  if(n>3)box(g,'#fff',x-1,y-1,3,3);
}
function tint(a,b,t){
  t=clamp(t);
  return 'rgb('+[16,8,0].map(k=>round(((a>>k)&255)*(1-t)+((b>>k)&255)*t)).join(',')+')';
}
function paste(g,cv,x,y,w=cv.width,h=cv.height){
  g.drawImage(cv,round(x),round(y),round(w),round(h));
}
// Custom block lettering. The outer keyline, chamfer and extrusion are
// generated from a single mask so the counters stay crisp at every size.
const glyphs={
 C:['0111110','1111111','1100011','1100000','1100000','1100000','1100011','1111111','0111110'],
 H:['1100011','1100011','1100011','1111111','1111111','1100011','1100011','1100011','1100011'],
 I:['1111','1111','0110','0110','0110','0110','0110','1111','1111'],
 K:['1100011','1100111','1101110','1111100','1111000','1111100','1101110','1100111','1100011'],
 E:['111111','111111','110000','111110','111110','110000','110000','111111','111111'],
 N:['1100011','1110011','1110011','1111011','1111111','1101111','1100111','1100111','1100011'],
 T:['11111111','11111111','00011000','00011000','00011000','00011000','00011000','00011000','00011000'],
 Y:['1100011','1100011','1100011','1110111','0111110','0011100','0011100','0011100','0011100'],
 O:['0111110','1111111','1100011','1100011','1100011','1100011','1100011','1111111','0111110'],
 L:['110000','110000','110000','110000','110000','110000','110000','111111','111111'],
 A:['011110','111111','110011','110011','111111','111111','110011','110011','110011'],
 G:['0111110','1111111','1100011','1100000','1101111','1100011','1100011','1111111','0111110'],
 U:['110011','110011','110011','110011','110011','110011','110011','111111','011110']
};
const ink='#32192a';
function type(g,str,top,sx,sy,gap,arch,shades,edge,depth){
  const chars=[...str].map(c=>glyphs[c]),w=g.canvas.width;
  const full=chars.reduce((v,c)=>v+c[0].length*sx+gap,0)-gap;
  let x=(w-full)/2;
  const face=surface(w,g.canvas.height);
  for(const ch of chars){
    for(let j=0;j<9;j++)for(let i=0;i<ch[0].length;i++)if(ch[j][i]==='1'){
      for(let k=0;k<sx;k++){
        const X=x+i*sx+k,Y=top+round(arch*((X-w/2)*2/full)**2);
        box(face,'#fff',X,Y+j*sy,1,sy);
      }
    }
    x+=ch[0].length*sx+gap;
  }
  const data=face.getImageData(0,0,w,g.canvas.height).data;
  const at=(x,y)=>data[4*(y*w+x)+3]>0;
  function stamp(c,r,dy){
    face.globalCompositeOperation='source-in';box(face,c,0,0,w,g.canvas.height);face.globalCompositeOperation='source-over';
    for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)if(a*a+b*b<=r*(r+1))paste(g,face.canvas,a,b+dy);
  }
  if(edge>1)stamp('#ffcf72',edge+2,depth+1);
  stamp(ink,edge+1,depth);stamp(ink,edge+1,0);
  if(edge>1)stamp('#803526',edge-1,depth);
  stamp(ink,edge,0);
  for(let y=top;y<=top+9*sy+arch;y++)for(let x=0;x<w;x++)if(at(x,y)){
    const v=(y-top-arch*((x-w/2)*2/full)**2)/(sy*9);
    const fill=!at(x,y-1)||!at(x-1,y)?0:!at(x,y+1)||!at(x+1,y)?4:
      !at(x,y+2)?3:v<.46?1:v<.8?2:3;
    box(g,shades[fill],x,y);
  }
}
function logo(){
  const g=surface(264,158),x=132;
  // Feathered egg crest.
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const y=10+i*6,len=46-i*8;
      stroke(g,ink,x+side*8,23+i*2,x+side*len,y,3);
      for(let j=0;j<len-9;j++){
        const X=x+side*(10+j),Y=y+(1-j/(len-10))*(14-i*3);
        const h=round(6*(1-(j/(len-9))**3));
        box(g,ink,X,Y-2,1,h+6);box(g,'#cc8956',X,Y,1,h+2);
        box(g,'#fff7d7',X,Y,1,h);
      }
    }
    gleam(g,x+side*54,18,5);gleam(g,x+side*68,25,3);
  }
  oval(g,ink,x,18,15,17);oval(g,'#d37220',x,18,12,15);oval(g,'#ffca30',x-1,16,11,12);
  oval(g,'#ffed75',x-3,14,8,10);oval(g,'#fffee1',x-5,11,3,4);gleam(g,x+7,9,4);
  // Dark backing unifies the letter shadows without letting scenery through.
  box(g,ink,31,61,202,39);box(g,ink,43,99,178,28);
  type(g,'CHICKEN',28,4,4,5,7,['#ffffff','#fffbdc','#ffe4ab','#ffc576','#bb6740'],4,4);
  type(g,'TYCOON',71,4,5,6,5,['#fffeca','#ffe65d','#ffbd23','#f98a18','#b44a1a'],4,5);
  // Forked pennant and checkerboard ends.
  for(let j=0;j<27;j++){
    const d=min(j,26-j);
    box(g,ink,7+d,122+j,250-2*d);
    if(j>1&&j<25)for(let i=10+d;i<254-d;i++)box(g,(floor(i/6)+floor((j-1)/6))%2?'#342537':'#fff9d8',i,122+j);
  }
  for(let j=0;j<31;j++){
    const inset=max(0,4-min(j,30-j));
    box(g,ink,53+inset,124+j,158-2*inset);
    if(j>1&&j<29)box(g,j<4?'#ffac44':j<15?'#eb4328':j<26?'#c8222d':'#7b202c',56+inset,124+j,152-2*inset);
  }
  for(const side of [-1,1]){
    oval(g,'#76212b',x+side*64,140,5);oval(g,'#ffbf26',x+side*64,139,4);gleam(g,x+side*64,138,3);
  }
  type(g,'LEAGUE',130,2,2,5,0,['#fff','#fffde4','#ffefb9','#ffdf91','#ffbc6e'],1,1);
  return g.canvas;
}

// Painted distance planes, then the county's raymarched architecture.
function sky(w,h,sunX,sunY){
  const g=surface(w,h),r=rng(379);
  const tones=[0x305897,0x509bd0,0x8ad2ea,0xffe3ad,0xffb47a,0xff8c6b];
  for(let y=0;y<h;y++){
    const t=clamp(y/h*9,0,4.999),k=floor(t);
    box(g,tint(tones[k],tones[k+1],floor(t*12)/12-k),0,y,w,1);
  }
  for(let i=1;i<=12;i++){
    g.globalAlpha=.055;
    oval(g,'#ffe69b',sunX,sunY,h*(.73-i*.05));
  }
  g.globalAlpha=1;
  const radius=h*.105;
  oval(g,'#ffeda0',sunX,sunY,radius+3);
  oval(g,'#fffed1',sunX,sunY,radius);
  // Sunlit cumulus banks with stepped, shaded undersides.
  function cloud(x,y,k,high){
    const shapes=[];
    for(let i=0;i<12;i++){
      const a=r()*2-1,d=(1-abs(a))*(16+18*r())+5;
      shapes.push([a*58,-d*.3,d*(1+r()*.4),d]);
    }
    const palette=high?['#afcbe4','#ffd9be','#fff2d3','#fffbe6']:['#e69a91','#ffb897','#ffdbab','#ffe9c0'];
    g.globalAlpha=high?.89:.92;
    for(let i=0;i<4;i++){
      for(const [dx,dy,rx,ry]of shapes)oval(g,palette[i],x+(dx+i*2)*k,y+(dy+12-5*i)*k,rx*k,(ry*.76-i*1.14)*k);
      oval(g,palette[i],x-i*2,y+(6-2*i)*k,72*k,5*k);
    }
    for(let j=0;j<10;j++)box(g,palette[j%4],x+(r()-.6)*156*k,y+(r()-.5)*18*k,round((9+r()*21)*k),1);
    g.globalAlpha=1;
  }
  for(let i=-1;i<w/100+2;i++)cloud(i*104,h*(.32+r()*.10),.66+r()*.57,false);
  for(let i=0;i<5;i++)cloud(w*[.02,.24,.55,.87,1.01][i],h*[.16,.135,.175,.14,.23][i],(.32+r()*.48)*h/385,true);
  for(let i=0;i<34;i++){
    g.globalAlpha=.27+r()*.38;
    oval(g,'#fff6d7',r()*w,(.07+r()*.34)*h,8+r()*44,r()*1.6);
  }
  g.globalAlpha=1;
  return g.canvas;
}
function hills(w,h){
  const g=surface(w,h),r=rng(47);
  const banks=[['#877ca0','#b197a7'],['#676990','#8988aa'],['#50698a','#647fa2'],['#397a80','#669887'],['#337963','#76ab65']];
  for(let j=0;j<5;j++){
    const [shade,light]=banks[j];
    const line=[];
    for(let x=0;x<w;x++){
      const y=round(h*(.406+.03*j+.03*sin(.021*x+j*4)+.025*cos(x*.008+j*6)+(.85-A.noise(x,17,40,19+j))*.09)+
        7*(A.noise(x,36,9,23+j)-.5)+2*r());
      line.push(y);
      box(g,shade,x,y,1,h-y);
      if(j>=2&&r()<.36){
        const height=2+j*r()*2;
        for(let i=0;i<height;i++)box(g,shade,x-floor(i*.26),y-height+i,floor(i*.26)*2+1,2);
      }
    }
    for(let x=0;x<w;x++){
      const y=line[x],dy=(line[max(0,x-10)]-y)*.7;
      if(dy>0)box(g,light,x,y,1,dy*(1+r()));
      if(j<=2&&r()<.3)box(g,light,x,y+r()*20+3,2+r()*9,1);
    }
  }
  return g.canvas;
}
const art=new Map();
function cached(key,draw){
  if(!art.has(key))art.set(key,draw());
  return art.get(key);
}
function model(name){
  return cached(name,()=>{
    const w=152,h=150,g=A.world(w,h,{elevation:.21});
    const s=g.at(w/2,125,name==='barn'?.47:name==='mill'?-.19:0);
    if(name==='barn')F.barn(s);
    else if(name==='mill')F.windmill(s);
    else if(name==='silo')F.silo(s);
    else if(name==='cup')C.trackArt.eggCup(g.at(76,129,-.12,2.24),P.wine);
    else if(name==='tent')C.trackArt.tent(s,P.tile);
    else if(name==='rotor')F.rotor(g.at(76,75,0),0);
    else A.tree(s,Number(name),false,true);
    return g.draw();
  });
}
function build(g,name,x,y,k){
  const c=model(name);
  paste(g,c,x-76*k,y-(name==='cup'?129:125)*k,152*k,150*k);
}
function pasture(w,h,vertical,film){
  const g=surface(w,h),r=rng(566),hz=round(h*.522);
  const bx=round(w*(film?.51:vertical?.14:.56)),by=round(h*(film?.681:vertical?.637:.69));
  const mx=round(w*(film?.755:vertical?.873:.93)),my=round(h*(film?.61:vertical?.57:.59));
  const size=film?min(w/335,h/320):vertical?.60:clamp(w/890,.56,.93),mill=size*.74;
  const greens=['#f1dc6d','#ced85a','#a6cc54','#86b64a','#6aa141','#507e43'];
  for(let y=hz;y<h;y++){
    const d=(y-hz)/(h-hz),a=d*4.99;
    box(g,greens[floor(a)],0,y,w);
    // Long strips of hillside pasture, hay, and parallel furrows.
    for(let x=0;x<w;x+=2){
      const z=a+.29*sin(x*.011+1.8)+.12*cos(x*.034);
      const band=clamp(floor(z),0,5);
      const stripe=floor((x-90*d)/(12+d*42))%8;
      const color=band<3&&stripe>=5?(stripe===5?'#f4bd50':'#ffdc66'):greens[band];
      box(g,color,x,y,2);
    }
    const trailX=bx+size*110*sin(d*6-1.7)+d*d*w*.28;
    const radius=round(2+d*d*94);
    box(g,'#ba783c',trailX-radius-2,y,radius*2+4);
    box(g,'#ffcf82',trailX-radius,y,radius*2);
    if(d>.18)box(g,'#eda758',trailX+radius*.38,y,radius*.19);
    for(let i=0;i<w*.065;i++)box(g,r()<.55?'#ffec8f65':'#4a732836',r()*w,y,1+r()*5);
  }
  for(let j=0;j<2;j++){
    for(let i=0;i<w/5;i++){
      const x=r()*w,y=hz+sin(x*.025)*6+4+j*11;
      const d=2+r()*5;
      oval(g,j?'#507536':'#357057',x,y,d*1.5,d);
      oval(g,j?'#8fa840':'#5a9855',x-1,y-2,d,d*.8);
      box(g,'#c4ce62',x-2,y-d,3);
    }
  }
  for(let i=0;i<19;i++){
    const x=i*w/18+3,y=hz+14+6*sin(i);
    if(abs(x-mx)>26&&abs(x-bx)>42)build(g,String(1+i%4),x,y,.24+r()*.24);
  }
  oval(g,'#718640',mx,my,38*mill,4*mill);
  build(g,'mill',mx,my,mill);
  for(let i=-3;i<=3;i++)if(abs(i)>1)build(g,String(1+(i+4)%4),bx+i*size*35,by-5,size*(.78+r()*.45));
  oval(g,'#558042',bx+6*size,by,64*size,12*size);
  build(g,'silo',bx-44*size,by-9*size,size*.98);
  build(g,'barn',bx,by,size);
  for(let i=0;i<19;i++){
    const x=bx+(r()-.5)*142*size;
    if(abs(bx+16*size-x)<19*size)continue;
    const y=by+8*size+3*sin(x/7);
    oval(g,'#49732d',x,y,8*size,4*size);oval(g,'#99b837',x-2,y-1,6*size,4*size);
    box(g,'#ffdf4e',x-4,y-4,2,2);
  }
  const fy=x=>h*.719+sin(x*.012)*9;
  for(let x=0;x<w;x++){
    const y=fy(x);
    box(g,'#587b3b',x,y+3,1,h);
    for(let j=0;j<2;j++){
      box(g,'#9b5931',x,y-6-j*5,1,3);
      box(g,'#ffe2a4',x,y-6-j*5);
    }
    if(!(x%22)){
      box(g,'#874631',x,y-15,4,19);box(g,'#efad5e',x,y-15,2,18);
      box(g,'#ffeca4',x-1,y-16,5,2);
    }
  }
  for(let i=0;i<3200;i++){
    const x=r()*w,y=fy(x)+3+r()*h*.25;
    box(g,['#659536','#90b241','#eacf43','#bace3c'][i%4],x,y,1+r()*4,1+r()*2);
  }
  return {cv:g.canvas,mx:mx-5.3*mill,my:my-62*mill,mill};
}

function rosette(g,x,y,r){
  for(const side of [-1,1])for(let i=0;i<r*1.92;i++){
    const dx=x+side*(r*.4+i*.2);
    box(g,'#682039',dx-r*.33,y+i,r*.71,1);
    if(i<r*1.81)box(g,side>0?'#db2b29':'#b32233',dx-r*.28,y+i,r*.57,1);
    box(g,'#ffbc46',dx+side*r*.2,y+i,1,1);
  }
  for(let i=0;i<13;i++){
    const a=2*PI*i/13,X=x+cos(a)*r*.8,Y=y+sin(a)*r*.8;
    oval(g,'#79273a',X,Y,r*.34);oval(g,i%2?'#dd272b':'#ff4e30',X,Y-1,r*.27);
  }
  oval(g,'#803026',x,y,r*.78);oval(g,'#ffc037',x,y,r*.69);
  oval(g,'#de6c20',x,y,r*.54);oval(g,'#ffdf77',x,y-1,r*.48);
  box(g,'#9b4222',x-1,y-r*.32,2,r*.57);box(g,'#9b4222',x-3,y+r*.22,6,2);
  box(g,'#9b4222',x-3,y-r*.24,3,2);
}
function foreground(w,h,X,Y,size,vertical){
  const g=surface(w,h),r=rng(116);
  box(g,'#172f34',0,h*.878,w,h*.13);
  // A close timber rail provides a level perch for the hero.
  const y=Y+size*.006,wide=round(size*.30);
  for(let i=0;i<w;i++){
    const f=y+size*.25-.085*(i-X);
    box(g,'#4a2b28',i,f,1,h*.12);
    box(g,'#ae5426',i,f+2,1,h*.095);
    box(g,'#ffbe59',i,f+1,1,h*.019);
    if(r()<.52)box(g,'#e18635',i,f+5+floor(r()*9)*2,4,1);
  }
  for(let j=0;j<h-y;j++){
    const left=X-wide*.46+sin(j*.08)*1.4;
    box(g,'#3c2331',left-3,y+j,wide+6);
    box(g,'#743728',left,y+j,wide);
    box(g,'#a64f27',left,y+j,wide*.78);
    box(g,'#e78338',left+2,y+j,wide*.09);
    for(let i=1;i<9;i++){
      const dx=left+i*wide*.085+sin(j*.1+i*5)*min(2,wide/25);
      box(g,i%2?'#8f4525':'#d27432',dx,y+j,r()*1.9+1);
    }
  }
  const d=wide*.65;
  for(let i=3;i>=0;i--){
    const a=X+wide*.036;
    oval(g,['#ffdb82','#d47632','#8f4226','#42202b'][i],a,y+(i?i*2:0),d+i,wide*.112+i);
  }
  oval(g,'#a4542a',X+wide*.03,y,d*.8,wide*.074);
  oval(g,'#ffcd72',X+wide*.04,y,d*.74,wide*.063);
  oval(g,'#80402b',X+wide*.04,y,d*.45,wide*.046);
  rosette(g,X+wide*.02,y+wide*.46,wide*.237);
  // Accumulated clumps of backlit grass, grain, wildflowers and leaves.
  for(let layer=0;layer<4;layer++){
    const base=h*(.80+.059*layer);
    const palette=[['#45662a','#aec035','#f7ca3f'],['#256038','#569b2b','#afd537'],['#164835','#348335','#79bb32'],['#172f34','#20563b','#439344']][layer];
    for(let i=0;i<w*.9;i++){
      const x=w*r(),rise=abs(x-w/2)/w*2;
      const y=base-h*.12*rise**5+sin(x*.039+layer)*6+r()*16;
      if(abs(x-X)<wide*.59&&layer<3)continue;
      const a=3+r()*12;
      oval(g,palette[0],x,y+6,a*1.5,a);
      if(layer===3)box(g,palette[0],x-a,y+7,2*a,h);
      for(let j=0;j<5;j++){
        const dx=r()*12-6,dy=r()*a+3;
        stroke(g,palette[1],x,y+4,x+dx,y-dy,3);
        stroke(g,palette[2],x-1,y,x+dx,y-dy-2,1);
      }
    }
    for(let i=0;i<w/23;i++){
      const x=w*r(),y=base-8+sin(x*.039+layer)*6-abs(x-w/2)**4/(w*.5)**4*h*.12;
      if(abs(x-X)<wide*.7)continue;
      const height=5+r()*15;
      stroke(g,palette[0],x,y+5,x+3,y-height,2);
      if(i%3===1){
        for(let j=0;j<6;j++)stroke(g,j%2?'#ffaf35':'#ffe079',x+3,y-height+j*2,x+(j%2?0:6),y-height+j*2-4,2);
      }else{
        const color=['#fff9df','#ff7b50','#ffe04c','#fffceb'][i%4];
        for(let q=0;q<5;q++)oval(g,color,x+3+cos(q*1.26)*3,y-height+sin(q*1.26)*2,1.7,1.35);
        oval(g,'#aa5028',x+3,y-height,2,1);box(g,'#ffd42b',x+2,y-height-1,3,1);
      }
    }
  }
  return g.canvas;
}
const cast=[
  {color:3,owner:0,sex:'R',comb:2,tail:1},
  {color:0,owner:1,sex:'H',comb:1,tail:0},
  {color:2,owner:4,sex:'R',breed:1,plume:0,comb:0,tail:0}
];
function bird(id,pose,frame=0){
  return cached([id,pose,frame].join('-'),()=>{
    const opt={resolution:288,span:118,pivot:.885,shadow:false,yaw:-.68,elevation:.15,frame};
    if(pose==='run')Object.assign(opt,{action:'run',frames:10,resolution:152,yaw:1.29,elevation:.15,span:127,pivot:.84});
    if(pose==='ready')Object.assign(opt,{resolution:360,expression:frame===1?'focused':undefined,frame:frame===2?6:0,yaw:.84,elevation:.092});
    if(pose==='crow')Object.assign(opt,{action:'talk',expression:'surprised',frame:1});
    return C.sprite(cast[id],opt);
  });
}
function panorama(w,h,vertical,film=false){
  const X=w*(film?.61:vertical?.705:.682),Y=h*(film?.263:.227);
  const background=sky(w,h,X,Y),mountains=hills(w,h),farm=pasture(w,h,vertical,film);
  return function draw(g,time,drift=0){
    paste(g,background,-drift*.12,0);
    for(let j=0;j<6;j++){
      const x=(time*10+(.41+j*.024)*w)%(w+140)-70,y=(.12+abs(j-3)*.016)*h+sin(time*1.2+j)*3;
      const v=round(2.5*sin(time*6+j));
      for(const side of [-1,1])stroke(g,'#694158',x,y,x+side*4,y-1+v);
    }
    paste(g,mountains,-drift*.45,0);
    paste(g,farm.cv,-drift,0);
    g.save();g.translate(round(farm.mx-drift),round(farm.my));
    g.rotate(floor(12*time)*PI/180+.46);
    const rotor=model('rotor'),d=round(76*farm.mill);
    paste(g,rotor,-d,-d,2*d,2*d);
    g.restore();
  };
}
function motes(g,w,h,t,n=42){
  const r=rng(355);
  for(let i=0;i<n;i++){
    const x=(r()*w+t*(3+r()*12))%w,y=(r()*h-t*7+h*100)%h;
    const a=sin(3*t+i*6.57);
    if(a<0)continue;
    if(a>.94&&i%5===0)gleam(g,x,y,2);
    else box(g,i%2?'#fff7ac':'#ffd65f',x,y,1+(a>.8),1);
  }
}
function titleScene(w,h,vertical){
  const draw=panorama(w,h,vertical);
  const size=vertical?min(w*.89,h*.40):min(h*.744,w*.56);
  const x=w*(vertical?.5:.754),y=h*(vertical?.676:.746);
  const fg=foreground(w,h,x,y,size,vertical);
  return function(g,t){
    draw(g,t);
    paste(g,fg,0,0);
    const phase=t%6.8;
    const frame=phase>4.38&&phase<4.51?6:[0,1,2,1,0,7,5,7][floor(t*3)%8];
    const cv=bird(0,phase>1.43&&phase<1.74?'crow':'idle',phase>1.43&&phase<1.74?1:frame);
    paste(g,cv,x-size/2,y-size*.886,size,size);
    motes(g,w,h,t);
  };
}
C.openingArt={surface,box,oval,stroke,gleam,paste,clamp,build,model,bird,sky,panorama,motes,titleScene,logo};
})();
