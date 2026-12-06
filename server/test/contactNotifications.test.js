const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { createContactRouter } = require('../src/routes/contact');

function createServer(context, dependencies) {
  const app = express();
  app.use(express.json());
  app.use('/api/contact', createContactRouter({
    verifyAccess: (_req, _res, next) => next(),
    verifyCsrf: (_req, _res, next) => next(),
    adminWrite: (_req, _res, next) => next(),
    contactRateLimit: (_req, _res, next) => next(),
    ...dependencies
  }));
  const server = app.listen(0);
  context.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  return new Promise((resolve) => server.once('listening', () => resolve(server)));
}

function validSubmission(overrides = {}) {
  return {
    source: 'pro',
    name: 'Test visitor',
    email: 'visitor@example.com',
    phone: '+1 (202) 555-0123',
    subject: 'Test inquiry',
    message: 'Testing the contact form',
    ...overrides
  };
}

test('saves an inquiry, reports email delivery, and returns a WhatsApp draft with submitted values', async (context) => {
  const events = [];
  let savedValues;
  const server = await createServer(context, {
    Contact: {
      create: async (values) => {
        events.push('saved');
        savedValues = values;
        return { ...values, _id: 'contact-test-id', toObject() { return { ...this }; } };
      },
      updateOne: async (query, update) => {
        events.push('email-status-updated');
        assert.deepEqual(query, { _id: 'contact-test-id' });
        assert.deepEqual(update, { $set: { emailSent: true } });
        return { matchedCount: 1 };
      }
    },
    SiteSettings: {
      findOne: () => ({
        lean: async () => ({
          contact: {
            whatsapp: '+1 (202) 555-0123',
            whatsappMessageTemplate: 'Hello {name} ({email}) from {source}: {subject} — {message}'
          }
        })
      })
    },
    sendContactEmail: async (contact) => {
      events.push('email-sent');
      assert.equal(contact._id, 'contact-test-id');
      assert.equal(contact.message, 'Testing the contact form');
      return { status: 'sent' };
    }
  });

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/contact`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(validSubmission())
  });
  const body = await response.json();

  assert.equal(response.status, 202);
  assert.equal(body.ok, true);
  assert.equal(body.contactId, 'contact-test-id');
  assert.equal(body.emailNotification, 'sent');
  assert.equal(savedValues.source, 'pro');
  assert.equal(savedValues.phone, '+12025550123');
  assert.deepEqual(events, ['saved', 'email-sent', 'email-status-updated']);
  const draft = new URL(body.whatsappDraftUrl);
  assert.equal(draft.origin, 'https://wa.me');
  assert.equal(draft.pathname, '/12025550123');
  const draftText = draft.searchParams.get('text');
  assert.match(draftText, /Hello Test visitor \(visitor@example\.com\) from Developer: Test inquiry/);
  assert.match(draftText, /Testing the contact form/);
});

test('a provider failure does not undo a saved contact or claim delivery', async (context) => {
  const errors = [];
  const originalError = console.error;
  console.error = (...args) => errors.push(args);
  context.after(() => {
    console.error = originalError;
  });
  let saved = false;
  const server = await createServer(context, {
    Contact: {
      create: async (values) => {
        saved = true;
        return { ...values, _id: 'saved-contact', toObject() { return { ...this }; } };
      },
      updateOne: async () => {
        assert.fail('Failed delivery must not mark the email as sent');
      }
    },
    SiteSettings: {
      findOne: () => ({ lean: async () => ({ contact: { whatsapp: 'invalid' } }) })
    },
    sendContactEmail: async () => {
      throw Object.assign(new Error('provider failure'), { code: 'EMAIL_PROVIDER_REJECTED' });
    }
  });

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/contact`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(validSubmission())
  });
  const body = await response.json();

  assert.equal(response.status, 202);
  assert.equal(saved, true);
  assert.equal(body.emailNotification, 'failed');
  assert.equal(body.whatsappDraftUrl, null);
  assert.equal(errors.length, 1);
  assert.equal(errors[0][0], '[contact] email notification not sent:');
  assert.equal(errors[0][1], 'EMAIL_PROVIDER_REJECTED');
});

