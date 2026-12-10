// Modèle métier : Ticket
// Un billet est généré pour une réservation confirmée.

export class Ticket {
  constructor({ id, reservationId, ticketNumber, issueDate }) {
    this.id = id;
    this.reservationId = reservationId;
    this.ticketNumber = ticketNumber;
    this.issueDate = issueDate;
  }

  // Numéro de billet unique : CE-<année>-<séquence>
  static generateTicketNumber(year, sequence) {
    const seq = String(sequence).padStart(6, '0');
    return `CE-${year}-${seq}`;
  }

  toJSON() {
    return {
      id: this.id,
      reservationId: this.reservationId,
      ticketNumber: this.ticketNumber,
      issueDate: this.issueDate,
    };
  }

  static fromJSON(data) {
    return new Ticket(data);
  }
}
