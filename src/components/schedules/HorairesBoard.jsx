import { useMemo } from 'react';
import { Clock, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import EmptyState from '../common/EmptyState';
import LoadingSpinner from '../common/LoadingSpinner';
import { getAvailableSeatsCount } from '../../utils/calculations';
import { formatDate, formatFCFA } from '../../utils/validators';
import { SCHEDULE_TIMES } from '../../utils/constants';

// Date locale YYYY-MM-DD
const todayISO = () => {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
};

// Contenu partagé : départs du jour, uniquement sur les 6 créneaux fixes,
// regroupés par créneau (une entrée par horaire, les trajets listés dedans)
export default function HorairesBoard() {
  const { departures, routes, vehicles, reservations, loading } = useApp();

  const today = useMemo(() => todayISO(), []);

  const slots = useMemo(() => {
    const seen = new Set();
    const byTime = new Map();

    departures
      .filter((d) => d.departureDate === today && d.status === 'programmé')
      .filter((d) => SCHEDULE_TIMES.includes(d.departureTime))
      .forEach((d) => {
        // Un seul départ par trajet/créneau
        const key = `${d.routeId}|${d.departureTime}`;
        if (seen.has(key)) return;
        seen.add(key);

        const route = routes.find((r) => r.id === d.routeId);
        const vehicle = vehicles.find((v) => v.id === d.vehicleId);
        const item = {
          ...d,
          routeLabel: route ? `${route.departureCity} → ${route.arrivalCity}` : '—',
          distance: route?.distance,
          duration: route?.estimatedDuration,
          vehicleLabel: vehicle ? `${vehicle.brand} ${vehicle.model}` : '—',
          registration: vehicle?.registrationNumber || '',
          free: getAvailableSeatsCount(d, vehicle, reservations),
          capacity: vehicle?.capacity || 0,
        };
        if (!byTime.has(d.departureTime)) byTime.set(d.departureTime, []);
        byTime.get(d.departureTime).push(item);
      });

    // Tri par ordre officiel des créneaux, départs du créneau triés par trajet
    return SCHEDULE_TIMES.filter((t) => byTime.has(t)).map((time) => ({
      time,
      departures: byTime.get(time).sort((a, b) => a.routeLabel.localeCompare(b.routeLabel)),
    }));
  }, [departures, routes, vehicles, reservations, today]);

  const totalDepartures = slots.reduce((n, s) => n + s.departures.length, 0);

  if (loading) return <LoadingSpinner message="Chargement des horaires..." />;

  return (
    <div className="horaires-board">
      <div className="horaires-board__header">
        <div>
          <h2><Clock size={20} /> Départs du {formatDate(today)}</h2>
          <p className="horaires-board__sub">
            {totalDepartures} départ(s) sur les {SCHEDULE_TIMES.length} créneaux fixes — places actualisées en temps réel
          </p>
        </div>
      </div>

      {slots.length === 0 ? (
        <EmptyState
          title="Aucun départ programmé"
          message="Les départs quotidiens sont générés automatiquement depuis la grille d'horaires. Revenez plus tard !"
        />
      ) : (
        <div className="horaires-grid">
          {slots.map((slot) => (
            <article key={slot.time} className="horaires-card">
              <div className="horaires-card__time">
                <strong>{slot.time}</strong>
                <span>{slot.departures.length} départ{slot.departures.length > 1 ? 's' : ''}</span>
              </div>
              <div className="horaires-card__body">
                {slot.departures.map((d) => (
                  <div key={d.id} className="horaires-dep">
                    <div className="horaires-dep__route">
                      <strong>{d.routeLabel}</strong>
                      {d.distance && <span>{d.distance} km · ~{d.duration}</span>}
                    </div>
                    <div className="horaires-dep__meta">
                      <span className="horaires-dep__veh">🚌 {d.vehicleLabel} <em>({d.registration})</em></span>
                      <span className={`horaires-dep__seats ${d.free === 0 ? 'horaires-dep__seats--full' : ''}`}>
                        {d.free === 0 ? 'Complet' : `${d.free}/${d.capacity} places — ${formatFCFA(d.price)}`}
                      </span>
                    </div>
                  </div>
                ))}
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
