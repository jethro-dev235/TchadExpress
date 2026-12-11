import { useMemo, useState } from 'react';
import {
  Wallet, Armchair, CalendarClock, Percent, TrendingUp, Printer,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import StatCard from '../components/dashboard/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import {
  getTotalRevenue, getOccupancyRate, getTopRoutes, getRevenueByDate,
  getReservationStatusBreakdown, getOccupiedSeats,
} from '../utils/calculations';
import { formatFCFA, formatDate } from '../utils/validators';

// Date de voyage d'une réservation = date de son départ (sinon date de réservation)
const reservationDay = (r, departures) => {
  const dep = departures.find((d) => d.id === r.departureId);
  return dep ? dep.departureDate : String(r.bookingDate || '').slice(0, 10);
};

export default function ReportsPage() {
  const { vehicles, routes, departures, reservations, tickets, loading } = useApp();
  const [selectedDate, setSelectedDate] = useState('');

  const report = useMemo(() => {
    const confirmed = reservations.filter((r) => r.status === 'confirmée');
    const cancelled = reservations.filter((r) => r.status === 'annulée');
    const revenue = getTotalRevenue(reservations);
    const avgPerReservation = confirmed.length ? Math.round(revenue / confirmed.length) : 0;

    // Répartition des réservations par trajet
    const perRoute = routes.map((route) => {
      const routeDepartures = departures.filter((d) => d.routeId === route.id);
      const count = routeDepartures.reduce(
        (sum, d) => sum + getOccupiedSeats(d.id, reservations).length, 0
      );
      const revenueRoute = reservations
        .filter((r) => r.status === 'confirmée')
        .filter((r) => routeDepartures.some((d) => d.id === r.departureId))
        .reduce((sum, r) => sum + r.amount, 0);
      return { route, count, revenue: revenueRoute };
    }).sort((a, b) => b.count - a.count);

    // Répartition par statut de départ
    const depStatus = {};
    departures.forEach((d) => { depStatus[d.status] = (depStatus[d.status] || 0) + 1; });

    const revenueByDate = getRevenueByDate(reservations);
    const maxRevenue = Math.max(1, ...revenueByDate.map((d) => d.total));

    return {
      totalReservations: reservations.length,
      confirmed: confirmed.length,
      cancelled: cancelled.length,
      revenue,
      avgPerReservation,
      occupancyRate: getOccupancyRate(departures, vehicles, reservations),
      topRoutes: getTopRoutes(departures, routes, reservations, 5),
      perRoute,
      depStatus,
      revenueByDate,
      maxRevenue,
      statusBreakdown: getReservationStatusBreakdown(reservations),
    };
  }, [vehicles, routes, departures, reservations]);

  // Dates ayant au moins un départ ou une réservation (plus récentes d'abord)
  const availableDates = useMemo(() => {
    const set = new Set();
    departures.forEach((d) => d.departureDate && set.add(d.departureDate));
    reservations.forEach((r) => {
      const day = reservationDay(r, departures);
      if (day) set.add(day);
    });
    return [...set].sort().reverse();
  }, [departures, reservations]);

  const activeDate = availableDates.includes(selectedDate) ? selectedDate : availableDates[0] || '';

  // Rapport journalier pour la date sélectionnée (données réelles uniquement)
  const daily = useMemo(() => {
    if (!activeDate) return null;
    const deps = departures
      .filter((d) => d.departureDate === activeDate)
      .map((d) => ({
        ...d,
        route: routes.find((r) => r.id === d.routeId),
        vehicle: vehicles.find((v) => v.id === d.vehicleId),
      }))
      .sort((a, b) => a.departureTime.localeCompare(b.departureTime));

    const resOfDay = reservations
      .filter((r) => reservationDay(r, departures) === activeDate)
      .sort((a, b) => a.id.localeCompare(b.id));

    const confirmed = resOfDay.filter((r) => r.status === 'confirmée');
    const revenue = confirmed.reduce((sum, r) => sum + Number(r.amount || 0), 0);
    const capacity = deps.reduce((sum, d) => sum + (d.vehicle?.capacity || 0), 0);
    const occupied = deps.reduce((sum, d) => sum + getOccupiedSeats(d.id, reservations).length, 0);

    return {
      deps,
      resOfDay,
      confirmedCount: confirmed.length,
      cancelledCount: resOfDay.length - confirmed.length,
      revenue,
      occupancy: capacity > 0 ? Math.round((occupied / capacity) * 100) : 0,
      depsWithRes: deps.map((d) => ({
        ...d,
        reservations: resOfDay
          .filter((r) => r.departureId === d.id)
          .sort((a, b) => a.seatNumber - b.seatNumber),
      })),
    };
  }, [activeDate, departures, reservations, routes, vehicles]);

  if (loading) return <LoadingSpinner />;

  const maxTop = Math.max(1, ...report.topRoutes.map((t) => t.reservations));

  return (
    <div className="page reports-page">
      <div className="stat-grid stat-grid--4">
        <StatCard icon={Wallet} label="Recettes totales" value={formatFCFA(report.revenue)} sub="Réservations confirmées uniquement" color="amber" />
        <StatCard icon={Armchair} label="Réservations" value={report.totalReservations}
          sub={`${report.confirmed} confirmées · ${report.cancelled} annulées`} color="green" />
        <StatCard icon={CalendarClock} label="Départs" value={departures.length} color="blue" />
        <StatCard icon={Percent} label="Taux d'occupation" value={`${report.occupancyRate}%`} color="violet" />
      </div>

      <div className="dashboard-grid">
        <section className="card">
          <div className="card__header"><h3><TrendingUp size={16} /> Trajets les plus demandés</h3></div>
          {report.topRoutes.every((t) => t.reservations === 0) ? (
            <EmptyState title="Aucune donnée" message="Les statistiques apparaîtront après les réservations." />
          ) : (
            <table className="table">
              <thead><tr><th>Trajet</th><th>Réservations</th><th>Recettes</th></tr></thead>
              <tbody>
                {report.topRoutes.map((t) => (
                  <tr key={t.route?.id || t.label}>
                    <td className="cell-strong">{t.label}</td>
                    <td>
                      <div className="breakdown__bar breakdown__bar--sm">
                        <div className="breakdown__fill breakdown__fill--blue"
                          style={{ width: `${(t.reservations / maxTop) * 100}%` }} />
                      </div>
                      {t.reservations}
                    </td>
                    <td>{formatFCFA(
                      report.perRoute.find((p) => p.route?.id === t.route?.id)?.revenue || 0
                    )}</td>
                  </tr>
                ))}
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
                  style={{ width: `${(report.statusBreakdown.confirmée / Math.max(1, report.totalReservations)) * 100}%` }} />
              </div>
              <strong>{report.statusBreakdown.confirmée}</strong>
            </div>
            <div className="breakdown__row">
              <span>Annulées</span>
              <div className="breakdown__bar">
                <div className="breakdown__fill breakdown__fill--red"
                  style={{ width: `${(report.statusBreakdown.annulée / Math.max(1, report.totalReservations)) * 100}%` }} />
              </div>
              <strong>{report.statusBreakdown.annulée}</strong>
            </div>
          </div>
          <div className="card__header" style={{ marginTop: '1.5rem' }}>
            <h3>Départs par statut</h3>
          </div>
          <div className="breakdown">
            {Object.entries(report.depStatus).map(([status, count]) => (
              <div key={status} className="breakdown__row">
                <span style={{ textTransform: 'capitalize' }}>{status}</span>
                <div className="breakdown__bar">
                  <div className="breakdown__fill breakdown__fill--gray"
                    style={{ width: `${(count / Math.max(1, departures.length)) * 100}%` }} />
                </div>
                <strong>{count}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="card card--full">
          <div className="card__header"><h3>Évolution des recettes (par date de réservation)</h3></div>
          {report.revenueByDate.length === 0 ? (
            <EmptyState title="Aucune recette" message="Les recettes apparaîtront après les réservations confirmées." />
          ) : (
            <div className="revenue-chart">
              {report.revenueByDate.map((d) => (
                <div key={d.date} className="revenue-chart__col" title={`${formatDate(d.date)} : ${formatFCFA(d.total)}`}>
                  <div className="revenue-chart__bar"
                    style={{ height: `${(d.total / report.maxRevenue) * 100}%` }} />
                  <span className="revenue-chart__label">{formatDate(d.date).slice(0, 5)}</span>
                  <span className="revenue-chart__value">{formatFCFA(d.total)}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card card--full">
          <div className="card__header"><h3>Détail par trajet</h3></div>
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr><th>Trajet</th><th>Distance</th><th>Départs</th><th>Réservations</th><th>Recettes</th></tr>
              </thead>
              <tbody>
                {report.perRoute.map(({ route, count, revenue }) => {
                  const depCount = departures.filter((d) => d.routeId === route.id).length;
                  return (
                    <tr key={route.id}>
                      <td className="cell-strong">{route.departureCity} → {route.arrivalCity}</td>
                      <td>{route.distance} km</td>
                      <td>{depCount}</td>
                      <td>{count}</td>
                      <td>{formatFCFA(revenue)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* ===== Rapport journalier ===== */}
      <section className="card daily-report">
        <div className="card__header daily-report__header">
          <h3><CalendarClock size={16} /> Rapport journalier</h3>
          <div className="daily-report__controls">
            <select
              className="input daily-report__select"
              value={activeDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-label="Choisir la date du rapport"
            >
              {availableDates.length === 0 && <option value="">— Aucune date —</option>}
              {availableDates.map((d) => (
                <option key={d} value={d}>{formatDate(d)}</option>
              ))}
            </select>
            <button className="btn btn--primary" onClick={() => window.print()} disabled={!daily}>
              <Printer size={16} /> Imprimer le rapport
            </button>
          </div>
        </div>

        {!daily ? (
          <EmptyState title="Aucune donnée" message="Aucun départ ni réservation pour le moment." />
        ) : (
          <>
            <div className="daily-report__stats">
              <div className="daily-report__stat">
                <span>Recettes confirmées</span>
                <strong>{formatFCFA(daily.revenue)}</strong>
              </div>
              <div className="daily-report__stat">
                <span>Réservations</span>
                <strong>{daily.resOfDay.length}</strong>
                <small>{daily.confirmedCount} confirmée(s) · {daily.cancelledCount} annulée(s)</small>
              </div>
              <div className="daily-report__stat">
                <span>Départs</span>
                <strong>{daily.deps.length}</strong>
              </div>
              <div className="daily-report__stat">
                <span>Taux d'occupation</span>
                <strong>{daily.occupancy}%</strong>
              </div>
            </div>

            {daily.depsWithRes.length === 0 ? (
              <EmptyState title="Aucun départ ce jour" message="Aucune ligne de transport programmée à cette date." />
            ) : (
              daily.depsWithRes.map((dep) => {
                const ticketOf = (resId) => tickets.find((t) => t.reservationId === resId)?.ticketNumber || '—';
                return (
                  <div key={dep.id} className="daily-report__dep">
                    <div className="daily-report__dep-head">
                      <div>
                        <strong>{dep.departureTime} — {dep.route ? `${dep.route.departureCity} → ${dep.route.arrivalCity}` : 'Trajet inconnu'}</strong>
                        <span>
                          {dep.vehicle ? `${dep.vehicle.brand} ${dep.vehicle.model} (${dep.vehicle.registrationNumber})` : 'Véhicule inconnu'}
                          {' · '}{getOccupiedSeats(dep.id, reservations).length}/{dep.vehicle?.capacity ?? '?'} places
                        </span>
                      </div>
                      <StatusBadge status={dep.status} />
                    </div>
                    {dep.reservations.length === 0 ? (
                      <p className="daily-report__none">Aucune réservation sur ce départ.</p>
                    ) : (
                      <div className="table-wrapper">
                        <table className="table">
                          <thead>
                            <tr><th>Passager</th><th>Place</th><th>Billet</th><th>Montant</th><th>Statut</th></tr>
                          </thead>
                          <tbody>
                            {dep.reservations.map((r) => (
                              <tr key={r.id}>
                                <td>
                                  <div className="cell-strong">{r.passengerName}</div>
                                  <div className="cell-sub">{r.passengerPhone}</div>
                                </td>
                                <td>#{r.seatNumber}</td>
                                <td>{ticketOf(r.id)}</td>
                                <td>{formatFCFA(r.amount)}</td>
                                <td><StatusBadge status={r.status} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {daily.resOfDay.some((r) => !daily.deps.some((d) => d.id === r.departureId)) && (
              <div className="daily-report__dep">
                <div className="daily-report__dep-head">
                  <div><strong>Réservations sans départ associé</strong></div>
                </div>
                <div className="table-wrapper">
                  <table className="table">
                    <thead>
                      <tr><th>Passager</th><th>Place</th><th>Montant</th><th>Statut</th></tr>
                    </thead>
                    <tbody>
                      {daily.resOfDay
                        .filter((r) => !daily.deps.some((d) => d.id === r.departureId))
                        .map((r) => (
                          <tr key={r.id}>
                            <td>
                              <div className="cell-strong">{r.passengerName}</div>
                              <div className="cell-sub">{r.passengerPhone}</div>
                            </td>
                            <td>#{r.seatNumber}</td>
                            <td>{formatFCFA(r.amount)}</td>
                            <td><StatusBadge status={r.status} /></td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
