import { describe, expect, it } from 'vitest';
import { csvCell, exportFileName, toCsv, toJson, toRows } from './export';
import type { ScanDetail } from './types';

const scan = {
  id: 's1',
  url: 'https://example.co.il/',
  status: 'done',
  createdAt: '2026-12-06T10:00:00.000Z',
  finishedAt: '2026-12-06T10:00:05.000Z',
  score: 70,
  pages: [
    {
      url: 'https://example.co.il/',
      issues: [
        {
          ruleId: 'image-alt',
          source: 'axe',
          impact: 'critical',
          title: 'Images need "alt" text, please',
          wcag: ['1.1.1'],
          fix: 'הוסיפו ⁦alt="..."⁩ לתמונה',
          nodes: [
            { target: 'img.logo', html: '<img>', isThirdParty: false },
            { target: '.mapboxgl-ctrl', html: '<button>', isThirdParty: true, thirdPartyName: 'Mapbox GL' },
          ],
        },
      ],
    },
  ],
} as unknown as ScanDetail;

describe('export', () => {
  it('makes one row per failing element with every required field', () => {
    const rows = toRows(scan);
    expect(rows).toHaveLength(2);
    expect(rows[1]).toMatchObject({ ruleId: 'image-alt', impact: 'critical', wcag: '1.1.1', selector: '.mapboxgl-ctrl', thirdParty: true, thirdPartyName: 'Mapbox GL' });
    expect(rows[0].fix).toBe('הוסיפו alt="..." לתמונה');
  });

  it('JSON is valid and carries the rows', () => {
    const parsed = JSON.parse(toJson(scan));
    expect(parsed.url).toBe('https://example.co.il/');
    expect(parsed.issues).toHaveLength(2);
  });

  it('escapes CSV cells', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('line\nbreak')).toBe('"line\nbreak"');
    expect(csvCell(true)).toBe('true');
  });

  it('defuses spreadsheet formulas', () => {
    expect(csvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvCell('-1+1')).toBe("'-1+1");
  });

  it('CSV has BOM, header and one line per row', () => {
    const csv = toCsv(scan);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const lines = csv.trim().split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe('page,ruleId,source,impact,wcag,title,selector,thirdParty,thirdPartyName,fix');
    expect(lines[1]).toContain('"Images need ""alt"" text, please"');
  });

  it('builds a safe file name', () => {
    expect(exportFileName(scan, 'csv')).toBe('a11y-lens-example.co.il-2026-12-06.csv');
  });
});
