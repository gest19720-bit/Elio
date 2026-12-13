import { supabase, ensureProfile } from './supabase-client.js';

export async function signUp({ fullName, email, password }) {
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
  if (error) throw error;
  if (data.user && data.session) await ensureProfile(data.user, fullName);
  return data;
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  if (!data.session) throw new Error('Sign-in did not return an active session. Confirm the account email, then try again.');
  return data;
}

export async function signOut() { await supabase.auth.signOut(); window.location.href = 'login.html'; }

export async function redirectIfAuthenticated() {
  const sessionRequest = supabase.auth.getSession();
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Session check timed out.')), 12000));
  try {
    const { data: { session } } = await Promise.race([sessionRequest, timeout]);
    if (session) window.location.href = 'dashboard.html';
  } catch {
    // Keep the auth form usable when session discovery is unavailable.
  }
}
