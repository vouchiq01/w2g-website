import { test, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.DATA_DIR = 'memory';
process.env.DATABASE_URL = '';

const { initDb, closeDb, query } = await import('../src/db.js');
const { seedIfEmpty } = await import('../src/seed.js');
const { migrate } = await import('../src/migrate.js');

after(closeDb);

test('photo paths in an already-seeded database are updated once', async () => {
  await initDb();
  await seedIfEmpty();
  const count = async () => (await query('select count(*)::int as n from gallery'))[0].n;
  const fresh = await count();

  // Put a few rows back the way the first release seeded them.
  await query("update gallery set image_url = '/photos/w2g/WA0010.jpg' where image_url = '/photos/space/reception-wide.jpg'");
  await query("update offers set image_url = '/photos/w2g/Branch2-9.jpg' where slug = 'day-pass-99'");
  await query("delete from gallery where image_url = '/photos/space/plant.jpg'");
  await query("insert into gallery (image_url, caption) values ('/photos/w2g/Branch1-4.jpg', 'Private cabin')");

  assert.equal((await migrate()).length, 2);
  assert.equal(await count(), fresh);
  assert.deepEqual(await query("select image_url from gallery where image_url like '/photos/w2g/%'"), []);
  assert.equal((await query("select image_url from offers where slug = 'day-pass-99'"))[0].image_url, '/photos/space/desk-rows.jpg');

  // Later admin changes are left alone.
  await query("delete from gallery where image_url = '/photos/space/plant.jpg'");
  assert.deepEqual(await migrate(), []);
  assert.equal(await count(), fresh - 1);
});
