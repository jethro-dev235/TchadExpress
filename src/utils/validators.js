// Fonctions de validation réutilisables (retournent true/false ou un message d'erreur)

// Téléphone de démonstration : +235 suivi de 8 chiffres (format tchadien fictif)
export const PHONE_REGEX = /^\+235\s?\d{2}\s?\d{2}\s?\d{2}\s?\d{2}$/;

export const isValidPhone = (phone) => PHONE_REGEX.test(String(phone || '').trim());

export const isPositiveNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0;
};

export const isPositiveInteger = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0;
};

// Vérifie qu'une date + heure est dans le futur (strictement)
export const isFutureDateTime = (date, time) => {
  if (!date || !time) return false;
  const target = new Date(`${date}T${time}:00`);
  return !Number.isNaN(target.getTime()) && target.getTime() > Date.now();
};

// Combine date (YYYY-MM-DD) et heure (HH:MM) en timestamp
export const toTimestamp = (date, time) => {
  const t = new Date(`${date}T${time || '00:00'}:00`).getTime();
  return Number.isNaN(t) ? 0 : t;
};

// Vérifie si deux créneaux [debut, fin) se chevauchent
// durationMinutes : durée estimée du trajet en minutes
export const timeSlotsOverlap = (dateA, timeA, durationA, dateB, timeB, durationB) => {
  const startA = toTimestamp(dateA, timeA);
  const startB = toTimestamp(dateB, timeB);
  if (!startA || !startB) return false;
  const endA = startA + durationA * 60 * 1000;
  const endB = startB + durationB * 60 * 1000;
  return startA < endB && startB < endA;
};

export const isNotEmpty = (value) => String(value || '').trim().length > 0;

export const citiesAreDifferent = (a, b) =>
  isNotEmpty(a) && isNotEmpty(b) && a.trim().toLowerCase() !== b.trim().toLowerCase();

// Génère un identifiant unique lisible : prefixe + timestamp + aléatoire
export const generateId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

// Formate un montant en FCFA
export const formatFCFA = (amount) =>
  `${Number(amount || 0).toLocaleString('fr-FR')} FCFA`;

// Formate une date ISO (YYYY-MM-DD) en JJ/MM/AAAA
export const formatDate = (isoDate) => {
  if (!isoDate) return '—';
  const [y, m, d] = String(isoDate).split('-');
  return y && m && d ? `${d}/${m}/${y}` : isoDate;
};
