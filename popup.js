const DEFAULTS={enabled:true,threshold:60};
const $=id=>document.getElementById(id);
const enabled=$("enabled"),threshold=$("threshold"),output=$("thresholdValue");
chrome.storage.local.get(DEFAULTS,data=>{enabled.checked=data.enabled;threshold.value=data.threshold;output.value=data.threshold+"/100";});
enabled.addEventListener("change",()=>chrome.storage.local.set({enabled:enabled.checked}));
threshold.addEventListener("input",()=>{output.value=threshold.value+"/100";chrome.storage.local.set({threshold:Number(threshold.value)});});
$("options").addEventListener("click",()=>chrome.runtime.openOptionsPage());