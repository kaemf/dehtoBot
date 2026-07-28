import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import DemoLogin from './pages/DemoLogin';
import { DEMO_MODE } from './config';
import Dashboard from './pages/Dashboard';
import ProtectedRoute from './pages/ProtectedRoute';

/*
 * У демо — HashRouter, у бойовому — BrowserRouter.
 *
 * BrowserRouter читає шлях URL. У статичній збірці, відкритій із файлу або
 * покладеній у підкаталог GitHub Pages, такого шляху на сервері немає:
 * маршрут не збігається, редирект іде на /dashboard, якого не існує, і
 * сторінка падає. Хеш живе тільки в браузері — працює і з file://,
 * і з підкаталогу, без жодних правил переписування на сервері.
 */
export default function App() {
  const Router = DEMO_MODE ? HashRouter : BrowserRouter;

  return (
    <Router>
      <Routes>
        <Route path="/login" element={DEMO_MODE ? <DemoLogin /> : <Login />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="*" element={<Navigate to="/dashboard" />} />
      </Routes>
    </Router>
  );
}
