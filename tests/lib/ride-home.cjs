// A mini game ends with the winner carried home, over the results. This sees the
// win through as a player would, opens the results, and says what was on show.
module.exports=async p=>{
  if(!await p.evaluate(()=>!!window.CTL?.carried?.open()))return null;
  const said=()=>p.evaluate(()=>!!CTL.carried.describe()?.said);
  // Skip does nothing for the first moment, so that a last tap cannot press it.
  if(!await said()){await p.waitForTimeout(650);await p.evaluate(()=>document.querySelector('#carried .chSkip:not([hidden])')?.click())}
  await p.waitForFunction(()=>CTL.carried.describe()?.said);
  const shown=await p.evaluate(()=>({words:document.querySelector('.chWords').innerText,...CTL.carried.describe()}));
  await p.waitForTimeout(400);
  await p.evaluate(()=>[...document.querySelectorAll('#carried .chDo button')].at(-1).click());
  await p.waitForFunction(()=>!CTL.carried.open());
  return shown;
};
