// The title is sawn through the barn doors, and the morning comes through it.
// The barn is lit once for each position of the doors, by following every
// pixel's light back through the letters. It is drawn in the inks of the
// film's last sunrise, on the same pixel grid, so one runs into the other.
(() => {
'use strict';
const C=CTL,{surface,box,oval,gleam,paste,clamp}=C.openingArt;
const {mix,ramp,grain,gradient,glow,fog,vignette,veil,dust,cup,readyRelic,fine}=C.openingLight;
const {actor,stand,still,jolt,sprint}=C.openingRace.kit,{little}=C.openingStory;
const {makeRng:rng,noise}=C.countyArt;
const {sin,cos,PI,abs,floor,ceil,min,max,round,sqrt,exp,hypot}=Math;
const inks=s=>Uint32Array.from(s.split(' '),v=>{const c=parseInt(v,16);return (0xff000000|(c&255)<<16|c&0xff00|c>>16)>>>0});
// Plum in the shade, gold in the beams: the last sunrise of the film.
const wood=inks('100818 180b22 220f2b 2f1535 3f1b3e 532445 6d2f49 8b3e4a a9524a c66c48 df8a48 f0a951 fac86a ffe292 fff3c2 fffbe4');
const hay=inks('130a1a 1f0f26 311732 48223b 65323f 854840 a56442 c48346 dda24d f0c05f fbd97e ffeca4 fff8d0 fffdea');
const chalk=inks('1d1230 2c1c42 44305a 65486e 8c6880 b58d92 d9b5a4 f2d8ba fff0d4 fffbea');
const books=[null,wood,hay,wood,chalk];

// --- Lettering made only of straight saw cuts. Height 1, origin lower left. ---
const s=.2,b=.17,k=.13,q=.05,W=.62;
const cee=G=>[[W,.67],[W,1-k],[W-k,1],[k,1],[0,1-k],[0,k],[k,0],[W-k,0],[W,k],...(G?[[W,.54],[W*.5,.54],[W*.5,.54-b*.9],[W-s,.54-b*.9]]:[[W,.34],[W-s,.34]]),
  [W-s,b+q],[W-s-q,b],[s+q,b],[s,b+q],[s,1-b-q],[s+q,1-b],[W-s-q,1-b],[W-s,1-b-q],[W-s,.67]];
const glyphs={C:[W,cee()],G:[W,cee(true)],I:[s,[[0,0],[s,0],[s,1],[0,1]]],
  H:[W,[[0,0],[s,0],[s,.5-b/2],[W-s,.5-b/2],[W-s,0],[W,0],[W,1],[W-s,1],[W-s,.5+b/2],[s,.5+b/2],[s,1],[0,1]]],
  K:[W,[[0,0],[s,0],[s,.33],[.285,.45],[W-.225,0],[W+.01,0],[.42,.585],[W,1],[W-.235,1],[s,.6],[s,1],[0,1]]],
  E:[.53,[[0,0],[.53,0],[.53,b],[s,b],[s,.5-b/2],[.47,.5-b/2],[.47,.5+b/2],[s,.5+b/2],[s,1-b],[.53,1-b],[.53,1],[0,1]]],
  L:[.5,[[0,0],[.5,0],[.5,b],[s,b],[s,1],[0,1]]],
  N:[.66,[[0,0],[.19,0],[.19,.56],[.47,0],[.66,0],[.66,1],[.47,1],[.47,.44],[.19,1],[0,1]]],
  // A strip of board is left at the apex to hold the middle of the A in place.
  A:[W,[[0,0],[s,0],[s,.24],[W-s,.24],[W-s,0],[W,0],[W,1-k],[W-k,1],[W/2+.03,1],[W/2+.03,1-b],[W-s-q,1-b],[W-s,1-b-q],[W-s,.24+b],[s,.24+b],[s,1-b-q],[s+q,1-b],[W/2-.03,1-b],[W/2-.03,1],[k,1],[0,1-k]]],
  U:[W,[[0,1],[0,k],[k,0],[W-k,0],[W,k],[W,1],[W-s,1],[W-s,b+q],[W-s-q,b],[s+q,b],[s,b+q],[s,1]]]};
const wide=word=>[...word].reduce((n,c)=>n+glyphs[c][0]+.1,-.1);

// A set that builds in short steps.
function prep(make){
  let it,value;
  const job={ready:false,step(){
    if(job.ready)return true;
    const r=(it??=make()).next();
    if(r.done){value=r.value;job.ready=true;it=null}
    return job.ready;
  },get(){while(!job.step());return value},drop(){it=value=null;job.ready=false}};
  return job;
}

// Where everything stands. x runs across the doors, y up, and z out of the
// doors towards us. One unit is `u` pixels at the doors. The menu needs `room`
// pixels under the rail; the barn is hung from there.
function plan(w,h,room=0){
  const tall=h>w*1.2,D=11,eye=1.95,HW=4.42,LW=7.9,y0=tall?2.05:1.72,gap=.27;
  const rail=max(1,min(round(h*(tall?.8:.895)),h-ceil(room))),foot=max(1,round(rail-h*(tall?.075:.105)));
  const h1=LW/wide('CHICKEN'),h2=LW/wide('LEAGUE'),u=max(1,tall?w*.112:min((foot-h*.055)/(y0+h1+h2+gap+.42),w*.08));
  const stretch=tall?max(.2,((foot-h*.2)/u-y0-gap)/(h1+h2)):1,H1=h1*stretch,H2=h2*stretch;
  return {w,h,tall,D,u,f:u*D,cx:w/2,hz:foot-eye*u,eye,HW,LW,DH:y0+H1+H2+gap+.42,foot,rail,
    // On a narrow screen everyone stands closer together.
    pack:tall?1:min(1,w/(u*14.6)),
    lines:[['LEAGUE',y0,H2,h2],['CHICKEN',y0+H2+gap,H1,h1]],sx:tall?.16:.27,sy:tall?.62:.66};
}
let cutting;
function stencil(p){
  const R=64,W=ceil(p.HW*2*R),H=ceil(p.DH*R);
  const key=[H,...p.lines.flatMap(l=>l.slice(1).map(v=>round(v*100)))].join();
  if(cutting?.key===key)return cutting;
  const g=surface(W,H);
  g.fillStyle='#fff';
  for(const [word,y,tallness,scale] of p.lines){
    let x=-p.LW/2;
    for(const c of word){
      const [a,points]=glyphs[c];g.beginPath();
      for(const [X,Y] of points)g.lineTo((x+X*scale+p.HW)*R,H-(y+Y*tallness)*R);
      g.fill();x+=(a+.1)*scale;
    }
  }
  const px=g.getImageData(0,0,W,H).data,sharp=new Float32Array(W*H);
  for(let i=0;i<sharp.length;i++)sharp[i]=px[i*4+3]/255;
  // The sun is a disc, so an edge softens the further its light has travelled.
  const soft=(src,r)=>{
    let a=src;
    for(let pass=0;pass<2;pass++){
      const o=new Float32Array(W*H),n=2*r+1;
      for(let y=0;y<H;y++){let v=0;for(let x=-r;x<W;x++){v+=(x+r<W?a[y*W+x+r]:0)-(x-r-1>=0?a[y*W+x-r-1]:0);if(x>=0)o[y*W+x]=v/n}}
      const z=new Float32Array(W*H);
      for(let x=0;x<W;x++){let v=0;for(let y=-r;y<H;y++){v+=(y+r<H?o[(y+r)*W+x]:0)-(y-r-1>=0?o[(y-r-1)*W+x]:0);if(y>=0)z[y*W+x]=v/n}}
      a=z;
    }
    return a;
  };
  return cutting={key,R,W,H,levels:[sharp,soft(sharp,2),soft(sharp,5),soft(sharp,11)]};
}
// Hay stacked at the ends of the line. The best of it holds the Golden Egg.
const stacks=({tall,pack:n})=>tall?[[2.45,5,0,.85,.25,1.45]]:[[4.35*n,6.5,0,1.2,.5,1.9],[5.35*n+.3*(1-n),7.6,1.2,2.35,.3,1.6],[-8.2,-5.5*n,0,1.25,.2,1.6],[-8.4,-6.35*n,1.25,2.45,.3,1.5]];

// One photograph of the barn: how far the doors stand open and where we are.
// `T` is how bright each pixel is and `M` what it is made of.
function* shoot(p,cut,{open=0,D=p.D,blockers=[],dusty=1,scale=1}){
  const {w,h,f,cx,hz,eye,HW,DH,sx,sy,tall}=p,N=w*h,T=new Float32Array(N),M=new Uint8Array(N),far=new Float32Array(N);
  const S=sin(open),K=cos(open),{R,W:mw,H:mh,levels}=cut,boxes=stacks(p);
  let hu=0,hv=0;
  // Does a ray that leaves the doorway at X, Y meet one of the doors?
  function door(X,Y,dx,dy){
    let best=1e9,hit=0;
    for(const side of [-1,1]){
      const from=side<0?X+HW:HW-X,run=side<0?dx:-dx,den=K-run*S;
      if(abs(den)<1e-6)continue;
      const n=from*S/den;
      if(n<0||n>=best)continue;
      const along=K>.5?(from+run*n)/K:n/S,y=Y+dy*n;
      if(along<0||along>HW||y<.05||y>DH-.03)continue;
      best=n;hit=side;hu=side<0?-HW+along:HW-along;hv=y;
    }
    return hit;
  }
  const at=(l,x,y)=>levels[l][min(mh-1,max(0,mh-1-(y*R|0)))*mw+min(mw-1,max(0,(x+HW)*R|0))];
  function sunlit(x,y,z,l){
    const X=x+sx*z,Y=y+sy*z;
    if(X<=-HW||X>=HW||Y<=0||Y>=DH)return 0;
    if(!open)return Y<.05?1:at(l,X,Y);
    return door(X,Y,sx,sy)?at(l,hu,hv):1;
  }
  function shaded(x,y,z){
    for(const [x0,x1,y0,y1,z0,z1] of boxes){
      const a=max((z-z1),0),c=z-z0;if(c<=.02)continue;
      let n0=a,n1=c;
      const i=(x0-x)/sx,j=(x1-x)/sx;n0=max(n0,min(i,j));n1=min(n1,max(i,j));
      n0=max(n0,(y0-y)/sy);n1=min(n1,(y1-y)/sy);
      if(n1>n0+.01)return 1;
    }
    for(const [X,Z,r,H] of blockers){
      const dx=(x-X)/r,dy=(y-H*.52)/(H*.5),dz=(z-Z)/r,a=(sx/r)**2+(sy/(H*.5))**2+1/(r*r),B=dx*sx/r+dy*sy/(H*.5)-dz/r,c=dx*dx+dy*dy+dz*dz-1;
      if(B*B-a*c>0&&-B>0)return 1;
    }
    return 0;
  }
  // The haze, on a coarse grid. Every step asks whether the sun can see it.
  const hw=ceil(w/2)+1,hh=ceil(h/2)+1,air=new Float32Array(hw*hh),back=new Float32Array(hw*hh),sl=hypot(sx,sy,1),steps=30;
  for(let j=0;j<hh;j++){
    for(let i=0;i<hw;i++){
      const dx=(i*2+.5-cx)/f,dy=(hz-j*2-.5)/f,reach=dy<0?min(D,eye/-dy):D,from=1.2,step=(reach-from)/steps;
      if(step<=0)continue;
      const c=(dx*sx+dy*sy+1)/(hypot(dx,dy,1)*sl),phase=(.66+.72*c**8)*step*(tall?.075:.185)*dusty;
      let near=0,deep=0;
      for(let n=0,z=D-from-step*(.15+.7*grain(i,j));n<steps;n++,z-=step){
        const y=eye+dy*(D-z),v=sunlit(dx*(D-z),y,z,z<2?1:2);
        if(v>.01){const a=v*exp(-z*.17);if(z>2.9)near+=a;else deep+=a}
      }
      const swirl=.72+.56*noise(i/34,j/26,1,41);
      air[j*hw+i]=near*phase*swirl;back[j*hw+i]=deep*phase*swirl;
    }
    if(j%4===3)yield;
  }
  const soft=(a,x,y)=>{const u=x/2,v=y/2,i=u|0,j=v|0,m=u-i,n=v-j,o=j*hw+i;return (a[o]*(1-m)+a[o+1]*m)*(1-n)+(a[o+hw]*(1-m)+a[o+hw+1]*m)*n};
  // Light that has come in and bounced. It is strongest low and near the doors.
  let sum=0;for(let i=0;i<60;i++)sum+=sunlit((i%10-4.5)*.9,0,1+(i/10|0)*1.2,3);
  const bounce=.05+.62*sum/60;
  const seams=[];{const r=rng(17);for(let x=-20;x<20;){const a=.36+r()*.2;seams.push([x,a,r(),r()]);x+=a}}
  let seam=0;
  for(let y=0,o=0;y<h;y++){
    const dy=(hz-y-.5)/f;seam=0;
    for(let x=0;x<w;x++,o++){
      const dx=(x+.5-cx)/f;
      let reach=D,kind=0,face=0;
      if(dy<0&&eye/-dy<D){reach=eye/-dy;kind=1}
      for(let n=0;n<boxes.length;n++){
        const [x0,x1,y0,y1,z0,z1]=boxes[n];
        let a=D-z1,c=D-z0,side=1;
        const e=x0/dx,g=x1/dx,m=min(e,g);if(m>a){a=m;side=2}c=min(c,max(e,g));
        const i=(y0-eye)/dy,j=(y1-eye)/dy,v=min(i,j);if(v>a){a=v;side=3}c=min(c,max(i,j));
        if(c>a&&a>0&&a<reach){reach=a;kind=2+n;face=side}
      }
      const z=D-reach,X=dx*reach,Y=eye+dy*reach,mist=soft(back,x,y)+soft(air,x,y);
      let v=0,m=1;
      if(kind>1){
        // Bales: stalks laid flat, two strings, a bright lip where the sun gets in.
        m=2;const [x0,x1,y0,y1]=boxes[kind-2],U=face===2?z:X;
        const stalk=noise(U*3,Y*26,1,60+kind)*.7+noise(U*9,Y*60,1,3)*.45,band=face!==3&&abs(((U-x0)/(x1-x0)*3)%1-.5)<.035;
        const sun=shaded(X,Y,z+.03)?0:sunlit(X,Y,z,1);
        v=face===3?(.3+stalk*.24+sun*.7):(.13+stalk*.27+bounce*.3)*(band?.45:1)*(face===2?.72:1)+(y1-Y<.05+.05*stalk?.17:0)+sun*.5-.1*max(0,.3-(Y-y0));
      }else if(kind===1){
        // Floorboards under trodden chaff, with one chalk line to start from.
        const sun=shaded(X,0,z)?0:sunlit(X,0,z,z<4?1:2),plank=floor(X/.62),chaff=noise(X*7,z*7,1,9)*.6+noise(X*19,z*15,1,4)*.5;
        m=2;v=(.10+.13*chaff+(noise(plank*3.7,1,1,2)-.5)*.05+bounce*.16*exp(-z*.12))*(abs(X/.62-plank)<.03?.6:1);
        if(z>1.98&&z<2.3&&noise(X*5,z*9,1,33)+noise(X*21,z*30,1,5)*.5>.5){m=4;v=.42+bounce*.3}
        v+=sun*(m===4?.75:.34+.46*chaff);
        if(z<.5)v+=.14*(1-z/.5);
      }else{
        const inside=abs(X)<HW&&Y>0&&Y<DH;
        let side=0,px=X,py=Y,solid=true;
        if(inside){
          side=door(X,Y,dx,dy);
          if(!side)solid=false;
          else{
            px=hu;py=hv;
            if(at(0,px,py)>.5){
              solid=false;
              // The saw went through a thick board. Its cut side catches the sun.
              if(at(0,px+dx*.17,py+dy*.17)<=.5){solid=true;m=3;v=.74+.1*noise(px*9,py*3,1,8)}
            }
          }
        }
        if(!solid){M[o]=0;far[o]=1;continue}
        if(m!==3){
          while(seam<seams.length-1&&seams[seam+1][0]<=px)seam++;
          while(seam>0&&seams[seam][0]>px)seam--;
          const [at0,size,id,lucky]=seams[seam],edge=px-at0,leaf=side!==0;
          const rough=noise(px*13+id*40,py*.9,1,12)*.6+noise(px*37,py*2.2,1,21)*.4;
          v=.075+.07*id+.17*(rough-.4)+bounce*(.42*exp(-Y*.36)+.12);
          // Rails across the back of the doors, and the beam they hang from.
          const rail=leaf&&(py<.72&&py>.3||py>DH-.36);
          if(rail){v+=.05+.05*(noise(px*2,py*19,1,6)-.5);if(py%10<.35||abs(py-.72)<.03)v+=.05}
          else if(edge<1/p.u){
            // Daylight finds the gaps between boards.
            v*=.35;
            const chink=lucky*(leaf?1:.9);
            const run=noise(at0*9,py*.42,1,30);if(chink>(leaf?.3:.55)&&run>.4)v=(leaf?.34:.26)+(run-.4)*1.5*chink;
          }
          if(!leaf&&!inside){
            if(Y>DH&&Y<DH+.62&&abs(X)<HW+.7){v=.1+.07*noise(X*2,Y*17,1,7)+(Y<DH+.07?.34*bounce+.12:0)}
            else if(abs(X)<HW+.42&&abs(X)>=HW&&Y<DH){v=.085+.08*noise(X*15,Y*1.2,1,5)+(abs(X)<HW+.05?.2:0)}
          }
          if(open&&leaf)v+=.1*S;
        }
      }
      T[o]=v+mist;M[o]=m;
    }
    if(y%4===3)yield;
  }
  // Loose straw, thrown down stalk by stalk.
  const r=rng(77),many=tall?1500:3000;
  for(let i=0;i<many;i++){
    const z=.15+(D-2.6)*r()**1.25*.86,X=(r()-.5)*(tall?10:17),a=r()*PI,l=.1+.24*r(),lift=.02+.05*r(),tone=r(),K0=f/(D-z);
    if(D-z<1.2||z>1.95&&z<2.3&&tone<.6)continue;
    const sun=shaded(X,lift,z)?0:sunlit(X,lift,z,1),dx=cos(a)*l*K0,dy=sin(a)*l*K0*eye/(D-z)*.9,n=ceil(max(abs(dx),abs(dy),1));
    const x0=cx+X*K0,y0=hz+(eye-lift)*K0,v=.13+.2*tone+bounce*.12+sun*(.5+.45*tone),thick=K0>80?2:1;
    for(let j=0;j<=n;j++){
      const x=round(x0+dx*(j/n-.5)),y=round(y0+dy*(j/n-.5)-sin(j/n*PI)*tone*1.5);
      if(x<0||x>=w||y<0||y+thick>=h)continue;
      for(let e=0;e<thick;e++){const o=(y+e)*w+x;if(M[o]===2||M[o]===4){M[o]=2;T[o]=v-e*.16+soft(air,x,y)+soft(back,x,y)}}
      const under=(y+thick)*w+x;if(M[under]===2&&j%2)T[under]*=.72;
    }
    if(i%120===119)yield;
  }
  // Stalks stick out of the bales every which way, most of all along the edges.
  for(const [x0,x1,y0,y1,z0,z1] of boxes){
    const K0=f/(D-z1);if(D-z1<1.2)continue;
    for(let i=0;i<150;i++){
      const rim=r()<.42,X=mix(x0,x1,r()),Y=rim?y1:mix(y0,y1,r()),a=rim?PI*(.12+.76*r()):(r()-.5)*(r()<.3?2.4:.7),l=(rim?.08+.12*r():.1+.2*r())*K0,tone=r();
      const x=cx+X*K0,y=hz+(eye-Y)*K0,n=ceil(l),sun=sunlit(X,Y,z1,1);
      for(let j=0;j<=n;j++){
        const u=round(x+cos(a)*j),q=round(y-sin(a)*j+(j/n)**2*l*.25);
        if(u<0||u>=w||q<0||q>=h||far[q*w+u])continue;
        M[q*w+u]=2;T[q*w+u]=.24+.3*tone+bounce*.3+sun*.45+(rim?.1:0)+soft(back,u,q)+soft(air,u,q);
      }
    }
  }
  // Bright things bleed a little. Blur the daylight and lay it over the dark.
  const c=4,bw=ceil(w/c),bh=ceil(h/c),spill=new Float32Array(bw*bh);
  for(let y=0,o=0;y<h;y++)for(let x=0;x<w;x++,o++)spill[(y/c|0)*bw+(x/c|0)]+=far[o]/(c*c);
  const blur=(a,rad)=>{
    for(let pass=0;pass<2;pass++){
      const n=2*rad+1,t=new Float32Array(a.length),z=new Float32Array(a.length);
      for(let y=0;y<bh;y++){let v=0;for(let x=-rad;x<bw;x++){v+=(x+rad<bw?a[y*bw+x+rad]:0)-(x-rad-1>=0?a[y*bw+x-rad-1]:0);if(x>=0)t[y*bw+x]=v/n}}
      for(let x=0;x<bw;x++){let v=0;for(let y=-rad;y<bh;y++){v+=(y+rad<bh?t[(y+rad)*bw+x]:0)-(y-rad-1>=0?t[(y-rad-1)*bw+x]:0);if(y>=0)z[y*bw+x]=v/n}}
      a=z;
    }
    return a;
  };
  const tight=blur(spill,1),loose=blur(spill,max(2,round(p.u*.145)));yield;
  const g=surface(w,h),img=g.createImageData(w,h),out=new Uint32Array(img.data.buffer);
  for(let y=0,o=0;y<h;y++)for(let x=0;x<w;x++,o++){
    const m=M[o];if(!m)continue;
    const X=min(bw-1.001,max(0,(x+.5)/c-.5)),Y=min(bh-1.001,max(0,(y+.5)/c-.5)),i=X|0,j=Y|0,a=X-i,d=Y-j,e=j*bw+i;
    const pick=t=>(t[e]*(1-a)+t[e+1]*a)*(1-d)+(t[e+bw]*(1-a)+t[e+bw+1]*a)*d;
    let v=T[o]+(m===3?0:(tall?.12:.16)*pick(tight)+(tall?.24:.34)*pick(loose));
    v=v>.62?.62+.38*(1-exp(-(v-.62)*2)):v;
    const ink=books[m];out[o]=ink[clamp(floor(v*ink.length+(grain(x,y)-.5)*.85),0,ink.length-1)];
  }
  g.putImageData(img,0,0);
  yield;
  // Haze that hangs in front of the birds, kept apart so it can cover them.
  // Only the shut barn needs it above their heads.
  const top=open?floor(h*.42):0,v=surface(w,h-top),film=v.createImageData(w,h-top),fo=new Uint32Array(film.data.buffer);
  for(let y=top,o=0;y<h;y++)for(let x=0;x<w;x++,o++){const n=floor(min(.8,soft(air,x,y)*1.25)*14+grain(x,y));fo[o]=(n*18<<24|0x58b0f6)>>>0}
  v.putImageData(film,0,0);
  return {cv:g.canvas,haze:v.canvas,top,sunlit,D,scale};
}

// The whole title, sized to one window. `room` is how many pixels the menu
// needs. Nothing here waits: until the barn is ready only the letters show.
// The doors take `lead` seconds to shut on `bang`, the last hit of the score,
// just after the film ends. On Start everyone is out in `leave`.
const bang=51.75,lead=.68,leave=1.02;
function titleScene(w,h,room){
  const p=plan(w,h,room),cut=stencil(p),{tall,cx,hz,eye,f,DH,HW,pack}=p,unit=min(h/405,p.u/(tall?26:43));
  // World to screen, from wherever the camera is.
  const to=(x,y,z,D)=>{const n=f/(D-z);return {x:cx+x*n,y:hz+(eye-y)*n,k:n}};
  const size=tall?2.05:2.2;
  const seats=tall?{hero:[-1.12,3.5,1],kid:[.12,3.7,1],hen:[-2.75,1.75,.92],dragon:[1.62,2.7,.94],cup:[3.3,.85,.6]}
    :{hero:[-1.42,3.15,1],kid:[.02,3.35,1],hen:[-4.05,2.75,.9],dragon:[2.3,2.75,.94],cup:[5.25,1.2,1.05]};
  for(const who in seats)seats[who][0]*=pack;
  const blockers=[['hero',.62,2.1],['kid',.36,.95],['hen',.6,1.7],['dragon',.66,1.9]].map(([who,r,H])=>[seats[who][0],seats[who][1],r,H]);
  const px=who=>f/(p.D-seats[who][1])*size*seats[who][2];

  // --- The line-up. They wait for the doors, edged in gold. ---
  const W=max(1,round(px('hero')/72)),edge=[{from:[.4,-.95],color:0xffe9a8,width:W+1},{from:[.95,-.15],color:0xffb658,width:W,power:.9}];
  const turned={shade:[.24,.13,.33],light:[.98,.74,.7],rim:edge},shaded={shade:[.24,.14,.32],light:[1,.74,.64],rim:edge};
  const act=list=>i=>{const {yaw,expression,...m}=list[i];return {yaw,expression,elevation:.09,dither:.55,wind:{phase:i*1.3,power:.35},motion:{...still,feet:0,...m}}};
  // 0-1 breathe, 2 looks down at the chick, 3-5 come round to face us, 6 blinks, 7-8 the bang, 9 breathes.
  const hero=actor(0,'dawn',px('hero'),138,act([{yaw:2.5},{yaw:2.5,rise:.8},{yaw:2.3,look:-.75,dip:.2},{yaw:1.7,look:-.5},{yaw:.95,look:-.35},{yaw:.52,look:-.12},
    {yaw:.52,look:-.12,expression:'happy'},{yaw:2.5,rise:7,spread:.75,feet:3,dip:-.12},{yaw:2.45,rise:-2.4,spread:.4,dip:.08},{yaw:.52,rise:.8,look:-.12}]),turned);
  // 0-1 breathe, 2-3 look about, 4-5 the bang.
  const hen=actor(1,'dawn',px('hen'),138,act([{yaw:1.42},{yaw:1.42,rise:.8},{yaw:1.42,look:.8,dip:.08},{yaw:1.42,look:-.55,pitch:.05},{yaw:1.42,rise:6,spread:.9,feet:3},{yaw:1.42,rise:-2,spread:.4,dip:.1}]),shaded);
  const dragon=actor(2,'dawn',px('dragon'),142,act([{yaw:-1.35},{yaw:-1.35,rise:.8},{yaw:-1.35,look:.7,dip:.05},{yaw:-1.35,look:-.7,dip:-.05},{yaw:-1.35,rise:5,spread:.9,feet:2},{yaw:-1.35,rise:-2,spread:.5,dip:.1}]),shaded);
  // 0-1 breathe, 2 looks up at the rooster, 3 faces us, 4 blinks, 5-6 the bang, 7 hops, 8 pecks.
  const peeps=[{yaw:2.6,dip:-.18},{yaw:2.6,dip:-.18,rise:.6,flap:.25},{yaw:-1.9,dip:-.42,look:-.2},{yaw:.35},{yaw:.35,blink:true},{yaw:2.6,rise:10,flap:1.7,gape:3,dip:-.25},{yaw:2.6,squash:1.2,flap:.5,dip:.1},{yaw:.35,rise:3,flap:1.3,gape:3},{yaw:2,dip:.62,squash:.4}];
  const kid=little('dawn',px('kid')*1.02,i=>({elevation:.12,...peeps[i]}),turned);
  // When the doors open they are off, away from us and into the light.
  const against={shade:[.2,.1,.2],light:[.7,.42,.36],rim:[{from:[.3,-1],color:0xfff6d0,width:W+2},{from:[.95,-.1],color:0xffd48a,width:W+1},{from:[-.95,-.1],color:0xffd48a,width:W+1,power:.8}]};
  const dash=['hero','hen','dragon'].map((who,id)=>actor(id,'off',px(who),142,i=>({...sprint(id,i,6),yaw:PI+[.12,.3,-.34][id],elevation:.1}),against));
  const scoot=little('off',px('kid')*1.02,i=>({elevation:.12,yaw:PI-.05,step:[1,0,-1,0][i],rise:[1,4,1,4][i],flap:[.6,1.3,.6,1.3][i]}),against);

  // --- The barn, once with the doors shut and once for each step of the swing.
  // A rough swing comes first, at half the size, so that Start never waits.
  // A quick device then traces a smooth one to replace it. ---
  const dolly=n=>mix(8.3,p.D,1-(1-n)**2),gape=n=>1.72*(1-n**2.1);
  const swing=(steps,c)=>{
    const q={...p,w:ceil(w/c),h:ceil(h/c),u:p.u/c,f:f/c,cx:cx/c,hz:hz/c,foot:p.foot/c,rail:p.rail/c};
    return Array.from({length:steps},(_,i)=>prep(()=>shoot(q,cut,{open:gape(i/steps),D:dolly(i/steps),dusty:.8,scale:c})));
  };
  const shut=prep(()=>shoot(p,cut,{blockers})),rough=swing(10,2),smooth=fine()?swing(18,1):[];
  const whole=set=>set.length&&set.every(job=>job.ready);
  // n runs from wide open to shut.
  const step=n=>{const set=whole(smooth)?smooth:rough;return set[clamp(floor(n*set.length),0,set.length-1)].get()};
  const lay=(g,{cv,scale:c})=>g.drawImage(cv,0,0,cv.width*c,cv.height*c);
  const mist=(g,{haze:v,top,scale:c})=>g.drawImage(v,0,top*c,v.width*c,v.height*c);
  const relic=prep(()=>readyRelic(f/(p.D-seats.cup[1])*.0098*seats.cup[2]));
  const outside=prep(function*(){
    // What the letters look out on: the sun, too bright to look at.
    const g=surface(w,h),t=hz-DH*p.u*.62,o=p.foot;
    paste(g,gradient(w,h,[[0,0xfffbe8],[clamp(t/h,.01,.3),0xfff9e0],[mix(t,o,.42)/h,0xfff0bc],[mix(t,o,.74)/h,0xffdd8c],[min(.99,o/h),0xffc468],[1,0xffc468]]),0,0);
    glow(g,cx+f*p.sx*.55,hz-(DH-1)*p.u*.8,h*.42,0xffffff,.9);
    return g.canvas;
  });
  const dusk=prep(function*(){
    // Before our eyes adjust: bright letters, and dark all around them.
    const g=surface(w,h),img=g.createImageData(w,h),o=new Uint32Array(img.data.buffer),{R,W:mw,H:mh,levels}=cut;
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
      const X=((x+.5-cx)/p.u+HW)*R|0,Y=mh-1-(((hz-y-.5)/p.u+eye)*R|0),inside=X>=0&&X<mw&&Y>=0&&Y<mh,n=inside?Y*mw+X:0;
      if(inside&&levels[0][n]>.5)continue;
      o[i]=wood[clamp(floor((.07+(inside?.34*levels[3][n]:0))*16+(grain(x,y)-.5)*.85),0,15)];
    }
    g.putImageData(img,0,0);return g.canvas;
  });
  const beam=prep(function*(){
    // The rail we are leaning on. The menu is written along it.
    const H=h-p.rail+4,g=surface(w,H),img=g.createImageData(w,H),o=new Uint32Array(img.data.buffer),{sunlit}=shut.get();
    for(let y=0,i=0;y<H;y++){
      const top=y<max(3,min(H*.09,5));
      for(let x=0;x<w;x++,i++){
        const sun=top?sunlit((x-cx)/f*(p.D-6.6),tall?1.1:.7,6.6,3):0,g0=noise(x/60,y/3.2,1,14)*.6+noise(x/17,y/1.7,1,19)*.4;
        const v=(top?.24+.16*g0+.6*sun:.055+.12*(g0-.25)+.05*(1-y/H))+(y<1?.12+.2*sun:0);
        o[i]=wood[clamp(floor(v*16+(grain(x,y)-.5)*.85),0,15)];
      }
      if(y%12===11)yield;
    }
    g.putImageData(img,0,0);return g.canvas;
  });

  // The corners are dark, but daylight isn't: leave the letters alone.
  const corners=prep(function*(){
    const g=surface(w,h);vignette(g,w,h,.5);
    g.globalCompositeOperation='destination-in';g.drawImage(shut.get().cv,0,0);
    return g.canvas;
  });
  const sheet=surface(w,h),group=surface(w,h);
  function ground(g,at,k,a=.6){g.globalAlpha=a;oval(g,'#12081c',at.x,at.y,k*.27,max(1,k*.045));g.globalAlpha=1}
  // Birds go on their own sheet, so the haze in front of them can cover them.
  const flock={hen,dragon,hero,kid};
  function lineup(g,photo,pose,bob={}){
    const s=sheet;s.clearRect(0,0,w,h);
    for(const who in flock){
      const [x,z,n]=seats[who],a=to(x,0,z,photo.D),k=a.k*size*n*(who==='kid'?1.02:1);
      ground(s,a,who==='kid'?k*.62:k);stand(s,flock[who],pose[who]||0,{x:a.x,y:a.y+2,k},0,bob[who]||0);
    }
    s.globalCompositeOperation='source-atop';s.globalAlpha=.8;mist(s,photo);s.globalAlpha=1;s.globalCompositeOperation='source-over';
    g.drawImage(s.canvas,0,0);
  }
  // Last season's prize, on the best bale in the barn.
  function prize(g,D,t,power=1){
    const [x,z,n]=seats.cup,a=to(x,stacks(p)[0][3],z,D),q=a.k*.0098*n;
    g.globalAlpha=.55;oval(g,'#1c0d20',a.x,a.y,62*q,5*q);g.globalAlpha=1;
    cup(g,a.x,a.y+3*q,q,[[.62,.62,-.05,1.25],[-.8,.25,.35,.5],[.1,.2,.9,.22]],.92*power,t);
    glow(g,a.x+10*q,a.y-150*q,70*q,0xffc860,.3*power);
    const wink=(t%7.4)/.5;if(wink<1)gleam(g,a.x+9*q,a.y-153*q,round(9*unit*sin(wink*PI)));
  }
  // Dust has a place in the air. It shows when it drifts through a beam.
  const specks=(()=>{const r=rng(5);return Array.from({length:tall?150:300},()=>[(r()-.5)*(tall?8:14),r()*6.6,.4+r()*7,r()*9,r(),r()])})();
  function motes(g,photo,t){
    for(const [x,y,z,phase,a,n] of specks){
      const X=((x+sin(t*.21+phase)*.5+t*.05*(a-.3)+7)%14+14)%14-7,Y=((y-t*(.05+.05*a))%6.6+6.6)%6.6,Z=z+cos(t*.17+phase)*.4;
      if(photo.sunlit(X,Y,Z,1)<.4)continue;
      const at=to(X,Y,Z,photo.D),big=at.k>p.u*1.75&&n>.6?2:1;
      if(at.y<p.rail)box(g,sin(t*2.2+phase*5)>.2?'#fffbe0':'#ffd98a',at.x,at.y,big,big);
    }
  }
  const straws=(()=>{const r=rng(12);return Array.from({length:46},()=>[(r()-.5)*9,r(),1+r()*4,r()*6,.6+r()*.8])})();
  // Dust is driven out from under the doors as a low, lit breath, with chaff in it.
  const chaff=(()=>{const r=rng(31);return Array.from({length:tall?70:150},()=>[(r()-.5)*2*HW,.5+r()*2.6,r()*r()*2.1+.25,r(),r()])})();
  function rolling(g,photo,t){
    for(const [far,at,deep,a] of [[.3,0,.34,.62],[1.1,.07,.42,.5],[2.1,.16,.5,.36]]){
      const u=(t-at)/1.7;if(u<=0||u>=1)continue;
      const o=to(0,.12+.3*u,far*(1-(1-u)**3)+.05,photo.D);
      fog(g,w,o.y,o.k*deep*(.55+u),0xffc070,a*(1-u)**1.5*min(1,u*14));
    }
    if(t<1.3)for(const [x,pace,up,n,m] of chaff){
      const z=.1+pace*t*(1-.22*t),y=up*2.3*t-3.1*t*t;if(y<0)continue;
      const X=x+(n-.5)*t*.9,a=to(X,y,z,photo.D);
      box(g,photo.sunlit(X,y,z,1)>.35?'#fff3c2':m>.5?'#df8a48':'#8b3e4a',a.x,a.y,m>.8?2:1,1);
    }
  }
  function falling(g,photo,t){
    for(const [x,at,z,phase,v] of straws){
      const u=t-at*.5,y=DH+.2-u*1.5*v-u*u*.7;if(u<0||y<.02)continue;
      const X=x+sin(u*5+phase)*.16,a=to(X,y,z,photo.D),dx=cos(u*7*v+phase)*4*unit,dy=sin(u*7*v+phase)*2.4*unit,color=photo.sunlit(X,y,z,1)>.4?'#ffedac':'#a5644a';
      for(let j=-2;j<=2;j++)box(g,color,a.x+dx*j/2,a.y+dy*j/2);
    }
  }

  // --- The doors swing in on whatever `under` paints. t counts to the bang. ---
  function closing(g,t,under){
    const n=clamp((t+lead)/lead),photo=step(n),s=group;
    under(g);
    // The picture outside goes on whitening through the narrowing gap, while
    // the barn and everyone in it come up out of the glare together.
    s.clearRect(0,0,w,h);lay(s,photo);prize(s,photo.D,0,1.1);lineup(s,photo,{});
    g.globalAlpha=ramp(n,0,.5);g.drawImage(s.canvas,0,0);g.globalAlpha=1;
    paste(g,beam.get(),0,round(mix(h+4,p.rail,ramp(n,.35,1))));
    glow(g,cx,hz-DH*p.u*.4,h*.9*(1-n*.5),0xfff0c0,.75*(1-n)**1.3);
    if(n>.5)vignette(g,w,h,round(ramp(n,.5,1)*5)/10);
  }
  // A look round the barn, on a long loop. Nobody moves at the same time.
  function mood(t){
    const u=t%16,v=(t+3)%13,z=(t+7)%14.5,on=(a,b)=>u>=a&&u<b,breath=(k,o=0)=>floor(t*k+o)%2;
    let hero=t%4.1>3.95?6:breath(1.3)?9:5,kid=t%3.3>3.15?4:3;
    if(t<.95)hero=breath(1.3);
    else if(t<1.05||on(9.3,9.42)||on(12.4,12.5))hero=3;
    else if(t<1.15||on(9.2,9.3)||on(12.5,12.6))hero=4;
    else if(on(10.4,11.7))hero=2;
    else if(on(9.42,12.4))hero=breath(1.3);
    if(t<1.5)kid=breath(2);
    else if(t<1.62||on(3.1,3.35))kid=7;
    else if(on(10.6,11.9))kid=2;
    else if(on(9.6,12.2))kid=breath(2);
    else if(on(5,7.4))kid=floor(t*3.4)%3?8:3;
    return {hero,kid,hen:v>5&&v<7.2?2:v>8.4&&v<10?3:breath(1.15,.4),dragon:z>3&&z<5?2:z>9.5&&z<11.6?3:breath(1.05,.7)};
  }
  // `bang` is a full viewing: the doors have just come together. Otherwise the
  // barn fades up from the dark.
  function idle(g,t,{bang=false,fade=1}={}){
    paste(g,outside.get(),0,0);
    if(!title.ready){paste(g,dusk.get(),0,0);return}
    const photo=shut.get(),kick=bang&&t<.4?1-t/.4:0,[dx,dy]=bang?jolt(t,6*unit+2,.34):[0,0],pose=mood(t),bob={};
    if(kick)veil(g,'#fffdf0',kick,w,h);
    if(dx||dy){
      // Lay the barn down once without the shake, so its edges stay covered.
      lay(g,photo);box(g,'#fff4cc',cx-HW*p.u*.94,hz-(DH-eye-.3)*p.u,HW*p.u*1.88,(DH-1.9)*p.u);
    }
    g.save();g.translate(dx,dy);
    lay(g,photo);
    // The haze breathes.
    g.globalCompositeOperation='screen';g.globalAlpha=.1+.07*sin(t*.7)+.55*kick;mist(g,photo);
    g.globalAlpha=1;g.globalCompositeOperation='source-over';
    prize(g,photo.D,t,1+.3*kick);
    if(bang){
      if(t<.5){
        // Everyone jumps when the doors come together. The chick jumps highest.
        const hit=(at,a,b)=>t<at?0:t<at+.26?a:t<at+.4?b:0,up=at=>{const u=(t-at)/.42;return u>0&&u<1?sin(u*PI):0};
        Object.assign(pose,{hero:hit(.05,7,8),kid:hit(.03,5,6),hen:hit(.08,4,5),dragon:hit(.1,4,5)});
        Object.assign(bob,{hero:.07*up(.03),kid:.2*up(.01),hen:.07*up(.06),dragon:.05*up(.08)});
      }
      if(t<1.9)rolling(g,photo,t);
    }
    lineup(g,photo,pose,bob);
    if(bang&&t<3.2)falling(g,photo,t);
    motes(g,photo,t);
    g.restore();
    paste(g,beam.get(),0,p.rail+(t<.3?abs(dy)>>1:0));
    // A breath of dragon in the cold.
    const z=(t+7)%14.5;
    if(z>3.4&&z<5&&t>1){
      const a=to(seats.dragon[0]-.72,1.3,seats.dragon[1],photo.D);
      for(let j=0;j<4;j++){const v=(z-3.4-j*.16)*1.1;if(v>0&&v<1)glow(g,a.x-(6+26*v)*unit,a.y-(8*v+j*2)*unit,(4+13*v)*unit,0xffb070,.5*(1-v))}
    }
    g.drawImage(corners.get(),0,0);
    if(fade<1){g.globalAlpha=1-ramp(fade,0,1);paste(g,dusk.get(),0,0);g.globalAlpha=1}
  }
  // --- Start: the same swing the other way, and out they go. ---
  const bolt=[['hen',dash[1],6,2.6,.05],['dragon',dash[2],6,2.5,.09],['hero',dash[0],6,3.1,0],['kid',scoot,4,2.7,.12]];
  function opening(g,t){
    const n=clamp((t-.08)/.6),photo=step(1-n**.75),s=sheet;
    paste(g,outside.get(),0,0);veil(g,'#fff9e2',ramp(t,.06,.36),w,h);
    lay(g,photo);prize(g,photo.D,0,1.15);
    s.clearRect(0,0,w,h);
    const order=bolt.map(([who,run,frames,pace,wait])=>{
      const [x,z,n0]=seats[who],v=max(0,t-.18-wait),go=v*v*pace*2.9+v*1.3;
      return {who,run,frames,v,n0,Z:z-go,X:mix(x,x*.42+.25,clamp(go/9))};
    }).sort((a,b)=>a.Z-b.Z);
    for(const {who,run,frames,v,n0,X,Z} of order){
      const a=to(X,0,Z,photo.D),k=a.k*size*n0;
      ground(s,a,who==='kid'?k*.6:k,.5);
      if(!v){stand(s,flock[who],who==='hero'?7:who==='kid'?5:4,{x:a.x,y:a.y+2,k},0,.04);continue}
      stand(s,run,floor(v*15+(who==='kid'?0:who.length))%frames,{x:a.x,y:a.y+2,k});
      for(let j=0;j<3;j++){const e=(v*2.2+j/3)%1,d=to(X-.1*(j-1),.1+.3*e,Z+.5+e*1.2,photo.D);dust(s,[0xc66c48,0xf0a951,0xffe292,0xfff3c2,0xfffbe4],d.x,d.y,k*(.16+.36*e),.25+.75*e,j+who.length)}
    }
    s.globalCompositeOperation='source-atop';s.globalAlpha=.75;mist(s,photo);s.globalAlpha=1;s.globalCompositeOperation='source-over';
    g.drawImage(s.canvas,0,0);
    paste(g,beam.get(),0,p.rail+round(ramp(t,.08,.5)*(h-p.rail+6)));
    glow(g,cx,hz-DH*p.u*.35,h*(.5+1.2*t),0xfff6d2,ramp(t,.1,.95));
    veil(g,'#fff6d2',ramp(t,.46,leave-.04)**1.4,w,h);
  }

  // --- Start, before the doors can move: the light comes up through them. ---
  function flash(g,t){idle(g,2.2);veil(g,'#fff6d2',ramp(t,0,.3),w,h)}

  // What the first look needs, then what Start needs, then the rest of the
  // acting. Nearby poses cover for any that are late.
  const poses=(who,list)=>who.jobs(list).map(job=>prep(job.step));
  const first=[outside,dusk,shut,corners,relic,beam,...poses(hero,[0,1,5]),...poses(kid,[0,1,3]),...poses(hen,[0,1]),...poses(dragon,[0,1])];
  const run=[...rough,...dash.flatMap(who=>poses(who,[0,3])),...poses(scoot,[0,2]),...poses(hero,[7]),...poses(kid,[5]),...poses(hen,[4]),...poses(dragon,[4])];
  const acting=[...poses(hero,[9,3,4,6,2,8]),...poses(kid,[4,7,8,2,6]),...poses(hen,[2,3,5]),...poses(dragon,[2,3,5])];
  const polish=[...dash.flatMap(who=>poses(who,[1,2,4,5])),...poses(scoot,[1,3]),...smooth];
  const title={w,h,room,tall,rail:p.rail,closing,idle,opening,flash,
    // Without motion there is only the one picture to make.
    jobs:calm=>(calm?first:[...first,...run,...acting,takes,...polish]).filter(job=>!job.ready),
    get ready(){return whole(first)},
    get doors(){return title.ready&&whole(run)},
    // The smooth swing is most of the memory. It isn't kept between visits.
    rest(){for(const job of smooth)job.drop()}};
  return title;
}

// --- The doors themselves: boards meeting, a latch that rattles, the rush of
// air when they open, and eight pairs of feet. ---
const R=48000;
// The loops are plain functions, a few milliseconds each. WebKit's compiler has
// crashed on long sums like these inside a generator.
function knock(a,at,power,low,ring,rand){
  let lp=0,hp=0;
  for(let i=0,o=round(at*R);i<R*.6&&o<a.length;i++,o++){
    const t=i/R;lp+=(rand()-lp)*.16;hp+=(lp-hp)*.02;
    a[o]+=power*(sin(2*PI*(low*t+.3*(1-exp(-t*30))))*exp(-t*13)*.7+(lp-hp)*exp(-t*38)*1.7+sin(2*PI*ring*t)*exp(-t*46)*.22+sin(2*PI*ring*1.63*t)*exp(-t*60)*.13);
  }
}
function air(a,from,to,power,rise,rand){
  let lp=0,b=0;
  for(let i=0,n=round((to-from)*R),o=round(from*R);i<n;i++,o++){
    const u=i/n;lp+=(rand()-lp)*(.02+.09*(rise?u:1-u));b+=(lp-b)*.004;
    a[o]+=(lp-b)*power*sin(PI*u**(rise?1.8:.6));
  }
}
function add(a,at,sound,rate,level){
  if(!sound)return;
  for(let i=0,o=round(at*R);o<a.length;i++,o++){
    const j=floor(i*rate/R);
    if(j>=sound.length)return;
    a[o]+=sound[j]*level;
  }
}
const takes=prep(function*(){
  const r=rng(9),rand=()=>r()*2-1,shut=new Float32Array(R*1.5),open=new Float32Array(R*1.6);
  air(shut,.06,lead,.5,true,rand);yield;
  for(const [at,...hit] of [[0,.62,58,410],[.09,.16,74,560],[.17,.07,80,640]]){knock(shut,lead+at,...hit,rand);yield}
  knock(open,.06,.34,82,520,rand);yield;
  air(open,.08,1.2,1.1,false,rand);yield;
  const {samples,rate}=C.signatureAudio;
  for(const [i,at] of [.28,.39,.5,.6,.7,.79,.88,.97].entries()){add(open,at,samples(i+1,true),rate,.5-.044*i);yield}
  return {shut,open};
});
// Only when sound is already running. A door heard late is worse than none.
const activeDoors=new Set();
function releaseDoor(v){
  if(!v||v.done)return;
  v.done=true;
  activeDoors.delete(v);
  clearTimeout(v.timer);
  try{v.source.onended=null}catch{}
  try{v.source.disconnect()}catch{}
  try{v.gain.disconnect()}catch{}
}
function stopSound(name){
  for(const v of Array.from(activeDoors)){
    if(name&&v.name!==name)continue;
    activeDoors.delete(v);
    try{v.source.stop()}catch{}
    releaseDoor(v);
  }
}
function sound(name,level){
  if(C.ui?.prefs?.mute||(typeof document!=='undefined'&&document.hidden))return;
  const vol=clamp(Number(level)||0,0,1);
  const ac=C.soundscape?.context?.();
  if(!takes.ready||!vol||ac?.state!=='running')return;
  const take=takes.get()?.[name];
  if(!take)return;
  try{
    const b=ac.createBuffer(1,take.length,R),source=ac.createBufferSource(),gain=ac.createGain();
    b.getChannelData(0).set(take);source.buffer=b;gain.gain.value=vol;
    source.connect(gain);gain.connect(ac.destination);
    const voice={name,source,gain,done:false,timer:0};
    source.onended=()=>releaseDoor(voice);
    voice.timer=setTimeout(()=>releaseDoor(voice),ceil(take.length/R*1000)+250);
    activeDoors.add(voice);
    source.start();
  }catch{}
}
C.openingTitle={titleScene,bang,lead,leave,sound,stopSound,takes:()=>takes.get()};
})();
