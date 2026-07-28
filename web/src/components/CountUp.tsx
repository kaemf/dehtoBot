import { useEffect, useRef, useState } from 'react';

/**
 * Число, що набігає до значення.
 *
 * Навіщо: коли цифра просто з'являється, око її не помічає серед іншого.
 * Рух до значення каже «це щойно порахували». Тривалість коротка — довше
 * читається як гальмування інтерфейсу, а не як ефект.
 *
 * Анімація йде через requestAnimationFrame, а не через setInterval:
 * браузер сам вирівнює її за кадрами і паралізує у фоновій вкладці.
 */
export default function CountUp({ value, duration = 700 }: { value: number; duration?: number }) {
    const [shown, setShown] = useState(value);
    const fromRef = useRef(value);
    const frameRef = useRef<number>(undefined);

    useEffect(() => {
        // Хто вимкнув анімації — бачить одразу кінцеве значення
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (reduced || value === fromRef.current) {
            setShown(value);
            fromRef.current = value;
            return;
        }

        const from = fromRef.current;
        const delta = value - from;
        const start = performance.now();

        const tick = (now: number) => {
            const progress = Math.min((now - start) / duration, 1);
            // ease-out: різкий старт, м'яке гальмування
            const eased = 1 - Math.pow(1 - progress, 3);

            setShown(Math.round(from + delta * eased));

            if (progress < 1) frameRef.current = requestAnimationFrame(tick);
            else fromRef.current = value;
        };

        frameRef.current = requestAnimationFrame(tick);

        return () => {
            if (frameRef.current) cancelAnimationFrame(frameRef.current);
        };
    }, [value, duration]);

    return <>{shown}</>;
}
