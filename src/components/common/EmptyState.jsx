import { Inbox } from 'lucide-react';

export default function EmptyState({ title = 'Aucun résultat', message = 'Aucune donnée ne correspond à votre recherche.' }) {
  return (
    <div className="empty-state">
      <Inbox size={40} />
      <h4>{title}</h4>
      <p>{message}</p>
    </div>
  );
}
