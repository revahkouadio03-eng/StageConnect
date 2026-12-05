import Icon from './Icon.jsx';

export default function ThemeToggle() {
  const basculer = () => {
    const racine = document.documentElement;
    const sombre = racine.getAttribute('data-theme') !== 'dark';
    racine.setAttribute('data-theme', sombre ? 'dark' : 'light');
    try {
      localStorage.setItem('sc-theme', sombre ? 'dark' : 'light');
    } catch (e) {
      /* stockage indisponible : le thème reste valable pour la session */
    }
  };
  return (
    <button type="button" className="theme-toggle" onClick={basculer} aria-label="Changer de thème">
      <span className="i-moon"><Icon name="moon" size={18} /></span>
      <span className="i-sun"><Icon name="sun" size={18} /></span>
    </button>
  );
}
