// Constantes globales de l'application Tchad Express

export const APP_NAME = 'Tchad Express';
export const COMPANY_NAME = 'Tchad Express — Transport interurbain';

export const STORAGE_KEY = 'tchadexpress_data';
export const STORAGE_VERSION = 1;

export const ROUTE_STATUS = {
  ACTIF: 'actif',
  INACTIF: 'inactif',
};

export const VEHICLE_STATUS = {
  DISPONIBLE: 'disponible',
  EN_SERVICE: 'en service',
  MAINTENANCE: 'maintenance',
};

export const DEPARTURE_STATUS = {
  PROGRAMME: 'programmé',
  EN_COURS: 'en cours',
  TERMINE: 'terminé',
  ANNULE: 'annulé',
};

export const RESERVATION_STATUS = {
  CONFIRMEE: 'confirmée',
  ANNULEE: 'annulée',
};

export const SEAT_STATUS = {
  DISPONIBLE: 'disponible',
  OCCUPEE: 'occupée',
  SELECTIONNEE: 'sélectionnée',
  INDISPONIBLE: 'indisponible',
};

export const VEHICLE_TYPES = ['Bus', 'Minibus', 'VAN', 'Berline'];

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Tableau de bord', icon: 'LayoutDashboard', adminOnly: true },
  { to: '/routes', label: 'Trajets', icon: 'Route', adminOnly: true },
  { to: '/vehicles', label: 'Véhicules', icon: 'Bus', adminOnly: true },
  { to: '/departures', label: 'Départs', icon: 'CalendarClock', adminOnly: true },
  { to: '/horaires', label: 'Horaires', icon: 'Clock', adminOnly: true },
  { to: '/schedule', label: 'Grille horaires', icon: 'CalendarRange', adminOnly: true },
  { to: '/reservations', label: 'Réservations', icon: 'Armchair' },
  { to: '/tickets', label: 'Billets', icon: 'Ticket' },
  { to: '/reports', label: 'Rapports', icon: 'BarChart3', adminOnly: true },
  { to: '/audit', label: 'Journal d\'audit', icon: 'ScrollText', adminOnly: true },
];

// Pages accessibles à l'agent (toutes les autres sont réservées à l'admin)
export const AGENT_ROUTES = ['/reservations', '/tickets'];

// Horaires fixes proposés pour chaque trajet (grille de départs quotidiens)
export const SCHEDULE_TIMES = ['07:30', '08:45', '12:30', '13:30', '17:00', '19:00'];
