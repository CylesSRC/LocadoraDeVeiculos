type AlertType = "success" | "danger" | "warning" | "info";

interface AlertMessageProps {
  type: AlertType;
  message: string;
  onClose?: () => void;
}

export function AlertMessage({ type, message, onClose }: AlertMessageProps) {
  return (
    <div className={`alert alert-${type} d-flex align-items-center justify-content-between`} role="alert">
      <span>{message}</span>
      {onClose && (
        <button
          className="btn-close ms-3"
          type="button"
          aria-label="Fechar mensagem"
          onClick={onClose}
        />
      )}
    </div>
  );
}
