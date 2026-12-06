const { parsePhoneNumberFromString } = require('libphonenumber-js/max');

function normalizeWhatsAppPhoneNumber(value) {
  const phone = parsePhoneNumberFromString(String(value || '').trim(), { extract: false });
  if (!phone || !phone.isPossible()) return '';

  const type = phone.getType();
  if (type && !['MOBILE', 'FIXED_LINE_OR_MOBILE'].includes(type)) return '';
  // Indian mobile prefixes can be valid before they appear in libphonenumber metadata.
  const indianMobileRange = phone.country === 'IN' && /^91[6-9]\d{9}$/.test(phone.number.slice(1));
  if (!phone.isValid() && !indianMobileRange) return '';
  return phone.number.slice(1);
}

module.exports = { normalizeWhatsAppPhoneNumber };
