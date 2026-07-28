import { useEffect, useState } from 'react';
import { Club, clubsApi } from '../../../api/client';
import { formatClubDate } from '../../../helpers/formatDate';
import '../../../styles/clubs.css';

type ClubsSectionProps = {
    notify: (message: string) => void;
};

const EMPTY_FORM = { title: '', teacher: '', date: '', time: '', count: '8', link: '' };

export default function ClubsSection({ notify }: ClubsSectionProps) {
    const [clubs, setClubs] = useState<Club[] | null>(null);
    const [creating, setCreating] = useState(false);
    const [form, setForm] = useState(EMPTY_FORM);
    const [pending, setPending] = useState(false);
    const [confirmingId, setConfirmingId] = useState<string | null>(null);

    const load = async () => {
        try {
            setClubs(await clubsApi.list());
        }
        catch {
            notify('Не вдалося завантажити клуби.');
        }
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setPending(true);

        try {
            await clubsApi.create({
                title: form.title.trim(),
                teacher: form.teacher.trim(),
                date: form.date.trim(),
                time: form.time.trim(),
                count: parseInt(form.count),
                link: form.link.trim(),
            });

            notify('Клуб створено.');
            setForm(EMPTY_FORM);
            setCreating(false);
            await load();
        }
        catch (error) {
            notify(error instanceof Error ? `Не вдалося створити: ${error.message}` : 'Помилка');
        }
        finally {
            setPending(false);
        }
    };

    const remove = async (club: Club) => {
        setConfirmingId(null);

        try {
            await clubsApi.remove(club._id);
            notify(`Клуб «${club.title}» видалено.`);
            await load();
        }
        catch {
            notify('Не вдалося видалити клуб.');
        }
    };

    const field = (key: keyof typeof EMPTY_FORM) => ({
        value: form[key],
        onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
            setForm((f) => ({ ...f, [key]: e.target.value })),
    });

    return (
        <div className="clubs">
            <div className="clubs__bar">
                <p className="clubs__count" aria-live="polite">
                    {clubs === null ? 'Завантаження…' : `${clubs.length} активних клубів`}
                </p>
                <button
                    className="btn btn--primary"
                    type="button"
                    aria-expanded={creating}
                    onClick={() => setCreating((v) => !v)}
                >
                    {creating ? 'Згорнути' : 'Створити клуб'}
                </button>
            </div>

            {creating && (
                <form className="zone clubs__form" onSubmit={submit}>
                    <div className="clubs__grid">
                        <label className="field">
                            <span className="field__label">Назва</span>
                            <input className="input" required placeholder="Konversation B1" {...field('title')} />
                        </label>
                        <label className="field">
                            <span className="field__label">Викладач</span>
                            <input className="input" required placeholder="Олена" {...field('teacher')} />
                        </label>
                        <label className="field">
                            <span className="field__label">Дата</span>
                            <input className="input num" required placeholder="2026.09.20" {...field('date')} />
                            <span className="field__hint">Формат YYYY.MM.DD, як у боті</span>
                        </label>
                        <label className="field">
                            <span className="field__label">Час</span>
                            <input className="input num" required placeholder="19:00" {...field('time')} />
                        </label>
                        <label className="field">
                            <span className="field__label">Місць</span>
                            <input className="input num" required inputMode="numeric" {...field('count')} />
                        </label>
                        <label className="field">
                            <span className="field__label">Посилання</span>
                            <input className="input" required type="url" placeholder="https://…" {...field('link')} />
                        </label>
                    </div>

                    <div className="row">
                        <button className="btn btn--primary" type="submit" disabled={pending}>
                            {pending && <span className="btn__spinner" aria-hidden="true" />}
                            Створити
                        </button>
                        <button className="btn btn--ghost" type="button" onClick={() => setCreating(false)}>
                            Скасувати
                        </button>
                    </div>
                </form>
            )}

            {clubs === null ? (
                <div className="zone" aria-hidden="true">
                    <span className="skeleton clubs__skeleton" />
                </div>
            ) : clubs.length === 0 ? (
                <div className="zone empty">
                    <p className="empty__title">Клубів ще немає</p>
                    <p className="empty__text">
                        Створіть перший — він одразу зʼявиться в боті у списку розмовних клубів.
                    </p>
                </div>
            ) : (
                <div className="clubs__list stagger">
                    {clubs.map((club, i) => (
                        <article className="zone clubs__card" key={club._id}
                            style={{ '--i': Math.min(i, 10) } as React.CSSProperties}>
                            <div className="clubs__head">
                                <div>
                                    <h2 className="clubs__title">{club.title}</h2>
                                    <p className="clubs__meta">
                                        {formatClubDate(club.date)} о <span className="num">{club.time}</span>
                                        {' · '}
                                        {club.teacher}
                                    </p>
                                </div>
                                <span className="tag">{club.count} місць</span>
                            </div>

                            <div className="clubs__actions">
                                <a className="btn btn--secondary btn--sm" href={club.link}
                                    target="_blank" rel="noreferrer">
                                    Посилання
                                </a>

                                {confirmingId === club._id ? (
                                    <div className="row">
                                        <button className="btn btn--danger btn--sm" type="button"
                                            onClick={() => remove(club)}>
                                            Так, видалити
                                        </button>
                                        <button className="btn btn--ghost btn--sm" type="button"
                                            onClick={() => setConfirmingId(null)}>
                                            Скасувати
                                        </button>
                                    </div>
                                ) : (
                                    <button className="btn btn--danger btn--sm" type="button"
                                        onClick={() => setConfirmingId(club._id)}>
                                        Видалити
                                    </button>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}
