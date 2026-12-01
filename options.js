const DEFAULTS={minWords:85,excludedDomains:[]};
const $=id=>document.getElementById(id);
chrome.storage.local.get(DEFAULTS,data=>{$("minWords").value=data.minWords;$("excludedDomains").value=(data.excludedDomains||[]).join("\n");});
$("save").addEventListener("click",()=>{
  const minWords=Math.max(40,Math.min(1500,Number($("minWords").value)||85));
  const excludedDomains=$("excludedDomains").value.split("\n").map(v=>v.trim().toLowerCase().replace(/^https?:\/\//,"").replace(/^www\./,"").split("/")[0]).filter(v=>/^[a-z0-9.-]+$/.test(v)&&v.includes("."));
  chrome.storage.local.set({minWords,excludedDomains},()=>{$("status").textContent="Settings saved";setTimeout(()=>$("status").textContent="",1800);});
});