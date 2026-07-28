import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AppShell, { ShellNavGroup } from '../../components/AppShell';
import OverviewSection from './sections/OverviewSection';
import UsersSection from './sections/UsersSection';
import TeachersSection from './sections/TeachersSection';
import ClubsSection from './sections/ClubsSection';
import NotifySection from './sections/NotifySection';
import SupportSection from '../portal/SupportSection';
import GetNameAndRoleHandler from '../../helpers/GetNameAndRole';
import { clubsApi, meApi, usersApi } from '../../api/client';
import '../../styles/dashboard.css';

const TITLES: Record<string, { title: string; subtitle: string }> = {
    overview: { title: 'Огляд', subtitle: 'Що відбувається в школі зараз' },
    users: { title: 'Користувачі', subtitle: 'Ролі, баланс, доступи' },
    teachers: { title: 'Викладачі', subtitle: 'Склад і закріплені студенти' },
    clubs: { title: 'Розмовні клуби', subtitle: 'Розклад і місця' },
    notify: { title: 'Сповіщення', subtitle: 'Розсилка в Telegram' },
    support: { title: 'Служба турботи', subtitle: 'Відкриті звернення учнів' },
};

export default function AdminDashboard() {
    const [name, setName] = useState('');
    const [role, setRole] = useState('');
    const [toast, setToast] = useState('');
    const [counts, setCounts] = useState<{ users?: number; clubs?: number }>({});
    const [selfId, setSelfId] = useState(0);

    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();

    const section = searchParams.get('section') ?? 'overview';

    const onAuthError = useCallback(() => {
        localStorage.removeItem('token');
        navigate('/login');
    }, [navigate]);

    useEffect(() => {
        const load = async () => {
            const response = await GetNameAndRoleHandler();

            if (!response) return onAuthError();

            setName(response.name);
            setRole(response.role);

            // Свій id потрібен службі турботи, щоб відрізняти свої репліки
            meApi.get().then((me) => setSelfId(me.id)).catch(() => undefined);

            // Лічильники в навігації: скільки записів чекає в кожному розділі
            const [users, clubs] = await Promise.all([
                usersApi.all().catch(() => null),
                clubsApi.list().catch(() => null),
            ]);

            setCounts({ users: users?.length, clubs: clubs?.length });
        };

        load();
    }, [onAuthError]);

    useEffect(() => {
        if (!toast) return;

        const timer = setTimeout(() => setToast(''), 4000);

        return () => clearTimeout(timer);
    }, [toast]);

    const groups: ShellNavGroup[] = [
        {
            title: 'Школа',
            items: [
                { id: 'overview', label: 'Огляд' },
                { id: 'clubs', label: 'Розмовні клуби', count: counts.clubs },
            ],
        },
        {
            title: 'Люди',
            items: [
                { id: 'users', label: 'Користувачі', count: counts.users },
                { id: 'teachers', label: 'Викладачі' },
            ],
        },
        {
            title: 'Звʼязок',
            items: [
                { id: 'support', label: 'Служба турботи' },
                { id: 'notify', label: 'Сповіщення' },
            ],
        },
    ];

    const meta = TITLES[section] ?? TITLES.overview;

    return (
        <>
            <AppShell
                groups={groups}
                active={section}
                onSelect={(id) => setSearchParams(id === 'overview' ? {} : { section: id })}
                userName={name}
                userRole={role}
                workspace="Адмінка"
                onLogout={() => { localStorage.removeItem('token'); navigate('/login'); }}
                title={meta.title}
                subtitle={meta.subtitle}
            >
                <div className="section-swap" key={section}>
                    {section === 'overview' && <OverviewSection onAuthError={onAuthError} />}
                    {section === 'users' && <UsersSection onAuthError={onAuthError} notify={setToast} />}
                    {section === 'teachers' && <TeachersSection onAuthError={onAuthError} notify={setToast} />}
                    {section === 'clubs' && <ClubsSection notify={setToast} />}
                    {section === 'notify' && <NotifySection notify={setToast} />}
                    {section === 'support' && <SupportSection staff selfId={selfId} notify={setToast} />}
                </div>
            </AppShell>

            <div className="toast-slot" aria-live="polite" role="status">
                {toast && <div className="toast">{toast}</div>}
            </div>
        </>
    );
}
