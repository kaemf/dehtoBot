import { useEffect, useRef, useState } from 'react';
import { lessonsApi, Me } from '../../api/client';
import { formatLessonDate, formatMinutes, parseBotDate } from '../../helpers/formatDate';
import useFocusTrap from '../../helpers/useFocusTrap';
import Portal from '../../components/Portal';
import '../../styles/detail.css';
import '../../styles/booking.css';

type BookLessonDialogProps = {
    me: Me;
    onClose: () => void;
    onDone: (message: string) => void;
};

const DURATIONS = [30, 60, 90];

const CODES: Record<string, string> = {
    not_enough_minutes: 'Не вистачає хвилин на балансі. Поповніть у розділі «Оплати».',
    slot_taken: 'Цей час щойно зайняли. Оберіть інший.',
    no_teacher: 'За вами ще не закріплений викладач.',
};

/** Наступні 14 днів у форматі бота — YYYY.MM.DD */
function nextDays(count: number): string[] {
    const out: string[] = [];
    const p = (n: number) => String(n).padStart(2, '0');

    for (let i = 0; i < count; i++) {
        const d = new Date();

        d.setDate(d.getDate() + i);
        out.push(`${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`);
    }

    return out;
}

/**
 * Запис на заняття.
 *
 * У боті це чотири кроки: тривалість, дата, час, підтвердження. Тут усе
 * одним екраном — вибір тривалості й дати одразу перерахунок вільних слотів.
 *
 * Слоти рахує сервер: він знає чужі заняття й тримає півгодинний проміжок
 * між ними. Клієнту не можна довіряти вибір часу.
 */
export default function BookLessonDialog({ me, onClose, onDone }: BookLessonDialogProps) {
    const days = useRef(nextDays(14)).current;

    const [duration, setDuration] = useState(60);
    const [date, setDate] = useState(days[0]);
    const [slots, setSlots] = useState<string[] | null>(null);
    const [time, setTime] = useState('');
    const [error, setError] = useState('');
    const [pending, setPending] = useState(false);

    const panelRef = useRef<HTMLDivElement>(null);

    useFocusTrap(panelRef, true);

    // Слоти перезапитуються на кожну зміну дати або тривалості
    useEffect(() => {
        if (!me.teacher) return;

        let cancelled = false;

        setSlots(null);
        setTime('');

        lessonsApi.slots(me.teacher, date, duration)
            .then((s) => { if (!cancelled) setSlots(s); })
            .catch(() => { if (!cancelled) setSlots([]); });

        return () => { cancelled = true; };
    }, [me.teacher, date, duration]);

    const enough = (me.balance ?? 0) >= duration;

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!time) return setError('Оберіть час.');

        setPending(true);

        try {
            await lessonsApi.book({ date, time, duration });
            onDone(`Записано на ${formatLessonDate(date)} о ${time}`);
        }
        catch (err) {
            const code = err instanceof Error ? err.message : '';

            setError(CODES[code] ?? 'Не вдалося записатись. Спробуйте ще раз.');
            setPending(false);

            // Слот могли зайняти — перезапитуємо, щоб список був чесним
            if (code === 'slot_taken' && me.teacher) {
                setSlots(await lessonsApi.slots(me.teacher, date, duration).catch(() => []));
            }
        }
    };

    return (
        <Portal>
        <div className="detail__backdrop" onMouseDown={(e) => {
            if (!panelRef.current?.contains(e.target as Node)) onClose();
        }}>
            <div className="detail" ref={panelRef} role="dialog" aria-modal="true"
                aria-labelledby="book-title"
                onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
                <header className="detail__header">
                    <div>
                        <p className="tel">Індивідуальне заняття</p>
                        <h2 className="detail__title" id="book-title">Записатись</h2>
                        <p className="detail__meta">
                            Баланс: {formatMinutes(me.balance)}
                        </p>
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
                    <fieldset className="field">
                        <legend className="field__label">Тривалість</legend>
                        <div className="choice">
                            {DURATIONS.map((d) => (
                                <button
                                    key={d}
                                    type="button"
                                    className={`choice__item${duration === d ? ' choice__item--on' : ''}`}
                                    aria-pressed={duration === d}
                                    onClick={() => setDuration(d)}
                                >
                                    {d} хв
                                </button>
                            ))}
                        </div>
                        {!enough && (
                            <span className="field__hint">
                                На балансі менше, ніж потрібно для цієї тривалості.
                            </span>
                        )}
                    </fieldset>

                    <label className="field">
                        <span className="field__label">Дата</span>
                        <select className="input" value={date} onChange={(e) => setDate(e.target.value)}>
                            {days.map((d) => (
                                <option key={d} value={d}>
                                    {formatLessonDate(d)}
                                    {parseBotDate(d)?.toDateString() === new Date().toDateString()
                                        ? ' — сьогодні' : ''}
                                </option>
                            ))}
                        </select>
                    </label>

                    <fieldset className="field">
                        <legend className="field__label">Вільний час</legend>

                        {slots === null ? (
                            <span className="skeleton booking__skeleton" aria-hidden="true" />
                        ) : slots.length === 0 ? (
                            <p className="field__hint">
                                На цю дату вільного часу немає. Оберіть інший день.
                            </p>
                        ) : (
                            <div className="slots">
                                {slots.map((s) => (
                                    <button
                                        key={s}
                                        type="button"
                                        className={`slot${time === s ? ' slot--on' : ''}`}
                                        aria-pressed={time === s}
                                        onClick={() => setTime(s)}
                                    >
                                        {s}
                                    </button>
                                ))}
                            </div>
                        )}
                    </fieldset>

                    <div aria-live="polite" role="alert">
                        {error && <p className="field__error"><span>{error}</span></p>}
                    </div>

                    <div className="row">
                        <button className="btn btn--primary" type="submit"
                            disabled={pending || !time || !enough}>
                            {pending && <span className="btn__spinner" aria-hidden="true" />}
                            Записатись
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
