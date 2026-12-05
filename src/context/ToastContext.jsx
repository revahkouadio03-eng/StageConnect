import { createContext, useCallback, useContext, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const compteur = useRef(0);

  const fermer = useCallback((id) => {
    setToasts((liste) => liste.map((t) => (t.id === id ? { ...t, sortie: true } : t)));
    setTimeout(() => setToasts((liste) => liste.filter((t) => t.id !== id)), 250);
  }, []);

  const notifier = useCallback(
    (message, type = 'success') => {
      const id = ++compteur.current;
      setToasts((liste) => [...liste, { id, message, type, sortie: false }]);
      setTimeout(() => fermer(id), 4500);
    },
    [fermer],
  );

  return (
    <ToastContext.Provider value={notifier}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        {toasts.map((t) => (
          <div key={t.id} className={`sc-toast sc-toast-${t.type}${t.sortie ? ' is-leaving' : ''}`} role="status">
            <span className="sc-toast-icon">
              <Icon name={t.type === 'success' ? 'check' : 'x'} size={16} />
            </span>
            <span className="sc-toast-text">{t.message}</span>
            <button type="button" className="sc-toast-close" aria-label="Fermer" onClick={() => fermer(t.id)}>
              <Icon name="x" size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
