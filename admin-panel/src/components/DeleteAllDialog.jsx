import { useState } from 'react';

export default function DeleteAllDialog({ title, message, onCancel, onConfirm, busy = false }) {
  const [confirmation, setConfirmation] = useState('');

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !busy) onCancel();
    }}>
      <section className="confirm-dialog delete-all-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-all-title">
        <h2 id="delete-all-title">{title}</h2>
        <p>{message}</p>
        <label className="delete-all-confirm-label" htmlFor="delete-all-confirmation">Type <strong>DELETE ALL</strong> to confirm</label>
        <input
          id="delete-all-confirmation"
          className="delete-all-confirm-input"
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          autoComplete="off"
          autoFocus
          disabled={busy}
        />
        <div className="dialog-actions">
          <button type="button" className="button button-muted" onClick={onCancel} disabled={busy}>Cancel</button>
          <button type="button" className="button button-danger" onClick={onConfirm} disabled={confirmation !== 'DELETE ALL' || busy}>
            {busy ? 'Deleting…' : 'Permanently delete all'}
          </button>
        </div>
      </section>
    </div>
  );
}
