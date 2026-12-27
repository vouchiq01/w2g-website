import { config } from './config.js';
import { initDb, query } from './db.js';
import { seedIfEmpty, ensureAdmin } from './seed.js';
import { migrate } from './migrate.js';
import { ensureBucket } from './storage.js';
import { runAutoBlog } from './blog.js';
import { createApp } from './app.js';

await initDb();
if (await seedIfEmpty()) console.log('Database filled with starting content.');
for (const file of await migrate()) console.log(`Applied ${file}`);
await ensureAdmin();
await ensureBucket().catch((err) => console.warn('Storage check failed:', err.message));

const server = createApp().listen(config.port, () => console.log(`API listening on port ${config.port}`));
server.on('error', (err) => { console.error(err.message); process.exit(1); });

const quietly = (work) => work().catch((err) => console.error('Background job failed:', err.message));
const hourly = () => quietly(async () => {
  await runAutoBlog();
  // Keep a year of raw analytics.
  await query("delete from events where created_at < now() - interval '365 days'");
});
setTimeout(hourly, 30000).unref();
setInterval(hourly, 3600 * 1000).unref();
