import { Outlet, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Landing from './pages/Landing.jsx';
import Auth from './pages/Auth.jsx';
import Planner from './pages/Planner.jsx';
import MyPlans from './pages/MyPlans.jsx';
import PlanEditor from './pages/PlanEditor.jsx';
import Groceries from './pages/Groceries.jsx';
import Tracker from './pages/Tracker.jsx';
import Admin from './pages/Admin.jsx';
import NotFound from './pages/NotFound.jsx';

function Layout() {
  return (
    <>
      <Navbar />
      <main className="page">
        <Outlet />
      </main>
      <footer className="footer">
        <div className="container">BudgetBite AI · Eat well on a hostel budget · Made for students</div>
      </footer>
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/register" element={<Auth mode="register" />} />

        {/* protected pages: any logged-in user */}
        <Route element={<ProtectedRoute />}>
          <Route path="/planner" element={<Planner />} />
          <Route path="/plans" element={<MyPlans />} />
          <Route path="/plans/:id" element={<PlanEditor />} />
          <Route path="/groceries" element={<Groceries />} />
          <Route path="/tracker" element={<Tracker />} />
        </Route>

        {/* role-based page: admins only */}
        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="/admin" element={<Admin />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
