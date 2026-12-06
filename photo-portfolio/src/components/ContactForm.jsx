import { useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { api } from '../api';
import PhoneNumberInput from '../../../shared/PhoneNumberInput.jsx';
import { DEFAULT_PHONE_COUNTRY } from '../../../shared/countryCallingCodes.js';
import { normalizeMobileNumber } from '../../../shared/phoneNumber.js';

export default function ContactForm({ projectTypes }) {
  const [busy, setBusy] = useState(false);
  const [submission, setSubmission] = useState(null);
  const [phoneCountry, setPhoneCountry] = useState(DEFAULT_PHONE_COUNTRY);
  const [phoneNumber, setPhoneNumber] = useState('');

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const phone = normalizeMobileNumber(values.phoneNumber, values.phoneCountry);
    if (!phone) {
      toast.error('Enter a valid mobile number for the selected country.');
      return;
    }
    delete values.phoneCountry;
    delete values.phoneNumber;
    setSubmission(null);
    setBusy(true);
    try {
      const { data } = await api.post('/api/contact', { ...values, phone, source: 'photo' }, { timeout: 30000 });
      form.reset();
      setPhoneCountry(DEFAULT_PHONE_COUNTRY);
      setPhoneNumber('');
      setSubmission(data);
      if (data.whatsappDraftUrl) {
        const emailStatus = data.emailNotification === 'sent'
          ? 'Email notification sent.'
          : data.emailNotification === 'not_configured'
            ? 'Email notification is not configured.'
            : 'Email notification failed; your inquiry is still saved.';
        toast(`${emailStatus} Opening WhatsApp. Review the draft and send it yourself.`, { duration: 1800 });
        window.setTimeout(() => window.location.assign(data.whatsappDraftUrl), 1500);
      } else {
        toast.error(data.emailNotification === 'sent'
          ? 'Inquiry saved and email notification sent, but WhatsApp redirect is unavailable.'
          : 'Inquiry saved, but no valid WhatsApp number is configured. Do not submit it again.');
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Could not confirm submission. Your inquiry may already be received; wait before trying again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <motion.form className="photo-contact-form" onSubmit={submit} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <label><span className="field-label-name">Name<span className="required-mark" aria-hidden="true"> *</span></span><input name="name" autoComplete="name" placeholder="Your name" required maxLength="120" /></label>
        <label><span className="field-label-name">Email<span className="required-mark" aria-hidden="true"> *</span></span><input name="email" type="email" autoComplete="email" placeholder="you@example.com" required maxLength="254" /></label>
        <PhoneNumberInput
          country={phoneCountry}
          nationalNumber={phoneNumber}
          onCountryChange={setPhoneCountry}
          onNationalNumberChange={setPhoneNumber}
          wrapperClassName="photo-field-wide"
          numberPlaceholder="National digits only"
        />
        <label><span className="field-label-name">Subject<span className="required-mark" aria-hidden="true"> *</span></span><input name="subject" placeholder="What is this about?" required maxLength="180" /></label>
        <label><span className="field-label-name">Project type</span>
          <select name="projectType" defaultValue="">
            <option value="">Select a project type</option>
            {projectTypes.map((type) => <option value={type} key={type}>{type}</option>)}
          </select>
        </label>
        <label className="photo-field-wide"><span className="field-label-name">Message<span className="required-mark" aria-hidden="true"> *</span></span><textarea name="message" rows="4" placeholder="Tell me a little about your project or inquiry" required maxLength="5000" /></label>
        <p className="contact-whatsapp-notice photo-field-wide">After saving, you’ll be redirected to WhatsApp with these details in a draft. Review and send it there.</p>
        <button className="photo-button photo-button-fill photo-field-wide" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send an inquiry'} <span aria-hidden="true">↗</span></button>
      </motion.form>
      {submission && <div className="contact-result" role="status">
        <p><strong>Your inquiry was saved.</strong></p>
        <p>{submission.emailNotification === 'sent'
          ? 'The site owner was notified by email.'
          : submission.emailNotification === 'not_configured'
            ? 'The owner email notification is not configured yet. Your inquiry is still saved.'
            : 'The owner email notification could not be sent. Your inquiry is still saved; please do not submit it again.'}</p>
        {submission.whatsappDraftUrl
          ? <p>Opening WhatsApp with your submitted details. Review the draft and send it yourself.</p>
          : <p>A WhatsApp draft is unavailable because no valid public WhatsApp number is configured.</p>}
      </div>}
    </>
  );
}
