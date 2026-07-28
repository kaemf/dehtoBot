import { useEffect, useState } from 'react';
import { SupportRequest, supportApi } from '../../api/client';
import '../../styles/support.css';

type SupportProps = {
    /** Персонал бачить чужі звернення і може відповідати */
    staff?: boolean;
    selfId: number;
    notify: (message: string) => void;
};

const TOPICS = [
    'Питання щодо занять',
    'Оплата й баланс',
    'Технічна проблема',
    'Інше',
];

const when = (iso: string) =>
    new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
        .format(new Date(iso));

/**
 * Служба турботи.
 *
 * У боті це живий релей повідомлень через Telegram. Тут — звернення з
 * перепискою всередині: учень пише, оператор відповідає, обидва бачать
 * усю нитку. Відповідь оператора додатково дублюється учневі в Telegram,
 * щоб він не мусив тримати вкладку відкритою.
 */
export default function SupportSection({ staff, selfId, notify }: SupportProps) {
    const [requests, setRequests] = useState<SupportRequest[] | null>(null);
    const [openId, setOpenId] = useState<string | null>(null);
    const [creating, setCreating] = useState(false);
    const [topic, setTopic] = useState(TOPICS[0]);
    const [message, setMessage] = useState('');
    const [reply, setReply] = useState('');
    const [pending, setPending] = useState(false);

    const load = async () => {
        const list = await (staff ? supportApi.open() : supportApi.mine()).catch(() => []);

        setRequests(list);
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [staff]);

    const create = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!message.trim()) return;

        setPending(true);

        try {
            await supportApi.create(topic, message.trim());
            setMessage('');
            setCreating(false);
            notify('Звернення створено. Оператор відповість найближчим часом.');
            await load();
        }
        catch {
            notify('Не вдалося створити звернення.');
        }
        finally {
            setPending(false);
        }
    };

    const send = async (id: string) => {
        if (!reply.trim()) return;

        setPending(true);

        try {
            await supportApi.reply(id, reply.trim());
            setReply('');
            await load();
        }
        catch {
            notify('Не вдалося надіслати повідомлення.');
        }
        finally {
            setPending(false);
        }
    };

    const close = async (id: string) => {
        await supportApi.close(id).catch(() => null);
        notify('Звернення закрито.');
        await load();
    };

    const active = requests?.find((r) => r._id === openId) ?? null;

    return (
        <div className="support">
            <section className="zone support__list-zone">
                <header className="zone__head">
                    <h2 className="zone__title">{staff ? 'Відкриті звернення' : 'Мої звернення'}</h2>
                    {!staff && (
                        <button className="btn btn--primary btn--sm" type="button"
                            onClick={() => { setCreating(true); setOpenId(null); }}>
                            Написати
                        </button>
                    )}
                </header>

                {requests === null ? (
                    <div className="zone__body"><span className="skeleton support__skeleton" /></div>
                ) : requests.length === 0 ? (
                    <p className="zone__empty">
                        {staff ? 'Відкритих звернень немає.' : 'Звернень ще не було.'}
                    </p>
                ) : (
                    <ul className="support__list">
                        {requests.map((r) => (
                            <li key={r._id}>
                                <button
                                    type="button"
                                    className={`support__item${openId === r._id ? ' support__item--on' : ''}`}
                                    onClick={() => { setOpenId(r._id); setCreating(false); }}
                                >
                                    <span className="support__item-top">
                                        <span className="support__item-topic truncate">{r.topic}</span>
                                        <span className={`tag${r.status === 'open' ? '' : ' tag--solid'}`}>
                                            {r.status === 'open' ? 'Відкрито' : 'Закрито'}
                                        </span>
                                    </span>
                                    <span className="support__item-meta">
                                        {staff && r.userName ? `${r.userName} · ` : ''}
                                        {when(r.createdAt)} · {r.messages.length} повідомл.
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <section className="zone support__thread-zone">
                {creating ? (
                    <>
                        <header className="zone__head">
                            <h2 className="zone__title">Нове звернення</h2>
                        </header>
                        <form className="zone__body support__form" onSubmit={create}>
                            <label className="field">
                                <span className="field__label">Тема</span>
                                <select className="input" value={topic}
                                    onChange={(e) => setTopic(e.target.value)}>
                                    {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </label>

                            <label className="field">
                                <span className="field__label">Повідомлення</span>
                                <textarea className="input portal__textarea" rows={6} value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    placeholder="Опишіть питання…" required />
                            </label>

                            <div className="row">
                                <button className="btn btn--primary" type="submit" disabled={pending}>
                                    {pending && <span className="btn__spinner" aria-hidden="true" />}
                                    Надіслати
                                </button>
                                <button className="btn btn--ghost" type="button"
                                    onClick={() => setCreating(false)}>Скасувати</button>
                            </div>
                        </form>
                    </>
                ) : active ? (
                    <>
                        <header className="zone__head">
                            <h2 className="zone__title truncate">{active.topic}</h2>
                            {active.status === 'open' && (
                                <button className="btn btn--danger btn--sm" type="button"
                                    onClick={() => close(active._id)}>Закрити</button>
                            )}
                        </header>

                        <ul className="thread">
                            {active.messages.map((m, i) => (
                                <li key={i} className={`thread__msg${m.from === selfId ? ' thread__msg--own' : ''}`}>
                                    <span className="thread__meta">
                                        {m.from === selfId ? 'Ви' : (staff ? 'Учень' : 'Служба турботи')}
                                        {' · '}{when(m.at)}
                                    </span>
                                    <span className="thread__text">{m.text}</span>
                                </li>
                            ))}
                        </ul>

                        {active.status === 'open' && (
                            <div className="support__reply">
                                <label className="visually-hidden" htmlFor="reply">Відповідь</label>
                                <textarea id="reply" className="input portal__textarea" rows={3}
                                    value={reply} onChange={(e) => setReply(e.target.value)}
                                    placeholder="Написати…" />
                                <button className="btn btn--primary" type="button"
                                    disabled={pending || !reply.trim()}
                                    onClick={() => send(active._id)}>
                                    {pending && <span className="btn__spinner" aria-hidden="true" />}
                                    Надіслати
                                </button>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="empty">
                        <p className="empty__title">Оберіть звернення</p>
                        <p className="empty__text">
                            {staff
                                ? 'Ліворуч — усі відкриті звернення учнів.'
                                : 'Або напишіть нове — служба турботи відповість у боті й тут.'}
                        </p>
                    </div>
                )}
            </section>
        </div>
    );
}
