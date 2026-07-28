import { TELEGRAM_CLIENT_ID, TELEGRAM_LOGIN_SCRIPT } from '../config';

/*
 * Обгортка над бібліотекою Telegram Login.
 *
 * Telegram відкриває власне вікно авторизації і повертає id_token — підписаний
 * ним JWT. Ми його не розбираємо і нічому в ньому не віримо: токен їде на
 * бекенд, який перевіряє підпис за публічними ключами Telegram.
 */

type TelegramAuthResult = {
    id_token?: string;
    user?: unknown;
    error?: string;
};

type TelegramLoginApi = {
    auth: (options: { client_id: string; scope?: string[]; lang?: string; nonce?: string },
        callback: (result: TelegramAuthResult) => void) => void;
};

declare global {
    interface Window {
        Telegram?: { Login?: TelegramLoginApi };
    }
}

let scriptPromise: Promise<void> | null = null;

/** Вантажить бібліотеку один раз на сторінку і кешує проміс */
export function loadTelegramLogin(): Promise<void> {
    if (window.Telegram?.Login) return Promise.resolve();
    if (scriptPromise) return scriptPromise;

    scriptPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');

        script.src = TELEGRAM_LOGIN_SCRIPT;
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => {
            scriptPromise = null;
            reject(new Error('Не вдалося завантажити бібліотеку Telegram Login'));
        };

        document.head.appendChild(script);
    });

    return scriptPromise;
}

/**
 * Відкриває вікно Telegram і повертає id_token.
 *
 * nonce генерується на клієнті й потрібен, щоб те саме вікно авторизації
 * не можна було відтворити повторно.
 */
export async function requestTelegramIdToken(): Promise<string> {
    if (!TELEGRAM_CLIENT_ID) {
        throw new Error('REACT_APP_TELEGRAM_CLIENT_ID не задано');
    }

    await loadTelegramLogin();

    const api = window.Telegram?.Login;

    if (!api) throw new Error('Бібліотека Telegram Login недоступна');

    const nonce = crypto.randomUUID();

    return new Promise((resolve, reject) => {
        api.auth({ client_id: TELEGRAM_CLIENT_ID, scope: ['profile'], nonce }, (result) => {
            if (result?.error) return reject(new Error(result.error));
            if (!result?.id_token) return reject(new Error('Telegram не повернув id_token'));

            resolve(result.id_token);
        });
    });
}
