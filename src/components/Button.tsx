import type { ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "success" | "danger" | "warning" | "outline-primary" | "link";
type ButtonType = "button" | "submit" | "reset";

interface ButtonProps {
  label: string;
  variant?: ButtonVariant;
  type?: ButtonType;
  disabled?: boolean;
  onClick?: () => void;
  icon?: ReactNode;
  className?: string;
  ariaExpanded?: boolean;
}

export function Button({
  label,
  variant = "primary",
  type = "button",
  disabled = false,
  onClick,
  icon,
  className = "",
  ariaExpanded,
}: ButtonProps) {
  return (
    <button
      className={["btn", "btn-" + variant, className].filter(Boolean).join(" ")}
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-expanded={ariaExpanded}
    >
      {icon && <span className="me-2">{icon}</span>}
      {label}
    </button>
  );
}
