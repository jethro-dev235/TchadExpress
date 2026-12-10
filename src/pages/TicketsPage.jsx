import { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Printer, Ticket as TicketIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import TicketCard from '../components/tickets/TicketCard';
import SearchBar from '../components/common/SearchBar';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { matchesSearch } from '../utils/calculations';

export default function TicketsPage() {
  const { tickets, reservations, routes, vehicles, loading, findDeparture } = useApp();
  const [search, setSearch] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedTicketId, setSelectedTicketId] = useState(null);

  // Assemble billet + réservation + départ + trajet + véhicule
  const enriched = useMemo(() => {
    return tickets
      .map((t) => {
        const reservation = reservations.find((r) => r.id === t.reservationId);
        if (!reservation || reservation.status !== 'confirmée') return null;
        const departure = findDeparture(reservation.departureId);
        const route = departure && routes.find((r) => r.id === departure.routeId);
        const vehicle = departure && vehicles.find((v) => v.id === departure.vehicleId);
        return { ticket: t, reservation, departure, route, vehicle };
      })
      .filter(Boolean)
      .filter((item) =>
        matchesSearch(
          {
            ...item.reservation,
            ticketNumber: item.ticket.ticketNumber,
            routeLabel: item.route ? `${item.route.departureCity} ${item.route.arrivalCity}` : '',
          },
          ['passengerName', 'passengerPhone', 'ticketNumber', 'routeLabel'],
          search
        )
      )
      .sort((a, b) => b.ticket.issueDate.localeCompare(a.ticket.issueDate));
  }, [tickets, reservations, routes, vehicles, search, findDeparture]);

  // Permet d'ouvrir directement un billet depuis la page réservations (?reservation=id)
  useEffect(() => {
    const resId = searchParams.get('reservation');
    if (!resId) return;
    const item = enriched.find((i) => i.reservation.id === resId);
    if (item) {
      setSelectedTicketId(item.ticket.id);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, enriched, setSearchParams]);

  const selected = enriched.find((i) => i.ticket.id === selectedTicketId) || enriched[0] || null;

  const handlePrint = () => window.print();

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page">
      <div className="page-toolbar">
        <SearchBar value={search} onChange={setSearch} placeholder="Rechercher un billet (passager, n°, trajet)..." />
        <button className="btn btn--primary" onClick={handlePrint} disabled={!selected}>
          <Printer size={16} /> Imprimer le billet
        </button>
      </div>

      {enriched.length === 0 ? (
        <div className="card"><EmptyState title="Aucun billet" message="Les billets sont générés automatiquement après chaque réservation confirmée." /></div>
      ) : (
        <div className="tickets-layout">
          <div className="tickets-list card">
            <div className="card__header"><h3>Billets émis ({enriched.length})</h3></div>
            <ul className="ticket-list">
              {enriched.map((item) => (
                <li key={item.ticket.id}>
                  <button
                    className={`ticket-list__item ${selected?.ticket.id === item.ticket.id ? 'ticket-list__item--active' : ''}`}
                    onClick={() => setSelectedTicketId(item.ticket.id)}
                  >
                    <TicketIcon size={16} />
                    <span>
                      <strong>{item.ticket.ticketNumber}</strong>
                      <small>{item.reservation.passengerName} — {item.route?.departureCity} → {item.route?.arrivalCity}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="ticket-preview">
            {selected ? (
              <TicketCard
                ticket={selected.ticket}
                reservation={selected.reservation}
                departure={selected.departure}
                route={selected.route}
                vehicle={selected.vehicle}
              />
            ) : (
              <EmptyState title="Sélectionnez un billet" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
