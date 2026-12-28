// A rope joins the birds' projected beaks. Its centre follows the scored
// mark while the birds lean, strain, step and recover on either side.
(() => {
'use strict';
const C=CTL,T=C.tug,A=C.countyArt,{P}=A;
const {sin,cos,round,floor,abs,min,max,PI}=Math;
const width=516,height=204,centre=width/2,step=16,size=106,span=132;
const yaw=1.36,elevation=.15,project=C.sdf.camera(yaw,elevation);
const colours=['#11558f','#a5292a'],bright=['#51cee9','#ff7546'];
const poses=new WeakMap();
const clamp=x=>min(1,max(0,x));
const ease=x=>x*x*(3-2*x);
let base;
function box(g,c,x,y,w,h){
  g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h));
}
function oval(g,c,x,y,w,h){
  for(let j=-h;j<=h;j++){
    const r=round(w*Math.sqrt(1-(j/h)**2));
    box(g,c,x-r,y+j,2*r+1,1);
  }
}
function sign(g,text,x,y,c){
  g.font='16px Coop, sans-serif';g.textAlign='center';
  const half=Math.ceil(g.measureText(text).width/2)+10;
  box(g,'#421f27',x-half-2,y-17,2*half+4,27);
  box(g,'#ffce6d',x-half,y-15,2*half,22);
  box(g,c,x-half+1,y-13,2*half-2,19);
  g.fillStyle='#fffadd';g.fillText(text,x,y+1);
}
function meadow(){
  const cv=document.createElement('canvas');cv.width=width*2;cv.height=height*2;
  const g=cv.getContext('2d'),rng=A.makeRng(725);
  g.scale(2,2);
  box(g,'#92dbef',0,0,width,height);
  for(let i=0;i<12;i++)oval(g,i%2?'#71b994':'#a4d274',i*49,48,65,20+floor(rng()*24));
  box(g,'#85ba37',0,40,width,164);
  for(let j=0;j<9;j++)box(g,j%2?'#accc45':'#99c042',0,66+j*14,width,14);
  for(let x=0;x<width;x+=3){
    const top=92+floor(rng()*6),bottom=174+floor(rng()*6);
    box(g,'#cd853f',x,top,3,bottom-top);
    box(g,'#e7a857',x,top+4,3,bottom-top-8);
    box(g,'#efba6c',x,top+12,3,bottom-top-24);
  }
  for(let j=0;j<2200;j++)box(g,rng()<.5?'#fff4a854':'#762c1b24',rng()*width,76+rng()*114,1+rng()*5,1);
  const scene=A.world(width,height,{scale:2}),{at}=scene;
  for(const x of [9,75,450,512])A.tree(at(x,45,0,1.22),x,false,true);
  for(let i=0;i<26;i++){
    const x=21*i;
    A.hedge(at(x,49,0,1.35),i+2,i%2?P.leaf:P.moss);
    A.spectator(at(x,66,0,.96),i*7);
    if(i<10||i>15){
      A.hedge(at(x,212,0,1.22),i+6);
      A.flower(at(x+6,199,0,.82),[P.white,P.amber,P.pink][i%3]);
    }
  }
  A.fence(at(0,75),24,22);
  for(let i=0;i<=6;i++){
    const pole=at(i*85+3,73);
    pole.drum(P.oak,0,37,0,74,2);pole.ball(P.amber,0,74,0,3.6);
    if(i<6)A.bunting(pole.sub(0,74,0),8,85,i<3?P.teal:P.wine);
  }
  g.drawImage(scene.draw(),0,0,width,height);
  for(const i of [0,1]){
    const dir=i?1:-1,x=centre+dir*step*T.goal;
    box(g,colours[i],x-3,86,6,100);
    box(g,bright[i],x-1,86,2,100);
    for(let j=-5;j<=5;j++){
      const u=dir*(12-abs(j)*1.7);
      box(g,colours[i],x+dir*26+u,177+j*2,6,2);
      box(g,'#ffeda8',x+dir*36+u,177+j*2,4,2);
    }
  }
  for(let y=86;y<174;y+=9)box(g,'#fff7c1',centre-1,y,3,6);
  box(g,'#5d3421',centre-56,168,112,18);
  box(g,'#a45628',centre-54,170,108,14);
  for(let i=-3;i<=3;i++){
    const x=centre+i*step;
    box(g,abs(i)===3?bright[+(i>0)]:'#ffe2a1',x-2,i?173:170,4,i?8:14);
  }
  return cv;
}
function pose(b,side,lean,stride,plant){
  let cache=poses.get(b);
  if(!cache){cache=new Map();poses.set(b,cache)}
  const key=[side,lean,stride,plant].join('/');
  if(!cache.has(key)){
    const force=abs(lean)/5,anchors={};
    const motion={pitch:-lean*.069,rise:-(plant?10:5)*force,tuck:force*4,spread:.16+force*(plant?.48:1.21),
      bank:.04,feet:0,dip:lean*.057,look:0,gape:2};
    const pic=C.sprite({...b,scarf:side},{anchors,yaw,elevation,action:stride?'walk':'idle',frame:stride,
      frames:8,motion,span,resolution:132,pivot:.8,shadow:false});
    const [x,y]=project(anchors.beak);
    cache.set(key,{pic,x:x*size/span,y:y*size/span});
  }
  return cache.get(key);
}
function strand(g,a,b,sag,offset){
  for(let x=round(a.x);x<=round(b.x);x++){
    const u=clamp((x-a.x)/(b.x-a.x)),y=a.y+(b.y-a.y)*u+4*u*(1-u)*sag;
    const twist=(x-offset+516)%6;
    box(g,'#4a2319',x,y-4,1,9);
    box(g,'#a74a20',x,y-3,1,6);
    box(g,'#fda832',x,y-3,1,5);
    box(g,'#fff09b',x,y-3,1,1);
    box(g,'#a7551e',x,y-3+twist,1,2);
  }
}
function ribbon(g,x,y,sway){
  for(let i=0;i<21;i++){
    const u=x+sway*i/21,w=i>14?10-(i-14):10;
    box(g,'#762433',u-w,y+i,2*w+1,2);
    box(g,'#ef3027',u-w+2,y+i,2*w-3,1);
    box(g,'#ff8252',u-w+2,y+i,2,1);
  }
  box(g,'#762433',x-8,y-6,17,12);box(g,'#ffb52a',x-6,y-5,13,9);
  box(g,'#fffa91',x-5,y-4,11,3);
  box(g,'#fffab9',x-2+sway/2,y+7,5,6);
}
function paint(canvas,v,phase){
  const g=canvas.getContext('2d'),t=v.elapsed/1000,m=v.match;
  g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=false;
  base??=meadow();g.drawImage(base,0,0,width,height);
  const push=clamp((phase-.34)/.42);
  const strain=ease(clamp(phase/.23))*(1-ease(clamp((phase-.73)/.2)));
  const start=v.final?m.after:m.position,change=v.turn?m.after-m.position:0;
  // A brace holds the line before rebounding, a heave commits in one
  // burst and a steady pull advances in two coordinated steps.
  const winningCall=change>0?m.a:m.b;
  const advance=winningCall===2?ease(clamp(push*1.7)):
    winningCall===0?ease(clamp((push-.31)/.69)):
    (ease(clamp(push*2.3))+ease(clamp((push-.56)*2.3)))/2;
  const travel=start+change*advance;
  const kick=winningCall===0?-6*sin(PI*clamp(push/.45)):winningCall===2?4*sin(PI*push):0;
  const knot=round(centre-step*travel+strain*(1.5*sin(phase*39)-Math.sign(change)*kick));
  const actors=[],ends=[];
  for(const i of [0,1]){
    const dir=i?1:-1,team=v.e.field[i?m.right:0],call=i?m.b:m.a;
    const wins=change*dir<0;
    const draw=j=>{
      const plant=call===0&&j===1;
      const heave=sin(PI*clamp((phase-.26-j*.045)/.44));
      const cycle=sin(4*PI*push-j*.22);
      const force=call===0?(plant?5:3):call===1?3+cycle:
        1+(j?3:4)*heave-2*sin(PI*clamp(phase/.32));
      const lean=round(strain*force*(wins?1:1-2*advance));
      const stride=push>0&&push<1&&!plant?(floor(advance*16)*(wins?-1:1)+16)%8:0;
      const id=team.runners[j].id,b=C.ui.s.birds[id],rig=pose(b,i,lean,stride,plant);
      const drive=call===2?heave*7:call===0?(j?4:0):cycle*2;
      const x=knot+dir*(j?166:85)+dir*round((wins?1:-.4)*drive*strain);
      const y=round((j?149:154)+sin(t*3+i+j));
      const slipping=!wins&&advance>0&&advance<1;
      if(slipping||plant&&strain>.45){
        for(let k=0;k<3;k++){
          const r=slipping?abs(change)*step*advance:8;
          box(g,'#b77239',x+dir*(10+k*3),y-2+k*2,dir*r,2);
        }
      }
      oval(g,'#71351e66',x,y,29,5);
      g.save();g.translate(x,y);g.scale(-dir,1);
      g.drawImage(rig.pic,-size/2,-size*.8,size,size);g.restore();
      if(plant&&strain>.3){
        for(let k=0;k<3;k++)box(g,'#924f2d',x-dir*(9+k*4),y+2-k,5,3);
      }
      if(push>0&&push<1&&(!wins||call!==0)){
        for(let k=0;k<(wins?4:9);k++){
          const u=(push*2+k*.37)%1;
          box(g,k%2?'#fff0a6':'#ae6536',x+Math.sign(change)*u*32,y-16*sin(u*PI),4,3);
        }
      }
      actors.push({id,side:i,x,y,lean,call:v.turn?T.calls[call]:undefined,role:j?'anchor':'lead'});
      return {x:x-dir*rig.x,y:y+rig.y};
    };
    const rear=draw(1),edge={x:knot+dir*85,y:rear.y+4};
    strand(g,...(i?[edge,rear]:[rear,edge]),3-strain*3,knot);
    ends.push(draw(0));
  }
  const mid={x:knot,y:round((ends[0].y+ends[1].y)/2+6*(1-strain))};
  strand(g,ends[0],mid,1,knot);strand(g,mid,ends[1],1,knot);
  ribbon(g,knot,mid.y,sin(t*4)*1.8+sin(PI*push)*change*3);
  for(let y=mid.y+24;y<164;y+=6)box(g,'#872b22',knot-1,y,3,3);
  for(let i=0;i<6;i++)box(g,'#fff8b0',knot-6+i,161+i,13-2*i,1);
  box(g,'#ffdc38',knot-4,170,9,14);box(g,'#ff5e25',knot-2,171,5,12);
  const mark=round(travel);
  sign(g,v.turn?T.calls[m.a]:'YOU',83,41,colours[0]);
  sign(g,v.turn?T.calls[m.b]:'RIVALS',width-83,41,colours[1]);
  if(v.turn&&phase>.34){
    const origin=centre-start*step;
    if(abs(origin-knot)>6){
      box(g,'#5c2d1c',min(origin,knot)-2,187,abs(knot-origin)+4,7);
      box(g,bright[+(change<0)],min(origin,knot),189,abs(knot-origin),3);
      box(g,'#fffbc8',origin-1,187,3,7);
    }
  }
  sign(g,mark?(mark>0?'You +':'Rivals +')+abs(mark):'Even',centre,40,mark?colours[+(mark<0)]:'#6f351c');
  if(v.final||m.end&&phase>.8)for(let j=0;j<54;j++)
    box(g,['#f94939','#fffbce','#5ac9ef','#ffcf1c'][j%4],(j*113+sin(t+j)*10)%width,(j*67+t*39)%height,3,2);
  return {marker:knot,actors,position:mark};
}
C.tugField={paint,width,height,centre,step,backdrop:()=>base??=meadow()};
})();
