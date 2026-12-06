import { getCountries, getCountryCallingCode } from 'libphonenumber-js';

const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });

export const DEFAULT_PHONE_COUNTRY = 'IN';

export const COUNTRY_CALLING_CODES = getCountries()
  .map((country) => ({
    country,
    callingCode: getCountryCallingCode(country),
    name: countryNames.of(country) || country
  }))
  .sort((first, second) => first.name.localeCompare(second.name) || first.country.localeCompare(second.country));

export const SUPPORTED_PHONE_COUNTRIES = new Set(COUNTRY_CALLING_CODES.map(({ country }) => country));
