// Break long collections into local views. Paging never changes a career or a market choice.
(() => {
'use strict';
const U=CTL.ui;
function pages(root,selector,size,label,search=false){
  const adaptive=typeof size==='function';
  let limit=adaptive?size():size;
  const nodes=Array.from(root.querySelectorAll(selector));
  if(!nodes.length||nodes.length<=limit&&!adaptive)return;
  const parent=nodes[0].parentElement;
  const items=nodes.filter(el=>el.parentElement===parent);
  if(items.length<=limit&&!adaptive)return;
  const bar=document.createElement('div');
  bar.className='pageStrip';
  bar.setAttribute('role','group');bar.setAttribute('aria-label',label);
  bar.innerHTML=(search?'<input type="search" aria-label="Search '+label+'" placeholder="Find…">':'')+
    '<button type="button" class="outline" aria-label="Previous page">'+U.icon('chevron-left',15)+'</button>'+
    '<span aria-live="polite"></span><button type="button" class="outline" aria-label="Next page">'+U.icon('chevron-right',15)+'</button>';
  const wrap=parent.closest('.scroller')||parent.closest('.lotgrid')||parent.closest('.alumni')||parent.closest('.bookFlock');
  if(wrap)wrap.before(bar);else items[0].before(bar);
  const [prev,next]=bar.querySelectorAll('button'),input=bar.querySelector('input');
  const key=[U.slot,U.s?.season,U.s?.day,U.s?.phase,U.tab,U.history,U.station,label,U.round,U.lotSort,U.sortSkill,U.pairBreed].join('/');
  const cache=U.pageMemory??=new Map();
  if(cache.size>80)cache.clear();
  const prior=cache.get(key);
  let page=prior?.page||0;
  if(input&&prior?.filter)input.value=prior.filter;
  function draw(){
    const needle=input?.value.trim().toLowerCase();
    const rows=needle?items.filter(el=>el.textContent.toLowerCase().includes(needle)):items;
    page=Math.max(0,Math.min(page,Math.ceil(rows.length/limit)-1));
    const start=page*limit,end=Math.min(rows.length,start+limit);
    const visible=new Set(rows.slice(start,end));
    for(const el of items)el.hidden=!visible.has(el);
    prev.disabled=!page;next.disabled=end===rows.length;
    bar.querySelector('span').textContent=rows.length?(start+1)+'–'+end+' / '+rows.length:'No matches';
    if(!needle||label==='lots')cache.set(key,{page,filter:input?.value||''});
  }
  if(adaptive){
    bar.adjustPage=()=>{
      const nextSize=size();
      page=Math.floor(page*limit/nextSize);
      limit=nextSize;bar.hidden=items.length<=limit&&!input?.value;draw();
    };
    bar.adjustPage();
  }
  if(input)input.oninput=()=>{page=0;draw()};
  prev.onclick=()=>{page--;draw()};
  next.onclick=()=>{page++;draw()};
  draw();
}
window.addEventListener('resize',()=>{
  for(const bar of document.querySelectorAll('#app .pageStrip'))bar.adjustPage?.();
});
function guide(el){
  const groups=Array.from(el.children);
  let current;
  for(const node of groups){
    if(node.tagName==='H3'){
      current=document.createElement('details');
      const summary=document.createElement('summary');
      summary.textContent=node.textContent;
      current.append(summary);node.replaceWith(current);
      const item=current;
      item.ontoggle=()=>{
        if(item.open)for(const sibling of el.children)if(sibling!==item&&sibling.tagName==='DETAILS')sibling.open=false;
      };
    }else if(current)current.append(node);
  }
}
function polish(root){
  const reveal=root.querySelector('.moreMatch');
  if(reveal)reveal.onclick=()=>{
    const on=reveal.parentElement.classList.toggle('showBirds');
    reveal.setAttribute('aria-expanded',String(on));
  };
  const instructions=root.querySelector('.guide');
  if(instructions)guide(instructions);
  pages(root,'.cashList>.row',6,'transactions',true);
  pages(root,'.farmBook>.duel',4,'opponents',true);
  pages(root,'.hallList>*',4,'alumni',true);
  pages(root,'.lotgrid>.lot',()=>innerHeight<745?2:innerWidth>=640&&innerHeight>=900?4:3,'lots',true);
  pages(root,'.counterBody .fixture',5,'results',true);
  pages(root,'.counterBody .standings tbody>tr',8,'standings',true);
  pages(root,'.counterBody .story',3,'news',true);
  pages(root,'.counterBody .panel:has([data-do^="pin:"])>.row:has([data-do^="pin:"])',5,'farms',true);
  pages(root,'.counterBody .receipts > details',()=>root.querySelector('.wonPair')?(innerHeight<745?1:innerHeight<820?2:3):6,'receipts',true);
  pages(root,'.deskPage1 .bookFlock:not(.alumni)>button',5,'pasture birds');
  pages(root,'.deskPage1 .alumni>button',6,'retired chickens',true);
}
U.polish=polish;
})();
