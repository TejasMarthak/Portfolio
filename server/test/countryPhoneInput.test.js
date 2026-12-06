const { test } = require('node:test');
const assert = require('node:assert/strict');

test('country selector defaults to India and provides its calling code', async () => {
  const { COUNTRY_CALLING_CODES, DEFAULT_PHONE_COUNTRY } = await import('../../shared/countryCallingCodes.js');
  const { normalizeMobileNumber } = await import('../../shared/phoneNumber.js');
  const india = COUNTRY_CALLING_CODES.find(({ country }) => country === DEFAULT_PHONE_COUNTRY);

  assert.equal(DEFAULT_PHONE_COUNTRY, 'IN');
  assert.equal(india.callingCode, '91');
  assert.equal(normalizeMobileNumber('9999999999', DEFAULT_PHONE_COUNTRY), '+919999999999');
});

test('normalizes selected-country national digits to canonical international format', async () => {
  const { normalizeMobileNumber, splitPhoneNumber } = await import('../../shared/phoneNumber.js');

  const normalized = normalizeMobileNumber('2025550123', 'US');
  assert.equal(normalized, '+12025550123');
  assert.deepEqual(splitPhoneNumber(normalized), { country: 'US', nationalNumber: '2025550123' });
});

test('rejects invalid numbers and unsupported country selections', async () => {
  const { normalizeMobileNumber } = await import('../../shared/phoneNumber.js');

  assert.equal(normalizeMobileNumber('123', 'US'), '');
  assert.equal(normalizeMobileNumber('2025550123', 'ZZ'), '');
});
