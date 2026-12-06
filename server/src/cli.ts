#!/usr/bin/env node
/**
 * Command-line scanner, built for CI pipelines.
 *
 *   a11y-lens <url> [--site] [--max-pages 10] [--threshold 80] [--fail-on serious] [--json report.json]
 *
 * Exits with code 1 when the score is below --threshold, or when an issue at
 * or above the --fail-on severity is found, so a GitHub Action can block a
 * pull request that makes accessibility worse.
 */
import { writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { scanSite, closeBrowser } from './scanner.js';
import { averageScore, grade, sumCounts } from './scoring.js';
import { normalizeUrl } from './url-guard.js';
import { IMPACTS, type Impact } from './types.js';

const COLOR = { critical: '\x1b[31m', serious: '\x1b[33m', moderate: '\x1b[36m', minor: '\x1b[34m' } as const;
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const DIM = '\x1b[2m';

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      site: { type: 'boolean', default: false },
      'max-pages': { type: 'string', default: '10' },
      threshold: { type: 'string', default: '0' },
      'fail-on': { type: 'string' },
      json: { type: 'string' },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

  if (values.help || positionals.length === 0) {
    console.log(`Usage: a11y-lens <url> [--site] [--max-pages N] [--threshold 0-100] [--fail-on critical|serious|moderate|minor] [--json file]`);
    process.exit(values.help ? 0 : 2);
  }

  const failOn = values['fail-on'] as Impact | undefined;
  if (failOn && !IMPACTS.includes(failOn)) throw new Error(`--fail-on must be one of: ${IMPACTS.join(', ')}`);
  const threshold = Number(values.threshold);
  const url = normalizeUrl(positionals[0]).toString();

  console.log(`${BOLD}A11y Lens${RESET} scanning ${url}${values.site ? ` (up to ${values['max-pages']} pages)` : ''}\n`);

  const pages = await scanSite(url, {
    mode: values.site ? 'site' : 'page',
    maxPages: Number(values['max-pages']),
    onProgress: (p) => p.current && process.stdout.write(`${DIM}  scanning ${p.current}${RESET}\n`),
  });

  const ok = pages.filter((p) => !p.error);
  for (const p of pages) {
    console.log(`\n${BOLD}${p.title}${RESET} ${DIM}${p.url}${RESET}`);
    if (p.error) {
      console.log(`  ${COLOR.critical}could not scan: ${p.error}${RESET}`);
      continue;
    }
    console.log(`  score ${BOLD}${p.score}${RESET}/100`);
    for (const i of p.issues) {
      console.log(`  ${COLOR[i.impact]}${i.impact.padEnd(8)}${RESET} ${i.title} ${DIM}(${i.ruleId}, ${i.nodes.length} element${i.nodes.length === 1 ? '' : 's'})${RESET}`);
    }
  }

  const score = averageScore(ok.map((p) => p.score)) ?? 0;
  const counts = sumCounts(ok.map((p) => p.counts));
  console.log(`\n${BOLD}Overall: ${score}/100 (grade ${grade(score)})${RESET}  ` + IMPACTS.map((k) => `${COLOR[k]}${counts[k]} ${k}${RESET}`).join('  '));

  if (values.json) {
    await writeFile(values.json, JSON.stringify({ url, score, counts, pages }, null, 2));
    console.log(`${DIM}JSON report written to ${values.json}${RESET}`);
  }

  const failures: string[] = [];
  if (ok.length === 0) failures.push('no page could be scanned');
  if (score < threshold) failures.push(`score ${score} is below the threshold of ${threshold}`);
  if (failOn) {
    const blocking = IMPACTS.slice(0, IMPACTS.indexOf(failOn) + 1).filter((k) => counts[k] > 0);
    if (blocking.length) failures.push(`found ${blocking.map((k) => `${counts[k]} ${k}`).join(', ')} issue type(s)`);
  }

  await closeBrowser();
  if (failures.length) {
    console.log(`\n${COLOR.critical}✗ Failed: ${failures.join('; ')}${RESET}`);
    process.exit(1);
  }
  console.log(`\n\x1b[32m✓ Passed${RESET}`);
}

main().catch(async (err) => {
  console.error(err instanceof Error ? err.message : err);
  await closeBrowser();
  process.exit(2);
});
