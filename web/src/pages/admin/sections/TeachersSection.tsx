import { useEffect, useState } from 'react';
import GetAllTeachers from '../../../helpers/GetAllTeachers';
import TeachersStudents from '../../../helpers/TeachersStudents';
import TeachersTrialStudents from '../../../helpers/TeachersTrialStudents';
import DeleteTeacher from '../../../helpers/DeleteTeacher';
import { AdminUser } from './UsersSection';
import '../../../styles/teachers.css';

type TeachersSectionProps = {
    onAuthError: () => void;
    notify: (message: string) => void;
};

export default function TeachersSection({ onAuthError, notify }: TeachersSectionProps) {
    const [teachers, setTeachers] = useState<AdminUser[] | null>(null);
    const [openId, setOpenId] = useState<number | null>(null);
    const [students, setStudents] = useState<AdminUser[]>([]);
    const [trials, setTrials] = useState<AdminUser[]>([]);
    const [loadingStudents, setLoadingStudents] = useState(false);
    const [confirmingId, setConfirmingId] = useState<number | null>(null);

    const load = async () => {
        const data = await GetAllTeachers();

        if (!data) {
            onAuthError();
            return;
        }

        setTeachers(Array.isArray(data) ? data : []);
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const toggle = async (teacher: AdminUser) => {
        if (openId === teacher.id) {
            setOpenId(null);
            return;
        }

        setOpenId(teacher.id);
        setLoadingStudents(true);
        setStudents([]);
        setTrials([]);

        const [regular, trial] = await Promise.all([
            TeachersStudents(String(teacher.id)),
            TeachersTrialStudents(String(teacher.id)),
        ]);

        setLoadingStudents(false);
        setStudents(Array.isArray(regular) ? regular.filter(Boolean) : []);
        setTrials(Array.isArray(trial) ? trial.filter(Boolean) : []);
    };

    const removeTeacher = async (teacher: AdminUser) => {
        const result = await DeleteTeacher(String(teacher.id));

        setConfirmingId(null);

        if (result === false) {
            notify('Не вдалося зняти викладача з посади.');
            return;
        }

        notify(`${teacher.name || teacher.id} більше не викладач.`);
        setOpenId(null);
        await load();
    };

    if (teachers === null) {
        return (
            <div className="zone" aria-hidden="true">
                <span className="skeleton teachers__skeleton" />
            </div>
        );
    }

    if (teachers.length === 0) {
        return (
            <div className="zone empty">
                <p className="empty__title">Викладачів ще немає</p>
                <p className="empty__text">
                    Призначте роль «Викладач» у розділі «Користувачі» — людина одразу
                    зʼявиться тут.
                </p>
            </div>
        );
    }

    return (
        <div className="teachers stagger">
            {teachers.map((teacher, i) => {
                const expanded = openId === teacher.id;

                return (
                    <article className="zone teachers__card" key={teacher.id}
                        style={{ '--i': Math.min(i, 10) } as React.CSSProperties}>
                        <div className="teachers__head">
                            <div className="teachers__identity">
                                <h2 className="teachers__name">{teacher.name || 'Без імені'}</h2>
                                <p className="teachers__meta num">
                                    ID {teacher.id}
                                    {teacher.username && ` · @${teacher.username}`}
                                </p>
                            </div>

                            <div className="row">
                                <button
                                    className="btn btn--secondary btn--sm"
                                    type="button"
                                    aria-expanded={expanded}
                                    onClick={() => toggle(teacher)}
                                >
                                    {expanded ? 'Згорнути' : 'Показати студентів'}
                                </button>
                            </div>
                        </div>

                        {expanded && (
                            <div className="teachers__body">
                                {loadingStudents ? (
                                    <span className="skeleton teachers__skeleton" aria-hidden="true" />
                                ) : (
                                    <>
                                        <StudentGroup
                                            title="Постійні студенти"
                                            students={students}
                                            emptyText="Закріплених студентів немає."
                                        />
                                        <StudentGroup
                                            title="Пробні заняття"
                                            students={trials}
                                            emptyText="Пробних студентів немає."
                                        />

                                        <div className="teachers__danger">
                                            {confirmingId === teacher.id ? (
                                                <div className="detail__confirm">
                                                    <p className="detail__confirm-text">
                                                        Зняти <strong>{teacher.name || teacher.id}</strong> з
                                                        посади? Студенти залишаться без викладача.
                                                    </p>
                                                    <div className="row">
                                                        <button
                                                            className="btn btn--danger btn--sm"
                                                            type="button"
                                                            onClick={() => removeTeacher(teacher)}
                                                        >
                                                            Так, зняти
                                                        </button>
                                                        <button
                                                            className="btn btn--ghost btn--sm"
                                                            type="button"
                                                            onClick={() => setConfirmingId(null)}
                                                        >
                                                            Скасувати
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <button
                                                    className="btn btn--danger btn--sm"
                                                    type="button"
                                                    onClick={() => setConfirmingId(teacher.id)}
                                                >
                                                    Зняти з посади
                                                </button>
                                            )}
                                        </div>
                                    </>
                                )}
                            </div>
                        )}
                    </article>
                );
            })}
        </div>
    );
}

function StudentGroup({ title, students, emptyText }: {
    title: string;
    students: AdminUser[];
    emptyText: string;
}) {
    return (
        <section className="teachers__group">
            <h3 className="teachers__group-title">
                {title}
                <span className="tag">{students.length}</span>
            </h3>

            {students.length === 0 ? (
                <p className="teachers__empty">{emptyText}</p>
            ) : (
                <ul className="teachers__list">
                    {students.map((student) => (
                        <li className="teachers__student" key={student.id}>
                            <span className="truncate">{student.name || 'Без імені'}</span>
                            <span className="teachers__student-meta num">
                                {student.individual_count ?? 0} хв
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
