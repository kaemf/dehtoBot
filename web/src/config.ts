/*
 * Демо-режим для статичної збірки (GitHub Pages).
 * Вмикається змінною на етапі збірки; у звичайному бандлі demo/ не потрібен.
 */
export const DEMO_MODE = process.env.REACT_APP_DEMO === 'true';

/*
 * Адреса API бота. У демо вона порожня: запити лишаються відносними й усе
 * одно перехоплюються адаптером axios до виходу в мережу. Інакше в бандл
 * вітрини потрапляв би localhost — сміття, яке ще й спробувало б стукати
 * в мережу, якби адаптер раптом не встановився.
 */
export const API_URL = DEMO_MODE
    ? ''
    : (process.env.REACT_APP_API_URL || 'http://127.0.0.1:4000');

// Client ID бота з BotFather. Без нього кнопка входу через Telegram не працює.
export const TELEGRAM_CLIENT_ID = process.env.REACT_APP_TELEGRAM_CLIENT_ID || '';

// Бібліотека Telegram Login (дає об'єкт window.Telegram.Login).
//
// УВАГА: документація згадує telegram-login.js, але прямого посилання на
// сторінці немає — канонічний сніпет видає генератор кнопки на
// https://core.telegram.org/widgets/login. Якщо адреса відрізняється,
// її можна перевизначити через REACT_APP_TELEGRAM_LOGIN_SCRIPT, не чіпаючи код.
export const TELEGRAM_LOGIN_SCRIPT =
    process.env.REACT_APP_TELEGRAM_LOGIN_SCRIPT || 'https://telegram.org/js/telegram-login.js';

// Локальний вхід за telegram id, без Telegram. Потрібен тому, що OAuth-віджет
// працює лише з домену, зареєстрованого в BotFather, а на localhost його не
// підняти. Бекенд має відповідний прапорець DEV_AUTH_ENABLED.
export const DEV_AUTH = process.env.REACT_APP_DEV_AUTH === 'true';
