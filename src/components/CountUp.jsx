import { useEffect, useState } from 'react';

/** Chiffre qui monte jusqu'à sa valeur (désactivé si l'utilisateur préfère moins d'animations). */
export default function CountUp({ valeur }) {
  const cible = Number(valeur) || 0;
  const [affiche, setAffiche] = useState(cible);

  useEffect(() => {
    const reduit = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduit || cible === 0) {
      setAffiche(cible);
      return undefined;
    }
    let debut = null;
    let image;
    const pas = (t) => {
      if (debut === null) debut = t;
      const p = Math.min((t - debut) / 700, 1);
      setAffiche(Math.round(cible * (1 - Math.pow(1 - p, 3))));
      if (p < 1) image = requestAnimationFrame(pas);
    };
    setAffiche(0);
    image = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(image);
  }, [cible]);

  return <>{affiche}</>;
}
