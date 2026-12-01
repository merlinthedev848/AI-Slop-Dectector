# Anti-Slop

A privacy-first Chrome extension that hides likely low-quality web content locally, regardless of whether a human or an AI wrote it.

## Principles

- **Filter quality, not authorship.** Human-written low-value content can be hidden; useful AI-assisted content should remain visible.
- **Local by default.** Page text is analysed in the browser and is not sent to a server.
- **Heuristics, not verdicts.** No text-only detector can reliably prove AI authorship. Anti-Slop scores observable low-quality patterns and provides a reveal control.
- **User control.** Sensitivity, minimum text length, exclusions and protection can be configured.

## Install (developer mode)

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode**.
4. Select **Load unpacked** and choose this repository folder.
5. Open the Anti-Slop toolbar popup to enable protection and adjust sensitivity.

## Current scope

The first version uses local heuristics for content farms, generic filler, repetitive phrasing, excessive promotional language, and thin/list-heavy pages. Website layouts vary, so coverage is best-effort and will improve through site-specific adapters and testing.

## Privacy

The extension processes page text locally. It does not make network requests, use remote AI APIs, or collect browsing history. Chrome's local extension storage is used for user settings; settings are not synced to an external account.

## Limitations

- A high score means **potentially low-value**, not “AI-generated”.
- Satire, technical writing, SEO metadata, and unusual formatting can trigger false positives.
- Short posts are often skipped because there is too little context.
- Chrome internal pages and some restricted pages cannot be modified by extensions.

## Development

Plain JavaScript, CSS and Manifest V3; no build step or dependencies.

## Licence

MIT. See [LICENSE](LICENSE).
