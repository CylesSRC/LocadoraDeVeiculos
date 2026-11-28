import type { ReactNode } from "react";
import { Button } from "./Button";

interface ModalProps {
  show: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  onConfirm?: () => void;
  confirmLabel?: string;
}

export function Modal({
  show,
  title,
  children,
  onClose,
  onConfirm,
  confirmLabel = "Confirmar",
}: ModalProps) {
  if (!show) return null;

  return (
    <div className="modal-backdrop-custom" role="presentation" onMouseDown={onClose}>
      <section
        className="modal-dialog modal-dialog-centered"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-titulo"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-content">
          <header className="modal-header">
            <h2 className="modal-title fs-5" id="modal-titulo">
              {title}
            </h2>
            <Button label="Fechar" variant="secondary" onClick={onClose} />
          </header>
          <div className="modal-body">{children}</div>
          {onConfirm && (
            <footer className="modal-footer">
              <Button label="Cancelar" variant="secondary" onClick={onClose} />
              <Button label={confirmLabel} onClick={onConfirm} />
            </footer>
          )}
        </div>
      </section>
    </div>
  );
}
