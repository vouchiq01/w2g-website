// Runs the auto-blog and photo copy against stand-ins, so no API key or network is needed.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';

const requests = [];
const replies = [];
const openai = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => {
    requests.push(JSON.parse(body));
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(replies.shift()) } }] }));
  });
});
await new Promise((resolve) => openai.listen(0, resolve));

process.env.DATA_DIR = 'memory';
process.env.DATABASE_URL = '';
process.env.OPENAI_API_KEY = 'test-key';
process.env.OPENAI_BASE_URL = `http://127.0.0.1:${openai.address().port}`;
process.env.REVALIDATE_SECRET = '';
process.env.SUPABASE_URL = '';

const { initDb, closeDb, query, one } = await import('../src/db.js');
const { seedIfEmpty } = await import('../src/seed.js');
const { runAutoBlog } = await import('../src/blog.js');
const { importOldSitePhotos, uploadDir } = await import('../src/storage.js');

before(async () => {
  await initDb();
  await seedIfEmpty();
});
after(async () => {
  openai.close();
  await closeDb();
});

const article = (title) => ({ title, excerpt: 'Short summary', content: `## Section\n${'Useful words. '.repeat(80)}`, seo_title: title, seo_description: 'About it', tags: ['coworking'] });

test('writes the queued topic, publishes it and marks the topic used', async () => {
  const topic = await one('select * from blog_topics where not used order by sort, id limit 1');
  replies.push(article('Leaving the cafe behind for a real desk'));
  const { post } = await runAutoBlog({ force: true });
  assert.equal(post.status, 'published');
  assert.equal(post.source, 'ai');
  assert.ok(post.cover_url);
  assert.match(requests[0].messages[1].content, new RegExp(topic.topic.slice(0, 20)));
  assert.equal((await one('select used from blog_topics where id = $1', [topic.id])).used, true);
  // Only prices the owner has checked are given to the writer.
  assert.match(requests[0].messages[0].content, /Day Pass ₹99/);
  assert.doesNotMatch(requests[0].messages[0].content, /5500/);
});

test('waits for the schedule, and retries a repeated title', async () => {
  assert.equal((await runAutoBlog()).skipped, 'not due yet');
  await query("update posts set created_at = now() - interval '10 days' where source = 'ai'");
  replies.push(article('Leaving the cafe behind for a real desk'), article('Hiring interviews without a spare room'));
  const before = requests.length;
  const { post } = await runAutoBlog();
  assert.equal(requests.length - before, 2);
  assert.equal(post.title, 'Hiring interviews without a spare room');
});

test('rejects an article that is too short', async () => {
  replies.push({ title: 'Tiny note about standing desks', content: 'Too short' });
  await assert.rejects(runAutoBlog({ force: true }), /too short/);
});

test('copies old-site photos into our storage and rewrites the links', async () => {
  const realFetch = globalThis.fetch;
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const fetched = [];
  globalThis.fetch = async (url) => { fetched.push(String(url)); return new Response(png); };
  try {
    const result = await importOldSitePhotos('http://api.test');
    assert.equal(result.failed, 0);
    assert.ok(result.copied >= 10);
    assert.ok(fetched.every((u) => u.startsWith('https://work2gather.in/wp-content/uploads/')));
    assert.equal((await query("select id from gallery where image_url like 'https://work2gather.in/%'")).length, 0);
  } finally {
    globalThis.fetch = realFetch;
    for (const row of await query('select path from media')) fs.rmSync(`${uploadDir}/${row.path}`, { force: true });
  }
});
