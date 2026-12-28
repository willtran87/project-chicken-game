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

const duration=2400,snap=n=>round(n*D)/D;
const ease=(t,a,b)=>smooth((t-a)/(b-a));
const pulse=(t,c,r)=>smooth(1-abs(t-c)/r);
const rgba=(c,a)=>((round(cap(a)*255)<<24)|(c&0xffffff))>>>0;
const glint=(x,y,w,c)=>star([x,y],w,c);
const sides=[-1,1];
const sky=ramp('0a102a 0d1636 101e44 132459 1c326f 28468b 385ba0 5669af 8474ba b07dc0 ee91ad');
const wood=ramp('110e21 191023 211329 301831 482439 5e2d38 84403c b86142 f69256');
// A screen-blended, stepped pixel light. The shape is baked at native
// resolution. Only the intensity changes when a lantern or the shell flares.
function lamp(x,y,rx,ry,color,amount=1){
  for(let k=34;k>0;k--){
    const t=k/34;
    dot(x,y,rx*t,rgba(color,amount*(1-t*.95)**2),ry*t);
  }
}
function flush(ctx,blend='source-over',alpha=1){
  ctx.globalCompositeOperation=blend;
  blit(ctx,0,0,alpha);
  pixels.fill(0);
  ctx.globalCompositeOperation='source-over';
}
function valley(){
  const rng=makeRng(23909),dusk=ramp('161537 1e204b 2b3270 414794 5757af 9269b5 b881bf');
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const haze=sin(.042*x+.12*y)*1.9+sin(.09*x-.2*y)*.8;
    const level=floor((y+6+haze+hash(x,y)*2)/9.8);
    pixels[y*W+x]=sky[min(level,10)];
  }
  for(let k=0;k<245;k++){
    const x=20+rng()*158,y=rng()*42;
    if(k%23===0)glint(x,y,1.1+rng(),sky[8]);
    else dot(x,y,.32,k%3===0?sky[8]:sky[6]);
  }
  for(let j=0;j<22;j++){
    const x=rng()*194,y=27+rng()*21,w=rng()*17;
    for(let h=0;h<5;h++)dot(x+sin(8*h)*w*.61,y-h*.53,w*(1-h*.16),dusk[4+(h>2)],.7);
  }
  for(let j=0;j<3;j++){
    for(let x=0;x<W;x++){
      const y=38+j*6+sin(.065*x+j)*3+sin(.021*x-j)*4+sin(x*.21)*.7;
      line([x/2,y],[x/2,65],dusk[3-j]);
      if(j&&rng()<.22){
        const h=1+rng()*6;
        face(dusk[3-j],[x/2-1.8,y+1],[x/2,y-h],[x/2+1.8,y+1]);
      }
    }
  }
  for(let j=0;j<42;j++){
    const x=22+rng()*152,y=46+rng()*6;
    dot(x,y,.65,P.amber[5],.39);
    if(j%3===0)dot(x+1.6,y,.46,cream,.37);
  }
  const backdrop=pixels.slice();pixels.fill(0);
  return (x,y)=>backdrop[round(y*D)*W+round(x*D)];
}
let stage;
function nest(){
  const rng=makeRng(42398);
  const scene=world(W/D,H/D,{scale:D,elevation:.35,fineShadow:true,
    sky:valley()});
  const s=scene.at(X,91);
  // Heavy timbers around a window, boards under the straw and a woven rim.
  for(let j=0;j<8;j++){
    const z=23*j-87;
    s.box(wood,0,-3,z,204,6,22.8,.75,0,0,0,-.8);
    for(let i=0;i<15;i++)s.box(wood,rng()*194-97,.08,z-9+rng()*18,2+rng()*18,.18,.55,.1,0,0,0,rng()*2-1);
  }
  s.box(wood,0,1,-92,204,6,13);
  for(const side of [-1,1]){
    const x=side*86;
    s.box(wood,x,28,-77,24,94,21,1);
    s.beam(wood,[x,26,-69],[side*47,68,-69],7,11);
    s.box(wood,x-side*10,32,-65,2,76,3);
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
  const board=scene.draw({readable:true}),ctx=board.getContext('2d');
  if(!ctx)return board;
  ctx.scale(2,2);pixels.fill(0);

  // Garland, copper chain and ivy are held in silhouette against the sky.
  for(const side of sides){
    const p=(x,y)=>[X+x*side,y];
    for(let j=0;j<3;j++){
      const len=27+12*j;
      for(let i=0;i<len;i+=2){
        const x=77+5*j+2*sin(.22*i+j);
        line(p(x,i),p(x+.4,i+2),P.night[0],1.4);
        const r=sin(i*4+j)*4.5;
        lance(p(x,i),p(x+r*2,i+6),2.3,P.night[0],P.pine[1+(i%8<4)]);
        if(i%8===0)dot(...p(x+1,i+5),.95,P.amber[3]);
      }
    }
    for(let i=0;i<27;i+=2)dot(...p(65,i),.76,P.iron[1],1);
    lamp(98+65*side,34,14,18,P.amber[4],.6);
    dot(...p(65,34),2.1,P.amber[6],4);
    lance(p(65,38),p(65.8,29),1.9,cream,white);
    for(let i=0;i<74;i++){
      const x=49+rng()*54,y=107+rng()*10;
      lance(p(x,y),p(x+9*rng(),y-3-rng()*10),.4+rng()*.68,wood[2],wood[5]);
    }
  }
  for(let x=12;x<184;x+=.5){
    const y=6-.0024*(x-X)**2;
    dot(x,y,.65,wood[1]);
    if((x-18)%10===0){
      dot(x,y+1,1.4,wood[0]);dot(x,y+2.5,1.34,P.amber[5]);dot(x-.28,y+2.2,.8,cream);
    }
  }
  // Overlapping strokes of straw give the bowl an uneven lip and a hollow.
  for(let j=0;j<440;j++){
    const a=rng()*tau,r=11+25*rng();
    const x=X+r*cos(a),y=80+.34*r*sin(a);
    const v=min(7,floor(rng()*4+r/10));
    line([x,y],[x-5*sin(a),y+2*cos(a)],P.hay[v],.6);
  }
  flush(ctx);
  // Grade the static stage once. Dark corners protect the silhouettes.
  const img=ctx.getImageData(0,0,W,H),rgb=img.data;
  for(let i=0;i<W*H;i++){
    const x=abs(i%W/D-X),y=floor(i/W)/D;
    const d=.17+.36*ease(x,43,99)+.24*ease(y,87,112);
    rgb[i*4]*=1-d;rgb[i*4+1]*=1-d;rgb[i*4+2]=rgb[i*4+2]*(1-d*.8)+9;
  }
  ctx.putImageData(img,0,0);
  for(const side of sides){
    lamp(X+side*65,34,24,28,P.amber[4],.63);
    lamp(X+side*65,68,23,7,P.tile[5],.24);
  }
  for(let x=48;x<155;x+=10)lamp(x,8-.0024*(x-X)**2,5,6,P.amber[6],.36);
  flush(ctx,'screen');
  return board;
}

function egg(b,ink){
  const model={center:[0,0,0],axes:C.sdf.axes([0,1,0]),radii:[20,20,26],color:P.cream,
    curve:0,taper:.19,shine:1.5,value:.33};
  const shell=C.sdf.render([model],{resolution:116,span:58,pivot:.5,elevation:.20,shadow:false,readable:true});
  const ctx=shell.getContext('2d'),img=ctx.getImageData(0,0,116,116);
  const raw=new Uint32Array(img.data.buffer),spot=makeRng(901+19*(b.breed||0));
  const flecks=Array.from({length:20},()=>[spot()*72-36,spot()*92-46,1+spot()*4]);
  const seam=[];
  for(let x=0;x<116;x++){
    const u=(x-58)/40;
    const cut=round(61-8*u*u+Math.asin(sin(x*.29))*3.8+2*cos(x*.37));
    seam.push(cut);
    for(let y=0;y<116;y++){
      const j=y*116+x;
      if(!raw[j])continue;
      const light=P.cream.indexOf(raw[j]);
      if(light<0)continue;
      const v=y+8*u*u;
      if(abs(v-81)<2.1||abs(v-28)<1.3||flecks.some(([a,d,r])=>abs(x-58-a)+abs(y-58-d)<r)){
        raw[j]=ink[light];
      }else if(abs(v-87)<1||abs(v-24)<1||abs(v-72-3*cos(x*.34))<1.4)raw[j]=P.amber[light];
      else if(v>86)raw[j]=ink[max(0,light-1)];
    }
  }
  ctx.putImageData(img,0,0);
  // Inlay the breed emblem in the shell, clear of the split.
  pixels.fill(0);
  for(let j=0;j<2;j++){
    const c=j?ink[4]:P.amber[3];
    for(let k=0;k<10;k++){
      const x=13.5+3.44*k,y=16-3*((x-29)/18)**2;
      dot(x,y,1,c,1.3);
    }
    dot(29,21.5,9-j,c);
  }
  dot(29,21.5,7.3,P.cream[8]);
  emblem(b.breed||0,ink,29,21.5,6.7,0);
  ctx.scale(2,2);blit(ctx,0,0);
  const pieces=[0,1,2,3].map(i=>{
    const cv=document.createElement('canvas');cv.width=cv.height=116;
    const c=cv.getContext('2d'),image=ctx.getImageData(0,0,116,116),data=new Uint32Array(image.data.buffer);
    for(let j=0;j<data.length;j++)if(data[j]){
      const y=floor(j/116)-seam[j%116];
      const cut=j%116-58-round(4*sin(y*.41)+y*.12);
      if((y>=0)!==!!(i&2)||(cut>0)!==!!(i&1))data[j]=0;
      else if(abs(y)<1||abs(cut)<1)data[j]=ink[0];
      else if(abs(y)<3||abs(cut)<3)data[j]=cream;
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


// First beak opening (seconds), length, optional answer and the pose
// of the body in the air. Cues share the clock of signature-audio.js.
//                        voice       answer   flight  apex  yaw   cock
const beats=[
  [1.45,.17,1.67,.46, 9, .33, .13], [1.46,.24,0,   .61,12, .76,-.16],
  [1.45,.16,1.64,.52, 7,-.46, .22], [1.44,.22,0,   .46,10, .26,-.18],
  [1.32,.16,1.52,.44,11,-.75,-.12], [1.48,.29,0,   .75,13, .35, .10],
  [1.09,.23,0,   .93,12,-.52, .23], [1.54,.09,0,   .46,10, .68,-.23],
  [1.49,.18,0,   .58, 8,-.65, .16], [1.28,.22,0,   .62, 9, .59, .12],
  [1.08,.10,1.44,.70,12,-.78,-.18], [1.47,.25,0,   .43, 6, .12, .21],
  [1.41,.27,0,   .69,11, .47,-.12], [1.25,.12,1.39,.51, 9,-.61, .26],
  [1.53,.24,0,   .73,12, .85,-.11], [1.53,.26,0,   .79,12,-.35, .18]
];
function poseAt(k,s){
  const idx=k>=0&&k<beats.length?k:0;
  const [call,len,answer,flight,high,turn,tilt]=beats[idx];
  const delayed=k===7?.092:k===15?.046:0;
  const t=s-.8-delayed,air=cap(t/flight),land=t-flight;
  const arc=4*air*(1-air),unfurl=ease(t,-.02,.22),peek=1-unfurl;
  const peep=max(pulse(s,call+len*.44,len*.6),answer?pulse(s,answer+.068,.079):0);
  // A light second hop for the rounder birds. The feet plant before
  // the body settles, then the head follows a few frames later.
  const spring=[2,7,8,11,13].includes(k),hop=spring?pulse(land,.22,.115):0;
  const hit=pulse(land,.047,.104)+.36*pulse(land,spring?.36:.23,.073);
  const dip=pulse(land,.09,.126),settle=ease(land,.08,.5);
  const curious=ease(s,1.72,1.94)-.74*ease(s,2.04,2.36);
  const flying=[1,5,6,10,14,15].includes(k);
  const hover=k===6?4*sin(air*PI*2)*arc:0;
  const lift=high*arc+hop*(k===11?6:3)+hover;
  const beat=sin((air*(flying?2.2:1.3)-.12)*tau);
  const sweep=(1-ease(land,-.05,.20))*ease(t,0,.11);
  const rise=ease(t,-.03,.22);
  const yaw=turn*(1-settle)+(.42+.1*cos(k))*settle;
  const eyeShut=t<.09||land>-.018&&land<.084||s>1.84&&s<1.916;
  const motion={
    rise:-6*hit-4*peek+1.3*peep+.73*sin(s*9),
    feet:8*arc+4*hop+5*peek,
    spread:.08+sweep*(flying?.81:.61)*(1+.48*beat)+.17*peep+.22*hop,
    bank:turn*arc*.17,
    pitch:peek*.23+hit*.16-.095*arc+.09*sin(air*tau)*arc,
    dip:peek*.38+dip*.26-.19*peep+.12*curious,
    look:-turn*.42*arc-.34*turn*ease(land,-.03,.13)*(1-settle)-curious*.41+.064*sin(s*7),
    tilt:tilt*(.75*arc+curious)+.065*peep,
    tuck:10*peek+4*dip-1.5*peep,
    gape:5.3*peep+1.2*arc
  };
  return {motion,yaw,eyeShut,arc,lift,hit,land,
    x:snap(X+(k===13?12:k===6?9:6)*turn*sin(air*tau)*arc),
    y:snap(Y-3*(1-rise)-lift),rise};
}
function hatchling(card,b,s){
  // Ray march a new 3D pose at 30 fps and cache only the current chick.
  const frame=round((s-.8)*30);
  if(!card.poses.has(frame)){
    const at=.8+frame/30,pose=poseAt(b.breed||0,at);
    const sprite=C.sprite(b,{action:'hatch',frame,frames:29,resolution:184,
      span:121+44*(1-pose.rise),pivot:.835,yaw:pose.yaw,elevation:.265,
      backlight:{color:card.ink[5],power:.27+.64*(1-ease(at,1.21,1.92))},
      expression:pose.eyeShut?'happy':'',shadow:false,scarf:false,motion:pose.motion});
    card.poses.set(frame,{...pose,sprite});
  }
  return card.poses.get(frame);
}
// The first three taps at 61, 328 and 577 ms have different weights.
// Anticipation starts before the split and belongs to the egg itself.
function omen(ctx,b,c,s){
  const k=b.breed||0,q=ease(s,.05,.76);
  if(!q)return;
  const turns=s*tau*.51;
  for(const d of sides){
    const x=X+d*(20+q*6),v=sin(turns+d)*3;
    switch(k){
      case 1:firelight(C.effectArt.flames[(b.plume||0)&3],x,80,q*.41,d,s);break;
      case 2:case 11:{
        const bud=[x,81-14*q];
        leaf([X+d*17,81],[x+d*q*5,80-10*q],q*3);
        line([X+d*17,81],bud,P.lime[4],1.7*q);
        if(k===2)flower(c,...bud,6*q,turns*.2);
        else motif(k,c,bud,6*q);break;
      }
      case 3:
        for(let j=0;j<3;j++)prism(c,x+d*j*4,81-j,3.6*q,(12+5*cos(j*4))*q,d*q*(4+j));
        break;
      case 4:{
        const a=[x+d*v,39+v],m=[x-d*4,50-v],n=[x+d*7,48+v],z=[x,72+v];
        for(const col of [c[1],cream])for(const [p,l] of [[a,m],[m,n],[n,z]])line(p,l,col,(col===cream?1:3)*q);
        break;
      }
      case 5:
        for(let j=0;j<4;j++)feather([X+d*11,73],[x,70-v],[x+q*d*(11-j*3),70-q*(8+j*6)],q*3,wings[(b.plume||0)&3]);break;
      case 7:motif(7,c,[x,62+v],q*8,d*turns);break;
      case 10:case 15:
        if(d<0){
          const r=31*q;
          dot(X+7,52,r,c[5]);dot(X+4,53,r*.91,sky[0]);
        }break;
      case 13:motif(13,c,[x,52+v*2],q*7);break;
      default:
        for(let i=0;i<3;i++){
          const u=(s+i*.33)%1,z=sin(PI*u)*q;
          if(z<.06)continue;
          const p=[x+d*5*cos(u*7+d),79-u*52];
          if(k)motif(k,c,p,z*(i===0?6:4),d*turns);
          else glint(...p,z*3,P.amber[5]);
        }
    }
  }
  flush(ctx,'source-over',.86*q);
}
function tapping(ctx,card,s){
  const {ink:c,egg:{shell,seam}}=card;
  const tap=(at,strength)=>strength*pulse(s,at+.047,.061);
  const strike=tap(.061,.45)-tap(.328,.76)+tap(.577,1);
  const lean=.19*strike-.05*pulse(s,.24,.07)+.075*pulse(s,.50,.09)-.09*pulse(s,.72,.065);
  const lift=abs(strike)*3.5+ease(s,.68,.80)*2;
  const crack=ease(s,.33,.5)*.46+ease(s,.57,.69)*.54;
  ctx.save();ctx.translate(X,Y-lift);ctx.rotate(lean);
  ctx.drawImage(shell,-29,-55,58,58);
  if(crack){
    // Break outwards from the first peck. Hairline branches run toward
    // the crown and the heel on the third knock.
    const glow=ease(s,.59,.8);
    for(let l=0;l<3;l++){
      const color=[c[0],c[4],glow>.21?white:cream][l],w=[1.75,1.1,.52][l];
      const left=round(57-37*crack),right=round(57+40*crack);
      for(let x=left;x<=right;x++){
        line([x/2,seam[x]/2],[(x+1)/2,seam[x+1]/2],color,w);
        if(x===36||x===73||x===87){
          const sign=x===73?-1:1;
          line([x/2,seam[x]/2],[x/2+2,30+sign*5],color,w*.65);
          line([x/2+2,30+sign*5],[x/2-1,30+sign*9],color,w*.6);
        }
      }
      for(let i=-31*glow;i<36*glow;i+=1){
        const x=58+round(4*sin(i*.41)+i*.12);
        dot(x/2,(i+seam[x])/2,w*.42,color);
      }
    }
    blit(ctx,-29,-55);pixels.fill(0);
    lamp(0,-25,23,15,c[5],.42*crack+.58*glow);
    flush(ctx,'screen');
  }
  ctx.restore();
}
function fragments(ctx,card,s,front){
  const t=s-.8;
  for(let j=front?2:0;j<(front?4:2);j++){
    const side=j%2?1:-1,u=t/[.54,.635,.34,.41][j],flight=cap(u);
    const bounce=max(0,min(1,(u-1)*3.9)),turn=flight+.095*bounce;
    const x=X+side*(8+[39,37,17,15][j]*(1-(1-flight)**1.32)+bounce*4);
    const base=front?63:41,end=[79,82,87,88][j];
    const arc=4*flight*(1-flight);
    const y=base+(end-base)*flight-arc*[29,34,7,10][j]-[3,4,1.9,2.5][j]*sin(PI*bounce);
    const spin=side*turn*(front?1.17:4.43);
    const scale=1-.51*ease(flight,.06,.77);
    ctx.save();ctx.translate(snap(x),snap(y));
    ctx.fillStyle='rgba(19,11,34,.48)';
    if(u>.77)ctx.fillRect(-6,end-y+5,12,1.5);
    ctx.globalAlpha=1-.43*ease(u,.32,.86);
    ctx.rotate(spin);ctx.scale(scale,scale);
    ctx.drawImage(card.egg.pieces[j],-29-8*side,front?-39:-17,58,58);
    ctx.restore();
  }
  // Different depths, spin rates, impacts and one small rebound per chip.
  for(let j=front?0:1;j<34;j+=2){
    const h=hash(j,41),a=hash(j,99),u=t/(.35+.44*a),v=cap(u),q=cap((u-1)*4);
    const x=X+(j%4<2?-1:1)*(6+h*10+v*(12+58*h)+q*4);
    const y=54+(front?36:22)*v-4*v*(1-v)*(10+a*33)-4*q*(1-q)*5;
    const r=(.55+1.85*hash(17,j))*(1-.52*v),w=(8+j%8)*v+q+j;
    const p=[x-r*sin(w),y+r*cos(w)],b=[x+r*sin(w),y-r*cos(w)];
    lance(p,b,r*(.15+abs(cos(w*.67))),P.cream[3],j%4?cream:card.ink[5]);
  }
  flush(ctx);
}

// Projected ellipses and tapered paths can be drawn in two passes. The
// near half crosses in front of the chick, the far half passes behind it.
function thread(at,n,color,width=1){
  let a=at(0);
  for(let i=1;i<=n;i++){
    const b=at(i/n);
    if(a&&b)line(a,b,color,width);
    a=b;
  }
}
function ring(x,y,r,h,c,width=.5){
  thread(u=>[x+r*cos(u*tau),y+h*sin(u*tau)],max(28,round(r*3)),c,width);
}
function ribbon(point,radius,colors,count=36){
  for(let k=0;k<colors.length;k++)for(let j=0;j<=count;j++){
    const u=j/count,p=point(u),r=radius(u)*(1-k/colors.length);
    if(p&&r>.22)dot(p[0],p[1]-k*r*.14,r,colors[k]);
  }
}
function glow(ctx,x,y,r,color,brightness=.6){
  flush(ctx);lamp(x,y,r,r,color,brightness);flush(ctx,'screen');
}

function firelight(c,x,y,h,d,t){
  // Sample a warped, rising flame field. Tongues share a single body,
  // and cool as they peel away from the lighter core.
  const high=round(54*h),half=round(25*h);
  if(high<2)return;
  for(let j=0;j<=high*2;j++){
    const v=j/(high*2),z=v*9-t*12;
    const bend=d*(v*.64+.21*sin(z)+.17*sin(z*1.45+d)*v);
    for(let i=-2*half;i<2*half;i++){
      const u=i/(25.2*h)-bend;
      const licks=.18*sin(9*u+z*.63)+.11*cos(14*u-z*.57)+.08*sin(z*1.63+u*19);
      const heat=1.18-abs(u)*.87-v*1.28+licks*(.57+v)-.06*cos(z*3-u*14);
      if(heat<=0||v<.09*u*u+.021*sin(6*u+t*4))continue;
      const py=round(y*2)-j,px=round(x*2)+i;
      if(px>=0&&px<W&&py>=0&&py<H)pixels[py*W+px]=c[min(7,floor(heat*7))];
    }
  }
}
function flare({b,t,ctx},front){
  const c=C.effectArt.flames[(b.plume||0)&3];
  for(const d of sides){
    const v=t-(d===1?.11:0),grow=ease(v,0,.33);
    if(!front){
      const h=grow*(1-.64*ease(v,.47,1.35)),x=X+d*(32+4*h);
      firelight(c,x,81,h,d,t);
      for(let j=0;j<15;j++){
        const u=(t*1.4+hash(j,d))%1,r=h*sin(u*PI),px=x+d*(u*18+7*sin(j*13+u*6)),py=79-u*(34+h*39);
        lance([px,py],[px+4*r*sin(j+u*4),py-9*r],1.87*r,c[2],c[5]);
      }
      glow(ctx,x,75-13*h,29,c[2],.78*h);
    }else{
      const wave=ease(v,.07,.64),fade=1-ease(v,.55,1.15);
      const path=u=>{
        const a=PI*(wave-.45+u*.45);
        return [X+d*43*cos(a),78+10*sin(a)-11*(1-u)**2];
      };
      if(wave*fade>.02)ribbon(path,u=>wave*fade*(.35+3*sin(u*PI)),[c[1],c[3],c[5],cream],72);
    }
  }
}
function garden({c,t},front){
  for(const d of sides)for(let j=0;j<3;j++){
    if((j===2)!==front)continue;
    const off=(d>0?.095:0)+.18*j,grow=ease(t,off,off+.38);
    const h=[48,32,14][j]+d*5,w=[54,38,32][j];
    const dest=u=>[X+d*(18+u*(w-18)+7*sin(u*5.2+j)*u+3*sin(t*4+d)*u),82+(front?9:0)-u*h];
    if(!grow)continue;
    thread(u=>dest(u*grow),32,P.pine[0],3);
    thread(u=>dest(u*grow),32,P.leaf[4],1.8);
    thread(u=>dest(u*grow),32,P.lime[5],.75);
    for(let i=1;i<=5;i++){
      const a=i*.16,p=dest(a),v=cap((grow-a)*6),sign=i%2?d:-d;
      if(v)leaf(p,[p[0]+sign*v*11,p[1]-v*(3+3*sin(i+t*4))],3.1*v);
      if(v&&i===3)flower(c,p[0]+sign*v*7,p[1]-2,4.7*v,i+t*.2);
    }
    const bud=ease(t,off+.21,off+.45)+.18*pulse(t,off+.45,.12);
    flower(c,...dest(grow),(10-j*1.5)*bud,d*.17*sin(t*4+j));
  }
}
function glacier({c,t},front){
  const spikes=[[-37,54,-12],[31,33,7],[42,60,13],[-49,32,-15],[-25,25,-8],[48,21,16],[-32,16,-10],[26,12,9]];
  for(const [j,[x,h,z]] of spikes.entries()){
    if((j>5)!==front)continue;
    const v=t-.069*j,q=ease(v,0,.24);
    if(!q)continue;
    const y=front?91:79-4*cos(j),r=q*(1-.47*ease(v,.63,1.33));
    prism(c,X+x,y,(j>5?5:9)*r,h*r,z*r);
    if(!front)prism(c,X+x-5,y,3*r,h*.56*r,(z-4)*r);
    glint(X+x+z*r,y-h*r,5*pulse(v,.24,.18)+1.8*pulse(v,.86,.26),c[5]);
  }
}
function tempest({c,t,ctx},front){
  if(front)return;
  // The branch paths stay fixed while the strike races along them.
  for(const [i,[x,sign]] of [[36,-1],[151,1],[134,1],[60,-1]].entries()){
    const u=t-i*.077,rise=ease(u,-.02,.11);
    const power=rise*(1-ease(u,.19,.52));
    if(!power)continue;
    const at=q=>{
      const v=q*9,n=floor(v),j=hash(n,i)*2-1,k=hash(n+1,i)*2-1;
      return [x-sign*q*19+(j+(k-j)*(v-n))*10,2+78*q];
    };
    for(const [size,col] of [[4,c[0]],[2.3,c[3]],[.92,white]]){
      thread(v=>at(v*rise),32,col,size*(.36+power*.64));
      for(let a=1;a<5;a++){
        const [x0,y0]=at(a/7);
        if(rise<a/7)continue;
        thread(v=>[x0+sign*v*(a%2?18:-13)+sin(v*11)*3,y0+v*17],6,col,max(.5,size*.39));
      }
    }
    flush(ctx,'source-over',power);
    lamp(...at(rise),21,18,c[4],power*.8);flush(ctx,'screen');
  }
  // Last static charge discharges into the straw.
  for(const d of sides){
    const at=u=>[X+d*(22+32*u+sin(u*19+t*5)*3),78-17*sin(u*PI)+7*cos(u*24+t*8)];
    thread(at,17,c[2],1.6);thread(at,17,cream,.6);
  }
  flush(ctx,'source-over',ease(t,.15,.36)*(1-.7*ease(t,.81,1.49)));
}
function flight({b,k,t,pose,ctx},front){
  const eclipse=k===15;
  const a=t-(eclipse?.20:0),c=eclipse?[P.night[0],P.night[2],P.night[4],...palette(b).slice(4,7)]:wings[(b.plume||0)&3];
  if(!front){
    for(const d of sides){
      const fan=ease(a,-.04,.31)*(1-.52*ease(a,.75,1.4));
      const root=[pose.x+d*8,pose.y-19];
      for(let j=0;j<11;j++){
        const u=j/10,delay=.12*u,swivel=sin(9*(a-delay))*4;
        const wing=ease(a,.015+delay,.29+delay)*fan;
        const tip=[pose.x+d*(16+wing*(57-25*u*u)),root[1]+wing*(20-60*u+swivel)];
        feather(root,[X+d*(23+20*wing),root[1]-(9+u*24+swivel)*wing],tip,wing*(6.5-u),c);
        if(wing>.74&&j%3===2)glint(...tip,3*pulse(a,.4+.036*j,.16),c[3]);
      }
      glow(ctx,X+d*37,50,26,c[3],.35*fan);
    }
  }else{
    for(let j=0;j<7;j++){
      const u=cap((a-.15-j*.074)/.99),d=j%2?-1:1,x=X+d*(29+18*u+6*sin(PI*4*u+j)),y=46+45*u-22*sin(PI*u);
      const r=sin(u*PI);
      if(r>.04)feather([x,y],[x+d*(6-10*u),y-7],[x+sin(j+5*u)*13,y-9],2.65*r,c);
    }
  }
}
function spirits({c,t,ctx},front){
  const grow=ease(t,0,.47);
  for(let i=0;i<4;i++){
    const angle=t*3.1+i*PI*.5;
    if((sin(angle)>.54)!==front)continue;
    const at=v=>{
      const a=angle-v*.87;
      return [X+(29+28*grow)*cos(a),53+29*sin(a)-10*grow*cos(t*2+i)+6*sin(6*v+t*7+i)*v];
    };
    const r=(6+2*sin(angle))*grow;
    if(r<1)continue;
    ribbon(v=>at(1-v),v=>r*v*.79,[c[2],c[4],c[6]]);
    const [x,y]=at(0);motif(6,c,[x,y],r,angle*3);
    glow(ctx,x,y,18,c[5],.58);
  }
}
function clockwork({c,t,pose},front){
  const u=ease(t,0,.34),s=1-.2*ease(t,.86,1.52);
  if(!front&&u>.1){
    const y=51,r=39*u*s;
    for(const [dr,w,col] of [[2,3,c[0]],[3,.64,c[6]],[0,1,c[4]],[-4,.6,c[4]]])ring(X,y,r+dr,r+dr,col,w);
    const tick=floor(t*10)+ease(t*10%1,0,.4);
    for(let j=0;j<60;j++){
      const a=j*PI/30+.018*tick,at=v=>[X+(r-v)*cos(a),y+(r-v)*sin(a)];
      line(at(.5),at(j%5?2:6),j%5?c[4]:c[7],j%5?.5:1.5);
      if(j%5===0)dot(...at(-2),1.3,c[8]);
    }
    const a=tick*.4;
    lance([X,y],[X+r*sin(a),y-r*cos(a)],3,c[3],c[7]);
  }
  for(const [i,[x,y,r]] of [[-46,47,15],[42,36,11],[48,65,16],[-33,70,10],[-28,82,8],[34,82,6]].entries()){
    if((i>=4)!==front)continue;
    const v=t-i*.065,q=ease(v,0,.24);
    if(q>0)motif(7,c,[X+x*q,y+9*sin(PI*q)+3*pose.hit],r*q*s,(i%2?-1:1)*(t+ease(v,.1,.38)*2));
  }
}

function tide({c,t,ctx},front){
  if(front){
    for(let i=0;i<3;i++){
      const a=cap((t-i*.21)/.89);
      if(!a||a===1)continue;
      const r=8+40*a;
      thread(u=>[X+r*cos(PI*u),80+r*.29*sin(PI*u)],65,c[6],1.25);
      flush(ctx,'source-over',sin(PI*a)*.81);
    }
    return;
  }

  // A swell breaks inwards. The strip under the foamy edge thickens
  // near its base and tapers to a hook of spray.
  for(const d of sides){
    const u=t-(d===1?.14:0),q=ease(u,-.01,.43),s=q*(1-.82*ease(u,.56,1.29));
    if(s<.01)continue;
    const curl=ease(u,.11,.61),h=(43-d*6)*s;
    const path=(v,w)=>{
      const theta=v*(3.56+curl*1.24)-1.75;
      const width=(1-v)**1.35*(9+w*17*sqrt(s)*sin(PI*min(1,v*1.9))**.55);
      const x=38+sqrt(s)*((20-8*v)*cos(theta)-width+sin(6*u+v*5)*1.4);
      const y=81-h*(.53+.49*sin(theta))+(w*4-2)*(1-v)*sin(v*PI);
      return [X+d*x,y];
    };
    for(let j=0;j<6;j++){
      const z=j/5;
      let p,q;
      for(let i=0;i<=63;i++){
        const f=i/63,a=path(f,z),b=path(f,z-1.7);
        if(i)face(c[2+floor(j*.52)],p,a,b,q);
        p=a;q=b;
      }
    }
    // The edge farthest from the nest crests first.
    for(let j=0;j<6;j++)thread(v=>path(.01+.94*v,-1.66+j*.48),54,c[j%2?6:3],.8);
    for(let i=0;i<40;i++){
      const v=.47+.53*i/39,[x,y]=path(v,0),r=(1.5+2.6*hash(i,3))*sqrt(s);
      const dx=d*(1.5*sin(i*73+7*u)),dy=-1+cos(6*u+i)*2;
      dot(x+dx,y+dy,r+.75,c[6]);dot(x+dx,y+dy-.86,r,white);
    }
    glow(ctx,X+d*44,80-h,19,c[5],s*.54);
  }
}
function refraction({c,t,ctx},front){
  const size=ease(t,.025,.39),a=t*1.73,fade=1-.23*ease(t,.68,1.43);
  const at=v=>[X+size*57*cos(v),55+size*35*sin(v)+5*cos(3*v+t)];
  if(!front){
    for(let j=0;j<8;j++){
      const from=at(a+j*PI/4),to=at(a+(j+3)*PI/4);
      line(from,to,c[5],.55);
      if(j%3===0)lance(from,to,2.2*size,c[3],c[6]);
    }
    flush(ctx,'screen',.61*size*fade);
  }
  for(let j=0;j<8;j++){
    const v=a+j*PI/4;
    if((sin(v)>.49)!==front)continue;
    const [x,y]=at(v);
    // Foreshorten the near gems as they pass below the toes.
    const r=(8+3*cos(j*3))*(1-.54*max(0,sin(v))**6)*size*fade;
    if(r<.4)continue;
    motif(9,c,[x,y],r,v+t*4);glint(x-r*.41,y-r*.52,r*.5*pulse(t,.3+j*.13,.18),c[6]);
    if(r>5)lamp(x-r*.46,y-r*.24,2,1,white,.5);
  }
}
function nightFlight({c,t,ctx},front){
  if(!front){
    const q=ease(t,.01,.41),x=130-5*t,y=68-34*q-4*t,r=q*24;
    if(r>1){
      glow(ctx,x,y,r*1.78,c[3],.67);
      dot(x,y,r,c[1]);dot(x,y,r-1,c[3]);
      dot(x-1,y-2,r-2.5,c[4]);
      for(let j=0;j<22;j++){
        const u=j*2.4,w=hash(j,1)*r*.8;
        dot(x+w*cos(u),y+w*sin(u),r*hash(j,4)*.16,c[j%3+2]);
      }
      dot(x-8,y-3,r*.91,sky[1]);
      ring(x,y,r,r,c[6]);
    }
  }
  for(let i=0;i<11;i++){
    const u=cap((t-i*.069)/1.03);
    if(!u||u===1||(i%3===0)!==front)continue;
    const dir=i%2?-1:1;
    const x=X+dir*(17+73*u+sin(u*8+i)*9),y=74-67*u-20*sin(u*5+hash(i,4)*3);
    motif(10,c,[x,y],(front?10:6)*sin(u*PI)**.47,t*20+i);
  }
}
function forest({c,t,ctx},front){
  for(const [i,[x,y,rad]] of [[-39,80,15],[32,79,14],[45,84,10],[-27,86,9],[26,89,8],[-46,89,6],[35,92,5]].entries()){
    if((i>=3)!==front)continue;
    const u=t-i*.095,h=ease(u,0,.18),r=h*(1+.21*pulse(u,.16,.084)-.11*pulse(u,.26,.09))*rad;
    if(!h)continue;
    const lean=sin(5*t+i)*r*.14;
    for(const d of sides)leaf([X+x,y],[X+x+14*d*h,y-5*h],3*h);
    motif(11,c,[X+x+lean,y-r*.77],r);
    glow(ctx,X+x+lean,y-r*1.35,1.31*r,c[5],.41);
    for(let j=0;j<7;j++){
      const v=cap((u-.16-j*.033)/1.07);
      const dx=cos(2.4*j)*19*v+r*.44*sin(j+v*5);
      dot(X+x+dx,y-1.44*r-v*(25+hash(i,j)*36),1.12*sin(v*PI),j%2?cream:c[6]);
    }
  }
}
function stars({c,t,ctx},front){
  if(!front){
    const route=[[22,54],[38,36],[31,21],[56,30],[76,14],[96,23],[119,11],[143,23],[159,18],[152,38],[171,51],[140,69]];
    for(let j=0;j<route.length;j++){
      const u=t+.1-j*.073,p=route[j],n=route[j+1];
      if(u<0)continue;
      const q=ease(u,0,.093);
      if(n)line(p,p.map((v,i)=>v+q*(n[i]-v)),c[5],.6);
      glint(...p,q*(3+sin(t*5+j)+3*pulse(u,.15,.14)),c[4]);
    }
    flush(ctx,'screen',.96);
  }
  for(let j=0;j<4;j++){
    if(front)continue;
    const u=cap((t-.25*j)/.81);
    const path=v=>[X+(-1)**j*(88-101*v),14+14*j+27*v*v];
    const v=sin(PI*u);if(v<.01)continue;
    const head=path(u);
    lance(path(u-.42),head,1.6*v,c[2],c[6]);
    motif(12,c,head,6*v,u*4);
  }
}
function mirrors({c,t},front){
  if(front)return;
  for(const d of sides){
    const outer=d<0?c:P.amber,x=X+d*(39+8*ease(t,.1,.4)),y=57;
    const u=t-(d===1?.126:0),v=ease(u,.02,.29)*(1-ease(u,.95,1.34));
    if(v<.01)continue;
    for(const [width,col] of [[19,outer[1]],[17.8,outer[4]],[16,outer[6]],[15,sky[1]]])
      dot(x,y,v*width,col,v*width*1.58);
    for(let i=0;i<14;i++){
      const a=i*tau/14;dot(x+17*v*cos(a),y+27*v*sin(a),v,cream);
    }
    motif(13,c,[x,y-26*v],7*v);
    glint(x+v*16*sin(u*5),y+v*26*cos(u*5),4*v,c[6]);
  }
}
function reflections({ctx,t,pose}){
  for(const d of sides){
    const u=t-(d===1?.126:0),v=ease(u,.06,.32)*(1-ease(u,.91,1.31));
    if(v<.01)continue;
    const x=X+d*(39+8*ease(t,.1,.4));
    ctx.save();ctx.translate(snap(x),57);
    ctx.scale(-d,1);ctx.globalAlpha=.95;
    const w=round(48*v);
    ctx.drawImage(pose.sprite,-w*.5,(-.57+.06*sin(12*u))*w,w,w);
    ctx.restore();
  }
}
function comets({c,t,ctx},front){
  for(const d of sides){
    const v=t-(d===1?.21:0);
    if(v<0)continue;
    const path=u=>{
      const a=(u-.26)*4.8;
      const x=X+d*(55*cos(a)+10*sin(2*a)),y=51+32*sin(a)+9*d*cos(a);
      return [x,y];
    };
    const angle=(v-.26)*4.8;
    if((sin(angle)>.66)!==front)continue;
    const q=ease(v,0,.29)*(1-.58*ease(v,.83,1.49));
    const [x,y]=path(v);
    ribbon(u=>path(v-(1-u)*.44),u=>q*u**2*5,[c[1],c[3],c[5],c[7],white],99);
    for(let j=0;j<18;j++){
      const [x0,y0]=path(v-.031*j);
      dot(x0+4*sin(12*j+t),y0+6*cos(j*78-t*3),q*(1-j/21),cream);
    }
    motif(14,c,[x,y],9*q,v*4);
    glow(ctx,x,y,22,c[5],q*.69);
  }
}
function eclipse(f,front){
  const {t,c,ctx}=f;
  if(!front){
    const q=ease(t,-.12,.31),r=(35+2*sin(t*6))*q,y=49;
    glow(ctx,X,y,64,c[3],.82*q);
    for(let j=0;j<81;j++){
      const a=t*.37+j*tau/81,h=3+10*hash(j,2)*(.58+.42*sin(t*6+j*.71));
      const at=(v,w=0)=>[X+v*cos(a+w),y+v*sin(a+w)];
      lance(at(r*.72),at(r+h*q,.08),q*2.7,c[2],c[5]);
    }
    dot(X,y,r,c[5]);dot(X,y,r-1.3,cream);
    const shift=15*(1-ease(t,.07,.55))+3*cos(t*2.07);
    dot(X+shift,y-1,r-2.8,sky[0]);
    const a=t*2.4+.29,x=X+r*cos(a),z=y+r*sin(a);
    glint(x,z,4+8*pulse(t,.52,.31),c[4]);glow(ctx,x,z,16,c[5],.85);
  }
  flight(f,front);
}
// Per-breed timing and layer order. Extra particles drift along arcs
// from the impact, instead of appearing in a symmetric ring.
const scenes=[null,flare,garden,glacier,tempest,flight,spirits,clockwork,tide,refraction,nightFlight,forest,stars,mirrors,comets,eclipse];
function tableau(f,front){
  const {k,t,c}=f;
  scenes[k]?.(f,front);
  for(let i=front?0:1;i<54;i+=2){
    const d=i%4<2?-1:1,n=hash(i,k),v=cap((t-.7*hash(k+1,i))/.99);
    if(!v||v===1)continue;
    const x=X+d*(12+n*18+v*(19+35*n)+3*sin(6*v+i));
    const h=hash(k+12,i),y=78-(20+55*h)*v;
    const r=sin(PI*v)*(.64+h);
    if(k===2){
      const a=v*5+i;
      lance([x,y],[x+6*r*cos(a),y+4*r*sin(a)],1.6*r,c[3],c[6]);
    }else if(k===3&&i%4===0)emblem(k,c,x,81-y,r*2.5,v*2);
    else if(k===8)motif(8,c,[x,y],r*2.47);
    else if(i%6===0)glint(x,y,r*1.85,c[4]);
    else dot(x,y,r*.67,i%3===0?cream:c[6],r*(k===1||k===5?1.67:.72));
  }
}

const cards=new WeakMap();
function render(canvas,b,fraction){
  if(!canvas||!b)return;
  const rawK=Number(b.breed)|0,k=rawK>=0&&rawK<beats.length?rawK:0;
  const key=[b.id,k,b.plume,b.sex,b.color,b.mist,b.comb,b.tail,b.stripe,!!C.ui?.prefs?.fastGfx].join('/');
  let card=cards.get(canvas);
  if(!card||card.key!==key){
    const ink=k?palette(b):P.amber;
    card={key,ink,egg:egg(b,ink),poses:new Map()};
    cards.set(canvas,card);
  }
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const s=cap(fraction)*duration/1000;
  const t=s-.80,c=card.ink,born=t>=0;
  const pose=born?hatchling(card,b,s):null;
  const charge=ease(s,.33,.8),burst=pulse(t,.035,.145),tail=1-ease(t,.33,1.44);
  ctx.imageSmoothingEnabled=false;
  ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(stage??=nest(),0,0);
  ctx.scale(2,2);pixels.fill(0);
  // The light in the room falls as the chick draws breath.
  const dim=charge*(.21+.37*tail)+(k===10||k===15?.17*charge:0);
  ctx.fillStyle='rgba(9,6,32,'+dim+')';ctx.fillRect(0,0,W/D,H/D);
  for(const sign of sides)lamp(X+sign*65,34,13,15,P.amber[4],.37+.1*sin(s*7+sign));
  lamp(X,57,45+35*charge,48+24*charge,c[4],.23+charge*(.31+.38*tail));
  lamp(X,83,54,14,c[6],.24+charge*(.11+.45*tail));
  flush(ctx,'screen');
  for(let j=1;j<=30;j++){
    const x=23+hash(j,1)*152+2*sin(s*2+j),y=11+hash(j,2)*89-s*(3+hash(j,3)*6);
    const r=.53+.41*sin(3*s+j);
    if(j%6===0)glint(x,y,r*2,c[5]);else dot(x,y,r,rgba(cream,.67));
  }
  const shadow=pose?1-pose.arc*.46:1;
  dot(X,82,21*shadow,0x45231134,5*shadow);dot(X,82,14*shadow,0x66231134,3.6*shadow);
  flush(ctx);
  if(!born){omen(ctx,b,c,s);tapping(ctx,card,s)}
  else{
    const f={b,k,c,t,pose,ctx};
    if(t<.49){
      const a=ease(t,0,.42);
      for(let j=0;j<16;j++){
        const z=j*2.4,r=(17+hash(j,6)*57)*a;
        lance([X+7*cos(z),57+5*sin(z)],[X+r*cos(z),57+r*.78*sin(z)],4*(1-a),c[5],cream);
      }
      flush(ctx,'screen',(1-a)*.75);
    }
    fragments(ctx,card,s,false);
    tableau(f,false);flush(ctx);
    if(k===13)reflections(f);
    // Keep toes inside the bowl and unfold the head through the gap.
    ctx.save();ctx.globalAlpha=ease(t,.005,.061);
    ctx.beginPath();ctx.rect(0,0,W/D,78+11*ease(t,.08,.23));ctx.clip();
    ctx.drawImage(pose.sprite,pose.x-46,pose.y-77,92,92);ctx.restore();
    fragments(ctx,card,s,true);
    tableau(f,true);flush(ctx);
    const hit=pose.land;
    if(hit>0&&hit<.48){
      const q=hit/.48;
      for(let j=0;j<24;j++){
        const a=j*2.4,d=11+q*(16+hash(j,6)*21);
        const x=X+d*cos(a),y=82+.32*d*sin(a)-sin(q*PI)*hash(j,2)*11;
        lance([x,y],[x+cos(a+q*6)*4,y-sin(a+q*6)*3],.8*(1-q),P.hay[4],P.hay[7]);
      }
      flush(ctx);
    }
  }
  if(burst){
    lamp(X,53,68,61,c[6],burst);
    flush(ctx,'screen');
    lamp(X,52,44,46,white,burst);
    flush(ctx,'screen');
  }
  ctx.resetTransform();
}
// What a type stirs up around it, without the stage. Whoever draws the season
// finale sets the scale and puts the chick's feet at (98, 81).
function effects(ctx,b,s,front,sprite){
  const k=beats[b.breed|0]?b.breed|0:0,c=k?palette(b):P.amber,t=s-.8;
  ctx.imageSmoothingEnabled=false;pixels.fill(0);
  if(t<0){if(!front)omen(ctx,b,c,s);return}
  const pose={...poseAt(k,s),sprite};
  tableau({b,k,c,t,pose,ctx},front);flush(ctx);
  if(k===13&&!front&&sprite)reflections({ctx,t,pose});
}
C.hatchArt={render,duration,effects,poseAt};
})();
