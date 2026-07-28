import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminDashboard from './admin/Dashboard';
import TeacherPortal from './portal/TeacherPortal';
import StudentPortal from './portal/StudentPortal';
import Logo from '../components/Logo';
import { Me, meApi, setUnauthorizedHandler } from '../api/client';
import '../styles/gate.css';

const PANEL_ROLES = ['admin', 'developer'];

/**
 * Розвилка за роллю: один вхід — три різні кабінети.
 *
 * Роль приходить з бекенда разом з профілем, а не зберігається на клієнті:
 * якщо адміністратор змінить її, наступний запит поверне вже нову.
 */
export default function Dashboard() {
    const [me, setMe] = useState<Me | null>(null);
    const [failed, setFailed] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        setUnauthorizedHandler(() => navigate('/login'));

        const load = async () => {
            try {
                setMe(await meApi.get());
            }
            catch {
                setFailed(true);
            }
        };

        load();
    }, [navigate]);

    if (!me && !failed) {
        return (
            <main className="gate" role="status" aria-live="polite">
                <Logo size="md" glow />
                <p className="gate__text">Завантажуємо кабінет…</p>
            </main>
        );
    }

    if (me) {
        if (PANEL_ROLES.includes(me.role)) return <AdminDashboard />;
        if (me.role === 'teacher') return <TeacherPortal me={me} />;
        if (me.role === 'student' || me.role === 'guest') return <StudentPortal me={me} />;
    }

    return (
        <main className="gate">
            <Logo size="md" />
            <h1 className="gate__title">Кабінет недоступний</h1>
            <p className="gate__text">
                Не вдалося визначити вашу роль. Якщо ви щойно почали користуватись ботом,
                напишіть йому /start і спробуйте ще раз.
            </p>
            <button
                className="btn btn--secondary"
                type="button"
                onClick={() => {
                    localStorage.removeItem('token');
                    navigate('/login');
                }}
            >
                Увійти іншим акаунтом
            </button>
        </main>
    );
}
