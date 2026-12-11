import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Armchair, Ticket as TicketIcon, Ban } from 'lucide-react';
import { useApp } from '../context/AppContext';
import SeatGrid from '../components/reservations/SeatGrid';
import ReservationForm from '../components/reservations/ReservationForm';
import SearchBar from '../components/common/SearchBar';
import StatusBadge from '../components/common/StatusBadge';
import CancelReservationModal from '../components/reservations/CancelReservationModal';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import {
  getOccupiedSeatNumbers, getAvailableSeatsCount, matchesSearch,
} from '../utils/calculations';
import { formatFCFA, formatDate, toTimestamp } from '../utils/validators';

export default function ReservationsPage() {
  const { departures, routes, vehicles, reservations, tickets, loading, findDeparture, getTicketForReservation } = useApp();
  const [selectedDepartureId, setSelectedDepartureId] = useState('');
  const [selectedSeat, setSelectedSeat] = useState(null);
  const [search, setSearch] = useState('');
  const [cancelling, setCancelling] = useState(null);

  // Départs réservable : uniquement les départs programmés et à venir
  const bookableDepartures = useMemo(() => {
    const now = Date.now();
    return departures
      .filter((d) => d.status === 'programmé' && toTimestamp(d.departureDate, d.departureTime) > now)
      .map((d) => {
        const route = routes.find((r) => r.id === d.routeId);
        const vehicle = vehicles.find((v) => v.id === d.vehicleId);
        const free = getAvailableSeatsCount(d, vehicle, reservations);
        return { ...d, route, vehicle, free, label: route ? `${route.departureCity} → ${route.arrivalCity}` : '—' };
      })
      .sort((a, b) => `${a.departureDate}T${a.departureTime}`.localeCompare(`${b.departureDate}T${b.departureTime}`));
  }, [departures, routes, vehicles, reservations]);

  const selectedDeparture = bookableDepartures.find((d) => d.id === selectedDepartureId) || null;
  const occupiedSeats = selectedDeparture ? getOccupiedSeatNumbers(selectedDeparture.id, reservations) : [];
  const isBookable = selectedDeparture?.status === 'programmé';

  const handleSelectDeparture = (e) => {
    setSelectedDepartureId(e.target.value);
    setSelectedSeat(null);
  };

  const handleSeatSelect = (seat) => {
    setSelectedSeat((prev) => (prev === seat ? null : seat));
  };

  const filteredReservations = useMemo(() => {
    return reservations.filter((r) => {
      const ticket = tickets.find((t) => t.reservationId === r.id);
      const dep = findDeparture(r.departureId);
      const route = dep && routes.find((rt) => rt.id === dep.routeId);
      return matchesSearch(
        { ...r, ticketNumber: ticket?.ticketNumber || '', routeLabel: route ? `${route.departureCity} ${route.arrivalCity}` : '' },
        ['passengerName', 'passengerPhone', 'ticketNumber', 'routeLabel', 'id'],
        search
      );
    }).sort((a, b) => b.bookingDate.localeCompare(a.bookingDate));
  }, [reservations, tickets, routes, search, findDeparture]);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page">
      {/* ===== Section réservation ===== */}
      <section className="card reservation-booking">
        <div className="card__header">
          <h3><Armchair size={18} /> Réserver une place</h3>
        </div>
        <div className="booking-layout">
          <div className="booking-select">
            <label className="form-field__label" htmlFor="depSelect">Choisir un départ</label>
            <select id="depSelect" className="input" value={selectedDepartureId} onChange={handleSelectDeparture}>
              <option value="">— Sélectionner un départ —</option>
              {bookableDepartures.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label} — {formatDate(d.departureDate)} {d.departureTime}
                  {` — ${d.free}/${d.vehicle?.capacity ?? '?'} places libres`}
                </option>
              ))}
            </select>
            {selectedDeparture && (
              <div className="departure-info">
                <div><span>Trajet</span><strong>{selectedDeparture.route?.departureCity} → {selectedDeparture.route?.arrivalCity}</strong></div>
                <div><span>Date</span><strong>{formatDate(selectedDeparture.departureDate)} à {selectedDeparture.departureTime}</strong></div>
                <div><span>Véhicule</span><strong>{selectedDeparture.vehicle?.brand} {selectedDeparture.vehicle?.model} — {selectedDeparture.vehicle?.capacity} places</strong></div>
                <div><span>Tarif</span><strong>{formatFCFA(selectedDeparture.price)}</strong></div>
                <div><span>Places libres</span><strong className={selectedDeparture.free === 0 ? 'text-danger' : ''}>{selectedDeparture.free}</strong></div>
              </div>
            )}
          </div>

          <div className="booking-seats">
            {!selectedDeparture ? (
              <EmptyState title="Aucun départ sélectionné" message="Choisissez un départ pour afficher le plan des places." />
            ) : !isBookable ? (
              <EmptyState title={`Départ ${selectedDeparture.status}`} message="Ce départ n'accepte plus de réservations." />
            ) : (
              <>
                <SeatGrid
                  capacity={selectedDeparture.vehicle.capacity}
                  occupiedSeats={occupiedSeats}
                  selectedSeat={selectedSeat}
                  onSelect={handleSeatSelect}
                />
                <ReservationForm
                  departure={selectedDeparture}
                  route={selectedDeparture.route}
                  vehicle={selectedDeparture.vehicle}
                  seatNumber={selectedSeat}
                  onDone={() => setSelectedSeat(null)}
                />
              </>
            )}
          </div>
        </div>
      </section>

      {/* ===== Section liste des réservations ===== */}
      <section className="card">
        <div className="card__header">
          <h3>Réservations ({filteredReservations.length})</h3>
          <SearchBar value={search} onChange={setSearch} placeholder="Nom, téléphone, n° billet, ID..." />
        </div>
        {filteredReservations.length === 0 ? (
          <EmptyState title="Aucune réservation" message="Aucune réservation ne correspond à votre recherche." />
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Passager</th><th>Trajet</th><th>Départ</th><th>Place</th>
                  <th>Billet</th><th>Montant</th><th>Statut</th><th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredReservations.map((r) => {
                  const dep = findDeparture(r.departureId);
                  const route = dep && routes.find((rt) => rt.id === dep.routeId);
                  const ticket = getTicketForReservation(r.id);
                  return (
                    <tr key={r.id}>
                      <td>
                        <div className="cell-strong">{r.passengerName}</div>
                        <div className="cell-sub">{r.passengerPhone}</div>
                      </td>
                      <td>{route ? `${route.departureCity} → ${route.arrivalCity}` : '—'}</td>
                      <td>{dep ? `${formatDate(dep.departureDate)} ${dep.departureTime}` : '—'}</td>
                      <td>#{r.seatNumber}</td>
                      <td>{ticket ? ticket.ticketNumber : '—'}</td>
                      <td>{formatFCFA(r.amount)}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td className="col-actions">
                        {ticket && (
                          <Link to={`/tickets?reservation=${r.id}`} className="icon-btn" title="Voir le billet">
                            <TicketIcon size={15} />
                          </Link>
                        )}
                        {r.status === 'confirmée' && (
                          <button className="icon-btn icon-btn--danger" title="Annuler la réservation" onClick={() => setCancelling(r)}>
                            <Ban size={15} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <CancelReservationModal
        reservation={cancelling}
        departure={cancelling ? findDeparture(cancelling.departureId) : null}
        route={cancelling
          ? routes.find((rt) => rt.id === findDeparture(cancelling.departureId)?.routeId)
          : null}
        onClose={() => setCancelling(null)}
      />
    </div>
  );
}
