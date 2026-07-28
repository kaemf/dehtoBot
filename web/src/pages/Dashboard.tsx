import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminDashboard from './admin/Dashboard';
import CheckTokenAndGetRole from '../helpers/CheckToken';

export default function Dashboard() {
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchRole = async () => {
      const result = await CheckTokenAndGetRole();
      !result ? navigate('/login') : setRole(result);
      
      setLoading(false);
    };

    fetchRole();
  }, [navigate]);

  if (loading) return <div>Завантаження...</div>;

  switch (role) {
    case 'admin':
      return <AdminDashboard />;
    default:
      return <div>403 Forbidden</div>;
  }
}
