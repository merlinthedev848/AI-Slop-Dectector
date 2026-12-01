const DEFAULTS={enabled:true,threshold:60};
const $=id=>document.getElementById(id);
const enabled=$("enabled"),threshold=$("threshold"),output=$("thresholdValue");
const status=$("detectionStatus"),detail=$("detectionDetail");
chrome.runtime.sendMessage({type:"ANTI_SLOP_GET_STATUS"},result=>{
  if(chrome.runtime.lastError){status.textContent="Status unavailable";detail.textContent="Try refreshing this page.";return;}
  const count=result?.count||0;
  status.textContent=count ? `${count} item${count===1?"":"s"} hidden on this page` : "No items currently hidden";
  detail.textContent=count ? "Click “Show anyway” on a hidden item to restore it." : "Detection runs on supported page content; results may take a moment.";
});
chrome.storage.local.get(DEFAULTS,data=>{enabled.checked=data.enabled;threshold.value=data.threshold;output.value=data.threshold+"/100";});
enabled.addEventListener("change",()=>chrome.storage.local.set({enabled:enabled.checked}));
threshold.addEventListener("input",()=>{output.value=threshold.value+"/100";chrome.storage.local.set({threshold:Number(threshold.value)});});
$("options").addEventListener("click",()=>chrome.runtime.openOptionsPage());