// Modèle métier : Reservation
// Encapsule les règles liées au cycle de vie d'une réservation.

export class Reservation {
  constructor({
    id,
    departureId,
    passengerName,
    passengerPhone,
    seatNumber,
    amount,
    bookingDate,
    status = 'confirmée',
  }) {
    this.id = id;
    this.departureId = departureId;
    this.passengerName = passengerName;
    this.passengerPhone = passengerPhone;
    this.seatNumber = Number(seatNumber);
    this.amount = Number(amount);
    this.bookingDate = bookingDate;
    this.status = status;
  }

  isConfirmed() {
    return this.status === 'confirmée';
  }

  isCancelled() {
    return this.status === 'annulée';
  }

  // Une réservation ne peut exister que sur un départ "réservable"
  canBookOn(departure) {
    return departure && departure.status === 'programmé';
  }

  // Une place est réservable si aucune réservation confirmée ne l'occupe
  static isSeatAvailable(seatNumber, departureId, reservations) {
    return !reservations.some(
      (r) =>
        r.departureId === departureId &&
        r.seatNumber === Number(seatNumber) &&
        r.status === 'confirmée'
    );
  }

  confirm() {
    if (this.isConfirmed()) return this;
    this.status = 'confirmée';
    return this;
  }

  cancel() {
    this.status = 'annulée';
    return this;
  }

  // Sérialisation vers un objet JSON simple (pour le state React)
  toJSON() {
    return {
      id: this.id,
      departureId: this.departureId,
      passengerName: this.passengerName,
      passengerPhone: this.passengerPhone,
      seatNumber: this.seatNumber,
      amount: this.amount,
      bookingDate: this.bookingDate,
      status: this.status,
    };
  }

  static fromJSON(data) {
    return new Reservation(data);
  }
}
