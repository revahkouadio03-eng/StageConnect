import { useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { tailleLisible, verifierCv } from '../lib/cv.js';

/** Dépôt du CV : glisser-déposer, vérification immédiate (PDF, 2 Mo maximum). */
export default function Dropzone({ fichier, onChange }) {
  const input = useRef(null);
  const [survol, setSurvol] = useState(false);
  const [erreur, setErreur] = useState('');

  const choisir = async (f) => {
    setErreur('');
    if (!f) {
      onChange(null);
      return;
    }
    const probleme = await verifierCv(f);
    if (probleme) {
      setErreur(probleme);
      onChange(null);
      if (input.current) input.current.value = '';
      return;
    }
    onChange(f);
  };

  const retirer = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (input.current) input.current.value = '';
    setErreur('');
    onChange(null);
  };

  const deposer = (e) => {
    e.preventDefault();
    setSurvol(false);
    const f = e.dataTransfer?.files?.[0];
    if (f) choisir(f);
  };

  return (
    <>
      <label
        className={`dropzone${survol ? ' is-over' : ''}${fichier ? ' has-file' : ''}`}
        htmlFor="cv"
        onDragEnter={(e) => { e.preventDefault(); setSurvol(true); }}
        onDragOver={(e) => { e.preventDefault(); setSurvol(true); }}
        onDragLeave={() => setSurvol(false)}
        onDrop={deposer}
      >
        <input
          ref={input}
          id="cv"
          type="file"
          accept="application/pdf,.pdf"
          onChange={(e) => choisir(e.target.files?.[0] ?? null)}
        />
        <span className="dropzone-empty">
          <span className="dropzone-icon"><Icon name="upload" size={28} /></span>
          <strong>Glisse ton PDF ici</strong>
          <small>ou clique pour le choisir · 2 Mo maximum</small>
        </span>
        <span className="dropzone-file">
          <span className="file-badge"><Icon name="file" size={20} /></span>
          <span>
            <span className="file-name d-block">{fichier?.name}</span>
            <span className="file-size">{fichier ? tailleLisible(fichier.size) : ''}</span>
          </span>
          <button type="button" className="file-remove" aria-label="Retirer le fichier" onClick={retirer}>
            <Icon name="x" size={16} />
          </button>
        </span>
      </label>
      <div className="dropzone-error" role="alert">{erreur}</div>
    </>
  );
}
