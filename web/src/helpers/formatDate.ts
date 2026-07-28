/*
 * Дати в базі лежать у форматі бота: YYYY.MM.DD через крапки. Для показу
 * користувачу переводимо в локальний формат через Intl, а не власним рядком —
 * інакше місяці довелося б тримати списком і синхронізувати вручну.
 */

const LOCALE = 'uk-UA';

/** '2026.09.20' -> Date, або null якщо рядок не той */
export function parseBotDate(value: string): Date | null {
    const parts = value?.split('.');

    if (!parts || parts.length !== 3) return null;

    const [year, month, day] = parts.map((p) => parseInt(p, 10));
    const date = new Date(year, month - 1, day);

    // Звіряємо назад: Date мовчки переповнюється (30 лютого -> 2 березня)
    const valid = date.getFullYear() === year
        && date.getMonth() === month - 1
        && date.getDate() === day;

    return valid ? date : null;
}

export function formatClubDate(value: string): string {
    const date = parseBotDate(value);

    if (!date) return value;

    return new Intl.DateTimeFormat(LOCALE, {
        day: 'numeric',
        month: 'long',
        weekday: 'short',
    }).format(date);
}

export function formatLessonDate(value: string): string {
    const date = parseBotDate(value);

    if (!date) return value;

    return new Intl.DateTimeFormat(LOCALE, {
        day: 'numeric',
        month: 'short',
        weekday: 'short',
    }).format(date);
}

/** Заняття вже минуло? Порівнюємо з урахуванням часу. */
export function isPast(date: string, time: string): boolean {
    const parsed = parseBotDate(date);

    if (!parsed) return false;

    const [hours, minutes] = (time ?? '00:00').split(':').map((v) => parseInt(v, 10));

    parsed.setHours(hours || 0, minutes || 0, 0, 0);

    return parsed.getTime() < Date.now();
}

/** Хвилини -> «3 год 30 хв» */
export function formatMinutes(total: number): string {
    if (!total) return '0 хв';

    const hours = Math.floor(total / 60);
    const minutes = total % 60;

    return [hours && `${hours} год`, minutes && `${minutes} хв`].filter(Boolean).join(' ');
}
