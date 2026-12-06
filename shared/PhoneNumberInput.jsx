import { COUNTRY_CALLING_CODES, DEFAULT_PHONE_COUNTRY } from './countryCallingCodes.js';

export default function PhoneNumberInput({
  country = DEFAULT_PHONE_COUNTRY,
  nationalNumber = '',
  onCountryChange,
  onNationalNumberChange,
  onFieldGroupBlur,
  wrapperClassName = '',
  fieldClassName = '',
  countryLabel = 'Country code',
  numberLabel = 'Mobile number',
  numberPlaceholder = 'Enter your number',
  required = true,
  disabled = false
}) {
  return (
    <div
      className={`phone-number-input ${wrapperClassName}`.trim()}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onFieldGroupBlur?.();
      }}
    >
      <label className={fieldClassName}>
        <span className="phone-number-field-label">{countryLabel}{required && <span className="required-mark" aria-hidden="true"> *</span>}</span>
        <select
          name="phoneCountry"
          value={country}
          onChange={(event) => onCountryChange(event.target.value)}
          required={required}
          disabled={disabled}
          autoComplete="country"
        >
          {COUNTRY_CALLING_CODES.map(({ country: countryCode, callingCode, name }) => (
            <option value={countryCode} key={countryCode}>{name} (+{callingCode})</option>
          ))}
        </select>
      </label>
      <label className={fieldClassName}>
        <span className="phone-number-field-label">{numberLabel}{required && <span className="required-mark" aria-hidden="true"> *</span>}</span>
        <input
          name="phoneNumber"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder={numberPlaceholder}
          value={nationalNumber}
          onChange={(event) => onNationalNumberChange(event.target.value.replace(/\D/g, '').slice(0, 15))}
          required={required}
          maxLength="15"
          disabled={disabled}
        />
      </label>
    </div>
  );
}
