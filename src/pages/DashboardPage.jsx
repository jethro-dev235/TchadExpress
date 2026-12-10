import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Bus, Route, CalendarClock, Armchair, LayoutGrid, Wallet, Percent,
  ArrowRight, Ticket as TicketIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import StatCard from '../components/dashboard/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import {
  getOccupiedSeats, getTotalRevenue, getOccupancyRate,
  getReservationStatusBreakdown, getTopRoutes, getUpcomingDepartures,
} from '../utils/calculations';
import { formatFCFA as fmtMoney, formatDate as fmtDate } from '../utils/validators';


export default function DashboardPage() {
  const { vehicles, routes, departures, reservations, tickets, loading } = useApp();

  const stats = useMemo(() => {
    const activeRoutes = routes.filter((r) => r.status === 'actif').length;
    const programmed = departures.filter((d) => d.status === 'programmé').length;
    const confirmedReservations = reservations.filter((r) => r.status === 'confirmée');
    const occupiedSeats = departures.reduce(
      (sum, d) => sum + getOccupiedSeats(d.id, reservations).length, 0
    );
    const totalSeats = departures.reduce((sum, d) => {
      const v = vehicles.find((veh) => veh.id === d.vehicleId);
      return sum + (v ? v.capacity : 0);
    }, 0);
    return {
      vehicles: vehicles.length,
      activeRoutes,
      programmed,
      confirmed: confirmedReservations.length,
      availableSeats: Math.max(0, totalSeats - occupiedSeats),
      occupiedSeats,
      revenue: getTotalRevenue(reservations),
      occupancyRate: getOccupancyRate(departures, vehicles, reservations),
      statusBreakdown: getReservationStatusBreakdown(reservations),
      topRoutes: getTopRoutes(departures, routes, reservations, 5),
      upcoming: getUpcomingDepartures(departures, 5),
      recentReservations: [...reservations]
        .sort((a, b) => b.bookingDate.localeCompare(a.bookingDate))
        .slice(0, 5),
    };
  }, [vehicles, routes, departures, reservations]);

  if (loading) return <LoadingSpinner />;

  const maxTop = Math.max(1, ...stats.topRoutes.map((t) => t.reservations));
  const breakdownTotal = stats.statusBreakdown.confirmée + stats.statusBreakdown.annulée || 1;

  return (
    <div className="page">
      <div className="stat-grid">
        <StatCard icon={Bus} label="Véhicules" value={stats.vehicles} color="blue" />
        <StatCard icon={Route} label="Trajets actifs" value={stats.activeRoutes} sub={`${routes.length} au total`} color="indigo" />
        <StatCard icon={CalendarClock} label="Départs programmés" value={stats.programmed} color="cyan" />
        <StatCard icon={Armchair} label="Réservations confirmées" value={stats.confirmed} color="green" />
        <StatCard icon={LayoutGrid} label="Places disponibles" value={stats.availableSeats} sub={`${stats.occupiedSeats} occupées`} color="teal" />
        <StatCard icon={Wallet} label="Recettes totales" value={fmtMoney(stats.revenue)} color="amber" />
        <StatCard icon={Percent} label="Taux d'occupation" value={`${stats.occupancyRate}%`} color="violet" />
        <StatCard icon={TicketIcon} label="Billets émis" value={tickets.length} color="rose" />
      </div>

      <div className="dashboard-grid">
        <section className="card">
          <div className="card__header">
            <h3>Prochains départs</h3>
            <Link to="/departures" className="link-more">Tout voir <ArrowRight size={14} /></Link>
          </div>
          {stats.upcoming.length === 0 ? (
            <EmptyState title="Aucun départ programmé" message="Programmez un nouveau départ." />
          ) : (
            <table className="table">
              <thead>
                <tr><th>Trajet</th><th>Date</th><th>Heure</th><th>Places libres</th><th>Statut</th></tr>
              </thead>
              <tbody>
                {stats.upcoming.map((d) => {
                  const route = routes.find((r) => r.id === d.routeId);
                  const vehicle = vehicles.find((v) => v.id === d.vehicleId);
                  const occupied = getOccupiedSeats(d.id, reservations).length;
                  const free = vehicle ? vehicle.capacity - occupied : 0;
                  return (
                    <tr key={d.id}>
                      <td>{route ? `${route.departureCity} → ${route.arrivalCity}` : '—'}</td>
                      <td>{fmtDate(d.departureDate)}</td>
                      <td>{d.departureTime}</td>
                      <td>{free}/{vehicle?.capacity ?? '—'}</td>
                      <td><StatusBadge status={d.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        <section className="card">
          <div className="card__header"><h3>Dernières réservations</h3>
            <Link to="/reservations" className="link-more">Tout voir <ArrowRight size={14} /></Link>
          </div>
          {stats.recentReservations.length === 0 ? (
            <EmptyState title="Aucune réservation" message="Les réservations apparaîtront ici." />
          ) : (
            <table className="table">
              <thead><tr><th>Passager</th><th>Place</th><th>Montant</th><th>Statut</th></tr></thead>
              <tbody>
                {stats.recentReservations.map((r) => {
                  const dep = departures.find((d) => d.id === r.departureId);
                  const route = dep && routes.find((rt) => rt.id === dep.routeId);
                  return (
                    <tr key={r.id}>
                      <td>
                        <div className="cell-strong">{r.passengerName}</div>
                        <div className="cell-sub">{route ? `${route.departureCity} → ${route.arrivalCity}` : ''}</div>
                      </td>
                      <td>#{r.seatNumber}</td>
                      <td>{fmtMoney(r.amount)}</td>
                      <td><StatusBadge status={r.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        <section className="card">
          <div className="card__header"><h3>Répartition des réservations</h3></div>
          <div className="breakdown">
            <div className="breakdown__row">
              <span>Confirmées</span>
              <div className="breakdown__bar">
                <div className="breakdown__fill breakdown__fill--green"
                  style={{ width: `${(stats.statusBreakdown.confirmée / breakdownTotal) * 100}%` }} />
              </div>
              <strong>{stats.statusBreakdown.confirmée}</strong>
            </div>
            <div className="breakdown__row">
              <span>Annulées</span>
              <div className="breakdown__bar">
                <div className="breakdown__fill breakdown__fill--red"
                  style={{ width: `${(stats.statusBreakdown.annulée / breakdownTotal) * 100}%` }} />
              </div>
              <strong>{stats.statusBreakdown.annulée}</strong>
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card__header"><h3>Trajets les plus demandés</h3></div>
          {stats.topRoutes.every((t) => t.reservations === 0) ? (
            <EmptyState title="Pas encore de demande" message="Les statistiques apparaîtront après les réservations." />
          ) : (
            <div className="top-routes">
              {stats.topRoutes.map((t) => (
                <div key={t.route?.id || t.label} className="top-routes__row">
                  <span className="top-routes__label">{t.label}</span>
                  <div className="breakdown__bar">
                    <div className="breakdown__fill breakdown__fill--blue"
                      style={{ width: `${(t.reservations / maxTop) * 100}%` }} />
                  </div>
                  <strong>{t.reservations}</strong>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
