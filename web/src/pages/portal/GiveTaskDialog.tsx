import { useRef, useState } from 'react';
import { deTaskApi } from '../../api/client';
import useFocusTrap from '../../helpers/useFocusTrap';
import Portal from '../../components/Portal';
import '../../styles/detail.css';

type Student = { id: number; name?: string; individual_count?: number };

type GiveTaskDialogProps = {
    students: Student[];
    /** Кому вже видано активне завдання — таким видавати не можна */
    busyIds: number[];
    onClose: () => void;
    onDone: (message: string) => void;
};

/**
 * Видача деЗавдання.
 *
 * У боті це покроковий діалог: обрати студента, надиктувати текст. Тут те
 * саме одним екраном — вибір зі списку своїх студентів і поле тексту.
 *
 * Студенти з активним завданням позначені: у моделі в учня одне поле detask,
 * тож нове завдання перезаписало б старе разом із відповіддю.
 */
export default function GiveTaskDialog({ students, busyIds, onClose, onDone }: GiveTaskDialogProps) {
    const [idStudent, setIdStudent] = useState<number | ''>('');
    const [text, setText] = useState('');
    const [error, setError] = useState('');
    const [pending, setPending] = useState(false);

    const panelRef = useRef<HTMLDivElement>(null);

    useFocusTrap(panelRef, true);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!idStudent) return setError('Оберіть студента.');
        if (!text.trim()) return setError('Напишіть текст завдання.');

        setPending(true);

        try {
            await deTaskApi.create({ idStudent: Number(idStudent), content: [text.trim()] });

            const who = students.find((s) => s.id === idStudent)?.name ?? idStudent;

            onDone(`Завдання видано: ${who}`);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'Не вдалося видати завдання');
            setPending(false);
        }
    };

    return (
        <Portal>
        <div className="detail__backdrop" onMouseDown={(e) => {
            if (!panelRef.current?.contains(e.target as Node)) onClose();
        }}>
            <div className="detail" ref={panelRef} role="dialog" aria-modal="true"
                aria-labelledby="give-task-title"
                onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
                <header className="detail__header">
                    <div>
                        <p className="tel">деЗавдання</p>
                        <h2 className="detail__title" id="give-task-title">Видати завдання</h2>
                    </div>
                    <button className="btn btn--ghost btn--icon" type="button"
                        aria-label="Закрити" onClick={onClose}>
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="none"
                            stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
                        </svg>
                    </button>
                </header>

                <form className="detail__body" onSubmit={submit}>
                    <label className="field">
                        <span className="field__label">Студент</span>
                        <select
                            className="input"
                            value={idStudent}
                            onChange={(e) => setIdStudent(e.target.value ? Number(e.target.value) : '')}
                            autoFocus
                        >
                            <option value="">— оберіть —</option>
                            {students.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name || `ID ${s.id}`}
                                    {busyIds.includes(s.id) ? ' — вже має активне' : ''}
                                </option>
                            ))}
                        </select>
                        {idStudent !== '' && busyIds.includes(Number(idStudent)) && (
                            <span className="field__hint">
                                У цього студента вже є активне завдання. Нове замінить його
                                разом із відповіддю.
                            </span>
                        )}
                    </label>

                    <label className="field">
                        <span className="field__label">Текст завдання</span>
                        <textarea
                            className="input portal__textarea"
                            rows={6}
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            placeholder="Опрацювати Perfekt: вправи 4–7 на сторінці 82…"
                        />
                    </label>

                    <div aria-live="polite" role="alert">
                        {error && <p className="field__error"><span>{error}</span></p>}
                    </div>

                    <div className="row">
                        <button className="btn btn--primary" type="submit" disabled={pending}>
                            {pending && <span className="btn__spinner" aria-hidden="true" />}
                            Видати
                        </button>
                        <button className="btn btn--ghost" type="button" onClick={onClose}>
                            Скасувати
                        </button>
                    </div>
                </form>
            </div>
        </div>
        </Portal>
    );
}
