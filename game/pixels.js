// Chicken League • articulated SDF flock.
// Each piece lives in 3D model space. Pose the skeleton, then march camera
// rays against its fields. All views, including the backs, use the same model.
(() => {
'use strict';
const C=CTL, {sin,cos,PI,abs,max,min}=Math, cache=new Map();
const colors=s=>s.split(' ').map(v=>parseInt('ff'+v.slice(4)+v.slice(2,4)+v.slice(0,2),16));
const [buff,russet,night,snow,lilac,king,teal,rose,gold,eye,pearl,beet,down,boots]=[
 '6f3231 9c432a c85b23 e87d22 fa9d23 ffb939 ffd057 ffe491 fff5c2',
 '501933 80202b a12d23 c03e1f e36023 f78227 ff9d3c ffc054 ffe598',
 '1a132e 272040 35305a 3c4270 445782 536b94 6587a9 88b9c7 b8e2de',
 '715165 987384 b89999 d2b3a7 e9c9b0 f7dec0 ffeecf fff8e7 fffff9',
 '3d2551 57396f 755096 9165b3 ae83cd c6a2e5 e6c3fa f1dafa fff3fa',
 '671e27 992c1a c54313 e76115 f77b13 ff9f1a ffbd34 ffdf70 fff1ac',
 '13112d 1e1c43 192956 104460 0c646e 0a8682 16a794 56d4ab b0f1be',
 '58122c 841127 ac1527 d31e2a ed2d28 ff4831 ff6641 ff9360 ffc187',
 '7d3322 a14616 c96013 df7b0e fca114 ffbd1e ffd949 ffe880 fff7bb',
 '1b1228 1f1327 26182c 2c1d30 372033 492639 693039 96483e c37249',
 '9281a1 c9bbd4 f5e2d2 fff6e2 fffbde ffffff ffffff ffffff ffffff',
 '9d342c b84732 de5b40 f57550 ff8763 ff9576 ffb684 ffd494 fff9be',
 '8a4033 b95a2d e38134 f99e45 ffc164 ffda86 ffeaab fff4ca fffce0',
 '6d322a 93432a b85628 d86e1d f59420 ffac29 ffc150 ffd975 fff1ab'
].map(colors);
const teams=[
 '0f2439 12394a 15516c 127598 0998b7 12bbc7 38d4d1 65f4da bbfff9',
 '5c1127 851337 ad173e cd2442 e63e4e f75756 ff7857 ff9467 ffc38a',
 '0c3033 104835 0f6046 128459 21a86b 34c87c 6add8c 92ef96 bdf3ae',
 '301d48 51255d 692c7a 85379c 9e44b9 b95bd6 d97ef0 f7acff ffd3fe',
 '62203a 84312a ad441c ca541c e76f23 fc9331 ffb74c ffd765 ffea89',
 '151b41 252b6f 343984 3d4ca1 425fce 5575d9 6caefa 8acbff a6dbff',
 '52203d 862858 9b315e b53a6c d04e7b e6558d fa89a0 ffa0ad ffc2b7',
 '193340 214e59 2c6777 337f86 469b93 5eb9ac 7bcbc0 93e8d0 b4f1d6'
].map(colors);
const iris=colors("190f22 231426 331828 4e242c 6c322b 924124 b86124 eb9439 fbbd54");
const ink=Array(9).fill(0xff2d1928),glint=Array(9).fill(0xfff3ffff);
const unitAxes=[[1,0,0],[0,1,0],[0,0,1]];
const angles={SE:PI/4,SW:-PI/4,NE:PI*.75,NW:-PI*.75};
const add=(v,w)=>[v[0]+w[0],v[1]+w[1],v[2]+w[2]];
const rotateX=(p,a)=>[p[0],p[1]*cos(a)-p[2]*sin(a),p[1]*sin(a)+p[2]*cos(a)];
const rotateY=(p,a)=>[p[0]*cos(a)+p[2]*sin(a),p[1],p[2]*cos(a)-p[0]*sin(a)];
// Each family has a distinct value range even at the pasture's native scale.
// Presets are indexed by the permanent breed ID. The ground shadow, team
// scarf, eyes and beak use the common chicken rig.
const [jade,marigold,melon,bud,ice,glacier,thunder,mist,bolt,fire,flame,coal]=[
  '081c28 103541 10484d 106158 168463 21a46f 46c887 94e69d d1ffb9',
  '712824 a54116 d56517 f98f17 ffac21 ffc841 ffde67 ffed99 fff8d4',
  '7b204c b42e5b d83c6a f45883 ff7890 ff94a3 ffb4bc ffdadd fff4eb',
  '193c40 26502f 3d772b 68a329 8acc37 aae24b c4ee68 e0fa93 fbffb5',
  '1a2361 304491 3b6fca 4396da 61bcef 8bdbfc a9eeff ccfdff f6ffff',
  '21114a 302571 363a96 344fc3 376cd9 3697f2 4ac8ff 7ae5ff d2feff',
  '140e29 221848 30205e 453285 5544a5 675ac6 8a82e6 b4abff e0d9ff',
  '241644 36265b 513672 675285 8070ae 9a8acb b4aae9 d1cdff eae5ff',
  'b55013 e5800a ffb400 ffd40b ffeb1d fff340 fff984 fffdc7 fffff9',
  '520d36 821032 a81432 ce1c26 e6341a f7530f ff7c11 ffac16 ffd45d',
  'c32511 ed4708 ff7107 ff9310 ffb819 ffd623 ffea52 fff590 fffcd6',
  '17132c 1d1636 221d41 2d254e 393261 443e74 584d91 7868c1 a394da'
].map(colors);
const coats=[null,jade,bud,ice,coal,fire],faces=[null,jade,snow,pearl,thunder,fire];

// Swap nine-step material ramps before lighting. A scarf or beak
// sharing a ramp with plumage keeps its original colors.
const [orchid,mint,berry,lagoon,acid,indigo]=[
  '301344 53166f 8126a4 a23cd4 bc5cf0 d978ff eda5ff f9d5ff fff7ff',
  '0a3644 0e5964 0f817b 0caa8c 25d6a0 52f1bb 84ffe1 cdffed f9ffff',
  '4b0d3c 741449 9d1550 c91856 e82066 fc4284 ff77aa ffa2cb fff0f4',
  '131b56 0f3475 115294 077bbc 049cdb 14c8f0 46e8ff a1faff eeffff',
  '193338 155539 2d752b 549d15 84cf08 b4ec16 dbff4c f2ff94 fffedf',
  '100d28 1a123b 271659 392181 542bb6 6948ed 887bff bbb9ff f0eeff'
].map(colors);
function styles(sources,variants){
  return variants.map(colors=>new Map(sources.map((from,i)=>[from,colors[i]])));
}
const wardrobes=[null,
  styles([jade,teal,bud,fire,rose,marigold,gold],[
    [coal,night,mist,orchid,berry,orchid,lilac],
    [glacier,indigo,ice,lagoon,mint,ice,mint],
    [fire,berry,marigold,coal,night,marigold,gold]
  ]),
  styles([melon,teams[6],bud,teams[2],marigold,gold],[
    [lilac,orchid,mint,jade,bolt,gold],
    [bolt,king,jade,teal,king,marigold],
    [ice,lagoon,teal,indigo,melon,pearl]
  ]),
  styles([ice,glacier,pearl],[[mint,teal,pearl],[lilac,indigo,pearl],[melon,berry,snow]]),
  styles([coal,thunder,mist,bolt],[
    [night,glacier,ice,mint],[berry,fire,melon,flame],[teal,jade,night,acid]
  ]),
  styles([fire,rose,king,marigold,flame,gold],[
    [king,fire,marigold,bolt,pearl,bolt],
    [indigo,glacier,lagoon,ice,mint,ice],
    [thunder,indigo,orchid,berry,melon,lilac]
  ])
];
// Body, face, signature light, secondary material and dark trim. The
// signature light also supplies the nine values of both particle effects.
const families=[,,,,,,
  [[ice,teal,mint,pearl,lagoon],[lilac,thunder,orchid,pearl,indigo],[snow,russet,marigold,pearl,king],[melon,coal,berry,pearl,thunder]],
  [[russet,night,gold,down,eye],[teal,jade,mint,marigold,coal],[night,mist,ice,pearl,coal],[king,russet,melon,down,teal]],
  [[lagoon,mint,ice,pearl,glacier],[berry,melon,melon,snow,thunder],[jade,bud,mint,down,teal],[indigo,thunder,orchid,lilac,coal]],
  [[thunder,lilac,orchid,melon,indigo],[lagoon,pearl,mint,ice,teal],[teal,mint,acid,bud,jade],[king,snow,gold,flame,russet]],
  [[coal,mist,berry,fire,eye],[indigo,lilac,orchid,berry,coal],[night,ice,lagoon,glacier,coal],[snow,pearl,fire,gold,thunder]],
  [[bud,snow,rose,down,jade],[russet,down,marigold,snow,eye],[mist,lilac,indigo,melon,thunder],[teal,mint,acid,ice,coal]],
  [[indigo,ice,gold,pearl,thunder],[night,lilac,ice,pearl,glacier],[berry,melon,orchid,snow,indigo],[marigold,snow,melon,pearl,king]],
  [[teal,pearl,berry,gold,coal],[fire,snow,mint,bolt,indigo],[orchid,lilac,marigold,lagoon,thunder],[indigo,ice,acid,melon,coal]],
  [[indigo,thunder,orchid,gold,coal],[glacier,lagoon,ice,mint,night],[fire,king,gold,bolt,russet],[teal,jade,mint,lilac,indigo]],
  [[coal,night,flame,gold,eye],[indigo,coal,berry,melon,thunder],[night,teal,bolt,pearl,coal],[coal,indigo,lagoon,ice,night]]
];
// Ascended birds inherit their ancestors' articulated wings and tails.
function lineageDyes(species,[body,face,light,trim,dark]){
  if(species===14)return new Map([[jade,body],[teal,dark],[bud,trim],[fire,light],[rose,face],[marigold,trim],[gold,light]]);
  if(species===15)return new Map([[fire,body],[rose,face],[king,dark],[marigold,light],[flame,trim],[gold,light]]);
}
// Indexed by darkness for the hard-edged pixels in the race effects.
function inkRamp(ramp){
  return ramp.map(n=>'#'+[n&255,(n>>>8)&255,(n>>>16)&255].map(c=>c.toString(16).padStart(2,'0')).join(''));
}
const raceInks=[null,
  [fire,orchid,lagoon,berry],[melon,lilac,marigold,ice],[glacier,mint,orchid,melon],
  [bolt,mint,flame,acid],[flame,marigold,lagoon,orchid],
  ...families.slice(6).map(row=>row.map(set=>set[2]))
].map(row=>row?.map(inkRamp));
C.raceInk=b=>raceInks[b?.breed]?.[(b?.plume||0)&3];

// Render the parts in local joint coordinates. All views including extreme
// profile angles use this geometry and the same depth and lighting pass.
function dress({species,set,rooster,tail,comb,pose,hp,orient,wingAt,shape,link,ball,cycle,pulse,walk,run,joy,nod}){
  const sway=sin(cycle),beat=cos(cycle),breeze=walk?1.5:.65;
  const fan=tail-1,high=(rooster?1.5:0)+[0,-1.4,1][comb];
  const sides=[-1,1];
  const point=(mat,a,b,r,w,v=0)=>link(mat,a,b,r,w,{crystal:true,v,shine:2.5,noCast:mat===bolt});
  const horn=(mat,a,b,r,w,curve=0,v=0)=>link(mat,a,b,r,w,{curve,taper:.47,shine:1.6,v});
  const spark=(a,b,w,normal)=>link(bolt,a,b,w,6.75,{up:normal,bolt:true,v:1.2});
  if(species===1||species===14){
    // Dragon: swept paired horns, a spined serpentine tail and two bat wings.
    // A lateral wave runs down the articulated tail from root to spear tip.
    const path=[[0,4,-14],[0,6,-24],[0,6,-32],[0,9,-39],[0,15,-44],[0,22,-45],[0,28,-42],[0,32,-38]];
    for(let j=0;j<path.length;j++){
      const q=j/7,p=path[j];
      p[0]=q*(9*sin(cycle-2*q));
      p[1]+=q*(fan*2+nod*4+beat*1.7-(run?7:0)-2);
      p[2]+=q*(run?-4:0);
      const size=10.8-1.06*j;
      shape(j<3?teal:jade,pose(...p),[size,size,size],{v:j*.05});
      if(j>0&&j<6){
        horn(marigold,pose(...p),pose(p[0],p[1]+size+5-j*.88,p[2]-size*.84-3),3.65,3.8,0,.6);
      }
    }
    const [x,y,z]=path[7];
    point(gold,pose(x,y-6,z-4),pose(x+4,y+9,z+7),6.3,6.6,.95);
    for(const sign of sides){
      const H=(x,y,z)=>hp(sign*x,y,z);
      // Curved horn roots, ridged bases and narrow ivory tips.
      ball(teal,sign*12,11,-2,[8,7,8]);
      horn(marigold,H(10,10,2),H(26,25+high,-15),6.2,6.5,-.7,.5);
      horn(pearl,H(21,17+high,-7),H(27,29+high,-21),3.7,4,-.37,-.4);
      for(let j=0;j<3;j++)horn(j===0?bud:jade,H(12,6-j*5,-1),H(27-j,9-j*7,-13),5,4.7,.34,.25);
      horn(teal,H(5,9,16),H(20,12,5),3,3.7,.3,-.7);
      const hinge=wingAt(sign),flap=run?5*sin(cycle*2):joy?7*pulse:1.55*sway;
      // The sky dragon spreads its wing fingers into a tall open sail.
      const W=species===14?(x,y,z)=>hinge(x*1.15,y*.84-4,z*.89):hinge;
      const wrist=W(17,-21-flap,-6);
      const shoulder=W(4,-2,10);
      const tips=[[12,10,-9],[17,8,-23],[19,-1,-29],[22,-15,-31]];
      // Ribbed red membranes go from a high wrist to scalloped edges.
      for(let j=0;j<3;j++){
        const a=tips[j],b=tips[j+1];
        for(let k=0;k<4;k++){
          const t=(k+.5)/4;
          const far=a.map((v,l)=>v*(1-t)+b[l]*t);
          const end=W(far[0],far[1]-2*flap/3,far[2]+3*sin(t*PI));
          link(j===2?rose:fire,wrist,end,3.8,2.25,{up:[sign,0,0],curve:.26,taper:-.14,v:j*.36});
        }
      }
      link(teal,shoulder,wrist,3.7,3.4,{curve:.68});
      for(const [j,[d,m,n]] of tips.entries()){
        const end=W(d+1,m-2*flap/3,n);
        link(j===3?teal:marigold,wrist,end,1.74,1.74,{curve:.43,taper:.27});
        horn(marigold,W(d+1,m-2*flap/3-2,n+2),W(d+2,m-2*flap/3+1,n-2),1.3,1.5);
      }
      horn(gold,wrist,W(17,-26-flap,0),2.35,2.4);
      for(let j=0;j<3;j++)shape(j===1?bud:jade,W(8,3+j,8-j*6),[3.7,4.1,4.8],{v:.3});
    }
    for(let j=0;j<3;j++)horn(j===0?marigold:jade,hp(0,10,9-j*9),hp(0,21+high-j,-1-j*9),4,5,.3,.6);
  }
  if(species===2){
    // Bloom: a broad blossom seated on the crown. The petals flex around
    // their bases as the chicken bobs, and the back has a separate rosebud.
    const petalCount=8+Number(comb===2);
    const curl=breeze*sin(cycle-.9);
    for(let j=0;j<petalCount;j++){
      const t=j*2*PI/petalCount+.03*sway;
      const x=sin(t),z=cos(t);
      const end=hp(x*26,18.3-z*10+high+curl,1.2+z*21);
      link(melon,hp(x*1.8,17+high,2+z),end,7.1,4.5,
        {up:orient([0,.86,.51]),taper:-.19,curve:.32,rib:true,v:.72});
      link(teams[6],hp(0,18+high,3),hp(x*14,20-z*6+high,2+z*12),3,2.2,{up:orient([0,.86,.51]),v:.1});
    }
    ball(marigold,0,21+high,5,[10.3,6.8,9.8],{v:1.1});
    for(let j=0;j<7;j++){
      const t=j*2*PI/7;
      ball(gold,sin(t)*6,26+high-1.45*cos(t),6+cos(t)*6,[1.85,1.6,1.85],{v:2});
    }
    const stalk=(x,y,z)=>pose(x+3.6*sway,y+1.7*beat+fan*1.5-pulse*Number(joy)*3,z);
    link(jade,pose(0,3,-12),stalk(0,24,-32),5.6,5.5,{curve:-.35});
    shape(teams[6],stalk(0,22,-32),[12,13,11],{v:.62});
    for(let j=0;j<7;j++){
      const t=j*2*PI/7+.15;
      link(melon,stalk(0,13,-30),stalk(sin(t)*12,31+cos(t)*2,-33+cos(t)*11),6.4,5,
        {curve:.5,taper:-.08,v:.8});
    }
    shape(gold,stalk(0,30,-33),[6,5,6],{v:1.8});
    for(const sign of sides){
      const W=wingAt(sign);
      for(let j=0;j<3;j++){
        const mid=stalk(sign*(20-2*j),16+j*4,-36+6*j);
        link(j===1?bud:teams[2],pose(0,3,-15),mid,7,5.2,{curve:.52,taper:.22,rib:true});
        link(j===1?teams[2]:bud,W(5,1,11),W(9+j,13-j*6+curl,-11-6*j),6.7,3.7,{up:[sign,0,0],curve:.68,taper:.19,rib:true});
      }
      for(let j=0;j<5;j++){
        const t=j*2*PI/5;
        link(melon,W(10,3,3),W(12,3+9*sin(t),3+9*cos(t)),3.8,2.8,{up:[sign,0,0],v:.8});
      }
      shape(marigold,W(14.5,3,3),[2.75,3.8,3.8],{v:1.5});
      link(bud,hp(sign*10,10,-2),hp(sign*28,15+curl,-10),5.8,4.65,{taper:.28,curve:.48,rib:true});
    }
  }
  if(species===3){
    // Frost: faceted blue prisms sprout from a white down ruff. The long
    // blades rise in a rigid fan while the shorter flight feathers spread.
    point(glacier,hp(0,11,2),hp(0,31+high,-3),7.4,7.5,1.15);
    point(glacier,hp(0,8,19),hp(0,19,14),4.5,4.1,.3);
    point(glacier,pose(0,4,-16),pose(0,36+fan+beat,-41),9.7,9.3,.75);
    for(const sign of sides){
      const W=wingAt(sign);
      for(let j=0;j<3;j++){
        point(j===1?glacier:ice,hp(sign*(7+4*j),9-4*j,1),hp(sign*(13+j*7),26+high-6*j,-11),6.7,6.25,.75);
        point(j===1?ice:glacier,pose(sign*(j+3),5,-13),pose(sign*(10+7*j),33-j*9+fan*2+beat,-41+j*4),8,7,.7);
      }
      for(let j=0;j<5;j++){
        ball(j===4?ice:pearl,sign*(14+j*1.5),-10+2*j,5-4*j,[6.3,6.5,6.4],{v:.95});
        const t=j/4;
        const drift=(run?3:1)*cos(cycle-1.5*t);
        point(j%2?glacier:ice,W(5,-2,10-j),W(10,16-24*t+drift,-12-21*t),6.2,5.4,.9);
      }
      for(let j=0;j<4;j++)shape(pearl,W(7,-2,11-5*j),[5,5.6,6.1],{v:.8});
      // A star in the side of the ice crown.
      for(let j=0;j<3;j++){
        const a=j*PI/3;
        link(pearl,hp(sign*20,6+6*sin(a),6*cos(a)),hp(sign*20,6-6*sin(a),-6*cos(a)),1.1,1.15,{v:2});
      }
    }
  }
  if(species===4){
    // Storm: cumulonimbus crest, gold ear bolts and a zigzag lightning tail.
    // The layer of cloud moves at half the wing's beat frequency.
    const thunderhead=[[0,19,0,10.5],[10,16,-5,9.8],[17,13,2,6.7],[7,15,8,7.2],[0,15,11,5.7],[3,13,-13,8.6]];
    spark(pose(0,6,-19),pose(0,35+fan+1.5*beat,-46),24,[1,.16,.04]);
    for(const sign of sides){
      const W=wingAt(sign);
      for(const [x,y,z,r] of thunderhead){
        if(!x&&sign<0)continue;
        ball(mist,sign*x,y+high+sin(cycle+z*.17)*1.3,z,[r*1.09,r*.91,r],{v:z>0?-.62:.2});
      }
      // An angular lightning streak embedded in the side of the face.
      const H=(x,y,z)=>hp(sign*x,y,z);
      horn(bolt,H(7,9,16),H(18,11,8),2.2,1.6);
      spark(H(15,4,5),H(29,18,-12),12,orient([sign,.5,.5]));
      for(let j=0;j<3;j++)
        link(j===1?thunder:coal,W(3,-1,12),W(7+j,11-6*j,-22-j*4),6.3,4.8,{up:[sign,0,0],curve:.22,taper:.25,v:.2});
      spark(W(11,-3,13),W(11,10,-19),15,W.normal);
      for(let j=0;j<3;j++){
        shape(j===1?mist:thunder,pose(sign*(5+j*3),9-j*2,-23-j*3),[7.5,8.5,8.6],{v:.5});
      }
      const F=(x,y,z)=>pose(sign*(x+fan),y+1.7*beat,z);
      if(run||joy||beat>0){
        const tip=F(11,24+3*sway,-43);
        point(bolt,tip,F(14,29+3*sway,-45),1.7,2,1.4);
      }
    }
  }
  if(species===5||species===15){
    // Phoenix: long fire ribbons. Their roots follow the body while the
    // ends lag and curl independently. The wings lift high on the upstroke.
    const flare=(p,i,t)=>p+sin(cycle-t*1.7+i)*t*(run?4:2.5);
    function tongue(a,b,c,w,outer,inner){
      link(outer,a,b,w,w*.74,{curve:.53,taper:-.06,v:.65,rib:true});
      link(inner,b.map((v,j)=>v*.78+a[j]*.22),c,w*.81,w*.57,{curve:-.7,taper:.45,v:.8,shine:2});
    }
    tongue(hp(0,9,9),hp(0,21+high,1),hp(2*sway,29+high,-17),7.8,marigold,flame);
    for(const sign of sides){
      const W=wingAt(sign),H=(x,y,z)=>hp(sign*x,y,z);
      for(let i=0;i<3;i++){
        tongue(H(6+i*3,9-i*3,6),H(12+i*4,17-i*2,-3),H(10+i*6,24-i*5+high+beat,-22-i),6.8-i*.9,i===1?rose:fire,i===1?marigold:gold);
        const x=sign*(4+8*i);
        const trail=(run?6:0)+3*Number(joy)*pulse-fan;
        const middle=pose(x,flare(26-6*i,i,.58)-trail,-36+2*i);
        const tip=pose(flare(x*1.11,i,1),flare(38-9*i,i,1)-trail,-40-3*i);
        if(species===5)tongue(pose(x*.37,2,-12),middle,tip,8-i,fire,i%2?marigold:flame);
      }
      horn(flame,H(6,8,17),H(22,11,0),3.7,2.8,.28);
      const rise=(run?6:2.5)*cos(2*cycle)+7*pulse*Number(joy);
      for(let j=0;j<5;j++){
        const tip=W(11+j,12-j*7-rise,-19-j*2);
        link(j%2?king:fire,W(3,-1,10-j),tip,5.5,3.9,{curve:.82,taper:.21,up:[sign,0,0]});
        link(j%2?gold:flame,W(11,5-j*4,-2),tip,3.3,2.55,{curve:.5,taper:.26,up:[sign,0,0],v:1.1});
      }
      for(let j=0;j<3;j++)link(marigold,W(6,-3,9-j*4),W(10,9-j*3,4-j*4),3.65,2.8,{up:[sign,0,0],v:1.4,rib:true});
    }
  }
  if(!set)return;
  const [body,face,light,trim,dark]=set;
  const flow=sin(cycle-.8)*breeze,crest=high*.55;
  // Profiles use real disks with depth and a local normal. The rim,
  // inset and glints are occluded by feathers in the opposite view.
  const disk=(mat,center,n,r,d,v=0)=>shape(mat,center,[r,r,d],{axes:C.sdf.axes(n),v,shine:2.3});
  const star=(center,r,mat=light)=>{
    for(const i of [0,1]){
      const tip=i?[r,0,0]:[0,r*1.25,0];
      point(mat,add(center,tip.map(v=>-v)),add(center,tip),r*.32,r*.32,1.35);
    }
    shape(pearl,center,[r*.3,r*.3,r*.32],{v:1.5});
  };
  const hoop=(mat,at,r,w,n=16)=>{
    for(let j=0;j<n;j++){
      const v=j*2*PI/n;
      const pt=t=>at(r*sin(t),r*cos(t));
      link(mat,pt(v-.13),pt(v+2*PI/n+.13),w,w,{v:1,shine:2.4});
    }
  };
  // Head, shoulder and fan joints are shared, but the decorations have
  // separate inertia so the beat travels outward from the body.
  for(const side of sides){
    const W=wingAt(side),H=(x,y,z)=>hp(x*side,y,z);
    const T=(x,y,z)=>pose(side*x,y+fan+flow,z);
    const panel=(mat,a,b,w,depth=3,v=.5)=>link(mat,W(...a),W(...b),w,depth,
      {up:W.normal,curve:.33,taper:.2,rib:true,v});
    const drop=(mat,x,y,z,r,v=.8)=>shape(mat,W(x,y,z),[r,r,r],{v});
    switch(species){
      case 6:{
        // A hood with scalloped sleeves and three unfurling wisps.
        for(let i=0;i<3;i++){
          const u=sin(cycle-i*.85)*breeze;
          panel(i===1?light:body,[5,-1,9-i*5],[10+i*2,17-i*5+u,-5-8*i],6.2,4);
          horn(i===1?trim:light,T(4+i*4,2,-16),T(8+i*6,15-i*6+u,-43+i*5),8-i,8-i,.8);
        }
        horn(body,H(10,12,4),H(22,-10,-8),7,7,.31);
        ball(light,side*17,-6,10,[4,3,4],{v:1.5});
        const w=T(18,21+3*beat,-31);
        shape(light,w,[4.4,5.7,4.4],{v:1.8,noCast:true});
        horn(trim,w,add(w,[2*side*sway,10,-3]),3,3);
        if(side===1){
          ball(body,0,10,-5,[22.5,12.7,19]);
          horn(light,hp(0,13,1),hp(7*sway,26+crest,-24),11,10,-.52,.75);
          horn(trim,pose(0,3,-17),pose(5*beat,23+flow,-45),10,10,.64);
        }
        break;
      }
      case 7:{
        // Brass escapement mounted on the wing, plus a double wind-up key.
        const r=(x,t,d)=>W(x,3+sin(t)*d,cos(t)*d);
        disk(dark,W(9,3,0),W.normal,13.5,4);
        for(let j=0;j<8;j++){
          const t=j*PI/4+cycle*side;
          link(light,r(12,t,6),r(12,t,15.3),3,2.6,{up:W.normal,shine:2,v:1});
        }
        disk(light,W(12.5,3,0),W.normal,10.4,2.45,1);
        disk(dark,W(14,3,0),W.normal,6.2,2.4);
        drop(trim,16,3,0,3.4,1.6);
        disk(light,H(18,3,-3),orient([side,0,0]),8,5,1);
        disk(dark,H(21,3,-3),orient([side,0,0]),5,3);
        for(let j=0;j<3;j++)ball(trim,side*(5+j*4),12-j,11-j*2,[2,2,2],{v:2});
        const key=(x,y)=>T(9+x,26+y,-34-.48*y);
        hoop(light,key,8.5,2.64,10);
        if(side===1){
          link(light,pose(0,4,-13),T(0,29,-36),5,5,{shine:2.5});
          ball(dark,0,13,-2,[15,6,14]);
          ball(light,0,17,-2,[13.5,5,12],{v:.8});
          ball(body,0,21+crest,-3,[10,6,9]);
          ball(trim,0,25+crest,-3,[7,2.7,7],{v:1.5});
        }
        break;
      }
      case 8:{
        // A horizontal whale fluke and a sail of ribbed dorsal fins.
        const f=T(0,14,-34);
        link(dark,T(0,2,-13),f,9.5,7.7,{curve:.42});
        link(body,f,T(25,26+3*beat,-43),9,5,{curve:.77,taper:.28});
        horn(light,f,T(24,31+3*beat,-41),5.2,4,.55,1);
        for(let j=0;j<4;j++){
          const u=sin(cycle-j*.5)*2;
          panel(j%2?body:light,[4,1,9],[14,14-j*7+u,-9-j*6],5.5,3.2);
          horn(j%2?light:trim,H(13,7-j*3,0),H(26,15-j*6+u,-14),4.5,4,.18);
          if(side===1)horn(j%2?dark:body,hp(0,11,12-j*6),hp(0,23+crest-j,-3-j*7),5.3,7,.38,1);
        }
        for(let j=0;j<3;j++)drop(trim,10+j,3-j*2,9-5*j,3.2-j*.54,1.6);
        break;
      }
      case 9:{
        // A low tiara. Cut gems hang free of the shoulders and tail.
        const gem=(at,r,mat)=>{
          point(mat,at(-r),at(r),r*.73,r*.78,1);
          shape(trim,add(at(0),[0,0,r*.55]),[r*.24,r*.3,r*.17],{v:2});
        };
        horn(trim,H(0,10,14),H(20,14,-3),3.1,3.5,-.23,1);
        gem(y=>H(15,17+crest+y,-4),8,trim);
        gem(y=>W(11,3-y,1),12.8,light);
        for(let j=0;j<2;j++){
          const a=cycle+j*1.7;
          gem(y=>T(14+10*j,22-j*12+y+3*sin(a),-32+6*j),10-3*j,j?trim:light);
          panel(j?trim:dark,[6,5,8],[11,14-j*21,-20],5.2);
        }
        if(side===1){
          gem(y=>hp(0,21+crest+y,6),9.8,light);
          gem(y=>T(0,24+y+beat,-38),15,light);
          link(dark,T(0,2,-13),T(0,13,-34),7,6);
        }
        break;
      }
      case 10:{
        // Tall pointed ears, ivory fangs and a raised velvet cape.
        horn(body,H(11,7,0),H(24,29+crest,-9),9,7.6,-.18);
        horn(light,H(14,10,5),H(23,25+crest,-4),5,4,0,1);
        horn(pearl,H(5,-5,23),H(5,-14,24),2.6,2.4);
        horn(light,pose(side*6,10,2),T(29,29,-14),9,8,.44);
        const flap=(run?5:2)*beat;
        for(let j=0;j<4;j++){
          const tip=[14+2*j,15-j*10-flap,-12-j*5];
          panel(j%2?body:dark,[7,-7,9],tip,8,4);
          panel(light,[10,-7,9],[tip[0]+3,tip[1],tip[2]],2.3,1.9);
        }
        horn(dark,T(0,3,-10),T(12,18+beat*2,-41),8,6,.35);
        point(light,T(10,13,-34),T(14,23,-45),5,5,1);
        if(side===1)horn(body,hp(0,17,-10),hp(0,9,20),10,5,.32);
        break;
      }
      case 11:{
        // A dotted cap, pale gills and a pair of small bouncing toadstools.
        if(side===1){
          ball(trim,0,11,-2,[28.5,5.1,26]);
          ball(light,0,14,-2,[29.4,8.6,26.8]);
          ball(light,0,17+crest,-2,[23.5,11.4,21.4]);
          ball(pearl,-4,26.7+crest,1,[7.2,2.5,6.2]);
          for(let j=0;j<8;j++){
            const a=j*PI/4;
            ball(pearl,19*sin(a),22+crest*.5,17*cos(a)-2,[4.7,2.8,4.4]);
          }
        }
        const h=side>0?21:13;
        link(face,T(0,0,-15),T(11,h,-32),6,5.9,{curve:.4});
        shape(trim,T(11,h,-32),[11,4,10]);
        shape(light,T(11,h+3,-32),[11.7,7.5,10.3]);
        shape(pearl,T(12,h+9,-30),[4,2,3.7]);
        for(let j=0;j<3;j++){
          panel(j===1?body:dark,[4,1,10],[9+j,12-7*j,-13-j*5],5.7);
          drop(trim,10,6-j*3,6-5*j,3.5-j*.4);
        }
        break;
      }
      case 12:{
        // Suspended halo, a feathered cloud ruff and a constellation fan.
        if(side===1){
          hoop(light,(x,z)=>hp(x,23+crest+.12*x+beat,z-2),17.8,2.15);
          star(hp(0,20+crest,15),6.2);
          star(T(0,33,-36),8);
          link(trim,T(0,4,-17),T(0,33,-36),4.6,4.2);
        }
        for(let j=0;j<3;j++){
          ball(trim,side*(14+j*3),-7+j*3,4-j*6,[6,6,6]);
          const tip=T(12+7*j,26-j*8+sin(cycle+j)*2,-35+4*j);
          link(j===1?face:dark,T(0,3,-12),tip,6.8,5,{curve:.5,rib:true});
          star(tip,5.6-j*.5);
          panel(j===1?face:trim,[4,0,10],[11,11-j*8+flow,-17-j*6],6,3.8);
        }
        star(W(12,3,3),6.2);
        break;
      }
      case 13:{
        // A two-tone harlequin with a swinging belled crest and eye-spots.
        const suit=side>0?light:body,other=side>0?body:light;
        const tip=H(26,12+crest+3*side*beat,-10);
        link(suit,H(1,11,4),tip,9,8.3,{curve:1.68,taper:.35,v:.85});
        shape(trim,tip,[4.7,5.4,4.7],{v:1.6,shine:2.5});
        ball(suit,side*11.6,2.4,11.15,[7.8,8.5,4.65],{v:.25});
        for(let j=0;j<3;j++){
          panel(j%2?trim:suit,[5,0,7],[11,14-j*8,-12-j*6],5.6);
          const end=T(5+8*j,27-j*7+2*sin(cycle+j),-36+j*4);
          link(j%2?suit:other,T(1,1,-14),end,7,6,{curve:.68,rib:true});
          shape(j%2?other:suit,end,[6.8,7.8,5.5]);
          shape(trim,add(end,[0,3,-3]),[4.6,4.6,3.5]);
          shape(dark,add(end,[0,3.5,-5]),[2.4,2.8,2.35]);
        }
        disk(dark,W(11,3,4),W.normal,7,3);
        disk(trim,W(13,3,4),W.normal,5,2);
        drop(other,14,3,4,3.4);
        break;
      }
      case 14:{
        // An antlered sky dragon carries a radiant pearl between its horns.
        horn(trim,H(17,17,-6),H(31,18+crest,-5),3.5,3.8,.32,1);
        horn(trim,H(18,14,-3),H(20,26+crest,1),3.2,3.35,.13,1);
        horn(trim,H(8,-5,14),H(35,-10,-9),2.55,2.65,-.85,1);
        for(let j=0;j<3;j++)star(W(23,-14+j*4,-13-j*5),4.1-j*.7,trim);
        if(side===1){
          shape(trim,hp(0,22+crest,8),[7.1,7.1,7.1],{v:2.4,shine:2.8});
          hoop(trim,(x,y)=>T(x+6*sway,21+y,-40),17.8,2.25);
        }
        break;
      }
      case 15:{
        // A dark solar disk carried between the wings, behind the head.
        if(side===1){
          const n=[0,.27,-1];
          disk(trim,T(0,16,-33),n,21,5,2);
          disk(dark,T(0,16,-33),n,17.7,6.9);
          disk(light,T(0,16,-33),n,8.1,7.5,2);
          for(let j=0;j<11;j++){
            const a=(j-5)*PI/8+.065*beat,u=sin(a),v=cos(a);
            point(j%2?light:trim,T(16*u,16+16*v,-33),T(28*u,16+26*v,-31+v*6),4.3,4,1);
          }
        }
        horn(trim,H(14,8,-3),H(31,18+crest,-10),6,6,.63,1);
        for(let j=0;j<3;j++)point(trim,W(15,8-j*6,-6),W(22,12-j*8,-21-j),2.5,2.7,1.65);
        break;
      }
    }
  }
}

// Crouch on the approach, gather the toes in flight, then reach and
// absorb the landing. The course moves the root along the jump arc.
function leap(frame){
  const t=(frame-3)/14,u=max(0,min(1,t)),air=sin(PI*u);
  const squat=max(0,1-Math.abs(frame-2)/2)+max(0,1-Math.abs(frame-18)/3);
  return {rise:-5.5*squat,feet:air*9,pitch:.24*(2*u-1)*air+.09*squat,
    spread:.38+air*(.52+.34*cos(PI*(u*3-.4))),bank:.08*sin(PI*u*2),
    dip:.17*(.5-u)*air,look:0,tilt:0,tuck:2.5*squat,gape:1.4*air};
}
function sculpt(b={},opt={}){
  const rooster=b.sex==='R',pattern=b.stripe|0,comb=b.comb|0,tail=b.tail|0;
  const rawSpecies=Number(b.breed)|0,species=rawSpecies>=0&&rawSpecies<=15?rawSpecies:0;
  const plumeIdx=((Number(b.plume)||0)&3);
  const family=families[species]?.[plumeIdx]||families[species]?.[0];
  // Isolate the new materials from the source rig's remapping by identity.
  const set=species>=14&&family?family.map(r=>r.slice()):family;
  const plumage=set?.[0]||coats[species]||[buff,russet,night,snow,lilac][b.mist===2?4:b.color]||buff;
  const headColor=species?(set?.[1]||faces[species]):rooster?(plumage===night?king:plumage===buff?russet:plumage):
    plumage===buff?down:plumage;
  const fan=rooster?(plumage===lilac?night:teal):plumage;
  const ownerScarf=b.scarf??(b.owner!=null?C.ui?.s?.owners?.[b.owner]?.scarf:undefined);
  const scarf=teams[(ownerScarf??(b.owner||0))&7],items=[];
  const dyes=set?lineageDyes(species,set):wardrobes[species]?.[plumeIdx-1];
  let tint=false;
  function shape(color,center,radii,opts={}){
    if(tint&&dyes)color=dyes.get(color)||color;
    items.push({color,center,radii,axes:opts.axes||unitAxes,curve:opts.curve||0,
      taper:opts.taper||0,value:opts.v||0,shine:opts.shine?? .55,
      bolt:opts.bolt,crystal:opts.crystal,noCast:opts.noCast,bars:opts.bars||0,barsInk:plumage===night?2.9:-2.75,rib:opts.rib});
  }
  function link(color,a,b,w,h,opts={}){
    const d=b.map((x,k)=>x-a[k]);
    const m=a.map((x,k)=>x+d[k]*.5);
    const axes=C.sdf.axes(d,opts.up);
    if(opts.curve)for(let j=0;j<3;j++)m[j]+=axes[1][j]*h*opts.curve*.86;
    shape(color,m,[w,h,Math.hypot(...d)*.5],{...opts,axes});
  }
  const action=opt.action||'idle',i=opt.frame||0;
  const n=opt.frames||({walk:10,run:10,leap:21,interact:6,'quest-give':10}[action]||8);
  const cycle=i/n*2*PI,stride=sin(cycle),step=cos(cycle),pulse=sin(PI*i/max(n-1,1));
  const run=action==='run',walk=run||action==='walk',peck=action==='interact',talk=action==='talk';
  const joy=action==='emote',bow=action==='quest-give',nod=(peck?pulse**1.6:bow?pulse*.36:0);
  // Cinematic joint tracks are in model units. Both the feet and the
  // head can counter the torso's motion without stretching the sprite.
  const motion=action==='leap'?leap(i):opt.motion;
  const accent=opt.accent;
  // The cold open runs harder than the league does: a deeper lean, a longer
  // reach, time off the ground, beating wings and a scarf that streams.
  const gait=run&&opt.gait,wind=opt.wind;
  const lift=motion?.rise??(walk?(run?gait?gait.bob:3.4:1.85)*abs(stride):joy?4.3*pulse:stride*.85);
  const bounce=[0,-1.65,walk?3*abs(stride)-1:-1.3,.6,run?-3:-1.8,1.15,1.6*step,0,-1,.4,-1.7,-1.9,.8,-.6,-1.65,1.15][species];
  const base=31.6+lift-(peck?3*pulse:0)+(bounce+(accent?.rise||0))*(1-nod);
  // Pitch the body about the hips in 3D. The planted toes stay on the ground.
  const pitch=(motion?.pitch??(run? [ .146,.201,.11,.072,.232,.095,.14,.12,.21,.065,.225,.105,.085,.151,.201,.095][species]+.028*step+(gait?gait.lean+.05*cos(2*cycle+.6):0):joy?-.095*pulse:0))+(accent?.pitch||0)*(1-nod);
  const pose=(x,y,z)=>[x,base+y*cos(pitch)-z*sin(pitch),z*cos(pitch)+y*sin(pitch)];
  // The supporting foot travels backwards while the reaching foot lifts.
  for(const side of [-1,1]){
    const swing=walk?side*stride:0;
    const y=2.2+(motion?motion.feet*(1+.18*side)+(side>0&&motion.step||0):walk?max(0,side*step)*(run?gait?gait.lift:8:5)+(gait?gait.air*stride*stride:0):joy?pulse*4:0);
    const z=1+swing*(run?gait?gait.reach:14:8)+(motion?motion.feet*(side*.57-.28)-(motion.trail||0):0),x=side*9,back=motion?.trail?1:0;
    const ankle=[x,y,z],knee=pose(x,-6,1);
    link(boots,ankle,knee,2.05,2.2,{up:[1,0,0],v:-.4});
    shape(boots,ankle,[2.8,2.2,3.2]);
    for(let j=-1;j<=1;j++){
      const tip=back?[x+j*4.2+side,y-7,z-7+abs(j)*2]:[x+j*5.4+side,y-.85,z+10-abs(j)*2.7];
      link(boots,[x,y,z-1],tip,1.65,1.45,{curve:.24,taper:.23,shine:.95});
    }
    link(boots,[x,y,z+1],[x+side*1.7,y-1,z-4.2],1.45,1.1);
    if(species===3){
      // Downy boot feathers stay attached to the ankle as the feet lift.
      for(let j=-1;j<=1;j++)shape(j===0?pearl:(dyes?.get(ice)||ice),[x+3*j,y+4,z-1.5*abs(j)],[4.4,4.4,5.1],{v:1});
    }
  }
  tint=true;
  // Saddle, chest and gathered lower plumage.
  shape(plumage,pose(0,0,-3),[23,20.7,27.6],{v:-.35});
  shape(plumage,pose(0,2.5,7),[21.3,20.1,18.25],{v:.5});

  for(const side of [-1,1]){
    shape(plumage,pose(side*9.6,-10,-1),[9,10.4,12.5],{v:-.2});
    for(let j=0;j<3;j++){
      const x=side*(3+j*5.3);
      link(plumage,pose(x,6,22-j*j*.86),pose(x+side,-7+j,22.6-j*j*1.08),3.2,2.35,
        {up:[0,0,1],taper:.39,v:.65});
    }
  }
  // Independent sickle feathers sweep from the rump, through an arched
  // spine to a tapered tip. Both flanks exist, including the occluded one.
  const sweep=1.6*step+nod*4+(run?-3:0);
  if(!species)for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      if(rooster){
        const a=pose(side*(3+j*3.2),2-j,-14);
        const tip=pose(side*(4+j*6),11-j*6+tail*1.5+sweep,-45+j*3+tail);
        link(fan,a,tip,6.4,5.9,{curve:3.85-.8*j+tail*.15,taper:.31,shine:1.85,v:.25-j*.5,rib:true});
      }else{
        const a=pose(side*(3+j*2.6),0,-13);
        const tip=pose(side*(3+j*5),26-j*5.6+tail*1.5+sweep,-36+j-tail*1.5);
        link(fan,a,tip,6.3,5.8,{curve:.61,taper:.18,v:.95-j*.65,rib:true});
      }
    }
  }
  // Wings pivot at the shoulders. Lower flight feathers trail the smaller coverts.
  function wingAt(side){
    const rest=motion ? motion.spread+side*motion.bank
      : joy ? .32+pulse*(species ? .42 : 1.05)
      : gait ? gait.wing+gait.beat*sin(2*cycle)+.08*side*stride
      : walk ? (run ? .4 : .12)+.1*side*stride
      : bow ? .24*pulse : .03+.05*step;
    const open=accent?min(1.31,rest+accent.spread+side*accent.tilt):rest;
    const shift=side*(walk?2*stride:1.05*step);
    const wing=(depth,drop,z)=>pose(side*(19+depth*cos(open)+drop*sin(open)),7+depth*sin(open)-drop*cos(open)+shift,z-3);
    wing.normal=[side*cos(open),sin(open),0];
    return wing;
  }
  // The cold open can throw a wing wide: one arm, long flight feathers and a
  // row of coverts, all hinged at the shoulder.
  function openWing(side,angle,reach){
    const c=cos(angle),q=sin(angle),up=[-side*q,c,0];
    const at=(o,back,n=0)=>pose(side*(15+c*o-q*n),9+q*o+c*n,3-back);
    link(plumage,at(-6,2),at(16*reach,-1),5.6,3.4,{up,taper:.55,v:.6});
    link(plumage,at(1,8),at(15*reach,8),9.5,3,{up,v:-.7});
    for(let j=0;j<7;j++){
      const a=.12+j*.235,o=20*reach-j*2.7,b=j*1.3-2,long=(46-j*3.2)*reach;
      link(plumage,at(o,b),at(o+cos(a)*long,b+sin(a)*long,-j*.35),4.7,1.9,{up,curve:.5,rib:true,taper:.16,v:.7-j*.32,bars:pattern});
    }
    for(let j=0;j<6;j++){
      const a=.3+j*.25,o=19*reach-j*3,b=-2+j*.7,long=(24-j*1.4)*reach;
      link(plumage,at(o,b,1.6),at(o+cos(a)*long,b+sin(a)*long,2.2),4.1,2.1,{up,rib:true,taper:.3,v:1.1-j*.15});
    }
  }
  for(const side of [-1,1]){
    // In profile the far wing only muddles the outline of the head and chest.
    if(opt.profile&&side>0&&!species)continue;
    if(motion?.soar!==undefined&&!species){openWing(side,motion.soar,motion.reach??1);continue}
    if(gait?.open&&!species){openWing(side,gait.soar+gait.beat*sin(2*cycle+.5),gait.open);continue}
    const wing=wingAt(side),normal=wing.normal;
    link(plumage,wing(-.5,4,14),wing(1,8,-24),11.5,6,{up:normal,curve:.18,taper:.23,v:-.8});
    if(species){
      link(plumage,wing(4,0,13),wing(5,7,-14),9.4,5.4,{up:normal,curve:.28,taper:.21,bars:pattern});
      continue;
    }
    for(let j=0;j<4;j++){
      link(plumage,wing(3,1+j*1.8,11-j),wing(1,3+j*4,-25+4.35*j),4.65,3.35,
        {up:normal,curve:.75,rib:true,taper:.24,v:.7-j*.6,bars:pattern});
    }
    for(let j=0;j<4;j++){
      link(plumage,wing(3,-2,11-j*5.5),wing(7,10-j*1.3,5-j*5.2),4.25,2.95,
        {up:normal,taper:.34,v:1-j*.22,bars:pattern===2?1:0});
    }
  }
  tint=false;
  // Scarf with a faceted medallion, tied on one shoulder.
  if(b.owner!=null&&b.owner>=0&&opt.scarf!==false){
    const tilt=nod*1.06;
    const collar=(x,y,z)=>add(pose(0,12-7*nod,8+nod*9),rotateX([x,y-12,z-8],tilt));
    const tie=(mat,x,y,z,size,opts)=>shape(mat,collar(x,y,z),size,{...opts,axes:unitAxes.map(p=>rotateX(p,tilt))});
    tie(scarf,0,12,8,[19.6,6.6,19.5],{v:-.7});
    tie(scarf,0,13.6,8.4,[19.7,4.5,19.6],{v:.5});
    tie(scarf,-17,12.5,3,[4.9,4.4,4]);
    for(let j=0;j<2;j++){
      const blow=wind?wind.power:0,wave=wind?sin(wind.phase-j*1.3):0;
      link(scarf,collar(-17,13,2),pose(-21-j*3-3*blow*wave,13-j*5+2*sin(cycle+j)+(run?4:0)+blow*(3+7*wave),-18+j*4-15*blow),3.7,1.7,
        {curve:.75+blow*wave,taper:-.12,v:.4-j});
    }
    tie(eye,0,9.5,27.3,[5.35,5.35,1.5]);
    tie(gold,0,9.7,27.9,[4.8,4.8,1.45],{shine:2.8});
    tie(boots,0,9.85,29.2,[2.55,2.4,.42],{v:-2});
    tie(gold,0,9.85,29.65,[1.5,1.8,.4],{v:1.4});
  }
  tint=true;
  // Head joint follows the stride, pivots down to the ground to peck, and
  // looks independently of the body during pauses.
  const nodAngle=pitch-.265+nod*1.46+(motion?motion.dip:talk? .11*sin(2*cycle):walk? .07*cos(cycle*2):.025*stride)-(gait?gait.lean*.85:0)+(accent?.nod||0)*(1-nod);
  // Sight the grain with one eye, then straighten into the peck.
  const look=motion?motion.look:gait?gait.look||0:action==='idle'? .12*sin(cycle):talk? .1*step:peck? .23*(1-nod)*step:0;
  // Tuck the taller crowns into the neck as the two wings rise.
  const tuck=motion?motion.tuck:joy&&(species===1||species===2||species>=6)?pulse*2.5:0;
  const center=pose(0,24.3-27.6*nod-tuck+(rooster?2.1:0)+(walk?1.3*step:talk?stride:0)-(gait?gait.duck:0),
    10+(run?1:0)+(gait?gait.thrust+1.6*cos(2*cycle):0)+(walk?2*stride:0)+nod*(species===2||species>=6?13:18));
  const roll=(motion?.tilt||0)+(accent?.tilt||0),cr=cos(roll),sr=sin(roll);
  const orient=([x,y,z])=>rotateY(rotateX([x*cr-y*sr,y*cr+x*sr,z],nodAngle),look);
  const hp=(x,y,z)=>add(center,orient([x,y,z]));
  if(opt.anchors)opt.anchors.beak=hp(0,-6.1,26);
  const headAxes=unitAxes.map(orient);
  const ball=(color,x,y,z,radii,opts={})=>shape(color,hp(x,y,z),radii,{axes:headAxes,...opts});
  link(headColor,pose(0,5,8),center,15.6,15.6,{up:[1,0,0]});
  ball(headColor,0,0,0,[20.5,18.65,19.6],{v:.35});
  for(const side of [-1,1]){
    if(rooster)for(let j=0;j<5;j++){
      const x=side*(14.4-j*.76),z=7.5-j*4.9;
      link(headColor,hp(x,-1,z),hp(x+side*(3.4-j*.21),-16.5-j*.68,z-2),
        4.3,3.6,{up:orient([side,0,0]),curve:.6,taper:.42,v:.8-j*.45,rib:true});
    }
    ball(headColor,side*9.4,-4,3.5,[11.7,11.6,13.7],{v:.7});
    for(let j=0;j<3;j++){
      link(headColor,hp(side*(14-j),-1,5-j*6),hp(side*(20-j*.6),-11+j,-1-j*6),4.1,3.15,
        {up:orient([side,0,0]),taper:.37,v:.45-.42*j});
    }
  }
  if(species){
    dress({species,set,rooster,tail,comb,pose,hp,orient,wingAt,shape,link,ball,cycle,pulse,walk,run,joy,nod});
  }else{
    // Inherited comb lobes follow the center line of a Classic skull.
    const lobes=[3,3,5][comb]||3;
    ball(rose,0,16,2,[5,5.9,14],{v:-.55});
    for(let j=0;j<lobes;j++){
      const z=12-j*(rooster?26:21)/(lobes-1);
      const height=24+(rooster?5:0)+(comb===1?-3:0)+3*sin(PI*j/(lobes-1));
      link(rose,hp(0,13,z*.75),hp(0,height+step*.5,z-3+j*(-.5)),
        comb===1?5.5:4.8,comb===2?4.15:5.6,{up:orient([0,0,1]),taper:-.09,shine:1.35,v:.2});
    }
  }
  const blink=(action==='idle'&&i===6)||opt.expression==='happy'||(peck&&nod>.88);
  const fierce=run&&!gait?.awe||action==='leap'||opt.expression==='focused'||opt.expression==='angry';
  const asleep=opt.expression==='asleep';
  const sad=opt.expression==='sad'||opt.expression==='damaged';
  for(const side of [-1,1]){
    const normal=orient([side*.635,.16,.755]);
    const basis=C.sdf.axes(normal,orient([0,1,0]));
    const eyePos=hp(side*11.45,2.45,14.94);
    function lens(mat,x,y,z,size,v=0){
      const center=eyePos.map((a,k)=>a+x*basis[0][k]+y*basis[1][k]+z*basis[2][k]);
      shape(mat,center,size,{axes:basis,v,shine:0});
    }
    if(opt.anchors)(opt.anchors.eyes??=[]).push(eyePos);
    if(asleep){
      // Close-ups need a real lid: a soft bulge, one lash line and a set brow.
      lens(headColor,0,.4,-.5,[4.5,4.9,2.1],-.35);
      for(let j=-16;j<=16;j++)lens(ink,j*.27,-2.6+(j/16)**2*2.1,1.25-(j/16)**2*.7,[.5,.62-(j/16)**2*.2,.8]);
      link(ink,hp(side*8.6,6.1,17.2),hp(side*16.2,8.4,11.5),1.05,1.2,{up:orient([0,1,0]),v:-2.8});
    }else if(blink){
      for(let j=-1;j<=1;j++)lens(ink,j*2.2,1-j*j,1,[1.9,1.05,1.2]);
    }else{
      lens(eye,0,0,-.1,[4.7,5.85,2.25],-1.25);
      lens(set?.[2]||[iris,marigold,iris,glacier,bolt,flame][species],0,-1,.18,[4.2,4.8,2.3],species?1:.2);
      lens(ink,0,.55,.88,[species===1?2.15:species?3.4:3.9,4.15,1.88]);
      lens(glint,-1.5,2.28,2.35,[1.55,1.54,.8]);
      lens(glint,1.8,-1.32,2.58,[.65,.67,.45]);
      if(fierce||sad||rooster){
        link(fierce||sad?ink:headColor,hp(side*8.9,fierce?5.7:9.3,17.2),hp(side*16.2,sad?6:fierce?9.1:9.8,11.5),
          1.15,1.3,{up:orient([0,1,0]),v:-2.8});
      }
    }
    lens(set?.[3]||[beet,bud,melon,ice,glacier,marigold][species],side*3.5,-6.1,.96,[3.8,1.75,1.46],.7);
    if(opt.expression==='sad')lens(teal,.4,-6.1,1,[1.2,2.55,1.4],3.4);
    if(opt.expression==='damaged')lens(pearl,side*2.7,-6,1.5,[3,1.4,.32]);
    ball(set?.[2]||[rose,king,melon,glacier,thunder,rose][species],side*3.05,-10.8-(rooster?1.65:0),17,[3.8,rooster?7.3:5.3,3.9],{v:-.35,shine:1.15});
  }
  tint=false;
  const gape=max(accent?.call||0,motion?motion.gape:gait?gait.gape||0:joy||opt.expression==='surprised'?3:talk?max(0,3*sin(cycle*2)):0);
  link(boots,hp(0,-4.2,14),hp(0,-7.6-gape,27),6.4,3.2,{up:orient([0,1,0]),curve:-.22,taper:.42});
  link(eye,hp(0,-4.9,16),hp(0,-6.1,27.8),6.8,.91+gape*.3,{up:orient([0,1,0]),taper:.48,v:-2});
  link(gold,hp(0,-3.6,14),hp(0,-5.9,29.2),6.9,3.3,{up:orient([0,1,0]),curve:.23,taper:.47,shine:1.45});
  for(const side of [-1,1])ball(boots,side*3.4,-1.1,21.25,[.9,.54,1.25],{v:-3});
  return items;
}
function sprite(b={},opt={}){
  const yaw=opt.yaw??angles[opt.dir||(opt.flip?'SW':'SE')];
  const fastGfx=!!C.ui?.prefs?.fastGfx;
  const renderOpt=fastGfx&&(opt.resolution||192)>=192?{...opt,resolution:128}:opt;
  return C.sdf.render(sculpt(b,renderOpt),{...renderOpt,yaw});
}
function address(b,opt){
  const ownerScarf=b.scarf??(b.owner!=null?C.ui?.s?.owners?.[b.owner]?.scarf:undefined);
  const fastGfx=!!C.ui?.prefs?.fastGfx;
  const key=[b.id,b.owner,ownerScarf,fastGfx,b.sex,b.breed,b.plume,b.color,b.comb,b.tail,b.mist,b.stripe,opt.dir,opt.action,opt.flip,opt.frame,opt.frames,opt.expression,opt.scarf,opt.yaw,opt.elevation,opt.resolution,opt.span,opt.pivot,opt.shadow].join('/');
  return {key,fastGfx};
}
function keep(key,data){
  if(cache.size>340)cache.delete(cache.keys().next().value);
  cache.set(key,data);
}
function url(b,opt={}){
  const {key}=address(b,opt);
  if(!cache.has(key))keep(key,sprite(b,{...opt,readable:true}).toDataURL());
  return cache.get(key);
}
// Make a portrait in the background for a screen that is probably next.
function soon(b,opt={}){
  if(C.ui?.prefs?.calm||!C.studio?.order)return;
  const {key,fastGfx}=address(b,opt);
  if(!cache.has(key))C.studio.order('portrait'+key,'portrait',()=>[C.studio.likeness(b),opt,fastGfx],data=>{
    if(data&&!cache.has(key))keep(key,data);
  });
}
function chicken(b,opt={}){
  const rawSpecies=Number(b?.breed)|0,species=rawSpecies>=0&&rawSpecies<=15?rawSpecies:0;
  const plumeIdx=(Number(b?.plume)||0)&3;
  const breedLabel=species?(C.plumes?.[species]?.[plumeIdx]||'')+' '+(C.breeds?.[species]?.[0]||''):
    b?.mist===2?'Lavender':['Buff','Gold','Black','White'][b?.color]|| 'Buff';
  const desc=[b?.name||'',breedLabel.trim(),b?.stripe?'barred':'',b?.sex==='H'?'hen':'rooster'].join(' ');
  const safeDesc=C.ui?.esc?C.ui.esc(desc):String(desc).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  return '<img width="192" height="192" draggable="false" class="chicken" src="'+url(b,opt)+'" alt="'+safeDesc+'">';
}
Object.assign(C,{chicken,sculpt,sprite,spriteUrl:url,spriteSoon:soon});
})();
