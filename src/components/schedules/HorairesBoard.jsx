import { useMemo } from 'react';
import { Clock, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import EmptyState from '../common/EmptyState';
import LoadingSpinner from '../common/LoadingSpinner';
import { getAvailableSeatsCount } from '../../utils/calculations';
import { formatDate, formatFCFA } from '../../utils/validators';

const todayISO = () => new Date().toISOString().slice(0, 10);

// Contenu partagé : départs du jour (heure, trajet, véhicule, places libres)
export default function HorairesBoard() {
  const { departures, routes, vehicles, reservations, loading } = useApp();

  const today = useMemo(() => todayISO(), []);

  const todayDepartures = useMemo(() => {
    return departures
      .filter((d) => d.departureDate === today && d.status === 'programmé')
      .map((d) => {
        const route = routes.find((r) => r.id === d.routeId);
        const vehicle = vehicles.find((v) => v.id === d.vehicleId);
        return {
          ...d,
          routeLabel: route ? `${route.departureCity} → ${route.arrivalCity}` : '—',
          distance: route?.distance,
          duration: route?.estimatedDuration,
          vehicleLabel: vehicle ? `${vehicle.brand} ${vehicle.model}` : '—',
          registration: vehicle?.registrationNumber || '',
          free: getAvailableSeatsCount(d, vehicle, reservations),
          capacity: vehicle?.capacity || 0,
        };
      })
      .sort((a, b) => a.departureTime.localeCompare(b.departureTime));
  }, [departures, routes, vehicles, reservations, today]);

  if (loading) return <LoadingSpinner message="Chargement des horaires..." />;

  return (
    <div className="horaires-board">
      <div className="horaires-board__header">
        <div>
          <h2><Clock size={20} /> Départs du {formatDate(today)}</h2>
          <p className="horaires-board__sub">
            {todayDepartures.length} départ(s) programmé(s) aujourd'hui — places actualisées en temps réel
          </p>
        </div>
      </div>

      {todayDepartures.length === 0 ? (
        <EmptyState
          title="Aucun départ aujourd'hui"
          message="Les départs quotidiens sont générés automatiquement depuis la grille d'horaires. Revenez demain !"
        />
      ) : (
        <div className="horaires-grid">
          {todayDepartures.map((d) => (
            <article key={d.id} className="horaires-card">
              <div className="horaires-card__time">
                <strong>{d.departureTime}</strong>
                <span>{formatFCFA(d.price)}</span>
              </div>
              <div className="horaires-card__body">
                <div className="horaires-card__route">
                  <strong>{d.routeLabel}</strong>
                  {d.distance && <span>{d.distance} km · ~{d.duration}</span>}
                </div>
                <div className="horaires-card__vehicle">
                  <span className="horaires-card__veh-icon">🚌</span>
                  <div>
                    <strong>{d.vehicleLabel}</strong>
                    <span>{d.registration} — {d.free}/{d.capacity} places libres</span>
                  </div>
                </div>
                <div className={`horaires-card__seats ${d.free === 0 ? 'horaires-card__seats--full' : ''}`}>
                  {d.free === 0 ? 'Complet' : `${d.free} place${d.free > 1 ? 's' : ''} disponible${d.free > 1 ? 's' : ''}`}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="horaires-board__footer">
        <ArrowRight size={14} /> Les horaires sont donnés à titre indicatif — les places disponibles peuvent évoluer.
      </p>
    </div>
  );
}
