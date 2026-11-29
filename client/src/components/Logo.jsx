import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';

export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="logo" aria-label="BudgetBite AI home">
      <span className="logo-mark"><Icon name="utensils" size={20} /></span>
      <span className="logo-text">Budget<b>Bite</b></span>
      <span className="logo-ai">AI</span>
    </Link>
  );
}
