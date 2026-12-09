// Reusable form field that passes additional props to the input element.
export default function Field({ label, id, ...inputProps }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input id={id} className="input" {...inputProps} />
    </div>
  );
}
