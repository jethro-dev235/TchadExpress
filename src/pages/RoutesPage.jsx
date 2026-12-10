import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Power } from 'lucide-react';
import { useApp } from '../context/AppContext';
import RouteForm from '../components/routes/RouteForm';
import SearchBar from '../components/common/SearchBar';
import StatusBadge from '../components/common/StatusBadge';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { matchesSearch } from '../utils/calculations';
import { formatFCFA as fmtFCFA } from '../utils/validators';

export default function RoutesPage() {
  const { routes, loading, deleteRoute, toggleRouteStatus } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('tous');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const filtered = useMemo(() => {
    return routes.filter((r) => {
      if (statusFilter !== 'tous' && r.status !== statusFilter) return false;
      return matchesSearch(r, ['departureCity', 'arrivalCity', 'description'], search);
    });
  }, [routes, search, statusFilter]);

  if (loading) return <LoadingSpinner />;

  const openCreate = () => { setEditing(null); setModalOpen(true); };
  const openEdit = (route) => { setEditing(route); setModalOpen(true); };

  return (
    <div className="page">
      <div className="page-toolbar">
        <SearchBar value={search} onChange={setSearch} placeholder="Rechercher un trajet (ville, description)..." />
        <select className="input input--sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="tous">Tous les statuts</option>
          <option value="actif">Actifs</option>
          <option value="inactif">Inactifs</option>
        </select>
        <button className="btn btn--primary" onClick={openCreate}>
          <Plus size={16} /> Nouveau trajet
        </button>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <EmptyState title="Aucun trajet trouvé" message="Ajustez votre recherche ou ajoutez un trajet." />
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Trajet</th><th>Distance</th><th>Durée</th><th>Tarif de base</th>
                  <th>Statut</th><th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div className="cell-strong">{r.departureCity} → {r.arrivalCity}</div>
                      {r.description && <div className="cell-sub">{r.description}</div>}
                    </td>
                    <td>{r.distance} km</td>
                    <td>{r.estimatedDuration}</td>
                    <td>{fmtFCFA(r.basePrice)}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td className="col-actions">
                      <button className="icon-btn" title="Modifier" onClick={() => openEdit(r)}><Pencil size={15} /></button>
                      <button className="icon-btn" title={r.status === 'actif' ? 'Désactiver' : 'Activer'} onClick={() => toggleRouteStatus(r.id)}>
                        <Power size={15} />
                      </button>
                      <button className="icon-btn icon-btn--danger" title="Supprimer" onClick={() => setDeleting(r)}><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <RouteForm open={modalOpen} onClose={() => setModalOpen(false)} route={editing} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteRoute(deleting.id)}
        title="Supprimer le trajet"
        message={`Supprimer le trajet ${deleting?.departureCity} → ${deleting?.arrivalCity} ? Cette action est irréversible.`}
      />
    </div>
  );
}
