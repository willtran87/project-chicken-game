// The same dry effects and three volume buses as the Olympics. Convert lane
// distances back into timestamps so a faster bird reaches each prop first.
(()=>{
'use strict';
const C=globalThis.CTL;
function sheet(m,birds,orders,start,end){
  if(!(end>start))return [];
  const {intro,heat,launch,run,finish,travel}=C.leagueMotion;
  const cues=[],course=C.courses[m.course],mud=course.ground==='Mud';
  const add=(ms,name,level,pan=0,pitch=1,channel='birds')=>{
    if(ms>=start&&ms<end)cues.push({at:(ms-start)/(end-start),name,level,pan,pitch,channel});
  };
  add(50,'knock',.39,-.14,.88,'volume');
  add(290,'murmur',.36,-.3,1.06);
  add(590,'scuff',.28,.3,1.2);
  m.heats.forEach((winner,k)=>{
    const base=intro+k*heat;
    if(base<start||base>=end)return;
    const lead=Number(winner!==m.a),beat=C.beatKeys[m.course][k],skill=course.heats[k];
    const close=Math.abs(m.rolls[k]-m.p[k])<=2;
    const when=t=>base+heat*(launch+run*t);
    const calls=orders[k],both=calls.every(o=>o&&!o.carry);
    for(const j of [0,1]){
      const pan=j?.42:-.42,style=calls[j]?.style,pitch=j?1.08:.93;
      const voice=(t,name,level,tone=1)=>add(when(t),name,level,pan,pitch*tone);
      const fx=(t,name,level,tone=1)=>add(when(t),name,level,pan,pitch*tone,'volume');
      if(style&&!calls[j].carry){
        const blast=base+24+(both&&j?85:0);
        add(blast,'whistle',both?.15:.22,pan,style==='pace'?.8:pitch,'volume');
        if(style==='sprint')add(blast+144,'whistle',.16,pan,1.18,'volume');
      }
      switch(style){
        case 'whistle': voice(.135,'cluck',.53);fx(.16,'air',.27,1.3);break;
        case 'sprint': fx(0,'air',.56,.86);voice(.06,'flurry',.69,1.12);break;
        case 'pace': voice(.09,'murmur',.35);break;
        case 'focus': fx(.055,'wind',.26,1.77);fx(.30,'pop',.36);voice(.35,'flutter',.44);break;
        case 'counter': case 'parry':
          voice(.145,'skid',.45);
          fx(.31,'knock',.53);
          if(style==='parry'){fx(.31,'thump',.79,.83);fx(.332,'twang',.52,1.34)}
          voice(.345,'flap',.55,1.24);break;
        case 'signature': voice(.105,'flap',.62);fx(.135,'air',.34,.85);break;
        case 'steady': fx(.035,'pop',.28,1.14);voice(.06,'flutter',.38,1.21);break;
        case 'tired': voice(.01,'scuff',.49,.84);voice(.073,'murmur',.66,.74);break;
      }
      function cross(d){
        let lo=0,hi=1;
        for(let i=0;i<14;i++){
          const mid=(lo+hi)*.5;
          if(travel(m,k,j,lead===j,mid,0,calls[j])<d)lo=mid;
          else hi=mid;
        }
        return hi;
      }
      // Sample every other planted foot. Keep the air over the jump quiet.
      for(let n=1+j;n<20;n+=2){
        const d=n*C.yardFX.stepLength/C.trackArt.leg;
        if(Math.abs(d-.5)<(skill===0?.16:.125)||d>=travel(m,k,j,lead===j,1,0,calls[j]))continue;
        const t=cross(d);
        voice(t,mud&&n%4<2?'squelch':'step',mud?.16:style==='pace'?.32:.25,.94+n%5*.05);
      }
      const contact=cross(.5);
      if(skill===0){
        if(beat==='plank'){
          fx(cross(.42),'creak',.39,1.26);fx(contact,'knock',.44);
        }else{
          voice(cross(.388),'flap',.52,1.26);
          if(beat==='paperbag')fx(contact,'brush',.57);
          const land=cross(.612);
          fx(land,beat==='puddle'?'splash':'thump',.55);
          voice(land+.01,mud?'slosh':'scuff',.36,1.26);
        }
      }else if(skill===1){
        voice(cross(.39),mud?'squelch':'scratch',.44,1.2);
        voice(contact,'tap',.63,1.1);
        fx(contact+.035,beat==='switch'?'stick':mud?'slosh':'hay',.36,1.25);
      }else{
        voice(cross(.39),'flutter',.52,1.27);
        if(beat==='photo'){fx(contact,'stick',.52);fx(contact+.032,'stone',.32)}
        else if(beat==='apple')fx(contact,'pop',.34);
        else voice(contact,'buck',.41);
      }
    }
    const line=base+finish*heat;
    add(line,close?'stick':'knock',.45,0,1.32,'volume');
    add(line+40,close?'cheer':'applause',close?.4:.24,0,1.09+k*.08,'crowd');
    const tone=(birds[lead].sex==='R'?.85:1.04)+k*.047;
    add(line+95,close?'squawk':skill===1?'buck':'cluck',.55,lead?.34:-.34,tone);
  });
  const podium=intro+3*heat;
  add(podium,'thump',.7,0,.94,'volume');
  add(podium+48,'cheer',.51,0,1,'crowd');
  add(podium+390,'buck',.56,m.winner===m.a?-.4:.4);
  add(podium+1030,'tap',.36,.28);
  add(podium+1200,'tap',.32,-.28,1.16);
  return cues.sort((a,b)=>a.at-b.at);
}
C.leagueAudio={sheet};
})();
