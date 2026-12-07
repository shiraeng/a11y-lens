<div align="center">

# A11y Lens

**Find out who can’t use your website.**

A full-stack accessibility scanner that opens any site in a real browser, checks it against WCAG 2.2 AA,
adds checks for Hebrew, right-to-left layout and Israeli accessibility regulations, and shows every problem
outlined on a screenshot of the page – with a concrete fix for each one.

[![CI](https://github.com/shiraeng/a11y-lens/actions/workflows/ci.yml/badge.svg)](https://github.com/shiraeng/a11y-lens/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![React 19](https://img.shields.io/badge/React-19-61dafb)
![Playwright](https://img.shields.io/badge/Playwright-1.63-2EAD33)
![License: MIT](https://img.shields.io/badge/license-MIT-yellow)

<img src="docs/results.png" alt="Scan results: a score of 47, a list of problem types on the left and the scanned page with problems outlined on the right" width="900">

</div>

## Why

About one in five people lives with a disability, and in Israel the law requires most websites to be accessible
and to publish an accessibility statement. Existing free scanners stop at generic WCAG rules: they do not notice
a Hebrew page declared as English, a Hebrew site laid out left-to-right, or a missing **הצהרת נגישות**.
A11y Lens covers those, and turns raw rule output into something a developer can act on.

## Features

| | |
|---|---|
| **Real-browser scanning** | Pages are rendered in headless Chromium with Playwright, so JavaScript-built content is checked exactly as users see it. |
| **WCAG 2.2 AA** | 90+ rules via [axe-core](https://github.com/dequelabs/axe-core): contrast, alt text, form labels, ARIA, keyboard access, landmarks. |
| **Hebrew, RTL and Israeli checks** | Five custom rules that generic tools miss – see [below](#hebrew-rtl-and-israeli-checks). |
| **Visual overlay** | Every failing element is outlined on a full-page screenshot in its severity color. Click an outline to jump to the issue, or “Show on page” to jump to the element. |
| **Hebrew and English interface** | Switch language in the header. The whole interface, the fix texts and the rule descriptions are translated, and the layout mirrors for right-to-left. |
| **Third-party detection** | Elements inside maps, chat bubbles, cookie banners and video embeds are labeled, count less toward the score, and can be hidden from the list. |
| **View as** | See the screenshot as people with protanopia, deuteranopia, tritanopia, no color vision or blurred vision see it. |
| **JSON and CSV export** | One row per failing element: rule id, impact, WCAG criterion, selector, third-party flag and the suggested fix. |
| **Whole-site crawl** | Breadth-first crawl of same-origin links with a parallel worker pool (up to 25 pages). |
| **Copy-paste fixes** | Hand-written fixes with code for the most common rules, not just “element has no alt”. |
| **Progress over time** | Every scan is stored. The results page shows a score trend and which problem types are new or fixed since the previous scan. |
| **PDF report** | One-click A4 report for clients or managers, rendered server-side. |
| **README badge** | `![a11y](https://your-host/api/badge?url=…)` shows a site’s latest score, like a build badge. |
| **CI gate** | A CLI and a GitHub Action that fail a pull request when the score drops or critical problems appear. |
| **Secure by default** | SSRF protection: every request the headless browser makes – including redirects – is blocked if it resolves to a private or cloud-metadata address. |
| **Accessible itself** | Skip link, visible focus everywhere, semantic headings and landmarks, live progress announcements, reduced-motion support, dark mode, and the Atkinson Hyperlegible typeface (designed by the Braille Institute). |

## What's new

- **Third-party detection** with a lower score weight and a “Hide third-party” filter.
- **Hebrew interface** with full RTL support, including translated fixes and axe rule texts.
- **Visual polish:** an animated score ring, a scan skeleton, and a smooth issue accordion, all respecting reduced motion.
- **View as:** color-blindness and blur simulation on the screenshot.
- **Export** results as JSON or CSV.
- **Hebrew failure messages:** axe's per-element explanations are shown in Hebrew too.
- A new demo site (a ceramics studio) with planted problems.

## Screenshots

The screenshots in `docs/` are taken from the bundled demo site. Regenerate them after UI changes.

| Home | Issue detail | Mobile |
|---|---|---|
| <img src="docs/home.png" alt="Home page with a large headline and a yellow tactile-paving strip holding the address form" width="300"> | <img src="docs/issue-detail.png" alt="An expanded issue showing how to fix missing alt text, with four images outlined in red on the screenshot" width="300"> | <img src="docs/mobile.png" alt="The home page on a phone" width="150"> |

Hebrew interface with the “View as” simulation:

<img src="docs/hebrew-view-as.png" alt="The results page in Hebrew, right to left, with the screenshot shown as deuteranopia" width="900">

A sample PDF report is in [`docs/sample-report.pdf`](docs/sample-report.pdf).

## Quick start

Requires Node.js 22+.

```bash
npm install
npx playwright install chromium   # one-time browser download
npm run dev
```

Open <http://localhost:5173> and click **Scan the demo site** – a small Hebrew website, bundled with the
project, with accessibility problems planted on purpose.

### With Docker

```bash
docker compose up --build
```

Then open <http://localhost:4000>.

## Architecture

```mermaid
flowchart LR
    UI["React 19 + Vite<br/>(web/)"] -- "POST /api/scans<br/>poll GET /api/scans/:id" --> API["Express 5 API<br/>(server/)"]
    API --> Q["Job queue<br/>(2 parallel scans)"]
    Q --> C["Crawler<br/>worker pool"]
    C --> B["Headless Chromium<br/>(Playwright)"]
    B --> AXE["axe-core<br/>WCAG 2.2 AA"]
    B --> IL["Hebrew / RTL /<br/>Israeli checks"]
    B --> G{{"SSRF guard<br/>on every request"}}
    Q --> DB[("SQLite<br/>scans + pages")]
    Q --> S["Screenshots<br/>(JPEG)"]
    API --> PDF["PDF report<br/>(Chromium print)"]
    CLI["CLI / GitHub Action"] --> C
```

- **Asynchronous scans.** `POST /api/scans` returns `202 Accepted` immediately; the scan runs in a background queue and the UI polls for progress. A scan can take 30+ seconds, which would otherwise hold an HTTP request open and time out behind proxies.
- **Bounded concurrency.** Headless Chrome is memory-hungry, so the queue limits parallel scans and the crawler limits parallel pages. One browser process is shared; each scan gets an isolated browser context.
- **Scoring.** Each failing rule costs its severity weight (critical 10, serious 6, moderate 3, minor 1), growing logarithmically with the number of affected elements, mapped through `100·e^(−penalty/60)`. The first problems hurt the most and the score never goes negative. See [`scoring.ts`](server/src/scoring.ts).
- **Restart safety.** Scans that were running when the server stopped are marked as failed on startup instead of spinning forever.

### Project layout

```
server/
  src/
    scanner.ts        Playwright + axe-core, crawler, screenshots, element positions
    israel-checks.ts  Hebrew / RTL / accessibility-statement rules (run inside the page)
    url-guard.ts      SSRF protection
    scoring.ts        0–100 score and grade
    fixes.ts          Copy-paste fixes for common rules
    jobs.ts           Background scan queue
    db.ts             SQLite persistence (better-sqlite3)
    report.ts         PDF report and SVG badge
    app.ts            Express routes
    cli.ts            Command-line scanner for CI
  demo/               Deliberately inaccessible Hebrew demo site
  test/               Vitest unit, browser and API tests
web/
  src/pages/          Home, scan results
  src/components/     Screenshot overlay, issue list, trend chart
action.yml            Reusable GitHub Action
```

## Hebrew, RTL and Israeli checks

| Rule | Severity | What it catches |
|---|---|---|
| `il-html-lang-hebrew` | Serious | Most text is Hebrew, but `<html lang>` says another language, so screen readers read Hebrew with English phonetics. |
| `il-rtl-direction` | Serious | A Hebrew page rendered left-to-right: punctuation and mixed Hebrew/English text are reordered incorrectly. |
| `il-hebrew-ltr-blocks` | Moderate | Individual Hebrew paragraphs forced to `direction: ltr` inside an RTL page. |
| `il-accessibility-statement` | Serious | No link to an accessibility statement (הצהרת נגישות), which Israeli regulations require. |
| `il-justified-hebrew` | Minor | Justified Hebrew paragraphs, which create uneven word gaps that are hard to read for people with dyslexia. |

These run against computed styles in the live page, not the HTML source, so they catch direction set by CSS frameworks too.

## Use it in CI

The CLI exits with code 1 when the score is below a threshold or when problems at a given severity appear:

```bash
npm run scan -- https://example.com --site --max-pages 10 --threshold 80 --fail-on critical --json report.json
```

Or as a GitHub Action in any repository, for example against a preview deployment:

```yaml
- uses: shiraeng/a11y-lens@main
  with:
    url: https://preview.example.com
    threshold: 85
    fail-on: serious
```

This project’s own [CI workflow](.github/workflows/ci.yml) type-checks, runs the tests, builds the Docker image, and
scans the bundled demo site, **expecting it to fail** – proof that the gate actually blocks bad pages.

## API

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/scans` | Start a scan. Body: `{ url, mode: "page" \| "site", maxPages }`. Returns `202 { id }`. |
| `GET` | `/api/scans` | Recent scans. |
| `GET` | `/api/scans/:id` | Status, progress, results, and diff against the previous scan of the same URL. |
| `DELETE` | `/api/scans/:id` | Delete a scan and its screenshots. |
| `GET` | `/api/scans/:id/report.pdf` | PDF report. |
| `GET` | `/api/history?url=` | Score history for a URL. |
| `GET` | `/api/badge?url=` | SVG score badge. |

## Testing

```bash
npm test
```

100 tests with Vitest (server and web): scoring rules, URL normalization and SSRF blocking, each Hebrew/RTL rule against real
rendered pages in Chromium, and an end-to-end API test that crawls the demo site, verifies the planted problems
are found, and downloads the PDF.

## Configuration

| Variable | Default | |
|---|---|---|
| `PORT` | `4000` | API port |
| `DATA_DIR` | `./data` | SQLite database and screenshots |
| `ALLOW_PRIVATE_URLS` | `true` in development, `false` in production | Allow scanning localhost and private networks |
| `MAX_PARALLEL_SCANS` | `2` | Scans that run at the same time |
| `SCAN_NAV_TIMEOUT_MS` | `30000` | Page load timeout |
| `VITE_REPO_URL` | – | Shows a “Source on GitHub” link in the header (build time) |

## Limitations

Automated tools find roughly a third of accessibility problems. A11y Lens cannot judge whether alt text is
*meaningful*, whether focus order makes sense, or how a screen reader actually announces a custom widget. Always
test with a keyboard and a screen reader as well. Pages behind a login are not supported yet.

## Credits

The product photos on the demo site (`server/demo`) come from Unsplash and Pexels and are free to use: Chloe Bolton, OMK, cottonbro, thatguycraig000, cemnisan, S Bat Trang and Ivan S. Replace them with your own if you reuse the demo.

## Roadmap

- AI-suggested alt text and code fixes (optional, using a free-tier model API)
- Scheduled re-scans with email alerts on regressions
- Scanning authenticated pages with a recorded login
- Mobile viewport scan alongside desktop

## License

MIT
