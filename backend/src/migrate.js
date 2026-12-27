import fs from 'node:fs';
import path from 'node:path';
import { root } from './config.js';
import { tx } from './db.js';

// One-time data changes for a database that was seeded before them. Each file in
// src/migrations holds one statement per line, runs once and is then recorded.
export async function migrate() {
  const dir = path.join(root, 'src', 'migrations');
  const ran = [];
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    await tx(async (q) => {
      const fresh = await q('insert into migrations (id) values ($1) on conflict (id) do nothing returning id', [file]);
      if (!fresh.length) return;
      for (const line of fs.readFileSync(path.join(dir, file), 'utf8').split(/\r?\n/)) {
        if (line.trim() && !line.startsWith('--')) await q(line);
      }
      ran.push(file);
    });
  }
  return ran;
}
