(() => {
  "use strict";
  const DEFAULTS = {
    enabled: true,
    threshold: 48,
    minWords: 85,
    hide: true,
    excludedDomains: []
  };
  const SELECTORS = [
    "article", "[role='article']", ".post-content",
    ".entry-content", ".article-content", ".article-body",
    ".blog-post", "[data-testid='tweet']",
    "[data-testid*='post-container']"
  ].join(",");
  const processed = new WeakSet();
  let settings = { ...DEFAULTS };
  let scanTimer = null;

  const wordCount = value => (value.match(/[\p{L}\p{N}']+/gu) || []).length;
  const host = location.hostname.toLowerCase().replace(/^www\./, "");
  const excluded = () => (settings.excludedDomains || []).some(d => {
    const clean = String(d).trim().toLowerCase().replace(/^www\./, "");
    return clean && (host === clean || host.endsWith("." + clean));
  });

  function getCandidates() {
    const elements = [...document.querySelectorAll(SELECTORS)];
    // Fallback for sites without semantic article markup: inspect only
    // substantial direct children of main, not arbitrary nested divs.
    if (!elements.length) {
      document.querySelectorAll("main").forEach(main => {
        [...main.children].forEach(child => {
          if (child instanceof HTMLElement && child.innerText.length > 350) elements.push(child);
        });
      });
    }
    return [...new Set(elements)].filter(el =>
      el instanceof HTMLElement &&
      !el.closest("[data-anti-slop-notice]") &&
      !el.hasAttribute("data-anti-slop-hidden") &&
      !el.querySelector("[data-anti-slop-hidden]")
    );
  }

  function reveal(el, notice) {
    el.classList.remove("anti-slop-hidden");
    el.removeAttribute("data-anti-slop-hidden");
    notice.remove();
  }

  function hideCandidate(el, result) {
    el.dataset.antiSlopHidden = "true";
    el.classList.add("anti-slop-hidden");
    const notice = document.createElement("aside");
    notice.className = "anti-slop-notice";
    notice.dataset.antiSlopNotice = "true";
    notice.setAttribute("role", "status");
    const detail = result.reasons.length ? result.reasons.join(", ") : "low-quality content patterns";
    const message = document.createElement("span");
    message.textContent = `Hidden by Anti-Slop · ${detail}`;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Show anyway";
    button.addEventListener("click", () => reveal(el, notice), { once: true });
    notice.append(message, button);
    el.before(notice);
  }

  function scan() {
    scanTimer = null;
    if (!settings.enabled || excluded() || !window.AntiSlopDetector) return;
    for (const el of getCandidates()) {
      if (processed.has(el)) continue;
      const text = el.innerText || "";
      if (wordCount(text) < settings.minWords) continue;
      processed.add(el);
      const result = window.AntiSlopDetector.analyse(text);
      if (result.score >= settings.threshold && settings.hide) hideCandidate(el, result);
    }
  }

  function scheduleScan() {
    if (scanTimer !== null) clearTimeout(scanTimer);
    scanTimer = setTimeout(scan, 450);
  }

  chrome.storage.local.get(DEFAULTS, stored => {
    settings = { ...DEFAULTS, ...stored };
    scheduleScan();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;
    for (const [key, change] of Object.entries(changes)) settings[key] = change.newValue;
    // Existing content is left as-is; a refresh re-evaluates it with new rules.
    scheduleScan();
  });
  new MutationObserver(scheduleScan).observe(document.documentElement, {
    childList: true, subtree: true
  });
})();