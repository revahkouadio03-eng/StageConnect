import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase.js';

const AuthContext = createContext(null);

const COLONNES_PROFIL = 'id, nom, email, role';

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [initialise, setInitialise] = useState(false);
  const [profil, setProfil] = useState(null);
  const [profilId, setProfilId] = useState(null); // id pour lequel la lecture du profil est terminée

  // 1. Session Supabase (jeton stocké par supabase-js, renouvelé automatiquement)
  useEffect(() => {
    let actif = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!actif) return;
      setSession(data.session);
      setInitialise(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_evenement, s) => {
      setSession(s);
      if (!s) {
        setProfil(null);
        setProfilId(null);
      }
    });
    return () => {
      actif = false;
      data.subscription.unsubscribe();
    };
  }, []);

  // 2. Profil (nom, rôle) : lu dans la table profiles, protégée par la RLS
  const idUtilisateur = session?.user?.id ?? null;
  useEffect(() => {
    if (!idUtilisateur) return undefined;
    let annule = false;
    supabase
      .from('profiles')
      .select(COLONNES_PROFIL)
      .eq('id', idUtilisateur)
      .maybeSingle()
      .then(({ data }) => {
        if (annule) return;
        setProfil(data ?? null);
        setProfilId(idUtilisateur);
      });
    return () => {
      annule = true;
    };
  }, [idUtilisateur]);

  const chargement = !initialise || Boolean(idUtilisateur && profilId !== idUtilisateur);

  const connecter = useCallback(async (email, motDePasse) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: motDePasse });
    if (error) return { error };
    const { data: p } = await supabase.from('profiles').select(COLONNES_PROFIL).eq('id', data.user.id).maybeSingle();
    setProfil(p ?? null);
    setProfilId(data.user.id);
    return { profil: p ?? null };
  }, []);

  const inscrire = useCallback(async ({ email, motDePasse, donnees }) => {
    return supabase.auth.signUp({
      email,
      password: motDePasse,
      options: { data: donnees, emailRedirectTo: `${window.location.origin}/login` },
    });
  }, []);

  const deconnecter = useCallback(async () => {
    await supabase.auth.signOut();
    setProfil(null);
    setProfilId(null);
  }, []);

  const valeur = useMemo(
    () => ({ utilisateur: profil, session, chargement, connecter, inscrire, deconnecter }),
    [profil, session, chargement, connecter, inscrire, deconnecter],
  );
  return <AuthContext.Provider value={valeur}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
