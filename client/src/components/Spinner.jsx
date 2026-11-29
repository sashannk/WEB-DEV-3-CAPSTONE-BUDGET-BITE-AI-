export default function Spinner({ full = false, label = 'Loading' }) {
  return (
    <div className={full ? 'spinner-full' : 'spinner-wrap'} role="status">
      <span className="spinner" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
