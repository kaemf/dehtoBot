import { useEffect, useRef, useState } from 'react';
import { AdminUser } from './sections/UsersSection';
import ChangeUserRole from '../../helpers/ChangeUserRole';
import ChangeUserName from '../../helpers/ChangeUserName';
import ChangeBalance from '../../helpers/ChangeBalance';
import DeleteStudent from '../../helpers/DeleteStudent';
import EditMiroLink from '../../helpers/EditLink';
import useFocusTrap from '../../helpers/useFocusTrap';
import Portal from '../../components/Portal';
import '../../styles/detail.css';

type UserDetailProps = {
    user: AdminUser;
    onClose: () => void;
    onChanged: () => void;
    notify: (message: string) => void;
};

const ROLES = [
    { value: 'student', label: 'Учень' },
    { value: 'teacher', label: 'Викладач' },
    { value: 'admin', label: 'Адміністратор' },
];

/**
 * Панель операцій над користувачем.
 *
 * Небезпечна дія (видалення) винесена окремо і йде через підтвердження —
 * у монохромі попередити кольором неможливо, тому попереджає сам крок.
 */
export default function UserDetail({ user, onClose, onChanged, notify }: UserDetailProps) {
    const [name, setName] = useState(user.name ?? '');
    const [role, setRole] = useState(user.role ?? 'student');
    const [balance, setBalance] = useState(String(user.individual_count ?? 0));
    const [link, setLink] = useState('');
    const [pending, setPending] = useState<string | null>(null);
    const [confirmingDelete, setConfirmingDelete] = useState(false);

    const panelRef = useRef<HTMLDivElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);

    useFocusTrap(panelRef, true);

    // Фокус на панель при відкритті + закриття по Escape
    useEffect(() => {
        closeRef.current?.focus();

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };

        document.addEventListener('keydown', onKeyDown);

        return () => document.removeEventListener('keydown', onKeyDown);
    }, [onClose]);

    // Поки панель відкрита, сторінка під нею не має прокручуватись
    useEffect(() => {
        const previous = document.body.style.overflow;

        document.body.style.overflow = 'hidden';

        return () => {
            document.body.style.overflow = previous;
        };
    }, []);

    const run = async (key: string, action: () => Promise<unknown>, success: string) => {
        setPending(key);

        const result = await action();

        setPending(null);

        if (result === false) {
            notify('Не вдалося виконати дію. Спробуйте ще раз.');
            return;
        }

        notify(success);
        onChanged();
    };

    return (
        <Portal>
        <div className="detail__backdrop" onMouseDown={(e) => {
            if (!panelRef.current?.contains(e.target as Node)) onClose();
        }}>
            <div
                className="detail"
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="detail-title"
            >
                <header className="detail__header">
                    <div className="detail__identity">
                        <p className="tel">Користувач</p>
                        <h2 className="detail__title" id="detail-title">
                            {user.name || 'Без імені'}
                        </h2>
                        <p className="detail__meta num">
                            ID {user.id}
                            {user.username && ` · @${user.username}`}
                            {user.number && ` · ${user.number}`}
                        </p>
                    </div>

                    <button
                        ref={closeRef}
                        className="btn btn--ghost btn--icon"
                        type="button"
                        aria-label="Закрити"
                        onClick={onClose}
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"
                            stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
                        </svg>
                    </button>
                </header>

                <div className="detail__body">
                    <section className="detail__group">
                        <h3 className="detail__group-title">Імʼя</h3>
                        <div className="detail__row">
                            <input
                                className="input"
                                aria-label="Нове імʼя"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                            <button
                                className="btn btn--secondary"
                                type="button"
                                disabled={pending !== null || name === user.name || !name.trim()}
                                onClick={() => run('name',
                                    () => ChangeUserName(String(user.id), name.trim()),
                                    'Імʼя оновлено.')}
                            >
                                {pending === 'name' && <span className="btn__spinner" aria-hidden="true" />}
                                Зберегти
                            </button>
                        </div>
                    </section>

                    <section className="detail__group">
                        <h3 className="detail__group-title">Роль</h3>
                        <div className="detail__row">
                            <select
                                className="input"
                                aria-label="Роль користувача"
                                value={role}
                                onChange={(e) => setRole(e.target.value)}
                            >
                                {ROLES.map((r) => (
                                    <option key={r.value} value={r.value}>{r.label}</option>
                                ))}
                            </select>
                            <button
                                className="btn btn--secondary"
                                type="button"
                                disabled={pending !== null || role === user.role}
                                onClick={() => run('role',
                                    () => ChangeUserRole(String(user.id), role),
                                    'Роль змінено.')}
                            >
                                {pending === 'role' && <span className="btn__spinner" aria-hidden="true" />}
                                Змінити
                            </button>
                        </div>
                        <p className="field__hint">
                            Зміна ролі одразу впливає на доступ до панелі.
                        </p>
                    </section>

                    <section className="detail__group">
                        <h3 className="detail__group-title">Баланс хвилин</h3>
                        <div className="detail__row">
                            <input
                                className="input num"
                                type="text"
                                inputMode="numeric"
                                aria-label="Баланс хвилин"
                                value={balance}
                                onChange={(e) => setBalance(e.target.value)}
                            />
                            <button
                                className="btn btn--secondary"
                                type="button"
                                disabled={pending !== null || balance === String(user.individual_count ?? 0)}
                                onClick={() => run('balance',
                                    () => ChangeBalance(String(user.id), balance),
                                    'Баланс оновлено.')}
                            >
                                {pending === 'balance' && <span className="btn__spinner" aria-hidden="true" />}
                                Записати
                            </button>
                        </div>
                    </section>

                    <section className="detail__group">
                        <h3 className="detail__group-title">Посилання на дошку</h3>
                        <div className="detail__row">
                            <input
                                className="input"
                                type="url"
                                aria-label="Посилання на дошку"
                                placeholder="https://miro.com/…"
                                value={link}
                                onChange={(e) => setLink(e.target.value)}
                            />
                            <button
                                className="btn btn--secondary"
                                type="button"
                                disabled={pending !== null || !link.trim()}
                                onClick={() => run('link',
                                    () => EditMiroLink(String(user.id), link.trim()),
                                    'Посилання оновлено.')}
                            >
                                {pending === 'link' && <span className="btn__spinner" aria-hidden="true" />}
                                Зберегти
                            </button>
                        </div>
                    </section>

                    <section className="detail__group detail__group--danger">
                        <h3 className="detail__group-title">Видалення</h3>

                        {confirmingDelete ? (
                            <div className="detail__confirm">
                                <p className="detail__confirm-text">
                                    Видалити <strong>{user.name || user.id}</strong> зі списку
                                    студентів? Дію не можна скасувати.
                                </p>
                                <div className="detail__row">
                                    <button
                                        className="btn btn--danger"
                                        type="button"
                                        disabled={pending !== null}
                                        onClick={() => run('delete',
                                            () => DeleteStudent(String(user.id)),
                                            'Користувача видалено.')}
                                    >
                                        {pending === 'delete' && <span className="btn__spinner" aria-hidden="true" />}
                                        Так, видалити
                                    </button>
                                    <button
                                        className="btn btn--ghost"
                                        type="button"
                                        onClick={() => setConfirmingDelete(false)}
                                    >
                                        Скасувати
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <button
                                className="btn btn--danger"
                                type="button"
                                onClick={() => setConfirmingDelete(true)}
                            >
                                Видалити студента
                            </button>
                        )}
                    </section>
                </div>
            </div>
        </div>
        </Portal>
    );
}
