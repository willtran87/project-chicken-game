// Concept 1. A season is one long day. Day 1 opens at dawn and Fair night is lamplit.
(() => {
'use strict';
const {C,A,P,Q,yard,view,relight,rain,race,surface,capture,cup,stand,poses,shots,L}=RW;
const heroes=[{color:0,owner:0,sex:'H',comb:1,tail:1},{color:3,owner:0,sex:'R',comb:2,tail:1},{color:1,owner:0,sex:'R',comb:2,tail:2},{color:2,owner:0,sex:'H',comb:1,tail:2}];
// Retired birds stand on the roofs in copper, and their shadows cross the yard.
function roof(at,model){
  const vane=(s,b,yaw,k)=>{
    s.drum(P.slate,0,8,0,16,1);s.beam(P.slate,[-9,11,0],[9,11,0],1.1);s.beam(P.slate,[0,11,-9],[0,11,9],1.1);s.ball(P.amber,0,5,0,1.9,1.9,1.9,1);
    const n=model.list.length;s.sub(0,15,0,yaw,k).chicken(b,{action:'leap',frame:4,frames:8});
    for(const o of model.list.slice(n)){o.color=P.amber;o.value=(o.value||0)*.3+.2}
  };
  const barn=at(-137,-60,Q,1.33);
  vane(barn.sub(0,67,-36),heroes[1],1.1,.36);vane(barn.sub(0,67,34),heroes[0],1.1,.36);
  vane(at(135,-46,-.38).sub(0,96,0),heroes[2],1.3,.44);
  // Cups stand along the sill by the doors.
  for(let i=0;i<4;i++)cup(at(-96+i*11,-14+i*5.5,Q,.9),i===2?P.slate:P.amber);
}
let G;const farm=()=>G??=yard((at,model)=>{
  roof(at,model);
  // Mabel and Barnaby look up at the old champion's shadow as it crosses the yard.
  stand(at,20,22,RW.mabel,poses.cheer,1.1,.44);stand(at,122,12,RW.barnaby,poses.talk,-1.2,.44);
  for(const [x,y,n,p,t] of [[-70,66,5,poses.nap,.6],[-54,72,12,poses.nap,-.5],[-88,72,9,poses.nap,.2],[30,66,3,poses.talk,1.3],[52,67,8,poses.cheer,-1.3],[26,-78,6,poses.stroll,-1.2],[-60,14,1,poses.stroll,.8]])stand(at,x,y,RW.fan(n),p,t,.36);
},{birds:false});
const lamps=[];
shots['1-yard']=()=>{const {ctx}=relight(farm(),'dusk',{extra:{sun:RW.sunAt(-1.15,.52)}});L.vignette(ctx,1280,800,.3);return ctx.canvas};
// Eight days, one yard: each slice is a day later.
shots['1-strip']=()=>{
  const names=['dawn','dawn','noon','noon','gold','gold','dusk','night'],mid=[{},{mist:.2,lit:[1.12,1,.88],shade:[.66,.72,.96]},{},{sun:RW.sunAt(-.9,.72)},{},{lit:[1.18,.93,.62],shade:[.6,.52,.8]},{},{}];
  const W=1920,H=250,g=surface(W,H),n=8,w=W/n,frame={width:120,height:125,origin:[122,0,-124]};
  const S=yard((at,model)=>{roof(at,model);stand(at,92,-8,RW.mabel,poses.cheer,.4,.44)},{frame,birds:false});
  const fair=yard((at,model)=>{roof(at,model);stand(at,92,-8,RW.mabel,poses.cheer,.4,.44);RW.rope(at,64,66,128,60,8,{lit:1,foot:-20,z:0,step:13,k:.95});RW.rope(at,128,60,190,66,8,{lit:1,foot:-20,z:0,step:13,k:.95})},{frame,birds:false});
  for(let i=0;i<n;i++){
    const {ctx}=relight(i===7?fair:S,names[i],{extra:mid[i]});
    g.drawImage(ctx.canvas,i*w,0);
  }
  g.fillStyle='#ffe9b0';for(let i=1;i<n;i++)g.fillRect(i*w-1,0,3,H);
  g.font='28px Coop';g.textBaseline='alphabetic';for(let i=0;i<n;i++){const s='Day '+(i+1),x=i*w+12;g.fillStyle='#1c0e22cc';g.fillRect(x-4,H-40,g.measureText(s).width+20,34);g.fillStyle='#fff3cf';g.fillText(s,x+6,H-14)}
  return g.canvas;
};
const place=(x,y,name,o={},dress)=>{const S=yard(dress,{birds:false,frame:{width:312,height:196,origin:[x,0,y*2]}}),{ctx}=relight(S,name,o);if(/rain/.test(name))rain(ctx,{power:.8});return ctx.canvas};
shots['1-place']=()=>place(300,-300,'dawn');
shots['1-wet']=()=>place(-246,250,'rain');
const two=(a,b)=>({run:[{who:'admiral',x:a,y:26,n:166,frame:5},{who:'mabel',x:b,y:84,n:196,frame:2,lift:8}]});
shots['1-race']=()=>race('dawn','backyard',{...two(130,372),cast:[['horse',3,110,.72],['horse',8,372,1.12]]});
shots['1-race2']=()=>race('gold','county',{hud:null,...two(150,400),cast:[['fan',2,440,1.05],['peacock',2,440,1.05],['fox',3,150,.8]]});
shots['1-race3']=()=>race('night','crown',{hud:null,...two(150,400),cast:[['horse',3,130,.75],['horse',8,430,1.1]]});

})();
