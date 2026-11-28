interface TextAreaProps {
  label: string;
  name: string;
  value: string;
  rows?: number;
  placeholder?: string;
  error?: string;
  onChange: (value: string) => void;
}

export function TextArea({
  label,
  name,
  value,
  rows = 3,
  placeholder,
  error,
  onChange,
}: TextAreaProps) {
  const id = `campo-${name}`;

  return (
    <div className="mb-3">
      <label className="form-label" htmlFor={id}>
        {label}
      </label>
      <textarea
        className={`form-control${error ? " is-invalid" : ""}`}
        id={id}
        name={name}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && <div className="invalid-feedback">{error}</div>}
    </div>
  );
}
