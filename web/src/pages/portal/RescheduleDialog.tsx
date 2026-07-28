import { useRef, useState } from 'react';
import { Lesson } from '../../api/client';
import useFocusTrap from '../../helpers/useFocusTrap';
import Portal from '../../components/Portal';
import { parseBotDate } from '../../helpers/formatDate';
import '../../styles/detail.css';

type RescheduleDialogProps = {
    lesson: Lesson;
    onClose: () => void;
    onSubmit: (date: string, time: string) => Promise<void>;
};

/**
 * Перенесення заняття.
 *
 * Дата вводиться в тому ж форматі, що й у боті (YYYY.MM.DD), і перевіряється
 * тією ж логікою: Date мовчки переповнюється, тому 30 лютого треба відсікати
 * звіркою назад, а не покладатись на isNaN.
 */
export default function RescheduleDialog({ lesson, onClose, onSubmit }: RescheduleDialogProps) {
    const [date, setDate] = useState(lesson.date);
    const [time, setTime] = useState(lesson.time);
    const [error, setError] = useState('');
    const [pending, setPending] = useState(false);

    const panelRef = useRef<HTMLDivElement>(null);

    useFocusTrap(panelRef, true);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!parseBotDate(date)) {
            setError('Дата не існує. Формат YYYY.MM.DD, наприклад 2026.09.20.');
            return;
        }

        if (!/^\d{2}:\d{2}$/.test(time)) {
            setError('Час у форматі HH:MM, наприклад 09:05.');
            return;
        }

        setPending(true);

        try {
            await onSubmit(date, time);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'Не вдалося перенести');
            setPending(false);
        }
    };

    return (
        <Portal>
        <div className="detail__backdrop" onMouseDown={(e) => {
            if (!panelRef.current?.contains(e.target as Node)) onClose();
        }}>
            <div className="detail" ref={panelRef} role="dialog" aria-modal="true"
                aria-labelledby="reschedule-title"
                onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
                <header className="detail__header">
                    <div>
                        <p className="tel">Перенесення</p>
                        <h2 className="detail__title" id="reschedule-title">Нова дата й час</h2>
                    </div>
                    <button className="btn btn--ghost btn--icon" type="button"
                        aria-label="Закрити" onClick={onClose}>
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"
                            stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
                        </svg>
                    </button>
                </header>

                <form className="detail__body" onSubmit={submit}>
                    <label className="field">
                        <span className="field__label">Дата</span>
                        <input className="input num" value={date} autoFocus
                            onChange={(e) => setDate(e.target.value)} placeholder="2026.09.20" />
                    </label>

                    <label className="field">
                        <span className="field__label">Час</span>
                        <input className="input num" value={time}
                            onChange={(e) => setTime(e.target.value)} placeholder="19:00" />
                    </label>

                    <div aria-live="polite" role="alert">
                        {error && <p className="field__error"><span>{error}</span></p>}
                    </div>

                    <div className="row">
                        <button className="btn btn--primary" type="submit" disabled={pending}>
                            {pending && <span className="btn__spinner" aria-hidden="true" />}
                            Перенести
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
