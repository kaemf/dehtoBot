import { JSX, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import CheckTokenAndGetRole from '../helpers/CheckToken';

export default function ProtectedRoute({ children }: { children: JSX.Element }) {
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const checkToken = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setLoading(false);
        setIsAuthenticated(false);
        return;
      }

      if (await CheckTokenAndGetRole()) {
        setIsAuthenticated(true);
        setLoading(false);
      }
      else {
        setLoading(false);
        setIsAuthenticated(false);
      }
    };

    checkToken();
  }, []);

  if (loading) return <div>Завантаження...</div>;

  return isAuthenticated ? children : <Navigate to="/login" />;
}
