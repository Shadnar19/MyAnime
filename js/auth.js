// =====================================================
// AUTENTICACIÓN con Supabase
// =====================================================
import { db } from './config.js';

export async function registrar(email, password) {
  const { error } = await db.auth.signUp({ email, password });
  if (error) throw error;
}

export async function entrar(email, password) {
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}

export async function salir() {
  await db.auth.signOut();
}

// Recupera la sesión si el usuario ya había entrado antes
export async function sesionActual() {
  const { data } = await db.auth.getSession();
  return data.session ? data.session.user : null;
}
