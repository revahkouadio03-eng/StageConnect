import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ConfirmContext = createContext(() => Promise.resolve(false));

/** Boîte de confirmation (élément <dialog>) : const ok = await confirmer({ titre, texte, bouton }) */
export function ConfirmProvider({ children }) {
  const dialogue = useRef(null);
  const resolution = useRef(null);
  const [options, setOptions] = useState({ titre: 'Confirmer', texte: '', bouton: 'Confirmer' });

  const confirmer = useCallback(
    (opts) =>
      new Promise((resoudre) => {
        resolution.current = resoudre;
        setOptions({ titre: 'Confirmer', bouton: 'Confirmer', ...opts });
        if (dialogue.current) {
          dialogue.current.returnValue = '';
          dialogue.current.showModal();
        }
      }),
    [],
  );

  const aLaFermeture = () => {
    if (resolution.current) {
      resolution.current(dialogue.current.returnValue === 'oui');
      resolution.current = null;
    }
  };

  return (
    <ConfirmContext.Provider value={confirmer}>
      {children}
      <dialog ref={dialogue} className="sc-dialog" aria-labelledby="dlg-titre" onClose={aLaFermeture}>
        <form method="dialog">
          <div className="sc-dialog-body">
            <h2 id="dlg-titre">{options.titre}</h2>
            <p>{options.texte}</p>
          </div>
          <div className="sc-dialog-actions">
            <button type="submit" value="non" className="btn btn-outline-ink">
              Annuler
            </button>
            <button type="submit" value="oui" className="btn btn-soft-danger">
              {options.bouton}
            </button>
          </div>
        </form>
      </dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  return useContext(ConfirmContext);
}
