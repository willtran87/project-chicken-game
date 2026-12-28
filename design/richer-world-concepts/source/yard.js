// The farm as the game shows it, with birds, sails and anything a concept adds.
(() => {
'use strict';
const {C,A,P,capture,fan}=RW,Q=Math.PI/4;
const view={width:640,height:400,origin:[-19,0,-60]};
const mabel={color:0,owner:0,sex:'H',comb:1,tail:1,scarf:0},barnaby={color:2,owner:0,sex:'H',comb:1,tail:0,scarf:2};
const nap={action:'idle',frame:2,frames:8,expression:'sad',accent:{rise:-5,pitch:.06,nod:.34,spread:0,tilt:.1}};
const cheer={action:'emote',frame:4,frames:8,expression:'happy'},talk={action:'talk',frame:3,frames:8},idle={action:'idle',frame:1,frames:8},stroll={action:'walk',frame:3,frames:8};
const stand=(at,x,y,spec,pose,yaw=0,k=.4,h=0)=>at(x,y,0,1,h).sub(0,0,0,yaw,k).chicken(spec,pose);
// Friends greeting, squabbling, strolling and asleep in the sun.
function folk(at){
  stand(at,-22,18,mabel,cheer,.4,.44);stand(at,18,8,barnaby,talk,-.9,.44);
  stand(at,66,-2,fan(3),talk,1.3,.36);stand(at,88,-1,fan(8),{...cheer,expression:'angry'},-1.3,.36);
  stand(at,-70,66,fan(5),nap,.6,.36);stand(at,-54,72,fan(12),nap,-.5,.34);stand(at,-88,72,fan(9),nap,.2,.32);
  stand(at,40,60,fan(1),stroll,1.2,.36);stand(at,26,-78,fan(6),stroll,-1.2,.36);
}
function yard(dress,{birds=true,frame=view,build}={}){
  const model=C.countyModel.build(),{at}=model;
  C.farmArt.rotor(at(135,-46,-.38).sub(0,69,28),.61);
  if(birds)folk(at);
  dress?.(at,model);
  return capture(model,frame);
}
// A retired bird in copper, turning on the roof with the wind.
function vane(s,spec,k=.5){
  const from=s.list?.length;
  s.drum(P.slate,0,9,0,18,1.1);s.beam(P.amber,[-10,12,0],[10,12,0],1.2);s.ball(P.amber,0,6,0,2,2,2,1);
  return from;
}
function cup(s,m=P.amber){s.drum(P.oak,0,1.2,0,2.4,4.6);s.drum(m,0,4.5,0,5,1.2);s.drum(m,0,10,0,7,3,5.2);for(const e of [-1,1])s.beam(m,[e*5,12,0],[e*7,9,0],1.2);s.ball(m,0,13,0,4.8,1.2,4.8,1.4)}
Object.assign(RW,{yard,view,folk,stand,vane,cup,mabel,barnaby,poses:{nap,cheer,talk,idle,stroll},Q});
})();
