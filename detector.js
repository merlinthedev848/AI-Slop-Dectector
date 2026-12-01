/* Local quality scoring. This does not detect or infer AI authorship. */
(() => {
  "use strict";
  const FILLER = ["in today's fast-paced world","in today's digital age","in the ever-evolving landscape","whether you're a beginner or an expert","in this comprehensive guide","without further ado","let's dive in","let us dive in","read on to learn more","in this article we will","look no further"];
  const VAGUE = ["there are many benefits","it has many advantages","plays an important role","is essential for success","has become increasingly popular","offers a wide range of benefits","there are several factors to consider","can make a big difference"];
  const STOP = new Set(("the a an and or but if then than so because as at by for from in into of on onto to with without is are was were be been being it its this that these those they them their we our you your i he she his her not no yes do does did have has had can could will would should may might what which who when where why how also very more most some any each every much many such about over under after before between through up down out there here one two first second new use used using make made get gets got").split(/\s+/));
  const tokens = value => String(value || "").toLowerCase().match(/[\p{L}\p{N}']+/gu) || [];
  const occurrences = (text, phrase) => text.split(phrase).length - 1;
  const clamp = n => Math.max(0, Math.min(100, Math.round(n)));

  function analyse(input, options = {}) {
    const raw = String(input || "");
    const clean = raw.replace(/\s+/g, " ").trim();
    const allWords = tokens(clean);
    const minWords = Number.isFinite(options.minWords) ? options.minWords : 65;
    const result = { score: 0, level: "insufficient", reasons: [], wordCount: allWords.length, signals: {}, shouldHide: false };
    if (allWords.length < minWords) return result;
    const lower = clean.toLowerCase();
    let score = 0;
    const add = (key, points, reason) => {
      if (points <= 0) return;
      score += points;
      result.signals[key] = points;
      result.reasons.push(reason);
    };

    const fillerHits = FILLER.reduce((n, p) => n + occurrences(lower, p), 0);
    if (fillerHits >= 2) add("filler", Math.min(20, 7 + fillerHits * 3), "repeated generic filler");

    const vagueHits = VAGUE.reduce((n, p) => n + occurrences(lower, p), 0);
    if (vagueHits >= 2) add("vagueClaims", Math.min(18, 6 + vagueHits * 4), "repeated vague, unsupported claims");

    const sentences = raw.split(/[.!?]+/).map(s => s.trim()).filter(s => tokens(s).length >= 4);
    const sentenceCounts = new Map();
    for (const sentence of sentences) {
      const key = tokens(sentence).join(" ");
      sentenceCounts.set(key, (sentenceCounts.get(key) || 0) + 1);
    }
    const duplicates = [...sentenceCounts.values()].reduce((n, count) => n + Math.max(0, count - 1), 0);
    // Sentence repetition alone is common in legitimate writing (quotes, refrains,
    // repeated warnings), so it remains a supporting rather than decisive signal.
    if (duplicates) add("duplicateSentences", Math.min(18, 8 + duplicates * 2), "duplicated sentences");

    const paragraphs = raw.split(/\\n\\s*\\n/).map(p => tokens(p).join(" ")).filter(p => p.split(" ").length >= 15);
    const paragraphCounts = new Map();
    for (const paragraph of paragraphs) paragraphCounts.set(paragraph, (paragraphCounts.get(paragraph) || 0) + 1);
    const duplicateParagraphs = [...paragraphCounts.values()].reduce((n, count) => n + Math.max(0, count - 1), 0);
    if (duplicateParagraphs >= 1) add("duplicateParagraphs", Math.min(40, 30 + duplicateParagraphs * 4), "repeated full paragraphs");

    const contentWords = allWords.filter(w => w.length > 3 && !STOP.has(w));
    const frequencies = new Map();
    for (const word of contentWords) frequencies.set(word, (frequencies.get(word) || 0) + 1);
    const dominant = [...frequencies.values()].filter(count => count / Math.max(1, contentWords.length) > 0.12).length;
    if (contentWords.length >= 70 && dominant >= 2) add("keywordStuffing", 15, "unusually repetitive keyword use");

    const grams = new Map();
    for (let i = 0; i <= allWords.length - 4; i++) {
      const gram = allWords.slice(i, i + 4).join(" ");
      grams.set(gram, (grams.get(gram) || 0) + 1);
    }
    const repeatedGrams = [...grams.values()].filter(n => n >= 3).length;
    if (repeatedGrams >= 2) add("repeatedPhrasing", Math.min(20, 8 + repeatedGrams * 3), "repeated wording patterns");

    if (sentences.length >= 9) {
      const lengths = sentences.map(s => tokens(s).length);
      const mean = lengths.reduce((a,b) => a+b, 0) / lengths.length;
      const variance = lengths.reduce((a,n) => a + (n-mean) ** 2, 0) / lengths.length;
      if (mean >= 10 && variance < 9) add("uniformSentences", 5, "unusually uniform sentence structure");
    }

    const lines = raw.split(/\n+/).map(s => s.trim()).filter(Boolean);
    const listLines = lines.filter(s => /^(?:[-*•]|\d{1,3}[.)])\s+/.test(s)).length;
    if (lines.length >= 14 && listLines / lines.length > 0.8 && sentences.length < 5) {
      add("listPadding", 7, "excessive list formatting with little explanatory prose");
    }
    if (Number(options.linkDensity) > 0.55 && Number(options.linkCount) >= 8) {
      add("linkFarm", 9, "high link density");
    }

    result.score = clamp(score);
    result.level = score >= 60 ? "high" : score >= 30 ? "medium" : "low";
    result.shouldHide = result.score >= (Number.isFinite(options.threshold) ? options.threshold : 60);
    return result;
  }
  const api = { analyse };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.AntiSlopDetector = api;
})();