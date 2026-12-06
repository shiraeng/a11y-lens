/**
 * English is the source language: every other dictionary must have exactly
 * the same keys (enforced by the type of `he` and by a test).
 *
 * Placeholders look like {name}. Plurals use two keys, `key.one` and
 * `key.other`, chosen by `tn()`.
 */
export const en = {
  'app.title': 'A11y Lens – accessibility scanner',
  'app.skip': 'Skip to main content',
  'app.homeLabel': 'A11y Lens home',
  'app.navLabel': 'Main',
  'app.nav.wcag': 'About WCAG',
  'app.nav.source': 'Source on GitHub',
  'app.notFound': 'This page does not exist.',
  'app.newScan': 'Start a new scan',
  'app.footer':
    'A11y Lens checks WCAG 2.2 AA with axe-core, plus Hebrew, RTL and Israeli-regulation rules. Automated tools find roughly a third of accessibility problems – always test with a keyboard and a screen reader too.',

  'lang.label': 'Language',
  'lang.changed': 'Language: English',

  'time.justNow': 'just now',
  'time.minutes.one': 'a minute ago',
  'time.minutes.other': '{n} min ago',
  'time.hours.one': 'an hour ago',
  'time.hours.other': '{n} h ago',

  'sev.critical': 'Critical',
  'sev.serious': 'Serious',
  'sev.moderate': 'Moderate',
  'sev.minor': 'Minor',

  'home.title': 'Find out who can’t use your website.',
  'home.lede':
    'One in five people lives with a disability. A11y Lens opens your site in a real browser, finds the barriers that stop them, and shows you exactly where they are and how to fix them.',
  'form.url': 'Website address',
  'form.urlPlaceholder': 'example.co.il',
  'form.mode': 'What to scan',
  'form.mode.page': 'This page',
  'form.mode.site': 'Whole site',
  'form.upTo': 'Up to',
  'form.pages': '{n} pages',
  'form.scan': 'Scan',
  'form.starting': 'Starting…',
  'form.errorRequired': 'Enter the address of the website you want to scan.',
  'form.errorStart': 'The scan could not be started.',
  'demo.prefix': 'No site handy?',
  'demo.button': 'Scan the demo bakery site',
  'demo.suffix': '– a small Hebrew website with problems planted on purpose.',

  'checks.title': 'What gets checked',
  'checks.wcag.title': 'WCAG 2.2 AA',
  'checks.wcag.body':
    'Over 90 rules from axe-core, the engine used by Microsoft, Google and the US government: contrast, alt text, labels, keyboard access, ARIA.',
  'checks.he.title': 'Hebrew and RTL',
  'checks.he.body':
    'Pages written in Hebrew but declared as English, missing dir="rtl", Hebrew paragraphs forced left-to-right, justified Hebrew text.',
  'checks.il.title': 'Israeli regulations',
  'checks.il.body':
    'Israeli accessibility regulations require a published accessibility statement (הצהרת נגישות). Every page is checked for a link to one.',

  'recent.title': 'Recent scans',
  'recent.loading': 'Loading…',
  'recent.empty': 'Scans you run will appear here, so you can compare results over time.',
  'recent.address': 'Address',
  'recent.score': 'Score',
  'recent.types': 'Issue types',
  'recent.scanned': 'Scanned',
  'recent.single': 'single page',
  'recent.pages': '{n} pages',
  'recent.failed': 'Failed',
  'recent.scanning': 'Scanning…',
  'counts.none': 'No issues',

  'scan.loading': 'Loading…',
  'scan.notFound': 'Scan not found',
  'scan.queued': 'Waiting for a free scanner…',
  'scan.running': 'Scanning…',
  'scan.progressLabel': 'Scan progress',
  'scan.progressSite': '{done} of {total} pages checked',
  'scan.progressPage': 'Opening the page in a real browser and running over 90 checks',
  'scan.failed': 'The scan could not finish',
  'scan.tryAnother': 'Try another address',

  'result.scoreFor': 'Accessibility score {score} out of 100 for ',
  'result.grade': 'Grade {grade}',
  'result.pages.one': '1 page',
  'result.pages.other': '{n} pages',
  'result.scanned': 'scanned {when}',
  'diff.since': 'since the',
  'diff.previous': 'previous scan',
  'diff.new.one': '1 new problem type.',
  'diff.new.other': '{n} new problem types.',
  'diff.fixed.one': '1 fixed.',
  'diff.fixed.other': '{n} fixed.',
  'spark.empty': 'Scan this address again later to see the trend.',
  'spark.label': 'Score went from {from} to {to} over {n} scans',
  'spark.point': 'Scan from {date}: {score}',
  'spark.caption': '{n} scans · dashed line marks 90',
  'action.pdf': 'Download PDF report',
  'action.rescan': 'Scan again',
  'action.badge': 'Copy README badge',
  'action.badgeCopied': 'Badge copied',
  'action.delete': 'Delete',
  'action.confirmDelete': 'Delete this scan and its screenshots?',
  'result.pagesNav': 'Scanned pages',
  'result.pageError': 'This page could not be scanned: {error}',
  'issues.count.one': '1 problem type',
  'issues.count.other': '{n} problem types',
  'issues.passed': '{n} rules passed',
  'filter.severity': 'Filter by severity',
  'filter.source': 'Filter by check type',
  'filter.all': 'All checks',
  'filter.wcag': 'WCAG',
  'filter.israel': 'Hebrew & Israel',
  'filter.hideThirdParty': 'Hide third-party',
  'issues.empty': 'Nothing matches these filters. Automated checks passed – now try the page with a keyboard and a screen reader.',
  'issue.elements': '{n} elements',
  'issue.howToFix': 'How to fix',
  'issue.israelTag': 'Hebrew / Israel check',
  'issue.wcag': 'WCAG {list}',
  'issue.docs': 'Rule documentation',
  'issue.show': 'Show on page',
  'issue.notVisible': 'Not visible',
  'issue.thirdParty': 'Third-party: {name}',
  'shot.label': 'Page screenshot with problems outlined',
  'shot.alt': 'Screenshot of {title}',
  'shot.none': 'No screenshot for this page.',

  'score.how': 'How is this score calculated?',
  'score.how.p1':
    'Each problem type costs points by severity – critical 10, serious 6, moderate 3, minor 1 – and costs more when it affects more elements. The total is turned into a score from 0 to 100, so the first problems hurt the most.',
  'score.how.p2.before':
    'Elements that belong to third-party widgets such as maps, chat bubbles, cookie banners and video embeds count at ',
  'score.how.p2.after':
    ' of a normal element, because you usually cannot fix them yourself. They are still listed, and you can hide them with “{filter}”.',
} as const;

export type Key = keyof typeof en;
