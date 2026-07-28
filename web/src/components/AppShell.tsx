import { ReactNode, useEffect, useRef, useState } from 'react';
import Logo from './Logo';
import '../styles/shell.css';

export type ShellNavItem = {
    id: string;
    label: string;
    /** Число праворуч: скільки записів у розділі */
    count?: number;
};

export type ShellNavGroup = {
    title: string;
    items: ShellNavItem[];
};

type AppShellProps = {
    groups: ShellNavGroup[];
    active: string;
    onSelect: (id: string) => void;
    userName: string;
    userRole: string;
    workspace: string;
    onLogout: () => void;
    /** Заголовок поточного розділу і дії праворуч */
    title: string;
    subtitle?: string;
    actions?: ReactNode;
    children: ReactNode;
};

const ROLE_LABELS: Record<string, string> = {
    admin: 'Адміністратор',
    developer: 'Розробник',
    teacher: 'Викладач',
    student: 'Учень',
    guest: 'Гість',
};

/**
 * Оболонка застосунку.
 *
 * Бічна навігація, а не вкладки зверху: розділів більше чотирьох, вони
 * групуються за змістом, і поруч з кожним корисно бачити кількість записів.
 * Горизонтальні вкладки цього не витримують і перетворюються на смугу пігулок.
 *
 * Вміст не «картки на полотні», а області, розділені межами. Так екран
 * читається як інструмент, а не як добірка плиток.
 */
export default function AppShell({
    groups,
    active,
    onSelect,
    userName,
    userRole,
    workspace,
    onLogout,
    title,
    subtitle,
    actions,
    children,
}: AppShellProps) {
    const [menuOpen, setMenuOpen] = useState(false);
    const [navOpen, setNavOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!menuOpen) return;

        const onPointerDown = (e: MouseEvent) => {
            if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
        };

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setMenuOpen(false);
        };

        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [menuOpen]);

    // На вузькому екрані навігація закривається після вибору
    const select = (id: string) => {
        onSelect(id);
        setNavOpen(false);
    };

    return (
        <div className={`shell${navOpen ? ' shell--nav-open' : ''}`}>
            <a className="skip-link" href="#main">До основного вмісту</a>

            <aside className="shell__nav" aria-label="Навігація">
                <div className="shell__brand">
                    <Logo size="sm" withDescriptor={false} />
                    <span className="shell__workspace">{workspace}</span>
                </div>

                <nav className="shell__groups">
                    {groups.map((group) => (
                        <div className="shell__group" key={group.title}>
                            <p className="shell__group-title">{group.title}</p>

                            <ul className="shell__list">
                                {group.items.map((item) => (
                                    <li key={item.id}>
                                        <button
                                            type="button"
                                            className={`shell__item${active === item.id ? ' shell__item--active' : ''}`}
                                            aria-current={active === item.id ? 'page' : undefined}
                                            onClick={() => select(item.id)}
                                        >
                                            <span className="shell__item-label truncate">{item.label}</span>
                                            {item.count !== undefined && (
                                                <span className="shell__item-count num">{item.count}</span>
                                            )}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </nav>

                <div className="shell__account" ref={menuRef}>
                    <button
                        type="button"
                        className="shell__account-btn"
                        aria-haspopup="menu"
                        aria-expanded={menuOpen}
                        onClick={() => setMenuOpen((v) => !v)}
                    >
                        <span className="shell__avatar" aria-hidden="true">
                            {userName.trim()[0]?.toUpperCase() ?? '?'}
                        </span>
                        <span className="shell__account-text">
                            <span className="shell__account-name truncate">{userName || '—'}</span>
                            <span className="shell__account-role">{ROLE_LABELS[userRole] ?? userRole}</span>
                        </span>
                    </button>

                    {menuOpen && (
                        <div className="shell__menu" role="menu">
                            <button type="button" role="menuitem" className="shell__menu-item" onClick={onLogout}>
                                Вийти з акаунта
                            </button>
                        </div>
                    )}
                </div>
            </aside>

            <div className="shell__body">
                <header className="shell__topbar">
                    <button
                        type="button"
                        className="shell__burger"
                        aria-label="Навігація"
                        aria-expanded={navOpen}
                        onClick={() => setNavOpen((v) => !v)}
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"
                            stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                            <path d="M2 4h12M2 8h12M2 12h12" strokeLinecap="round" />
                        </svg>
                    </button>

                    <div className="shell__heading">
                        <h1 className="shell__title">{title}</h1>
                        {subtitle && <p className="shell__subtitle">{subtitle}</p>}
                    </div>

                    {actions && <div className="shell__actions">{actions}</div>}
                </header>

                <main className="shell__main" id="main">
                    {children}
                </main>
            </div>

            {navOpen && (
                <button
                    type="button"
                    className="shell__scrim"
                    aria-label="Закрити навігацію"
                    onClick={() => setNavOpen(false)}
                />
            )}
        </div>
    );
}
