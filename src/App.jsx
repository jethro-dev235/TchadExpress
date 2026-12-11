import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/layout/Layout';
import LoadingSpinner from './components/common/LoadingSpinner';
import DashboardPage from './pages/DashboardPage';
import RoutesPage from './pages/RoutesPage';
import VehiclesPage from './pages/VehiclesPage';
import DeparturesPage from './pages/DeparturesPage';
import ReservationsPage from './pages/ReservationsPage';
import TicketsPage from './pages/TicketsPage';
import ReportsPage from './pages/ReportsPage';
import AuditPage from './pages/AuditPage';
import AccessDeniedPage from './pages/AccessDeniedPage';
import LoginPage from './pages/LoginPage';
import HorairesPage from './pages/HorairesPage';
import PublicSchedulesPage from './pages/PublicSchedulesPage';
import ScheduleAdminPage from './pages/ScheduleAdminPage';

function AppRoutes() {
  const { user, booting, isAdmin } = useAuth();
  const { loading, loadError } = useApp();

  if (booting || loading) {
    return <LoadingSpinner message="Initialisation de Tchad Express..." />;
  }

  // Non connecté : page de connexion + horaires publics
  if (!user) {
    return (
      <Routes>
        <Route path="/horaires" element={<PublicSchedulesPage />} />
        <Route path="*" element={<LoginPage />} />
      </Routes>
    );
  }

  if (loadError) {
    return (
      <div className="loading-state">
        <h2>Impossible de charger les données</h2>
        <p>{loadError}</p>
        <button className="btn btn--primary" onClick={() => window.location.reload()}>
          Réessayer
        </button>
      </div>
    );
  }

  // Garde de rôle : l'agent n'a accès qu'à Réservations et Billets
  const adminOnly = (element) => (isAdmin ? element : <AccessDeniedPage />);
  const homeRoute = isAdmin ? '/dashboard' : '/reservations';

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/dashboard" element={adminOnly(<DashboardPage />)} />
        <Route path="/routes" element={adminOnly(<RoutesPage />)} />
        <Route path="/vehicles" element={adminOnly(<VehiclesPage />)} />
        <Route path="/departures" element={adminOnly(<DeparturesPage />)} />
        <Route path="/horaires" element={<HorairesPage />} />
        <Route path="/schedule" element={adminOnly(<ScheduleAdminPage />)} />
        <Route path="/reservations" element={<ReservationsPage />} />
        <Route path="/tickets" element={<TicketsPage />} />
        <Route path="/reports" element={adminOnly(<ReportsPage />)} />
        <Route path="/audit" element={adminOnly(<AuditPage />)} />
        <Route path="/" element={<Navigate to={homeRoute} replace />} />
        <Route path="*" element={<Navigate to={homeRoute} replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.PROD ? '/TchadExpress' : '/'}>
      <AuthProvider>
        <AppProvider>
          <AppRoutes />
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