test('reports missing email configuration without preventing inquiry delivery or save', async (context) => {
  let saved = false;
  const server = await createServer(context, {
    Contact: {
      create: async (values) => {
        saved = true;
        return { ...values, _id: 'saved-contact', toObject() { return { ...this }; } };
      },
      updateOne: async () => assert.fail('An unconfigured email must not be marked as sent')
    },
    SiteSettings: {
      findOne: () => ({ lean: async () => ({ contact: {} }) })
    },
    sendContactEmail: async () => ({ status: 'not_configured' })
  });

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/contact`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(validSubmission())
  });

  assert.equal(response.status, 202);
  assert.equal(saved, true);
  assert.equal((await response.json()).emailNotification, 'not_configured');
});

test('rejects invalid contact details before saving or notifying', async (context) => {
  let saveCalled = false;
  const server = await createServer(context, {
    Contact: {
      create: async () => {
        saveCalled = true;
        throw new Error('Should not be called');
      }
    },
    SiteSettings: {
      findOne: () => ({ lean: async () => ({ contact: {} }) })
    },
    sendContactEmail: async () => assert.fail('Invalid submissions must not trigger email')
  });

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/contact`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(validSubmission({ email: 'not-an-email' }))
  });

  assert.equal(response.status, 400);
  assert.equal(saveCalled, false);

  const invalidPhone = await fetch(`http://127.0.0.1:${server.address().port}/api/contact`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(validSubmission({ phone: '+44 7700 900123' }))
  });
  assert.equal(invalidPhone.status, 400);
  assert.match((await invalidPhone.json()).error, /international mobile number/);
  assert.equal(saveCalled, false);

  const missingPhone = await fetch(`http://127.0.0.1:${server.address().port}/api/contact`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(validSubmission({ phone: undefined }))
  });
  assert.equal(missingPhone.status, 400);
  assert.equal(saveCalled, false);

  const recipientOverride = await fetch(`http://127.0.0.1:${server.address().port}/api/contact`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(validSubmission({ recipient: 'attacker@example.com' }))
  });
  assert.equal(recipientOverride.status, 400);
  assert.equal(saveCalled, false);
});

test('builds an authenticated WhatsApp status draft from the saved inquiry and settings template', async (context) => {
  const server = await createServer(context, {
    Contact: {
      findById: (id) => ({
        lean: async () => id === 'saved-contact'
          ? {
            _id: id,
            name: 'Test visitor',
            phone: '+1 (202) 555-0123',
            email: 'visitor@example.test',
            source: 'photo',
            subject: 'Portrait session',
            projectType: 'Portrait',
            message: 'Private inquiry message',
            status: 'contacted'
          }
          : null
      })
    },
    SiteSettings: {
      findOne: () => ({
        lean: async () => ({
          contact: {
            whatsappStatusMessageTemplate: 'Hello {name}, the {source} inquiry “{subject}” is {status}.'
          }
        })
      })
    }
  });

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/contact/saved-contact/whatsapp-status-draft`);
  const body = await response.json();

  assert.equal(response.status, 200);
  const draft = new URL(body.whatsappDraftUrl);
  assert.equal(draft.origin, 'https://wa.me');
  assert.equal(draft.pathname, '/12025550123');
  assert.equal(draft.searchParams.get('text'), 'Hello Test visitor, the Photography inquiry “Portrait session” is Contacted.');
  assert.doesNotMatch(draft.searchParams.get('text'), /visitor@example\.test|Private inquiry message/);
});

test('accepts professional inquiry statuses and rejects statuses outside the configured workflow', async (context) => {
  const contact = {
    _id: 'saved-contact',
    phone: '+12025550123',
    whatsappPhoneValid: true,
    status: 'new',
    toObject() { return { ...this }; }
  };
  const server = await createServer(context, {
    Contact: {
      findByIdAndUpdate: async (_id, update) => {
        contact.status = update.$set.status;
        return contact;
      }
    }
  });

  for (const status of ['in_review', 'contacted', 'awaiting_response', 'confirmed', 'rejected', 'completed']) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/contact/saved-contact`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status })
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).contact.status, status);
  }

  const unsupported = await fetch(`http://127.0.0.1:${server.address().port}/api/contact/saved-contact`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ status: 'archived' })
  });
  assert.equal(unsupported.status, 400);
});

test('rejects WhatsApp status drafts for inquiries without a valid saved mobile number', async (context) => {
  const server = await createServer(context, {
    Contact: {
      findById: () => ({ lean: async () => ({ phone: '' }) })
    },
    SiteSettings: {
      findOne: () => ({ lean: async () => ({ contact: {} }) })
    }
  });

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/contact/contact-without-phone/whatsapp-status-draft`);
  const body = await response.json();

  assert.equal(response.status, 422);
  assert.match(body.error, /valid mobile number/);
});

test('requires explicit confirmation before deleting all contact inquiries', async (context) => {
  let deleteCalls = 0;
  const server = await createServer(context, {
    Contact: {
      deleteMany: async (filter) => {
        deleteCalls += 1;
        assert.deepEqual(filter, {});
        return { deletedCount: 17 };
      }
    }
  });

  const unconfirmed = await fetch(`http://127.0.0.1:${server.address().port}/api/contact`, {
    method: 'DELETE',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ confirmation: 'delete all' })
  });
  assert.equal(unconfirmed.status, 400);
  assert.equal(deleteCalls, 0);

  const confirmed = await fetch(`http://127.0.0.1:${server.address().port}/api/contact`, {
    method: 'DELETE',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ confirmation: 'DELETE ALL' })
  });
  assert.equal(confirmed.status, 200);
  assert.deepEqual(await confirmed.json(), { deleted: 17 });
  assert.equal(deleteCalls, 1);
});
