import { COMPANY_NAME } from '../../utils/constants';
import { formatFCFA, formatDate } from '../../utils/validators';

// Carte billet de transport (version démonstration)
export default function TicketCard({ ticket, reservation, departure, route, vehicle, compact = false }) {
  if (!ticket || !reservation || !departure || !route) return null;

  return (
    <article className={`ticket-card ${compact ? 'ticket-card--compact' : ''}`}>
      <div className="ticket-card__header">
        <div className="ticket-card__logo">CE</div>
        <div>
          <h3>{COMPANY_NAME}</h3>
          <span>Billet de démonstration</span>
        </div>
        <div className="ticket-card__number">{ticket.ticketNumber}</div>
      </div>
      <div className="ticket-card__body">
        <div className="ticket-card__row">
          <div><span>Passager</span><strong>{reservation.passengerName}</strong></div>
          <div><span>Téléphone</span><strong>{reservation.passengerPhone}</strong></div>
        </div>
        <div className="ticket-card__route">
          <div className="ticket-card__city">
            <strong>{route.departureCity}</strong>
            <span>{formatDate(departure.departureDate)} — {departure.departureTime}</span>
          </div>
          <div className="ticket-card__arrow">→</div>
          <div className="ticket-card__city">
            <strong>{route.arrivalCity}</strong>
            <span>{route.distance} km · ~{route.estimatedDuration}</span>
          </div>
        </div>
        <div className="ticket-card__row">
          <div><span>Siège</span><strong>#{reservation.seatNumber}</strong></div>
          <div><span>Véhicule</span><strong>{vehicle ? `${vehicle.brand} ${vehicle.model}` : '—'}</strong></div>
          <div><span>Montant</span><strong className="ticket-card__amount">{formatFCFA(reservation.amount)}</strong></div>
          <div><span>Statut</span><strong>{reservation.status}</strong></div>
        </div>
      </div>
      <div className="ticket-card__footer">
        <span>Émis le {formatDate(ticket.issueDate)}</span>
        <span className="ticket-card__stamp">NON VALABLE SANS RÉSERVATION CONFIRMÉE</span>
      </div>
      <div className="ticket-card__perforation" />
    </article>
  );
}
