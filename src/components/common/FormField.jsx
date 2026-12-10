export default function FormField({ label, name, error, required = false, children, hint }) {
  return (
    <div className="form-field">
      {label && (
        <label htmlFor={name} className="form-field__label">
          {label}
          {required && <span className="required"> *</span>}
        </label>
      )}
      {children}
      {hint && !error && <small className="form-field__hint">{hint}</small>}
      {error && <small className="form-field__error">{error}</small>}
    </div>
  );
}
