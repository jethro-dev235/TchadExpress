import Modal from './Modal';
import { AlertTriangle } from 'lucide-react';

export default function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirmer', danger = true }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="confirm-dialog">
        <AlertTriangle size={28} className="confirm-dialog__icon" />
        <p>{message}</p>
        <div className="confirm-dialog__actions">
          <button className="btn btn--ghost" onClick={onClose}>Annuler</button>
          <button
            className={`btn ${danger ? 'btn--danger' : 'btn--primary'}`}
            onClick={() => { onConfirm(); onClose(); }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
