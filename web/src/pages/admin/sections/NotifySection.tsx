import { useState } from 'react';
import { notificationsApi } from '../../../api/client';
import '../../../styles/notify.css';

type Audience = 'all' | 'teachers' | 'students' | 'one';

const AUDIENCES: Array<{ id: Audience; label: string; note: string }> = [
    { id: 'all', label: 'Усім користувачам', note: 'Кожному, хто писав боту' },
    { id: 'teachers', label: 'Лише викладачам', note: 'Тільки роль «Викладач»' },
    { id: 'students', label: 'Лише студентам', note: 'Тільки роль «Учень»' },
    { id: 'one', label: 'Конкретній людині', note: 'За telegram id' },
];

/**
 * Розсилка сповіщень.
 *
 * Повідомлення йде в Telegram, а не в веб: люди живуть у боті, і панель тут
 * лише пульт. Тому перед відправкою — підтвердження: скасувати вже надіслане
 * неможливо.
 */
export default function NotifySection({ notify }: { notify: (m: string) => void }) {
    const [audience, setAudience] = useState<Audience>('all');
    const [telegramId, setTelegramId] = useState('');
    const [text, setText] = useState('');
    const [confirming, setConfirming] = useState(false);
    const [pending, setPending] = useState(false);
    const [result, setResult] = useState<{ sent: number; failed: number; total: number } | null>(null);

    const send = async () => {
        setConfirming(false);
        setPending(true);
        setResult(null);

        try {
            const r = await notificationsApi.send(audience, text.trim(), telegramId);

            setResult(r);
            setText('');
            notify(`Надіслано ${r.sent} з ${r.total}`);
        }
        catch (err) {
            notify(err instanceof Error ? `Не вдалося: ${err.message}` : 'Помилка розсилки');
        }
        finally {
            setPending(false);
        }
    };

    const ready = text.trim().length > 0 && (audience !== 'one' || telegramId.trim().length > 0);

    return (
        <div className="notify">
            <section className="zone">
                <header className="zone__head">
                    <h2 className="zone__title">Кому</h2>
                </header>

                <ul className="notify__audiences">
                    {AUDIENCES.map((a) => (
                        <li key={a.id}>
                            <button
                                type="button"
                                className={`notify__audience${audience === a.id ? ' notify__audience--on' : ''}`}
                                aria-pressed={audience === a.id}
                                onClick={() => setAudience(a.id)}
                            >
                                <span className="notify__audience-label">{a.label}</span>
                                <span className="notify__audience-note">{a.note}</span>
                            </button>
                        </li>
                    ))}
                </ul>

                {audience === 'one' && (
                    <div className="zone__body">
                        <label className="field">
                            <span className="field__label">Telegram ID</span>
                            <input className="input num" inputMode="numeric" value={telegramId}
                                onChange={(e) => setTelegramId(e.target.value)}
                                placeholder="740129506" />
                        </label>
                    </div>
                )}
            </section>

            <section className="zone notify__compose">
                <header className="zone__head">
                    <h2 className="zone__title">Текст повідомлення</h2>
                    <span className="zone__meta num">{text.length}</span>
                </header>

                <div className="zone__body notify__body">
                    <label className="field notify__field">
                        <span className="visually-hidden">Текст</span>
                        <textarea
                            className="input notify__textarea"
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            placeholder="Нагадуємо, що завтра розмовний клуб о 19:00…"
                        />
                    </label>

                    {result && (
                        <p className="notify__result" role="status">
                            Надіслано <span className="num">{result.sent}</span> з{' '}
                            <span className="num">{result.total}</span>
                            {result.failed > 0 && (
                                <>, не доставлено <span className="num">{result.failed}</span> —
                                зазвичай це ті, хто заблокував бота</>
                            )}
                        </p>
                    )}

                    {confirming ? (
                        <div className="notify__confirm">
                            <p className="detail__confirm-text">
                                Надіслати повідомлення{' '}
                                <strong>{AUDIENCES.find((a) => a.id === audience)?.label.toLowerCase()}</strong>?
                                Скасувати вже надіслане неможливо.
                            </p>
                            <div className="row">
                                <button className="btn btn--danger" type="button" onClick={send}>
                                    Так, надіслати
                                </button>
                                <button className="btn btn--ghost" type="button"
                                    onClick={() => setConfirming(false)}>Скасувати</button>
                            </div>
                        </div>
                    ) : (
                        <button className="btn btn--primary" type="button"
                            disabled={!ready || pending}
                            onClick={() => setConfirming(true)}>
                            {pending && <span className="btn__spinner" aria-hidden="true" />}
                            Надіслати
                        </button>
                    )}
                </div>
            </section>
        </div>
    );
}
