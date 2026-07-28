import { JSX, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import CheckTokenAndGetRole from '../helpers/CheckToken';
import Logo from '../components/Logo';
import '../styles/gate.css';

export default function ProtectedRoute({ children }: { children: JSX.Element }) {
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        const checkToken = async () => {
            const authenticated = localStorage.getItem('token')
                ? Boolean(await CheckTokenAndGetRole())
                : false;

            setIsAuthenticated(authenticated);
            setLoading(false);
        };

        checkToken();
    }, []);

    if (loading) {
        return (
            <main className="gate" role="status" aria-live="polite">
                <Logo size="md" glow />
                <p className="gate__text">Перевіряємо доступ…</p>
            </main>
        );
    }

    return isAuthenticated ? children : <Navigate to="/login" />;
}
