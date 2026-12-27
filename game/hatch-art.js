// Fair Night in the hayloft. All positions are on the same half-unit grid
// as the race effects. The stage and egg are raymarched just once.
(()=>{
'use strict';
const C=CTL,{PI,sin,cos,min,max,round,floor,abs,sqrt}=Math,tau=2*PI;
const {world,P,makeRng,ramp,hash}=C.countyArt;
const {raster,palette,white,cream,wings}=C.effectArt;
const W=392,H=224,D=2,X=98,Y=81;
const cap=n=>min(1,max(0,n)),smooth=n=>cap(n)**2*(3-2*cap(n));
const fx=raster(W,H,0,0);
const {pixels,blit,dot,line,face,star,leaf,flower,lance,prism,feather,motif}=fx;
const sky=ramp('15142e 191a3b 202249 252854 303467 383b79 444987 525591 655998 875e94 b77997');
const wood=ramp('20172b 2d1a2c 43202b 532632 602e30 773c2d 884436 b15c30 e3984a');
let stage;
function nest(){
  const rng=makeRng(42398);
  const scene=world(W/D,H/D,{scale:D,elevation:.35,fineShadow:true,
    sky:(x,y)=>sky[min(10,floor((y+hash(x,y)*1.3)/6))]});
  const s=scene.at(X,91);
  // Heavy timbers around a window, boards under the straw and a woven rim.
  for(let j=0;j<8;j++){
    const z=23*j-87;
    s.box(wood,0,-3,z,204,6,22.8,.75,0,0,0,-.8);
    for(let i=0;i<15;i++)s.box(wood,rng()*194-97,.08,z-9+rng()*18,2+rng()*18,.18,.55,.1,0,0,0,rng()*2-1);
  }
  s.box(wood,0,4,-92,204,9,13);
  for(const side of [-1,1]){
    const x=side*86;
    s.box(wood,x,28,-77,24,94,21,1);
    s.beam(wood,[x,26,-69],[side*47,68,-69],7,11);
    s.box(P.oak,x-side*10,32,-65,2,76,3);
    for(const y of [5,30,48])s.ball(P.iron,x,y,-66,1.6);
    const lantern=scene.at(98+side*65,62,0,1,20);
    lantern.beam(P.iron,[0,15,0],[0,54,0],1);
    lantern.drum(P.iron,0,2,0,3,5,6);
    lantern.drum(P.amber,0,9,0,12,4.5,5.4,.55,0,0,3.6);
    lantern.drum(P.iron,0,16,0,4,7,2);
    for(const j of [-1,1])lantern.beam(P.oak,[j*4,2,3],[j*4,15,3],1);
    lantern.ball(P.cream,0,9,4.6,2.3,4.7,1,4);
    for(let j=0;j<26;j++){
      const x=side*(68+rng()*29),z=rng()*106-34;
      s.beam(j%2?P.wheat:P.hay,[x,0,z],[x+side*(rng()*24-10),rng()*7,z+6],.8,1);
    }
  }
  s.drum(P.oak,0,5,0,10,33,42);
  s.drum(P.hay,0,10,0,3,41);
  for(let j=0;j<44;j++){
    const a=tau*j/44,ring=s.sub(40*sin(a),0,40*cos(a),a);
    ring.ball(P.wood,0,4,0,4,1.8,1.9,0,j%2?.22:-.22);
    ring.ball(P.amber,0,7,1,4,1.55,1.6,-1,j%2?-.22:.22);
    for(let k=0;k<3;k++){
      const y=9+k*1.5;
      ring.beam([P.wheat,P.wood,P.hay][(j+k)%3],[-5,y,-1],[6,y+rng()*3,2],2,1.6,.4);
      ring.beam(P.hay,[0,9,-6],[rng()*17-8,11+rng()*7,3+rng()*6],.87,1.04);
    }
  }
  const board=scene.draw(),ctx=board.getContext('2d');
  ctx.scale(2,2);pixels.fill(0);
  for(let i=0;i<86;i++){
    const x=25+rng()*146,y=rng()*47;
    if(i%9===0)star([x,y],1.4,cream);
    else dot(x,y,.34,i%3?0xffd3a79e:white);
  }
  for(const side of [-1,1]){
    const x=X+side*65;
    for(let j=4;j>=1;j--)dot(x,34,4.4*j,0x17a5d5ff);
    dot(x,34,1.6,cream,3.4);
    for(let i=0;i<16;i++){
      const y=i*2.5;
      leaf([X+side*83,y],[X+side*(78+rng()*15),y+6+rng()*7],2.3);
    }
  }
  for(let x=17;x<179;x+=.5){
    const y=9-.002*(x-X)**2;
    dot(x,y,.6,wood[1]);
    if((x-18)%10===0){
      dot(x,y+1.6,3,0x26abddff);dot(x,y+1.6,1.2,P.amber[6]);dot(x,y+1.3,.65,cream);
    }
  }
  blit(ctx,0,0);
  return board;
}

function egg(b,ink){
  const model={center:[0,0,0],axes:C.sdf.axes([0,1,0]),radii:[18,18,24],color:P.cream,
    curve:0,taper:.19,shine:1.5,value:.33};
  const shell=C.sdf.render([model],{resolution:116,span:58,pivot:.5,elevation:.20,shadow:false});
  const ctx=shell.getContext('2d'),img=ctx.getImageData(0,0,116,116);
  const raw=new Uint32Array(img.data.buffer),spot=makeRng(901+19*(b.breed||0));
  const flecks=Array.from({length:20},()=>[spot()*72-36,spot()*92-46,1+spot()*4]);
  const seam=[];
  for(let x=0;x<116;x++){
    const u=(x-58)/36;
    const cut=round(58-7*u*u+Math.asin(sin(x*.33))*4);
    seam.push(cut);
    for(let y=0;y<116;y++){
      const j=y*116+x;
      if(!raw[j])continue;
      const light=P.cream.indexOf(raw[j]);
      if(light<0)continue;
      const v=y+8*u*u;
      if(abs(v-78)<2.1||abs(v-32)<1.5||flecks.some(([a,d,r])=>abs(x-58-a)+abs(y-58-d)<r)){
        raw[j]=ink[light];
      }
    }
  }
  ctx.putImageData(img,0,0);
  // Inlay the breed emblem in the shell, clear of the split.
  pixels.fill(0);emblem(b.breed||0,ink,29,22.5,6,0);
  ctx.scale(2,2);blit(ctx,0,0);
  const pieces=[0,1].map(i=>{
    const cv=document.createElement('canvas');cv.width=cv.height=116;
    const c=cv.getContext('2d'),image=ctx.getImageData(0,0,116,116),data=new Uint32Array(image.data.buffer);
    for(let j=0;j<data.length;j++)if(data[j]){
      const y=floor(j/116)-seam[j%116];
      if((y>=0)!==!!i)data[j]=0;
      else if(abs(y)<2)data[j]=ink[0];
      else if(abs(y)<4)data[j]=cream;
    }
    c.putImageData(image,0,0);return cv;
  });
  return {shell,pieces,seam};
}
function emblem(k,c,x,y,r,a){
  if(k>5)return motif(k,c,[x,y],r,a);
  if(k===1){
    dot(x,y,r*.58,c[2],r*.74);
    lance([x,y+r*.5],[x+r*.27,y-r*1.4],r*.52,c[4],c[6]);
    lance([x,y+r*.54],[x-r*.1,y-r*.49],r*.26,c[7],cream);
  }else if(k===2)flower(c,x,y,r,a);
  else if(k===3){
    for(let i=0;i<6;i++){
      const u=a+i*PI/3;
      lance([x,y],[x+r*cos(u),y+r*sin(u)],r*.2,c[3],c[6]);
    }
    dot(x,y,r*.21,white);
  }else if(k===4){
    face(c[2],[x+.57*r,y-r],[x-.69*r,y+.13*r],[x+.17*r,y+.13*r]);
    face(c[5],[x-.5*r,y+r],[x+.71*r,y-.21*r],[x-r*.12,y-.21*r]);
  }else if(k===5)feather([x-.56*r,y+.89*r],[x-r*.67,y-r*.19],[x+.7*r,y-r],r*.51,wings[0]);
  else star([x,y],r,P.amber[4]);
}

// Each sequence starts at the break and leaves a small, legible keepsake
// in the final pose. No particles or animation state are kept between seeks.
function reveal(b,c,u){
  const breed=b.breed||0,a=u*tau,open=smooth(u*3),size=open*(1-.55*smooth((u-.69)*3.2));
  if(open<.025)return;
  const pulse=sin(PI*u);
  for(const dir of [-1,1]){
    const point=(dx,y)=>[X+dir*dx,y];
    const sig=(dx,y,r,angle=a)=>emblem(breed,c,...point(dx,y),r*size,angle*dir);
    switch(breed){
      case 1: // Two streams of cinders coil up and away from the shell.
        for(let layer=0;layer<3;layer++)for(let j=0;j<28;j++){
          const t=j/28,dx=19+31*t+5*sin(t*7-a*1.7),y=80-51*t*size;
          const r=(7-5*t)*size*(1-.31*layer);
          const color=c[2+2*layer];
          dot(...point(dx,y),r,color);
          if(j%4===0){
            lance(point(dx,y),point(dx+sin(a*2+j)*10,y-r*3.4),r*.71,color,c[3+2*layer]);
            if(!layer)star(point(dx+10, y-5),2.2*size,c[6]);
          }
        }
        sig(49+5*sin(7-a*1.7),80-54*size,8);
        break;
      case 2: // Buds open in sequence, from the nest rim to the canopy.
        for(let i=0;i<5;i++){
          const t=smooth(u*4-i*.48),dx=27+i*7;
          const start=point(21+i*5,83),tip=point(dx+sin(a+i)*2,83-(9+i*9)*t);
          line(start,tip,P.leaf[2],2);line(start,tip,P.lime[5],.6);
          if(t>.15){
            leaf([tip[0],tip[1]+5],point(dx+9,tip[1]),2.9*t);
            flower(c,...tip,(5+3*size)*t,a*.24+i);
          }
        }
        break;
      case 3: // A staggered fan of growing ice spires.
        for(let i=0;i<6;i++){
          const h=smooth(u*5-.55*i)*(i%2?38:58)*size;
          if(h>1)prism(c,...point(22+i*6,83-i),6,h,dir*(4+i*1.5));
          if(h>9)star(point(26+i*7.5,83-h-i),2+sin(a+i),white);
        }
        break;
      case 4: // A forked bolt jumps from a thunderhead to the broken rim.
        for(let i=0;i<5;i++){
          const pt=point(34+i*6,22+3*cos(i*1.6));
          dot(...pt,8.5*size,P.night[1],6.8*size);
          dot(pt[0],pt[1]-1,7.9*size,P.slate[3+i%2],6*size);
          dot(pt[0]-1,pt[1]-3,5.7*size,P.slate[5],3.6*size);
        }
        for(let j=0;j<2;j++){
          let prev=point(46,26);
          for(let i=1;i<=7;i++){
            const tip=point(46+sin(i*4+2*a+j)*7+(j?1:-1)*i*2,26+i*7.6*size);
            line(prev,tip,c[2],3.5);line(prev,tip,c[5],2.2);line(prev,tip,cream,1);
            prev=tip;
          }
          star(prev,5*size,c[7]);
        }
        break;
      case 5: // A pair of large flame wings unfolds from the nest.
        for(let j=0;j<8;j++){
          const rad=1.36-j*.205-.18*sin(a);
          feather(point(11,69),point(38,64-22*size),point(19+49*cos(rad)*size,66-52*sin(rad)*size),5.9*size,wings[b.plume||0]);
        }
        break;
      case 6: // A procession of wisps rises in two wavering streams.
        for(let j=0;j<5;j++){
          const t=(u*.78+j*.2)%1;
          sig(25+28*t+sin(a+t*8)*6,88-t*73,4+5*sin(PI*t));
        }
        break;
      case 7: // Intermeshing gears and a spring-loaded catch.
        for(let j=0;j<3;j++){
          const dx=27+14*j,y=76-(j%2?33:14)*open-9*sin(a)*pulse;
          line(point(21,80),point(dx,y),P.iron[2],4);
          line(point(21,78),point(dx,y),P.amber[5],1);
          sig(dx,y,j===1?13:10,j===1?a*1.3:-a*1.6);
        }
        break;
      case 8: // Twin curling waves break into foam.
        for(let layer=0;layer<4;layer++)for(let j=0;j<59;j++){
          const t=j/58,dx=24+25*sin(t*3.67-.35)+6*t;
          const y=84-(40*sin(t*2.07)+9*t-13*t**7)*size;
          const r=(12-9*t)*size;
          dot(...point(dx+layer*1.7,y),r*(1-layer*.22),c[1+2*layer]);
          if(layer===3&&j%3===0&&t>.46)dot(...point(dx+5,y+3*sin(j)),size*(1.3+t),cream);
        }
        for(let j=0;j<8;j++)sig(31+j*4+4*cos(j*4+a),75-size*(25+19*sin(j*5+a)),2+j%3);
        break;
      case 9: // Split the light through three orbiting gemstone facets.
        for(let j=0;j<3;j++){
          const dx=42+13*cos(a+j*2.1),y=52+24*sin(a+j*2.1);
          lance(point(10,62),point(dx,y),2.6*size,c[4],c[8]);
          sig(dx,y,9,j+a);star(point(dx-4,y-5),3*size,c[6]);
        }
        break;
      case 10: // Bats scatter across a blood moon.
        if(dir<0){
          dot(98,43,31*size,c[1]);dot(98,42,29*size,c[4]);dot(103,38,25*size,sky[2]);
        }
        for(let j=0;j<4;j++)sig(31+9*j+6*sin(a+j),69-j*14+sin(a*1.7+j*4)*9,9-j*.9,a*2+j);
        break;
      case 11: // Toadstools spring up and puff out drifting spores.
        for(let j=0;j<5;j++){
          const t=cap(u*4-j*.55),r=(9+j%2*4)*t*(1+.2*sin(PI*3*t));
          const x=24+9*j,y=85-7*(j%2);
          sig(x,y-r*.65,r,.12*sin(a+j));
          for(let n=0;n<4;n++)dot(...point(x+6*sin(n+j+a),y-12-(n*9+13)*t),size*(.7+n*.2),n%2?c[6]:cream);
        }
        break;
      case 12:{ // Connect stars across the sky, one segment at a time.
        let prev=point(0,22);
        for(const [j,p] of [[23,16],[37,31],[60,28],[48,49],[59,64],[37,73]].entries()){
          const next=point(...p);
          if(j<open*6){
            line(prev,next,c[5],1);
            sig(...p,5+sin(a+j)*2,.1*a);
          }
          prev=next;
        }
        break;
      }
      case 13: // Two mirror doubles exchange masks before fading.
        for(let j=0;j<3;j++)sig(27+j*11,72-15*j+6*sin(a*2+j),7,a*.3);
        break;
      case 14: // A double comet arcs across the night sky.
        for(let j=12;j>=0;j--){
          const t=cap(u-j*.016),dx=59*sin(PI*t*.89),y=80-60*sin(t*PI*.81);
          if(j===0)sig(dx,y,13,2*a);
          else dot(...point(dx,y),size*(5-j*.32),c[7-floor(j/3)]);
          if(j%3===0)star(point(dx+8+j,y+j),2.7*size,cream);
        }
        break;
      case 15: // The moon crosses a flaring corona behind the chick.
        if(dir<0){
          for(let j=0;j<30;j++){
            const z=j*tau/30+a*.19,R=(j%2?51:44)*size;
            lance([X+21*size*cos(z),51+21*size*sin(z)],[X+R*cos(z),51+R*sin(z)],3*size,c[3],c[6]);
          }
          dot(X,51,36*size,c[4]);dot(X,51,33*size,cream);
          dot(X+20*(1-open)+2,50,31*size,sky[0]);
        }
        sig(40,41+20*sin(a),8);
        break;
      default:star(point(37,54-11*pulse),6*size,cream);
    }
  }
  for(let i=0;i<24;i++){
    const z=i*2.4,dx=cos(z)*(28+31*u),y=57+sin(z)*31-10*u;
    star([X+dx,y],(1.65+sin(a*1.3+i))*size,c[6]);
  }
}

const cards=new WeakMap();
function render(canvas,b,t){
  const key=[b.id,b.breed,b.plume,b.sex,b.color,b.mist,b.comb,b.tail,b.stripe,b.scarf,C.ui.prefs.fastGfx].join('/');
  let card=cards.get(canvas);
  if(!card||card.key!==key){
    const ink=b.breed?palette(b):P.amber;
    card={key,ink,egg:egg(b,ink),poses:new Map()};
    cards.set(canvas,card);
  }
  const {ink,poses,egg:{shell,pieces,seam}}=card;
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  ctx.setTransform(1,0,0,1,0,0);
  ctx.drawImage(stage??=nest(),0,0);
  ctx.scale(2,2);
  const u=cap((t-.40)/.60),p=cap(u*2.4);
  pixels.fill(0);
  dot(X,81,24,0x66211c35,6);
  for(let j=0;j<18;j++){
    const y=88-((j*51+t*42)%76);
    dot(26+(j*47)%146+2*cos(j+t*8),y,.4+.3*sin(t*8+j),cream);
  }
  if(t<.40){
    const beat=sin(t*PI*16),lean=.08*beat*(1+t*3);
    const jump=abs(beat)*t*11;
    for(let k=0;k<8;k++)star([X+35*cos(k*.785+t),56+25*sin(k*.785+t)],t*6,ink[6]);
    blit(ctx,0,0);
    ctx.save();ctx.translate(X,81-jump);ctx.rotate(lean);ctx.drawImage(shell,-29,-52,58,58);
    if(t>.17){
      pixels.fill(0);
      for(let x=24;x<min(94,24+390*(t-.17));x++){
        const y=seam[x]/2;
        dot(x/2,y,1,ink[0]);dot(x/2,y,.46,cream);
        if(x%21===0)line([x/2,y],[x/2-2,y-4],ink[1],.8);
      }
      blit(ctx,-29,-52);
    }
    ctx.restore();
  }else{
    reveal(b,ink,u);
    for(let j=0;j<13;j++){
      const h=sin(PI*p),x=X+cos(j*4.7)*(19+p*49),y=55+27*p-h*(12+j%4*11),r=(1-p)*3;
      if(r>.2)lance([x-r,y-r],[x+r,y+r],r,P.cream[5],white);
    }
    blit(ctx,0,0);
    // The broken cap tumbles clear. The base settles back into the straw.
    for(const j of [0,1]){
      const travel=cap(u*1.96);
      ctx.save();
      ctx.translate(j?98:98+56*travel,j?58+13*p:59+27*travel-37*sin(PI*travel));
      ctx.rotate(j?-.17*p:travel*4.64);
      ctx.globalAlpha=1-smooth((travel-.64)/.36);
      ctx.drawImage(pieces[j],-29,-29,58,58);
      ctx.restore();
    }
    const phase=min(12,floor(u*13)),e=phase/12;
    if(!poses.has(phase)){
      const action=phase<7?'emote':'idle';
      poses.set(phase,C.sprite(b,{action,frame:phase%7,frames:8,resolution:160,span:111,pivot:.81,
        yaw:.5-.28*sin(e*tau),elevation:.33,shadow:false,scarf:false}));
    }
    const sp=poses.get(phase);
    const foot=Y+58*(1-smooth(u*7))-sin(PI*p)*10;
    if(b.breed===13){
      for(const sign of [-1,1]){
        ctx.save();ctx.translate(X+sign*(29+20*sin(PI*u)),foot-8);
        ctx.globalAlpha=.58*sin(PI*u);ctx.scale(-sign,1);
        ctx.drawImage(sp,-23,-37,46,46);ctx.restore();
      }
    }
    ctx.save();ctx.beginPath();ctx.rect(0,0,196,86);ctx.clip();
    ctx.drawImage(sp,X-40,round((foot-64.8)*2)/2,80,80);ctx.restore();
  }
  ctx.resetTransform();
}
C.hatchArt={render,duration:2000};
})();
