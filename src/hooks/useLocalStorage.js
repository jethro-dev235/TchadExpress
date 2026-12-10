import { useState, useEffect, useCallback } from 'react';

// Hook de persistance localStorage synchronisé avec un state React.
// version : nombre entier incrémenté à chaque changement de schéma.
export function useLocalStorage(key, initialValue, version = 1) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return initialValue;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === version) {
        const { version: _v, data } = parsed;
        return data !== undefined ? data : parsed;
      }
      return initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify({ version, data: value }));
    } catch (error) {
      console.warn(`useLocalStorage: impossible d'écrire "${key}".`, error);
    }
  }, [key, value, version]);

  const reset = useCallback(() => setValue(initialValue), [initialValue]);

  return [value, setValue, reset];
}
