import { useMemo, useRef, useState } from 'react';
import { Download, Upload, ScrollText, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import SearchBar from '../components/common/SearchBar';
import StatusBadge from '../components/common/StatusBadge';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import { STORAGE_VERSION } from '../utils/constants';

export default function AuditPage() {
  const { auditLog, user, logAction } = useAuth();
  const { vehicles, routes, departures, reservations, tickets, notify, importData } = useApp();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('tous');
  const [pendingImport, setPendingImport] = useState(null);
  const fileRef = useRef(null);

  const filtered = useMemo(() => {
    return [...auditLog]
      .filter((e) => roleFilter === 'tous' || e.role === roleFilter)
      .filter((e) => !search.trim() ||
        `${e.action} ${e.username} ${e.details}`.toLowerCase().includes(search.trim().toLowerCase()))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [auditLog, search, roleFilter]);

  // ---------- Export JSON ----------
  const handleExport = () => {
    const payload = {
      app: 'Tchad Express',
      version: STORAGE_VERSION,
      exportedAt: new Date().toISOString(),
      exportedBy: user?.username,
      data: { vehicles, routes, departures, reservations, tickets },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tchad-express-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    logAction('sauvegarde.exportée', `Par ${user?.username}`);
    notify('Sauvegarde exportée avec succès.');
  };

  // ---------- Import JSON ----------
  const handleFilePicked = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const data = parsed.data || parsed;
        const required = ['vehicles', 'routes', 'departures', 'reservations', 'tickets'];
        if (!required.every((k) => Array.isArray(data[k]))) {
          throw new Error('Fichier invalide : collections manquantes.');
        }
        setPendingImport(data);
      } catch (err) {
        notify(`Import impossible : ${err.message}`, 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleImportConfirm = () => {
    if (!pendingImport) return;
    importData(pendingImport);
    setPendingImport(null);
  };

  const formatDateTime = (iso) =>
    new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'medium' });

  return (
    <div className="page">
      <section className="card">
        <div className="card__header">
          <h3><ShieldCheck size={18} /> Sauvegarde et restauration</h3>
        </div>
        <p className="audit-intro">
          Exportez l'intégralité des données (véhicules, trajets, départs, réservations, billets)
          au format JSON, ou restaurez une sauvegarde précédente.
        </p>
        <div className="audit-actions">
          <button className="btn btn--primary" onClick={handleExport}>
            <Download size={16} /> Exporter la sauvegarde
          </button>
          <button className="btn btn--ghost" onClick={() => fileRef.current?.click()}>
            <Upload size={16} /> Importer une sauvegarde
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={handleFilePicked} />
        </div>
      </section>

      <section className="card">
        <div className="card__header">
          <h3><ScrollText size={18} /> Journal d'audit ({filtered.length})</h3>
          <div className="audit-filters">
            <SearchBar value={search} onChange={setSearch} placeholder="Action, utilisateur..." />
            <select className="input input--sm" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="tous">Tous les rôles</option>
              <option value="admin">Administrateurs</option>
              <option value="agent">Agents</option>
              <option value="inconnu">Invités</option>
            </select>
          </div>
        </div>
        {filtered.length === 0 ? (
          <EmptyState title="Journal vide" message="Les actions sensibles apparaîtront ici." />
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr><th>Date</th><th>Utilisateur</th><th>Rôle</th><th>Action</th><th>Détails</th></tr>
              </thead>
              <tbody>
                {filtered.map((entry) => (
                  <tr key={entry.id}>
                    <td className="cell-sub">{formatDateTime(entry.date)}</td>
                    <td className="cell-strong">{entry.username}</td>
                    <td><StatusBadge status={entry.role === 'admin' ? 'en service' : entry.role === 'agent' ? 'disponible' : 'inactif'} /></td>
                    <td><code className={`audit-action audit-action--${entry.role}`}>{entry.action}</code></td>
                    <td className="cell-sub">{entry.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={!!pendingImport}
        onClose={() => setPendingImport(null)}
        onConfirm={handleImportConfirm}
        title="Importer la sauvegarde"
        message="Cette action remplacera TOUTES les données actuelles par celles du fichier. Continuer ?"
        confirmLabel="Importer"
      />
    </div>
  );
}
