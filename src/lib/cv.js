import { supabase } from './supabase.js';

/**
 * Ouvre un CV dans un nouvel onglet via une URL signée (valable 2 minutes).
 * Le bucket est privé : sans cette URL, personne ne peut lire le fichier.
 */
export async function ouvrirCv(chemin, notifier) {
  const onglet = window.open('about:blank', '_blank');
  const { data, error } = await supabase.storage.from('cv').createSignedUrl(chemin, 120);
  if (error || !data?.signedUrl) {
    if (onglet) onglet.close();
    notifier("Impossible d'ouvrir ce CV pour le moment.", 'danger');
    return;
  }
  if (!onglet) {
    notifier('Autorise les fenêtres pop-up pour afficher le CV.', 'warning');
    return;
  }
  onglet.opener = null;
  onglet.location.href = data.signedUrl;
}

/** Vérifie qu'un fichier est un PDF de 2 Mo maximum. Retourne un message d'erreur ou ''. */
export async function verifierCv(fichier) {
  const MAX = 2 * 1024 * 1024;
  const taille = (o) => (o < 1048576 ? `${Math.max(1, Math.round(o / 1024))} Ko` : `${(o / 1048576).toFixed(1)} Mo`);
  if (!(fichier.type === 'application/pdf' || /\.pdf$/i.test(fichier.name))) return 'Ce fichier n’est pas un PDF.';
  if (fichier.size > MAX) return `Ce PDF fait ${taille(fichier.size)} : la limite est de 2 Mo.`;
  const debut = await fichier.slice(0, 5).text();
  if (debut !== '%PDF-') return 'Ce fichier n’est pas un vrai PDF.';
  return '';
}

export function tailleLisible(octets) {
  return octets < 1048576 ? `${Math.max(1, Math.round(octets / 1024))} Ko` : `${(octets / 1048576).toFixed(1)} Mo`;
}
