import { RefObject, useEffect } from 'react';

const FOCUSABLE = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(',');

/**
 * Утримує фокус усередині діалогу, поки він відкритий.
 *
 * Без цього Tab з модалки йде в контент під нею: візуально він за оверлеєм,
 * але для клавіатури й скрінрідера цілком доступний, і користувач опиняється
 * невідомо де. Патерн з ARIA Authoring Practices для role="dialog".
 *
 * Повертає фокус на елемент, з якого діалог відкрили.
 */
export default function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean) {
    useEffect(() => {
        if (!active) return;

        const container = ref.current;

        if (!container) return;

        const previouslyFocused = document.activeElement as HTMLElement | null;

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key !== 'Tab') return;

            const items = Array.from(
                container.querySelectorAll<HTMLElement>(FOCUSABLE),
            ).filter((el) => el.offsetParent !== null);

            if (items.length === 0) {
                e.preventDefault();
                return;
            }

            const first = items[0];
            const last = items[items.length - 1];
            const current = document.activeElement;

            // Замикаємо коло вручну: з останнього Tab веде на перший і навпаки
            if (!e.shiftKey && current === last) {
                e.preventDefault();
                first.focus();
            }
            else if (e.shiftKey && current === first) {
                e.preventDefault();
                last.focus();
            }
            else if (current instanceof Node && !container.contains(current)) {
                e.preventDefault();
                first.focus();
            }
        };

        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            previouslyFocused?.focus?.();
        };
    }, [ref, active]);
}
