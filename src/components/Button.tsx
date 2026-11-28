import type { ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "success" | "danger" | "warning" | "outline-primary";
type ButtonType = "button" | "submit" | "reset";

interface ButtonProps {
  label: string;
  variant?: ButtonVariant;
  type?: ButtonType;
  disabled?: boolean;
  onClick?: () => void;
  icon?: ReactNode;
}

export function Button({
  label,
  variant = "primary",
  type = "button",
  disabled = false,
  onClick,
  icon,
}: ButtonProps) {
  return (
    <button
      className={`btn btn-${variant}`}
      type={type}
      disabled={disabled}
      onClick={onClick}
    >
      {icon && <span className="me-2">{icon}</span>}
      {label}
    </button>
  );
}
