// Calculs métier dérivés des données (toujours calculés, jamais stockés)

// Places occupées d'un départ = réservations confirmées
export const getOccupiedSeats = (departureId, reservations) =>
  reservations.filter(
    (r) => r.departureId === departureId && r.status === 'confirmée'
  );

// Places disponibles d'un départ
export const getAvailableSeatsCount = (departure, vehicle, reservations) => {
  if (!departure || !vehicle) return 0;
  return Math.max(0, vehicle.capacity - getOccupiedSeats(departure.id, reservations).length);
};

// Liste des numéros de sièges occupés d'un départ
export const getOccupiedSeatNumbers = (departureId, reservations) =>
  getOccupiedSeats(departureId, reservations).map((r) => r.seatNumber);

// Recettes totales = somme des réservations confirmées (annulées exclues)
export const getTotalRevenue = (reservations) =>
  reservations
    .filter((r) => r.status === 'confirmée')
    .reduce((sum, r) => sum + Number(r.amount || 0), 0);

// Taux d'occupation global (0-100)
export const getOccupancyRate = (departures, vehicles, reservations) => {
  const totalCapacity = departures.reduce((sum, d) => {
    const v = vehicles.find((veh) => veh.id === d.vehicleId);
    return sum + (v ? v.capacity : 0);
  }, 0);
  if (totalCapacity === 0) return 0;
  const occupied = departures.reduce(
    (sum, d) => sum + getOccupiedSeats(d.id, reservations).length,
    0
  );
  return Math.round((occupied / totalCapacity) * 100);
};

// Répartition des réservations par statut
export const getReservationStatusBreakdown = (reservations) => {
  const breakdown = { confirmée: 0, annulée: 0 };
  reservations.forEach((r) => {
    breakdown[r.status] = (breakdown[r.status] || 0) + 1;
  });
  return breakdown;
};

// Trajets les plus demandés (basé sur le nombre de réservations confirmées)
export const getTopRoutes = (departures, routes, reservations, limit = 5) => {
  const counts = {};
  departures.forEach((d) => {
    const confirmed = getOccupiedSeats(d.id, reservations).length;
    counts[d.routeId] = (counts[d.routeId] || 0) + confirmed;
  });
  return Object.entries(counts)
    .map(([routeId, count]) => {
      const route = routes.find((r) => r.id === routeId);
      return {
        route,
        reservations: count,
        label: route ? `${route.departureCity} → ${route.arrivalCity}` : 'Inconnu',
      };
    })
    .sort((a, b) => b.reservations - a.reservations)
    .slice(0, limit);
};

// Évolution des recettes par date de réservation (YYYY-MM-DD)
export const getRevenueByDate = (reservations) => {
  const byDate = {};
  reservations
    .filter((r) => r.status === 'confirmée')
    .forEach((r) => {
      const day = String(r.bookingDate || '').slice(0, 10);
      if (!day) return;
      byDate[day] = (byDate[day] || 0) + Number(r.amount || 0);
    });
  return Object.entries(byDate)
    .map(([date, total]) => ({ date, total }))
    .sort((a, b) => a.date.localeCompare(b.date));
};

// Départs triés du plus proche au plus lointain
export const getUpcomingDepartures = (departures, limit = 5) =>
  [...departures]
    .filter((d) => d.status === 'programmé')
    .sort((a, b) =>
      `${a.departureDate}T${a.departureTime}`.localeCompare(
        `${b.departureDate}T${b.departureTime}`
      )
    )
    .slice(0, limit);

// Recherche générique insensible à la casse sur plusieurs champs
export const matchesSearch = (item, fields, query) => {
  if (!query || !query.trim()) return true;
  const q = query.trim().toLowerCase();
  return fields.some((f) => String(item[f] ?? '').toLowerCase().includes(q));
};
