// Concept 3. Every win hangs a lantern in the old tree, and none of them ever goes out.
(() => {
'use strict';
const {C,A,P,Q,yard,view,relight,rain,race,surface,shots,L,hash,rope,stand,fan,poses}=RW;
const {sin,cos,PI,floor}=Math;
const inks=[P.amber,P.tile,P.hay,P.pink,P.teal,P.violet];
function lantern(s,m,k=1,big=false){
  s.drum(P.oak,0,0,0,3*k,2.2*k);
  s.ball(m,0,-6*k,0,(big?5.4:4.2)*k,5.6*k,(big?5.4:4.2)*k,3.6);
  s.ball(P.cream,0,-6*k,(big?3.4:2.8)*k,2.6*k,3.6*k,1.8*k,6);
  s.drum(P.oak,0,-11.6*k,0,1.8*k,2*k);
}
// The tree stands between the barn and the mill. `wins` lanterns hang in it.
function tree(at,wins,x=14,y=-46,k=3){
  A.tree(at(x,y,0,k),5);
  const s=at(x,y),r=A.makeRng(77);
  for(let i=0;i<wins;i++){
    // Spread them over the side of the crown that faces us.
    const h=(i+.5)/wins*1.35-.5,a=((i*.61803)%1-.5)*PI*.98,f=Math.sqrt(Math.max(0,1-h*h)),X=sin(a)*f*23*k,Z=cos(a)*f*20*k+3,Y=(27+h*17)*k+4;
    lantern(s.sub(X,Y,Z),inks[floor(r()*r()*inks.length)],i%9===4?1.5:1,i%9===4);
  }
  // Friends sit on the bench beneath it.
  if(wins>8){const b=at(x-4,y+18);b.box(P.wood,0,6,0,58,2.4,9);for(const e of [-24,24])b.box(P.oak,e,3,0,3,6,8);stand(at,x-20,y+19,fan(4),poses.idle,.3,.36,7);stand(at,x-2,y+19,fan(13),poses.nap,-.2,.36,7);stand(at,x+15,y+19,fan(10),poses.talk,-.6,.36,7)}
}
function strings(at){
  rope(at,-88,64,-10,96,14,{lit:1,foot:-44,z:0,step:14,k:.9,inks});
  rope(at,40,92,128,70,14,{lit:1,foot:-44,z:0,step:14,k:.9,inks});
  for(const [x,y] of [[-118,8],[-60,44],[62,40],[128,-2]]){const s=at(x,y);s.drum(P.oak,0,14,0,28,1.3);s.box(P.oak,3,27,0,9,1.6,1.6);lantern(s.sub(6,25,0),P.amber,.95)}
  // A few drift on the pond.
  for(const [x,y,m] of [[190,96,P.amber],[222,108,P.pink],[244,88,P.hay],[208,122,P.teal],[262,118,P.amber]]){const s=at(x,y,0,1,-13);s.box(P.wood,0,1,0,12,2,12,1);lantern(s.sub(0,13,0),m,.95)}
}
const farm=(wins,frame=view,extra=true)=>yard(at=>{tree(at,wins);if(extra)strings(at)},{frame});
shots['3-yard']=()=>{const {ctx}=relight(farm(64),'night',{extra:{wet:1},wetness:.62});L.vignette(ctx,1280,800,.35);return ctx.canvas};
shots['3-strip']=()=>{
  const W=1920,H=250,g=surface(W,H),w=480,labels=['First win','Season 2','Season 5','Crown'],wins=[1,9,28,90],frame={width:240,height:125,origin:[14,0,-196]};
  for(let i=0;i<4;i++){const G=yard(at=>{tree(at,wins[i]);if(i===3)strings(at)},{frame,birds:false}),{ctx}=relight(G,i?'night':'dusk');g.drawImage(ctx.canvas,i*w,0)}
  g.fillStyle='#ffe9b0';for(let i=1;i<4;i++)g.fillRect(i*w-1,0,3,H);
  g.font='28px Coop';for(let i=0;i<4;i++){const x=i*w+14;g.fillStyle='#1c0e22cc';g.fillRect(x-4,H-40,g.measureText(labels[i]).width+20,34);g.fillStyle='#fff3cf';g.fillText(labels[i],x+6,H-14)}
  return g.canvas;
};
const place=(x,y,name,o={})=>{const G=yard(at=>{tree(at,64);strings(at);for(const k of [-1,1])rope(at,x+k*20,96,x+k*150,70,12,{lit:1,foot:y+6,z:0,step:16,k:1,inks})},{birds:false,frame:{width:312,height:196,origin:[x,0,y*2]}}),{ctx}=relight(G,name,o);if(/rain/.test(name))rain(ctx,{power:.7,dim:.35});return ctx.canvas};
shots['3-place']=()=>place(300,-300,'night');
shots['3-wet']=()=>place(-246,250,'rainNight');
const two=(a,b)=>({run:[{who:'admiral',x:a,y:26,n:166,frame:5},{who:'mabel',x:b,y:84,n:196,frame:2,lift:8}]});
shots['3-race']=()=>race('night','crown',{...two(150,410),parts:{lanterns:1},cast:[['horse',3,130,.75],['horse',8,430,1.12]]});
shots['3-race2']=()=>race('dusk','backyard',{...two(130,372),hud:null,parts:{lit:1},cast:[['fan',2,390,.95],['peacock',2,390,.95],['horse',3,110,.72]]});
shots['3-race3']=()=>race('rainNight','market',{...two(150,400),hud:null,parts:{lit:1},cast:[['fox',2,140,.8],['fox',7,430,1.15]]});
})();
