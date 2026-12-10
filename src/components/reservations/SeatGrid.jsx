// Grille interactive des places d'un départ
export default function SeatGrid({ capacity, occupiedSeats = [], selectedSeat, onSelect, disabled = false }) {
  const seats = Array.from({ length: capacity }, (_, i) => i + 1);
  const occupiedSet = new Set(occupiedSeats);

  const seatClass = (n) => {
    if (disabled) return 'seat seat--disabled';
    if (n === selectedSeat) return 'seat seat--selected';
    if (occupiedSet.has(n)) return 'seat seat--occupied';
    return 'seat seat--free';
  };

  return (
    <div className="seat-grid" role="grid" aria-label="Plan des places">
      {seats.map((n) => (
        <button
          key={n}
          type="button"
          className={seatClass(n)}
          disabled={disabled || occupiedSet.has(n)}
          onClick={() => onSelect(n)}
          title={`Place ${String(n).padStart(2, '0')}`}
          aria-label={`Place ${n}`}
        >
          {String(n).padStart(2, '0')}
        </button>
      ))}
      <div className="seat-legend">
        <span><i className="dot dot--free" /> Disponible</span>
        <span><i className="dot dot--occupied" /> Occupée</span>
        <span><i className="dot dot--selected" /> Sélectionnée</span>
        <span><i className="dot dot--disabled" /> Indisponible</span>
      </div>
    </div>
  );
}
