import type { InputHTMLAttributes } from "react";

type InputType = Extract<
  InputHTMLAttributes<HTMLInputElement>["type"],
  "text" | "email" | "number" | "date" | "tel"
>;

interface InputProps {
  label: string;
  name: string;
  type?: InputType;
  value: string | number;
  placeholder?: string;
  error?: string;
  required?: boolean;
  min?: number;
  max?: number;
  step?: number | "any";
  onChange: (value: string) => void;
}

export function Input({
  label,
  name,
  type = "text",
  value,
  placeholder,
  error,
  required = false,
  min,
  max,
  step,
  onChange,
}: InputProps) {
  const id = `campo-${name}`;

  return (
    <div className="mb-3">
      <label className="form-label" htmlFor={id}>
        {label}
      </label>
      <input
        className={`form-control${error ? " is-invalid" : ""}`}
        id={id}
        name={name}
        type={type}
        value={value}
        placeholder={placeholder}
        required={required}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && <div className="invalid-feedback">{error}</div>}
    </div>
  );
}
