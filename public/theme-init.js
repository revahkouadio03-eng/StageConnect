// Appliqué avant l'affichage pour éviter un flash clair/sombre. Fichier externe : la CSP interdit les scripts en ligne.
try {
  var t = localStorage.getItem('sc-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', t);
} catch (e) {}
