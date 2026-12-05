import { createApp } from './app.js';
import { scans } from './db.js';
import { closeBrowser } from './scanner.js';

const PORT = Number(process.env.PORT ?? 4000);

const interrupted = scans.failInterrupted();
if (interrupted) console.log(`Marked ${interrupted} interrupted scan(s) as failed.`);

const server = createApp().listen(PORT, () => {
  console.log(`A11y Lens API listening on http://localhost:${PORT}`);
  console.log(`Try the demo site: http://localhost:${PORT}/demo/`);
});

async function shutdown() {
  server.close();
  await closeBrowser();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
