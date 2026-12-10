import { useRef, useEffect } from 'react';
import { Search, X } from 'lucide-react';

export default function SearchBar({ value, onChange, placeholder = 'Rechercher...', autoFocus = false }) {
  const inputRef = useRef(null);

  // useRef : focus automatique du champ de recherche au montage
  useEffect(() => {
    if (autoFocus && inputRef.current) inputRef.current.focus();
  }, [autoFocus]);

  return (
    <div className="search-bar">
      <Search size={16} className="search-bar__icon" />
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
      {value && (
        <button className="search-bar__clear" onClick={() => onChange('')} aria-label="Effacer">
          <X size={14} />
        </button>
      )}
    </div>
  );
}
