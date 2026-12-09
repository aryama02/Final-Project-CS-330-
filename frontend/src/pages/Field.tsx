export type Errors = Record<string, string>;

type Props = { label: string; name: string; errors: Errors; type?: string; placeholder?: string; wide?: boolean };

export function Field({ label, name, errors, type = "text", placeholder, wide = false }: Props) {
  return (
    <label className={wide ? "wide" : undefined}>
      {label}
      <input name={name} type={type} placeholder={placeholder} aria-invalid={!!errors[name]} />
      {errors[name] && <small className="error">{errors[name]}</small>}
    </label>
  );
}

export function TextArea({ label, name, errors }: Props) {
  return (
    <label className="wide">
      {label}
      <textarea name={name} rows={3} aria-invalid={!!errors[name]} />
      {errors[name] && <small className="error">{errors[name]}</small>}
    </label>
  );
}
