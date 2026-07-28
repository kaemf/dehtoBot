import { Lesson } from '../api/client';
import { formatLessonDate, formatMinutes, isPast } from '../helpers/formatDate';
import '../styles/lessons.css';

type LessonListProps = {
    lessons: Lesson[];
    /** Як підписати другу сторону: для викладача це учень, для учня — викладач */
    counterpartName: (lesson: Lesson) => string;
    onReschedule?: (lesson: Lesson) => void;
    onCancel?: (lesson: Lesson) => void;
    emptyTitle: string;
    emptyText: string;
};

/**
 * Список занять. Спільний для кабінету викладача й учня — відрізняється лише
 * тим, чиє ім'я показувати навпроти та які дії доступні.
 *
 * Минулі заняття не ховаються, а приглушуються: викладачу треба бачити, що
 * відбулося, але переносити їх уже нема сенсу.
 */
export default function LessonList({
    lessons,
    counterpartName,
    onReschedule,
    onCancel,
    emptyTitle,
    emptyText,
}: LessonListProps) {
    if (lessons.length === 0) {
        return (
            <div className="zone empty">
                <p className="empty__title">{emptyTitle}</p>
                <p className="empty__text">{emptyText}</p>
            </div>
        );
    }

    // Найближчі зверху
    const sorted = [...lessons].sort((a, b) =>
        `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

    return (
        <div className="portal__scroll"><ul className="lessons stagger">
            {sorted.map((lesson, i) => {
                const past = isPast(lesson.date, lesson.time);

                return (
                    <li className={`card lesson${past ? ' lesson--past' : ''}`} key={lesson._id}
                        style={{ '--i': Math.min(i, 10) } as React.CSSProperties}>
                        <div className="lesson__when">
                            <span className="lesson__date">{formatLessonDate(lesson.date)}</span>
                            <span className="lesson__time num">{lesson.time}</span>
                        </div>

                        <div className="lesson__who">
                            <span className="lesson__name truncate">{counterpartName(lesson)}</span>
                            <span className="lesson__tags">
                                {lesson.type === 'trial'
                                    ? <span className="tag">Пробне</span>
                                    : <span className="tag">{formatMinutes(lesson.duration ?? 0)}</span>}
                                {past && <span className="tag">Минуло</span>}
                            </span>
                        </div>

                        <div className="lesson__actions">
                            {lesson.zoom_link && (
                                <a className="btn btn--ghost btn--sm" href={lesson.zoom_link}
                                    target="_blank" rel="noreferrer">
                                    Приєднатись
                                </a>
                            )}
                            {!past && onReschedule && (
                                <button className="btn btn--secondary btn--sm" type="button"
                                    onClick={() => onReschedule(lesson)}>
                                    Перенести
                                </button>
                            )}
                            {!past && onCancel && (
                                <button className="btn btn--danger btn--sm" type="button"
                                    onClick={() => onCancel(lesson)}>
                                    Скасувати
                                </button>
                            )}
                        </div>
                    </li>
                );
            })}
        </ul></div>
    );
}
