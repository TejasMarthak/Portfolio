const { Resend } = require('resend');

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\r?\n/g, '<br>');
}

function createEmailService({ env = process.env, ResendClient = Resend } = {}) {
  function getConfiguration() {
    const apiKey = String(env.RESEND_API_KEY || '').trim();
    const from = String(env.EMAIL_FROM || '').trim();
    const to = String(env.EMAIL_TO || '').trim();
    return apiKey && from && to ? { apiKey, from, to } : null;
  }

  async function sendEmail({ source, name, email, phone, subject, projectType, message }) {
    const config = getConfiguration();
    if (!config) return { status: 'not_configured' };

    const sourceLabel = source === 'photo' ? 'Photography' : source === 'pro' ? 'Developer' : 'CMS';
    const safeSubject = String(subject || 'Email delivery test').replace(/[\r\n]+/g, ' ').slice(0, 180);
    const fields = [
      ['Site', sourceLabel],
      ['Name', name],
      ['Email', email],
      ['Phone', phone],
      ['Subject', safeSubject],
      ['Project type', projectType],
      ['Message', message]
    ].filter(([, value]) => value);
    const text = fields.map(([label, value]) => `${label}: ${value}`).join('\n');
    const html = `<h2>${escapeHtml(sourceLabel)} contact request</h2><dl>${fields
      .map(([label, value]) => `<dt><strong>${escapeHtml(label)}</strong></dt><dd>${escapeHtml(value)}</dd>`)
      .join('')}</dl>`;
    let result;
    try {
      const client = new ResendClient(config.apiKey);
      result = await client.emails.send({
        from: config.from,
        to: config.to,
        replyTo: email || undefined,
        subject: `[${sourceLabel.toLowerCase()}] ${safeSubject}`,
        text,
        html
      });
    } catch {
      const error = new Error('Email provider request failed.');
      error.code = 'EMAIL_PROVIDER_UNAVAILABLE';
      throw error;
    }

    if (result?.error) {
      const error = new Error('Email provider rejected the message.');
      error.code = 'EMAIL_PROVIDER_REJECTED';
      throw error;
    }
    if (!result?.data?.id) {
      const error = new Error('Email provider returned no delivery identifier.');
      error.code = 'EMAIL_PROVIDER_INVALID_RESPONSE';
      throw error;
    }
    return { status: 'sent' };
  }

  return {
    sendContactEmail(contact) {
      return sendEmail(contact);
    },
    sendTestEmail() {
      const recipient = getConfiguration()?.to || '';
      if (!recipient) return Promise.resolve({ status: 'not_configured' });
      return sendEmail({
        source: 'admin',
        name: 'Portfolio CMS',
        email: recipient,
        phone: '',
        subject: 'Email delivery test',
        projectType: '',
        message: 'This is a test of the portfolio contact email configuration.'
      });
    }
  };
}

const emailService = createEmailService();

module.exports = { createEmailService, emailService, escapeHtml };
