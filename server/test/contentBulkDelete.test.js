const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { createContentRouter } = require('../src/routes/content');

function createServer(context, updateSection, getContent = async () => ({})) {
  const app = express();
  app.use(express.json());
  app.use('/api/pro', createContentRouter('pro', {
    updateSection,
    getContent,
    verifyAccess: (_req, _res, next) => next(),
    verifyCsrf: (_req, _res, next) => next(),
    adminWrite: (_req, _res, next) => next()
  }));
  const server = app.listen(0);
  context.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  return new Promise((resolve) => server.once('listening', () => resolve(server)));
}

test('CMS content reads bypass the public response cache', async (context) => {
  const server = await createServer(context, async () => ({}), async () => ({ projects: [] }));
  const origin = `http://127.0.0.1:${server.address().port}/api/pro/content`;

  const cmsResponse = await fetch(`${origin}?cms=1`);
  assert.equal(cmsResponse.headers.get('cache-control'), 'private, no-store');

  const publicResponse = await fetch(origin);
  assert.equal(publicResponse.headers.get('cache-control'), 'public, max-age=300, stale-while-revalidate=60');
});

test('requires explicit confirmation before clearing a portfolio content section', async (context) => {
  const updates = [];
  const server = await createServer(context, async (...args) => {
    updates.push(args);
    return { projects: [] };
  });

  const unconfirmed = await fetch(`http://127.0.0.1:${server.address().port}/api/pro/projects`, {
    method: 'DELETE',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ confirmation: 'delete all' })
  });
  assert.equal(unconfirmed.status, 400);
  assert.equal(updates.length, 0);

  const confirmed = await fetch(`http://127.0.0.1:${server.address().port}/api/pro/projects`, {
    method: 'DELETE',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ confirmation: 'DELETE ALL' })
  });
  assert.equal(confirmed.status, 200);
  assert.deepEqual(updates, [['pro', 'projects', []]]);
});
