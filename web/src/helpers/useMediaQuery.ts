import { useEffect, useState } from 'react';

/**
 * Підписка на media query.
 *
 * Навіщо в JS, а не самим CSS: таблицю не можна «перетворити» на картки через
 * display: block — це знімає з елементів табличну семантику, і скрінрідер
 * перестає читати заголовки колонок. Тому на вузькому екрані рендериться
 * інша розмітка, кожна коректна для своєї форми.
 */
export default function useMediaQuery(query: string): boolean {
    const [matches, setMatches] = useState(() =>
        typeof window !== 'undefined' ? window.matchMedia(query).matches : false);

    useEffect(() => {
        const mql = window.matchMedia(query);
        const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);

        setMatches(mql.matches);
        mql.addEventListener('change', onChange);

        return () => mql.removeEventListener('change', onChange);
    }, [query]);

    return matches;
}
