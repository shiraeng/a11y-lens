import { lookup } from 'node:dns/promises';
import net from 'node:net';

/**
 * Protection against SSRF (server-side request forgery).
 *
 * The scanner opens any URL a user types, from inside our server. Without
 * this guard, someone could ask it to "scan" http://localhost:5432 or a
 * cloud metadata endpoint (169.254.169.254) and read internal services.
 * Every request the headless browser makes – including redirects, images
 * and scripts – is checked against this guard, not just the first URL.
 */

export class BlockedUrlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BlockedUrlError';
  }
}

export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    );
  }
  const lower = ip.toLowerCase();
  if (lower.startsWith('::ffff:')) return isPrivateIp(lower.slice(7));
  return lower === '::1' || lower === '::' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80');
}

export function allowPrivateUrls(): boolean {
  if (process.env.ALLOW_PRIVATE_URLS !== undefined) return process.env.ALLOW_PRIVATE_URLS === 'true';
  return process.env.NODE_ENV !== 'production';
}

/** Validates and normalizes user input into an http(s) URL. */
export function normalizeUrl(input: string): URL {
  let raw = input.trim();
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = `https://${raw}`;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new BlockedUrlError('That does not look like a web address.');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new BlockedUrlError('Only http and https addresses can be scanned.');
  }
  if (url.username || url.password) throw new BlockedUrlError('Addresses with embedded credentials are not allowed.');
  url.hash = '';
  return url;
}

const hostCache = new Map<string, Promise<boolean>>();

/** True when the host resolves only to public IP addresses. */
export function isPublicHost(hostname: string): Promise<boolean> {
  const host = hostname.replace(/^\[|\]$/g, '');
  let cached = hostCache.get(host);
  if (!cached) {
    cached = (async () => {
      if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.internal')) return false;
      if (net.isIP(host)) return !isPrivateIp(host);
      try {
        const addrs = await lookup(host, { all: true });
        return addrs.length > 0 && addrs.every((a) => !isPrivateIp(a.address));
      } catch {
        return false;
      }
    })();
    hostCache.set(host, cached);
    setTimeout(() => hostCache.delete(host), 60_000).unref();
  }
  return cached;
}

export async function assertScannable(input: string): Promise<URL> {
  const url = normalizeUrl(input);
  if (!allowPrivateUrls() && !(await isPublicHost(url.hostname))) {
    throw new BlockedUrlError('Private and local network addresses cannot be scanned.');
  }
  return url;
}
