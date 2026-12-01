const defaults = { minWords: 85, hide: true, excludedDomains: [] };
const $ = id => document.getElementById(id);
chrome.storage.local.get(defaults, data => {
  $("minWords").value = data.minWords;
  $("hide").checked = data.hide;
  $("excludedDomains").value = (data.excludedDomains || []).join("\n");
});
$("save").addEventListener("click", () => {
  const minWords = Math.max(30, Math.min(1000, Number($("minWords").value) || 85));
  const excludedDomains = $("excludedDomains").value.split("\n")
    .map(s => s.trim().toLowerCase()).filter(Boolean);
  chrome.storage.sync.set({ minWords, hide: $("hide").checked, excludedDomains }, () => {
    $("status").textContent = "Saved";
    setTimeout(() => $("status").textContent = "", 1800);
  });
});