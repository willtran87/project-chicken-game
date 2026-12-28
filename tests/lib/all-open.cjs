// A new farm opens its places one day at a time. Tests about those places
// start the way a returning player does, with "Show it all now" already on.
// pull-browser.cjs covers the first season without this.
const playwright=require('playwright');
for(const name of ['chromium','firefox','webkit']){
  const type=playwright[name],launch=type.launch.bind(type);
  type.launch=async(...args)=>{
    const browser=await launch(...args),context=browser.newContext.bind(browser);
    browser.newContext=async options=>{
      const made=await context(options);
      await made.addInitScript(()=>{
        try{
          const key='ctl-settings-1',prefs=JSON.parse(localStorage.getItem(key))||{};
          if(prefs.openAll===undefined)localStorage.setItem(key,JSON.stringify({...prefs,openAll:true}));
        }catch{}
      });
      return made;
    };
    return browser;
  };
}
