const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeWhatsAppPhoneNumber } = require('../src/utils/whatsappPhoneNumber');
const { createContactWhatsAppLink, createContactStatusWhatsAppLink } = require('../src/services/contactWhatsApp');
const contactStatuses = require('../../shared/contactStatuses.json');

test('normalizes a valid Indian example and rejects incomplete Indian mobile numbers', () => {
  assert.equal(normalizeWhatsAppPhoneNumber('+91 98765 43210'), '919876543210');
  assert.equal(normalizeWhatsAppPhoneNumber('+91 12345'), '');
  assert.equal(normalizeWhatsAppPhoneNumber('9876543210'), '');
});

test('normalizes other international numbers without assuming a country code', () => {
  assert.equal(normalizeWhatsAppPhoneNumber('+1 (202) 555-0123'), '12025550123');
  assert.equal(normalizeWhatsAppPhoneNumber('invalid'), '');
  assert.equal(normalizeWhatsAppPhoneNumber('+44 7700 900123'), '');
});

test('creates an encoded WhatsApp draft for valid configured numbers only', () => {
  const template = '{source}: {name} {email} {phone} {subject} {projectType} {message}';
  const url = createContactWhatsAppLink('+1 (202) 555-0123', {
    source: 'photo',
    name: 'Test visitor',
    email: 'visitor@example.test',
    phone: '+91 12345 67890',
    subject: 'Portrait session',
    projectType: 'Portrait',
    message: 'Please share availability.'
  }, template);
  assert.match(url, /^https:\/\/wa\.me\/12025550123\?text=/);
  const message = new URL(url).searchParams.get('text');
  assert.match(message, /Photography: Test visitor visitor@example\.test/);
  assert.match(message, /\+91 12345 67890 Portrait session Portrait Please share availability\./);
  assert.equal(createContactWhatsAppLink('invalid', { source: 'pro' }, template), '');
});

test('creates a status-update draft for the inquiry mobile number without adding other inquiry details', () => {
  const url = createContactStatusWhatsAppLink({
    name: 'Test visitor',
    phone: '+1 (202) 555-0123',
    source: 'photo',
    subject: 'Portrait session',
    projectType: 'Portrait',
    status: 'contacted',
    email: 'visitor@example.test',
    message: 'Sensitive inquiry details'
  }, 'Hello {name}: your {source} inquiry “{subject}” is now {status}.');

  const draft = new URL(url);
  assert.equal(draft.origin, 'https://wa.me');
  assert.equal(draft.pathname, '/12025550123');
  assert.equal(draft.searchParams.get('text'), 'Hello Test visitor: your Photography inquiry “Portrait session” is now Contacted.');
  assert.doesNotMatch(draft.searchParams.get('text'), /visitor@example\.test|Sensitive inquiry details/);
});

test('uses the shared default status-update template when settings have no override', () => {
  const url = createContactStatusWhatsAppLink({
    name: 'Test visitor',
    phone: '+1 (202) 555-0123',
    source: 'pro',
    subject: 'Test inquiry',
    status: 'in_review'
  });

  assert.match(new URL(url).searchParams.get('text'), /your Developer inquiry “Test inquiry” is now marked as In review/);
});

test('uses the configured display label for every inquiry status in WhatsApp drafts', () => {
  for (const { value, label } of contactStatuses) {
    const url = createContactStatusWhatsAppLink({
      name: 'Test visitor',
      phone: '+1 (202) 555-0123',
      status: value
    }, '{status}');

    assert.equal(new URL(url).searchParams.get('text'), label);
  }
});
