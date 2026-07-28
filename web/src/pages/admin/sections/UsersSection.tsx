import { useEffect, useMemo, useState } from 'react';
import GetAllUsers from '../../../helpers/GetAllUsers';
import FindUser from '../../../helpers/FindUser';
import UserDetail from '../UserDetail';
import useMediaQuery from '../../../helpers/useMediaQuery';
import '../../../styles/users.css';

export type AdminUser = {
    _id?: string;
    id: number;
    name?: string;
    role?: string;
    username?: string;
    number?: string;
    individual_count?: number;
};

const ROLE_LABELS: Record<string, string> = {
    admin: 'Адмін',
    developer: 'Розробник',
    teacher: 'Викладач',
    student: 'Учень',
    guest: 'Гість',
};

type UsersSectionProps = {
    onAuthError: () => void;
    notify: (message: string) => void;
};

export default function UsersSection({ onAuthError, notify }: UsersSectionProps) {
    const [users, setUsers] = useState<AdminUser[] | null>(null);
    const [query, setQuery] = useState('');
    const [remoteSearch, setRemoteSearch] = useState<AdminUser[] | null>(null);
    const [searching, setSearching] = useState(false);
    const [selected, setSelected] = useState<AdminUser | null>(null);

    // Нижче цієї межі таблиця з шести колонок не вміщається без горизонтального
    // скролу, тому там інша форма — картки
    const compact = useMediaQuery('(max-width: 820px)');

    const load = useMemo(
        () => async () => {
            const data = await GetAllUsers();

            if (!data) {
                onAuthError();
                return;
            }

            setUsers(Array.isArray(data) ? data : []);
        },
        [onAuthError],
    );

    useEffect(() => {
        load();
    }, [load]);

    /*
     * Фільтр по вже завантаженому списку — миттєвий, без мережі. Пошук на
     * сервері лишається для випадку, коли треба знайти за полем, якого немає
     * в таблиці (наприклад, за номером телефону).
     */
    const visible = useMemo(() => {
        const source = remoteSearch ?? users ?? [];
        const q = query.trim().toLowerCase();

        if (!q || remoteSearch) return source;

        return source.filter((user) =>
            [user.name, user.username, String(user.id), user.number]
                .some((field) => field?.toLowerCase().includes(q)));
    }, [users, remoteSearch, query]);

    const handleRemoteSearch = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!query.trim()) {
            setRemoteSearch(null);
            return;
        }

        setSearching(true);

        const found = await FindUser(query.trim());

        setSearching(false);

        if (!found) {
            notify('Користувача за цими даними не знайдено.');
            return;
        }

        setRemoteSearch(Array.isArray(found) ? found : [found]);
    };

    const resetSearch = () => {
        setQuery('');
        setRemoteSearch(null);
    };

    const handleChanged = async () => {
        await load();
        setSelected(null);
    };

    return (
        <div className="users">
            <form className="users__search" onSubmit={handleRemoteSearch} role="search">
                <label className="visually-hidden" htmlFor="user-search">
                    Пошук користувача
                </label>
                <input
                    className="input"
                    id="user-search"
                    name="user-search"
                    type="search"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="Імʼя, @нік, telegram id або номер…"
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        if (remoteSearch) setRemoteSearch(null);
                    }}
                />
                <button className="btn btn--secondary" type="submit" disabled={searching}>
                    {searching && <span className="btn__spinner" aria-hidden="true" />}
                    Шукати на сервері
                </button>
                {(query || remoteSearch) && (
                    <button className="btn btn--ghost" type="button" onClick={resetSearch}>
                        Скинути
                    </button>
                )}
            </form>

            <div className="users__meta" aria-live="polite">
                {users === null
                    ? 'Завантаження…'
                    : `Показано ${visible.length} з ${users.length}`}
            </div>

            {users === null ? (
                <TableSkeleton />
            ) : visible.length === 0 ? (
                <div className="zone empty">
                    <p className="empty__title">Нічого не знайдено</p>
                    <p className="empty__text">
                        Спробуйте інший запит або скиньте фільтр — можливо, користувач ще
                        не написав боту.
                    </p>
                </div>
            ) : compact ? (
                <ul className="cards enter">
                    {visible.map((user, i) => (
                        <li className="card-row" key={user.id}
                            style={{ '--i': Math.min(i, 10) } as React.CSSProperties}>
                            <div className="card-row__top">
                                <span className="card-row__name truncate">{user.name || '—'}</span>
                                <span className={`tag${user.role === 'admin' ? ' tag--solid' : ''}`}>
                                    {ROLE_LABELS[user.role ?? ''] ?? user.role ?? '—'}
                                </span>
                            </div>

                            <dl className="card-row__facts">
                                <div className="card-row__fact">
                                    <dt className="tel">Telegram</dt>
                                    <dd className="truncate">{user.username ? `@${user.username}` : '—'}</dd>
                                </div>
                                <div className="card-row__fact">
                                    <dt className="tel">ID</dt>
                                    <dd className="num">{user.id}</dd>
                                </div>
                                <div className="card-row__fact">
                                    <dt className="tel">Хвилин</dt>
                                    <dd className="num">{user.individual_count ?? 0}</dd>
                                </div>
                            </dl>

                            <button
                                className="btn btn--secondary btn--block"
                                type="button"
                                onClick={() => setSelected(user)}
                            >
                                Відкрити картку
                            </button>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="table-wrap enter">
                    <table className="table">
                        <thead>
                            <tr>
                                <th scope="col">Імʼя</th>
                                <th scope="col">Роль</th>
                                <th scope="col">Telegram</th>
                                <th scope="col" className="numeric">ID</th>
                                <th scope="col" className="numeric">Хвилин</th>
                                <th scope="col"><span className="visually-hidden">Дії</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {visible.map((user, i) => (
                                <tr key={user.id} className="row-in"
                                    style={{ '--i': Math.min(i, 10) } as React.CSSProperties}>
                                    <td>
                                        <span className="users__name truncate">
                                            {user.name || '—'}
                                        </span>
                                    </td>
                                    <td>
                                        <span className={`tag${user.role === 'admin' ? ' tag--solid' : ''}`}>
                                            {ROLE_LABELS[user.role ?? ''] ?? user.role ?? '—'}
                                        </span>
                                    </td>
                                    <td className="truncate">
                                        {user.username ? `@${user.username}` : '—'}
                                    </td>
                                    <td className="numeric num">{user.id}</td>
                                    <td className="numeric num">
                                        {user.individual_count ?? 0}
                                    </td>
                                    <td className="users__actions">
                                        <button
                                            className="btn btn--secondary btn--sm"
                                            type="button"
                                            onClick={() => setSelected(user)}
                                        >
                                            Відкрити
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {selected && (
                <UserDetail
                    user={selected}
                    onClose={() => setSelected(null)}
                    onChanged={handleChanged}
                    notify={notify}
                />
            )}
        </div>
    );
}

function TableSkeleton() {
    return (
        <div className="zone" aria-hidden="true">
            <div className="stack">
                {Array.from({ length: 5 }, (_, i) => (
                    <span key={i} className="skeleton users__row-skeleton" />
                ))}
            </div>
        </div>
    );
}
