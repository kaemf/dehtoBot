import { useEffect, useState } from 'react';
import { Lesson, lessonsApi, Club, clubsApi } from '../../../api/client';
import { formatLessonDate, formatMinutes, isPast } from '../../../helpers/formatDate';
import GetLessonsCountHandler from '../../../helpers/GetLessonsCount';
import GetRolesCountHandler from '../../../helpers/GetRolesCount';
import GetDeTaskAndSupportCountHandler from '../../../helpers/GetDeTaskAndSupportCount';
import '../../../styles/overview.css';

type Datum = { name: string; value: number };

type OverviewProps = {
    onAuthError: () => void;
};

/**
 * Огляд.
 *
 * Панель має відповідати на питання «що зараз відбувається», а не показувати
 * велику цифру. Тому головне місце віддано найближчим заняттям — це те, на що
 * адміністратор реагує. Числа зведені в компактну смугу зверху: вони потрібні
 * для контексту, а не для милування.
 */
export default function OverviewSection({ onAuthError }: OverviewProps) {
    const [lessonStats, setLessonStats] = useState<Datum[] | null>(null);
    const [roleStats, setRoleStats] = useState<Datum[] | null>(null);
    const [taskStats, setTaskStats] = useState<Datum[] | null>(null);
    const [lessons, setLessons] = useState<Lesson[]>([]);
    const [clubs, setClubs] = useState<Club[]>([]);

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            const [l, r, t, upcoming, cl] = await Promise.all([
                GetLessonsCountHandler(),
                GetRolesCountHandler(),
                GetDeTaskAndSupportCountHandler(),
                lessonsApi.list().catch(() => []),
                clubsApi.list().catch(() => []),
            ]);

            if (cancelled) return;
            if (!l || !r || !t) return onAuthError();

            setLessonStats(l);
            setRoleStats(r);
            setTaskStats(t);
            setLessons(upcoming);
            setClubs(cl);
        };

        load();

        return () => { cancelled = true; };
    }, [onAuthError]);

    if (!lessonStats || !roleStats || !taskStats) return <OverviewSkeleton />;

    const total = (rows: Datum[]) => rows.reduce((s, r) => s + r.value, 0);
    const pick = (rows: Datum[], name: string) => rows.find((r) => r.name === name)?.value ?? 0;

    const upcoming = lessons
        .filter((l) => !isPast(l.date, l.time))
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
        .slice(0, 40);

    const nextClubs = clubs
        .filter((c) => !isPast(c.date, c.time))
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
        .slice(0, 20);

    return (
        <div className="overview enter">
            {/* Смуга чисел: щільна, без окремих карток на кожну цифру */}
            <div className="metrics">
                <Metric label="Користувачів" value={total(roleStats)} />
                <Metric label="Занять" value={total(lessonStats)} />
                <Metric label="Клубів" value={pick(lessonStats, 'Клубні')} />
                <Metric label="деТаски" value={pick(taskStats, 'деТаски')} />
                <Metric label="Сапорт-канали" value={pick(taskStats, 'Сапорт канали')} />
            </div>

            <div className="overview__cols">
                <section className="zone">
                    <header className="zone__head">
                        <h2 className="zone__title">Найближчі заняття</h2>
                        <span className="zone__meta num">{upcoming.length}</span>
                    </header>

                    {upcoming.length === 0 ? (
                        <p className="zone__empty">Запланованих занять немає.</p>
                    ) : (
                        <ul className="feed">
                            {upcoming.map((lesson, i) => (
                                <li className="feed__row row-in" key={lesson._id}
                                    style={{ '--i': i } as React.CSSProperties}>
                                    <span className="feed__when num">
                                        {formatLessonDate(lesson.date)}
                                        <span className="feed__time">{lesson.time}</span>
                                    </span>
                                    <span className="feed__who truncate">
                                        {lesson.studentName || `ID ${lesson.idStudent}`}
                                        <span className="feed__sep">→</span>
                                        {lesson.teacherName || `ID ${lesson.idTeacher}`}
                                    </span>
                                    <span className="feed__tail">
                                        {lesson.type === 'trial'
                                            ? 'пробне'
                                            : formatMinutes(lesson.duration ?? 0)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <div className="overview__side">
                    <section className="zone">
                        <header className="zone__head">
                            <h2 className="zone__title">Склад користувачів</h2>
                        </header>
                        <Breakdown rows={roleStats} />
                    </section>

                    <section className="zone">
                        <header className="zone__head">
                            <h2 className="zone__title">Найближчі клуби</h2>
                        </header>

                        {nextClubs.length === 0 ? (
                            <p className="zone__empty">Клубів попереду немає.</p>
                        ) : (
                            <ul className="feed">
                                {nextClubs.map((club) => (
                                    <li className="feed__row feed__row--compact" key={club._id}>
                                        <span className="feed__when num">
                                            {formatLessonDate(club.date)}
                                            <span className="feed__time">{club.time}</span>
                                        </span>
                                        <span className="feed__who truncate">{club.title}</span>
                                        <span className="feed__tail num">{club.count}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
}

function Metric({ label, value }: { label: string; value: number }) {
    return (
        <div className="metric">
            <span className="metric__label">{label}</span>
            <span className="metric__value num">{value}</span>
        </div>
    );
}

/**
 * Розподіл за ролями. Смуга тонка й приглушена — це довідка, а не головне
 * на екрані. Товсті білі смуги на всю ширину читалися б як прогрес-бари.
 */
function Breakdown({ rows }: { rows: Datum[] }) {
    const sum = rows.reduce((s, r) => s + r.value, 0) || 1;

    return (
        <ul className="breakdown">
            {rows.map((row) => (
                <li className="breakdown__row" key={row.name}>
                    <span className="breakdown__name truncate">{row.name}</span>
                    <span className="breakdown__track" aria-hidden="true">
                        <span className="breakdown__fill"
                            style={{ width: `${(row.value / sum) * 100}%` }} />
                    </span>
                    <span className="breakdown__value num">{row.value}</span>
                </li>
            ))}
        </ul>
    );
}

function OverviewSkeleton() {
    return (
        <div className="overview" aria-hidden="true">
            <div className="metrics">
                {Array.from({ length: 5 }, (_, i) => (
                    <div className="metric" key={i}>
                        <span className="skeleton metric__skeleton" />
                    </div>
                ))}
            </div>
            <div className="overview__cols">
                <div className="zone"><span className="skeleton overview__panel-skeleton" /></div>
                <div className="zone"><span className="skeleton overview__panel-skeleton" /></div>
            </div>
        </div>
    );
}
