/*
 * Anti-Slop quality heuristics.
 * This module scores observable low-value patterns, NOT AI authorship.
 * It runs entirely in the browser and has no network dependencies.
 */
(() => {
  "use strict";

  const FILLER = [
    "in today's fast-paced world", "in today's digital age",
    "it's important to note", "it is important to note",
    "let's dive in", "without further ado", "in conclusion",
    "at the end of the day", "in the ever-evolving landscape",
    "whether you're a beginner or an expert",
    "this comprehensive guide", "look no further",
    "in this article, we will", "read on to learn more"
  ];
  const HYPE = [
    "revolutionary", "game-changing", "groundbreaking",
    "unlock the power", "unleash", "seamlessly",
    "cutting-edge", "transformative", "ultimate solution"
  ];
  const LOW_VALUE_CLAIMS = [
    "there are many benefits", "it has many advantages",
    "plays an important role", "is essential for success",
    "in today's society", "has become increasingly popular"
  ];

  const words = text => (text.toLowerCase().match(/[\p{L}\p{N}']+/gu) || []);
  const countMatches = (text, phrases) =>
    phrases.reduce((n, phrase) => n + (text.match(new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g")) || []).length, 0);

  function analyse(text) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    const tokens = words(clean);
    const reasons = [];
    let score = 0;
    if (tokens.length < 65) return { score: 0, reasons: ["too little text to assess"], wordCount: tokens.length };

    const lower = clean.toLowerCase();
    const fillerHits = countMatches(lower, FILLER);
    if (fillerHits >= 3) {
      score += Math.min(28, 8 + fillerHits * 5);
      reasons.push("repeated generic filler");
    } else if (fillerHits === 2) {
      score += 9;
      reasons.push("generic filler phrases");
    }

    const lowValueHits = countMatches(lower, LOW_VALUE_CLAIMS);
    if (lowValueHits >= 2) {
      score += Math.min(18, lowValueHits * 6);
      reasons.push("repeated vague claims");
    }

    const hypeHits = countMatches(lower, HYPE);
    if (hypeHits >= 3) {
      score += Math.min(15, hypeHits * 4);
      reasons.push("heavy promotional language");
    }

    const sentences = clean.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 0);
    if (sentences.length >= 7) {
      const lengths = sentences.map(s => words(s).length);
      const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
      const variance = lengths.reduce((a, n) => a + (n - mean) ** 2, 0) / lengths.length;
      if (mean >= 9 && variance < 12) {
        score += 10;
        reasons.push("very repetitive sentence structure");
      }
    }

    const distinct = new Set(tokens).size;
    const lexicalRatio = distinct / Math.max(1, tokens.length);
    if (tokens.length > 140 && lexicalRatio < 0.34) {
      score += 12;
      reasons.push("unusually repetitive vocabulary");
    }

    const repeatedTrigrams = new Map();
    for (let i = 0; i <= tokens.length - 3; i++) {
      const tri = tokens.slice(i, i + 3).join(" ");
      repeatedTrigrams.set(tri, (repeatedTrigrams.get(tri) || 0) + 1);
    }
    const repeated = [...repeatedTrigrams.values()].filter(n => n >= 3).length;
    if (repeated >= 3) {
      score += 12;
      reasons.push("repeated wording");
    }

    const listCount = (String(text).match(/(?:^|\n)\s*(?:[-*•]|\d+[.)])\s+/gm) || []).length;
    if (tokens.length > 180 && listCount >= 12) {
      score += 7;
      reasons.push("list-heavy page with little prose");
    }

    return { score: Math.min(100, score), reasons, wordCount: tokens.length };
  }

  window.AntiSlopDetector = { analyse };
})();