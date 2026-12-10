const STATUS_COLORS = {
  actif: 'green',
  inactif: 'gray',
  disponible: 'green',
  'en service': 'blue',
  maintenance: 'orange',
  programmé: 'blue',
  'en cours': 'purple',
  terminé: 'gray',
  annulé: 'red',
  confirmée: 'green',
  annulée: 'red',
};

export default function StatusBadge({ status }) {
  const color = STATUS_COLORS[status] || 'gray';
  return <span className={`badge badge--${color}`}>{status}</span>;
}
