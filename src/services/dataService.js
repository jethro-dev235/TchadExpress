import { STORAGE_KEY, STORAGE_VERSION } from '../utils/constants';

// Charge les données initiales via Fetch API (async/await)
export const fetchInitialData = async () => {
  const response = await fetch(`${import.meta.env.BASE_URL}data/initialData.json`);
  if (!response.ok) {
    throw new Error(`Impossible de charger les données (HTTP ${response.status})`);
  }
  return response.json();
};

// Lit les données sauvegardées dans localStorage.
// Retourne null si absentes, corrompues ou d'une version incompatible.
export const loadSavedData = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== STORAGE_VERSION) return null;
    const required = ['vehicles', 'routes', 'departures', 'reservations', 'tickets'];
    if (!required.every((k) => Array.isArray(parsed[k]))) return null;
    return parsed;
  } catch (error) {
    console.warn('Données locales illisibles, retour aux données initiales.', error);
    return null;
  }
};

// Sauvegarde les données dans localStorage de façon versionnée.
// Retourne true en cas de succès.
export const saveData = (data) => {
  try {
    const payload = { version: STORAGE_VERSION, ...data };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch (error) {
    console.warn('Échec de la sauvegarde locale.', error);
    return false;
  }
};
