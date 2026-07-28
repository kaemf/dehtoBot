import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Logo from '../components/Logo';
import { DEMO_IDENTITIES, DemoRole } from '../demo/seed';
import { reset } from '../demo/store';
import { API_URL } from '../config';
import '../styles/login.css';

/*
 * Вхід у демо-збірці.
 *
 * Замість telegram id — вибір ролі: відвідувач вітрини не знає й не має знати
 * жодних ідентифікаторів, йому треба просто подивитись, як виглядає кабінет
 * адміністратора, викладача та учня.
 */

const ROLES: Array<{ id: DemoRole; title: string; who: string; can: string }> = [
    {
        id: 'admin',
        title: 'Адміністратор',
        who: 'Ярослав Волківський',
        can: 'Уся школа: люди, ролі, баланси, клуби, зведення',
    },
    {
        id: 'teacher',
        title: 'Викладач',
        who: 'Олена Кравчук',
        can: 'Свій розклад, свої студенти, видані деЗавдання',
    },
    {
        id: 'student',
        title: 'Учень',
        who: 'Андрій Бондаренко',
        can: 'Свої заняття, залишок хвилин, клуби, завдання',
    },
];

export default function DemoLogin() {
    const [pending, setPending] = useState<DemoRole | null>(null);
    const navigate = useNavigate();

    const enter = async (role: DemoRole) => {
        setPending(role);

        const response = await axios.post(`${API_URL}/web/auth/demo`, {
            telegramId: DEMO_IDENTITIES[role],
        });

        localStorage.setItem('token', response.data.token);
        navigate('/dashboard');
    };

    return (
        <main className="login">
            <div className="login__panel login__panel--demo">
                <header className="login__header">
                    <Logo size="lg" glow />
                    <p className="tel login__eyebrow">Демонстрація · дані вигадані</p>
                </header>

                <ul className="roles">
                    {ROLES.map((role) => (
                        <li key={role.id}>
                            <button
                                type="button"
                                className="role"
                                disabled={pending !== null}
                                onClick={() => enter(role.id)}
                            >
                                <span className="role__head">
                                    <span className="role__title">{role.title}</span>
                                    {pending === role.id
                                        ? <span className="btn__spinner" aria-hidden="true" />
                                        : <span className="role__arrow" aria-hidden="true">→</span>}
                                </span>
                                <span className="role__who">{role.who}</span>
                                <span className="role__can">{role.can}</span>
                            </button>
                        </li>
                    ))}
                </ul>

                <div className="login__demo-note">
                    <p className="field__hint">
                        Це статична вітрина: бекенда немає, дані живуть у localStorage
                        браузера. Зміни зберігаються між перезавантаженнями — можна
                        правити ролі й баланси, і все лишиться на місці.
                    </p>
                    <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => {
                            reset();
                            localStorage.removeItem('token');
                            window.location.reload();
                        }}
                    >
                        Скинути демо
                    </button>
                </div>
            </div>
        </main>
    );
}
