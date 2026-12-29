// The profile is a live view of the same pose used by the yard and race.
(() => {
'use strict';
const C=CTL,U=C.ui;
const home=Math.PI/4,iso=Math.atan(Math.SQRT1_2);
function viewer(b){
  const button=(step,icon,label)=>'<button type="button" data-turn="'+step+'" aria-label="'+label+'" title="'+label+'">'+U.icon(icon)+'</button>';
  return '<div class="modelView" data-model="'+b.id+'">'+
    '<canvas width="240" height="240" tabindex="0" role="img" aria-label="3D view of '+U.esc(b.name)+'. Drag or use the arrow keys to rotate and tilt. Home resets the view."></canvas>'+
    '<small><span class="byHand">Drag to turn</span><span class="byPad">'+(C.pad?.glyph('rs')||'')+' Turn</span></small><div class="turnButtons">'+
    button(-1,'chevron-left','Turn left')+button(0,'rotate-ccw','Reset view')+button(1,'chevron-right','Turn right')+'</div></div>';
}
function bindViewer(container){
  const view=container?.querySelector('.modelView');
  if(!view)return;
  const canvas=view.querySelector('canvas');
  if(!canvas)return;
  const ctx=canvas.getContext('2d'),bird=U.s?.birds?.[view.dataset.model];
  if(!ctx||!bird)return;
  const tone=(((Number(view.dataset.model)|0)%5)+5)%5;
  canvas.style.backgroundImage='url('+C.paddock(tone)+')';
  const model=C.sculpt(bird);
  let yaw=home,elevation=iso,drag=null,request=0;
  function paint(){
    request=0;
    if(!canvas.isConnected)return;
    const frame=C.sdf.render(model,{yaw,elevation,resolution:canvas.width,span:118,pivot:.8});
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(frame,0,0);
  }
  function orbit(angle,tilt){
    yaw=angle%(2*Math.PI);
    elevation=Math.max(.24,Math.min(.9,tilt));
    if(!request)request=requestAnimationFrame(paint);
  }
  function turn(step){
    if(step)orbit(yaw+step*home,elevation);
    else orbit(home,iso);
  }
  for(const button of view.querySelectorAll('button'))button.onclick=()=>turn(Number(button.dataset.turn));
  canvas.onkeydown=e=>{
    switch(e.key){
      case 'ArrowLeft':turn(-1);break;
      case 'ArrowRight':turn(1);break;
      case 'ArrowUp':orbit(yaw,elevation+.1);break;
      case 'ArrowDown':orbit(yaw,elevation-.1);break;
      case 'Home':turn(0);break;
      default:return;
    }
    e.preventDefault();
    e.stopPropagation();
  };
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,elevation};
    try{canvas.setPointerCapture(e.pointerId)}catch{}
  };
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const k=1/(canvas.clientWidth||canvas.width||240);
    orbit(drag.yaw+(e.clientX-drag.x)*k*Math.PI*1.65,drag.elevation+(drag.y-e.clientY)*k);
  };
  const release=e=>{if(drag&&(!e||drag.id===e.pointerId))drag=null};
  canvas.onpointerup=canvas.onpointercancel=release;
  canvas.onlostpointercapture=()=>{drag=null};
  paint();
}
Object.assign(C,{viewer,bindViewer});
})();
