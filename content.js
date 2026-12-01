(() => {
  "use strict";
  const DEFAULTS = { enabled: true, threshold: 60, minWords: 85, excludedDomains: [], maxCandidatesPerScan: 250 };
  const SELECTOR = ["article","[role='article']","[data-testid='tweet']","[data-testid*='post-container']","[data-testid*='feedItem']",".post-content",".entry-content",".article-content",".article-body",".blog-post",".hentry"].join(",");
  // Narrow, host-specific fallbacks supplement semantic article/post markup.
  // These selectors are best-effort and still pass through the same safety filters.
  const SITE_ADAPTERS = [
    { hosts: ["reddit.com"], selectors: ["shreddit-post"] },
    { hosts: ["youtube.com"], selectors: ["ytd-comment-thread-renderer"] },
    { hosts: ["linkedin.com"], selectors: [".feed-shared-update-v2", "[data-urn^='urn:li:activity:']"] },
    { hosts: ["google.com"], selectors: [".MjjYud"] }
  ];
  let processed = new WeakMap();
  const hidden = new Map();
  const revealed = new WeakSet();
  let settings = { ...DEFAULTS }, timer = null, scanning = false, scanAgain = false;
  const countWords = text => (String(text).match(/[\p{L}\p{N}']+/gu) || []).length;
  const host = location.hostname.toLowerCase().replace(/^www\./, "");
  const excluded = () => (settings.excludedDomains || []).some(value => {
    const d = String(value).trim().toLowerCase().replace(/^www\./, "");
    return d && (host === d || host.endsWith("." + d));
  });
  const visible = el => !!(el.getClientRects().length && getComputedStyle(el).visibility !== "hidden");

  function candidates() {
    const adapter = SITE_ADAPTERS.find(item => item.hosts.some(domain => host === domain || host.endsWith("." + domain)));
    const selector = adapter ? SELECTOR + "," + adapter.selectors.join(",") : SELECTOR;
    const found = [...document.querySelectorAll(selector)];
    if (!found.length) document.querySelectorAll("main").forEach(main => {
      for (const child of main.children) if (child instanceof HTMLElement && child.innerText.length > 350) found.push(child);
    });
    const unique = [...new Set(found)];
    return unique.filter(el => el instanceof HTMLElement &&
      !el.closest("[data-anti-slop-ui]") &&
      !el.closest("nav,header,footer,aside,form,[role='navigation'],[role='banner']") &&
      !el.isContentEditable && !el.hasAttribute("data-anti-slop-hidden") &&
      !el.querySelector("[data-anti-slop-hidden]") &&
      !unique.some(other => other !== el && el.contains(other)) && visible(el));
  }

  function signatureFor(el) {
    const text = el.innerText || "";
    // Hash the full text, not just its edges: a same-length edit in the middle
    // must invalidate the previous score as well.
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return text.length + ":" + (hash >>> 0).toString(16);
  }
  function restoreOne(el, notice) {
    el.classList.remove("anti-slop-hidden");
    el.removeAttribute("data-anti-slop-hidden");
    hidden.delete(el);
    notice.remove();
  }
  function reportStatus() {
    try { chrome.runtime.sendMessage({ type: "ANTI_SLOP_STATUS", count: hidden.size }); } catch (_) {}
  }
  function restoreAll() {
    for (const [el, notice] of hidden) restoreOne(el, notice);
    reportStatus();
  }
  function reveal(el, notice) {
    el.classList.remove("anti-slop-hidden");
    el.removeAttribute("data-anti-slop-hidden");
    hidden.delete(el);
    revealed.add(el);
    notice.remove();
    reportStatus();
  }
  function hide(el, result) {
    const notice = document.createElement("aside");
    notice.className = "anti-slop-notice";
    notice.dataset.antiSlopUi = "true";
    notice.setAttribute("role", "status");
    const label = document.createElement("span");
    label.textContent = "Hidden by Anti-Slop · score " + result.score + "/100 · " + result.reasons.slice(0,2).join(", ");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Show anyway";
    button.addEventListener("click", () => reveal(el, notice), { once: true });
    notice.append(label, button);
    el.dataset.antiSlopHidden = "true";
    el.classList.add("anti-slop-hidden");
    el.before(notice);
    hidden.set(el, notice);
    reportStatus();
  }
  function score(el) {
    const text = el.innerText || "";
    const links = [...el.querySelectorAll("a")];
    const linkedChars = links.reduce((n, a) => n + (a.innerText || "").length, 0);
    return window.AntiSlopDetector.analyse(text, {
      minWords: settings.minWords, threshold: settings.threshold,
      linkCount: links.length, linkDensity: linkedChars / Math.max(1, text.length)
    });
  }
  function scan() {
    timer = null;
    if (scanning) { scanAgain = true; return; }
    scanning = true;
    try {
      if (!settings.enabled || excluded() || !window.AntiSlopDetector) { restoreAll(); return; }
      // Hidden posts remain eligible for re-evaluation when the host page edits them.
      // This prevents a stale hide decision from surviving a meaningful content change.
      for (const [el, notice] of hidden) {
        if (!el.isConnected) { notice.remove(); hidden.delete(el); continue; }
        const signature = signatureFor(el);
        if (processed.get(el) === signature) continue;
        processed.set(el, signature);
        const result = score(el);
        if (!result.shouldHide) {
          restoreOne(el, notice);
        } else {
          const label = notice.querySelector("span");
          if (label) label.textContent = "Hidden by Anti-Slop · score " + result.score + "/100 · " + result.reasons.slice(0,2).join(", ");
        }
      }
      for (const el of candidates().slice(0, settings.maxCandidatesPerScan)) {
        if (revealed.has(el)) continue;
        const text = el.innerText || "";
        if (countWords(text) < settings.minWords) continue;
        const signature = signatureFor(el);
        if (processed.get(el) === signature) continue;
        processed.set(el, signature);
        const result = score(el);
        if (result.shouldHide) hide(el, result);
      }
      reportStatus();
    } finally {
      scanning = false;
      if (scanAgain) { scanAgain = false; schedule(); }
    }
  }
  function schedule() { if (timer !== null) clearTimeout(timer); timer = setTimeout(scan, 350); }
  chrome.storage.local.get(DEFAULTS, stored => { settings = { ...DEFAULTS, ...stored }; schedule(); });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    for (const [key, change] of Object.entries(changes)) settings[key] = change.newValue;
    restoreAll(); processed = new WeakMap(); schedule();
  });
  const observer = new MutationObserver(records => {
    const changed = records.some(record => {
      const target = record.target instanceof Element ? record.target : record.target.parentElement;
      return !target?.closest("[data-anti-slop-ui]");
    });
    if (changed) schedule();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
})();