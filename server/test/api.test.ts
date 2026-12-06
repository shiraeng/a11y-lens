import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from '../src/app.js';
import { closeBrowser } from '../src/scanner.js';

let server: Server;
let base: string;

beforeAll(async () => {
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => {
  server.close();
  await closeBrowser();
});

async function waitForScan(id: string) {
  for (let i = 0; i < 120; i++) {
    const res = await request(server).get(`/api/scans/${id}`);
    if (res.body.status === 'done' || res.body.status === 'failed') return res.body;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('scan timed out');
}

describe('scan API language', () => {
  it('returns fixes in English by default and in Hebrew on request', async () => {
    const created = await request(server).post('/api/scans').send({ url: `${base}/demo/`, mode: 'page' });
    const id = created.body.id as string;
    const fixOf = (scan: { pages: { issues: { ruleId: string; fix?: string }[] }[] }) => scan.pages[0].issues.find((i) => i.ruleId === 'image-alt')?.fix ?? '';

    const english = await waitForScan(id);
    expect(fixOf(english)).toMatch(/^Describe what the image shows/);

    const hebrew = (await request(server).get(`/api/scans/${id}`).query({ lang: 'he' })).body;
    expect(fixOf(hebrew)).toMatch(/[\u05D0-\u05EA]/);
    expect(fixOf(hebrew)).toContain('<img src="team.jpg"');

    const byHeader = (await request(server).get(`/api/scans/${id}`).set('Accept-Language', 'he-IL,he;q=0.9,en;q=0.5')).body;
    expect(fixOf(byHeader)).toMatch(/[\u05D0-\u05EA]/);

    const unsupported = (await request(server).get(`/api/scans/${id}`).query({ lang: 'fr' })).body;
    expect(fixOf(unsupported)).toMatch(/^Describe what the image shows/);

    // The stored scan is never changed by asking for another language.
    expect(fixOf((await request(server).get(`/api/scans/${id}`)).body)).toMatch(/^Describe what the image shows/);
    await request(server).delete(`/api/scans/${id}`);
  }, 60_000);
});

describe('scan API', () => {
  it('validates input', async () => {
    const res = await request(server).post('/api/scans').send({ url: 'javascript:alert(1)' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  it('crawls the demo site and finds the planted problems', async () => {
    const created = await request(server).post('/api/scans').send({ url: `${base}/demo/`, mode: 'site', maxPages: 5 });
    expect(created.status).toBe(202);

    const scan = await waitForScan(created.body.id);
    expect(scan.status).toBe('done');
    expect(scan.pages).toHaveLength(3);
    expect(scan.score).toBeGreaterThan(0);
    expect(scan.score).toBeLessThan(80);

    const rules = new Set(scan.pages.flatMap((p: { issues: { ruleId: string }[] }) => p.issues.map((i) => i.ruleId)));
    for (const rule of ['image-alt', 'button-name', 'color-contrast', 'il-html-lang-hebrew', 'il-rtl-direction', 'il-accessibility-statement']) {
      expect(rules).toContain(rule);
    }

    const list = await request(server).get('/api/scans');
    expect(list.body.some((s: { id: string }) => s.id === scan.id)).toBe(true);

    const pdf = await request(server).get(`/api/scans/${scan.id}/report.pdf`);
    expect(pdf.status).toBe(200);
    expect(pdf.headers['content-type']).toContain('application/pdf');

    const badge = await request(server).get('/api/badge').query({ url: `${base}/demo/` });
    expect(Buffer.from(badge.body).toString()).toContain(`${scan.score}/100`);

    const deleted = await request(server).delete(`/api/scans/${scan.id}`);
    expect(deleted.status).toBe(204);
  }, 90_000);
});
