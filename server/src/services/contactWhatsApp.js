const { normalizeWhatsAppPhoneNumber } = require('../utils/whatsappPhoneNumber');
const {
  default: defaultMessageTemplate,
  statusUpdate: defaultStatusMessageTemplate
} = require('../../../shared/whatsappMessageTemplate.json');
const contactStatuses = require('../../../shared/contactStatuses.json');
const contactStatusLabels = Object.fromEntries(contactStatuses.map(({ value, label }) => [value, label]));

function compileMessage(template, values, fields) {
  const allowedFields = fields.join('|');
  const placeholder = new RegExp(`\\{(${allowedFields})\\}`, 'g');
  return String(template || '').slice(0, 10000).replace(placeholder, (_match, key) => values[key]);
}

function createContactWhatsAppLink(phoneNumber, contact, messageTemplate = defaultMessageTemplate) {
  const number = normalizeWhatsAppPhoneNumber(phoneNumber);
  if (!number) return '';

  const values = {
    source: contact.source === 'photo' ? 'Photography' : 'Developer',
    name: contact.name || '',
    email: contact.email || '',
    phone: contact.phone || '',
    subject: contact.subject || '',
    projectType: contact.projectType || '',
    message: contact.message || ''
  };
  const message = compileMessage(
    messageTemplate || defaultMessageTemplate,
    values,
    ['source', 'name', 'email', 'phone', 'subject', 'projectType', 'message']
  );
  if (!message.trim()) return '';
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

function createContactStatusWhatsAppLink(contact, messageTemplate) {
  const number = normalizeWhatsAppPhoneNumber(contact.phone);
  if (!number) return '';

  const values = {
    name: contact.name || '',
    source: contact.source === 'photo' ? 'Photography' : 'Developer',
    subject: contact.subject || '',
    projectType: contact.projectType || '',
    status: contactStatusLabels[contact.status] || 'Updated'
  };
  const message = compileMessage(
    messageTemplate || defaultStatusMessageTemplate,
    values,
    ['name', 'source', 'subject', 'projectType', 'status']
  );
  if (!message.trim()) return '';
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

module.exports = { createContactWhatsAppLink, createContactStatusWhatsAppLink };
