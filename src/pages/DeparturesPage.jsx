import { useMemo, useState } from 'react';
import { Plus, Pencil, Ban } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DepartureForm from '../components/departures/DepartureForm';
import SearchBar from '../components/common/SearchBar';
import StatusBadge from '../components/common/StatusBadge';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { getOccupiedSeats } from '../utils/calculations';
import { formatFCFA, formatDate } from '../utils/validators';
import { DEPARTURE_STATUS } from '../utils/constants';

export default function DeparturesPage() {
  const { departures, routes, vehicles, reservations, loading, cancelDeparture } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('tous');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [cancelling, setCancelling] = useState(null);

  const enriched = useMemo(() => {
    return departures.map((d) => {
      const route = routes.find((r) => r.id === d.routeId);
      const vehicle = vehicles.find((v) => v.id === d.vehicleId);
      const occupied = getOccupiedSeats(d.id, reservations).length;
      const capacity = vehicle ? vehicle.capacity : 0;
      return {
        ...d,
        routeLabel: route ? `${route.departureCity} → ${route.arrivalCity}` : '—',
        vehicleLabel: vehicle ? `${vehicle.registrationNumber} (${vehicle.brand} ${vehicle.model})` : '—',
        capacity,
        occupied,
        free: Math.max(0, capacity - occupied),
        searchText: `${route?.departureCity || ''} ${route?.arrivalCity || ''} ${vehicle?.registrationNumber || ''}`,
      };
    });
  }, [departures, routes, vehicles, reservations]);

  const filtered = useMemo(() => {
    return enriched
      .filter((d) => statusFilter === 'tous' || d.status === statusFilter)
      .filter((d) => !search.trim() || d.searchText.toLowerCase().includes(search.trim().toLowerCase()));
  }, [enriched, search, statusFilter]);

  if (loading) return <LoadingSpinner />;

  const openCreate = () => { setEditing(null); setModalOpen(true); };
  const openEdit = (d) => { setEditing(d); setModalOpen(true); };

  const sorted = [...filtered].sort((a, b) =>
    `${a.departureDate}T${a.departureTime}`.localeCompare(`${b.departureDate}T${b.departureTime}`)
  );

  return (
    <div className="page">
      <div className="page-toolbar">
        <SearchBar value={search} onChange={setSearch} placeholder="Rechercher (ville, immatriculation)..." />
        <select className="input input--sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="tous">Tous les statuts</option>
          {Object.values(DEPARTURE_STATUS).map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className="btn btn--primary" onClick={openCreate}>
          <Plus size={16} /> Programmer un départ
        </button>
      </div>

      <div className="card">
        {sorted.length === 0 ? (
          <EmptyState title="Aucun départ trouvé" message="Programmez un nouveau départ ou ajustez les filtres." />
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Trajet</th><th>Date</th><th>Heure</th><th>Véhicule</th>
                  <th>Places</th><th>Tarif</th><th>Statut</th><th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((d) => (
                  <tr key={d.id}>
                    <td className="cell-strong">{d.routeLabel}</td>
                    <td>{formatDate(d.departureDate)}</td>
                    <td>{d.departureTime}</td>
                    <td>{d.vehicleLabel}</td>
                    <td>
                      <span className={`seat-count ${d.free === 0 ? 'seat-count--full' : ''}`}>
                        {d.free}/{d.capacity} libres
                      </span>
                    </td>
                    <td>{formatFCFA(d.price)}</td>
                    <td><StatusBadge status={d.status} /></td>
                    <td className="col-actions">
                      {d.status === 'programmé' && (
                        <>
                          <button className="icon-btn" title="Modifier" onClick={() => openEdit(d)}><Pencil size={15} /></button>
                          <button className="icon-btn icon-btn--danger" title="Annuler le départ" onClick={() => setCancelling(d)}><Ban size={15} /></button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DepartureForm open={modalOpen} onClose={() => setModalOpen(false)} departure={editing} />
      <ConfirmDialog
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        onConfirm={() => cancelling && cancelDeparture(cancelling.id)}
        title="Annuler le départ"
        message={`Annuler le départ ${cancelling?.routeLabel} du ${cancelling ? formatDate(cancelling.departureDate) : ''} à ${cancelling?.departureTime} ?`}
      />
    </div>
  );
}
