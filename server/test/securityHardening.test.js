const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { validateEnv } = require('../src/config/env');
const { getAdminAllowlist, isAllowedAdminEmail } = require('../src/config/adminPolicy');
const { normalizeHttpOrigin, normalizedOrigins } = require('../src/config/origins');

test('environment validation rejects missing required secrets', () => {
  assert.throws(() => validateEnv({
    NODE_ENV: 'test',
    MONGODB_URI: '',
    JWT_ACCESS_SECRET: 'short',
    JWT_REFRESH_SECRET: 'short'
  }), /Invalid environment configuration/);
});

test('admin allowlist supports one or more verified-policy emails', () => {
  const env = { ADMIN_EMAILS: 'one@example.test, TWO@example.test', ADMIN_EMAIL: 'legacy@example.test' };
  assert.deepEqual(getAdminAllowlist(env), ['one@example.test', 'two@example.test']);
  assert.equal(isAllowedAdminEmail('Two@Example.Test', env), true);
  assert.equal(isAllowedAdminEmail('attacker@example.test', env), false);
});

test('JWT verification rejects the wrong issuer and audience', () => {
  const secret = 'test-secret-with-more-than-thirty-two-characters';
  const options = { algorithm: 'HS256', issuer: 'portfolio-admin', audience: 'portfolio-admin-api' };
  const token = jwt.sign({ type: 'access', sub: 'admin-id' }, secret, options);
  assert.doesNotThrow(() => jwt.verify(token, secret, {
    algorithms: ['HS256'], issuer: 'portfolio-admin', audience: 'portfolio-admin-api'
  }));
  assert.throws(() => jwt.verify(token, secret, {
    algorithms: ['HS256'], issuer: 'wrong-issuer', audience: 'portfolio-admin-api'
  }), jwt.JsonWebTokenError);
});

test('configured client origins are normalized to exact browser origins', () => {
  assert.equal(normalizeHttpOrigin('https://portfolio.example.com/path'), 'https://portfolio.example.com');
  assert.equal(normalizeHttpOrigin('javascript:alert(1)'), '');
  assert.equal(normalizeHttpOrigin('https://user:password@portfolio.example.com'), '');
  assert.deepEqual(normalizedOrigins([
    'https://portfolio.example.com/',
    'https://portfolio.example.com',
    'http://localhost:5173/'
  ]), ['https://portfolio.example.com', 'http://localhost:5173']);
});

test('production environment validation requires deploy-critical integrations', () => {
  assert.throws(() => validateEnv({
    NODE_ENV: 'production',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/test',
    JWT_ACCESS_SECRET: 'test-secret-with-more-than-thirty-two-characters',
    JWT_REFRESH_SECRET: 'test-secret-with-more-than-thirty-two-characters'
  }), /Invalid environment configuration.*REDIS_URL.*SERVER_URL.*GOOGLE_CLIENT_ID/s);
});
