"use strict";
const PREFIX="antiSlopTab:";
async function setTabStatus(tabId,count){
  const safeCount=Math.max(0,Number(count)||0);
  await chrome.storage.session.set({[PREFIX+tabId]:safeCount});
  const text=safeCount>0?(safeCount>99?"99+":String(safeCount)):"";
  await chrome.action.setBadgeText({tabId,text});
  await chrome.action.setBadgeBackgroundColor({tabId,color:safeCount>0?"#d93025":"#666666"});
  await chrome.action.setTitle({tabId,title:safeCount>0?"Anti-Slop: "+safeCount+" item(s) hidden":"Anti-Slop: no slop detected"});
}
chrome.runtime.onMessage.addListener((message,sender,sendResponse)=>{
  if(message?.type==="ANTI_SLOP_STATUS" && sender.tab?.id!==undefined){ setTabStatus(sender.tab.id,message.count).catch(()=>{}); }
  if(message?.type==="ANTI_SLOP_GET_STATUS"){
    chrome.tabs.query({active:true,currentWindow:true}).then(async tabs=>{
      const tabId=tabs[0]?.id;
      const stored=tabId===undefined?{}:await chrome.storage.session.get(PREFIX+tabId);
      sendResponse({count:tabId===undefined?0:(stored[PREFIX+tabId]||0)});
    }).catch(()=>sendResponse({count:0}));
    return true;
  }
});
chrome.tabs.onActivated.addListener(async({tabId})=>{
  const stored=await chrome.storage.session.get(PREFIX+tabId);
  const count=stored[PREFIX+tabId]||0;
  await setTabStatus(tabId,count);
});
chrome.tabs.onRemoved.addListener(tabId=>chrome.storage.session.remove(PREFIX+tabId));