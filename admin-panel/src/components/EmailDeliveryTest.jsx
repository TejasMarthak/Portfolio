import { useMutation } from '@tanstack/react-query';
import { Mail, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../api';

export default function EmailDeliveryTest() {
  const test = useMutation({
    mutationFn: () => api.post('/api/email/test', {}, { timeout: 30000 }),
    onSuccess: () => toast.success('Email test sent. Check the configured inbox.'),
    onError: (error) => toast.error(error.response?.data?.code
      ? `Email test failed (${error.response.data.code}).`
      : error.response?.data?.error || 'Email test could not be completed.')
  });

  return (
    <section className="panel whatsapp-panel" aria-labelledby="email-test-heading">
      <div className="panel-title">
        <div>
          <h2 id="email-test-heading">Email notifications</h2>
          <p>Send a test email using the API's configured Resend account.</p>
        </div>
        <button type="button" className="button button-muted" onClick={() => test.mutate()} disabled={test.isPending}>
          <Send size={14} />{test.isPending ? 'Sending test…' : 'Send test email'}
        </button>
      </div>
      <div className="whatsapp-content">
        {test.isError && <EmailTestError error={test.error.response?.data || test.error} />}
        <p className="whatsapp-footnote"><Mail size={12} /> Configure <code>RESEND_API_KEY</code>, <code>EMAIL_FROM</code>, and <code>EMAIL_TO</code> on the API. The sender must be verified with Resend.</p>
      </div>
    </section>
  );
}

function EmailTestError({ error }) {
  const guidance = error.code === 'EMAIL_CONFIG_MISSING'
    ? ' Set RESEND_API_KEY, EMAIL_FROM, and EMAIL_TO in the API environment.'
    : ' Check the API logs and verify the sender address in Resend.';
  return (
    <p className="whatsapp-error" role="alert">
      Email test failed: {error.code || 'EMAIL_SEND_FAILED'}.{guidance}
    </p>
  );
}
