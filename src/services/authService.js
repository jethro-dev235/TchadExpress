// Service d'authentification : hachage SHA-256 + sel via Web Crypto,
// et persistance localStorage des utilisateurs, sessions et journal d'audit.

const USERS_KEY = 'tchadexpress_users';
const SESSION_KEY = 'tchadexpress_session';
const AUDIT_KEY = 'tchadexpress_audit';

const SESSION_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes d'inactivité
const AUDIT_MAX_ENTRIES = 500;

const encoder = new TextEncoder();

const toHex = (buffer) =>
  Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

// Sel aléatoire de 16 octets
export const generateSalt = () => {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return toHex(bytes.buffer);
};

// Hachage SHA-256 de "sel:motdepasse" → chaîne hexadécimale
export const hashPassword = async (password, salt) => {
  const data = encoder.encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return toHex(digest);
};

export const getSessionTimeout = () => SESSION_TIMEOUT_MS;

// ---------- Utilisateurs ----------
export const loadUsers = () => {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveUsers = (users) => {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch (error) {
    console.warn('Sauvegarde utilisateurs impossible.', error);
  }
};

// ---------- Session ----------
export const loadSession = () => {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const saveSession = (session) => {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch (error) {
    console.warn('Sauvegarde session impossible.', error);
  }
};

export const clearSession = () => {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch { /* noop */ }
};

// ---------- Journal d'audit ----------
export const loadAuditLog = () => {
  try {
    const raw = localStorage.getItem(AUDIT_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveAuditLog = (entries) => {
  try {
    localStorage.setItem(AUDIT_KEY, JSON.stringify(entries.slice(-AUDIT_MAX_ENTRIES)));
  } catch (error) {
    console.warn('Sauvegarde journal d\'audit impossible.', error);
  }
};

// Ajoute une entrée d'audit de façon immuable
export const appendAuditEntry = (entry) => {
  const log = loadAuditLog();
  const next = [...log, { id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, ...entry }];
  saveAuditLog(next);
  return next;
};
