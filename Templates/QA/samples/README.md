# QA HTML samples v0.4.0

These 20 static HTML pages (`public/qa-templates/`) provide bilingual reading copies of the canonical `Templates/QA/` v0.4.0 Markdown library using a self-contained **ShopLite checkout synthetic example** (`SAVE100` coupon calculation with its threshold and expiry, double-click duplicate charge, and timeout retry).

The ShopLite example is intentionally separate from the main site portfolio records (`cex-market-data-quality-lab`, `sanyoii.github.io`, and `/run-records/fail-demo/`). One deliberate `Unknown` item (`Q-CHK-001`) demonstrates how unapproved requirements stay open instead of being guessed.

## Files and generation

- Source of truth for Chinese copy: `build_samples.py`
- Full English translation dictionary (exact Chinese source keys): `translations_en.json`
- Output: 20 files in `public/qa-templates/` (`index.html` + 9 documents per language, `.html` and `.en.html`)

Regenerate from the repository root:

```bash
python Templates/QA/samples/build_samples.py
```

On Windows use `py -3 -X utf8` in place of `python`.

The generator checks duplicate IDs, relative sibling links and anchors, allowed HTML tags (no `<script>` tags; copy buttons use inline `onclick`), synthetic disclosure, zero external links, zero occurrences of `示例`, and zero leftover fullwidth CJK punctuation in `.en.html` files.

The story facts (SHA, cases, shoppers, results, charge amounts, attempts and coverage) sit at the top of `build_samples.py`. `check_story()` compares them with the pages and stops the build before writing when a page disagrees. `tests/template-story.test.mjs` checks the delivered HTML separately and validates the `08` JSON against the schema.

## Bilingual maintenance rules

1. Every Chinese text node and translated attribute (`aria-label`, `data-label`, `title`, `data-copied`) must have an exact key in `translations_en.json`.
2. Numeric tokens must match between Chinese and English entries (except date headings).
3. Blank template entries containing `[ ]` must have identical `[ ]` counts and line counts across both languages.
4. Keep the 20 filenames and `id` anchors identical across both languages.
5. Keep `templateVersion: 0.4.0` aligned across all nine Markdown files and `Templates/QA/README.md`.
