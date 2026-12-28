// Small, locally raymarched objects for the game controls.
(() => {
'use strict';
const C=CTL,{world,P}=C.countyArt,cache=new Map();
function render(id){
  const g=world(50,46,{scale:1.5,elevation:.32});
  const s=g.at(25,38,-.29),{box,beam,drum,ball,sub}=s;
  const {PI,cos,sin}=Math;
  if(id==='yard'){
    box(P.tile,0,13,0,29,24,26,1);
    for(let i=0;i<7;i++)box(P.wine,0,25+i*1.5,0,29-i*4,2,26);
    for(const d of [-1,1]){
      box(P.white,d*13.4,13,13,2.6,24,2.3);
      box(P.slate,d*9,29,0,23,4.3,33,.6,-d*.62);
      box(P.cream,d*9,28,16.4,23,3,2,.6,-d*.62);
    }
    box(P.cream,0,10,14,17,18,3);
    box(P.oak,0,10,16,13,16,2);
    for(const d of [-1,1])beam(P.cream,[6*d,3,17],[-6*d,16,17],2.1);
    ball(P.amber,0,25,14,3.6,3.6,1.5,1);
    box(P.wood,0,1,0,33,3,31);
  }else if(id==='match'){
    drum(P.wood,-14,17,0,37,2.1);
    ball(P.amber,-14,37,0,3.5);
    for(let i=0;i<6;i++)for(let j=0;j<4;j++)
      box((i+j)%2?P.cream:P.night,-10+i*5.6,31-j*5.65,sin(i)*2,5.9,5.8,2,.2);
    box(P.wine,-12,22,0,3,25,4);
    drum(P.amber,-14,1,0,3,6);
  }else if(id==='olympics'||id==='grounds'){
    for(const side of [-1,1]){
      beam(side===1?P.lake:P.tile,[0,15,0],[side*12,37,0],9,3);
      beam(P.white,[0,15,2],[side*12,37,2],1.6,1);
    }
    ball(P.oak,0,12,2,14,14,3);
    ball(P.amber,0,12,3,13.4,13.4,3,1);
    ball(P.wood,0,12,5,10.4,10.4,2);
    ball(P.amber,0,12,6,9.4,9.4,2,.8);
    ball(P.cream,0,11,8,4.3,5.8,1.4,2);
  }else if(id==='league'||id==='daily'){
    const m=id==='league'?P.amber:P.iron;
    for(const a of [-1,1]){
      for(let j=0;j<14;j++){
        const angle=j*PI/7;
        ball(m,a*12+6.4*cos(angle),24+6.4*sin(angle),0,1.85,1.85,1.9,1);
      }
    }
    box(P.oak,0,2,0,21,5,17,.9);
    box(m,0,4,0,19,2,15);
    drum(m,0,10,0,12,6,3);
    drum(m,0,23,0,19,5.3,12.8,.8);
    drum(m,0,33,0,3,13.8);
    drum(P.wood,0,34.5,0,1,11.6);
    ball(id==='league'?P.tile:P.violet,0,25,10,4.2,4.4,2,1);
    ball(P.cream,-1.4,27,11,1);
  }else if(id==='market'){
    box(P.wood,0,7,0,34,13,19);
    box(P.cream,0,13,0,36,2.5,21);
    for(const x of [-14,14])box(P.oak,x,18,0,2.8,33,3);
    for(let i=-3;i<=3;i++){
      const m=i%2?P.wine:P.white;
      box(m,i*5.7,30,0,5.8,3.3,24,.42,0,.28);
      ball(m,i*5.7,25.8,11,3.1,3.4,2);
      ball(i%2?P.pumpkin:P.leaf,i*4.5,16,4,3.4);
    }
  }else if(id==='egg'||id==='golden'){
    const shell=id==='egg'?P.cream:P.amber;
    drum(P.oak,0,3,0,5,16,15);
    drum(P.hay,0,6,0,3,15,14);
    ball(shell,0,20,0,12.5,16,12.5,1);
    ball(shell,0,16,0,13,11,13,1);
    for(let j=0;j<9;j++)ball(P.hay,14*sin(j*.42-1.68),7+j%3,14*cos(j*.42-1.68),4,2,3);
  }else if(id==='nest'){
    drum(P.wood,0,7,0,10,12,19);
    for(let j=0;j<16;j++){
      const a=j*PI/8;
      ball(P.hay,17*sin(a),10,17*cos(a),4.8,3.2,4,-.4);
    }
    for(let i=-1;i<=1;i++)
      ball(i===0?P.amber:P.white,i*10,20-4*Math.abs(i),i===0?-4:4,8,12,8,.5,-i*.37);
  }else if(id==='club'){
    box(P.oak,0,12,0,35,21,23,1.8);
    drum(P.wood,0,21,0,35,11,11,.7,PI/2);
    for(const x of [-13,13]){
      box(P.amber,x,11,0,3.2,22,24);
      drum(P.amber,x,21,0,3.2,12,12,.5,PI/2);
    }
    box(P.amber,0,19,11,36,3,2.8);
    box(P.amber,0,14,12,9,11,3,.6);
    ball(P.night,0,15,14,1.75,2,1);
  }else if(id==='news'){
    box(P.cream,0,16,1,30,31,6,.65,-.13);
    drum(P.white,-15,16,0,33,3.5,3.5,.4,-.13);
    const paper=sub(0,17,5,0,1,-.13);
    paper.box(P.oak,0,9,0,23,3,1);
    paper.box(P.tile,-5,-2,0,11,12,1);
    for(let i=0;i<4;i++)paper.box(P.wood,7,4-4*i,0,8,1.6,1);
    paper.box(P.oak,0,-11,0,23,1.5,1);
  }else if(id==='grain'){
    ball(P.dirt,0,14,0,15,14,13,.5);
    drum(P.cream,0,26,0,9,9,13);
    drum(P.oak,0,22,0,3,10);
    for(let i=0;i<12;i++)ball(P.amber,cos(i*2)*i*.72,31+i%3,sin(i*2)*i*.72,3.6,3,3.6,1);
    ball(P.amber,0,13,12,6,7,2);
  }
  return g.draw({readable:true}).toDataURL();
}
const KNOWN=new Set(['yard','match','olympics','grounds','league','daily','market','egg','golden','nest','club','news','grain']);
C.itemIcon=id=>{
  const key=KNOWN.has(id)?id:'egg';
  if(!cache.has(key))cache.set(key,render(key));
  return '<img class="itemIcon" alt="" draggable="false" src="'+cache.get(key)+'">';
};
})();
