// Rebuild the SDF terrain and animated spectator layers without a save.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const {spawnSync}=require('node:child_process');
(async()=>{
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage();
    await p.evaluate(()=>{window.CTL={}});
    for(const name of ['sdf','world','models','pixels','pasture','landscape','league-art','village','county-model'])
      await p.addScriptTag({path:path.resolve(__dirname,'../game/'+name+'.js')});
    const terrain=await p.evaluate(()=>CTL.countyModel.draw().toDataURL().split(',')[1]);
    const crowd=await p.evaluate(()=>{
      const {build,crowd:{frames,columns,w,h,tiles}}=CTL.countyModel;
      const d=CTL.countyArt.iso.density,sheet=document.createElement('canvas');
      sheet.width=columns*w*d;sheet.height=Math.ceil(frames/columns)*h*d;
      const ctx=sheet.getContext('2d'),rest=[];
      // Render through the real depth buffer, including the roof, posts and
      // adjacent trees. Leave space up-light for the longest shadow tap.
      const pad=56;
      for(let f=-1;f<frames;f++){
        const world=build(f<0?null:f);
        tiles.forEach(([x,y,width,height,u,v],i)=>{
          const crop=world.draw({width:width+pad,height:height+pad,
            origin:[x+(width-pad)/2,0,2*y+height-pad]});
          const img=crop.getContext('2d').getImageData(pad*d,pad*d,width*d,height*d);
          const pixels=new Uint32Array(img.data.buffer);
          if(f<0){rest.push(pixels);return}
          // Keep only changes from the still terrain, including cast shadows
          // and the parts of a seat revealed as a bird turns.
          for(let j=0;j<pixels.length;j++){
            if(pixels[j]===rest[i][j])pixels[j]=0;
            else if(j<img.width||j>=pixels.length-img.width||j%img.width===0||j%img.width===img.width-1)
              throw Error('Spectator or shadow clipped in tile '+i+' at frame '+f);
          }
          ctx.putImageData(img,(f%columns*w+u)*d,(Math.floor(f/columns)*h+v)*d);
        });
      }
      return sheet.toDataURL().split(',')[1];
    });
    for(const [name,data] of [['county',terrain],['spectators',crowd]]){
      const out=path.resolve(__dirname,'../assets/'+name+'.png');
      // Chromium favours fast encoding. Recompress losslessly for the
      // offline bundle when the existing preview tools are available.
      const png=Buffer.from(data,'base64');
      const packed=spawnSync('ffmpeg',['-v','error','-i','pipe:0','-frames:v','1',
        '-c:v','png','-compression_level','9','-pred','none','-f','image2pipe','pipe:1'],
        {input:png,maxBuffer:png.length,windowsHide:true});
      fs.writeFileSync(out,packed.status===0?packed.stdout:png);
      console.log('Rendered '+fs.statSync(out).size+' bytes of '+name+'.');
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
