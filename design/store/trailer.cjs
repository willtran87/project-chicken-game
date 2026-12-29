// Cuts the trailer: node design/store/trailer.cjs <folder with the clips>   Needs Playwright and FFmpeg.
// The music is the opening film's own score without the film's sound effects. It runs at
// 120 beats a minute, so every cut below falls on a half beat.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const dir=path.resolve(process.argv[2]),root=path.resolve(__dirname,'../..'),at=(...p)=>path.join(dir,...p);
// Each part of the score [from, to], and the pictures on it [clip, from second, length, words].
// Words sit at the lower left, or higher up where the game has something there.
const PLACE={'Run the farm':'left:0;right:0;text-align:center;top:150px','Raise your own line':'left:0;right:0;text-align:center;top:96px'};
const CUT=[
  {score:[39,45],show:[['gold',.8,2,'Pick your runner'],['gold',3.1,2],['gold',6,2]]},
  {score:[23,29],show:[['sale',.45,6,'Outbid the county']]},
  {score:[14.5,18.5],show:[['hatch',.9,4,'Raise your own line']]},
  {score:[4.5,8.5],show:[['farm',.6,2.5,'Run the farm'],['lineup',.4,1.5]]},
  {score:[29.25,34.25],show:[['flight',.4,2,'Play the fair'],['rain',.9,3]]},
  {score:[43,47.5],show:[['night',.4,4.5,'Win the Golden Egg']]},
  {score:[47.5,55],show:[['night',4.9,1.85],['tug',.5,1.73],['title',0,3.92]]}
];
function score(){
  const file=at('score.wav');if(fs.existsSync(file))return file;
  let src=fs.readFileSync(path.join(root,'design','mix-opening.cjs'),'utf8');
  const swap=(a,b)=>{if(src.split(a).length!==2)throw Error('The score has changed near: '+a);src=src.replace(a,b)};
  swap("const root=path.join(__dirname,'..'),","const root=process.cwd(),");swap('const peep=','let peep=');
  swap('// 0.0 First light.','thunder=water=flame=peep=shutter=boot=()=>{};\n// 0.0 First light.');
  swap("file('design','first-flight.wav'));\n","process.argv[2]);return;\n");
  // `return` needs a function around the whole piece.
  fs.writeFileSync(at('score.cjs'),'(()=>{'+src+'\n})();');execFileSync(process.execPath,[at('score.cjs'),file],{cwd:root,stdio:'inherit'});return file;
}
async function words(){
  const list=[...new Set(CUT.flatMap(c=>c.show.map(s=>s[3])).filter(Boolean))],b=await chromium.launch(),p=await b.newPage({viewport:{width:1920,height:1080}});
  const font=fs.readFileSync(path.join(root,'assets','coop-bold.woff2')).toString('base64'),out={};
  for(const [i,text] of list.entries()){
    await p.setContent('<style>@font-face{font-family:coop;src:url(data:font/woff2;base64,'+font+')}*{margin:0}body{width:1920px;height:1080px;position:relative}p{position:absolute;'+(PLACE[text]||'left:96px;bottom:118px')+';font:96px/1 coop;color:#fff3c2;-webkit-text-stroke:18px #180b22;paint-order:stroke fill}</style><p>'+text+'</p>');
    await p.evaluate(()=>document.fonts.ready);out[text]=at('words-'+i+'.png');await p.screenshot({path:out[text],omitBackground:true});
  }
  await b.close();return out;
}
(async()=>{
  const music=score(),plate=await words(),inputs=[],parts=[],sounds=[];let n=0,now=0;
  const input=(...a)=>{inputs.push(...a);return n++};
  const track=input('-i',music);
  for(const {score:[from,to],show} of CUT){
    const length=to-from,shown=show.reduce((v,s)=>v+s[2],0);
    for(const [i,[clip,start,seconds,text]] of show.entries()){
      const last=i===show.length-1,long=last?seconds+length-shown:seconds,v=input('-i',at(clip+'.mp4')),tag='v'+parts.length;
      let line='['+v+':v]trim=start='+start+':duration='+long+',setpts=PTS-STARTPTS,fps=60,format=yuv420p,setsar=1,tpad=stop_mode=clone:stop_duration=2,trim=duration='+long;
      if(text){const w=input('-loop','1','-t',String(long),'-i',plate[text]),show=Math.min(long,2.4);
        line+='[b'+tag+'];['+w+':v]fps=60,format=rgba,fade=in:st=0.12:d=0.16:alpha=1,fade=out:st='+(show-.2)+':d=0.2:alpha=1[w'+tag+'];[b'+tag+'][w'+tag+']overlay=eof_action=pass:format=auto,format=yuv420p,trim=duration='+long}
      parts.push(line+'['+tag+']');
    }
    const s='a'+sounds.length;sounds.push('['+track+':a]atrim='+from+':'+Math.min(to,54.6)+',asetpts=PTS-STARTPTS,afade=in:d=0.012,afade=out:st='+(length-.02)+':d=0.02,apad,atrim=duration='+length+'['+s+']');
    now+=length;
  }
  const graph=[...parts,parts.map((_,i)=>'[v'+i+']').join('')+'concat=n='+parts.length+':v=1:a=0,fade=out:st='+(now-.6)+':d=0.6[v]',...sounds,sounds.map((_,i)=>'[a'+i+']').join('')+'concat=n='+sounds.length+':v=0:a=1,loudnorm=I=-14:TP=-1:LRA=11,aresample=48000[a]'].join(';');
  const out=process.env.OUT||path.join(__dirname,'trailer.mp4');
  execFileSync('ffmpeg',['-v','error','-y',...inputs,'-filter_complex',graph,'-map','[v]','-map','[a]','-c:v','libx264','-preset','faster','-crf','15','-maxrate','24M','-bufsize','48M','-profile:v','high','-threads','10','-c:a','aac','-b:a','192k','-movflags','+faststart',out],{stdio:'inherit',maxBuffer:1e8});
  // Steam wants the poster to be a frame of the film itself.
  execFileSync('ffmpeg',['-v','error','-y','-ss','3.4','-i',out,'-frames:v','1',out.replace(/\.mp4$/,'-poster.png')]);
  console.log('Trailer: '+now.toFixed(2)+' s, '+(fs.statSync(out).size/2**20).toFixed(1)+' MB');
})().catch(e=>{console.error(e.message.split('\n').slice(0,6).join('\n').slice(0,1500));process.exit(1)});
