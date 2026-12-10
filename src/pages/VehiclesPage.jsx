import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import VehicleForm from '../components/vehicles/VehicleForm';
import SearchBar from '../components/common/SearchBar';
import StatusBadge from '../components/common/StatusBadge';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { matchesSearch } from '../utils/calculations';
import { VEHICLE_STATUS } from '../utils/constants';

export default function VehiclesPage() {
  const { vehicles, loading, deleteVehicle } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('tous');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const filtered = useMemo(() => {
    return vehicles.filter((v) => {
      if (statusFilter !== 'tous' && v.status !== statusFilter) return false;
      return matchesSearch(v, ['registrationNumber', 'brand', 'model', 'type'], search);
    });
  }, [vehicles, search, statusFilter]);

  if (loading) return <LoadingSpinner />;

  const openCreate = () => { setEditing(null); setModalOpen(true); };
  const openEdit = (vehicle) => { setEditing(vehicle); setModalOpen(true); };

  return (
    <div className="page">
      <div className="page-toolbar">
        <SearchBar value={search} onChange={setSearch} placeholder="Rechercher (immatriculation, marque, modèle)..." />
        <select className="input input--sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="tous">Tous les statuts</option>
          {Object.values(VEHICLE_STATUS).map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className="btn btn--primary" onClick={openCreate}>
          <Plus size={16} /> Nouveau véhicule
        </button>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <EmptyState title="Aucun véhicule trouvé" message="Ajustez votre recherche ou ajoutez un véhicule." />
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Immatriculation</th><th>Véhicule</th><th>Type</th>
                  <th>Capacité</th><th>Statut</th><th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((v) => (
                  <tr key={v.id}>
                    <td className="cell-strong">{v.registrationNumber}</td>
                    <td>{v.brand} {v.model}</td>
                    <td>{v.type}</td>
                    <td>{v.capacity} places</td>
                    <td><StatusBadge status={v.status} /></td>
                    <td className="col-actions">
                      <button className="icon-btn" title="Modifier" onClick={() => openEdit(v)}><Pencil size={15} /></button>
                      <button className="icon-btn icon-btn--danger" title="Supprimer" onClick={() => setDeleting(v)}><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <VehicleForm open={modalOpen} onClose={() => setModalOpen(false)} vehicle={editing} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteVehicle(deleting.id)}
        title="Supprimer le véhicule"
        message={`Supprimer le véhicule ${deleting?.registrationNumber} (${deleting?.brand} ${deleting?.model}) ?`}
      />
    </div>
  );
}
