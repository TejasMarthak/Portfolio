const test = require('node:test');
const assert = require('node:assert/strict');
const { createEmailService } = require('../src/services/email');

const contact = {
  source: 'photo',
  name: '<script>alert("name")</script>',
  email: 'visitor@example.com',
  phone: '',
  subject: 'New project',
  projectType: 'Portrait',
  message: '<img src=x onerror=alert(1)>'
};

test('sends an escaped plain-text and HTML notification through configured server credentials', async () => {
  let apiKey;
  let payload;
  class MockResend {
    constructor(key) {
      apiKey = key;
      this.emails = {
        send: async (message) => {
          payload = message;
          return { data: { id: 'mock-email-id' }, error: null };
        }
      };
    }
  }
  const service = createEmailService({
    env: {
      RESEND_API_KEY: 'test-api-key',
      EMAIL_FROM: 'verified@example.com',
      EMAIL_TO: 'owner@example.com'
    },
    ResendClient: MockResend
  });

  assert.deepEqual(await service.sendContactEmail(contact), { status: 'sent' });
  assert.equal(apiKey, 'test-api-key');
  assert.equal(payload.from, 'verified@example.com');
  assert.equal(payload.to, 'owner@example.com');
  assert.equal(payload.replyTo, 'visitor@example.com');
  assert.match(payload.text, /<script>alert\("name"\)<\/script>/);
  assert.match(payload.html, /&lt;script&gt;alert\(&quot;name&quot;\)&lt;\/script&gt;/);
  assert.match(payload.html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(payload.html, /<script>|<img/);
});

test('reports missing email configuration without creating a provider client', async () => {
  class UnexpectedResend {
    constructor() {
      assert.fail('Provider must not be initialized without configuration');
    }
  }
  const service = createEmailService({ env: {}, ResendClient: UnexpectedResend });

  assert.deepEqual(await service.sendContactEmail(contact), { status: 'not_configured' });
  assert.deepEqual(await service.sendTestEmail(), { status: 'not_configured' });
});

test('surfaces provider failures to the contact flow without exposing the raw provider response', async () => {
  class FailedResend {
    constructor() {
      this.emails = {
        send: async () => ({ error: { message: 'private provider diagnostic' } })
      };
    }
  }
  const service = createEmailService({
    env: {
      RESEND_API_KEY: 'test-api-key',
      EMAIL_FROM: 'verified@example.com',
      EMAIL_TO: 'owner@example.com'
    },
    ResendClient: FailedResend
  });

  await assert.rejects(service.sendContactEmail(contact), (error) => {
    assert.equal(error.code, 'EMAIL_PROVIDER_REJECTED');
    assert.doesNotMatch(error.message, /private provider diagnostic/);
    return true;
  });
});
