import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { appServer } from '../server.mjs';

const port = Number(process.env.LUNARA_PW_PORT || 4198);
const dataDir = mkdtempSync(join(tmpdir(), 'lunara-pw-'));
const database = join(dataDir, 'lunara-pw.sqlite');

const server = appServer({ database });

function cleanup() {
  try {
    rmSync(dataDir, { recursive: true, force: true });
  } catch {}
}

let shuttingDown = false;
function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  server.close(() => {
    cleanup();
    process.exit(0);
  });
  setTimeout(() => {
    cleanup();
    process.exit(0);
  }, 2000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.on('exit', cleanup);

server.listen(port, '127.0.0.1', () => {
  console.log(`LUNARA Playwright server listening on http://127.0.0.1:${port}`);
});
