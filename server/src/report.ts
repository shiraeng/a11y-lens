import { getBrowser } from './scanner.js';
import { grade } from './scoring.js';
import { IMPACTS, type ScanDetail } from './types.js';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const IMPACT_COLOR = { critical: '#B3261E', serious: '#C2410C', moderate: '#8A6A00', minor: '#3B5BDB' } as const;

export function reportHtml(scan: ScanDetail): string {
  const date = new Date(scan.finishedAt ?? scan.createdAt).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' });
  const counts = scan.counts ?? { critical: 0, serious: 0, moderate: 0, minor: 0 };

  const pages = scan.pages
    .map((p) => {
      if (p.error) return `<section class="page"><h2>${esc(p.title)}</h2><p class="url">${esc(p.url)}</p><p>Could not scan: ${esc(p.error)}</p></section>`;
      const rows = p.issues
        .map(
          (i) => `<tr>
            <td><span class="pill" style="background:${IMPACT_COLOR[i.impact]}">${i.impact}</span></td>
            <td><strong>${esc(i.title)}</strong><div class="muted">${esc(i.ruleId)}${i.wcag.length ? ` · WCAG ${i.wcag.join(', ')}` : ''}</div>
            ${i.fix ? `<div class="fix">${esc(i.fix)}</div>` : ''}</td>
            <td class="num">${i.nodes.length}</td>
          </tr>`,
        )
        .join('');
      return `<section class="page">
        <h2>${esc(p.title)} <span class="score">${p.score}/100</span></h2>
        <p class="url">${esc(p.url)}</p>
        ${p.issues.length ? `<table><thead><tr><th>Severity</th><th>Issue and fix</th><th>Elements</th></tr></thead><tbody>${rows}</tbody></table>` : '<p>No issues found on this page.</p>'}
      </section>`;
    })
    .join('');

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Accessibility report – ${esc(scan.url)}</title>
  <style>
    body { font-family: 'Atkinson Hyperlegible', Arial, sans-serif; color: #1A1E3A; margin: 0; font-size: 11pt; line-height: 1.5; }
    header { border-bottom: 6px solid #FFC800; padding-bottom: 16px; margin-bottom: 24px; }
    h1 { font-size: 22pt; margin: 0 0 4px; }
    .big { font-size: 48pt; font-weight: 700; line-height: 1; }
    .summary { display: flex; gap: 32px; align-items: flex-end; margin-top: 16px; }
    .count { font-size: 10pt; } .count b { display: block; font-size: 18pt; }
    .page { break-inside: auto; margin-bottom: 28px; }
    h2 { font-size: 14pt; margin: 0; } .score { font-weight: 400; color: #555; }
    .url { color: #555; margin: 2px 0 10px; word-break: break-all; font-size: 9pt; }
    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; font-size: 9pt; color: #555; border-bottom: 1px solid #ccc; padding: 4px; }
    td { vertical-align: top; padding: 6px 4px; border-bottom: 1px solid #eee; }
    tr { break-inside: avoid; }
    .pill { color: #fff; border-radius: 3px; padding: 1px 6px; font-size: 8pt; }
    .muted { color: #666; font-size: 8.5pt; } .fix { margin-top: 4px; font-size: 9pt; }
    .num { text-align: right; }
  </style></head><body>
  <header>
    <h1>Accessibility report</h1>
    <div>${esc(scan.url)}</div><div class="muted">${date} · ${scan.pages.length} page(s) · WCAG 2.2 AA + Hebrew/RTL checks</div>
    <div class="summary">
      <div><div class="big">${scan.score ?? '–'}</div>score · grade ${scan.score !== undefined ? grade(scan.score) : '–'}</div>
      ${IMPACTS.map((k) => `<div class="count" style="color:${IMPACT_COLOR[k]}"><b>${counts[k]}</b>${k}</div>`).join('')}
    </div>
  </header>
  ${pages}
  </body></html>`;
}

export async function reportPdf(scan: ScanDetail): Promise<Buffer> {
  const browser = await getBrowser();
  const page = await browser.newPage();
  try {
    await page.setContent(reportHtml(scan), { waitUntil: 'load' });
    return await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '18mm', bottom: '18mm', left: '16mm', right: '16mm' },
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate:
        '<div style="font-size:8px;width:100%;text-align:center;color:#888">A11y Lens · page <span class="pageNumber"></span> of <span class="totalPages"></span></div>',
    });
  } finally {
    await page.close();
  }
}

/** A shields.io-style SVG badge for READMEs: ![a11y](…/api/badge?url=…) */
export function badgeSvg(score: number | undefined): string {
  const value = score === undefined ? 'unknown' : `${score}/100`;
  const color = score === undefined ? '#9f9f9f' : score >= 90 ? '#2E7D32' : score >= 75 ? '#558B2F' : score >= 60 ? '#B08900' : '#B3261E';
  const lw = 44;
  const vw = 8 + value.length * 7;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lw + vw}" height="20" role="img" aria-label="a11y: ${value}">
  <title>a11y: ${value}</title>
  <rect width="${lw}" height="20" fill="#1A1E3A"/><rect x="${lw}" width="${vw}" height="20" fill="${color}"/>
  <g fill="#fff" font-family="Verdana,DejaVu Sans,sans-serif" font-size="11">
    <text x="7" y="14">a11y</text><text x="${lw + 5}" y="14">${value}</text>
  </g></svg>`;
}
