import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container">
      <div className="card empty notfound">
        <div className="empty-emoji">🍽️</div>
        <h1>404</h1>
        <p className="muted">That page is off the menu.</p>
        <Link to="/" className="btn btn-primary">Back to home</Link>
      </div>
    </div>
  );
}
