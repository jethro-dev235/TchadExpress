import { createContext, useContext, useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { SCHEDULE_TIMES } from '../utils/constants';
import { fetchInitialData, loadSavedData, saveData } from '../services/dataService';
import { useAuth } from './AuthContext';
import { Reservation } from '../models/Reservation';
import { Ticket } from '../models/Ticket';
import {
  generateId,
  isPositiveNumber,
  isPositiveInteger,
  isFutureDateTime,
  timeSlotsOverlap,
  citiesAreDifferent,
  isNotEmpty,
  isValidPhone,
  toTimestamp,
} from '../utils/validators';

const AppContext = createContext(null);

// Convertit une durée textuelle ("6h", "1h30", "45min") en minutes
const parseDurationMinutes = (duration) => {
  if (!duration) return 0;
  const str = String(duration).toLowerCase();
  let total = 0;
  const hours = str.match(/(\d+)\s*h/);
  const mins = str.match(/(\d+)\s*(?:min|m\b)/);
  if (hours) total += parseInt(hours[1], 10) * 60;
  if (mins) total += parseInt(mins[1], 10);
  if (!hours && !mins) {
    const n = parseInt(str, 10);
    if (Number.isFinite(n)) total = n;
  }
  return total;
};

// Date locale YYYY-MM-DD (toISOString() renverrait la date UTC, décalée d'un jour le matin)
const todayISO = () => {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
};

// Un seul créneau par couple (trajet, heure) — supprime les doublons
const dedupeSchedules = (list) => {
  const seen = new Set();
  return (list || []).filter((s) => {
    const key = `${s.routeId}|${s.time}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export function AppProvider({ children }) {
  // Journal d'audit : injecté par AuthProvider (doit envelopper AppProvider)
  const { logAction } = useAuth();

  const [vehicles, setVehicles] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [departures, setDepartures] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [toasts, setToasts] = useState([]);

  // ---------- Notifications ----------
  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((message, type = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => dismissToast(id), 4500);
  }, [dismissToast]);

  // ---------- Chargement initial ----------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const saved = loadSavedData();
        if (saved) {
          if (!cancelled) {
            setVehicles(saved.vehicles);
            setRoutes(saved.routes);
            setDepartures(saved.departures);
            setReservations(saved.reservations);
            setTickets(saved.tickets);
            setSchedules(dedupeSchedules(saved.schedules || []));
          }
          return;
        }
        const initial = await fetchInitialData();
        if (!cancelled) {
          setVehicles(initial.vehicles || []);
          setRoutes(initial.routes || []);
          setDepartures(initial.departures || []);
          setReservations(initial.reservations || []);
          setTickets(initial.tickets || []);
          setSchedules(dedupeSchedules(initial.schedules || []));
        }
      } catch (err) {
        if (!cancelled) setLoadError(err.message || 'Erreur de chargement');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // ---------- Persistance ----------
  useEffect(() => {
    if (loading) return;
    saveData({ vehicles, routes, departures, reservations, tickets, schedules });
  }, [vehicles, routes, departures, reservations, tickets, schedules, loading]);

  // ---------- Helpers internes ----------
  const findRoute = useCallback((id) => routes.find((r) => r.id === id), [routes]);
  const findVehicle = useCallback((id) => vehicles.find((v) => v.id === id), [vehicles]);
  const findDeparture = useCallback((id) => departures.find((d) => d.id === id), [departures]);

  // Détecte un chevauchement de créneau pour un véhicule donné
  const checkVehicleConflict = useCallback((vehicleId, routeId, date, time, excludeId = null) => {
    const candidateRoute = findRoute(routeId);
    if (!candidateRoute) return false;
    const durCandidate = parseDurationMinutes(candidateRoute.estimatedDuration);
    return departures.some((dep) => {
      if (dep.id === excludeId || dep.vehicleId !== vehicleId) return false;
      if (dep.status === 'annulé' || dep.status === 'terminé') return false;
      const depRoute = findRoute(dep.routeId);
      if (!depRoute) return false;
      const durDep = parseDurationMinutes(depRoute.estimatedDuration);
      return timeSlotsOverlap(date, time, durCandidate, dep.departureDate, dep.departureTime, durDep);
    });
  }, [departures, findRoute]);

  // ---------- TRAJETS ----------
  const addRoute = useCallback((data) => {
    try {
      if (!citiesAreDifferent(data.departureCity, data.arrivalCity)) {
        throw new Error('Les villes de départ et d\'arrivée doivent être différentes.');
      }
      if (!isNotEmpty(data.departureCity) || !isNotEmpty(data.arrivalCity)) {
        throw new Error('Veuillez remplir les villes de départ et d\'arrivée.');
      }
      if (!isPositiveNumber(data.distance)) throw new Error('La distance doit être un nombre positif.');
      if (!isPositiveNumber(data.basePrice)) throw new Error('Le tarif de base doit être strictement positif.');
      const route = {
        id: generateId('rt'),
        departureCity: data.departureCity.trim(),
        arrivalCity: data.arrivalCity.trim(),
        distance: Number(data.distance),
        estimatedDuration: data.estimatedDuration || '—',
        basePrice: Number(data.basePrice),
        description: data.description || '',
        status: data.status === 'inactif' ? 'inactif' : 'actif',
      };
      setRoutes((prev) => [...prev, route]);
      notify('Trajet ajouté avec succès.');
      logAction('trajet.créé', `${route.departureCity} → ${route.arrivalCity}`);
      return route;
    } catch (err) {
      notify(err.message, 'error');
      return null;
    }
  }, [notify, logAction]);

  const updateRoute = useCallback((id, data) => {
    try {
      if (!citiesAreDifferent(data.departureCity, data.arrivalCity)) {
        throw new Error('Les villes de départ et d\'arrivée doivent être différentes.');
      }
      if (!isPositiveNumber(data.distance)) throw new Error('La distance doit être un nombre positif.');
      if (!isPositiveNumber(data.basePrice)) throw new Error('Le tarif de base doit être strictement positif.');
      setRoutes((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
                ...r,
                departureCity: data.departureCity.trim(),
                arrivalCity: data.arrivalCity.trim(),
                distance: Number(data.distance),
                estimatedDuration: data.estimatedDuration || r.estimatedDuration,
                basePrice: Number(data.basePrice),
                description: data.description ?? r.description,
                status: data.status === 'inactif' ? 'inactif' : 'actif',
              }
            : r
        )
      );
      notify('Trajet modifié avec succès.');
      logAction('trajet.modifié', id);
      return true;
    } catch (err) {
      notify(err.message, 'error');
      return false;
    }
  }, [notify, logAction]);

  const deleteRoute = useCallback((id) => {
    const used = departures.some((d) => d.routeId === id);
    if (used) {
      notify('Impossible de supprimer ce trajet : il est lié à des départs. Désactivez-le plutôt.', 'error');
      logAction('trajet.suppression_refusée', id);
      return false;
    }
    setRoutes((prev) => prev.filter((r) => r.id !== id));
    setSchedules((prev) => prev.filter((s) => s.routeId !== id));
    notify('Trajet supprimé.');
    logAction('trajet.supprimé', id);
    return true;
  }, [departures, notify, logAction]);

  const toggleRouteStatus = useCallback((id) => {
    const route = routes.find((r) => r.id === id);
    setRoutes((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: r.status === 'actif' ? 'inactif' : 'actif' } : r
      )
    );
    notify('Statut du trajet mis à jour.');
    logAction('trajet.statut_modifié', `${id} → ${route ? (route.status === 'actif' ? 'inactif' : 'actif') : '?'}`);
  }, [routes, notify, logAction]);

  // ---------- VÉHICULES ----------
  const addVehicle = useCallback((data) => {
    try {
      if (!isPositiveInteger(data.capacity)) {
        throw new Error('La capacité doit être un entier strictement positif.');
      }
      if (!isNotEmpty(data.registrationNumber) || !isNotEmpty(data.brand) || !isNotEmpty(data.model)) {
        throw new Error('Veuillez remplir tous les champs obligatoires.');
      }
      const vehicle = {
        id: generateId('veh'),
        registrationNumber: data.registrationNumber.trim(),
        brand: data.brand.trim(),
        model: data.model.trim(),
        type: data.type || 'Bus',
        capacity: Number(data.capacity),
        status: data.status || 'disponible',
      };
      setVehicles((prev) => [...prev, vehicle]);
      notify('Véhicule ajouté avec succès.');
      logAction('vehicule.créé', `${vehicle.registrationNumber} — ${vehicle.brand} ${vehicle.model}`);
      return vehicle;
    } catch (err) {
      notify(err.message, 'error');
      return null;
    }
  }, [notify, logAction]);

  const updateVehicle = useCallback((id, data) => {
    try {
      const capacity = Number(data.capacity);
      if (!isPositiveInteger(capacity)) {
        throw new Error('La capacité doit être un entier strictement positif.');
      }
      // RB-V3 : la capacité ne peut pas passer sous le plus grand numéro de place réservée
      const vehicleDepartures = departures.filter((d) => d.vehicleId === id);
      const maxReservedSeat = reservations
        .filter(
          (r) =>
            r.status === 'confirmée' &&
            vehicleDepartures.some((d) => d.id === r.departureId)
        )
        .reduce((max, r) => Math.max(max, r.seatNumber), 0);
      if (capacity < maxReservedSeat) {
        throw new Error(
          `Capacité insuffisante : des places réservées jusqu'au siège n°${maxReservedSeat} existent déjà.`
        );
      }
      setVehicles((prev) =>
        prev.map((v) =>
          v.id === id
            ? {
                ...v,
                registrationNumber: data.registrationNumber?.trim() ?? v.registrationNumber,
                brand: data.brand?.trim() ?? v.brand,
                model: data.model?.trim() ?? v.model,
                type: data.type ?? v.type,
                capacity,
                status: data.status ?? v.status,
              }
            : v
        )
      );
      notify('Véhicule modifié avec succès.');
      logAction('vehicule.modifié', id);
      return true;
    } catch (err) {
      notify(err.message, 'error');
      return false;
    }
  }, [departures, reservations, notify, logAction]);

  const deleteVehicle = useCallback((id) => {
    const used = departures.some((d) => d.vehicleId === id);
    if (used) {
      notify('Impossible de supprimer ce véhicule : il est affecté à des départs.', 'error');
      logAction('vehicule.suppression_refusée', id);
      return false;
    }
    setVehicles((prev) => prev.filter((v) => v.id !== id));
    notify('Véhicule supprimé.');
    logAction('vehicule.supprimé', id);
    return true;
  }, [departures, notify, logAction]);

  // ---------- DÉPARTS ----------
  const addDeparture = useCallback((data) => {
    try {
      const route = findRoute(data.routeId);
      const vehicle = findVehicle(data.vehicleId);
      if (!route) throw new Error('Veuillez sélectionner un trajet existant.');
      if (route.status !== 'actif') throw new Error('Ce trajet est inactif et ne peut pas être programmé.');
      if (!vehicle) throw new Error('Veuillez sélectionner un véhicule existant.');
      if (!isFutureDateTime(data.departureDate, data.departureTime)) {
        throw new Error('La date et l\'heure de départ doivent être dans le futur.');
      }
      const price = data.price !== undefined && data.price !== '' ? Number(data.price) : route.basePrice;
      if (!isPositiveNumber(price)) throw new Error('Le tarif doit être strictement positif.');
      if (price < route.basePrice) {
        throw new Error(`Le tarif ne peut pas être inférieur au prix fixe du trajet (${route.basePrice} FCFA).`);
      }
      if (checkVehicleConflict(vehicle.id, route.id, data.departureDate, data.departureTime)) {
        throw new Error('Ce véhicule a déjà un départ qui chevauche ce créneau.');
      }
      const departure = {
        id: generateId('dep'),
        routeId: route.id,
        vehicleId: vehicle.id,
        departureDate: data.departureDate,
        departureTime: data.departureTime,
        price,
        status: 'programmé',
      };
      setDepartures((prev) => [...prev, departure]);
      notify('Départ programmé avec succès.');
      logAction('depart.programmé', `${departure.id} — ${route.departureCity} → ${route.arrivalCity} le ${departure.departureDate} ${departure.departureTime}`);
      return departure;
    } catch (err) {
      notify(err.message, 'error');
      return null;
    }
  }, [findRoute, findVehicle, checkVehicleConflict, notify, logAction]);

  const updateDeparture = useCallback((id, data) => {
    try {
      const departure = findDeparture(id);
      if (!departure) throw new Error('Départ introuvable.');
      if (departure.status === 'annulé' || departure.status === 'terminé') {
        throw new Error('Impossible de modifier un départ annulé ou terminé.');
      }
      const route = findRoute(data.routeId ?? departure.routeId);
      const vehicle = findVehicle(data.vehicleId ?? departure.vehicleId);
      if (!route || !vehicle) throw new Error('Trajet ou véhicule introuvable.');
      const date = data.departureDate ?? departure.departureDate;
      const time = data.departureTime ?? departure.departureTime;
      if (!isFutureDateTime(date, time)) {
        throw new Error('La date et l\'heure de départ doivent être dans le futur.');
      }
      const price = data.price !== undefined && data.price !== '' ? Number(data.price) : departure.price;
      if (!isPositiveNumber(price)) throw new Error('Le tarif doit être strictement positif.');
      if (price < route.basePrice) {
        throw new Error(`Le tarif ne peut pas être inférieur au prix fixe du trajet (${route.basePrice} FCFA).`);
      }
      if (checkVehicleConflict(vehicle.id, route.id, date, time, id)) {
        throw new Error('Ce véhicule a déjà un départ qui chevauche ce créneau.');
      }
      setDepartures((prev) =>
        prev.map((d) =>
          d.id === id
            ? { ...d, routeId: route.id, vehicleId: vehicle.id, departureDate: date, departureTime: time, price }
            : d
        )
      );
      notify('Départ modifié avec succès.');
      logAction('depart.modifié', id);
      return true;
    } catch (err) {
      notify(err.message, 'error');
      return false;
    }
  }, [findDeparture, findRoute, findVehicle, checkVehicleConflict, notify, logAction]);

  const cancelDeparture = useCallback((id) => {
    const departure = findDeparture(id);
    if (!departure) return false;
    const confirmed = reservations.filter(
      (r) => r.departureId === id && r.status === 'confirmée'
    );
    if (confirmed.length > 0) {
      notify(
        `Impossible d'annuler : ${confirmed.length} réservation(s) confirmée(s) sur ce départ. Annulez-les d'abord.`,
        'error'
      );
      return false;
    }
    setDepartures((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status: 'annulé' } : d))
    );
    notify('Départ annulé.');
    logAction('depart.annulé', id);
    return true;
  }, [findDeparture, reservations, notify, logAction]);

  // ---------- RÉSERVATIONS ----------
  const addReservation = useCallback((data) => {
    try {
      const departure = findDeparture(data.departureId);
      if (!departure) throw new Error('Veuillez sélectionner un départ existant.');
      if (departure.status !== 'programmé') {
        throw new Error(departure.status === 'annulé' ? 'Départ annulé : réservation impossible.' : 'Ce départ n\'est plus réservable.');
      }
      const vehicle = findVehicle(departure.vehicleId);
      if (!vehicle) throw new Error('Véhicule du départ introuvable.');

      const seatNumber = Number(data.seatNumber);
      if (!isPositiveInteger(seatNumber)) throw new Error('Numéro de place invalide.');
      if (seatNumber > vehicle.capacity) {
        throw new Error(`La place n°${seatNumber} n'existe pas dans ce véhicule (capacité : ${vehicle.capacity}).`);
      }
      if (!Reservation.isSeatAvailable(seatNumber, departure.id, reservations)) {
        throw new Error(`La place n°${seatNumber} est déjà occupée.`);
      }
      if (!isNotEmpty(data.passengerName)) throw new Error('Le nom du passager est obligatoire.');
      if (!isValidPhone(data.passengerPhone)) {
        throw new Error('Numéro de téléphone invalide (format attendu : +235 6X XX XX XX).');
      }

      const reservation = new Reservation({
        id: generateId('res'),
        departureId: departure.id,
        passengerName: data.passengerName.trim(),
        passengerPhone: data.passengerPhone.trim(),
        seatNumber,
        amount: departure.price,
        bookingDate: todayISO(),
        status: 'confirmée',
      });

      // Génération automatique du billet associé
      const year = new Date().getFullYear();
      const ticketNumber = Ticket.generateTicketNumber(year, tickets.length + 1);
      const ticket = new Ticket({
        id: generateId('tkt'),
        reservationId: reservation.id,
        ticketNumber,
        issueDate: todayISO(),
      });

      setReservations((prev) => [...prev, reservation.toJSON()]);
      setTickets((prev) => [...prev, ticket.toJSON()]);
      notify(`Réservation confirmée — billet ${ticketNumber} généré.`);
      logAction('reservation.créée', `${reservation.id} — place n°${seatNumber} (${reservation.passengerName})`);
      return reservation.toJSON();
    } catch (err) {
      notify(err.message, 'error');
      return null;
    }
  }, [findDeparture, findVehicle, reservations, tickets, notify, logAction]);

  const cancelReservation = useCallback((id, reason = '') => {
    const reservation = reservations.find((r) => r.id === id);
    if (!reservation) return false;
    if (reservation.status === 'annulée') return false;

    // Motif obligatoire
    if (!String(reason || '').trim()) {
      notify('Le motif d\'annulation est obligatoire.', 'error');
      return false;
    }

    // Le départ doit exister et être ni annulé ni terminé
    const departure = findDeparture(reservation.departureId);
    if (!departure || departure.status !== 'programmé') {
      notify('Impossible d\'annuler : le départ est annulé ou terminé.', 'error');
      return false;
    }

    // Délai minimum : plus de 60 minutes avant le départ
    const depTs = toTimestamp(departure.departureDate, departure.departureTime);
    if (!depTs || depTs - Date.now() <= 60 * 60 * 1000) {
      notify('Annulation impossible : il reste moins de 60 minutes avant le départ.', 'error');
      logAction('reservation.annulation_refusée', `${id} — délai de 60 min non respecté`);
      return false;
    }

    setReservations((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              status: 'annulée',
              cancelReason: String(reason).trim(),
              cancelledAt: new Date().toISOString(),
            }
          : r
      )
    );
    notify('Réservation annulée — la place est libérée et le billet invalidé.');
    logAction(
      'reservation.annulée',
      `${id} — place n°${reservation.seatNumber} (${reservation.passengerName}) — motif : ${String(reason).trim()}`
    );
    return true;
  }, [reservations, notify, logAction, findDeparture]);

  // ---------- Grille d'horaires & génération quotidienne ----------
  const updateScheduleSlot = useCallback((id, patch) => {
    setSchedules((prev) => {
      const slot = prev.find((s) => s.id === id);
      if (!slot) return prev;
      const route = findRoute(slot.routeId);
      logAction('horaire.modifié', `${route ? `${route.departureCity} → ${route.arrivalCity}` : slot.routeId} — ${slot.time}`);
      return prev.map((s) => (s.id === id ? { ...s, ...patch } : s));
    });
    notify('Créneau d\'horaire mis à jour.');
  }, [findRoute, logAction, notify]);

  const removeScheduleSlot = useCallback((id) => {
    setSchedules((prev) => prev.filter((s) => s.id !== id));
    logAction('horaire.supprimé', id);
    notify('Créneau supprimé de la grille.');
  }, [logAction, notify]);

  // Crée la grille par défaut : tous les trajets actifs × les horaires fixes
  const initDefaultSchedules = useCallback(() => {
    const slots = [];
    routes.filter((r) => r.status === 'actif').forEach((route) => {
      SCHEDULE_TIMES.forEach((time) => {
        slots.push({
          id: generateId('sch'),
          routeId: route.id,
          time,
          vehicleId: null, // automatique à la génération
          active: true,
        });
      });
    });
    setSchedules((prev) => {
      const existing = new Set(prev.map((s) => `${s.routeId}|${s.time}`));
      const fresh = slots.filter((s) => !existing.has(`${s.routeId}|${s.time}`));
      return [...prev, ...fresh];
    });
    logAction('horaires.grille_initialisée', `${slots.length} créneau(x) proposé(s)`);
    notify('Grille d\'horaires initialisée.');
  }, [routes, logAction, notify]);

  // Génère les départs du jour à partir de la grille active.
  // Règles respectées : jamais dans le passé, jamais de chevauchement véhicule.
  const generateDailyDepartures = useCallback((slotsOverride = null) => {
    const activeSlots = slotsOverride || schedules;
    const today = todayISO();
    const now = Date.now();
    const created = [];
    // Pool local = départs existants + départs créés dans cette fournée,
    // pour garantir l'absence de chevauchement même entre créneaux générés ensemble.
    const pool = [...departures];
    const seenKeys = new Set();

    const hasConflict = (vehicleId, routeId, date, time) => {
      const candRoute = routes.find((r) => r.id === routeId);
      if (!candRoute) return false;
      const durCand = parseDurationMinutes(candRoute.estimatedDuration);
      return pool.some((dep) => {
        if (dep.vehicleId !== vehicleId) return false;
        if (dep.status === 'annulé' || dep.status === 'terminé') return false;
        const depRoute = routes.find((r) => r.id === dep.routeId);
        if (!depRoute) return false;
        return timeSlotsOverlap(
          date, time, durCand,
          dep.departureDate, dep.departureTime,
          parseDurationMinutes(depRoute.estimatedDuration)
        );
      });
    };

    activeSlots.filter((s) => s.active).forEach((slot) => {
      const route = routes.find((r) => r.id === slot.routeId);
      if (!route || route.status !== 'actif') return;

      // Un seul créneau par trajet/heure
      const slotKey = `${slot.routeId}|${slot.time}`;
      if (seenKeys.has(slotKey)) return;
      seenKeys.add(slotKey);

      const slotTs = toTimestamp(today, slot.time);
      if (!slotTs || slotTs <= now) return; // horaire déjà passé aujourd'hui

      const alreadyExists = departures.some(
        (d) => d.routeId === slot.routeId && d.departureDate === today && d.departureTime === slot.time
      );
      if (alreadyExists) return; // dédoublonnage : un départ par trajet/heure/jour

      // Véhicule : celui assigné au créneau, sinon le premier sans conflit
      let vehicleId = slot.vehicleId;
      const assigned = vehicleId ? vehicles.find((v) => v.id === vehicleId) : null;
      if (!assigned || assigned.status === 'maintenance' || hasConflict(vehicleId, route.id, today, slot.time)) {
        const fallback = vehicles.find(
          (v) => v.status !== 'maintenance' && !hasConflict(v.id, route.id, today, slot.time)
        );
        if (!fallback) return; // aucun véhicule compatible → créneau ignoré
        vehicleId = fallback.id;
      }

      const departure = {
        id: generateId('dep'),
        routeId: route.id,
        vehicleId,
        departureDate: today,
        departureTime: slot.time,
        price: route.basePrice,
        status: 'programmé',
        generated: true,
      };
      created.push(departure);
      pool.push(departure); // visible pour les créneaux suivants de la même fournée
    });

    if (created.length > 0) {
      setDepartures((prev) => [...prev, ...created]);
      logAction('horaires.générés', `${created.length} départ(s) automatique(s) pour le ${today}`);
    }
    return created.length;
  }, [schedules, routes, vehicles, departures, logAction]);

  // Génération une fois par chargement de l'app (et donc chaque jour d'utilisation).
  // Si la grille est vide, elle est initialisée automatiquement (6 horaires × trajets actifs).
  const didGenerateRef = useRef(false);
  useEffect(() => {
    if (loading || didGenerateRef.current) return;
    didGenerateRef.current = true;

    let activeSlots = schedules;
    if (activeSlots.length === 0 && routes.length > 0) {
      activeSlots = [];
      routes.filter((r) => r.status === 'actif').forEach((route) => {
        SCHEDULE_TIMES.forEach((time) => {
          activeSlots.push({
            id: generateId('sch'),
            routeId: route.id,
            time,
            vehicleId: null,
            active: true,
          });
        });
      });
      if (activeSlots.length > 0) {
        setSchedules(activeSlots);
        logAction('horaires.grille_initialisée', `${activeSlots.length} créneau(x) automatique(s)`);
      }
    }
    generateDailyDepartures(activeSlots);
  }, [loading, schedules, routes, generateDailyDepartures, logAction]);

  // ---------- Import / export de sauvegarde ----------
  // Remplace toutes les collections par celles d'une sauvegarde validée
  const importData = useCallback((payload) => {
    try {
      const data = payload?.data || payload;
      const required = ['vehicles', 'routes', 'departures', 'reservations', 'tickets'];
      if (!required.every((k) => Array.isArray(data[k]))) {
        throw new Error('Fichier invalide : collections manquantes ou incorrectes.');
      }
      setVehicles(data.vehicles);
      setRoutes(data.routes);
      setDepartures(data.departures);
      setReservations(data.reservations);
      setTickets(data.tickets);
      setSchedules(dedupeSchedules(Array.isArray(data.schedules) ? data.schedules : []));
      notify('Sauvegarde importée — toutes les données ont été remplacées.');
      logAction('sauvegarde.importée_données', 'Remplacement complet des collections');
      return true;
    } catch (err) {
      notify(err.message, 'error');
      return false;
    }
  }, [notify, logAction]);

  // Billet associé à une réservation (uniquement si confirmée)
  const getTicketForReservation = useCallback(
    (reservationId) => {
      const reservation = reservations.find((r) => r.id === reservationId);
      if (!reservation || reservation.status !== 'confirmée') return null;
      return tickets.find((t) => t.reservationId === reservationId) || null;
    },
    [reservations, tickets]
  );

  // ---------- Valeur exposée ----------
  const value = useMemo(
    () => ({
      vehicles,
      routes,
      departures,
      reservations,
      tickets,
      schedules,
      loading,
      loadError,
      toasts,
      notify,
      dismissToast,
      findRoute,
      findVehicle,
      findDeparture,
      addRoute,
      updateRoute,
      deleteRoute,
      toggleRouteStatus,
      addVehicle,
      updateVehicle,
      deleteVehicle,
      addDeparture,
      updateDeparture,
      cancelDeparture,
      addReservation,
      cancelReservation,
      importData,
      updateScheduleSlot,
      removeScheduleSlot,
      initDefaultSchedules,
      generateDailyDepartures,
      getTicketForReservation,
    }),
    [
      vehicles, routes, departures, reservations, tickets, schedules, loading, loadError, toasts,
      notify, dismissToast, findRoute, findVehicle, findDeparture,
      addRoute, updateRoute, deleteRoute, toggleRouteStatus,
      addVehicle, updateVehicle, deleteVehicle,
      addDeparture, updateDeparture, cancelDeparture,
      addReservation, cancelReservation, importData,
      updateScheduleSlot, removeScheduleSlot, initDefaultSchedules, generateDailyDepartures,
      getTicketForReservation,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp doit être utilisé dans <AppProvider>');
  return ctx;
};
