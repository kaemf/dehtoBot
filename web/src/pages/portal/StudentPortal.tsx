import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AppShell, { ShellNavGroup } from '../../components/AppShell';
import LessonList from '../../components/LessonList';
import { Club, clubsApi, DeTask, deTaskApi, Lesson, lessonsApi, Me, meApi } from '../../api/client';
import BillingSection from './BillingSection';
import BookLessonDialog from './BookLessonDialog';
import SupportSection from './SupportSection';
import { formatClubDate, formatMinutes, isPast } from '../../helpers/formatDate';
import '../../styles/dashboard.css';
import '../../styles/portal.css';

const TITLES: Record<string, { title: string; subtitle: string }> = {
    lessons: { title: 'Мої заняття', subtitle: 'Розклад і залишок хвилин' },
    billing: { title: 'Оплати', subtitle: 'Баланс, пакети, історія платежів' },
    support: { title: 'Служба турботи', subtitle: 'Звернення та відповіді' },
    clubs: { title: 'Розмовні клуби', subtitle: 'Найближчі зустрічі' },
    task: { title: 'деЗавдання', subtitle: 'Завдання від викладача' },
};

export default function StudentPortal({ me }: { me: Me }) {
    // Профіль у стані: після зарахування оплати баланс має оновитись без перезаходу
    const [profile, setProfile] = useState<Me>(me);
    const [lessons, setLessons] = useState<Lesson[] | null>(null);
    const [clubs, setClubs] = useState<Club[] | null>(null);
    const [task, setTask] = useState<DeTask | null | undefined>(undefined);
    const [teacherName, setTeacherName] = useState<string | null>(null);
    const [answer, setAnswer] = useState('');
    const [pending, setPending] = useState(false);
    const [toast, setToast] = useState('');
    const [booking, setBooking] = useState(false);
    const [myClubs, setMyClubs] = useState<string[]>([]);
    const [clubBusy, setClubBusy] = useState<string | null>(null);

    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();
    const section = searchParams.get('section') ?? 'lessons';

    const loadTask = useCallback(async () => {
        setTask(await deTaskApi.mine());
    }, []);

    useEffect(() => {
        const load = async () => {
            try {
                const [l, c, t] = await Promise.allSettled([
                    lessonsApi.list(),
                    clubsApi.list(),
                    deTaskApi.mine(),
                ]);

                clubsApi.mine().then((c) => setMyClubs(c.map((x) => x._id))).catch(() => undefined);
                setLessons(l.status === "fulfilled" ? l.value : []);
                setClubs(c.status === "fulfilled" ? c.value : []);
                setTask(t.status === "fulfilled" ? t.value : null);

                // Ім'я викладача беремо із занять: окремий запит користувача
                // учневі закритий, і це правильно — читати чужі профілі йому нема чого
                const withName = (l.status === "fulfilled" ? l.value : [])
                    .find((lesson) => lesson.teacherName);

                setTeacherName(withName?.teacherName ?? null);
            }
            catch {
                setToast('Не вдалося завантажити дані.');
            }
        };

        load();
    }, []);

    /*
     * Діалоги живуть поза блоком розділу, тому зміна секції їх не розмонтовує.
     * Без цього вікно запису лишалось висіти поверх іншого розділу.
     */
    useEffect(() => {
        setBooking(false);
    }, [section]);

    useEffect(() => {
        if (!toast) return;

        const timer = setTimeout(() => setToast(''), 4000);

        return () => clearTimeout(timer);
    }, [toast]);

    const upcoming = useMemo(
        () => (lessons ?? []).filter((l) => !isPast(l.date, l.time)),
        [lessons],
    );

    const sendAnswer = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!task || !answer.trim()) return;

        setPending(true);

        try {
            await deTaskApi.answer(task._id, [answer.trim()]);
            setAnswer('');
            setToast('Відповідь надіслано викладачу.');
            await loadTask();
        }
        catch (error) {
            setToast(error instanceof Error ? error.message : 'Не вдалося надіслати');
        }
        finally {
            setPending(false);
        }
    };

    /** Записатись або скасувати запис на клуб */
    const toggleClub = async (club: Club) => {
        setClubBusy(club._id);

        try {
            if (myClubs.includes(club._id)) {
                await clubsApi.leave(club._id);
                setToast('Запис скасовано.');
            }
            else {
                await clubsApi.join(club._id);
                setToast(`Записано: ${club.title}`);
            }

            // Перечитуємо обидва списки: місця змінились разом із записом
            setClubs(await clubsApi.list());
            setMyClubs((await clubsApi.mine()).map((c) => c._id));
        }
        catch (err) {
            const code = err instanceof Error ? err.message : '';

            setToast(code === 'no_seats' ? 'Місць не залишилось.'
                : code === 'already' ? 'Ви вже записані.'
                : 'Не вдалося змінити запис.');
        }
        finally {
            setClubBusy(null);
        }
    };

    // Клуби в майбутньому — минулі учневі не потрібні
    const openClubs = (clubs ?? []).filter((c) => !isPast(c.date, c.time));

    const groups: ShellNavGroup[] = [
        {
            title: 'Навчання',
            items: [
                { id: 'lessons', label: 'Мої заняття', count: upcoming.length },
                { id: 'task', label: 'деЗавдання', count: task ? 1 : 0 },
                { id: 'billing', label: 'Оплати' },
                { id: 'support', label: 'Служба турботи' },
            ],
        },
        {
            title: 'Школа',
            items: [
                { id: 'clubs', label: 'Розмовні клуби', count: openClubs.length },
            ],
        },
    ];

    const meta = TITLES[section] ?? TITLES.lessons;

    return (
        <>
            <AppShell
                groups={groups}
                active={section}
                onSelect={(id: string) => setSearchParams(id === 'lessons' ? {} : { section: id })}
                userName={me.name}
                userRole={me.role}
                workspace="Учень"
                onLogout={() => { localStorage.removeItem('token'); navigate('/login'); }}
                title={meta.title}
                subtitle={meta.subtitle}
                actions={section === 'lessons' ? (
                    <button className="btn btn--primary" type="button"
                        disabled={!profile.teacher}
                        onClick={() => setBooking(true)}>
                        Записатись
                    </button>
                ) : undefined}
            >
                <div className={`portal section-swap${(section === 'clubs' || section === 'task' || section === 'billing' || section === 'support') ? ' portal--single' : ''}`} key={section}>
                    {section === 'lessons' && (
                        <>
                            <div className="metrics">
                                <div className="metric">
                                    <span className="metric__label">Залишок хвилин</span>
                                    <span className="metric__value num">{profile.balance}</span>
                                    <span className="metric__note">{formatMinutes(profile.balance)}</span>
                                </div>
                                <div className="metric">
                                    <span className="metric__label">Занять попереду</span>
                                    <span className="metric__value num">{upcoming.length}</span>
                                </div>
                                <div className="metric">
                                    <span className="metric__label">Викладач</span>
                                    <span className="metric__text">
                                        {teacherName ?? (me.teacher ? `ID ${me.teacher}` : 'не призначено')}
                                    </span>
                                </div>
                            </div>

                            {lessons === null
                                ? <Loading />
                                : <LessonList
                                    lessons={lessons}
                                    counterpartName={(lesson) => lesson.teacherName || teacherName || 'Викладач'}
                                    emptyTitle="Занять поки немає"
                                    emptyText="Запишіться на заняття через бота — воно одразу зʼявиться тут." />}

                            <p className="portal__hint">
                                Перенести або скасувати заняття може викладач — напишіть йому
                                або в службу турботи.
                            </p>
                        </>
                    )}

                    {section === 'support' && (
                        <SupportSection selfId={profile.id} notify={setToast} />
                    )}

                    {section === 'billing' && (
                        <BillingSection
                            me={profile}
                            notify={setToast}
                            onBalanceChanged={async () => setProfile(await meApi.get())}
                        />
                    )}

                    {section === 'clubs' && (
                        clubs === null ? <Loading /> : openClubs.length === 0 ? (
                            <div className="zone empty">
                                <p className="empty__title">Найближчих клубів немає</p>
                                <p className="empty__text">
                                    Коли зʼявиться новий розмовний клуб, він буде тут і в боті.
                                </p>
                            </div>
                        ) : (
                            <div className="portal__scroll"><ul className="portal__list">
                                {openClubs.map((club) => {
                                    const joined = myClubs.includes(club._id);
                                    const full = !joined && club.count <= 0;

                                    return (
                                        <li className="zone portal__row" key={club._id}>
                                            <div>
                                                <p className="portal__row-title">{club.title}</p>
                                                <p className="portal__row-meta">
                                                    {formatClubDate(club.date)} о <span className="num">{club.time}</span>
                                                    {' · '}{club.teacher}
                                                </p>
                                            </div>
                                            <div className="row">
                                                <span className={`tag${joined ? ' tag--solid' : ''}`}>
                                                    {joined ? 'Ви записані' : full ? 'Немає місць' : `${club.count} місць`}
                                                </span>
                                                <button
                                                    className={`btn btn--sm ${joined ? 'btn--danger' : 'btn--secondary'}`}
                                                    type="button"
                                                    disabled={clubBusy !== null || full}
                                                    onClick={() => toggleClub(club)}
                                                >
                                                    {clubBusy === club._id && <span className="btn__spinner" aria-hidden="true" />}
                                                    {joined ? 'Скасувати' : 'Записатись'}
                                                </button>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul></div>
                        )
                    )}

                    {section === 'task' && (
                        task === undefined ? <Loading /> : !task ? (
                            <div className="zone empty">
                                <p className="empty__title">Активних завдань немає</p>
                                <p className="empty__text">
                                    Коли викладач видасть деЗавдання, воно зʼявиться тут.
                                </p>
                            </div>
                        ) : (
                            <div className="zone portal__task">
                                <div className="portal__task-head">
                                    <p className="tel">Завдання від викладача</p>
                                    <span className={`tag${task.answer ? ' tag--solid' : ''}`}>
                                        {task.answer ? 'Відповідь надіслано' : 'Чекає на відповідь'}
                                    </span>
                                </div>

                                <p className="portal__task-text">
                                    {Array.isArray(task.content) ? task.content.join(' ') : '—'}
                                </p>

                                {task.answer ? (
                                    <div className="portal__answer">
                                        <p className="tel">Ваша відповідь</p>
                                        <p className="portal__task-text">
                                            {Array.isArray(task.answer) ? task.answer.join(' ') : ''}
                                        </p>
                                    </div>
                                ) : (
                                    <form className="portal__answer" onSubmit={sendAnswer}>
                                        <label className="field">
                                            <span className="field__label">Ваша відповідь</span>
                                            <textarea
                                                className="input portal__textarea"
                                                rows={4}
                                                value={answer}
                                                onChange={(e) => setAnswer(e.target.value)}
                                                placeholder="Напишіть відповідь…"
                                                required
                                            />
                                        </label>
                                        <button className="btn btn--primary" type="submit"
                                            disabled={pending || !answer.trim()}>
                                            {pending && <span className="btn__spinner" aria-hidden="true" />}
                                            Надіслати
                                        </button>
                                    </form>
                                )}
                            </div>
                        )
                    )}
                </div>
            </AppShell>

            {booking && (
                <BookLessonDialog
                    me={profile}
                    onClose={() => setBooking(false)}
                    onDone={async (message) => {
                        setBooking(false);
                        setToast(message);
                        setLessons(await lessonsApi.list());
                        setProfile(await meApi.get());
                    }}
                />
            )}

            <div className="toast-slot" aria-live="polite" role="status">
                {toast && <div className="toast">{toast}</div>}
            </div>
        </>
    );
}

function Loading() {
    return <div className="zone" aria-hidden="true"><span className="skeleton portal__skeleton" /></div>;
}
