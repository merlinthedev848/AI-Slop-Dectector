const defaults = { enabled: true, threshold: 48 };
const enabled = document.getElementById("enabled");
const threshold = document.getElementById("threshold");
const output = document.getElementById("thresholdValue");
chrome.storage.local.get(defaults, data => {
  enabled.checked = data.enabled;
  threshold.value = data.threshold;
  output.value = data.threshold + "/100";
});
enabled.addEventListener("change", () => chrome.storage.sync.set({ enabled: enabled.checked }));
threshold.addEventListener("input", () => {
  output.value = threshold.value + "/100";
  chrome.storage.sync.set({ threshold: Number(threshold.value) });
});
document.getElementById("options").addEventListener("click", () => chrome.runtime.openOptionsPage());