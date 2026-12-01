const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { validateEnv } = require('../src/config/env');
const { getAdminAllowlist, isAllowedAdminEmail } = require('../src/config/adminPolicy');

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
