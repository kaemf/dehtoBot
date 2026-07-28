import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CheckTokenAndGetRole from '../helpers/CheckToken';
import authWithTelegram, { authWithDevId } from '../helpers/AuthTelegram';
import { requestTelegramIdToken } from '../helpers/TelegramLogin';
import Logo from '../components/Logo';
import { DEV_AUTH, TELEGRAM_CLIENT_ID } from '../config';
import '../styles/login.css';

const MESSAGES: Record<string, string> = {
    not_registered:
        'Ваш акаунт Telegram підтверджено, але в боті вас ще немає. Напишіть боту /start, а потім поверніться сюди.',
    rejected: 'Telegram не підтвердив вхід. Спробуйте ще раз.',
    rate_limited: 'Забагато спроб входу. Зачекайте 15 хвилин і спробуйте знову.',
    network_error: 'Не вдалося звʼязатися із сервером. Перевірте зʼєднання та спробуйте ще раз.',
};

export default function Login() {
    const [error, setError] = useState('');
    const [pending, setPending] = useState(false);
    const [checking, setChecking] = useState(true);
    const [devId, setDevId] = useState('');

    const navigate = useNavigate();

    useEffect(() => {
        const check = async () => {
            if (await CheckTokenAndGetRole()) navigate('/dashboard');
            else setChecking(false);
        };

        check();
    }, [navigate]);

    const handleLogin = async () => {
        setError('');
        setPending(true);

        try {
            const idToken = await requestTelegramIdToken();
            const outcome = await authWithTelegram(idToken);

            if (outcome.status === 'success') {
                navigate('/dashboard');
                return;
            }

            setError(MESSAGES[outcome.status] ?? MESSAGES.rejected);
        }
        catch (err) {
            // Сюди потрапляє відмова у вікні Telegram і збій завантаження бібліотеки
            setError(err instanceof Error && err.message
                ? `Вхід через Telegram не завершено: ${err.message}`
                : MESSAGES.rejected);
        }
        finally {
            setPending(false);
        }
    };

    const handleDevLogin = async (e: React.FormEvent) => {
        e.preventDefault();

        setError('');
        setPending(true);

        const outcome = await authWithDevId(devId);

        setPending(false);

        if (outcome.status === 'success') navigate('/dashboard');
        else setError(MESSAGES[outcome.status] ?? MESSAGES.rejected);
    };

    if (checking) {
        return (
            <main className="login">
                <div className="login__pending" role="status" aria-live="polite">
                    <Logo size="lg" glow />
                    <p className="login__pending-text">Перевіряємо сесію…</p>
                </div>
            </main>
        );
    }

    return (
        <main className="login">
            <div className="login__glow" aria-hidden="true" />

            <div className="login__panel">
                <header className="login__header">
                    <Logo size="lg" glow />
                    <p className="tel login__eyebrow">Панель керування</p>
                </header>

                <div className="login__action">
                    <button
                        className="btn btn--primary btn--lg btn--block"
                        type="button"
                        onClick={handleLogin}
                        disabled={pending || !TELEGRAM_CLIENT_ID}
                    >
                        {pending
                            ? <span className="btn__spinner" aria-hidden="true" />
                            : (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                    <path d="M21.94 4.2a1.2 1.2 0 0 0-1.63-1.13L2.62 9.9c-.9.35-.87 1.65.05 1.95l4.4 1.44 1.7 5.28c.2.62.98.82 1.45.37l2.43-2.33 4.400 3.23c.6.44 1.46.12 1.62-.61l3.27-15.03ZM8.9 13.02l8.02-4.96-6.2 5.9c-.2.2-.33.46-.36.74l-.22 2.02-1.24-3.7Z" />
                                </svg>
                            )}
                        {pending ? 'Входимо…' : 'Увійти через Telegram'}
                    </button>

                    <div aria-live="polite" role="alert">
                        {error && (
                            <p className="field__error login__error">
                                <svg
                                    width="14"
                                    height="14"
                                    viewBox="0 0 16 16"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    aria-hidden="true"
                                >
                                    <circle cx="8" cy="8" r="6.5" />
                                    <path d="M8 4.5v4" strokeLinecap="round" />
                                    <path d="M8 11.2v.3" strokeLinecap="round" />
                                </svg>
                                <span>{error}</span>
                            </p>
                        )}

                        {!TELEGRAM_CLIENT_ID && (
                            <p className="login__setup">
                                Не задано <code>REACT_APP_TELEGRAM_CLIENT_ID</code>. Отримайте
                                Client&nbsp;ID бота в BotFather і додайте його у{' '}
                                <code>web/.env</code>.
                            </p>
                        )}
                    </div>
                </div>

                {DEV_AUTH && (
                    <form className="login__dev" onSubmit={handleDevLogin}>
                        <p className="login__dev-label">
                            <span className="tag">DEV</span>
                            Локальний вхід без Telegram
                        </p>

                        <div className="login__dev-row">
                            <label className="visually-hidden" htmlFor="dev-id">
                                Telegram ID для локального входу
                            </label>
                            <input
                                className="input num"
                                id="dev-id"
                                name="dev-id"
                                type="text"
                                inputMode="numeric"
                                autoComplete="off"
                                spellCheck={false}
                                placeholder="740129506"
                                value={devId}
                                onChange={(e) => setDevId(e.target.value)}
                                required
                            />
                            <button className="btn btn--secondary" type="submit" disabled={pending}>
                                Увійти
                            </button>
                        </div>

                        <p className="field__hint">
                            Працює лише поки бекенд піднято з <code>DEV_AUTH_ENABLED=true</code>.
                            Віджет Telegram вимагає домен із BotFather і на localhost не працює.
                        </p>
                    </form>
                )}

                <p className="login__footnote">
                    Вхід тільки для тих, хто вже користується ботом. Права визначаються вашою
                    роллю — паролі більше не потрібні.
                </p>
            </div>
        </main>
    );
}
