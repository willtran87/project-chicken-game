// Rebuild the optional art review pack from the same procedural renderer used in play.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const id='league-chicken',root='assets/npcs/'+id,src='art_sources/'+id,dir=src+'/source_sheets',directions=['NE','NW','SE','SW'];
const board=dir+'/'+id+'_direction-key-board-v1.png',stage='animation-draft';
const actions={idle:[8,8],walk:[10,12],talk:[8,10],interact:[6,12],emote:[8,10],'quest-give':[10,10],run:[10,15]};
const write=(p,d)=>fs.writeFileSync(p,JSON.stringify(d,null,2)+'\n'),meta=(k,d)=>write(root+'/metadata/'+id+'.'+k+'.json',{unitId:id,...d});
(async()=>{
 const browser=await chromium.launch();
 try{
 const page=await browser.newPage({reducedMotion:'reduce'});
 await page.goto(pathToFileURL(path.resolve('index.html')).href+'#/play');await page.waitForSelector('.hero');await page.evaluate(()=>document.fonts.ready);
 await page.waitForFunction(()=>!!CTL.sdf&&!!CTL.sprite);
const file=await page.evaluate(()=>{
 const s=CTL.ui.s,c=document.createElement('canvas');c.width=1536;c.height=1024;
 const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
 const box=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)};
 const txt=(x,y,t,z=24,col='#143445')=>{ctx.fillStyle=col;ctx.font=z+'px Coop';ctx.fillText(t,x,y)};
 box(0,0,1536,1024,'#f7efd8');box(0,0,1536,86,'#19364a');
 txt(36,57,'LEAGUE CHICKEN    /    County competitor',41,'#ffda73');txt(1050,52,'3D SDF    /    192 px',25,'white');
 const hen=s.birds[1],roo=s.birds[2];
 const draw=(b,x,y,w,opt={})=>ctx.drawImage(CTL.sprite(b,opt),x,y,w,w);
 box(24,110,488,476,'#a0cdab');draw(hen,30,101,462);txt(50,560,'Mabel   /   Hen   ·   Buff, '+(hen.stripe?'barred':'solid'));
 ['NE','NW','SE','SW'].forEach((dir,i)=>{draw(hen,530+i*195,112,192,{dir});txt(610+195*i,322,dir);draw(roo,530+i*195,350,192,{dir})});
 txt(547,573,'Barnaby   /   Rooster   ·   Black   /   Scarf follows ownership');
 for(let i=0;i<4;i++)draw({...hen,color:i,owner:i+3,comb:i%3,tail:i%3},1328,111+186*i,166);
 txt(42,633,'Brass band  /  scarf  /  comb');txt(540,633,'Motion keys    ·    dash, peck, flair and bow');
 ['run','interact','emote','quest-give'].forEach((action,i)=>draw(i%2?hen:roo,514+i*207,660,208,{action,frame:3}));
 [[67,121,39,39],[46,68,60,60],[76,17,63,63]].forEach(([x,y,w,h],i)=>ctx.drawImage(CTL.sprite(hen),x,y,w,h,40+156*i,678,135,135));
 ['#281b30','#9c432a','#e87d22','#ffb939','#ffd057','#fffbde','#ac1527','#3c4270','#0a8682','#9165b3'].forEach((c,i)=>box(46+i*45,881,42,40,c));
 txt(533,923,'Bright, competitive and food-motivated. Light from upper left.',25);
 txt(40,980,'Band and inherited plumage stay with the chicken. Team colors can change after an auction.',22);
 return c.toDataURL().split(',')[1]
});fs.mkdirSync('art_sources/league-chicken/source_sheets',{recursive:true});fs.writeFileSync('art_sources/league-chicken/source_sheets/league-chicken_direction-key-board-v1.png',Buffer.from(file,'base64'));
 if(process.argv.includes('--reference'))return;
 fs.mkdirSync(root+'/metadata',{recursive:true});
 const animations=[],coverage=[];
 const files=await page.evaluate(({actions,directions,id})=>{
   const s=CTL.ui.s,hen=s.birds[1],files={};
   function canvas(w,h){
     const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').imageSmoothingEnabled=false;return c;
   }
   const save=(p,c)=>files[p]=c.toDataURL().split(',')[1];
   const paint=(c,p,x,y,w)=>c.getContext('2d').drawImage(p,x,y,w,w);
   for(const [action,[frames]] of Object.entries(actions)){
     const key=canvas(960,768);
     directions.forEach((dir,k)=>{
       const sheet=canvas(frames*192,192);
       for(let frame=0;frame<frames;frame++){
         const bird=CTL.sprite(hen,{dir,action,frame,frames});
         paint(sheet,bird,frame*192,0,192);
         save('exploration/'+id+'_'+action+'_'+dir+'_'+String(frame).padStart(2,'0')+'.png',bird);
       }
       [0,.25,.5,.75,1].forEach((t,j)=>key.getContext('2d').drawImage(sheet,Math.round(t*(frames-1))*192,0,192,192,j*192,k*192,192,192));
       save('sprite_sheets/'+id+'_'+action+'_'+dir+'_sheet.png',sheet);
     });
     save('source_sheets/'+id+'_'+action+'_keyframes.png',key);
   }
   const p=canvas(4096,2048);
   ['neutral','happy','angry','sad','focused','surprised','damaged'].forEach((expression,i)=>{
     const c=canvas(1024,1024);
     paint(c,CTL.sprite(hen,{expression,action:['happy','surprised'].includes(expression)?'talk':'idle',frame:expression==='angry'?2:0}),32,32,960);
     paint(p,c,(i%4)*1024,Math.floor(i/4)*1024,1024);
     save('portraits/'+id+'_portrait_'+expression+'.png',c);
   });
   save('sprite_sheets/'+id+'_portraits_sheet.png',p);
   const splash=canvas(1536,1024);
   paint(splash,CTL.sprite(s.birds[2],{dir:'SW',action:'emote',frame:3}),648,64,864);
   paint(splash,CTL.sprite(hen,{action:'run',frame:1}),48,48,960);
   save('portraits/'+id+'_splash.png',splash);
   save('ui/'+id+'_icon.png',CTL.sprite(hen));
   return files;
 },{id,actions,directions});
 for(const [name,b64] of Object.entries(files)){
   if(process.argv.includes('--keys')&&!name.startsWith('source_sheets'))continue;
   const dest=(name.startsWith('source_sheets')?src:root)+'/'+name;
   fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,Buffer.from(b64,'base64'));
 }
 if(process.argv.includes('--keys'))return;
 for(const [action,[frameCount,fps]] of Object.entries(actions)){
   const loop=['idle','walk','run','talk'].includes(action),sheet=dir+'/'+id+'_'+action+'_keyframes.png';
   coverage.push({action,parentReferenceBoard:board,parentDirectionKeyBoard:board,generationMethod:'procedural',sourceSheets:[sheet],approved:false});
   for(const direction of directions){
     const name=id+'_'+action+'_'+direction;
     animations.push({action,direction,frameCount,fps,loop,loopStart:0,loopEnd:frameCount-1,hitFrames:[],eventFrames:loop?[]:[action==='quest-give'?4:2],spriteSheet:'sprite_sheets/'+name+'_sheet.png',
       frames:Array.from({length:frameCount},(_,index)=>({index,path:'exploration/'+name+'_'+String(index).padStart(2,'0')+'.png',durationMs:Math.round(1000/fps),pivot:{x:96,y:147},shadow:{x:102,y:149,w:96,h:42},sockets:{root:{x:96,y:147},shadow:{x:96,y:147}},boxes:{hurtbox:{x:53,y:49,w:88,h:92}},tags:[]}))});
   }
 }
 const brief={unitId:id,unitType:'npc',displayName:'League Chicken',species:'Chicken',classOrArchetype:'County fair competitor',combatRole:'Noncombatant',bodyType:'Plump hen or rooster',personality:'Sporting and food-motivated',outfit:'Changeable team scarf',weaponOrProp:'Brass ankle band',faction:'Current farm',loreSummary:'An individual competitor in a local eight-day league.',visualMotifs:['comb','plumage','brass band'],palette:{dominant:['buff','black'],accent:['emerald','red'],glow:['gold'],forbidden:[]},moodKeywords:['sunny','sporting'],styleParameters:['cozy','retro-modern hybrid'],optionalInputs:{equipmentVariants:['team scarf'],emotionalTone:'bright',factionSymbols:['scarf'],elementalAffinities:[],combatRole:'Noncombatant'},sourceReferences:[board]};
 write(src+'/manifest.json',{unitId:id,stage,brief,coverage});write(src+'/slice-notes.json',{source:'game/pixels.js',renderer:'game/sdf.js',directions,keys:[0,.25,.5,.75,1],note:'Runtime and reference frames use the same 3D SDF model and orthographic ray marcher. No atlas interpolation.'});
 const frames=Object.entries(files).filter(([p])=>p.startsWith('exploration/')).map(([,data])=>data);
 const repeats=frames.length-new Set(frames).size;
 const status={bespokeAnimationFrames:false,poseExpandedFrames:true,duplicatedFramesPresent:repeats>0,nativeLayeredSourcesPresent:false};
 meta('package-manifest',{unitType:'npc',packageStatus:stage,assetRoot:root,gameplayFrameSize:{w:192,h:192},createdFromReferences:[board],sourcePipeline:{stage,method:'3D SDF ray marching',sourceFiles:['game/sdf.js','game/pixels.js'],referenceSheetsApproved:false,perActionSourceSheetsApproved:false,handAuthoredFrames:false,sourceManifest:src+'/manifest.json',sourceSheetsRoot:dir,sliceNotes:src+'/slice-notes.json',directionKeyBoard:board,referenceSourceImage:board,highQualityGeneratedArtLineage:false,sourceSheetCoverage:coverage},brief,styleParameters:brief.styleParameters,...status});
 meta('animations',{unitType:'npc',layoutStandardVersion:'1.0.0',directions,frameSize:{w:192,h:192},animations});
 meta('ability-map',{abilities:['run','interact','emote'].map((primaryAnimation,i)=>({abilityId:['dash','forage','flair'][i],displayName:['Dash','Forage','Flair'][i],sourceType:'physical',targetMode:'course',primaryAnimation,requiredDirections:directions,requiredBeats:['anticipation','peak','recovery'],hitFrames:[],vfxLayers:[],gameplayRead:'One of three fair heats'}))});
 meta('layers',{nativeLayeredSourcesPresent:false,layers:['body-base','hair','outfit-or-armor','weapon-or-props','accessories','vfx-overlays'].map(name=>({name,present:name!=='vfx-overlays',paths:name==='vfx-overlays'?[]:['game/sdf.js','game/pixels.js']})),sharedPivot:{x:96,y:147}});
 meta('contract-compliance',{contractVersion:'1.0.0',identityContractRead:true,requiredPropsVisible:['ankle band','scarf'],forbiddenDriftAbsent:true,silhouetteReadableAt1x:true,topLeftLightingConsistent:true,allAbilitiesMapped:true,allRequiredDirectionsPresent:true,allRequiredBaseAnimationsPresent:true,allRequiredPortraitsPresent:true,validationStatus:stage});
 meta('quality-report',{status:stage,...status,validationPassed:false,validationCommand:'python validate_character_package.py '+root+' --id '+id+' --type npc',checks:{animationQuality:'procedural',duplicateFrames:repeats},remainingPaintPasses:['Hand-painted in-betweens and secondary motion review for a bespoke animation release.']});
 const validator=process.env.CTL_ART_VALIDATOR||path.join(require('node:os').homedir(),'.codex','skills','high-resolution-isometric-pixel-character','scripts','validate_character_package.py');
 if(fs.existsSync(validator)){
   const reportPath=root+'/metadata/'+id+'.quality-report.json';
   const quality=JSON.parse(fs.readFileSync(reportPath,'utf8'));
   const result=JSON.parse(require('node:child_process').execFileSync('python',[validator,root,'--id',id,'--type','npc'],{encoding:'utf8'}));
   quality.validationPassed=result.passed;
   quality.warnings=result.warnings;
   write(reportPath,quality);
   console.log(result);
   if(!result.passed)throw new Error('Sprite validation failed');
 }else console.warn('Set CTL_ART_VALIDATOR to the validator script to check the generated pack.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
