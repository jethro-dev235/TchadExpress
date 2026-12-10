export default function LoadingSpinner({ message = 'Chargement des données...' }) {
  return (
    <div className="loading-state">
      <div className="spinner" />
      <p>{message}</p>
    </div>
  );
}
