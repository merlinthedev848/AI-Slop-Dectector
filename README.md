# Anti-Slop

A privacy-first Chrome extension that filters low-quality web content, regardless of whether a human or AI wrote it.

## Principles

- **Filter quality, not authorship.** Useful AI-generated work should remain visible when it is high quality; low-value human-written material can also be filtered.
- **Local by default.** Analysis happens in the browser. No remote APIs, analytics, trackers or page-text uploads.
- **Conservative by design.** Several independent signals contribute to a score. A single cliché or list is not enough to hide content.
- **User control.** Hidden items have a Show anyway control; protection, sensitivity and domain exclusions are configurable.
- **Honest limitations.** These heuristics are fallible and cannot reliably determine authorship or understand every context.

## Install

1. Download and extract this repository, or clone it.
2. Open chrome://extensions in Chrome.
3. Enable Developer mode.
4. Select Load unpacked and choose this folder (the one containing manifest.json).
5. Pin Anti-Slop from Chrome's extensions menu if desired.

## Quality scoring

The local engine combines signals: duplicated sentences, repeated multi-word phrasing, multiple generic filler phrases, repeated vague claims, unusual keyword repetition, excessive list formatting without explanatory prose, and high link density as a weak supporting signal.

Scores range from 0 to 100. The default hide threshold is 60. Short content is skipped. A score is a heuristic priority, not a factual measurement of quality or AI authorship.

## Privacy

- Page text is processed locally.
- No network requests, remote AI APIs, analytics or telemetry.
- Settings are stored in chrome.storage.local and are not synced.
- No browsing history is collected.

## Limitations

- Scanning supports semantic article/post containers, a conservative main-element fallback, and best-effort host-specific selectors for Reddit posts, YouTube comment threads, LinkedIn feed posts, and Google search result cards. Site markup changes frequently, so these selectors need live browser testing and may not cover every layout.
- Chrome internal pages, the Chrome Web Store and some browser-owned pages cannot be modified.
- Closed shadow roots and cross-origin frames are outside ordinary content-script access.
- False positives and misses are possible. Use Show anyway when needed.

## Development

No build step or third-party dependencies are required. With Node.js 18 or later, run npm test.

## Roadmap

- Add site-specific adapters and expand the test corpus.
- Measure false-positive and false-negative rates before changing defaults.
- Add a local review/history panel with reversible decisions.

## License

MIT. See LICENSE.

