import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AppShell, { ShellNavGroup } from '../../components/AppShell';
import LessonList from '../../components/LessonList';
import RescheduleDialog from './RescheduleDialog';
import Portal from '../../components/Portal';
import GiveTaskDialog from './GiveTaskDialog';
import { Club, clubsApi, DeTask, deTaskApi, Lesson, lessonsApi, Me, usersApi } from '../../api/client';
import { formatClubDate, formatMinutes } from '../../helpers/formatDate';
import '../../styles/dashboard.css';
import '../../styles/portal.css';

const TITLES: Record<string, { title: string; subtitle: string }> = {
    lessons: { title: 'Мої заняття', subtitle: 'Розклад і перенесення' },
    students: { title: 'Мої студенти', subtitle: 'Закріплені за вами' },
    tasks: { title: 'деЗавдання', subtitle: 'Видані завдання та відповіді' },
    clubs: { title: 'Розмовні клуби', subtitle: 'Ваші клуби' },
};

export default function TeacherPortal({ me }: { me: Me }) {
    const [lessons, setLessons] = useState<Lesson[] | null>(null);
    const [students, setStudents] = useState<any[] | null>(null);
    const [tasks, setTasks] = useState<DeTask[] | null>(null);
    const [clubs, setClubs] = useState<Club[] | null>(null);
    const [rescheduling, setRescheduling] = useState<Lesson | null>(null);
    const [confirmingCancel, setConfirmingCancel] = useState<Lesson | null>(null);
    const [toast, setToast] = useState('');
    const [givingTask, setGivingTask] = useState(false);

    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();
    const section = searchParams.get('section') ?? 'lessons';

    const loadLessons = useCallback(async () => {
        setLessons(await lessonsApi.list());
    }, []);

    useEffect(() => {
        const load = async () => {
            try {
                const [l, s, t, c] = await Promise.allSettled([
                    lessonsApi.list(),
                    usersApi.students(me.id),
                    deTaskApi.issued(),
                    clubsApi.list(),
                ]);

                setLessons(l.status === "fulfilled" ? l.value : []);
                setStudents(s.status === "fulfilled" ? s.value.filter(Boolean) : []);
                setTasks(t.status === "fulfilled" ? t.value : []);
                setClubs(c.status === "fulfilled" ? c.value : []);
            }
            catch {
                setToast('Не вдалося завантажити дані.');
            }
        };

        load();
    }, [me.id]);

    // Діалоги поза блоком розділу — закриваємо їх руками при перемиканні
    useEffect(() => {
        setGivingTask(false);
        setRescheduling(null);
        setConfirmingCancel(null);
    }, [section]);

    useEffect(() => {
        if (!toast) return;

        const timer = setTimeout(() => setToast(''), 4000);

        return () => clearTimeout(timer);
    }, [toast]);

    // Ім'я студента приходить у самому занятті — сервер підставляє його
    // після фільтрації, тому зайвих прав на читання користувачів не треба
    const nameOf = useMemo(() => {
        const byId = new Map<number, string>((students ?? []).map((s) => [s.id, s.name]));

        return (lesson: Lesson) =>
            lesson.studentName || byId.get(lesson.idStudent) || `ID ${lesson.idStudent}`;
    }, [students]);

    const cancelLesson = async (lesson: Lesson) => {
        setConfirmingCancel(null);

        try {
            await lessonsApi.cancel(lesson._id);
            setToast('Заняття скасовано.');
            await loadLessons();
        }
        catch (error) {
            setToast(error instanceof Error ? error.message : 'Не вдалося скасувати');
        }
    };

    const myClubs = (clubs ?? []).filter((c) => c.teacher_id === me.id || c.teacher === me.name);
    const myLessons = (lessons ?? []).filter((l) => l.idTeacher === me.id);

    const groups: ShellNavGroup[] = [
        {
            title: 'Робота',
            items: [
                { id: 'lessons', label: 'Мої заняття', count: myLessons.length },
                { id: 'students', label: 'Мої студенти', count: students?.length },
            ],
        },
        {
            title: 'Навчання',
            items: [
                { id: 'tasks', label: 'деЗавдання', count: tasks?.length },
                { id: 'clubs', label: 'Розмовні клуби', count: myClubs.length },
            ],
        },
    ];

    const meta = TITLES[section] ?? TITLES.lessons;

    return (
        <>
            <AppShell
                groups={groups}
                active={section}
                onSelect={(id) => setSearchParams(id === 'lessons' ? {} : { section: id })}
                userName={me.name}
                userRole={me.role}
                workspace="Викладач"
                onLogout={() => { localStorage.removeItem('token'); navigate('/login'); }}
                title={meta.title}
                subtitle={meta.subtitle}
                actions={section === 'tasks' ? (
                    <button className="btn btn--primary" type="button"
                        onClick={() => setGivingTask(true)}>
                        Видати завдання
                    </button>
                ) : undefined}
            >
                <div className={`portal section-swap${(section === 'students' || section === 'tasks' || section === 'clubs') ? ' portal--single' : ''}`} key={section}>
                    {section === 'lessons' && (
                        <>
                            <div className="metrics">
                                <Stat label="Занять попереду"
                                    value={myLessons.length} />
                                <Stat label="Студентів" value={students?.length ?? 0} />
                                <Stat label="Виданих завдань" value={tasks?.length ?? 0} />
                            </div>

                            {lessons === null
                                ? <Loading />
                                : <LessonList
                                    lessons={myLessons}
                                    counterpartName={nameOf}
                                    onReschedule={setRescheduling}
                                    onCancel={setConfirmingCancel}
                                    emptyTitle="Занять поки немає"
                                    emptyText="Коли адміністратор запланує заняття, воно зʼявиться тут." />}
                        </>
                    )}

                    {section === 'students' && (
                        students === null ? <Loading /> : students.length === 0 ? (
                            <div className="zone empty">
                                <p className="empty__title">Студентів ще немає</p>
                                <p className="empty__text">
                                    Адміністратор закріплює студентів за викладачем у панелі.
                                </p>
                            </div>
                        ) : (
                            <div className="portal__scroll"><ul className="portal__list">
                                {students.map((s) => (
                                    <li className="zone portal__row" key={s.id}>
                                        <div>
                                            <p className="portal__row-title">{s.name || 'Без імені'}</p>
                                            <p className="portal__row-meta num">
                                                ID {s.id}{s.username && ` · @${s.username}`}
                                            </p>
                                        </div>
                                        <span className="tag">{formatMinutes(s.individual_count ?? 0)}</span>
                                    </li>
                                ))}
                            </ul></div>
                        )
                    )}

                    {section === 'tasks' && (
                        tasks === null ? <Loading /> : tasks.length === 0 ? (
                            <div className="zone empty">
                                <p className="empty__title">Ви ще не видавали завдань</p>
                                <p className="empty__text">
                                    Видайте перше завдання — воно одразу зʼявиться у студента
                                    в боті та в його кабінеті.
                                </p>
                                <button className="btn btn--primary" type="button"
                                    onClick={() => setGivingTask(true)}>
                                    Видати завдання
                                </button>
                            </div>
                        ) : (
                            <div className="portal__scroll"><ul className="portal__list">
                                {tasks.map((task) => (
                                    <li className="zone portal__task" key={task._id}>
                                        <div className="portal__task-head">
                                            <p className="portal__row-title">
                                                {nameOf({ idStudent: task.idStudent } as Lesson)}
                                            </p>
                                            <span className={`tag${task.answer ? ' tag--solid' : ''}`}>
                                                {task.answer ? 'Є відповідь' : 'Чекає'}
                                            </span>
                                        </div>
                                        {task.content && (
                                            <p className="portal__task-text">
                                                {Array.isArray(task.content) ? task.content.join(' ') : ''}
                                            </p>
                                        )}
                                    </li>
                                ))}
                            </ul></div>
                        )
                    )}

                    {section === 'clubs' && (
                        clubs === null ? <Loading /> : myClubs.length === 0 ? (
                            <div className="zone empty">
                                <p className="empty__title">Ваших клубів немає</p>
                                <p className="empty__text">
                                    Розмовні клуби створює адміністратор і призначає викладача.
                                </p>
                            </div>
                        ) : (
                            <div className="portal__scroll"><ul className="portal__list">
                                {myClubs.map((club) => (
                                    <li className="zone portal__row" key={club._id}>
                                        <div>
                                            <p className="portal__row-title">{club.title}</p>
                                            <p className="portal__row-meta">
                                                {formatClubDate(club.date)} о <span className="num">{club.time}</span>
                                            </p>
                                        </div>
                                        <a className="btn btn--secondary btn--sm" href={club.link}
                                            target="_blank" rel="noreferrer">Посилання</a>
                                    </li>
                                ))}
                            </ul></div>
                        )
                    )}
                </div>
            </AppShell>

            {givingTask && (
                <GiveTaskDialog
                    students={students ?? []}
                    busyIds={(tasks ?? []).filter((t) => !t.answer).map((t) => t.idStudent)}
                    onClose={() => setGivingTask(false)}
                    onDone={async (message) => {
                        setGivingTask(false);
                        setToast(message);
                        setTasks(await deTaskApi.issued());
                    }}
                />
            )}

            {rescheduling && (
                <RescheduleDialog
                    lesson={rescheduling}
                    onClose={() => setRescheduling(null)}
                    onSubmit={async (date, time) => {
                        await lessonsApi.reschedule(rescheduling._id, { date, time });
                        setRescheduling(null);
                        setToast('Заняття перенесено.');
                        await loadLessons();
                    }}
                />
            )}

            {confirmingCancel && (
                <Portal>
                <div className="detail__backdrop" onMouseDown={() => setConfirmingCancel(null)}>
                    <div className="zone portal__confirm" role="alertdialog" aria-modal="true"
                        onMouseDown={(e) => e.stopPropagation()}>
                        <p className="detail__confirm-text">
                            Скасувати заняття {confirmingCancel.date} о {confirmingCancel.time}?
                            Хвилини повернуться студенту.
                        </p>
                        <div className="row">
                            <button className="btn btn--danger" type="button"
                                onClick={() => cancelLesson(confirmingCancel)}>Так, скасувати</button>
                            <button className="btn btn--ghost" type="button"
                                onClick={() => setConfirmingCancel(null)}>Ні</button>
                        </div>
                    </div>
                </div>
                </Portal>
            )}

            <div className="toast-slot" aria-live="polite" role="status">
                {toast && <div className="toast">{toast}</div>}
            </div>
        </>
    );
}

function Stat({ label, value }: { label: string; value: number }) {
    return (
        <div className="metric">
            <span className="metric__label">{label}</span>
            <span className="metric__value num">{value}</span>
        </div>
    );
}

function Loading() {
    return <div className="zone" aria-hidden="true"><span className="skeleton portal__skeleton" /></div>;
}
