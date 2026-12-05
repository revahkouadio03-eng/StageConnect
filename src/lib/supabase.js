import { createClient } from '@supabase/supabase-js';

// Seules l'URL du projet et la clé « anon » (publique) sont utilisées ici.
// La clé service_role ne doit JAMAIS apparaître dans le front-end.
const url = import.meta.env.VITE_SUPABASE_URL;
const cle = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const configurationOk = Boolean(url && cle);
export const supabase = configurationOk ? createClient(url, cle) : null;
