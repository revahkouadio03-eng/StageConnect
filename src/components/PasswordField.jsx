import { useState } from 'react';

const TEXTES = ['', 'Faible', 'Moyen', 'Bien', 'Très bien'];

function score(v) {
  if (!v) return 0;
  let s = 0;
  if (v.length >= 8) s++;
  if (/[a-z]/.test(v) && /[A-Z]/.test(v)) s++;
  if (/\d/.test(v)) s++;
  if (/[^A-Za-z0-9]/.test(v) || v.length >= 12) s++;
  return s;
}

/** Champ mot de passe avec bouton Afficher/Masquer et (facultatif) jauge de force. */
export default function PasswordField({ id, value, onChange, autoComplete, force = false, minLength }) {
  const [visible, setVisible] = useState(false);
  const niveau = score(value);
  return (
    <>
      <div className="input-group-pw">
        <input
          className="form-control"
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          minLength={minLength}
          required
        />
        <button type="button" className="pw-toggle" aria-pressed={visible} onClick={() => setVisible((v) => !v)}>
          {visible ? 'Masquer' : 'Afficher'}
        </button>
      </div>
      {force && (
        <div>
          <div className="strength" data-level={niveau}><i /><i /><i /><i /></div>
          <div className="strength-label" aria-live="polite">
            {TEXTES[niveau]}
            {value.length > 0 && value.length < 8 ? ' (8 caractères minimum)' : ''}
          </div>
        </div>
      )}
    </>
  );
}
