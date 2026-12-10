import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import {
  loadUsers, saveUsers, loadSession, saveSession, clearSession,
  loadAuditLog, appendAuditEntry,
  hashPassword, generateSalt, getSessionTimeout,
} from '../services/authService';

const AuthContext = createContext(null);

// Comptes de démonstration créés au premier lancement
const DEFAULT_USERS = [
  { id: 'usr-admin', username: 'admin', password: 'Admin@2026', role: 'admin', label: 'Administrateur' },
  { id: 'usr-agent', username: 'agent', password: 'Agent@2026', role: 'agent', label: 'Agent d\'enregistrement' },
];

// Crée les comptes par défaut (mots de passe hachés) si aucun utilisateur n'existe
const ensureDefaultUsers = async () => {
  const existing = loadUsers();
  if (existing.length > 0) return existing;
  const created = await Promise.all(
    DEFAULT_USERS.map(async (u) => {
      const salt = generateSalt();
      const hash = await hashPassword(u.password, salt);
      return { id: u.id, username: u.username, role: u.role, label: u.label, salt, hash, createdAt: new Date().toISOString() };
    })
  );
  saveUsers(created);
  return created;
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [auditLog, setAuditLog] = useState([]);
  const lastActivity = useRef(Date.now());
  const usersRef = useRef([]);

  // ---------- Initialisation : utilisateurs + restauration de session ----------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const users = await ensureDefaultUsers();
      usersRef.current = users;
      const session = loadSession();
      if (session && session.userId) {
        const found = users.find((u) => u.id === session.userId);
        const expired = !session.lastActivity || Date.now() - session.lastActivity > getSessionTimeout();
        if (found && !expired) {
          if (!cancelled) setUser(found);
        } else {
          clearSession();
        }
      }
      if (!cancelled) {
        setAuditLog(loadAuditLog());
        setBooting(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // ---------- Journal d'audit ----------
  const logAction = useCallback((action, details = '') => {
    const entry = {
      date: new Date().toISOString(),
      role: user?.role || 'inconnu',
      username: user?.username || '—',
      action,
      details: typeof details === 'string' ? details : JSON.stringify(details),
    };
    const next = appendAuditEntry(entry);
    setAuditLog(next);
  }, [user]);

  // ---------- Connexion / déconnexion ----------
  const login = useCallback(async (username, password) => {
    const users = loadUsers();
    const found = users.find((u) => u.username === String(username || '').trim().toLowerCase());
    if (!found) {
      appendAuditEntry({
        date: new Date().toISOString(), role: 'inconnu', username: username || '—',
        action: 'connexion.refusée', details: 'Identifiant inconnu',
      });
      setAuditLog(loadAuditLog());
      return { ok: false, error: 'Identifiant ou mot de passe incorrect.' };
    }
    const candidate = await hashPassword(password, found.salt);
    if (candidate !== found.hash) {
      appendAuditEntry({
        date: new Date().toISOString(), role: found.role, username: found.username,
        action: 'connexion.refusée', details: 'Mot de passe incorrect',
      });
      setAuditLog(loadAuditLog());
      return { ok: false, error: 'Identifiant ou mot de passe incorrect.' };
    }
    const session = { userId: found.id, lastActivity: Date.now() };
    saveSession(session);
    lastActivity.current = Date.now();
    setUser(found);
    const next = appendAuditEntry({
      date: new Date().toISOString(), role: found.role, username: found.username,
      action: 'connexion', details: `Rôle : ${found.label || found.role}`,
    });
    setAuditLog(next);
    return { ok: true, role: found.role };
  }, []);

  // ---------- Changement de mot de passe ----------
  const changePassword = useCallback(async (currentPassword, newPassword) => {
    if (!user) return { ok: false, error: 'Vous devez être connecté.' };
    const users = loadUsers();
    const found = users.find((u) => u.id === user.id);
    if (!found) return { ok: false, error: 'Utilisateur introuvable.' };

    const candidate = await hashPassword(currentPassword, found.salt);
    if (candidate !== found.hash) {
      appendAuditEntry({
        date: new Date().toISOString(), role: user.role, username: user.username,
        action: 'motdepasse.modification_refusée', details: 'Mot de passe actuel incorrect',
      });
      setAuditLog(loadAuditLog());
      return { ok: false, error: 'Le mot de passe actuel est incorrect.' };
    }
    if (String(newPassword).length < 8) {
      return { ok: false, error: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' };
    }

    // Nouveau sel + nouveau hachage SHA-256
    const salt = generateSalt();
    const hash = await hashPassword(newPassword, salt);
    const updated = users.map((u) => (u.id === found.id ? { ...u, salt, hash } : u));
    saveUsers(updated);
    usersRef.current = updated;
    setUser({ ...found, salt, hash });

    appendAuditEntry({
      date: new Date().toISOString(), role: user.role, username: user.username,
      action: 'motdepasse.modifié', details: 'Changement de mot de passe réussi',
    });
    setAuditLog(loadAuditLog());
    return { ok: true };
  }, [user]);

  const logout = useCallback((reason = '') => {
    if (user) {
      appendAuditEntry({
        date: new Date().toISOString(), role: user.role, username: user.username,
        action: 'deconnexion', details: reason || 'Manuelle',
      });
      setAuditLog(loadAuditLog());
    }
    clearSession();
    setUser(null);
  }, [user]);

  // ---------- Expiration de session par inactivité ----------
  useEffect(() => {
    if (!user) return undefined;

    const bump = () => {
      lastActivity.current = Date.now();
      const session = loadSession();
      if (session) saveSession({ ...session, lastActivity: Date.now() });
    };
    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, bump, { passive: true }));

    const check = setInterval(() => {
      const session = loadSession();
      const last = session?.lastActivity ?? lastActivity.current;
      if (Date.now() - last > getSessionTimeout()) {
        logout('Session expirée après inactivité');
      }
    }, 15000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, bump));
      clearInterval(check);
    };
  }, [user, logout]);

  const value = {
    user,
    booting,
    auditLog,
    isAdmin: user?.role === 'admin',
    isAgent: user?.role === 'agent',
    login,
    logout,
    changePassword,
    logAction,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>');
  return ctx;
};
