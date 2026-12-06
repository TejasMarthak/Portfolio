const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const SiteSettings = require('../src/models/SiteSettings');
const settingsRouter = require('../src/routes/settings');

test('CMS settings reads bypass the public response cache', async (context) => {
  const originalFindOneAndUpdate = SiteSettings.findOneAndUpdate;
  SiteSettings.findOneAndUpdate = async () => ({ contact: {} });

  const app = express();
  app.use('/api/settings', settingsRouter);
  const server = app.listen(0);
  context.after(() => {
    SiteSettings.findOneAndUpdate = originalFindOneAndUpdate;
    return new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  });
  await new Promise((resolve) => server.once('listening', resolve));

  const origin = `http://127.0.0.1:${server.address().port}/api/settings`;
  const cmsResponse = await fetch(`${origin}?cms=1`);
  assert.equal(cmsResponse.headers.get('cache-control'), 'private, no-store');

  const publicResponse = await fetch(origin);
  assert.equal(publicResponse.headers.get('cache-control'), 'public, max-age=300, stale-while-revalidate=60');
});
