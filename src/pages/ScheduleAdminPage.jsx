import { useMemo } from 'react';
import { Plus, Trash2, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import EmptyState from '../components/common/EmptyState';
import { SCHEDULE_TIMES } from '../utils/constants';

// Gestion de la grille d'horaires fixes (admin uniquement)
export default function ScheduleAdminPage() {
  const { routes, vehicles, schedules, departures, updateScheduleSlot, removeScheduleSlot, initDefaultSchedules, generateDailyDepartures } = useApp();

  const activeRoutes = useMemo(() => routes.filter((r) => r.status === 'actif'), [routes]);

  const grouped = useMemo(() => {
    // Grille : une ligne par horaire fixe (ordre officiel), un créneau max par trajet/heure
    const deduped = [];
    const seen = new Set();
    schedules.forEach((s) => {
      const key = `${s.routeId}|${s.time}`;
      if (!seen.has(key) && SCHEDULE_TIMES.includes(s.time)) {
        seen.add(key);
        deduped.push(s);
      }
    });
    return SCHEDULE_TIMES.filter((time) => deduped.some((s) => s.time === time)).map((time) => ({
      time,
      slots: deduped.filter((s) => s.time === time),
    }));
  }, [schedules]);

  const findSlot = (routeId, time) =>
    schedules.find((s) => s.routeId === routeId && s.time === time);

  const handleGenerate = () => {
    const n = generateDailyDepartures();
    if (n === 0) {
      // message géré côté contexte ? generateDailyDepartures ne notifie que si >0 ; on notifie ici
      // eslint-disable-next-line no-alert
      window.alert('Aucun nouveau départ à générer (créneaux passés, trajets inactifs ou véhicules indisponibles).');
    }
  };

  return (
    <div className="page">
      <div className="page-toolbar">
        <div>
          <h1>Grille d'horaires</h1>
          <p className="page-toolbar__sub">
            Créneaux fixes par trajet — chaque jour, les départs correspondants sont générés automatiquement.
          </p>
        </div>
        <div className="page-toolbar__actions">
          <button className="btn" onClick={handleGenerate} title="Générer maintenant les départs du jour">
            <RefreshCw size={16} /> Générer les départs du jour
          </button>
          <button className="btn" onClick={initDefaultSchedules}>
            <Plus size={16} /> Grille par défaut
          </button>
        </div>
      </div>

      {schedules.length === 0 ? (
        <EmptyState
          title="Aucune grille d'horaires"
          message="Initialisez la grille par défaut (6 horaires × trajets actifs) pour démarrer la génération quotidienne."
        />
      ) : (
        <div className="table-card">
          <div className="schedule-grid">
            <div className="schedule-grid__header">
              <span>Horaire</span>
              {activeRoutes.map((r) => (
                <span key={r.id} className="schedule-grid__route">
                  {r.departureCity} → {r.arrivalCity}
                </span>
              ))}
            </div>
            {grouped.map((row) => (
              <div key={row.time} className="schedule-grid__row">
                <span className="schedule-grid__time">{row.time}</span>
                {activeRoutes.map((route) => {
                  const slot = findSlot(route.id, row.time);
                  if (!slot) {
                    return <span key={route.id} className="schedule-grid__cell schedule-grid__cell--empty">—</span>;
                  }
                  const vehicle = vehicles.find((v) => v.id === slot.vehicleId);
                  const now = new Date();
                  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
                  const todaysDeparture = departures.find(
                    (d) => d.routeId === route.id && d.departureDate === today && d.departureTime === row.time
                  );
                  return (
                    <div key={slot.id} className={`schedule-grid__cell ${slot.active ? '' : 'schedule-grid__cell--off'}`}>
                      <label className="schedule-grid__toggle">
                        <input
                          type="checkbox"
                          checked={slot.active}
                          onChange={() => updateScheduleSlot(slot.id, { active: !slot.active })}
                        />
                        <span>{slot.active ? 'Actif' : 'Inactif'}</span>
                      </label>
                      <select
                        className="schedule-grid__vehicle"
                        value={slot.vehicleId || ''}
                        onChange={(e) => updateScheduleSlot(slot.id, { vehicleId: e.target.value || null })}
                        title="Véhicule assigné (auto si vide)"
                      >
                        <option value="">Auto</option>
                        {vehicles.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.brand} {v.model} ({v.registrationNumber})
                          </option>
                        ))}
                      </select>
                      {vehicle && <small>{vehicle.capacity} places</small>}
                      {todaysDeparture && <small className="schedule-grid__generated">Départ généré</small>}
                      <button
                        className="icon-btn icon-btn--danger"
                        onClick={() => removeScheduleSlot(slot.id)}
                        title="Supprimer ce créneau"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="page-toolbar__sub" style={{ marginTop: '1rem' }}>
        Astuce : « Auto » laisse le système choisir le premier véhicule compatible sans chevauchement.
        Un créneau inactif ou un horaire déjà passé ne génère pas de départ.
      </p>
    </div>
  );
}
