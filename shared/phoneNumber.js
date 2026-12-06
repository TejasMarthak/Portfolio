import { parsePhoneNumberFromString } from 'libphonenumber-js/max';
import { DEFAULT_PHONE_COUNTRY, SUPPORTED_PHONE_COUNTRIES } from './countryCallingCodes.js';

export function normalizeMobileNumber(value, country) {
  if (!SUPPORTED_PHONE_COUNTRIES.has(country)) return '';

  const phone = parsePhoneNumberFromString(String(value || '').trim(), country, { extract: false });
  if (!phone || !phone.isPossible()) return '';

  const type = phone.getType();
  if (type && !['MOBILE', 'FIXED_LINE_OR_MOBILE'].includes(type)) return '';
  const indianMobileRange = phone.country === 'IN' && /^91[6-9]\d{9}$/.test(phone.number.slice(1));
  if (!phone.isValid() && !indianMobileRange) return '';

  return phone.number;
}

export function splitPhoneNumber(value) {
  const phone = parsePhoneNumberFromString(String(value || '').trim(), { extract: false });
  if (phone && SUPPORTED_PHONE_COUNTRIES.has(phone.country)) {
    return { country: phone.country, nationalNumber: phone.nationalNumber };
  }

  return {
    country: DEFAULT_PHONE_COUNTRY,
    nationalNumber: String(value || '').replace(/\D/g, '')
  };
}
