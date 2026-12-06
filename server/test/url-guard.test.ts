import { afterEach, describe, expect, it } from 'vitest';
import { assertScannable, isPrivateIp, normalizeUrl } from '../src/url-guard.js';

describe('normalizeUrl', () => {
  it('adds https:// when missing', () => expect(normalizeUrl('example.com').toString()).toBe('https://example.com/'));
  it('drops the #fragment', () => expect(normalizeUrl('https://a.com/x#top').toString()).toBe('https://a.com/x'));
  it('rejects other protocols', () => expect(() => normalizeUrl('ftp://a.com')).toThrow(/http/));
  it('rejects embedded credentials', () => expect(() => normalizeUrl('https://user:pw@a.com')).toThrow(/credentials/));
});

describe('isPrivateIp', () => {
  it.each(['127.0.0.1', '10.1.2.3', '192.168.0.10', '172.20.0.1', '169.254.169.254', '::1', 'fd00::1', '::ffff:127.0.0.1'])(
    'treats %s as private',
    (ip) => expect(isPrivateIp(ip)).toBe(true),
  );
  it.each(['8.8.8.8', '1.1.1.1', '172.32.0.1'])('treats %s as public', (ip) => expect(isPrivateIp(ip)).toBe(false));
});

describe('assertScannable (SSRF guard)', () => {
  const original = process.env.ALLOW_PRIVATE_URLS;
  afterEach(() => {
    process.env.ALLOW_PRIVATE_URLS = original;
  });

  it('blocks localhost and cloud metadata addresses in production mode', async () => {
    process.env.ALLOW_PRIVATE_URLS = 'false';
    await expect(assertScannable('http://localhost:5432')).rejects.toThrow(/Private/);
    await expect(assertScannable('http://169.254.169.254/latest/meta-data')).rejects.toThrow(/Private/);
  });

  it('allows local addresses when explicitly enabled for development', async () => {
    process.env.ALLOW_PRIVATE_URLS = 'true';
    await expect(assertScannable('http://localhost:3000')).resolves.toBeInstanceOf(URL);
  });
});
